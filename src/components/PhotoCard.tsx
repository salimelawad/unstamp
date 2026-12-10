"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Loader2,
  X,
} from "lucide-react";
import { useState } from "react";
import { formatBytes } from "@/lib/format";
import { fmt, type TranslationDictionary } from "@/lib/i18n";
import type { PhotoItem } from "@/lib/types";

interface PhotoCardProps {
  item: PhotoItem;
  t: TranslationDictionary;
  onRemove: (id: string) => void;
  onCleanSingle: (id: string) => void;
  onDownload: (item: PhotoItem) => void;
  onCompare: (item: PhotoItem) => void;
  disabled?: boolean;
}

export function PhotoCard({
  item,
  t,
  onRemove,
  onCleanSingle,
  onDownload,
  onCompare,
  disabled,
}: PhotoCardProps) {
  const [showMarkers, setShowMarkers] = useState(false);

  const inspection = item.inspection;
  const cleaned = item.cleanedResult;
  const markerCount = inspection?.markers.length ?? 0;

  const hasAiFlags = Boolean(
    inspection?.c2paDetected ||
      inspection?.iptcAiTagDetected ||
      inspection?.promptMetadataDetected ||
      inspection?.stealthAlphaDetected
  );

  let statusText = t.noMetadataStatus;
  if (inspection) {
    const tags: string[] = [];
    if (inspection.c2paDetected) tags.push("C2PA");
    if (inspection.iptcAiTagDetected) tags.push("IPTC AI");
    if (inspection.promptMetadataDetected) tags.push(t.tagPromptData);
    if (inspection.stealthAlphaDetected) tags.push(t.tagStealthLsb);
    if (inspection.trailingBytes > 0) tags.push(t.tagTrailingBytes);

    if (tags.length > 0) {
      statusText = `${tags.join(" · ")} (${markerCount})`;
    } else if (markerCount > 0) {
      statusText =
        markerCount === 1
          ? t.metadataEntriesSingle
          : fmt(t.metadataEntriesPlural, { count: markerCount });
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3.5 transition dark:border-zinc-800/90 dark:bg-[#10141d]">
      <div className="flex items-center gap-3.5">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-checkerboard dark:border-zinc-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.cleanedPreviewUrl ?? item.previewUrl}
            alt={item.file.name}
            className="h-full w-full object-cover"
          />
          {item.status === "cleaned" && (
            <span className="absolute end-1 bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow dark:text-zinc-950">
              <CheckCircle2 className="h-3 w-3" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3
              className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100"
              title={item.file.name}
            >
              {item.file.name}
            </h3>
          </div>

          <div
            dir="ltr"
            className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400"
          >
            <span className="font-mono">{formatBytes(item.file.size)}</span>
            {cleaned && (
              <>
                <span>→</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  {formatBytes(cleaned.cleanedSizeBytes)}
                </span>
              </>
            )}
            {inspection?.width && inspection?.height && (
              <>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="font-mono">
                  {inspection.width}×{inspection.height}
                </span>
              </>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            {item.status === "inspecting" && (
              <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t.scanningStatus}
              </span>
            )}

            {item.status === "processing" && (
              <div className="flex w-full max-w-xs items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                    style={{ width: `${Math.max(10, item.progress)}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {item.progress}%
                </span>
              </div>
            )}

            {item.status === "cleaned" && cleaned && (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {fmt(t.cleanStatus, {
                  count: cleaned.postInspection.markers.length,
                })}
              </span>
            )}

            {item.status === "ready" && inspection && (
              <span
                className={
                  hasAiFlags
                    ? "font-medium text-amber-700 dark:text-amber-400"
                    : "text-zinc-500 dark:text-zinc-400"
                }
              >
                {statusText}
              </span>
            )}

            {item.status === "error" && item.error && (
              <span className="text-rose-600 dark:text-rose-400">
                {item.error}
              </span>
            )}

            {markerCount > 0 && item.status !== "processing" && (
              <button
                type="button"
                onClick={() => setShowMarkers((prev) => !prev)}
                className="inline-flex items-center gap-0.5 text-zinc-400 transition hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200"
              >
                <span>{showMarkers ? t.hideButton : t.detailsButton}</span>
                {showMarkers ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {item.status === "cleaned" && cleaned ? (
            <>
              <button
                type="button"
                onClick={() => onCompare(item)}
                className="rounded-lg border border-zinc-200 p-2 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                title={t.compareTitle}
                aria-label={t.compareTitle}
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDownload(item)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.downloadButton}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onCleanSingle(item.id)}
              disabled={
                disabled ||
                item.status === "processing" ||
                item.status === "inspecting"
              }
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              {t.unstampButton}
            </button>
          )}

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={item.status === "processing"}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            aria-label={`${t.removeLabel} ${item.file.name}`}
            title={t.removeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showMarkers && inspection && inspection.markers.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
          {inspection.providerHints.length > 0 && (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {t.detectedHints}{" "}
              <span className="font-medium text-zinc-700 dark:text-zinc-200">
                {inspection.providerHints.join(", ")}
              </span>
            </p>
          )}
          {inspection.markers.map((marker) => (
            <div
              key={marker.id}
              dir="ltr"
              className="rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-950/70"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {marker.label}
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {marker.location}
                  {marker.byteSize > 0
                    ? ` · ${formatBytes(marker.byteSize)}`
                    : ""}
                </span>
              </div>
              {marker.preview && (
                <p className="mt-1 break-all font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {marker.preview}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
