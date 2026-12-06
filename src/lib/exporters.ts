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

/**
 * Generates a direct, agent-ready prompt grounded in the user's actual edits/quick-fixes
 * (comparing baseline scraped metadata vs. target metadata) plus any remaining audit issues.
 */
export function generateAiFixPrompt(
  meta: UnfurlMetadata,
  audit: AuditResult,
  baselineMeta?: UnfurlMetadata
): string {
  const targetUrl =
    meta.ogUrl.trim() || meta.canonicalUrl.trim() || meta.sourceUrl.trim() || "this site";
  const remainingIssues = audit.items.filter((item) => item.status !== "pass");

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
    `Update the Open Graph, Twitter Card, and SEO metadata for ${targetUrl}.`,
  ];

  if (changes.length > 0) {
    lines.push("", "## Changes to apply (live -> target)", ...changes);
  }

  if (remainingIssues.length > 0) {
    lines.push("", `## Remaining audit issues (score: ${audit.score}/100)`);
    for (const item of remainingIssues) {
      const severity = item.status === "error" ? "ERROR" : "WARN";
      lines.push(`- [${severity}] \`${item.label}\`: ${item.message}`);
    }
  }

  lines.push(
    "",
    "## Implementation rules",
    "- Locate this repository's root layout or document `<head>` and apply the metadata using the framework's native API (e.g., Next.js App Router `export const metadata`, Astro/HTML `<head>`, Nuxt `useSeoMeta`).",
    "- Preserve existing dynamic per-page metadata overrides; only update defaults or the specific page matching this URL.",
    "- Keep `og:image`, `twitter:image`, `og:url`, and `canonical` as absolute `https://` URLs (1200×630 recommended, under 5 MB).",
    "- After editing, verify the build/typecheck passes and confirm the rendered `<head>` contains every target tag below.",
    "",
    "## Exact target tags (HTML)",
    "```html",
    generateHtmlMetaTags(meta),
    "```",
    "",
    "## Exact target tags (Next.js App Router)",
    "```ts",
    generateNextJsMetadata(meta),
    "```"
  );

  return lines.join("\n");
}
