import { describe, expect, it } from "vitest";
import { applyQuickFixes, auditMetadata } from "./audit";
import {
  generateAiFixPrompt,
  generateHtmlMetaTags,
  generateNextJsMetadata,
} from "./exporters";
import { checkOgImageHealth, sniffImageDimensions } from "./image-health";
import { parseOgParams, buildOgImagePath } from "./og";
import { parseMetadataFromHtml } from "./parser";
import { RateLimiter } from "./rate-limit";

const SAMPLE_HTML = `<!doctype html>
<html>
  <head>
    <title>Unfurl — Open Graph Inspector & Generator</title>
    <meta name="description" content="Inspect, audit, preview, and generate Open Graph and Meta tags with a free Dynamic OG Image Builder for developers." />
    <meta property="og:title" content="Unfurl — Open Graph Inspector & Generator" />
    <meta property="og:description" content="Inspect, audit, preview, and generate Open Graph and Meta tags with a free Dynamic OG Image Builder." />
    <meta property="og:image" content="/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:url" content="https://unfurl.dev" />
    <meta property="og:site_name" content="Unfurl" />
    <meta name="twitter:card" content="summary" />
    <link rel="canonical" href="https://unfurl.dev" />
  </head>
</html>`;

describe("HTML metadata parser", () => {
  it("extracts core tags, resolves og:image while preserving raw path", () => {
    const meta = parseMetadataFromHtml(SAMPLE_HTML, "https://unfurl.dev/page");
    expect(meta.title).toBe("Unfurl — Open Graph Inspector & Generator");
    expect(meta.ogImageRaw).toBe("/og.png");
    expect(meta.ogImage).toBe("https://unfurl.dev/og.png");
    expect(meta.ogImageWidth).toBe(1200);
    expect(meta.ogImageHeight).toBe(630);
    expect(meta.twitterCard).toBe("summary");
    expect(meta.canonicalUrl).toBe("https://unfurl.dev");
  });
});

describe("Audit engine & quick fixes", () => {
  it("flags relative og:image paths and summary twitter:card", () => {
    const meta = parseMetadataFromHtml(SAMPLE_HTML, "https://unfurl.dev");
    const result = auditMetadata(meta);
    expect(result.items.find((i) => i.id === "img-absolute")?.status).toBe("error");
    expect(result.items.find((i) => i.id === "fallback-twitter-card")?.status).toBe("warn");
    expect(result.score).toBeLessThan(100);
  });

  it("flags images over 5MB and missing core tags", () => {
    const empty = parseMetadataFromHtml("<html><head></head></html>");
    const result = auditMetadata(empty);
    expect(result.counts.error).toBeGreaterThanOrEqual(7);
    expect(result.score).toBeLessThan(30);

    const heavyMeta = parseMetadataFromHtml(
      `<head>
        <title>Valid Title That Fits Within Fifty To Sixty Characters</title>
        <meta name="description" content="A well-written meta description that clearly explains the page in roughly one hundred and twenty characters for search results." />
        <meta property="og:title" content="Valid Title That Fits Within Fifty To Sixty Characters" />
        <meta property="og:description" content="A well-written meta description that clearly explains the page in roughly one hundred and twenty characters for search results." />
        <meta property="og:image" content="https://example.com/big.png" />
        <meta property="og:url" content="https://example.com" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href="https://example.com" />
      </head>`
    );
    const heavyAudit = auditMetadata(heavyMeta, {
      checked: true,
      url: "https://example.com/big.png",
      isAbsolute: true,
      ok: true,
      status: 200,
      contentType: "image/png",
      sizeBytes: 6 * 1024 * 1024,
      width: 1200,
      height: 630,
      error: null,
    });
    expect(heavyAudit.items.find((i) => i.id === "img-size")?.status).toBe("error");
  });

  it("applies quick fixes from available tags", () => {
    const partial = parseMetadataFromHtml(
      `<head><title>My Site</title><meta name="description" content="A helpful site description for testing quick fix." /></head>`,
      "https://example.com"
    );
    const { nextMeta, fixedFields, firstUnresolvedField } = applyQuickFixes(partial);
    expect(nextMeta.ogTitle).toBe("My Site");
    expect(nextMeta.ogDescription).toBe("A helpful site description for testing quick fix.");
    expect(nextMeta.ogUrl).toBe("https://example.com");
    expect(nextMeta.twitterCard).toBe("summary_large_image");
    expect(fixedFields.length).toBeGreaterThan(0);
    expect(firstUnresolvedField).toBe("ogImage");
  });
});

describe("Code exporters", () => {
  it("safely escapes HTML and JS special characters", () => {
    const meta = parseMetadataFromHtml("<html><head></head></html>");
    meta.title = `Tom & Jerry's "Best" <Script>`;
    meta.description = `Line "quoted" & <tag>`;
    meta.ogUrl = "https://example.com/?a=1&b=2";

    const html = generateHtmlMetaTags(meta);
    expect(html).toContain("&lt;Script&gt;");
    expect(html).toContain("&quot;Best&quot;");
    expect(html).toContain("&amp;");

    const nextCode = generateNextJsMetadata(meta);
    expect(nextCode).toContain('import type { Metadata } from "next";');
    expect(nextCode).toContain('title: "Tom & Jerry\'s \\"Best\\" <Script>"');
  });

  it("generates a direct AI fix prompt with live-to-target diffs, OG issues, and GEO templates", () => {
    const baseline = parseMetadataFromHtml(
      `<head><title>Karl Roque</title><meta name="description" content="Full-stack engineer building developer tools and web apps." /></head>`,
      "https://karlroque.netlify.app"
    );
    const { nextMeta } = applyQuickFixes(baseline);
    const audit = auditMetadata(nextMeta, undefined, {
      checked: true,
      exists: false,
      url: "https://karlroque.netlify.app/llms.txt",
    });
    const prompt = generateAiFixPrompt(nextMeta, audit, baseline);

    expect(prompt).toContain("https://karlroque.netlify.app");
    expect(prompt).toContain("## 1. Metadata Changes to Apply (live -> target)");
    expect(prompt).toContain('`og:title`: (missing) -> "Karl Roque"');
    expect(prompt).toContain('`twitter:card`: (missing) -> "summary_large_image"');
    expect(prompt).toContain("## Open Graph & SEO Issues to Resolve");
    expect(prompt).toContain("[ERROR] `og:image`");
    expect(prompt).toContain("## GEO / AI Search Readiness Fixes");
    expect(prompt).toContain('"@type": "WebSite"');
    expect(prompt).toContain("/llms.txt");
    expect(prompt).toContain("## Implementation Rules & Verification");
    expect(prompt).toContain("```html");
    expect(prompt).not.toContain("export const metadata: Metadata");
  });
});

describe("OG params & Rate limiter", () => {
  it("sanitizes and clamps /api/og query params", () => {
    const longTitle = "A".repeat(200);
    const params = new URLSearchParams({
      title: longTitle,
      template: "unknown",
      theme: "dark",
      accent: "not-a-color",
    });
    const parsed = parseOgParams(params);
    expect(parsed.title.length).toBe(100);
    expect(parsed.template).toBe("minimalist");
    expect(parsed.theme).toBe("dark");
    expect(parsed.accent).toBe("#FAFAFA");
    expect(buildOgImagePath(parsed)).toContain("/api/v1/og?");
  });

  it("enforces rate limit windows cleanly", () => {
    const limiter = new RateLimiter(2, 1000);
    expect(limiter.check("1.2.3.4", 1000).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 1100).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 1200).allowed).toBe(false);
    expect(limiter.check("1.2.3.4", 2001).allowed).toBe(true);
  });
});

describe("Image health & dimension sniffing", () => {
  it("extracts PNG dimensions from leading bytes and handles HEAD 405 fallback", async () => {
    // Minimal 24-byte PNG header with width=1200, height=630
    const pngHeader = Buffer.alloc(24);
    pngHeader.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    pngHeader.writeUInt32BE(1200, 16);
    pngHeader.writeUInt32BE(630, 20);

    expect(sniffImageDimensions(pngHeader)).toEqual({ width: 1200, height: 630 });

    const meta = parseMetadataFromHtml(
      `<head><meta property="og:image" content="https://cdn.example.com/card.png" /></head>`,
      "https://example.com"
    );

    const mockFetch: typeof fetch = async (_input, init) => {
      if (init?.method === "HEAD") {
        return new Response(null, { status: 405 });
      }
      return new Response(pngHeader, {
        status: 206,
        headers: {
          "content-type": "image/png",
          "content-range": "bytes 0-23/42000",
        },
      });
    };

    const health = await checkOgImageHealth(meta, {
      lookupFn: async () => [{ address: "93.184.216.34", family: 4 }],
      fetchFn: mockFetch,
    });

    expect(health.ok).toBe(true);
    expect(health.status).toBe(200);
    expect(health.sizeBytes).toBe(42000);
    expect(health.width).toBe(1200);
    expect(health.height).toBe(630);
  });
});

describe("GEO / AI Readiness parsing & audit", () => {
  it("extracts JSON-LD @type, html lang, and flags noindex robots", () => {
    const html = `<!doctype html>
      <html lang="en">
        <head>
          <title>GEO Test Page With Good Length For Search And Social</title>
          <meta name="robots" content="noindex, nofollow" />
          <script type="application/ld+json">
            {"@context":"https://schema.org","@graph":[{"@type":"WebSite"},{"@type":"Organization"}]}
          </script>
        </head>
      </html>`;

    const meta = parseMetadataFromHtml(html, "https://example.com");
    expect(meta.lang).toBe("en");
    expect(meta.jsonLdTypes).toEqual(["WebSite", "Organization"]);

    const audit = auditMetadata(meta, undefined, {
      checked: true,
      exists: false,
      url: "https://example.com/llms.txt",
    });

    expect(audit.items.find((i) => i.id === "geo-jsonld")?.status).toBe("pass");
    expect(audit.items.find((i) => i.id === "geo-lang")?.status).toBe("pass");
    expect(audit.items.find((i) => i.id === "geo-robots")?.status).toBe("error");
    expect(audit.items.find((i) => i.id === "geo-llms-txt")?.status).toBe("warn");
  });
});
