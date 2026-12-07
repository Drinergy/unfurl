import { describe, expect, it } from "vitest";
import { getClientIp } from "./rate-limit";
import {
  ANALYZE_TOKEN_TTL_MS,
  createAnalyzeToken,
  isSameOriginRequest,
  verifyAnalyzeToken,
  verifyTurnstileToken,
} from "./request-token";

describe("HMAC analyze token (15-min TTL)", () => {
  it("accepts valid tokens within 15 minutes and rejects expired or tampered tokens", () => {
    const now = 1_700_000_000_000;
    const token = createAnalyzeToken(now);

    expect(verifyAnalyzeToken(token, now + 5_000)).toEqual({ ok: true });
    expect(verifyAnalyzeToken(token, now + ANALYZE_TOKEN_TTL_MS)).toEqual({ ok: true });
    expect(verifyAnalyzeToken(token, now + ANALYZE_TOKEN_TTL_MS + 1)).toEqual({
      ok: false,
      expired: true,
    });

    // Tampered signature
    const [ts, sig] = token.split(".");
    const tampered = `${ts}.${sig.slice(0, -1)}${sig.endsWith("a") ? "b" : "a"}`;
    expect(verifyAnalyzeToken(tampered, now + 1000)).toEqual({ ok: false });
    expect(verifyAnalyzeToken(null, now)).toEqual({ ok: false });
    expect(verifyAnalyzeToken("bad-token", now)).toEqual({ ok: false });
  });
});

describe("Same-origin & trusted IP extraction", () => {
  it("blocks cross-site and bare curl requests while allowing same-origin requests", () => {
    const sameOriginReq = new Request("https://unfurl-meta.vercel.app/api/v1/analyze", {
      method: "POST",
      headers: {
        origin: "https://unfurl-meta.vercel.app",
        host: "unfurl-meta.vercel.app",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(isSameOriginRequest(sameOriginReq)).toBe(true);

    const crossSiteReq = new Request("https://unfurl-meta.vercel.app/api/v1/analyze", {
      method: "POST",
      headers: {
        origin: "https://evil.example.com",
        host: "unfurl-meta.vercel.app",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(isSameOriginRequest(crossSiteReq)).toBe(false);

    const bareCurlReq = new Request("https://unfurl-meta.vercel.app/api/v1/analyze", {
      method: "POST",
    });
    expect(isSameOriginRequest(bareCurlReq)).toBe(false);
  });

  it("prefers Vercel/real-ip trusted headers over spoofed leading x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": "1.1.1.1, 203.0.113.5",
      "x-real-ip": "203.0.113.5",
    });
    expect(getClientIp(headers)).toBe("203.0.113.5");

    const vercelHeaders = new Headers({
      "x-forwarded-for": "9.9.9.9",
      "x-vercel-forwarded-for": "198.51.100.42",
    });
    expect(getClientIp(vercelHeaders)).toBe("198.51.100.42");

    const proxyOnly = new Headers({
      "x-forwarded-for": "1.1.1.1, 198.51.100.99",
    });
    expect(getClientIp(proxyOnly)).toBe("198.51.100.99");
  });
});

describe("Cloudflare Turnstile verification", () => {
  it("skips when TURNSTILE_SECRET_KEY is unset and verifies when configured", async () => {
    const prev = process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TURNSTILE_SECRET_KEY;
    try {
      expect(await verifyTurnstileToken(undefined, "203.0.113.1")).toEqual({
        ok: true,
        skipped: true,
      });

      process.env.TURNSTILE_SECRET_KEY = "test-secret";
      const missingRes = await verifyTurnstileToken("", "203.0.113.1");
      expect(missingRes.ok).toBe(false);

      const okRes = await verifyTurnstileToken(
        "valid-cf-token",
        "203.0.113.1",
        async () => new Response(JSON.stringify({ success: true }), { status: 200 })
      );
      expect(okRes).toEqual({ ok: true });

      const failRes = await verifyTurnstileToken(
        "invalid-cf-token",
        "203.0.113.1",
        async () => new Response(JSON.stringify({ success: false }), { status: 200 })
      );
      expect(failRes.ok).toBe(false);
    } finally {
      if (prev === undefined) delete process.env.TURNSTILE_SECRET_KEY;
      else process.env.TURNSTILE_SECRET_KEY = prev;
    }
  });
});
