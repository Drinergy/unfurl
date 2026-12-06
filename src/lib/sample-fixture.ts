import { auditMetadata } from "./audit";
import type { AnalyzeResponse, ImageHealth, LlmsTxtHealth, UnfurlMetadata } from "./types";

export const SAMPLE_CHIPS = [
  { label: "karlroque.netlify.app", url: "https://karlroque.netlify.app" },
  { label: "sixovereight.com", url: "https://sixovereight.com" },
  { label: "loveyourselftoo.ph", url: "https://loveyourselftoo.ph" },
] as const;

const DEFAULT_SAMPLE_META: UnfurlMetadata = {
  sourceUrl: "https://karlroque.netlify.app/",
  title: "Karl Roque | Software Engineer, API & Generative AI",
  description:
    "Karl Roque is a software engineer and co-founder of Six Over Eight. He builds backends, APIs and apps, and helps teams replace slow, manual processes.",
  ogTitle: "Karl Roque | Software Engineer, API & Generative AI",
  ogDescription:
    "Karl Roque is a software engineer and co-founder of Six Over Eight. He builds backends, APIs and apps, and helps teams replace slow, manual processes.",
  ogImage: "https://karlroque.netlify.app/opengraph-image.png?opengraph-image.1zwh0dputbrd0.png",
  ogImageRaw:
    "https://karlroque.netlify.app/opengraph-image.png?opengraph-image.1zwh0dputbrd0.png",
  ogImageAlt: "Karl Roque, software engineer: API architecture, integrations and generative AI",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogUrl: "https://karlroque.netlify.app",
  ogSiteName: "Karl Roque",
  ogType: "website",
  twitterCard: "summary_large_image",
  twitterTitle: "Karl Roque | Software Engineer, API & Generative AI",
  twitterDescription:
    "Karl Roque is a software engineer and co-founder of Six Over Eight. He builds backends, APIs and apps, and helps teams replace slow, manual processes.",
  twitterImage: "https://karlroque.netlify.app/twitter-image.png?twitter-image.1zwh0dputbrd0.png",
  twitterSite: "",
  canonicalUrl: "https://karlroque.netlify.app",
  faviconUrl: "https://karlroque.netlify.app/favicon.ico?favicon.2uinj56wc26mi.ico",
  themeColor: "",
  lang: "en",
  robots: "index, follow",
  author: "Karl Aldrine Roque",
  jsonLdTypes: ["Person", "Organization", "CreativeWork", "WebSite", "ProfilePage"],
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
  sizeBytes: 200_146,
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
