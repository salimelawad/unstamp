# Unstamp (`unstamp.vercel.app`)

100% client-side web application for inspecting and removing explicit and implicit non-visible AI watermarks and provenance metadata from photos — directly inside the browser with **zero server uploads**.

## Key Features

- **100% Client-Side Privacy:** All binary container parsing, metadata stripping, pixel resampling, and ZIP packaging run locally in your browser via Web Workers (`OffscreenCanvas`). Photos never leave your device.
- **Unlimited Bulk Processing:** Upload any number of photos of any size via drag-and-drop, file picker, or clipboard paste (`Ctrl+V`). Everything runs in your own browser memory with zero server compute or bandwidth limits.
- **Automatic Light & Dark Theme:** Follows the user's system `prefers-color-scheme` automatically.
- **Multi-Language Support (8 Languages + RTL):** Auto-detects browser language with instant switching between English, Spanish, Arabic (RTL), French, German, Portuguese, Japanese, and Simplified Chinese.
- **Deep Forensic Pre-Inspection:** Detects C2PA / Content Credentials (`APP11`, `caBX`, RIFF/BMFF JUMBF boxes), IPTC `DigitalSourceType` (`trainedAlgorithmicMedia`), EXIF/XMP/Photoshop IRB metadata, ComfyUI/A1111/InvokeAI/Midjourney PNG chunks, NovelAI stealth alpha-channel LSB payloads, and post-EOF trailing bytes.
- **Three Cleaning Modes:**
  1. **Metadata & C2PA Strip (Lossless / Clean):** Lossless binary container stripping for JPEG/PNG or clean raster re-encode.
  2. **Balanced Unstamp (Recommended):** Full metadata/C2PA purge + imperceptible sub-pixel geometric resampling + luminance-masked micro-dither.
  3. **Deep Signal Scrambler (Maximum):** Adds non-linear micro-warp, edge-preserving spectral smoothing, and intermediate DCT re-quantization.
- **Post-Clean Verification & Visual Diff:** Re-scans every cleaned output to verify `0 markers remaining`, reports PSNR visual fidelity, and includes an interactive before/after split comparison modal + bulk `.zip` download.

## Research Folder

See [`research/README.md`](./research/README.md) for our maintained documentation on how major AI image creation and editing tools embed non-visible watermarks across metadata, provenance containers, and pixel domains.

## Local Development

```bash
npm install
npm run dev
```

Run tests and production verification:

```bash
npm test
npm run typecheck
npm run build
```

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in Vercel and name the project **`unstamp`** (deploys to `unstamp.vercel.app`).
3. No environment variables or serverless backend configuration are required — everything executes in the user's browser.
