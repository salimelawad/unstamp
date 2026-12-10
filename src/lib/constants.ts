export const ACCEPTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/bmp",
  "image/gif",
] as const;

export const CLEANING_MODES = [
  {
    id: "metadata-only" as const,
    label: "Metadata only",
    shortDesc:
      "Losslessly strips C2PA Content Credentials, EXIF, XMP, IPTC AI flags, PNG prompts, and trailing bytes. Zero visible quality loss.",
  },
  {
    id: "balanced" as const,
    label: "Balanced",
    shortDesc:
      "Strips all metadata & C2PA plus applies subtle sub-pixel resampling and micro-dither to disrupt invisible pixel-grid watermarks.",
  },
  {
    id: "deep" as const,
    label: "Deep",
    shortDesc:
      "Maximum client-side pixel disruption using micro-warp, spectral smoothing, and fresh DCT re-quantization. Best-effort for neural watermarks.",
  },
] as const;

export const OUTPUT_FORMATS = [
  { id: "original" as const, label: "Original format" },
  { id: "image/jpeg" as const, label: "JPEG (.jpg)" },
  { id: "image/png" as const, label: "PNG (.png)" },
  { id: "image/webp" as const, label: "WebP (.webp)" },
] as const;
