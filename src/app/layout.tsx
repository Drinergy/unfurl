import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://unfurl-meta.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Unfurl — Open Graph, SEO & GEO Preview, Audit & OG Image Builder",
  description:
    "Inspect, audit, preview, and generate Open Graph, SEO, and GEO (JSON-LD & /llms.txt) tags with live multi-platform cards, AI fix prompts, and a free 1200×630 OG Image Builder.",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Unfurl",
    title: "Unfurl — Open Graph, SEO & GEO Preview, Audit & OG Image Builder",
    description:
      "Inspect, audit, preview, and generate Open Graph, SEO, and GEO (JSON-LD & /llms.txt) tags with live multi-platform cards and a free 1200×630 OG Image Builder.",
    images: [
      {
        url: "/api/v1/og?title=See+how+your+links+unfurl+across+social%2C+search%2C+and+AI.&subtitle=Free+Open+Graph+%26+GEO+inspector%2C+live+8-platform+previews%2C+and+1200x630+OG+builder.&domain=unfurl-meta.vercel.app&template=minimalist&theme=light",
        width: 1200,
        height: 630,
        alt: "Unfurl Open Graph and GEO Inspector",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Unfurl — Open Graph, SEO & GEO Preview, Audit & OG Image Builder",
    description:
      "Inspect, audit, preview, and generate Open Graph, SEO, and GEO (JSON-LD & /llms.txt) tags with live multi-platform cards and a free 1200×630 OG Image Builder.",
    images: [
      "/api/v1/og?title=See+how+your+links+unfurl+across+social%2C+search%2C+and+AI.&subtitle=Free+Open+Graph+%26+GEO+inspector%2C+live+8-platform+previews%2C+and+1200x630+OG+builder.&domain=unfurl-meta.vercel.app&template=minimalist&theme=light",
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-[#FAFAFA] text-[#09090B] antialiased dark:bg-[#09090B] dark:text-[#FAFAFA]">
        {children}
      </body>
    </html>
  );
}
