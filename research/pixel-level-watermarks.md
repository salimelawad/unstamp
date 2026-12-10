# Imperceptible Pixel-Level Watermarks & Client-Side Signal Analysis

> **Last updated:** 2026-12-09  
> Technical overview of cryptographic and perceptual pixel-level watermarks, why they survive simple metadata stripping, and the engineering trade-offs of browser-side signal disruption.

---

## 1. Taxonomy of Invisible Pixel Watermarks

Unlike C2PA or EXIF metadata, pixel-level watermarks alter the actual raster pixel values (spatial, frequency, or latent representations) so the hidden signal persists through container conversion and basic re-saving.

### A. Spatial LSB Steganography
- **How it works:** Encodes bits directly into the least significant bit(s) of RGB or Alpha channels (e.g., NovelAI `stealth_pngcomp` in alpha LSB).
- **Robustness:** Extremely fragile. Destroyed instantly by lossy compression (JPEG/WebP), scaling, or explicit LSB randomization / opaque alpha normalization.

### B. Classical Frequency-Domain Watermarks (DWT-DCT / DWT-DCT-SVD)
- **Used by:** Stability AI's reference `invisible-watermark` library, traditional copyright markers.
- **How it works:** Converts image blocks (typically U/V chroma or Y luminance channels) into Discrete Wavelet Transform (Haar/db1) sub-bands and applies 2D Discrete Cosine Transform (DCT), perturbing mid-frequency coefficients to encode a 32–64 bit payload.
- **Robustness:** Survives mild JPEG compression and light additive noise.
- **Vulnerabilities:** **Synchronization-dependent.** Sub-pixel geometric resampling (e.g., tiny rotation of `0.25°–0.6°` or slight crop + bicubic/Lanczos resize back to original dimensions) shifts the 8×8 DCT / wavelet block grid and severely degrades or completely breaks bit extraction. Combined with subtle frequency smoothing + fresh DCT re-quantization, detection accuracy drops toward random chance.

### C. Deep Neural Encoder-Decoder Watermarks (RivaGAN, StegaStamp, HiDDeN, Meta WAM)
- **Used by:** Meta AI (**Watermark Anything Model / WAM**), research/commercial watermarking SDKs.
- **How it works:** An end-to-end CNN/Transformer encoder injects spatially adaptive perturbations across textures and edges; a trained decoder extracts bits (and in WAM's case, per-pixel localization masks) after simulated distortion layers (crops, blur, JPEG, color jitter).
- **Robustness:** High resistance to single mild transforms (basic JPEG re-save, small crops, slight brightness shifts).
- **Vulnerabilities:** Compound spatial + spectral + geometric perturbations (micro-warp / sub-pixel resample + edge-preserving smoothing / bilateral filtering + high-frequency chroma/luma micro-dither + lossy re-quantization) increase Bit Error Rate (BER), though strong removal requires noticeable perceptual modification or neural regeneration.

### D. Generative Latent & Diffusion-Space Fingerprints (Stable Signature, Tree-Ring, SynthID)
- **Stable Signature (Meta):** Fine-tunes the VAE decoder of a diffusion model so every decoded image carries a signature across global feature statistics.
- **Tree-Ring:** Embeds structured concentric patterns in the Fourier transform of the initial Gaussian noise vector $z_T$; detected by DDIM inversion back to noise space.
- **SynthID (Google DeepMind):** Deeply integrated into Imagen/Gemini/Magic Editor pipelines, trained jointly for imperceptibility and survival across crops, screenshots, social recompression, and moderate filters.
- **Robustness:** Very high. No deterministic, lossless browser filter can guarantee 100% removal of a proprietary neural watermark like SynthID without knowing the detector weights or significantly altering image pixels (e.g., via diffusion-based purification / img2img regeneration).

---

## 2. Client-Side Cleaning Pipeline Design (Browser Architecture)

Because **Unstamp** runs **100% client-side** (zero server uploads, preserving full user privacy and supporting files up to **100 MB** without Vercel's 4.5 MB serverless limit), we organize cleaning into three transparent, selectable protection levels so users control the exact quality-vs-disruption trade-off:

### Mode 1: Lossless / Clean Re-Encode (`Metadata & C2PA Strip`)
- **Targets:** 100% of EXIF, XMP, IPTC (`DigitalSourceType`), C2PA / JUMBF (`APP11`, `caBX`, RIFF/BMFF boxes), PNG text chunks (`parameters`, `prompt`, `workflow`, `iTXt`, `zTXt`), Photoshop `APP13`, JPEG `COM`, trailing EOF bytes, and PNG alpha-LSB stealth payloads (`stealth_pngcomp`).
- **Method:**
  - *For JPEG lossless strip (optional fast path)* or *Clean Canvas Raster Re-Encode*: Decodes pixels in a Web Worker (`OffscreenCanvas` / `createImageBitmap`), scrubs opaque alpha LSBs (setting alpha ≥ 254 to 255 to kill NovelAI stealth markers without changing visible appearance), and encodes a brand-new clean container with zero metadata.
- **Visual Impact:** Virtually identical (lossless for PNG; high-quality 95% for JPEG/WebP).

### Mode 2: Balanced (`Metadata + Pixel Grid Disruption`) — *Recommended*
- **Targets:** All Layer 1–3 metadata/provenance + spatial LSB + DWT-DCT / frequency-block watermarks + reduces confidence of weaker neural watermarks.
- **Method (100% in-browser pixel pipeline):**
  1. **Clean Raster Decode:** Strips all container metadata, C2PA JUMBF, and trailing bytes.
  2. **Sub-Pixel Geometric Resampling (Grid Desynchronization):** Applies an imperceptible `0.35°` rotation + `1.2%` zoom-crop and resamples back to exact original dimensions (`imageSmoothingQuality = 'high'`), breaking 8×8 DCT / DWT block alignment and spatial phase locks.
  3. **Chroma/Luma Micro-Dither & LSB Scrubbing:** Applies zero-mean triangular-PDF micro-dither (±1–2 LSB, weighted toward luminance-masked textured regions) plus opaque alpha normalization (`alpha = 255`), destroying spatial LSB steganography and perturbing high-frequency watermark residuals.
  4. **Fresh Quantization Pass:** Re-encodes cleanly into the chosen output format (JPEG/WebP/PNG) with clean standard headers.
- **Visual Impact:** Imperceptible to the human eye (PSNR typically > 36–40 dB).

### Mode 3: Aggressive (`Deep Signal Scrambler`)
- **Targets:** Maximum client-side disruption against frequency-domain and perceptual pixel watermarks without requiring a server-side diffusion model.
- **Method:**
  1. **Clean Raster Decode:** Strips all container metadata & C2PA.
  2. **Non-Linear Micro-Warp + Rotation/Scale Resample:** Subtle sinusoidal sub-pixel displacement field (amplitude `~1.0–1.5 px` across low spatial frequency) combined with `0.7°` rotate + `2.2%` center crop and high-quality resample — specifically defeats fixed-grid and template-matching geometric synchronization.
  3. **Edge-Preserving Denoise + Unsharp Re-Synthesis:** Lightweight 3×3 spatial blur/bilateral-like smoothing in high-frequency detail bands followed by subtle contrast-adaptive sharpening to erase fine high-frequency watermark carriers while keeping perceived crispness.
  4. **Adaptive Perceptual Noise + Intermediate Lossy DCT Cycle:** Runs an intermediate lossy JPEG quantization pass (quality ~82) to discard mid/high-frequency watermark coefficients, followed by subtle film-grain-like dither and final clean export.
- **Visual Impact:** Very slight softening / grain upon close pixel-peeping, while remaining visually faithful at normal viewing scale.

> **Honest Technical Disclosure:** While Modes 1–3 guarantee **100% removal** of all file metadata, C2PA Content Credentials, IPTC/XMP tags, PNG prompt chunks, and stealth alpha-LSB payloads—and strongly disrupt classical frequency/block watermarks—**no client-side signal filter can guarantee 100% eradication of proprietary neural/latent watermarks (such as Google SynthID or Meta WAM)** without substantial visual degradation or full neural re-generation. The UI should communicate this clearly and honestly to users.
