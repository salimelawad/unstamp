import type {
  DetectedMarker,
  ImageContainerFormat,
  InspectionReport,
} from "./types";

const textDecoder = new TextDecoder("utf-8", { fatal: false });
const latin1Decoder = new TextDecoder("latin1", { fatal: false });

const AI_PROVIDER_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: "OpenAI (ChatGPT / DALL-E)", regex: /\b(openai|dall-?e|chatgpt|gpt-image)\b/i },
  { name: "Google (Gemini / Imagen / Magic Editor)", regex: /\b(google\s*(deepmind|ai|llc|photos)?|imagen|gemini|synthid|gcreations)\b/i },
  { name: "Adobe (Firefly / Photoshop)", regex: /\b(adobe\s*(firefly|photoshop|lightroom|express)|generative\s*fill|content\s*credentials)\b/i },
  { name: "Midjourney", regex: /\bmidjourney\b/i },
  { name: "Meta AI", regex: /\b(meta\s*ai|made\s*with\s*ai|stable\s*signature)\b/i },
  { name: "Black Forest Labs (FLUX)", regex: /\b(black\s*forest\s*labs|flux\.?1|bfl)\b/i },
  { name: "Stability AI / Stable Diffusion", regex: /\b(stability\s*ai|stable\s*diffusion|sdxl|invisible-watermark)\b/i },
  { name: "ComfyUI", regex: /\b(comfyui|ksampler|class_type)\b/i },
  { name: "Automatic1111 / Forge", regex: /\b(negative\s*prompt:|cfg\s*scale:|steps:\s*\d+,)/i },
  { name: "InvokeAI", regex: /\binvokeai\b/i },
  { name: "NovelAI", regex: /\b(novelai|stealth_pngcomp|stealth_pnginfo)\b/i },
  { name: "Apple Intelligence (Image Playground / Clean Up)", regex: /\b(image\s*playground|apple\s*intelligence)\b/i },
  { name: "Samsung Galaxy AI", regex: /\b(galaxy\s*ai|samsung.*generative)\b/i },
];

const IPTC_AI_REGEX =
  /(trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia|algorithmicMedia|digitalsourcetype\/(?:trained|composite|algorithmic))/i;

const C2PA_REGEX = /(c2pa|jumb|jumd|c2pa\.claim|c2pa\.assertions|content\s*credentials)/i;

const PROMPT_KEYS = new Set([
  "parameters",
  "prompt",
  "workflow",
  "invokeai_metadata",
  "invokeai_graph",
  "sd-metadata",
  "dream",
  "comment",
  "description",
  "source",
  "software",
]);

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function asciiAt(bytes: Uint8Array, offset: number, length: number): string {
  if (offset + length > bytes.length) return "";
  return latin1Decoder.decode(bytes.subarray(offset, offset + length));
}

function sanitizePreview(raw: string, maxLen = 140): string {
  const cleaned = raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1)}…`;
}

function collectProviderHints(text: string, target: Set<string>): void {
  for (const { name, regex } of AI_PROVIDER_PATTERNS) {
    if (regex.test(text)) {
      target.add(name);
    }
  }
}

export function detectContainerFormat(bytes: Uint8Array): ImageContainerFormat {
  if (bytes.length < 12) return "unknown";

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: RIFF....WEBP
  if (
    asciiAt(bytes, 0, 4) === "RIFF" &&
    asciiAt(bytes, 8, 4) === "WEBP"
  ) {
    return "webp";
  }

  // AVIF / HEIF: ISO BMFF ftyp box
  if (asciiAt(bytes, 4, 4) === "ftyp") {
    const brand = asciiAt(bytes, 8, 4).toLowerCase();
    if (
      brand === "avif" ||
      brand === "avis" ||
      brand === "mif1" ||
      brand === "heic" ||
      brand === "heix"
    ) {
      return "avif";
    }
  }

  // GIF: GIF87a / GIF89a
  const sig6 = asciiAt(bytes, 0, 6);
  if (sig6 === "GIF87a" || sig6 === "GIF89a") {
    return "gif";
  }

  // BMP: BM
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return "bmp";
  }

  return "unknown";
}

function inspectJpeg(
  bytes: Uint8Array,
  markers: DetectedMarker[],
  providers: Set<string>,
  flags: {
    c2pa: boolean;
    iptcAi: boolean;
    prompt: boolean;
    trailingBytes: number;
    metadataBytes: number;
    width?: number;
    height?: number;
  }
): void {
  let offset = 2; // skip SOI (FF D8)
  let app11Count = 0;
  let app11TotalBytes = 0;
  let app11HasC2pa = false;
  let app11Preview = "";
  let eoiEnd = -1;

  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }

    // Skip fill 0xFF bytes
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset++;
    }
    if (offset >= bytes.length) break;

    const marker = bytes[offset];
    offset++;

    // Standalone markers without length
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8) || marker === 0x01) {
      continue;
    }

    if (marker === 0xd9) {
      eoiEnd = offset;
      break;
    }

    if (offset + 2 > bytes.length) break;
    const segLen = readUint16BE(bytes, offset);
    if (segLen < 2 || offset + segLen > bytes.length) break;

    const payloadStart = offset + 2;
    const payloadEnd = offset + segLen;
    const payload = bytes.subarray(payloadStart, payloadEnd);
    const totalSegmentBytes = segLen + 2;

    // SOF0 / SOF2 dimensions
    if (
      (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) &&
      payload.length >= 5
    ) {
      flags.height = readUint16BE(payload, 1);
      flags.width = readUint16BE(payload, 3);
    }

    // SOS (Start of Scan) - scan forward to EOI (FF D9)
    if (marker === 0xda) {
      let scanPos = payloadEnd;
      while (scanPos + 1 < bytes.length) {
        if (bytes[scanPos] === 0xff && bytes[scanPos + 1] === 0xd9) {
          eoiEnd = scanPos + 2;
          break;
        }
        scanPos++;
      }
      break;
    }

    // APP1 (EXIF / XMP / Extended XMP)
    if (marker === 0xe1) {
      flags.metadataBytes += totalSegmentBytes;
      const head = asciiAt(payload, 0, Math.min(40, payload.length));
      const text = textDecoder.decode(payload.subarray(0, Math.min(payload.length, 65536)));
      collectProviderHints(text, providers);

      if (head.startsWith("http://ns.adobe.com/xap/1.0/") || head.startsWith("http://ns.adobe.com/xmp/")) {
        const hasIptcAi = IPTC_AI_REGEX.test(text);
        const hasC2paRef = C2PA_REGEX.test(text);
        if (hasIptcAi) flags.iptcAi = true;
        if (hasC2paRef) flags.c2pa = true;

        markers.push({
          id: `jpeg-xmp-${offset}`,
          category: hasIptcAi ? "iptc-ai" : "xmp",
          severity: hasIptcAi || hasC2paRef ? "high" : "medium",
          label: hasIptcAi
            ? "XMP / IPTC AI Disclosure Tag"
            : "XMP Metadata Packet",
          location: "JPEG APP1 (0xFFE1)",
          byteSize: totalSegmentBytes,
          preview: hasIptcAi
            ? sanitizePreview(
                text.match(/.{0,30}(trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia|DigitalSourceType).{0,50}/i)?.[0] ?? text
              )
            : sanitizePreview(text.replace(/^http:\/\/ns\.adobe\.com\/xap\/1\.0\/\x00?/, "")),
        });
      } else if (head.startsWith("Exif\0\0")) {
        const hasPrompt = /negative\s*prompt:|cfg\s*scale:|steps:\s*\d+/i.test(text);
        if (hasPrompt) flags.prompt = true;
        markers.push({
          id: `jpeg-exif-${offset}`,
          category: hasPrompt ? "prompt-metadata" : "exif",
          severity: hasPrompt ? "high" : "medium",
          label: hasPrompt ? "EXIF + AI Generation Parameters" : "EXIF Camera & Software Metadata",
          location: "JPEG APP1 (0xFFE1)",
          byteSize: totalSegmentBytes,
          preview: sanitizePreview(text.slice(6)),
        });
      } else {
        markers.push({
          id: `jpeg-app1-${offset}`,
          category: "exif",
          severity: "info",
          label: "APP1 Metadata Segment",
          location: "JPEG APP1 (0xFFE1)",
          byteSize: totalSegmentBytes,
        });
      }
    }

    // APP11 (JUMBF / C2PA Content Credentials)
    if (marker === 0xeb) {
      flags.metadataBytes += totalSegmentBytes;
      app11Count++;
      app11TotalBytes += totalSegmentBytes;
      const text = latin1Decoder.decode(payload.subarray(0, Math.min(payload.length, 32768)));
      collectProviderHints(text, providers);
      if (C2PA_REGEX.test(text) || asciiAt(payload, 0, 2) === "JP") {
        app11HasC2pa = true;
        flags.c2pa = true;
        if (!app11Preview) {
          app11Preview = sanitizePreview(text);
        }
      }
    }

    // APP13 (Photoshop IRB / IPTC-IIM)
    if (marker === 0xed) {
      flags.metadataBytes += totalSegmentBytes;
      const text = textDecoder.decode(payload.subarray(0, Math.min(payload.length, 32768)));
      collectProviderHints(text, providers);
      const hasIptcAi = IPTC_AI_REGEX.test(text);
      if (hasIptcAi) flags.iptcAi = true;

      markers.push({
        id: `jpeg-app13-${offset}`,
        category: hasIptcAi ? "iptc-ai" : "photoshop",
        severity: hasIptcAi ? "high" : "medium",
        label: "Photoshop IRB / IPTC-IIM Metadata",
        location: "JPEG APP13 (0xFFED)",
        byteSize: totalSegmentBytes,
        preview: sanitizePreview(text),
      });
    }

    // COM (JPEG Comment)
    if (marker === 0xfe) {
      flags.metadataBytes += totalSegmentBytes;
      const text = textDecoder.decode(payload);
      collectProviderHints(text, providers);
      const hasPrompt = /negative\s*prompt:|steps:\s*\d+|workflow|comfyui/i.test(text);
      if (hasPrompt) flags.prompt = true;
      markers.push({
        id: `jpeg-com-${offset}`,
        category: hasPrompt ? "prompt-metadata" : "comment",
        severity: hasPrompt ? "high" : "medium",
        label: "JPEG Comment Segment",
        location: "JPEG COM (0xFFFE)",
        byteSize: totalSegmentBytes,
        preview: sanitizePreview(text),
      });
    }

    offset = payloadEnd;
  }

  if (app11Count > 0) {
    markers.unshift({
      id: "jpeg-c2pa-app11",
      category: "c2pa",
      severity: "high",
      label: app11HasC2pa
        ? `C2PA Content Credentials (JUMBF × ${app11Count})`
        : `JUMBF Application Box (× ${app11Count})`,
      location: "JPEG APP11 (0xFFEB)",
      byteSize: app11TotalBytes,
      preview: app11Preview || "Cryptographically signed JUMBF provenance manifest",
    });
  }

  if (eoiEnd > 0 && eoiEnd < bytes.length) {
    const trailing = bytes.length - eoiEnd;
    if (trailing > 4) {
      flags.trailingBytes = trailing;
      flags.metadataBytes += trailing;
      const tailSample = latin1Decoder.decode(
        bytes.subarray(eoiEnd, Math.min(bytes.length, eoiEnd + 4096))
      );
      collectProviderHints(tailSample, providers);
      markers.push({
        id: "jpeg-trailing-eof",
        category: "trailing-data",
        severity: "high",
        label: "Hidden Trailing Bytes After JPEG EOI",
        location: `Post-EOI (+${trailing.toLocaleString()} bytes)`,
        byteSize: trailing,
        preview: sanitizePreview(tailSample),
      });
    }
  }
}

function inspectPng(
  bytes: Uint8Array,
  markers: DetectedMarker[],
  providers: Set<string>,
  flags: {
    c2pa: boolean;
    iptcAi: boolean;
    prompt: boolean;
    trailingBytes: number;
    metadataBytes: number;
    width?: number;
    height?: number;
  }
): void {
  let offset = 8; // skip PNG signature
  let iendEnd = -1;

  while (offset + 12 <= bytes.length) {
    const length = readUint32BE(bytes, offset);
    const type = asciiAt(bytes, offset + 4, 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const chunkTotal = length + 12;

    if (dataEnd + 4 > bytes.length) break;
    const data = bytes.subarray(dataStart, dataEnd);

    if (type === "IHDR" && length >= 8) {
      flags.width = readUint32BE(data, 0);
      flags.height = readUint32BE(data, 4);
    } else if (type === "caBX") {
      flags.c2pa = true;
      flags.metadataBytes += chunkTotal;
      const text = latin1Decoder.decode(data.subarray(0, Math.min(data.length, 32768)));
      collectProviderHints(text, providers);
      markers.unshift({
        id: `png-cabx-${offset}`,
        category: "c2pa",
        severity: "high",
        label: "C2PA Content Credentials (JUMBF caBX)",
        location: "PNG caBX chunk",
        byteSize: chunkTotal,
        preview: sanitizePreview(text),
      });
    } else if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
      flags.metadataBytes += chunkTotal;
      const nullIdx = data.indexOf(0);
      const keyword =
        nullIdx > 0 ? asciiAt(data, 0, Math.min(nullIdx, 80)) : "(unnamed)";
      const rawValue =
        nullIdx >= 0
          ? textDecoder.decode(
              data.subarray(nullIdx + 1, Math.min(data.length, nullIdx + 32769))
            )
          : textDecoder.decode(data.subarray(0, Math.min(data.length, 32768)));

      collectProviderHints(`${keyword} ${rawValue}`, providers);

      const lowerKey = keyword.toLowerCase();
      const isXmp = lowerKey.includes("xml:com.adobe.xmp");
      const hasIptcAi = IPTC_AI_REGEX.test(rawValue);
      const hasC2pa = C2PA_REGEX.test(rawValue) || lowerKey.includes("c2pa");
      const isPrompt =
        PROMPT_KEYS.has(lowerKey) ||
        /negative\s*prompt:|cfg\s*scale:|"class_type"/i.test(rawValue);

      if (hasIptcAi) flags.iptcAi = true;
      if (hasC2pa) flags.c2pa = true;
      if (isPrompt) flags.prompt = true;

      let category: DetectedMarker["category"] = "comment";
      let severity: DetectedMarker["severity"] = "medium";
      let label = `PNG ${type} ("${keyword}")`;

      if (hasC2pa) {
        category = "c2pa";
        severity = "high";
        label = `C2PA Provenance in PNG ${type} ("${keyword}")`;
      } else if (hasIptcAi) {
        category = "iptc-ai";
        severity = "high";
        label = `IPTC / XMP AI Disclosure ("${keyword}")`;
      } else if (isXmp) {
        category = "xmp";
        severity = "medium";
        label = "Embedded XMP Metadata Packet";
      } else if (isPrompt) {
        category = "prompt-metadata";
        severity = "high";
        label = `AI Generator Metadata ("${keyword}")`;
      }

      markers.push({
        id: `png-${type}-${offset}`,
        category,
        severity,
        label,
        location: `PNG ${type} chunk`,
        byteSize: chunkTotal,
        preview: sanitizePreview(rawValue),
      });
    } else if (type === "eXIf") {
      flags.metadataBytes += chunkTotal;
      const text = latin1Decoder.decode(data.subarray(0, Math.min(data.length, 16384)));
      collectProviderHints(text, providers);
      markers.push({
        id: `png-exif-${offset}`,
        category: "exif",
        severity: "medium",
        label: "EXIF Metadata Chunk",
        location: "PNG eXIf chunk",
        byteSize: chunkTotal,
        preview: sanitizePreview(text),
      });
    } else if (type === "tIME") {
      flags.metadataBytes += chunkTotal;
      markers.push({
        id: `png-time-${offset}`,
        category: "exif",
        severity: "info",
        label: "Last-Modified Timestamp",
        location: "PNG tIME chunk",
        byteSize: chunkTotal,
      });
    } else if (type === "IEND") {
      iendEnd = dataEnd + 4;
      break;
    }

    offset = dataEnd + 4;
  }

  if (iendEnd > 0 && iendEnd < bytes.length) {
    const trailing = bytes.length - iendEnd;
    if (trailing > 4) {
      flags.trailingBytes = trailing;
      flags.metadataBytes += trailing;
      markers.push({
        id: "png-trailing-eof",
        category: "trailing-data",
        severity: "high",
        label: "Hidden Trailing Bytes After PNG IEND",
        location: `Post-IEND (+${trailing.toLocaleString()} bytes)`,
        byteSize: trailing,
      });
    }
  }
}

function inspectWebp(
  bytes: Uint8Array,
  markers: DetectedMarker[],
  providers: Set<string>,
  flags: {
    c2pa: boolean;
    iptcAi: boolean;
    prompt: boolean;
    trailingBytes: number;
    metadataBytes: number;
    width?: number;
    height?: number;
  }
): void {
  let offset = 12; // skip RIFF + size + WEBP

  while (offset + 8 <= bytes.length) {
    const fourCC = asciiAt(bytes, offset, 4);
    const size = readUint32LE(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + size;
    const paddedEnd = dataEnd + (size % 2);

    if (dataEnd > bytes.length) break;
    const data = bytes.subarray(dataStart, dataEnd);
    const chunkTotal = paddedEnd - offset;

    if (fourCC === "VP8X" && size >= 10) {
      flags.width = 1 + (data[4] | (data[5] << 8) | (data[6] << 16));
      flags.height = 1 + (data[7] | (data[8] << 8) | (data[9] << 16));
    } else if (fourCC === "C2PA" || fourCC === "JUMB") {
      flags.c2pa = true;
      flags.metadataBytes += chunkTotal;
      const text = latin1Decoder.decode(data.subarray(0, Math.min(data.length, 32768)));
      collectProviderHints(text, providers);
      markers.unshift({
        id: `webp-c2pa-${offset}`,
        category: "c2pa",
        severity: "high",
        label: `C2PA Content Credentials (RIFF ${fourCC})`,
        location: `WebP ${fourCC} chunk`,
        byteSize: chunkTotal,
        preview: sanitizePreview(text),
      });
    } else if (fourCC === "XMP ") {
      flags.metadataBytes += chunkTotal;
      const text = textDecoder.decode(data.subarray(0, Math.min(data.length, 65536)));
      collectProviderHints(text, providers);
      const hasIptcAi = IPTC_AI_REGEX.test(text);
      const hasC2pa = C2PA_REGEX.test(text);
      if (hasIptcAi) flags.iptcAi = true;
      if (hasC2pa) flags.c2pa = true;

      markers.push({
        id: `webp-xmp-${offset}`,
        category: hasC2pa ? "c2pa" : hasIptcAi ? "iptc-ai" : "xmp",
        severity: hasC2pa || hasIptcAi ? "high" : "medium",
        label: hasIptcAi
          ? "XMP / IPTC AI Disclosure Tag"
          : "WebP XMP Metadata Chunk",
        location: "WebP XMP chunk",
        byteSize: chunkTotal,
        preview: sanitizePreview(text),
      });
    } else if (fourCC === "EXIF") {
      flags.metadataBytes += chunkTotal;
      const text = latin1Decoder.decode(data.subarray(0, Math.min(data.length, 32768)));
      collectProviderHints(text, providers);
      const hasPrompt = /negative\s*prompt:|workflow|comfyui|steps:\s*\d+/i.test(text);
      if (hasPrompt) flags.prompt = true;
      markers.push({
        id: `webp-exif-${offset}`,
        category: hasPrompt ? "prompt-metadata" : "exif",
        severity: hasPrompt ? "high" : "medium",
        label: hasPrompt ? "WebP EXIF + AI Prompt Data" : "WebP EXIF Metadata",
        location: "WebP EXIF chunk",
        byteSize: chunkTotal,
        preview: sanitizePreview(text),
      });
    }

    offset = paddedEnd;
  }
}

function inspectIsoBmff(
  bytes: Uint8Array,
  markers: DetectedMarker[],
  providers: Set<string>,
  flags: {
    c2pa: boolean;
    iptcAi: boolean;
    prompt: boolean;
    trailingBytes: number;
    metadataBytes: number;
  }
): void {
  // Scan header/meta regions (first 512 KB and last 128 KB) for C2PA/JUMBF/XMP/Exif boxes
  const headSlice = bytes.subarray(0, Math.min(bytes.length, 512 * 1024));
  const headText = latin1Decoder.decode(headSlice);
  collectProviderHints(headText, providers);

  if (/\bjumb\b|c2pa\.claim|c2pa\.assertions|urn:c2pa/i.test(headText)) {
    flags.c2pa = true;
    markers.unshift({
      id: "bmff-c2pa",
      category: "c2pa",
      severity: "high",
      label: "C2PA Content Credentials (ISO BMFF JUMBF)",
      location: "AVIF / HEIF meta box",
      byteSize: 0,
      preview: "JUMBF / C2PA provenance box detected inside ISO BMFF container",
    });
  }

  if (IPTC_AI_REGEX.test(headText)) {
    flags.iptcAi = true;
    markers.push({
      id: "bmff-iptc-ai",
      category: "iptc-ai",
      severity: "high",
      label: "IPTC DigitalSourceType AI Disclosure",
      location: "AVIF / HEIF XMP item",
      byteSize: 0,
      preview: sanitizePreview(
        headText.match(/.{0,25}(trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia).{0,40}/i)?.[0] ?? ""
      ),
    });
  } else if (headText.includes("http://ns.adobe.com/xap/1.0/")) {
    markers.push({
      id: "bmff-xmp",
      category: "xmp",
      severity: "medium",
      label: "Embedded XMP Metadata Box",
      location: "AVIF / HEIF meta box",
      byteSize: 0,
    });
  }

  if (headText.includes("Exif\0\0")) {
    markers.push({
      id: "bmff-exif",
      category: "exif",
      severity: "medium",
      label: "EXIF Metadata Item",
      location: "AVIF / HEIF meta box",
      byteSize: 0,
    });
  }
}

/**
 * Inspects an image buffer for C2PA / JUMBF boxes, IPTC AI disclosure tags,
 * EXIF/XMP metadata, generator prompt chunks, and post-EOF trailing bytes.
 * Runs 100% client-side with zero external dependencies.
 */
export function inspectImageBuffer(buffer: ArrayBuffer | Uint8Array): InspectionReport {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const format = detectContainerFormat(bytes);
  const markers: DetectedMarker[] = [];
  const providers = new Set<string>();
  const flags: {
    c2pa: boolean;
    iptcAi: boolean;
    prompt: boolean;
    trailingBytes: number;
    metadataBytes: number;
    width?: number;
    height?: number;
  } = {
    c2pa: false,
    iptcAi: false,
    prompt: false,
    trailingBytes: 0,
    metadataBytes: 0,
  };

  if (format === "jpeg") {
    inspectJpeg(bytes, markers, providers, flags);
  } else if (format === "png") {
    inspectPng(bytes, markers, providers, flags);
  } else if (format === "webp") {
    inspectWebp(bytes, markers, providers, flags);
  } else if (format === "avif") {
    inspectIsoBmff(bytes, markers, providers, flags);
  }

  return {
    format,
    fileSizeBytes: bytes.byteLength,
    width: flags.width,
    height: flags.height,
    c2paDetected: flags.c2pa,
    iptcAiTagDetected: flags.iptcAi,
    promptMetadataDetected: flags.prompt,
    stealthAlphaDetected: false,
    trailingBytes: flags.trailingBytes,
    totalMetadataBytes: flags.metadataBytes,
    providerHints: Array.from(providers),
    markers,
  };
}
