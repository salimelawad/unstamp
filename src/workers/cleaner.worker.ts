/// <reference lib="webworker" />

import {
  stripJpegMetadataLossless,
  stripPngMetadataLossless,
} from "../lib/binary-stripper";
import { buildCleanedFileName, resolveOutputMime } from "../lib/format";
import { inspectImageBuffer } from "../lib/inspector";
import {
  applyEdgePreservingSpectralClean,
  applyMicroWarp,
  applyPerceptualMicroDither,
  computePsnrDb,
  detectStealthAlphaLsb,
  scrubAlphaLsb,
} from "../lib/pixel-transforms";
import type { CleanOptions, CleanResult, InspectionReport } from "../lib/types";

export interface WorkerCleanRequest {
  id: string;
  buffer: ArrayBuffer;
  fileName: string;
  fileType: string;
  options: CleanOptions;
  preInspection: InspectionReport;
}

export interface WorkerProgressMessage {
  id: string;
  type: "progress";
  progress: number;
  label: string;
}

export interface WorkerSuccessMessage {
  id: string;
  type: "done";
  result: CleanResult;
}

export interface WorkerErrorMessage {
  id: string;
  type: "error";
  error: string;
}

type WorkerOutMessage =
  | WorkerProgressMessage
  | WorkerSuccessMessage
  | WorkerErrorMessage;

function emit(msg: WorkerOutMessage): void {
  self.postMessage(msg);
}

async function encodeCanvas(
  canvas: OffscreenCanvas,
  mimeType: "image/jpeg" | "image/png" | "image/webp",
  quality: number
): Promise<Blob> {
  if (mimeType === "image/png") {
    return canvas.convertToBlob({ type: "image/png" });
  }
  return canvas.convertToBlob({ type: mimeType, quality });
}

function drawRotatedCropped(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap | OffscreenCanvas,
  width: number,
  height: number,
  angleDeg: number,
  zoomFactor: number
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(width / 2, height / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(zoomFactor, zoomFactor);
  ctx.drawImage(source, -width / 2, -height / 2, width, height);
  ctx.restore();
}

async function processRequest(req: WorkerCleanRequest): Promise<void> {
  const startedAt = performance.now();
  const { id, buffer, fileName, fileType, options, preInspection } = req;
  const inputBytes = new Uint8Array(buffer);
  const outputMime = resolveOutputMime(
    preInspection.format,
    fileType,
    options.outputFormat
  );
  const cleanedName = buildCleanedFileName(fileName, outputMime);

  emit({ id, type: "progress", progress: 12, label: "Analyzing container structure…" });

  // Fast Path: Lossless binary strip for metadata-only mode when format matches and no stealth alpha LSB
  const canLosslessStrip =
    options.mode === "metadata-only" &&
    !preInspection.stealthAlphaDetected &&
    ((preInspection.format === "jpeg" && outputMime === "image/jpeg") ||
      (preInspection.format === "png" && outputMime === "image/png"));

  if (canLosslessStrip) {
    emit({ id, type: "progress", progress: 50, label: "Stripping binary metadata & C2PA boxes…" });
    const stripped =
      preInspection.format === "jpeg"
        ? stripJpegMetadataLossless(inputBytes)
        : stripPngMetadataLossless(inputBytes);

    if (stripped) {
      emit({ id, type: "progress", progress: 85, label: "Verifying zero markers remain…" });
      const postInspection = inspectImageBuffer(stripped);
      if (postInspection.markers.length === 0) {
        const cleanCopy = new Uint8Array(stripped.byteLength);
        cleanCopy.set(stripped);
        const blob = new Blob([cleanCopy], { type: outputMime });
        emit({
          id,
          type: "done",
          result: {
            blob,
            fileName: cleanedName,
            mimeType: outputMime,
            width: preInspection.width ?? postInspection.width ?? 0,
            height: preInspection.height ?? postInspection.height ?? 0,
            originalSizeBytes: inputBytes.byteLength,
            cleanedSizeBytes: blob.size,
            methodUsed: "lossless-binary",
            processingTimeMs: Math.round(performance.now() - startedAt),
            psnrDb: 99,
            postInspection,
          },
        });
        return;
      }
    }
  }

  // Raster Decode Path (handles stealth alpha, WebP/AVIF, format conversion, balanced & deep modes)
  emit({ id, type: "progress", progress: 22, label: "Decoding raw pixel buffer…" });
  const srcBlob = new Blob([inputBytes], { type: fileType || "image/png" });
  const bitmap = await createImageBitmap(srcBlob);
  const width = bitmap.width;
  const height = bitmap.height;
  const pixelCount = width * height;

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    throw new Error("Unable to initialize 2D OffscreenCanvas context.");
  }

  // Keep reference pixels for PSNR calculation (only if memory-safe <= 25 MP)
  let referencePixels: Uint8ClampedArray | null = null;
  ctx.drawImage(bitmap, 0, 0);
  if (pixelCount <= 25_000_000) {
    const rawData = ctx.getImageData(0, 0, width, height);
    // Double-check stealth alpha on PNGs
    if (preInspection.format === "png") {
      detectStealthAlphaLsb(rawData.data, width, height);
    }
    referencePixels = new Uint8ClampedArray(rawData.data);
  }

  const seed =
    (inputBytes.byteLength ^ (width * 73856093) ^ (height * 19349663)) >>> 0;

  let methodUsed: CleanResult["methodUsed"] = "canvas-reencode";

  if (options.mode === "metadata-only") {
    emit({ id, type: "progress", progress: 60, label: "Scrubbing alpha LSB & rebuilding clean container…" });
    const imgData = ctx.getImageData(0, 0, width, height);
    scrubAlphaLsb(imgData.data);
    ctx.putImageData(imgData, 0, 0);
    methodUsed = "canvas-reencode";
  } else if (options.mode === "balanced") {
    methodUsed = "balanced-pixel";
    emit({ id, type: "progress", progress: 45, label: "Desynchronizing spatial & DCT block grid…" });
    // Sub-pixel rotation + 1.2% zoom crop breaks 8x8 DCT/DWT synchronization imperceptibly
    drawRotatedCropped(ctx, bitmap, width, height, 0.35, 1.014);

    emit({ id, type: "progress", progress: 68, label: "Applying luminance-masked micro-dither…" });
    const imgData = ctx.getImageData(0, 0, width, height);
    applyPerceptualMicroDither(imgData.data, 2.0, seed);
    ctx.putImageData(imgData, 0, 0);
  } else {
    // Deep Signal Scrambler
    methodUsed = "deep-pixel";
    emit({ id, type: "progress", progress: 35, label: "Applying geometric resample & grid desync…" });
    drawRotatedCropped(ctx, bitmap, width, height, 0.65, 1.024);

    emit({ id, type: "progress", progress: 52, label: "Running non-linear micro-warp & spectral clean…" });
    const imgData = ctx.getImageData(0, 0, width, height);
    let working: Uint8ClampedArray = imgData.data;

    // Guard CPU/RAM for ultra-huge images (> 24 MP) so browser never stalls
    if (pixelCount <= 24_000_000) {
      working = applyMicroWarp(working, width, height, 1.15, seed);
      working = applyEdgePreservingSpectralClean(working, width, height, 0.34, 0.22);
    }

    applyPerceptualMicroDither(working, 2.8, seed ^ 0xa5a5a5a5);
    const warpedImg = new ImageData(new Uint8ClampedArray(working), width, height);
    ctx.putImageData(warpedImg, 0, 0);

    // Intermediate lossy DCT cycle (strips mid/high-frequency watermark coefficients)
    emit({ id, type: "progress", progress: 72, label: "Executing DCT frequency re-quantization pass…" });
    const intermediateJpeg = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 0.82,
    });
    const reDecoded = await createImageBitmap(intermediateJpeg);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(reDecoded, 0, 0, width, height);
    reDecoded.close();

    // Final subtle perceptual dither to remove residual JPEG block regularity
    const finalData = ctx.getImageData(0, 0, width, height);
    applyPerceptualMicroDither(finalData.data, 1.4, seed ^ 0x3c6ef372);
    ctx.putImageData(finalData, 0, 0);
  }

  bitmap.close();

  // Compute PSNR if reference was captured
  let psnrDb: number | undefined;
  if (referencePixels && pixelCount <= 25_000_000) {
    const finalPixels = ctx.getImageData(0, 0, width, height).data;
    psnrDb = computePsnrDb(referencePixels, finalPixels);
  }

  emit({ id, type: "progress", progress: 86, label: "Encoding clean image file…" });
  const blob = await encodeCanvas(canvas, outputMime, options.jpegQuality);

  emit({ id, type: "progress", progress: 95, label: "Running post-clean verification scan…" });
  const outBuf = await blob.arrayBuffer();
  const postInspection = inspectImageBuffer(outBuf);

  emit({
    id,
    type: "done",
    result: {
      blob,
      fileName: cleanedName,
      mimeType: outputMime,
      width,
      height,
      originalSizeBytes: inputBytes.byteLength,
      cleanedSizeBytes: blob.size,
      methodUsed,
      processingTimeMs: Math.round(performance.now() - startedAt),
      psnrDb,
      postInspection,
    },
  });
}

self.onmessage = (event: MessageEvent<WorkerCleanRequest>) => {
  processRequest(event.data).catch((err: unknown) => {
    const message =
      err instanceof Error ? err.message : "Unexpected error cleaning image.";
    emit({ id: event.data.id, type: "error", error: message });
  });
};
