import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://unfurl.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Unfurl — Open Graph & Meta Tag Preview, Audit & Generator",
  description:
    "Inspect, audit, preview, and generate Open Graph and Meta tags with live multi-platform cards and a free Dynamic OG Image Builder.",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Unfurl",
    title: "Unfurl — Open Graph & Meta Tag Preview, Audit & Generator",
    description:
      "Inspect, audit, preview, and generate Open Graph and Meta tags with live multi-platform cards and a free Dynamic OG Image Builder.",
    images: [
      {
        url: "/api/v1/og?title=Inspect%2C+audit%2C+and+generate+Open+Graph+cards.&subtitle=Free+meta+tag+debugger%2C+live+social+previews%2C+and+1200x630+OG+image+builder.&domain=unfurl.dev&template=minimalist&theme=light",
        width: 1200,
        height: 630,
        alt: "Unfurl Open Graph and Meta Tag Tool",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Unfurl — Open Graph & Meta Tag Preview, Audit & Generator",
    description:
      "Inspect, audit, preview, and generate Open Graph and Meta tags with live multi-platform cards and a free Dynamic OG Image Builder.",
    images: [
      "/api/v1/og?title=Inspect%2C+audit%2C+and+generate+Open+Graph+cards.&subtitle=Free+meta+tag+debugger%2C+live+social+previews%2C+and+1200x630+OG+image+builder.&domain=unfurl.dev&template=minimalist&theme=light",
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
