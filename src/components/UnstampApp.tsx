"use client";

import JSZip from "jszip";
import {
  AlertCircle,
  Download,
  Globe,
  Lock,
  Settings2,
  Shield,
  Sparkles,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CompareModal } from "@/components/CompareModal";
import { PhotoCard } from "@/components/PhotoCard";
import { ResearchSection } from "@/components/ResearchSection";
import { cleanImageFile, inspectImageFile } from "@/lib/cleaner";
import {
  ACCEPTED_MIME_TYPES,
  CLEANING_MODES,
  OUTPUT_FORMATS,
} from "@/lib/constants";
import {
  detectBrowserLocale,
  fmt,
  getLocaleDir,
  isSupportedLocale,
  LOCALE_OPTIONS,
  LOCALE_STORAGE_KEY,
  TRANSLATIONS,
  type Locale,
} from "@/lib/i18n";
import type {
  CleanOptions,
  CleaningMode,
  OutputFormat,
  PhotoItem,
} from "@/lib/types";

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith("image/")) {
    return true;
  }
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".avif") ||
    lower.endsWith(".bmp") ||
    lower.endsWith(".gif")
  );
}

export function UnstampApp() {
  const [locale, setLocale] = useState<Locale>("en");
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [mode, setMode] = useState<CleaningMode>("balanced");
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("original");
  const [jpegQuality, setJpegQuality] = useState<number>(94);
  const [showOptions, setShowOptions] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [comparingId, setComparingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<PhotoItem[]>(photos);
  photosRef.current = photos;

  const t = TRANSLATIONS[locale];
  const dir = getLocaleDir(locale);

  // Detect saved preference or browser language on client mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isSupportedLocale(saved)) {
        setLocale(saved);
        return;
      }
    } catch {
      // Ignore storage access errors in private contexts
    }
    setLocale(detectBrowserLocale());
  }, []);

  // Sync <html lang="..." dir="..."> when locale changes
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const handleLocaleChange = useCallback((next: Locale) => {
    setLocale(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  useEffect(() => {
    return () => {
      for (const p of photosRef.current) {
        URL.revokeObjectURL(p.previewUrl);
        if (p.cleanedPreviewUrl) URL.revokeObjectURL(p.cleanedPreviewUrl);
      }
    };
  }, []);

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const fileArray = Array.from(incoming);
      if (fileArray.length === 0) return;

      const nextAlerts: string[] = [];
      const accepted: File[] = [];

      for (const file of fileArray) {
        if (!isSupportedImageFile(file)) {
          nextAlerts.push(fmt(t.alertUnsupported, { name: file.name }));
          continue;
        }
        if (file.size === 0) {
          nextAlerts.push(fmt(t.alertEmpty, { name: file.name }));
          continue;
        }
        accepted.push(file);
      }

      setAlerts(nextAlerts);
      if (accepted.length === 0) return;

      const newItems: PhotoItem[] = accepted.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        status: "inspecting",
        progress: 0,
      }));

      setPhotos((prev) => [...prev, ...newItems]);

      for (const item of newItems) {
        inspectImageFile(item.file)
          .then((report) => {
            setPhotos((prev) =>
              prev.map((p) =>
                p.id === item.id
                  ? { ...p, status: "ready", inspection: report }
                  : p
              )
            );
          })
          .catch(() => {
            setPhotos((prev) =>
              prev.map((p) =>
                p.id === item.id
                  ? {
                      ...p,
                      status: "ready",
                      inspection: {
                        format: "unknown",
                        fileSizeBytes: item.file.size,
                        c2paDetected: false,
                        iptcAiTagDetected: false,
                        promptMetadataDetected: false,
                        stealthAlphaDetected: false,
                        trailingBytes: 0,
                        totalMetadataBytes: 0,
                        providerHints: [],
                        markers: [],
                      },
                    }
                  : p
              )
            );
          });
      }
    },
    [t.alertEmpty, t.alertUnsupported]
  );

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        addFiles(pastedFiles);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [addFiles]);

  const cleanOptions: CleanOptions = useMemo(
    () => ({
      mode,
      outputFormat,
      jpegQuality: jpegQuality / 100,
    }),
    [mode, outputFormat, jpegQuality]
  );

  const runCleanOnPhoto = useCallback(
    async (photoId: string) => {
      const target = photosRef.current.find((p) => p.id === photoId);
      if (!target || !target.inspection) return;

      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== photoId) return p;
          if (p.cleanedPreviewUrl) URL.revokeObjectURL(p.cleanedPreviewUrl);
          return {
            ...p,
            status: "processing",
            progress: 8,
            progressLabel: t.cleaningButton,
            error: undefined,
            cleanedResult: undefined,
            cleanedPreviewUrl: undefined,
          };
        })
      );

      try {
        const result = await cleanImageFile(
          photoId,
          target.file,
          cleanOptions,
          target.inspection,
          (progress, label) => {
            setPhotos((prev) =>
              prev.map((p) =>
                p.id === photoId
                  ? { ...p, progress, progressLabel: label }
                  : p
              )
            );
          }
        );

        const cleanedUrl = URL.createObjectURL(result.blob);
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photoId
              ? {
                  ...p,
                  status: "cleaned",
                  progress: 100,
                  progressLabel: t.cleanBadge,
                  cleanedResult: result,
                  cleanedPreviewUrl: cleanedUrl,
                }
              : p
          )
        );
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to clean image.";
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photoId
              ? { ...p, status: "error", progress: 0, error: msg }
              : p
          )
        );
      }
    },
    [cleanOptions, t.cleanBadge, t.cleaningButton]
  );

  const handleCleanAll = useCallback(async () => {
    const queue = photosRef.current.filter(
      (p) =>
        p.status === "ready" || p.status === "cleaned" || p.status === "error"
    );
    if (queue.length === 0) return;

    setIsBulkRunning(true);
    try {
      for (const item of queue) {
        await runCleanOnPhoto(item.id);
      }
    } finally {
      setIsBulkRunning(false);
    }
  }, [runCleanOnPhoto]);

  const handleRemove = useCallback((id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        if (target.cleanedPreviewUrl) {
          URL.revokeObjectURL(target.cleanedPreviewUrl);
        }
      }
      return prev.filter((p) => p.id !== id);
    });
    setComparingId((curr) => (curr === id ? null : curr));
  }, []);

  const handleClearAll = useCallback(() => {
    for (const p of photosRef.current) {
      URL.revokeObjectURL(p.previewUrl);
      if (p.cleanedPreviewUrl) URL.revokeObjectURL(p.cleanedPreviewUrl);
    }
    setPhotos([]);
    setAlerts([]);
    setComparingId(null);
  }, []);

  const handleDownloadSingle = useCallback((item: PhotoItem) => {
    if (!item.cleanedResult) return;
    triggerBlobDownload(item.cleanedResult.blob, item.cleanedResult.fileName);
  }, []);

  const handleDownloadAllZip = useCallback(async () => {
    const cleanedItems = photosRef.current.filter(
      (p) => p.status === "cleaned" && p.cleanedResult
    );
    if (cleanedItems.length === 0) return;

    if (cleanedItems.length === 1 && cleanedItems[0].cleanedResult) {
      triggerBlobDownload(
        cleanedItems[0].cleanedResult.blob,
        cleanedItems[0].cleanedResult.fileName
      );
      return;
    }

    setIsZipping(true);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();

      for (const item of cleanedItems) {
        if (!item.cleanedResult) continue;
        let name = item.cleanedResult.fileName;
        let counter = 2;
        while (usedNames.has(name)) {
          const dot = item.cleanedResult.fileName.lastIndexOf(".");
          const stem =
            dot > 0
              ? item.cleanedResult.fileName.slice(0, dot)
              : item.cleanedResult.fileName;
          const ext = dot > 0 ? item.cleanedResult.fileName.slice(dot) : "";
          name = `${stem}-${counter}${ext}`;
          counter++;
        }
        usedNames.add(name);
        zip.file(name, item.cleanedResult.blob);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(
        zipBlob,
        `unstamped-photos-${cleanedItems.length}.zip`
      );
    } finally {
      setIsZipping(false);
    }
  }, []);

  const cleanedCount = photos.filter((p) => p.status === "cleaned").length;
  const anyInspecting = photos.some((p) => p.status === "inspecting");
  const anyProcessing =
    isBulkRunning || photos.some((p) => p.status === "processing");
  const comparingItem = photos.find((p) => p.id === comparingId) ?? null;

  return (
    <div dir={dir} className="min-h-screen">
      {/* Minimal Header */}
      <header className="border-b border-zinc-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#090b10]/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Unstamp
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex dark:bg-emerald-500/10 dark:text-emerald-300">
              <Lock className="h-3 w-3" />
              {t.privacyBadge}
            </span>

            {/* Compact Language Switcher */}
            <label className="relative inline-flex items-center">
              <Globe className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-zinc-400" />
              <select
                value={locale}
                onChange={(e) => handleLocaleChange(e.target.value as Locale)}
                aria-label={t.languageLabel}
                className="cursor-pointer appearance-none rounded-lg border border-zinc-200 bg-white py-1 ps-7 pe-3 text-xs font-medium text-zinc-700 outline-none transition hover:border-zinc-300 focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Clean Hero */}
        <section className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
            {t.heroTitle}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {t.heroSubtitle}
          </p>
        </section>

        {/* Dropzone */}
        <section className="mt-8">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files) {
                addFiles(e.dataTransfer.files);
              }
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label={t.dropzoneAria}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
              isDragging
                ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/10"
                : "border-zinc-300 bg-white hover:border-zinc-400 hover:bg-zinc-50/80 dark:border-zinc-800 dark:bg-[#0e121b] dark:hover:border-zinc-700 dark:hover:bg-[#121723]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_MIME_TYPES.join(",")}
              multiple
              onChange={(e) => {
                if (e.target.files) {
                  addFiles(e.target.files);
                }
                e.target.value = "";
              }}
              className="hidden"
            />

            <Upload className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {t.dropzoneTitle}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {t.dropzoneSubtitle}
            </p>
          </div>

          {alerts.length > 0 && (
            <div className="mt-3 space-y-1 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              {alerts.map((msg, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{msg}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Compact Control Bar */}
        <section className="mt-5 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800/90 dark:bg-[#0e121b]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="inline-grid grid-cols-3 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900"
              role="radiogroup"
              aria-label={t.optionsButton}
            >
              {CLEANING_MODES.map((m) => {
                const selected = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setMode(m.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    {t.modes[m.id].label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOptions((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  showOptions
                    ? "border-zinc-400 bg-zinc-100 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                {t.optionsButton}
              </button>

              {cleanedCount > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadAllZip}
                  disabled={isZipping || anyProcessing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isZipping
                    ? t.zippingButton
                    : cleanedCount === 1
                      ? t.downloadButton
                      : fmt(t.downloadAllButton, { count: cleanedCount })}
                </button>
              )}

              <button
                type="button"
                onClick={handleCleanAll}
                disabled={photos.length === 0 || anyProcessing || anyInspecting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {anyProcessing
                  ? t.cleaningButton
                  : photos.length > 1
                    ? fmt(t.unstampAllButton, { count: photos.length })
                    : t.unstampButton}
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
            {t.modes[mode].desc}
          </p>

          {showOptions && (
            <div className="mt-3.5 flex flex-wrap items-center gap-5 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/80">
              <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <span>{t.formatLabel}</span>
                <select
                  value={outputFormat}
                  onChange={(e) =>
                    setOutputFormat(e.target.value as OutputFormat)
                  }
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {OUTPUT_FORMATS.map((fmtOpt) => (
                    <option key={fmtOpt.id} value={fmtOpt.id}>
                      {fmtOpt.id === "original"
                        ? t.originalFormat
                        : fmtOpt.label}
                    </option>
                  ))}
                </select>
              </label>

              {mode !== "metadata-only" && (
                <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <span>{t.qualityLabel}</span>
                  <input
                    type="range"
                    min={75}
                    max={98}
                    value={jpegQuality}
                    onChange={(e) => setJpegQuality(Number(e.target.value))}
                    className="h-1.5 w-24 accent-emerald-600 dark:accent-emerald-500"
                  />
                  <span className="w-8 font-mono text-zinc-800 dark:text-zinc-200">
                    {jpegQuality}%
                  </span>
                </label>
              )}
            </div>
          )}
        </section>

        {/* Queued Photos */}
        {photos.length > 0 && (
          <section className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between px-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span>
                {photos.length === 1
                  ? t.queueCountSingle
                  : fmt(t.queueCountPlural, { count: photos.length })}
                {cleanedCount > 0
                  ? ` · ${fmt(t.queueCleanCount, { count: cleanedCount })}`
                  : ""}
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                disabled={anyProcessing}
                className="text-zinc-500 transition hover:text-zinc-900 disabled:opacity-40 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                {t.clearAllButton}
              </button>
            </div>

            {photos.map((item) => (
              <PhotoCard
                key={item.id}
                item={item}
                t={t}
                onRemove={handleRemove}
                onCleanSingle={runCleanOnPhoto}
                onDownload={handleDownloadSingle}
                onCompare={(target) => setComparingId(target.id)}
                disabled={anyProcessing}
              />
            ))}
          </section>
        )}

        {/* Collapsible Research / How It Works */}
        <ResearchSection t={t} />

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-5 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
          <p>
            {t.createdBy}{" "}
            <a
              href="https://github.com/salimelawad"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-zinc-700 underline decoration-zinc-300 underline-offset-4 transition hover:text-zinc-950 dark:text-zinc-200 dark:decoration-zinc-700 dark:hover:text-white"
            >
              salimelawad
            </a>
          </p>
          <a
            href="https://github.com/salimelawad/unstamp"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-600 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-3.5 w-3.5 fill-current"
            >
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
            </svg>
            <span>github.com/salimelawad/unstamp</span>
          </a>
        </footer>
      </main>

      <CompareModal
        item={comparingItem}
        t={t}
        onClose={() => setComparingId(null)}
        onDownload={handleDownloadSingle}
      />
    </div>
  );
}
