"use client";

import { CheckCircle2, ShieldAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatBytes } from "@/lib/format";
import type { TranslationDictionary } from "@/lib/i18n";
import type { PhotoItem } from "@/lib/types";

interface CompareModalProps {
  item: PhotoItem | null;
  t: TranslationDictionary;
  onClose: () => void;
  onDownload: (item: PhotoItem) => void;
}

export function CompareModal({
  item,
  t,
  onClose,
  onDownload,
}: CompareModalProps) {
  const [splitPercent, setSplitPercent] = useState(50);

  useEffect(() => {
    setSplitPercent(50);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item || !item.cleanedResult || !item.cleanedPreviewUrl) return null;

  const preMarkers = item.inspection?.markers.length ?? 0;
  const postMarkers = item.cleanedResult.postInspection.markers.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.compareTitle}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#0e1118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {item.file.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label={t.hideButton}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Always keep comparison slider LTR so visual clipPath matches pointer dragging */}
        <div
          dir="ltr"
          className="relative flex-1 overflow-hidden bg-checkerboard p-4"
        >
          <div className="relative mx-auto flex h-[52vh] max-h-[540px] w-full items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white/70 select-none dark:border-zinc-800 dark:bg-zinc-950/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.cleanedPreviewUrl}
              alt={t.cleanBadge}
              className="pointer-events-none max-h-full max-w-full object-contain"
            />

            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.previewUrl}
                alt={t.originalBadge}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]"
              style={{ left: `${splitPercent}%` }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-500 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow dark:bg-zinc-950 dark:text-emerald-300">
                ⇆
              </div>
            </div>

            <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-zinc-800 shadow-sm backdrop-blur dark:bg-zinc-950/85 dark:text-zinc-200">
              {t.originalBadge} · {formatBytes(item.file.size)}
            </span>
            <span className="pointer-events-none absolute top-3 right-3 rounded-md bg-emerald-50/95 px-2.5 py-1 text-[11px] font-medium text-emerald-800 shadow-sm backdrop-blur dark:bg-emerald-950/85 dark:text-emerald-200">
              {t.cleanBadge} · {formatBytes(item.cleanedResult.cleanedSizeBytes)}
            </span>

            <input
              type="range"
              min={0}
              max={100}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              aria-label={t.compareTitle}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
              {t.beforeLabel}: {preMarkers}{" "}
              {preMarkers === 1 ? t.markerWordSingle : t.markerWordPlural}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.afterLabel}: {postMarkers}{" "}
              {postMarkers === 1 ? t.markerWordSingle : t.markerWordPlural}
              {item.cleanedResult.psnrDb === 99
                ? ` · ${t.losslessLabel}`
                : item.cleanedResult.psnrDb
                  ? ` · ${item.cleanedResult.psnrDb} dB`
                  : ""}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onDownload(item)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
          >
            {t.downloadButton}
          </button>
        </div>
      </div>
    </div>
  );
}
