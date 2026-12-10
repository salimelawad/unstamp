"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { TranslationDictionary } from "@/lib/i18n";

const PROVIDER_SUMMARY = [
  {
    tool: "OpenAI (ChatGPT / DALL-E)",
    markers: "C2PA JUMBF, IPTC DigitalSourceType, pixel signals",
  },
  {
    tool: "Google (Gemini / Imagen / Magic Editor)",
    markers: "C2PA Manifest, IPTC DigitalSourceType, SynthID",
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
    markers: "C2PA provenance & EXIF / XMP / IPTC tags",
  },
];

interface ResearchSectionProps {
  t: TranslationDictionary;
}

export function ResearchSection({ t }: ResearchSectionProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800/80">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-start text-xs font-medium text-zinc-500 transition hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
      >
        <span>{t.howItWorksToggle}</span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0" />
        )}
      </button>

      {open && (
        <div className="mt-4 space-y-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          <p>{t.howItWorksIntro}</p>
          <p>{t.howItWorksNote}</p>

          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#0e121b]">
            <table className="w-full text-start text-xs">
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {PROVIDER_SUMMARY.map((row) => (
                  <tr key={row.tool}>
                    <td className="px-3.5 py-2 font-medium text-zinc-800 dark:text-zinc-200">
                      {row.tool}
                    </td>
                    <td
                      dir="ltr"
                      className="px-3.5 py-2 text-zinc-500 dark:text-zinc-400"
                    >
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
