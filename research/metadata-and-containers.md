# Binary Container & Metadata Structures

> **Last updated:** 2026-12-09  
> Low-level reference of where AI provenance manifests, standard photo metadata, and hidden container payloads live across major web image formats.

---

## 1. C2PA & JUMBF (ISO/IEC 19566-5)

C2PA Content Credentials are packaged inside a **JUMBF (JPEG Universal Metadata Box Format)** superbox (`jumb`). Inside a `jumb` superbox:
1. **Description Box (`jumd`):** 16-byte UUID identifying the payload type (e.g., C2PA Manifest Store UUID `63327061-0011-0010-8000-00AA00389B71` — ASCII prefix `c2pa`), toggles byte, and optional label (`c2pa`).
2. **Content Boxes:** CBOR-encoded assertions (`c2pa.assertions`, `c2pa.claim`, `c2pa.signature` using COSE / X.509 certificate chains), optional embedded thumbnails, and hard-binding cryptographic hashes (`c2pa.hash.data` or `c2pa.hash.bmff.v2`) covering the image byte ranges.

Because JUMBF boxes are stored in format-specific application segments or chunks rather than standard EXIF IFDs, basic EXIF strippers frequently miss them.

---

## 2. Format-by-Format Binary Layout

### JPEG / JFIF (`.jpg`, `.jpeg`)
JPEG files consist of marker segments starting with `0xFF`:
- **`0xFFE0` (`APP0`):** JFIF header (safe/structural).
- **`0xFFE1` (`APP1`):**
  - `Exif\0\0`: TIFF/EXIF tags (`Software`, `Make`, `Model`, `UserComment`, GPS, camera serials).
  - `http://ns.adobe.com/xap/1.0/\0`: **XMP XML packet** — primary carrier for IPTC `DigitalSourceType` (`trainedAlgorithmicMedia`, `compositeWithTrainedAlgorithmicMedia`), Adobe `xmpMM:History`, `CreatorTool`, and Google `GCreations`.
  - `http://ns.adobe.com/xmp/extension/\0`: Extended XMP packets (large edit histories / embedded data).
- **`0xFFE2` (`APP2`):** ICC color profiles (`ICC_PROFILE\0` — preserve if color accuracy matters, or normalize to sRGB) and MPF multi-picture thumbnails.
- **`0xFFEB` (`APP11`):** **C2PA / JUMBF container segments** (`JP` marker header + box instance + `jumb` / `c2pa` payload). Multiple `APP11` segments may be chained when a manifest exceeds 64 KB.
- **`0xFFED` (`APP13`):** Photoshop IRB (`Photoshop 3.0\0`) containing legacy IPTC-IIM (`8BIM`) records and Photoshop metadata.
- **`0xFFFE` (`COM`):** Arbitrary comment strings (sometimes used by generators/scripts).
- **Trailing bytes after `0xFFD9` (`EOI`):** Occasionally used for appended sidecar data or hidden archives.

**Clean Stripping Strategy:**
- *Lossless container strip:* Retain only `SOI`, `APP0`, `DQT`, `DHT`, `DRI`, `SOF*`, `SOS` + entropy-coded scan data, `EOI` (optionally preserving standard `ICC_PROFILE` if not containing custom tags). Drop all `APP1`, `APP11` (C2PA/JUMBF), `APP13`, `APP14`/`APP12`, `COM`, and trailing post-EOI bytes.
- *Full re-encode:* Decode raster pixels to RGB canvas and encode fresh JPEG/WebP/PNG. Automatically eradicates every container marker, JUMBF box, custom quantization table fingerprint, and trailing byte.

---

### PNG (`.png`)
PNG begins with the 8-byte signature `89 50 4E 47 0D 0A 1A 0A`, followed by chunks `[4-byte length][4-byte ASCII type][data][4-byte CRC32]`.

**Critical Chunks (required to render):** `IHDR`, `PLTE` (indexed), `IDAT`, `IEND` (plus transparency `tRNS` and optional color space `sRGB`/`gAMA`/`cHRM`).

**Ancillary Chunks Carrying AI / Provenance Markers:**
- **`caBX`:** Official C2PA JUMBF box chunk for PNG.
- **`tEXt`:** Uncompressed `keyword\0value` strings — heavily used by Automatic1111 (`parameters`), ComfyUI (`prompt`, `workflow`), InvokeAI (`invokeai_metadata`), Midjourney (`Description`, `Author`), and NovelAI (`Software`, `Comment`).
- **`iTXt`:** International UTF-8 text chunks — carries **XMP packets** (`XML:com.adobe.xmp`), IPTC `DigitalSourceType`, and Unicode prompts.
- **`zTXt`:** Zlib-compressed text metadata.
- **`eXIf`:** Raw EXIF TIFF payload.
- **`tIME`:** Last-modification timestamp.
- **Stealth Alpha-Channel LSB (NovelAI):** Encodes compressed JSON into the least significant bit of the alpha channel (`rgba[3] & 1`), starting with magic string `stealth_pngcomp` or `stealth_pnginfo` read column-by-column. Requires pixel-level alpha normalization (forcing opaque pixels to `255` or scrubbing alpha LSBs) rather than chunk removal alone.

---

### WebP (`.webp`)
WebP uses the **RIFF** container (`RIFF` + size + `WEBP` followed by 4-byte FourCC chunks).
- **Image Chunks:** `VP8 ` (lossy), `VP8L` (lossless), `VP8X` (extended feature flags), `ALPH`, `ANIM`, `ANMF`.
- **Metadata / Provenance Chunks:**
  - `EXIF`: Raw EXIF TIFF data.
  - `XMP `: XMP XML packet (carries IPTC `DigitalSourceType` and Adobe/Google/Meta AI tags).
  - `C2PA` / `JUMB` (or embedded inside `XMP ` / extended chunks): C2PA Content Credentials manifest store.
  - `ICCP`: Color profile.

*Note:* When stripping chunks directly from a `VP8X` WebP file, the `VP8X` feature flag bitmask (`EXIF` bit 3, `XMP` bit 2) must also be cleared so decoders remain spec-compliant. Decoding to canvas and re-encoding produces a guaranteed clean WebP container with zero metadata chunks.

---

### AVIF & HEIF (`.avif`, `.heic`, `.heif`)
Based on **ISO BMFF (ISO/IEC 14496-12)** box hierarchies (`ftyp`, `meta`, `mdat`):
- **`meta` box:** Contains item location (`iloc`), item info (`iinf`), and references to `Exif`, `mime` (`application/rdf+xml` for XMP), and `c2pa` / `jumb` JUMBF boxes.
- **Stripping:** Decoding in the browser (`createImageBitmap`) and re-encoding cleanly to PNG, JPEG, or WebP completely discards the ISO BMFF `meta` tree, EXIF, XMP, and C2PA JUMBF boxes.

---

## 3. High-Signal AI Detection Keywords in Metadata

When inspecting files client-side before cleaning, the following signatures strongly indicate AI generation/editing or cryptographic provenance:
- **C2PA / JUMBF:** `c2pa`, `jumb`, `jumd`, `c2pa.claim`, `c2pa.assertions`, `c2pa.signature`, `Content Credentials`, `cai`, `caBX`.
- **IPTC Digital Source Type:** `trainedAlgorithmicMedia`, `compositeWithTrainedAlgorithmicMedia`, `algorithmicMedia`, `http://cv.iptc.org/newscodes/digitalsourcetype/`.
- **Generator Signatures:** `OpenAI`, `DALL-E`, `ChatGPT`, `Google`, `Imagen`, `Gemini`, `SynthID`, `Adobe Firefly`, `Generative Fill`, `Midjourney`, `Stable Diffusion`, `ComfyUI`, `Automatic1111`, `InvokeAI`, `NovelAI`, `Black Forest Labs`, `FLUX`, `Meta AI`, `Apple Image Playground`, `Galaxy AI`.
- **Local Prompt Keys:** `parameters`, `workflow`, `prompt`, `CFG scale:`, `Negative prompt:`, `Steps:`, `Sampler:`, `Seed:`, `stealth_pngcomp`, `stealth_pnginfo`.
