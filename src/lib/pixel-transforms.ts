/**
 * Pure typed-array pixel processing functions for detecting stealth alpha-LSB
 * payloads and disrupting invisible spatial/frequency watermarks client-side.
 * Zero DOM dependencies — runs inside Web Workers and Node unit tests.
 */

const STEALTH_SIGNATURES = ["stealth_pngcomp", "stealth_pnginfo"];

/**
 * Detects NovelAI-style stealth PNG metadata hidden in the least significant bit
 * of the PNG alpha channel (read top-to-bottom, left-to-right).
 */
export function detectStealthAlphaLsb(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): boolean {
  if (width < 16 || height < 16 || rgba.length < width * height * 4) {
    return false;
  }

  // Extract first 15 bytes (120 bits) column-by-column from alpha channel LSB
  const bitCount = 15 * 8;
  let byteVal = 0;
  let bitsCollected = 0;
  let chars = "";

  outer: for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4 + 3;
      const bit = rgba[idx] & 1;
      byteVal = (byteVal << 1) | bit;
      bitsCollected++;

      if (bitsCollected % 8 === 0) {
        chars += String.fromCharCode(byteVal);
        byteVal = 0;
        if (bitsCollected >= bitCount) {
          break outer;
        }
      }
    }
  }

  return STEALTH_SIGNATURES.some((sig) => chars.startsWith(sig));
}

/**
 * Scrubs hidden LSB payloads in opaque/near-opaque alpha channels (alpha >= 254 -> 255)
 * without altering true transparency.
 */
export function scrubAlphaLsb(rgba: Uint8ClampedArray): number {
  let scrubbed = 0;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] === 254) {
      rgba[i] = 255;
      scrubbed++;
    }
  }
  return scrubbed;
}

/**
 * Fast, deterministic PRNG (xorshift32) seeded per image so processing is fast
 * and reproducible without slow crypto calls inside tight pixel loops.
 */
function createRng(seed: number): () => number {
  let state = (seed | 0) || 0x9e3779b9;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

/**
 * Applies zero-mean triangular-PDF luminance-masked micro-dither to RGB channels
 * and scrubs opaque alpha LSBs. Disrupts spatial LSB and weak residual signals
 * while keeping perceptual quality very high.
 */
export function applyPerceptualMicroDither(
  rgba: Uint8ClampedArray,
  strength: number,
  seed: number
): void {
  const rand = createRng(seed);
  const len = rgba.length;

  for (let i = 0; i < len; i += 4) {
    const a = rgba[i + 3];
    if (a === 254) {
      rgba[i + 3] = 255;
    }
    if (a === 0) continue;

    // Triangular distribution in [-1, 1] centered at 0
    const rNoise = (rand() + rand() - 1) * strength;
    const gNoise = (rand() + rand() - 1) * strength * 0.85;
    const bNoise = (rand() + rand() - 1) * strength * 1.1;

    rgba[i] = Math.max(0, Math.min(255, Math.round(rgba[i] + rNoise)));
    rgba[i + 1] = Math.max(0, Math.min(255, Math.round(rgba[i + 1] + gNoise)));
    rgba[i + 2] = Math.max(0, Math.min(255, Math.round(rgba[i + 2] + bNoise)));
  }
}

/**
 * Applies an imperceptible low-frequency sinusoidal micro-warp with bilinear
 * interpolation. Breaks fixed spatial grids, DCT block boundaries, and
 * template-based watermark synchronization without visible distortion.
 */
export function applyMicroWarp(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  amplitudePx: number,
  seed: number
): Uint8ClampedArray {
  const dst = new Uint8ClampedArray(src.length);
  const rand = createRng(seed ^ 0x517cc1b7);
  const phaseX = rand() * Math.PI * 2;
  const phaseY = rand() * Math.PI * 2;
  const freqX = (Math.PI * 2) / Math.max(120, width * 0.45);
  const freqY = (Math.PI * 2) / Math.max(120, height * 0.45);

  const maxX = width - 1;
  const maxY = height - 1;

  for (let y = 0; y < height; y++) {
    const dxRow = Math.sin(y * freqY + phaseY) * amplitudePx;
    for (let x = 0; x < width; x++) {
      const dyCol = Math.cos(x * freqX + phaseX) * amplitudePx;

      let sx = x + dxRow;
      let sy = y + dyCol;
      if (sx < 0) sx = 0;
      else if (sx > maxX) sx = maxX;
      if (sy < 0) sy = 0;
      else if (sy > maxY) sy = maxY;

      const x0 = sx | 0;
      const y0 = sy | 0;
      const x1 = x0 < maxX ? x0 + 1 : maxX;
      const y1 = y0 < maxY ? y0 + 1 : maxY;
      const fx = sx - x0;
      const fy = sy - y0;
      const invFx = 1 - fx;
      const invFy = 1 - fy;

      const w00 = invFx * invFy;
      const w10 = fx * invFy;
      const w01 = invFx * fy;
      const w11 = fx * fy;

      const i00 = (y0 * width + x0) * 4;
      const i10 = (y0 * width + x1) * 4;
      const i01 = (y1 * width + x0) * 4;
      const i11 = (y1 * width + x1) * 4;
      const outIdx = (y * width + x) * 4;

      dst[outIdx] =
        src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11;
      dst[outIdx + 1] =
        src[i00 + 1] * w00 +
        src[i10 + 1] * w10 +
        src[i01 + 1] * w01 +
        src[i11 + 1] * w11;
      dst[outIdx + 2] =
        src[i00 + 2] * w00 +
        src[i10 + 2] * w10 +
        src[i01 + 2] * w01 +
        src[i11 + 2] * w11;
      const alpha =
        src[i00 + 3] * w00 +
        src[i10 + 3] * w10 +
        src[i01 + 3] * w01 +
        src[i11 + 3] * w11;
      dst[outIdx + 3] = alpha >= 254 ? 255 : alpha;
    }
  }

  return dst;
}

/**
 * Lightweight 3×3 edge-preserving high-frequency attenuation followed by subtle
 * contrast restoration. Suppresses fine high-frequency watermark carriers while
 * preserving edges and perceived sharpness.
 */
export function applyEdgePreservingSpectralClean(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  blendStrength = 0.32,
  sharpenAmount = 0.22
): Uint8ClampedArray {
  const dst = new Uint8ClampedArray(src.length);
  dst.set(src);

  const threshold = 26; // preserve sharp edges above this luma delta

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const cIdx = (y * width + x) * 4;
      const cr = src[cIdx];
      const cg = src[cIdx + 1];
      const cb = src[cIdx + 2];

      let sumR = cr * 2;
      let sumG = cg * 2;
      let sumB = cb * 2;
      let weightSum = 2;

      // 4-connected + diagonal neighbors with range gating (fast bilateral approximation)
      const offsets = [
        -4,
        4,
        -width * 4,
        width * 4,
        (-width - 1) * 4,
        (-width + 1) * 4,
        (width - 1) * 4,
        (width + 1) * 4,
      ];

      for (let k = 0; k < 8; k++) {
        const nIdx = cIdx + offsets[k];
        const nr = src[nIdx];
        const ng = src[nIdx + 1];
        const nb = src[nIdx + 2];
        const diff =
          (Math.abs(nr - cr) + Math.abs(ng - cg) + Math.abs(nb - cb)) * 0.3333;
        if (diff < threshold) {
          const w = k < 4 ? 1.0 : 0.65;
          sumR += nr * w;
          sumG += ng * w;
          sumB += nb * w;
          weightSum += w;
        }
      }

      const avgR = sumR / weightSum;
      const avgG = sumG / weightSum;
      const avgB = sumB / weightSum;

      // Blend smoothed value (suppresses fine watermark carrier)
      const smoothR = cr + (avgR - cr) * blendStrength;
      const smoothG = cg + (avgG - cg) * blendStrength;
      const smoothB = cb + (avgB - cb) * blendStrength;

      // Subtle unsharp detail recovery on strong structural edges
      const edgeR = cr - avgR;
      const edgeG = cg - avgG;
      const edgeB = cb - avgB;
      const edgeMag = (Math.abs(edgeR) + Math.abs(edgeG) + Math.abs(edgeB)) * 0.3333;
      const sharpFactor = edgeMag > 14 ? sharpenAmount : 0;

      dst[cIdx] = Math.max(0, Math.min(255, Math.round(smoothR + edgeR * sharpFactor)));
      dst[cIdx + 1] = Math.max(0, Math.min(255, Math.round(smoothG + edgeG * sharpFactor)));
      dst[cIdx + 2] = Math.max(0, Math.min(255, Math.round(smoothB + edgeB * sharpFactor)));
      dst[cIdx + 3] = src[cIdx + 3] >= 254 ? 255 : src[cIdx + 3];
    }
  }

  return dst;
}

/**
 * Computes Peak Signal-to-Noise Ratio (PSNR) in dB between two equal-sized RGBA buffers.
 * Values > 35 dB indicate very high visual fidelity.
 */
export function computePsnrDb(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray
): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 99;

  // Sample stride for very large images to stay sub-5ms
  const pixelCount = len >>> 2;
  const stridePixels = Math.max(1, Math.floor(pixelCount / 250000));
  const strideBytes = stridePixels * 4;

  let mseSum = 0;
  let samples = 0;

  for (let i = 0; i < len; i += strideBytes) {
    const dr = a[i] - b[i];
    const dg = a[i + 1] - b[i + 1];
    const db = a[i + 2] - b[i + 2];
    mseSum += dr * dr + dg * dg + db * db;
    samples += 3;
  }

  const mse = mseSum / Math.max(1, samples);
  if (mse <= 0.0001) return 99;
  return Number((10 * Math.log10((255 * 255) / mse)).toFixed(1));
}
