import {
  stripJpegMetadataLossless,
  stripPngMetadataLossless,
} from "./binary-stripper";
import { buildCleanedFileName, resolveOutputMime } from "./format";
import { inspectImageBuffer } from "./inspector";
import {
  applyEdgePreservingSpectralClean,
  applyMicroWarp,
  applyPerceptualMicroDither,
  computePsnrDb,
  detectStealthAlphaLsb,
  scrubAlphaLsb,
} from "./pixel-transforms";
import type { CleanOptions, CleanResult, InspectionReport } from "./types";

/**
 * Inspects an uploaded File completely client-side.
 * Runs container binary analysis + optional PNG alpha-channel stealth LSB check.
 */
export async function inspectImageFile(file: File): Promise<InspectionReport> {
  const buffer = await file.arrayBuffer();
  const report = inspectImageBuffer(buffer);

  // Check for NovelAI-style stealth PNG alpha-channel LSB payload on PNG files
  if (report.format === "png" && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      report.width = report.width ?? bitmap.width;
      report.height = report.height ?? bitmap.height;

      if (bitmap.width * bitmap.height <= 30_000_000) {
        const probeW = Math.min(bitmap.width, 256);
        const probeH = Math.min(bitmap.height, 256);
        const canvas = document.createElement("canvas");
        canvas.width = probeW;
        canvas.height = probeH;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(bitmap, 0, 0, probeW, probeH, 0, 0, probeW, probeH);
          const pixels = ctx.getImageData(0, 0, probeW, probeH).data;
          if (detectStealthAlphaLsb(pixels, probeW, probeH)) {
            report.stealthAlphaDetected = true;
            if (!report.providerHints.includes("NovelAI")) {
              report.providerHints.push("NovelAI");
            }
            report.markers.unshift({
              id: "png-stealth-alpha-lsb",
              category: "stealth-lsb",
              severity: "high",
              label: "Stealth Alpha-Channel LSB Payload (NovelAI)",
              location: "PNG Pixel Alpha Channel (Bit 0)",
              byteSize: 0,
              preview:
                "Hidden compressed generation data detected inside alpha-channel LSBs",
            });
          }
        }
      }
      bitmap.close();
    } catch {
      // Non-fatal: fallback to binary-only inspection
    }
  }

  return report;
}

/**
 * Main-thread fallback cleaner for browsers without OffscreenCanvas in Web Workers.
 */
async function cleanImageOnMainThread(
  file: File,
  options: CleanOptions,
  preInspection: InspectionReport,
  onProgress: (progress: number, label: string) => void
): Promise<CleanResult> {
  const startedAt = performance.now();
  const buffer = await file.arrayBuffer();
  const inputBytes = new Uint8Array(buffer);
  const outputMime = resolveOutputMime(
    preInspection.format,
    file.type,
    options.outputFormat
  );
  const cleanedName = buildCleanedFileName(file.name, outputMime);

  onProgress(15, "Analyzing container structure…");

  const canLosslessStrip =
    options.mode === "metadata-only" &&
    !preInspection.stealthAlphaDetected &&
    ((preInspection.format === "jpeg" && outputMime === "image/jpeg") ||
      (preInspection.format === "png" && outputMime === "image/png"));

  if (canLosslessStrip) {
    onProgress(55, "Stripping binary metadata & C2PA boxes…");
    const stripped =
      preInspection.format === "jpeg"
        ? stripJpegMetadataLossless(inputBytes)
        : stripPngMetadataLossless(inputBytes);

    if (stripped) {
      const postInspection = inspectImageBuffer(stripped);
      if (postInspection.markers.length === 0) {
        const cleanCopy = new Uint8Array(stripped.byteLength);
        cleanCopy.set(stripped);
        const blob = new Blob([cleanCopy], { type: outputMime });
        return {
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
        };
      }
    }
  }

  onProgress(25, "Decoding raw pixel buffer…");
  const bitmap = await createImageBitmap(file);
  const width = bitmap.width;
  const height = bitmap.height;
  const pixelCount = width * height;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    throw new Error("Unable to initialize 2D Canvas context.");
  }

  ctx.drawImage(bitmap, 0, 0);
  const referencePixels =
    pixelCount <= 20_000_000
      ? new Uint8ClampedArray(ctx.getImageData(0, 0, width, height).data)
      : null;

  const seed =
    (inputBytes.byteLength ^ (width * 73856093) ^ (height * 19349663)) >>> 0;

  let methodUsed: CleanResult["methodUsed"] = "canvas-reencode";

  if (options.mode === "metadata-only") {
    onProgress(60, "Scrubbing alpha LSB & rebuilding clean container…");
    const imgData = ctx.getImageData(0, 0, width, height);
    scrubAlphaLsb(imgData.data);
    ctx.putImageData(imgData, 0, 0);
  } else if (options.mode === "balanced") {
    methodUsed = "balanced-pixel";
    onProgress(48, "Desynchronizing spatial & DCT block grid…");
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(width / 2, height / 2);
    ctx.rotate((0.35 * Math.PI) / 180);
    ctx.scale(1.014, 1.014);
    ctx.drawImage(bitmap, -width / 2, -height / 2, width, height);
    ctx.restore();

    onProgress(70, "Applying luminance-masked micro-dither…");
    const imgData = ctx.getImageData(0, 0, width, height);
    applyPerceptualMicroDither(imgData.data, 2.0, seed);
    ctx.putImageData(imgData, 0, 0);
  } else {
    methodUsed = "deep-pixel";
    onProgress(40, "Applying geometric resample & micro-warp…");
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(width / 2, height / 2);
    ctx.rotate((0.65 * Math.PI) / 180);
    ctx.scale(1.024, 1.024);
    ctx.drawImage(bitmap, -width / 2, -height / 2, width, height);
    ctx.restore();

    const imgData = ctx.getImageData(0, 0, width, height);
    let working: Uint8ClampedArray = imgData.data;
    if (pixelCount <= 20_000_000) {
      working = applyMicroWarp(working, width, height, 1.15, seed);
      working = applyEdgePreservingSpectralClean(working, width, height, 0.34, 0.22);
    }
    applyPerceptualMicroDither(working, 2.8, seed ^ 0xa5a5a5a5);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(working), width, height), 0, 0);
  }

  bitmap.close();

  const psnrDb =
    referencePixels && pixelCount <= 20_000_000
      ? computePsnrDb(referencePixels, ctx.getImageData(0, 0, width, height).data)
      : undefined;

  onProgress(86, "Encoding clean image file…");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas encoding failed."))),
      outputMime,
      outputMime === "image/png" ? undefined : options.jpegQuality
    );
  });

  onProgress(96, "Running post-clean verification scan…");
  const postInspection = inspectImageBuffer(await blob.arrayBuffer());

  return {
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
  };
}

/**
 * Cleans an image completely client-side inside a dedicated Web Worker
 * (with automatic main-thread fallback if OffscreenCanvas is unavailable).
 */
export async function cleanImageFile(
  id: string,
  file: File,
  options: CleanOptions,
  preInspection: InspectionReport,
  onProgress: (progress: number, label: string) => void
): Promise<CleanResult> {
  const canUseWorker =
    typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined";

  if (!canUseWorker) {
    return cleanImageOnMainThread(file, options, preInspection, onProgress);
  }

  const buffer = await file.arrayBuffer();

  return new Promise<CleanResult>((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../workers/cleaner.worker.ts", import.meta.url)
      );
    } catch {
      cleanImageOnMainThread(file, options, preInspection, onProgress)
        .then(resolve)
        .catch(reject);
      return;
    }

    worker.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || msg.id !== id) return;

      if (msg.type === "progress") {
        onProgress(msg.progress, msg.label);
      } else if (msg.type === "done") {
        worker.terminate();
        resolve(msg.result as CleanResult);
      } else if (msg.type === "error") {
        worker.terminate();
        reject(new Error(msg.error || "Worker cleaning failed."));
      }
    };

    worker.onerror = () => {
      worker.terminate();
      cleanImageOnMainThread(file, options, preInspection, onProgress)
        .then(resolve)
        .catch(reject);
    };

    worker.postMessage(
      {
        id,
        buffer,
        fileName: file.name,
        fileType: file.type,
        options,
        preInspection,
      },
      [buffer]
    );
  });
}
