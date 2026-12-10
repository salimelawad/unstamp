import type { ImageContainerFormat, OutputFormat } from "./types";

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx++;
  }
  return `${value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${units[unitIdx]}`;
}

export function resolveOutputMime(
  inputFormat: ImageContainerFormat,
  inputMime: string,
  requested: OutputFormat
): "image/jpeg" | "image/png" | "image/webp" {
  if (requested !== "original") return requested;
  if (inputFormat === "jpeg" || inputMime === "image/jpeg") return "image/jpeg";
  if (inputFormat === "png" || inputMime === "image/png") return "image/png";
  if (inputFormat === "webp" || inputMime === "image/webp") return "image/webp";
  // AVIF, BMP, GIF -> clean PNG to preserve fidelity without unsupported browser encoders
  return "image/png";
}

export function mimeToExtension(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/png":
    default:
      return "png";
  }
}

export function buildCleanedFileName(
  originalName: string,
  outputMime: string
): string {
  const ext = mimeToExtension(outputMime);
  const dotIdx = originalName.lastIndexOf(".");
  const base = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const cleanBase = base.replace(/-unstamped$/i, "");
  return `${cleanBase}-unstamped.${ext}`;
}
