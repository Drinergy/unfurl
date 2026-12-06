import * as cheerio from "cheerio";
import type { TwitterCardType, UnfurlMetadata } from "./types";

function cleanText(value: string | undefined): string {
  if (!value) return "";
  return value.replace(/\s+/g, " ").trim();
}

function parsePositiveInt(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number.parseInt(value.trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function resolveMaybeRelative(raw: string, baseUrl?: string): string {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (!baseUrl) return raw;
  try {
    return new URL(raw, baseUrl).toString();
  } catch {
    return raw;
  }
}

function normalizeTwitterCard(raw: string): TwitterCardType {
  const lower = raw.toLowerCase();
  if (
    lower === "summary_large_image" ||
    lower === "summary" ||
    lower === "app" ||
    lower === "player"
  ) {
    return lower;
  }
  return "";
}

function extractJsonLdTypes($: cheerio.CheerioAPI): string[] {
  const types = new Set<string>();

  const collect = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) collect(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (typeof rec["@type"] === "string" && rec["@type"].trim()) {
      types.add(rec["@type"].trim());
    } else if (Array.isArray(rec["@type"])) {
      for (const t of rec["@type"]) {
        if (typeof t === "string" && t.trim()) types.add(t.trim());
      }
    }
    if (Array.isArray(rec["@graph"])) {
      collect(rec["@graph"]);
    }
  };

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).text().trim();
    if (!raw) return;
    try {
      collect(JSON.parse(raw));
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });

  return Array.from(types);
}

/**
 * Extracts Open Graph, Twitter Card, GEO, and standard HTML metadata from raw HTML.
 */
export function parseMetadataFromHtml(html: string, sourceUrl = ""): UnfurlMetadata {
  const $ = cheerio.load(html);

  const getMeta = (selectors: string[]): string => {
    for (const selector of selectors) {
      const content = $(selector).first().attr("content");
      const cleaned = cleanText(content);
      if (cleaned) return cleaned;
    }
    return "";
  };

  const title = cleanText($("title").first().text());
  const description = getMeta(['meta[name="description"]', 'meta[name="Description"]']);

  const ogTitle = getMeta(['meta[property="og:title"]', 'meta[name="og:title"]']);
  const ogDescription = getMeta([
    'meta[property="og:description"]',
    'meta[name="og:description"]',
  ]);
  const ogImageRaw = getMeta([
    'meta[property="og:image"]',
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image:url"]',
    'meta[name="og:image"]',
  ]);
  const ogImageAlt = getMeta(['meta[property="og:image:alt"]', 'meta[name="og:image:alt"]']);
  const ogImageWidth = parsePositiveInt(
    getMeta(['meta[property="og:image:width"]', 'meta[name="og:image:width"]'])
  );
  const ogImageHeight = parsePositiveInt(
    getMeta(['meta[property="og:image:height"]', 'meta[name="og:image:height"]'])
  );
  const ogUrl = getMeta(['meta[property="og:url"]', 'meta[name="og:url"]']);
  const ogSiteName = getMeta(['meta[property="og:site_name"]', 'meta[name="og:site_name"]']);
  const ogType = getMeta(['meta[property="og:type"]', 'meta[name="og:type"]']);

  const twitterCard = normalizeTwitterCard(
    getMeta(['meta[name="twitter:card"]', 'meta[property="twitter:card"]'])
  );
  const twitterTitle = getMeta(['meta[name="twitter:title"]', 'meta[property="twitter:title"]']);
  const twitterDescription = getMeta([
    'meta[name="twitter:description"]',
    'meta[property="twitter:description"]',
  ]);
  const twitterImageRaw = getMeta([
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:src"]',
    'meta[property="twitter:image"]',
  ]);
  const twitterSite = getMeta(['meta[name="twitter:site"]', 'meta[property="twitter:site"]']);

  const canonicalRaw = cleanText($('link[rel="canonical"]').first().attr("href"));
  const faviconRaw = cleanText(
    $(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    )
      .first()
      .attr("href")
  );
  const themeColor = getMeta(['meta[name="theme-color"]']);
  const lang = cleanText($("html").first().attr("lang"));
  const robots = getMeta(['meta[name="robots"]', 'meta[name="Robots"]']);
  const author = getMeta(['meta[name="author"]', 'meta[property="article:author"]']);
  const jsonLdTypes = extractJsonLdTypes($);

  return {
    sourceUrl,
    title,
    description,
    ogTitle,
    ogDescription,
    ogImage: resolveMaybeRelative(ogImageRaw, sourceUrl),
    ogImageRaw,
    ogImageAlt,
    ogImageWidth,
    ogImageHeight,
    ogUrl,
    ogSiteName,
    ogType,
    twitterCard,
    twitterTitle,
    twitterDescription,
    twitterImage: resolveMaybeRelative(twitterImageRaw, sourceUrl),
    twitterSite,
    canonicalUrl: resolveMaybeRelative(canonicalRaw, sourceUrl),
    faviconUrl: resolveMaybeRelative(faviconRaw, sourceUrl),
    themeColor,
    lang,
    robots,
    author,
    jsonLdTypes,
  };
}
