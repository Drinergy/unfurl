import type { AuditItem, AuditResult, ImageHealth, LlmsTxtHealth, UnfurlMetadata } from "./types";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Pure audit engine used both server-side (/api/analyze) and client-side (live editor re-audit).
 */
export function auditMetadata(
  meta: UnfurlMetadata,
  imageHealth?: ImageHealth,
  llmsTxt?: LlmsTxtHealth
): AuditResult {
  const items: AuditItem[] = [];

  // 1. Missing Core Tags
  const coreChecks: Array<{
    id: string;
    label: string;
    value: string;
    field: keyof UnfurlMetadata;
    missingMsg: string;
    presentMsg: string;
  }> = [
    {
      id: "core-title",
      label: "<title>",
      value: meta.title,
      field: "title",
      missingMsg: "Missing <title> tag — search engines and browser tabs rely on this.",
      presentMsg: "<title> tag is present.",
    },
    {
      id: "core-description",
      label: "meta description",
      value: meta.description,
      field: "description",
      missingMsg: "Missing meta description — Google will synthesize a snippet from page text.",
      presentMsg: "meta description is present.",
    },
    {
      id: "core-og-title",
      label: "og:title",
      value: meta.ogTitle,
      field: "ogTitle",
      missingMsg: "Missing og:title — social platforms may fall back to <title> or omit the heading.",
      presentMsg: "og:title is present.",
    },
    {
      id: "core-og-description",
      label: "og:description",
      value: meta.ogDescription,
      field: "ogDescription",
      missingMsg: "Missing og:description — social cards will appear sparse or truncated.",
      presentMsg: "og:description is present.",
    },
    {
      id: "core-og-image",
      label: "og:image",
      value: meta.ogImage || meta.ogImageRaw,
      field: "ogImage",
      missingMsg: "Missing og:image — links will appear without a preview image on Facebook and LinkedIn.",
      presentMsg: "og:image is present.",
    },
    {
      id: "core-og-url",
      label: "og:url",
      value: meta.ogUrl,
      field: "ogUrl",
      missingMsg: "Missing og:url — canonical share URL helps consolidate engagement across shares.",
      presentMsg: "og:url is present.",
    },
    {
      id: "core-twitter-card",
      label: "twitter:card",
      value: meta.twitterCard,
      field: "twitterCard",
      missingMsg: "Missing twitter:card — X (Twitter) requires this to render a rich link card.",
      presentMsg: `twitter:card is set to "${meta.twitterCard}".`,
    },
  ];

  for (const check of coreChecks) {
    const present = check.value.trim().length > 0;
    items.push({
      id: check.id,
      category: "Missing Core Tags",
      status: present ? "pass" : "error",
      label: check.label,
      message: present ? check.presentMsg : check.missingMsg,
      field: check.field,
    });
  }

  // 2. Character Limits
  const effectiveTitle = (meta.ogTitle || meta.title).trim();
  if (effectiveTitle.length > 0) {
    if (effectiveTitle.length > 60) {
      items.push({
        id: "len-title",
        category: "Character Limits",
        status: "warn",
        label: "Title length",
        message: `Title is ${effectiveTitle.length} chars (recommended: 50–60). It may be truncated on Google and X.`,
        field: meta.ogTitle ? "ogTitle" : "title",
      });
    } else if (effectiveTitle.length < 15) {
      items.push({
        id: "len-title",
        category: "Character Limits",
        status: "warn",
        label: "Title length",
        message: `Title is only ${effectiveTitle.length} chars (recommended: 50–60). Consider making it more descriptive.`,
        field: meta.ogTitle ? "ogTitle" : "title",
      });
    } else {
      items.push({
        id: "len-title",
        category: "Character Limits",
        status: "pass",
        label: "Title length",
        message: `Title is ${effectiveTitle.length} chars — fits cleanly across Google and social cards.`,
        field: meta.ogTitle ? "ogTitle" : "title",
      });
    }
  }

  const effectiveDesc = (meta.ogDescription || meta.description).trim();
  if (effectiveDesc.length > 0) {
    if (effectiveDesc.length > 160) {
      items.push({
        id: "len-description",
        category: "Character Limits",
        status: "warn",
        label: "Description length",
        message: `Description is ${effectiveDesc.length} chars (recommended: 110–160). It may be truncated in search results.`,
        field: meta.ogDescription ? "ogDescription" : "description",
      });
    } else if (effectiveDesc.length < 50) {
      items.push({
        id: "len-description",
        category: "Character Limits",
        status: "warn",
        label: "Description length",
        message: `Description is ${effectiveDesc.length} chars (recommended: 110–160). Add more context to improve click-through rate.`,
        field: meta.ogDescription ? "ogDescription" : "description",
      });
    } else {
      items.push({
        id: "len-description",
        category: "Character Limits",
        status: "pass",
        label: "Description length",
        message: `Description is ${effectiveDesc.length} chars — optimal for search and social snippets.`,
        field: meta.ogDescription ? "ogDescription" : "description",
      });
    }
  }

  // 3. Image Health
  const rawImg = (meta.ogImageRaw || meta.ogImage).trim();
  if (rawImg) {
    const isAbsolute = /^https?:\/\//i.test(rawImg);
    if (!isAbsolute) {
      items.push({
        id: "img-absolute",
        category: "Image Health",
        status: "error",
        label: "Absolute og:image URL",
        message: `Image uses a relative path ("${rawImg}") instead of an absolute URL (https://...). Social crawlers often fail to resolve relative paths.`,
        field: "ogImage",
      });
    } else {
      items.push({
        id: "img-absolute",
        category: "Image Health",
        status: "pass",
        label: "Absolute og:image URL",
        message: "og:image uses a valid absolute HTTP(S) URL.",
        field: "ogImage",
      });
    }

    if (imageHealth && imageHealth.checked && imageHealth.url === meta.ogImage) {
      if (!imageHealth.ok) {
        items.push({
          id: "img-reachable",
          category: "Image Health",
          status: "error",
          label: "Image reachability",
          message: imageHealth.error ?? "og:image could not be fetched.",
          field: "ogImage",
        });
      } else {
        items.push({
          id: "img-reachable",
          category: "Image Health",
          status: "pass",
          label: "Image reachability",
          message: `Image returned HTTP ${imageHealth.status ?? 200}${imageHealth.contentType ? ` (${imageHealth.contentType})` : ""}.`,
          field: "ogImage",
        });

        if (imageHealth.contentType && !imageHealth.contentType.startsWith("image/")) {
          items.push({
            id: "img-type",
            category: "Image Health",
            status: "error",
            label: "Image content type",
            message: `Expected an image/* Content-Type but received "${imageHealth.contentType}".`,
            field: "ogImage",
          });
        }

        if (imageHealth.sizeBytes !== null) {
          if (imageHealth.sizeBytes > MAX_IMAGE_BYTES) {
            items.push({
              id: "img-size",
              category: "Image Health",
              status: "error",
              label: "Image file size",
              message: `Image is ${formatBytes(imageHealth.sizeBytes)} — exceeds the 5 MB limit for X and WhatsApp.`,
              field: "ogImage",
            });
          } else {
            items.push({
              id: "img-size",
              category: "Image Health",
              status: "pass",
              label: "Image file size",
              message: `Image size is ${formatBytes(imageHealth.sizeBytes)} (under the 5 MB limit).`,
              field: "ogImage",
            });
          }
        }

        const w = imageHealth.width ?? meta.ogImageWidth;
        const h = imageHealth.height ?? meta.ogImageHeight;
        if (w && h) {
          if (w < 600 || h < 315) {
            items.push({
              id: "img-dimensions",
              category: "Image Health",
              status: "warn",
              label: "Image dimensions",
              message: `Image is ${w}×${h}px (recommended: 1200×630px). Small images may render blurry or as thumbnails.`,
              field: "ogImage",
            });
          } else {
            items.push({
              id: "img-dimensions",
              category: "Image Health",
              status: "pass",
              label: "Image dimensions",
              message: `Image dimensions are ${w}×${h}px (meets high-resolution card guidelines).`,
              field: "ogImage",
            });
          }
        }
      }
    }
  }

  // 4. Platform Fallbacks
  if (meta.twitterCard === "summary") {
    items.push({
      id: "fallback-twitter-card",
      category: "Platform Fallbacks",
      status: "warn",
      label: "X card format",
      message: 'Tip: Use "summary_large_image" instead of "summary" for a full-width card on X (Twitter).',
      field: "twitterCard",
    });
  } else if (meta.twitterCard === "summary_large_image") {
    items.push({
      id: "fallback-twitter-card",
      category: "Platform Fallbacks",
      status: "pass",
      label: "X card format",
      message: 'Uses "summary_large_image" for full-width X (Twitter) previews.',
      field: "twitterCard",
    });
  }

  if (meta.canonicalUrl.trim()) {
    items.push({
      id: "fallback-canonical",
      category: "Platform Fallbacks",
      status: "pass",
      label: "Canonical URL",
      message: "Canonical link tag is present to prevent duplicate-content indexing.",
      field: "canonicalUrl",
    });
  } else {
    items.push({
      id: "fallback-canonical",
      category: "Platform Fallbacks",
      status: "warn",
      label: "Canonical URL",
      message: 'Missing <link rel="canonical"> — add one to consolidate search engine ranking.',
      field: "canonicalUrl",
    });
  }

  // 5. GEO / AI Readiness
  if (meta.jsonLdTypes.length > 0) {
    items.push({
      id: "geo-jsonld",
      category: "GEO / AI Readiness",
      status: "pass",
      label: "JSON-LD structured data",
      message: `Found Schema.org JSON-LD (${meta.jsonLdTypes.slice(0, 4).join(", ")}) for AI entity understanding.`,
    });
  } else {
    items.push({
      id: "geo-jsonld",
      category: "GEO / AI Readiness",
      status: "warn",
      label: "JSON-LD structured data",
      message:
        'Missing <script type="application/ld+json"> — add Schema.org JSON-LD (WebSite, Organization, or Article) so AI search engines cite your page accurately.',
    });
  }

  const robotsLower = meta.robots.toLowerCase();
  if (robotsLower.includes("noindex") || robotsLower.includes("noai")) {
    items.push({
      id: "geo-robots",
      category: "GEO / AI Readiness",
      status: "error",
      label: "AI & search indexing",
      message: `meta robots is "${meta.robots}" — this blocks search and generative AI engines from indexing this page.`,
    });
  } else {
    items.push({
      id: "geo-robots",
      category: "GEO / AI Readiness",
      status: "pass",
      label: "AI & search indexing",
      message: meta.robots
        ? `meta robots allows indexing ("${meta.robots}").`
        : "No noindex/noai directive blocking search or AI crawlers.",
    });
  }

  if (meta.lang.trim()) {
    items.push({
      id: "geo-lang",
      category: "GEO / AI Readiness",
      status: "pass",
      label: "Document language",
      message: `<html lang="${meta.lang}"> declared for accurate locale indexing.`,
    });
  } else {
    items.push({
      id: "geo-lang",
      category: "GEO / AI Readiness",
      status: "warn",
      label: "Document language",
      message: 'Missing <html lang="en"> attribute — declare your page language for search and AI models.',
    });
  }

  if (llmsTxt && llmsTxt.checked) {
    if (llmsTxt.exists) {
      items.push({
        id: "geo-llms-txt",
        category: "GEO / AI Readiness",
        status: "pass",
        label: "/llms.txt",
        message: "Found /llms.txt — AI agents and answer engines can read your site summary directly.",
      });
    } else {
      items.push({
        id: "geo-llms-txt",
        category: "GEO / AI Readiness",
        status: "warn",
        label: "/llms.txt",
        message:
          "No /llms.txt file found at site root — consider adding one to guide AI crawlers (GEO best practice).",
      });
    }
  }

  // Score calculation: start at 100, deduct 12 per error and 4 per warning, clamped [0, 100]
  let pass = 0;
  let warn = 0;
  let error = 0;
  for (const item of items) {
    if (item.status === "pass") pass++;
    else if (item.status === "warn") warn++;
    else error++;
  }

  const score = Math.max(0, Math.min(100, 100 - error * 12 - warn * 4));

  return {
    score,
    counts: { pass, warn, error },
    items,
  };
}

/**
 * Auto-populates missing tags from existing scraped values and sensible defaults,
 * returning the updated metadata plus the first field that still requires user input.
 */
export function applyQuickFixes(meta: UnfurlMetadata): {
  nextMeta: UnfurlMetadata;
  fixedFields: Array<keyof UnfurlMetadata>;
  firstUnresolvedField: keyof UnfurlMetadata | null;
} {
  const nextMeta: UnfurlMetadata = { ...meta };
  const fixedFields: Array<keyof UnfurlMetadata> = [];

  if (!nextMeta.title && nextMeta.ogTitle) {
    nextMeta.title = nextMeta.ogTitle;
    fixedFields.push("title");
  }
  if (!nextMeta.ogTitle && nextMeta.title) {
    nextMeta.ogTitle = nextMeta.title;
    fixedFields.push("ogTitle");
  }
  if (!nextMeta.description && nextMeta.ogDescription) {
    nextMeta.description = nextMeta.ogDescription;
    fixedFields.push("description");
  }
  if (!nextMeta.ogDescription && nextMeta.description) {
    nextMeta.ogDescription = nextMeta.description;
    fixedFields.push("ogDescription");
  }
  if (!nextMeta.ogUrl && (nextMeta.canonicalUrl || nextMeta.sourceUrl)) {
    nextMeta.ogUrl = nextMeta.canonicalUrl || nextMeta.sourceUrl;
    fixedFields.push("ogUrl");
  }
  if (!nextMeta.canonicalUrl && (nextMeta.ogUrl || nextMeta.sourceUrl)) {
    nextMeta.canonicalUrl = nextMeta.ogUrl || nextMeta.sourceUrl;
    fixedFields.push("canonicalUrl");
  }
  if (!nextMeta.twitterCard || nextMeta.twitterCard === "summary") {
    nextMeta.twitterCard = "summary_large_image";
    fixedFields.push("twitterCard");
  }
  if (!nextMeta.ogImage && nextMeta.twitterImage) {
    nextMeta.ogImage = nextMeta.twitterImage;
    nextMeta.ogImageRaw = nextMeta.twitterImage;
    fixedFields.push("ogImage");
  } else if (nextMeta.ogImage && nextMeta.ogImageRaw && !/^https?:\/\//i.test(nextMeta.ogImageRaw)) {
    if (/^https?:\/\//i.test(nextMeta.ogImage)) {
      nextMeta.ogImageRaw = nextMeta.ogImage;
      fixedFields.push("ogImage");
    }
  }

  const orderedRequired: Array<keyof UnfurlMetadata> = [
    "title",
    "description",
    "ogImage",
    "ogUrl",
    "canonicalUrl",
  ];
  const firstUnresolvedField =
    orderedRequired.find((key) => !String(nextMeta[key] ?? "").trim()) ?? null;

  return { nextMeta, fixedFields, firstUnresolvedField };
}
