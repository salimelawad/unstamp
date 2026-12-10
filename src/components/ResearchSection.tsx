"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

const PROVIDER_SUMMARY = [
  {
    tool: "OpenAI (ChatGPT / DALL-E)",
    markers: "Signed C2PA JUMBF, IPTC AI tags, proprietary pixel signals",
  },
  {
    tool: "Google (Gemini / Imagen / Magic Editor)",
    markers: "Signed C2PA, IPTC DigitalSourceType, SynthID pixel watermark",
  },
  {
    tool: "Adobe (Firefly / Photoshop Gen Fill)",
    markers: "Content Credentials (C2PA), XMP History, APP13 IRB",
  },
  {
    tool: "Meta AI (Imagine / Edit)",
    markers: "IPTC trainedAlgorithmicMedia, Stable Signature / WAM",
  },
  {
    tool: "ComfyUI / Automatic1111 / NovelAI / Midjourney",
    markers: "PNG text chunks (parameters, workflow), NovelAI alpha-LSB",
  },
  {
    tool: "Apple Image Playground / Samsung Galaxy AI",
    markers: "C2PA provenance & EXIF/XMP/IPTC edit tags",
  },
];

export function ResearchSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800/80">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left text-xs font-medium text-zinc-500 transition hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
      >
        <span>How Unstamp works &amp; supported AI watermark layers</span>
        {open ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </button>

      {open && (
        <div className="mt-4 space-y-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          <p>
            Everything runs locally inside your browser&apos;s Web Workers — no
            photos are ever uploaded. Metadata, C2PA Content Credentials
            (<code className="font-mono text-zinc-800 dark:text-zinc-200">APP11</code> /{" "}
            <code className="font-mono text-zinc-800 dark:text-zinc-200">caBX</code> /
            RIFF / BMFF), IPTC AI tags, PNG prompt chunks, post-EOF trailing
            bytes, and stealth alpha-LSB payloads are stripped and verified to{" "}
            <strong className="text-zinc-800 dark:text-zinc-200">0 markers</strong>.
            Balanced and Deep modes also desynchronize pixel-level grids to
            disrupt invisible frequency watermarks. Visible watermarks are not
            modified, and proprietary neural watermarks (e.g. SynthID, WAM) are
            handled on a best-effort basis.
          </p>

          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#0e121b]">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {PROVIDER_SUMMARY.map((row) => (
                  <tr key={row.tool}>
                    <td className="px-3.5 py-2 font-medium text-zinc-800 dark:text-zinc-200">
                      {row.tool}
                    </td>
                    <td className="px-3.5 py-2 text-zinc-500 dark:text-zinc-400">
                      {row.markers}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
