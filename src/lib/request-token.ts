import crypto from "node:crypto";

export const ANALYZE_TOKEN_HEADER = "x-unfurl-token";
export const ANALYZE_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const CLOCK_SKEW_TOLERANCE_MS = 30_000;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getTokenSecret(): string {
  return (
    process.env.UNFURL_TOKEN_SECRET ||
    process.env.VERCEL_DEPLOYMENT_ID ||
    EPHEMERAL_FALLBACK_SECRET
  );
}

function signTimestamp(timestampStr: string): string {
  return crypto
    .createHmac("sha256", getTokenSecret())
    .update(timestampStr)
    .digest("hex");
}

/**
 * Generates a short-lived (15-minute) server-signed HMAC token for /api/v1/analyze.
 */
export function createAnalyzeToken(now = Date.now()): string {
  const ts = String(now);
  return `${ts}.${signTimestamp(ts)}`;
}

export interface TokenVerifyResult {
  ok: boolean;
  expired?: boolean;
}

/**
 * Verifies a server-signed HMAC token using constant-time comparison and checks 15-min expiry.
 */
export function verifyAnalyzeToken(
  rawToken: string | null | undefined,
  now = Date.now()
): TokenVerifyResult {
  if (!rawToken) return { ok: false };
  const parts = rawToken.trim().split(".");
  if (parts.length !== 2) return { ok: false };

  const [tsStr, providedHex] = parts;
  if (!/^\d{10,16}$/.test(tsStr) || !/^[0-9a-f]{64}$/i.test(providedHex)) {
    return { ok: false };
  }

  const expectedHex = signTimestamp(tsStr);
  const providedBuf = Buffer.from(providedHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) return { ok: false };
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { ok: false };
  }

  const issuedAt = Number(tsStr);
  if (!Number.isFinite(issuedAt)) return { ok: false };
  if (issuedAt > now + CLOCK_SKEW_TOLERANCE_MS) return { ok: false };
  if (now - issuedAt > ANALYZE_TOKEN_TTL_MS) {
    return { ok: false, expired: true };
  }

  return { ok: true };
}

/**
 * Enforces same-origin browser calls on /api/v1/analyze to block cross-site abuse and bare curl calls.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return fetchSite === "same-origin";
  }

  const expectedHost = (
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim() ||
    new URL(request.url).host
  ).toLowerCase();

  try {
    return new URL(origin).host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export interface TurnstileVerifyResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

/**
 * Verifies a Cloudflare Turnstile response token when TURNSTILE_SECRET_KEY is configured.
 * Gracefully skips when unset (e.g., local dev / self-hosting without Turnstile).
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string,
  fetchFn: typeof fetch = fetch
): Promise<TurnstileVerifyResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true, skipped: true };
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return {
      ok: false,
      error: "Please wait a moment for human verification to finish, then try again.",
    };
  }

  const body = new URLSearchParams({
    secret,
    response: trimmedToken,
  });
  if (remoteIp && remoteIp !== "unknown") {
    body.set("remoteip", remoteIp);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    const res = await fetchFn(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, error: "Verification service unavailable. Please try again." };
    }
    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: "Human verification failed. Please retry." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Human verification timed out. Please try again." };
  } finally {
    clearTimeout(timer);
  }
}
