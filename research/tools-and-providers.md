# AI Image Creation & Editing Tools: Watermark & Provenance Catalog

> **Last updated:** 2026-12-09  
> Catalog of how major AI image creation platforms, photo editors, local open-weight interfaces, and mobile AI features embed explicit and implicit non-visible markers.

---

## 1. Commercial AI Image Generators

### OpenAI (ChatGPT / GPT Image / DALL-E 3)
- **Cryptographic Provenance:** Embeds cryptographically signed **C2PA (Content Credentials)** manifests stored inside JUMBF boxes (JPEG `APP11` segments or PNG `caBX`/JUMBF structures). The manifest includes the OpenAI signing certificate, generation software agent, timestamp, and `c2pa.created` assertion with `http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia`.
- **Standard Metadata:** Writes corresponding XMP/IPTC provenance indicators where supported by the container.
- **Invisible Pixel Watermark:** OpenAI has deployed internal classification/provenance mechanisms and explored/integrated imperceptible pixel-level watermarking alongside C2PA to improve robustness when metadata is stripped.

### Google (Gemini / Imagen / Vertex AI / Pixel Studio)
- **Cryptographic Provenance:** Embeds signed **C2PA** manifests across Gemini, Imagen, and Vertex AI outputs.
- **Standard Metadata:** Populates IPTC `DigitalSourceType` (`trainedAlgorithmicMedia` for full generations; `compositeWithTrainedAlgorithmicMedia` for AI edits) in XMP/EXIF metadata.
- **Invisible Pixel Watermark:** **Google DeepMind SynthID** is embedded directly into the pixel/latent generation process. SynthID is engineered to survive JPEG compression, cropping, resizing, color grading, and screenshots, and is verified via Google's proprietary detection model.

### Adobe (Firefly / Adobe Express)
- **Cryptographic Provenance:** Adobe is a founding member of C2PA and attaches full **Content Credentials** (JUMBF superboxes with ingredient chains, action logs, and cryptographic hard bindings) to Firefly exports.
- **Standard Metadata:** Embeds rich XMP (`xmpMM:History`, `photoshop:*`, `iptcExt:DigitalSourceType`) and EXIF software identifiers (`Adobe Firefly`, `Adobe Photoshop`).
- **Invisible Pixel Watermark:** Adobe supports soft-binding / invisible watermark identifiers (including Digimarc/Content Credentials durable lookups) that link stripped images back to cloud-hosted C2PA manifests.

### Meta AI (Imagine / Instagram & Facebook AI Tools)
- **Standard Metadata:** Explicitly injects IPTC `DigitalSourceType` = `trainedAlgorithmicMedia` in XMP metadata so social platforms can auto-label outputs.
- **Invisible Pixel Watermark:** Meta embeds imperceptible watermarks derived from research including **Stable Signature** (fine-tuned latent decoder watermarking) and **Watermark Anything Model (WAM)**, which supports localized pixel-level watermark detection even when only part of an image is AI-generated or spliced.

### Midjourney
- **Cryptographic Provenance:** Does not embed standard signed C2PA manifests by default.
- **Standard Metadata:** Embeds IPTC `DigitalSourceType` (`trainedAlgorithmicMedia`) and writes prompt/job identifiers into PNG text chunks (`Description`, `Author`, `Creation Time`) or XMP `dc:description` / `xmp:CreatorTool`.
- **Invisible Pixel Watermark:** No official cryptographic pixel watermark disclosed; forensic detectors primarily rely on metadata or statistical artifacts.

### Black Forest Labs (FLUX Pro / Ultra / API)
- **Cryptographic Provenance:** Official API endpoints attach **C2PA** manifests and IPTC AI disclosure tags.
- **Open-Weight Deployments (FLUX.1 dev / schnell):** Watermarking depends entirely on the downstream host or UI wrapper (e.g., Replicate, Fal, ComfyUI).

### Stability AI (Stable Diffusion / SDXL / SD3 / Stability API)
- **API Outputs:** Attach C2PA manifests and IPTC metadata.
- **Reference Open-Source Pipeline:** Historically shipped with the `invisible-watermark` Python library (`Watermarker` using **DWT-DCT** or **DWT-DCT-SVD** and optionally **RivaGAN**) embedding a fixed 48-bit string (`SDV2` / `StableDiffusionV1`) in the frequency domain. Community interfaces frequently disable this, though many hosted deployments keep it enabled.

### Ideogram / Recraft / Leonardo / Canva Magic Media
- **Standard Metadata:** Commonly inject `Software`, `CreatorTool`, XMP `DigitalSourceType`, or PNG text chunks identifying the generator.
- **C2PA:** Increasingly adopted across enterprise tiers to comply with EU AI Act Article 50 and California SB 942 transparency mandates.

---

## 2. Local / Open-Source Generation UIs

### Automatic1111 / SD.Next / Forge
- **PNG Chunks:** Writes full generation recipe into an uncompressed PNG `tEXt` (or `iTXt`) chunk keyed as `parameters` (positive prompt, negative prompt, steps, sampler, CFG scale, seed, model hash, LoRAs).
- **JPEG / WebP:** Writes the same string into EXIF `UserComment` (tag `0x9286`).

### ComfyUI
- **PNG Chunks:** Embeds two separate `tEXt` chunks:
  - `prompt`: Full serialized API execution graph (JSON).
  - `workflow`: Complete visual node layout, custom node versions, model filenames, and seeds (JSON).
- **WebP / FLAC / JPEG:** Stores `prompt` and `workflow` inside EXIF `Make` / `Model` / `ImageDescription` or XMP chunks depending on save node.

### InvokeAI
- **PNG Chunks:** Writes `invokeai_metadata` and `invokeai_graph` JSON payloads inside PNG `tEXt` chunks.

### NovelAI
- **PNG Chunks & Stealth Alpha-LSB Steganography:** In addition to standard `tEXt` chunks (`Title`, `Description`, `Software: NovelAI`, `Source`, `Comment`), NovelAI famously embeds a **stealth PNGinfo** payload compressed with gzip inside the **least significant bits (LSB) of the PNG alpha channel** (`stealth_pngcomp` / `stealth_pnginfo` magic header). Standard metadata strippers that only delete PNG chunks leave this alpha-channel steganographic payload completely intact!

---

## 3. AI Photo Editing & Mobile Ecosystems

### Adobe Photoshop (Generative Fill / Generative Expand / Neural Filters) & Lightroom AI
- **Cryptographic Provenance:** Automatically attaches or updates a **C2PA Content Credentials** manifest recording `c2pa.edited` / `c2pa.placed` actions with `compositeWithTrainedAlgorithmicMedia`.
- **Standard Metadata:** Appends detailed XMP `xmpMM:History` entries (`stEvt:softwareAgent`, `stEvt:action`), Photoshop `APP13` IRB blocks, and IPTC `DigitalSourceType`.

### Google Photos (Magic Editor / Reimagine / Best Take)
- **Standard Metadata:** Injects IPTC `DigitalSourceType` (`compositeWithTrainedAlgorithmicMedia` or `trainedAlgorithmicMedia`) into XMP metadata (`GCreations` / `iptcExt`).
- **Invisible Pixel Watermark:** Applies **SynthID** to images edited with generative features like Reimagine.

### Apple Intelligence (Image Playground / Photos Clean Up)
- **Cryptographic Provenance:** Embeds **C2PA** manifests and EXIF/XMP provenance metadata marking fully generated assets (`Image Playground`) and AI-retouched photos (`Clean Up` tool).

### Samsung Galaxy AI (Generative Edit / Sketch to Image)
- **Standard Metadata:** Writes EXIF/XMP/IPTC tags (`DigitalSourceType`, Samsung software tags) indicating generative modification alongside an optional visible sparkle watermark.
