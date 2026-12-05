import { auditMetadata } from "./audit";
import type { AnalyzeResponse, ImageHealth, UnfurlMetadata } from "./types";

export const SAMPLE_CHIPS = [
  { label: "stripe.com", url: "https://stripe.com" },
  { label: "linear.app", url: "https://linear.app" },
  { label: "github.com", url: "https://github.com" },
] as const;

const DEFAULT_SAMPLE_META: UnfurlMetadata = {
  sourceUrl: "https://stripe.com",
  title: "Stripe | Financial Infrastructure to Grow Your Revenue",
  description:
    "Stripe powers online and in-person payment processing and financial solutions for businesses of all sizes. Accept payments, send payouts, and automate financial processes.",
  ogTitle: "Stripe | Financial Infrastructure to Grow Your Revenue",
  ogDescription:
    "Stripe powers online and in-person payment processing and financial solutions for businesses of all sizes.",
  ogImage: "/api/og?title=Stripe+%7C+Financial+Infrastructure&subtitle=Online+and+in-person+payment+processing+for+businesses+of+all+sizes.&domain=stripe.com&template=saas&theme=light",
  ogImageRaw: "https://stripe.com/img/v3/home/social.png",
  ogImageAlt: "Stripe financial infrastructure social preview",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogUrl: "https://stripe.com/",
  ogSiteName: "Stripe",
  ogType: "website",
  twitterCard: "summary_large_image",
  twitterTitle: "Stripe | Financial Infrastructure to Grow Your Revenue",
  twitterDescription:
    "Stripe powers online and in-person payment processing and financial solutions for businesses of all sizes.",
  twitterImage: "",
  twitterSite: "@stripe",
  canonicalUrl: "https://stripe.com/",
  faviconUrl: "",
  themeColor: "#09090B",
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
  audit: auditMetadata(DEFAULT_SAMPLE_META, DEFAULT_SAMPLE_IMAGE_HEALTH),
};
