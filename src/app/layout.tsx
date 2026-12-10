import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  title: "Unstamp — Private Client-Side AI Watermark & Metadata Remover",
  description:
    "Remove C2PA Content Credentials, EXIF/XMP/IPTC AI provenance tags, PNG generator chunks, and invisible pixel watermarks directly in your browser. Zero uploads, unlimited photos.",
  metadataBase: new URL("https://unstamp.vercel.app"),
  openGraph: {
    title: "Unstamp — Private Client-Side AI Watermark & Metadata Remover",
    description:
      "100% browser-based photo metadata, C2PA, and invisible pixel watermark cleaner. Your photos never leave your device.",
    url: "https://unstamp.vercel.app",
    siteName: "Unstamp",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased selection:bg-emerald-500/20 selection:text-emerald-900 dark:bg-[#090b10] dark:text-zinc-100 dark:selection:bg-emerald-500/30 dark:selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
