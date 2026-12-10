export type CleaningMode = "metadata-only" | "balanced" | "deep";

export type OutputFormat =
  | "original"
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export type ImageContainerFormat =
  | "jpeg"
  | "png"
  | "webp"
  | "avif"
  | "bmp"
  | "gif"
  | "unknown";

export type MarkerSeverity = "high" | "medium" | "info";

export type MarkerCategory =
  | "c2pa"
  | "iptc-ai"
  | "prompt-metadata"
  | "xmp"
  | "exif"
  | "photoshop"
  | "stealth-lsb"
  | "trailing-data"
  | "comment";

export interface DetectedMarker {
  id: string;
  category: MarkerCategory;
  severity: MarkerSeverity;
  label: string;
  location: string;
  byteSize: number;
  preview?: string;
}

export interface InspectionReport {
  format: ImageContainerFormat;
  fileSizeBytes: number;
  width?: number;
  height?: number;
  c2paDetected: boolean;
  iptcAiTagDetected: boolean;
  promptMetadataDetected: boolean;
  stealthAlphaDetected: boolean;
  trailingBytes: number;
  totalMetadataBytes: number;
  providerHints: string[];
  markers: DetectedMarker[];
}

export interface CleanOptions {
  mode: CleaningMode;
  outputFormat: OutputFormat;
  jpegQuality: number; // 0.7 - 0.98
}

export interface CleanResult {
  blob: Blob;
  fileName: string;
  mimeType: string;
  width: number;
  height: number;
  originalSizeBytes: number;
  cleanedSizeBytes: number;
  methodUsed: "lossless-binary" | "canvas-reencode" | "balanced-pixel" | "deep-pixel";
  processingTimeMs: number;
  psnrDb?: number;
  postInspection: InspectionReport;
}

export type PhotoStatus =
  | "inspecting"
  | "ready"
  | "processing"
  | "cleaned"
  | "error";

export interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
  status: PhotoStatus;
  progress: number;
  progressLabel?: string;
  inspection?: InspectionReport;
  cleanedResult?: CleanResult;
  cleanedPreviewUrl?: string;
  error?: string;
}
