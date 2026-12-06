export type TwitterCardType = "summary_large_image" | "summary" | "app" | "player" | "";

export interface UnfurlMetadata {
  sourceUrl: string;
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageRaw: string;
  ogImageAlt: string;
  ogImageWidth: number | null;
  ogImageHeight: number | null;
  ogUrl: string;
  ogSiteName: string;
  ogType: string;
  twitterCard: TwitterCardType;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  twitterSite: string;
  canonicalUrl: string;
  faviconUrl: string;
  themeColor: string;
  // GEO / AI Readiness signals
  lang: string;
  robots: string;
  author: string;
  jsonLdTypes: string[];
}

export interface LlmsTxtHealth {
  checked: boolean;
  exists: boolean;
  url: string;
}

export interface ImageHealth {
  checked: boolean;
  url: string;
  isAbsolute: boolean;
  ok: boolean;
  status: number | null;
  contentType: string | null;
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
  error: string | null;
}

export type AuditStatus = "pass" | "warn" | "error";

export type AuditCategory =
  | "Missing Core Tags"
  | "Character Limits"
  | "Image Health"
  | "Platform Fallbacks"
  | "GEO / AI Readiness";

export interface AuditItem {
  id: string;
  category: AuditCategory;
  status: AuditStatus;
  label: string;
  message: string;
  field?: keyof UnfurlMetadata;
}

export interface AuditResult {
  score: number;
  counts: {
    pass: number;
    warn: number;
    error: number;
  };
  items: AuditItem[];
}

export interface AnalyzeResponse {
  mode: "url" | "html";
  finalUrl: string;
  meta: UnfurlMetadata;
  imageHealth: ImageHealth;
  llmsTxt?: LlmsTxtHealth;
  audit: AuditResult;
}

export type PreviewPlatform =
  | "x"
  | "facebook"
  | "linkedin"
  | "discord"
  | "slack"
  | "whatsapp"
  | "google-desktop"
  | "google-mobile";

export type OgTemplate = "minimalist" | "blog" | "saas";
export type OgTheme = "light" | "dark";

export interface OgBuilderState {
  title: string;
  subtitle: string;
  domain: string;
  template: OgTemplate;
  theme: OgTheme;
  accent: string;
  logo: string;
}
