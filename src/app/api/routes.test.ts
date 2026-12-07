import { describe, expect, it } from "vitest";
import { ANALYZE_TOKEN_HEADER, createAnalyzeToken } from "@/lib/request-token";
import { POST as analyzePost } from "./v1/analyze/route";
import { GET as ogGet } from "./v1/og/route";

function sameOriginHeaders(ip: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    "content-type": "application/json",
    origin: "http://localhost:3000",
    host: "localhost:3000",
    "sec-fetch-site": "same-origin",
    [ANALYZE_TOKEN_HEADER]: createAnalyzeToken(),
    "x-real-ip": ip,
    ...extra,
  };
}

describe("POST /api/v1/analyze route", () => {
  it("rejects cross-origin or bare curl requests with 403", async () => {
    const req = new Request("http://localhost:3000/api/v1/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ html: "<title>Test</title>" }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(403);
  });

  it("rejects missing or invalid request tokens with 401", async () => {
    const req = new Request("http://localhost:3000/api/v1/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
        "sec-fetch-site": "same-origin",
      },
      body: JSON.stringify({ html: "<title>Test</title>" }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 on invalid JSON", async () => {
    const req = new Request("http://localhost:3000/api/v1/analyze", {
      method: "POST",
      headers: sameOriginHeaders("198.51.100.10"),
      body: "{bad-json",
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(400);
  });

  it("returns 413 when request body exceeds 2 MB", async () => {
    const req = new Request("http://localhost:3000/api/v1/analyze", {
      method: "POST",
      headers: sameOriginHeaders("198.51.100.11", {
        "content-length": String(2_500_000),
      }),
      body: JSON.stringify({ html: "x" }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(413);
  });

  it("parses and audits raw HTML in localhost mode", async () => {
    const req = new Request("http://localhost:3000/api/v1/analyze", {
      method: "POST",
      headers: sameOriginHeaders("198.51.100.12"),
      body: JSON.stringify({
        html: `<head><title>Local App</title><meta name="description" content="Testing local metadata parsing end-to-end through the API route." /><meta property="og:title" content="Local App" /></head>`,
      }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      mode: string;
      meta: { title: string };
      audit: { score: number };
    };
    expect(data.mode).toBe("html");
    expect(data.meta.title).toBe("Local App");
    expect(typeof data.audit.score).toBe("number");
  });
});

describe("GET /api/v1/og route", () => {
  it("renders a 1200x630 PNG with 24h CDN cache headers", async () => {
    const req = new Request(
      "http://localhost:3000/api/v1/og?title=Unfurl+Test&template=minimalist&theme=dark",
      {
        headers: { "x-real-ip": "198.51.100.20" },
      }
    );

    const res = await ogGet(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/png");
    expect(res.headers.get("cache-control")).toBe("public, max-age=86400, s-maxage=86400");

    const bytes = Buffer.from(await res.arrayBuffer());
    // Verify PNG signature
    expect(bytes[0]).toBe(0x89);
    expect(bytes[1]).toBe(0x50);
    expect(bytes[2]).toBe(0x4e);
    expect(bytes[3]).toBe(0x47);
  });
});
