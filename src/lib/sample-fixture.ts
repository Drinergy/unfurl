import { auditMetadata } from "./audit";
import type { AnalyzeResponse, ImageHealth, LlmsTxtHealth, UnfurlMetadata } from "./types";

export const SAMPLE_CHIPS = [
  { label: "karlroque.netlify.app", url: "https://karlroque.netlify.app" },
  { label: "sixovereight.com", url: "https://sixovereight.com" },
  { label: "loveyourselftoo.ph", url: "https://loveyourselftoo.ph" },
] as const;

const DEFAULT_SAMPLE_META: UnfurlMetadata = {
  sourceUrl: "https://karlroque.netlify.app",
  title: "Karl Roque — Full-Stack Engineer & Product Builder",
  description:
    "Portfolio of Karl Roque — building fast, thoughtful web applications, developer tools, and production software at Six Over Eight Technologies.",
  ogTitle: "Karl Roque — Full-Stack Engineer & Product Builder",
  ogDescription:
    "Building fast, thoughtful web applications, developer tools, and production software at Six Over Eight Technologies.",
  ogImage:
    "/api/v1/og?title=Karl+Roque+%E2%80%94+Full-Stack+Engineer&subtitle=Building+fast%2C+thoughtful+web+applications+and+developer+tools.&domain=karlroque.netlify.app&template=saas&theme=light",
  ogImageRaw: "https://karlroque.netlify.app/og.png",
  ogImageAlt: "Karl Roque portfolio Open Graph card",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogUrl: "https://karlroque.netlify.app/",
  ogSiteName: "Karl Roque",
  ogType: "website",
  twitterCard: "summary_large_image",
  twitterTitle: "Karl Roque — Full-Stack Engineer & Product Builder",
  twitterDescription:
    "Building fast, thoughtful web applications, developer tools, and production software at Six Over Eight Technologies.",
  twitterImage: "",
  twitterSite: "",
  canonicalUrl: "https://karlroque.netlify.app/",
  faviconUrl: "",
  themeColor: "#09090B",
  lang: "en",
  robots: "index, follow",
  author: "Karl Roque",
  jsonLdTypes: ["Person", "WebSite"],
};

const DEFAULT_SAMPLE_LLMS_TXT: LlmsTxtHealth = {
  checked: true,
  exists: true,
  url: "https://karlroque.netlify.app/llms.txt",
};

const DEFAULT_SAMPLE_IMAGE_HEALTH: ImageHealth = {
  checked: true,
  url: DEFAULT_SAMPLE_META.ogImage,
  isAbsolute: true,
  ok: true,
  status: 200,
  contentType: "image/png",
  sizeBytes: 148_480,
  width: 1200,
  height: 630,
  error: null,
};

export const DEFAULT_SAMPLE_RESPONSE: AnalyzeResponse = {
  mode: "url",
  finalUrl: DEFAULT_SAMPLE_META.sourceUrl,
  meta: DEFAULT_SAMPLE_META,
  imageHealth: DEFAULT_SAMPLE_IMAGE_HEALTH,
  llmsTxt: DEFAULT_SAMPLE_LLMS_TXT,
  audit: auditMetadata(DEFAULT_SAMPLE_META, DEFAULT_SAMPLE_IMAGE_HEALTH, DEFAULT_SAMPLE_LLMS_TXT),
};
