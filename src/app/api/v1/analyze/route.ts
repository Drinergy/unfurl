import { NextResponse } from "next/server";
import { auditMetadata } from "@/lib/audit";
import { checkOgImageHealth, createUncheckedImageHealth } from "@/lib/image-health";
import { parseMetadataFromHtml } from "@/lib/parser";
import { analyzeRateLimiter, getClientIp } from "@/lib/rate-limit";
import {
  ANALYZE_TOKEN_HEADER,
  isSameOriginRequest,
  verifyAnalyzeToken,
  verifyTurnstileToken,
} from "@/lib/request-token";
import { DEFAULT_MAX_HTML_BYTES, safeFetch, UnsafeUrlError } from "@/lib/ssrf";
import type { AnalyzeResponse, LlmsTxtHealth } from "@/lib/types";

export const runtime = "nodejs";

async function checkLlmsTxt(finalUrl: string): Promise<LlmsTxtHealth> {
  let llmsUrl = "";
  try {
    llmsUrl = new URL("/llms.txt", finalUrl).toString();
  } catch {
    return { checked: false, exists: false, url: "" };
  }

  try {
    const res = await safeFetch(llmsUrl, {
      method: "HEAD",
      timeoutMs: 2500,
    });
    const contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
    const isTextLike =
      !contentType || contentType.includes("text/plain") || contentType.includes("text/markdown");
    return {
      checked: true,
      exists: res.status >= 200 && res.status < 300 && isTextLike,
      url: llmsUrl,
    };
  } catch {
    return { checked: true, exists: false, url: llmsUrl };
  }
}

async function handleUrlAnalyze(rawUrl: string): Promise<NextResponse> {
  try {
    const res = await safeFetch(rawUrl, {
      method: "GET",
      maxBytes: DEFAULT_MAX_HTML_BYTES,
    });

    if (res.status === 403 || res.status === 401 || res.status === 429) {
      return NextResponse.json(
        {
          error: `Target site returned HTTP ${res.status} (likely bot protection or authentication). Paste the page's <head> in Raw HTML mode instead.`,
          suggestRawHtml: true,
        },
        { status: 502 }
      );
    }

    if (res.status >= 400) {
      return NextResponse.json(
        {
          error: `Target URL returned HTTP ${res.status}.`,
          suggestRawHtml: false,
        },
        { status: 502 }
      );
    }

    const html = res.body.toString("utf-8");
    const meta = parseMetadataFromHtml(html, res.finalUrl);
    const [imageHealth, llmsTxt] = await Promise.all([
      checkOgImageHealth(meta),
      checkLlmsTxt(res.finalUrl),
    ]);
    const audit = auditMetadata(meta, imageHealth, llmsTxt);

    const payload: AnalyzeResponse = {
      mode: "url",
      finalUrl: res.finalUrl,
      meta,
      imageHealth,
      llmsTxt,
      audit,
    };

    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof UnsafeUrlError) {
      const suggestRawHtml =
        err.message.toLowerCase().includes("localhost") ||
        err.message.toLowerCase().includes("private");
      return NextResponse.json(
        { error: err.message, suggestRawHtml },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Failed to analyze the target URL.", suggestRawHtml: false },
      { status: 500 }
    );
  }
}

function handleHtmlAnalyze(rawHtml: string, baseUrl = ""): NextResponse {
  if (!rawHtml.trim()) {
    return NextResponse.json(
      { error: "Please paste raw HTML (e.g. your <head> markup) to analyze." },
      { status: 400 }
    );
  }

  if (Buffer.byteLength(rawHtml, "utf-8") > DEFAULT_MAX_HTML_BYTES) {
    return NextResponse.json(
      { error: "Pasted HTML exceeds the 1.5 MB size limit." },
      { status: 413 }
    );
  }

  const safeBase = /^https?:\/\//i.test(baseUrl.trim()) ? baseUrl.trim() : "";
  const meta = parseMetadataFromHtml(rawHtml, safeBase);
  const imageHealth = createUncheckedImageHealth(meta);
  const audit = auditMetadata(meta, imageHealth);

  const payload: AnalyzeResponse = {
    mode: "html",
    finalUrl: safeBase || meta.canonicalUrl || meta.ogUrl || "localhost",
    meta,
    imageHealth,
    audit,
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: cross-origin or direct external API requests are not allowed." },
      { status: 403 }
    );
  }

  const tokenCheck = verifyAnalyzeToken(request.headers.get(ANALYZE_TOKEN_HEADER));
  if (!tokenCheck.ok) {
    return NextResponse.json(
      {
        error: tokenCheck.expired
          ? "Your 15-minute session token expired. Refresh the page to continue."
          : "Unauthorized: missing or invalid request token.",
        tokenExpired: Boolean(tokenCheck.expired),
      },
      { status: 401 }
    );
  }

  const clientIp = getClientIp(request.headers);
  const rate = analyzeRateLimiter.check(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const MAX_POST_BODY_BYTES = 2_000_000;
  const contentLength = Number.parseInt(request.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(contentLength) && contentLength > MAX_POST_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request body exceeds the 2 MB size limit." },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf-8") > MAX_POST_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request body exceeds the 2 MB size limit." },
        { status: 413 }
      );
    }
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const turnstileToken =
    typeof record.turnstileToken === "string" ? record.turnstileToken : undefined;
  const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error ?? "Human verification failed." },
      { status: 403 }
    );
  }

  if (typeof record.html === "string") {
    const baseUrl = typeof record.baseUrl === "string" ? record.baseUrl : "";
    return handleHtmlAnalyze(record.html, baseUrl);
  }

  if (typeof record.url === "string") {
    return handleUrlAnalyze(record.url);
  }

  return NextResponse.json(
    { error: 'Provide either a "url" or "html" string in the request body.' },
    { status: 400 }
  );
}
