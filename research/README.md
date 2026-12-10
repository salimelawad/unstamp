# AI Image Watermarking & Provenance Research

> **Last updated:** 2026-12-09  
> **Scope:** Non-visible (explicit metadata, cryptographic provenance containers, and imperceptible pixel-level) watermarks injected by AI image creation and editing tools. Visible overlays/badges are intentionally excluded.

## Executive Summary

Modern AI image creation and editing platforms rely on a **defense-in-depth, multi-layer architecture** to mark images as AI-generated or AI-edited:

| Layer | Mechanism | Examples | Removal Reliability (Client-Side) |
| :--- | :--- | :--- | :--- |
| **Layer 1: Standard Metadata** | EXIF, XMP, IPTC, PNG text chunks, JPEG comments | IPTC `DigitalSourceType` (`trainedAlgorithmicMedia`), ComfyUI `workflow` JSON, A1111 `parameters`, Adobe XMP history | **100% deterministic** via binary chunk stripping or clean canvas re-encoding |
| **Layer 2: Cryptographic Provenance** | C2PA / Content Credentials stored in JUMBF boxes | OpenAI, Adobe Firefly/Photoshop, Google Imagen/Gemini, Black Forest Labs API, Apple Image Playground | **100% deterministic** via JUMBF container removal (`APP11`, `caBX`, RIFF/BMFF boxes) or raster re-encoding |
| **Layer 3: Trailing / Container Side-Channels** | Bytes appended after EOF (`EOI`/`IEND`), ICC profile comments, custom ancillary chunks | NovelAI stealth PNG alpha-LSB, custom platform markers, orphaned XMP packets | **100% deterministic** via raster decode + clean re-encode (plus alpha-channel LSB scrubbing for PNGs) |
| **Layer 4: Imperceptible Pixel Watermarks** | Frequency-domain (DWT-DCT), neural encoder-decoder (RivaGAN, WAM), latent/decoder (Stable Signature), diffusion noise-space (Tree-Ring), proprietary perceptual signals (SynthID) | Google SynthID, Meta WAM / Stable Signature, Stability `invisible-watermark`, Digimarc | **Probabilistic / quality trade-off** — fragile/classical frequency watermarks are strongly disrupted by micro-geometric resampling + frequency/dither perturbations + re-quantization; neural/generative watermarks resist light edits and can only have detection confidence reduced at increasing perceptual cost |

## Research Directory Contents

1. [`tools-and-providers.md`](./tools-and-providers.md) — Provider-by-provider catalog of AI image generators, editors, and mobile ecosystems detailing exact metadata tags, provenance standards, and pixel watermarks each tool injects.
2. [`metadata-and-containers.md`](./metadata-and-containers.md) — Binary specifications for JPEG, PNG, WebP, and AVIF/HEIF containers showing where C2PA/JUMBF, IPTC, XMP, EXIF, and generator-specific payloads reside and how clean stripping works.
3. [`pixel-level-watermarks.md`](./pixel-level-watermarks.md) — Technical breakdown of invisible pixel-level watermarking algorithms, robustness profiles, and client-side signal disruption strategies.

## Quick Reference Matrix

| Tool / Platform | Type | C2PA / JUMBF | IPTC / XMP / EXIF AI Tags | PNG Text / Custom Chunks | Invisible Pixel Watermark |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **OpenAI (ChatGPT / GPT Image / DALL-E 3)** | Generator / Editor | Yes | Yes (XMP / IPTC) | No | Reported SynthID / proprietary signals |
| **Google (Gemini / Imagen / Magic Editor)** | Generator / Editor | Yes | Yes (IPTC `DigitalSourceType`) | No | **SynthID** (pixel/latent) |
| **Adobe (Firefly / Photoshop Gen Fill)** | Generator / Editor | Yes (Core C2PA) | Yes (XMP + IPTC) | No | Optional Content Credentials cloud/invisible binding |
| **Meta AI (Imagine / Edit)** | Generator / Editor | Partial / Platform | Yes (IPTC `trainedAlgorithmicMedia`) | No | **Stable Signature / WAM** |
| **Black Forest Labs (FLUX API)** | Generator | Yes (API) | Yes (API) | Depends on UI | Host-dependent |
| **Stability AI (API / SD / SDXL)** | Generator | Yes (API) | Yes (API) | Open-weight UIs | Legacy `invisible-watermark` (DWT-DCT / RivaGAN) |
| **ComfyUI / Automatic1111 / Forge / InvokeAI** | Local Generator | Optional plugin | Optional | **Yes** (`parameters`, `prompt`, `workflow`, `invokeai_metadata`) | Optional (`invisible-watermark` / Stega) |
| **Midjourney** | Generator | No (standard) | Yes (IPTC `DigitalSourceType` / `Description`) | PNG `Description`, `Author` | None officially disclosed |
| **Apple (Image Playground / Clean Up)** | Generator / Editor | Yes | Yes (EXIF/XMP) | No | None publicly documented |
| **Samsung Galaxy AI (Photo Assist)** | Mobile Editor | Emerging / IPTC | Yes (EXIF/XMP/IPTC) | No | Primarily metadata (+ visible badge toggle) |

## Maintenance Policy

When new AI image tools or updated watermarking schemes are released, update the corresponding section in `tools-and-providers.md`, verify any new binary container identifiers in `metadata-and-containers.md`, and keep the client-side detector signatures in `src/lib/inspector.ts` synchronized with this research.
