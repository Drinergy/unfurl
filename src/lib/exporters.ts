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

/**
 * Generates a structured, copy-ready prompt users can paste into their AI coding assistant
 * (Cursor, Claude Code, Antigravity, Copilot, etc.) to fix all audit issues automatically.
 */
export function generateAiFixPrompt(meta: UnfurlMetadata, audit: AuditResult): string {
  const targetUrl = meta.ogUrl.trim() || meta.canonicalUrl.trim() || meta.sourceUrl.trim() || "my site";
  const issues = audit.items.filter((item) => item.status !== "pass");

  const lines: string[] = [
    `Update the Open Graph, Twitter Card, and SEO meta tags for ${targetUrl} based on this Unfurl audit (current score: ${audit.score}/100).`,
    "",
    "Instructions:",
    "1. Detect this project's framework (e.g., Next.js App Router `metadata`, static HTML `<head>`, Astro, Nuxt, etc.) and apply the metadata using its native convention.",
    "2. Fix every issue listed below without breaking existing layout, routing, or page-specific overrides.",
    "3. Ensure `og:image` and `twitter:image` use an absolute HTTPS URL (1200×630 recommended, under 5 MB).",
  ];

  if (issues.length > 0) {
    lines.push("", "Issues to fix:");
    for (const item of issues) {
      const severity = item.status === "error" ? "ERROR" : "WARNING";
      lines.push(`- [${severity}] ${item.label}: ${item.message}`);
    }
  } else {
    lines.push("", "All core checks pass — apply the exact target metadata below:");
  }

  lines.push(
    "",
    "Target HTML reference:",
    "```html",
    generateHtmlMetaTags(meta),
    "```",
    "",
    "Target Next.js App Router reference:",
    "```ts",
    generateNextJsMetadata(meta),
    "```"
  );

  return lines.join("\n");
}
