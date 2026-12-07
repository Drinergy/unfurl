import type { AuditResult, UnfurlMetadata } from "./types";

export function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function escapeHtmlAttr(value: string): string {
  return escapeHtmlText(value)
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeJsString(value: string): string {
  return JSON.stringify(value);
}

/**
 * Generates clean, properly escaped Standard HTML <head> metadata tags.
 */
export function generateHtmlMetaTags(meta: UnfurlMetadata): string {
  const lines: string[] = [];

  const title = meta.title.trim() || meta.ogTitle.trim();
  const description = meta.description.trim() || meta.ogDescription.trim();
  const ogTitle = meta.ogTitle.trim() || title;
  const ogDescription = meta.ogDescription.trim() || description;
  const ogUrl = meta.ogUrl.trim() || meta.canonicalUrl.trim() || meta.sourceUrl.trim();
  const ogImage = meta.ogImage.trim();
  const twitterCard = meta.twitterCard || "summary_large_image";

  if (title) {
    lines.push(`<title>${escapeHtmlText(title)}</title>`);
  }
  if (description) {
    lines.push(`<meta name="description" content="${escapeHtmlAttr(description)}" />`);
  }
  if (meta.canonicalUrl.trim()) {
    lines.push(`<link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl.trim())}" />`);
  }

  lines.push("");
  lines.push("<!-- Open Graph / Facebook -->");
  lines.push(`<meta property="og:type" content="${escapeHtmlAttr(meta.ogType.trim() || "website")}" />`);
  if (ogUrl) {
    lines.push(`<meta property="og:url" content="${escapeHtmlAttr(ogUrl)}" />`);
  }
  if (ogTitle) {
    lines.push(`<meta property="og:title" content="${escapeHtmlAttr(ogTitle)}" />`);
  }
  if (ogDescription) {
    lines.push(`<meta property="og:description" content="${escapeHtmlAttr(ogDescription)}" />`);
  }
  if (ogImage) {
    lines.push(`<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`);
  }
  if (meta.ogSiteName.trim()) {
    lines.push(`<meta property="og:site_name" content="${escapeHtmlAttr(meta.ogSiteName.trim())}" />`);
  }

  lines.push("");
  lines.push("<!-- X (Twitter) -->");
  lines.push(`<meta name="twitter:card" content="${escapeHtmlAttr(twitterCard)}" />`);
  if (ogTitle) {
    lines.push(`<meta name="twitter:title" content="${escapeHtmlAttr(meta.twitterTitle.trim() || ogTitle)}" />`);
  }
  if (ogDescription) {
    lines.push(
      `<meta name="twitter:description" content="${escapeHtmlAttr(meta.twitterDescription.trim() || ogDescription)}" />`
    );
  }
  if (meta.twitterImage.trim() || ogImage) {
    lines.push(
      `<meta name="twitter:image" content="${escapeHtmlAttr(meta.twitterImage.trim() || ogImage)}" />`
    );
  }
  if (meta.twitterSite.trim()) {
    lines.push(`<meta name="twitter:site" content="${escapeHtmlAttr(meta.twitterSite.trim())}" />`);
  }

  return lines.join("\n").trim();
}

/**
 * Generates clean Next.js App Router `export const metadata: Metadata = { ... }`.
 */
export function generateNextJsMetadata(meta: UnfurlMetadata): string {
  const title = meta.title.trim() || meta.ogTitle.trim();
  const description = meta.description.trim() || meta.ogDescription.trim();
  const ogTitle = meta.ogTitle.trim() || title;
  const ogDescription = meta.ogDescription.trim() || description;
  const ogUrl = meta.ogUrl.trim() || meta.canonicalUrl.trim() || meta.sourceUrl.trim();
  const ogImage = meta.ogImage.trim();
  const twitterCard = meta.twitterCard || "summary_large_image";

  const lines: string[] = [];
  lines.push('import type { Metadata } from "next";');
  lines.push("");
  lines.push("export const metadata: Metadata = {");

  if (title) {
    lines.push(`  title: ${escapeJsString(title)},`);
  }
  if (description) {
    lines.push(`  description: ${escapeJsString(description)},`);
  }
  if (meta.canonicalUrl.trim()) {
    lines.push("  alternates: {");
    lines.push(`    canonical: ${escapeJsString(meta.canonicalUrl.trim())},`);
    lines.push("  },");
  }

  lines.push("  openGraph: {");
  lines.push(`    type: ${escapeJsString(meta.ogType.trim() || "website")},`);
  if (ogUrl) lines.push(`    url: ${escapeJsString(ogUrl)},`);
  if (ogTitle) lines.push(`    title: ${escapeJsString(ogTitle)},`);
  if (ogDescription) lines.push(`    description: ${escapeJsString(ogDescription)},`);
  if (meta.ogSiteName.trim()) {
    lines.push(`    siteName: ${escapeJsString(meta.ogSiteName.trim())},`);
  }
  if (ogImage) {
    lines.push("    images: [");
    lines.push("      {");
    lines.push(`        url: ${escapeJsString(ogImage)},`);
    lines.push(`        width: ${meta.ogImageWidth ?? 1200},`);
    lines.push(`        height: ${meta.ogImageHeight ?? 630},`);
    if (meta.ogImageAlt.trim() || ogTitle) {
      lines.push(`        alt: ${escapeJsString(meta.ogImageAlt.trim() || ogTitle)},`);
    }
    lines.push("      },");
    lines.push("    ],");
  }
  lines.push("  },");

  lines.push("  twitter: {");
  lines.push(`    card: ${escapeJsString(twitterCard)},`);
  if (ogTitle) lines.push(`    title: ${escapeJsString(meta.twitterTitle.trim() || ogTitle)},`);
  if (ogDescription) {
    lines.push(
      `    description: ${escapeJsString(meta.twitterDescription.trim() || ogDescription)},`
    );
  }
  if (meta.twitterImage.trim() || ogImage) {
    lines.push(`    images: [${escapeJsString(meta.twitterImage.trim() || ogImage)}],`);
  }
  if (meta.twitterSite.trim()) {
    lines.push(`    site: ${escapeJsString(meta.twitterSite.trim())},`);
  }
  lines.push("  },");

  lines.push("};");
  return lines.join("\n");
}

const PROMPT_DIFF_FIELDS: Array<{ key: keyof UnfurlMetadata; label: string }> = [
  { key: "title", label: "<title>" },
  { key: "description", label: "meta description" },
  { key: "ogTitle", label: "og:title" },
  { key: "ogDescription", label: "og:description" },
  { key: "ogImage", label: "og:image" },
  { key: "ogUrl", label: "og:url" },
  { key: "canonicalUrl", label: "canonical" },
  { key: "ogSiteName", label: "og:site_name" },
  { key: "twitterCard", label: "twitter:card" },
  { key: "twitterSite", label: "twitter:site" },
];

export function hasMetadataChanges(meta: UnfurlMetadata, baselineMeta: UnfurlMetadata): boolean {
  return PROMPT_DIFF_FIELDS.some(
    ({ key }) => String(meta[key] ?? "").trim() !== String(baselineMeta[key] ?? "").trim()
  );
}

function buildJsonLdTemplate(meta: UnfurlMetadata, targetUrl: string): string {
  const name = meta.ogSiteName.trim() || meta.ogTitle.trim() || meta.title.trim() || "Site Name";
  const description = meta.ogDescription.trim() || meta.description.trim();
  const image = meta.ogImage.trim();

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    url: targetUrl,
  };
  if (description) schema.description = description;
  if (image) schema.image = image;

  return JSON.stringify(schema, null, 2);
}

function buildLlmsTxtTemplate(meta: UnfurlMetadata, targetUrl: string): string {
  const name = meta.ogSiteName.trim() || meta.ogTitle.trim() || meta.title.trim() || "Site Name";
  const description =
    meta.ogDescription.trim() ||
    meta.description.trim() ||
    "Concise one-sentence summary of what this site offers.";

  return [
    `# ${name}`,
    "",
    `> ${description}`,
    "",
    "## Key Pages",
    `- [Home](${targetUrl}): Main overview and entry point`,
  ].join("\n");
}

/**
 * Generates a direct, well-engineered prompt for coding agents (Cursor, Claude Code,
 * Antigravity, Copilot) grounded in the user's actual edits/quick-fixes plus all
 * remaining Open Graph, SEO, and GEO (AI Search Readiness) issues.
 */
export function generateAiFixPrompt(
  meta: UnfurlMetadata,
  audit: AuditResult,
  baselineMeta?: UnfurlMetadata
): string {
  const targetUrl =
    meta.ogUrl.trim() || meta.canonicalUrl.trim() || meta.sourceUrl.trim() || "https://example.com";

  const remainingIssues = audit.items.filter((item) => item.status !== "pass");
  const ogSeoIssues = remainingIssues.filter((item) => item.category !== "GEO / AI Readiness");
  const geoIssues = remainingIssues.filter((item) => item.category === "GEO / AI Readiness");

  const changes: string[] = [];
  if (baselineMeta) {
    for (const { key, label } of PROMPT_DIFF_FIELDS) {
      const before = String(baselineMeta[key] ?? "").trim();
      const after = String(meta[key] ?? "").trim();
      if (before !== after) {
        const beforeDisplay = before ? JSON.stringify(before) : "(missing)";
        const afterDisplay = after ? JSON.stringify(after) : "(removed)";
        changes.push(`- \`${label}\`: ${beforeDisplay} -> ${afterDisplay}`);
      }
    }
  }

  const lines: string[] = [
    `Fix the Open Graph, Twitter Card, SEO, and GEO (Generative Engine Optimization) implementation for ${targetUrl}.`,
    `Current Unfurl audit score: ${audit.score}/100 (${audit.counts.error} errors, ${audit.counts.warn} warnings).`,
  ];

  if (changes.length > 0) {
    lines.push("", "## 1. Metadata Changes to Apply (live -> target)", ...changes);
  }

  if (ogSeoIssues.length > 0) {
    lines.push("", "## Open Graph & SEO Issues to Resolve");
    for (const item of ogSeoIssues) {
      const severity = item.status === "error" ? "ERROR" : "WARN";
      lines.push(`- [${severity}] \`${item.label}\`: ${item.message}`);
    }
  }

  if (geoIssues.length > 0) {
    lines.push("", "## GEO / AI Search Readiness Fixes");
    for (const item of geoIssues) {
      const severity = item.status === "error" ? "ERROR" : "WARN";
      lines.push(`- [${severity}] \`${item.label}\`: ${item.message}`);
    }

    const needsJsonLd = geoIssues.some((i) => i.id === "geo-jsonld");
    if (needsJsonLd) {
      lines.push(
        "",
        "Add valid Schema.org JSON-LD (`<script type=\"application/ld+json\">`) tailored to this page's actual entity type (e.g., `WebSite`, `Organization`, `Person`, `SoftwareApplication`, or `Article`):",
        "```json",
        buildJsonLdTemplate(meta, targetUrl),
        "```"
      );
    }

    const needsLlmsTxt = geoIssues.some((i) => i.id === "geo-llms-txt");
    if (needsLlmsTxt) {
      lines.push(
        "",
        "Serve a plain-text `/llms.txt` at the site root (using this stack's static assets directory or root route) summarizing key pages for AI crawlers and answer engines:",
        "```markdown",
        buildLlmsTxtTemplate(meta, targetUrl),
        "```"
      );
    }
  }

  lines.push(
    "",
    "## Target Rendered `<head>` Reference (Universal HTML)",
    "```html",
    generateHtmlMetaTags(meta),
    "```",
    "",
    "## Implementation Rules & Verification",
    "1. Inspect this repository first to identify its language, framework, and head/template mechanism (HTML layouts, server views, component metadata APIs, or static site config), and apply these tags using the stack's native convention without adding unnecessary dependencies.",
    "2. Preserve existing per-page dynamic metadata overrides; update only the shared defaults or the specific route/template matching this URL, and avoid emitting duplicate `<meta>` tags.",
    "3. Keep `og:image`, `twitter:image`, `og:url`, and `canonical` as absolute `https://` URLs (recommended `og:image`: `1200×630` PNG/JPG/WebP under 5 MB).",
    "4. Ensure `<html lang=\"...\">` is set and public pages do not emit `noindex` or `noai` in `meta[name=\"robots\"]`.",
    "5. Verify before finishing: run the repository's standard build/check command and inspect the rendered HTML `<head>` (and `/llms.txt` if added) to confirm every target tag and JSON-LD block is valid with zero duplicates."
  );

  return lines.join("\n");
}
