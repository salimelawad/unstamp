/**
 * Lossless binary container strippers for JPEG and PNG.
 * Removes EXIF, XMP, IPTC, C2PA/JUMBF (APP11 / caBX), Photoshop APP13,
 * comments, generator prompt chunks, and post-EOF trailing bytes without
 * decoding or re-quantizing pixel data.
 */

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function ascii4(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  );
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out;
}

/**
 * Losslessly strips all metadata, XMP, EXIF, IPTC, Photoshop IRB, C2PA/JUMBF (APP11),
 * comments, and trailing post-EOI bytes from a JPEG buffer.
 * Preserves JFIF APP0, optional standard ICC_PROFILE APP2, quantization/Huffman tables,
 * frame headers, and entropy-coded image scan data.
 */
export function stripJpegMetadataLossless(input: Uint8Array): Uint8Array | null {
  if (
    input.length < 4 ||
    input[0] !== 0xff ||
    input[1] !== 0xd8 ||
    input[2] !== 0xff
  ) {
    return null;
  }

  const kept: Uint8Array[] = [input.subarray(0, 2)]; // SOI (FF D8)
  let offset = 2;
  let foundScan = false;

  while (offset + 1 < input.length) {
    if (input[offset] !== 0xff) {
      return null;
    }

    const markerStart = offset;
    while (offset < input.length && input[offset] === 0xff) {
      offset++;
    }
    if (offset >= input.length) break;

    const marker = input[offset];
    offset++;

    // Standalone markers
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(input.subarray(markerStart, offset));
      continue;
    }

    if (marker === 0xd9) {
      kept.push(new Uint8Array([0xff, 0xd9]));
      break;
    }

    if (offset + 2 > input.length) return null;
    const segLen = readUint16BE(input, offset);
    if (segLen < 2 || offset + segLen > input.length) return null;

    const segEnd = offset + segLen;

    // Start of Scan (0xDA): copy header + scan data up to exact EOI (FF D9), drop trailing bytes
    if (marker === 0xda) {
      foundScan = true;
      let scanPos = segEnd;
      let eoiEnd = -1;
      while (scanPos + 1 < input.length) {
        if (input[scanPos] === 0xff && input[scanPos + 1] === 0xd9) {
          eoiEnd = scanPos + 2;
          break;
        }
        scanPos++;
      }
      if (eoiEnd === -1) {
        kept.push(input.subarray(markerStart));
      } else {
        kept.push(input.subarray(markerStart, eoiEnd));
      }
      break;
    }

    // Decide whether to keep this segment:
    // Drop APP1 (EXIF/XMP), APP3..APP15 (including APP11 C2PA/JUMBF, APP13 Photoshop/IPTC), COM (0xFE)
    const isDropMarker =
      marker === 0xe1 ||
      (marker >= 0xe3 && marker <= 0xef) ||
      marker === 0xfe;

    if (marker === 0xe2) {
      // Keep APP2 ONLY if it is a pure ICC_PROFILE (color accuracy), drop MPF/other APP2 data
      const payload = input.subarray(offset + 2, segEnd);
      const isIcc =
        payload.length >= 12 &&
        String.fromCharCode(...payload.subarray(0, 12)) === "ICC_PROFILE\0";
      if (isIcc) {
        kept.push(input.subarray(markerStart, segEnd));
      }
    } else if (!isDropMarker) {
      kept.push(input.subarray(markerStart, segEnd));
    }

    offset = segEnd;
  }

  if (!foundScan) return null;
  return concatChunks(kept);
}

const PNG_SAFE_CHUNKS = new Set([
  "IHDR",
  "PLTE",
  "IDAT",
  "IEND",
  "tRNS",
  "cHRM",
  "gAMA",
  "sRGB",
  "sBIT",
  "bKGD",
  "pHYs",
  "acTL",
  "fcTL",
  "fdAT",
]);

/**
 * Losslessly strips all ancillary metadata chunks (caBX C2PA, tEXt, iTXt, zTXt,
 * eXIf, tIME, private chunks, and post-IEND trailing bytes) from a PNG buffer.
 */
export function stripPngMetadataLossless(input: Uint8Array): Uint8Array | null {
  if (
    input.length < 24 ||
    input[0] !== 0x89 ||
    input[1] !== 0x50 ||
    input[2] !== 0x4e ||
    input[3] !== 0x47 ||
    input[4] !== 0x0d ||
    input[5] !== 0x0a ||
    input[6] !== 0x1a ||
    input[7] !== 0x0a
  ) {
    return null;
  }

  const kept: Uint8Array[] = [input.subarray(0, 8)];
  let offset = 8;
  let sawIend = false;

  while (offset + 12 <= input.length) {
    const length = readUint32BE(input, offset);
    const type = ascii4(input, offset + 4);
    const chunkEnd = offset + 12 + length;

    if (chunkEnd > input.length) return null;

    if (PNG_SAFE_CHUNKS.has(type)) {
      kept.push(input.subarray(offset, chunkEnd));
    }

    offset = chunkEnd;
    if (type === "IEND") {
      sawIend = true;
      break;
    }
  }

  if (!sawIend) return null;
  return concatChunks(kept);
}
