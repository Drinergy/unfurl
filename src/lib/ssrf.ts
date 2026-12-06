import dns from "node:dns/promises";
import net from "node:net";
export { isSafeHttpUrl } from "./url";

export const DEFAULT_FETCH_TIMEOUT_MS = 5000;
export const DEFAULT_MAX_REDIRECTS = 3;
export const DEFAULT_MAX_HTML_BYTES = 1_500_000;
export const USER_AGENT =
  "Mozilla/5.0 (compatible; UnfurlBot/1.0; +https://github.com/Drinergy/unfurl)";

export class UnsafeUrlError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "UnsafeUrlError";
    this.statusCode = statusCode;
  }
}

export type DnsLookupFn = (hostname: string) => Promise<Array<{ address: string; family: number }>>;

const defaultLookup: DnsLookupFn = async (hostname) => {
  return dns.lookup(hostname, { all: true, verbatim: true });
};

/**
 * Normalizes a user-supplied URL (auto-prepending https:// if scheme is omitted)
 * and enforces strict http/https without embedded credentials.
 */
export function normalizePublicUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new UnsafeUrlError("Please enter a URL to inspect.");
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new UnsafeUrlError("Invalid URL format. Example: https://stripe.com");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UnsafeUrlError("Only http:// and https:// URLs are supported.");
  }

  if (parsed.username || parsed.password) {
    throw new UnsafeUrlError("URLs containing credentials are not allowed.");
  }

  if (!parsed.hostname) {
    throw new UnsafeUrlError("URL must include a valid hostname.");
  }

  const lowerHost = parsed.hostname.toLowerCase();
  if (
    lowerHost === "localhost" ||
    lowerHost.endsWith(".localhost") ||
    lowerHost.endsWith(".local") ||
    lowerHost.endsWith(".internal")
  ) {
    throw new UnsafeUrlError("Private or localhost addresses cannot be fetched. Use Raw HTML mode for localhost.");
  }

  return parsed;
}

function parseIpv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    result = (result << 8) | n;
  }
  return result >>> 0;
}

function isBlockedIpv4(ip: string): boolean {
  const num = parseIpv4ToInt(ip);
  if (num === null) return true;

  const first = (num >>> 24) & 0xff;
  const second = (num >>> 16) & 0xff;

  if (first === 0) return true; // 0.0.0.0/8 "this network"
  if (first === 10) return true; // 10.0.0.0/8 RFC1918
  if (first === 127) return true; // 127.0.0.0/8 loopback
  if (first === 169 && second === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (first === 172 && second >= 16 && second <= 31) return true; // 172.16.0.0/12 RFC1918
  if (first === 192 && second === 168) return true; // 192.168.0.0/16 RFC1918
  if (first === 100 && second >= 64 && second <= 127) return true; // 100.64.0.0/10 CGNAT
  if (first === 192 && second === 0 && ((num >>> 8) & 0xff) === 0) return true; // 192.0.0.0/24
  if (first === 198 && (second === 18 || second === 19)) return true; // 198.18.0.0/15 benchmark
  if (first >= 224) return true; // Multicast & reserved (224.0.0.0/4, 240.0.0.0/4)

  return false;
}

function expandIpv6ToHextets(rawIp: string): number[] | null {
  const ip = rawIp.toLowerCase().split("%")[0];
  let working = ip;

  // Convert trailing embedded IPv4 (e.g., ::ffff:127.0.0.1 or 0:0:0:0:0:ffff:127.0.0.1) into 2 hextets
  const lastColon = working.lastIndexOf(":");
  if (lastColon !== -1 && working.slice(lastColon + 1).includes(".")) {
    const v4Int = parseIpv4ToInt(working.slice(lastColon + 1));
    if (v4Int === null) return null;
    const hi = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo = (v4Int & 0xffff).toString(16);
    working = `${working.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = working.split("::");
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(":").filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":").filter(Boolean) : [];

  if (halves.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;

  const fullParts =
    halves.length === 2 ? [...left, ...Array<string>(missing).fill("0"), ...right] : left;
  if (fullParts.length !== 8) return null;

  const hextets: number[] = [];
  for (const part of fullParts) {
    if (!/^[0-9a-f]{1,4}$/.test(part)) return null;
    hextets.push(parseInt(part, 16));
  }
  return hextets;
}

function hextetsToIpv4(hi: number, lo: number): string {
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

function isBlockedIpv6(rawIp: string): boolean {
  const h = expandIpv6ToHextets(rawIp);
  if (!h) return true;

  const isAllZeroPrefix6 =
    h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0;
  const isAllZeroPrefix5 = h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0;

  // Unspecified (::) and Loopback (::1)
  if (isAllZeroPrefix6 && h[6] === 0 && (h[7] === 0 || h[7] === 1)) return true;

  // IPv4-compatible (::a.b.c.d)
  if (isAllZeroPrefix6 && (h[6] !== 0 || h[7] !== 0)) {
    return isBlockedIpv4(hextetsToIpv4(h[6], h[7]));
  }

  // IPv4-mapped (::ffff:a.b.c.d in any compressed/expanded/hex form)
  if (isAllZeroPrefix5 && h[5] === 0xffff) {
    return isBlockedIpv4(hextetsToIpv4(h[6], h[7]));
  }

  // NAT64 well-known prefix (64:ff9b::/96)
  if (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) {
    return isBlockedIpv4(hextetsToIpv4(h[6], h[7]));
  }

  // Unique local fc00::/7
  if ((h[0] & 0xfe00) === 0xfc00) return true;
  // Link-local fe80::/10
  if ((h[0] & 0xffc0) === 0xfe80) return true;
  // Multicast ff00::/8
  if ((h[0] & 0xff00) === 0xff00) return true;

  return false;
}

/**
 * Returns true when an IPv4 or IPv6 address belongs to a loopback, private,
 * link-local, CGNAT, cloud metadata, multicast, or reserved range.
 */
export function isBlockedIp(ip: string): boolean {
  const clean = ip.trim().replace(/^\[|\]$/g, "");
  const version = net.isIP(clean);
  if (version === 4) return isBlockedIpv4(clean);
  if (version === 6) return isBlockedIpv6(clean);
  return true;
}

/**
 * Resolves DNS and asserts every returned IP is publicly routable.
 */
export async function assertSafePublicUrl(
  url: URL,
  lookupFn: DnsLookupFn = defaultLookup
): Promise<void> {
  const hostname = url.hostname.replace(/^\[|\]$/g, "");

  if (net.isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) {
      throw new UnsafeUrlError(
        "Requests to private, loopback, or link-local IP addresses are blocked."
      );
    }
    return;
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await lookupFn(hostname);
  } catch {
    throw new UnsafeUrlError(`Could not resolve hostname "${hostname}".`, 422);
  }

  if (!records || records.length === 0) {
    throw new UnsafeUrlError(`Could not resolve hostname "${hostname}".`, 422);
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new UnsafeUrlError(
        "Target hostname resolves to a private or restricted network address."
      );
    }
  }
}

export interface SafeFetchOptions {
  method?: "GET" | "HEAD";
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxRedirects?: number;
  maxBytes?: number;
  lookupFn?: DnsLookupFn;
  fetchFn?: typeof fetch;
}

export interface SafeFetchResult {
  finalUrl: string;
  status: number;
  headers: Headers;
  body: Buffer;
}

async function readBoundedBody(response: Response, maxBytes: number): Promise<Buffer> {
  if (!response.body) return Buffer.alloc(0);

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      const remaining = maxBytes - total;
      if (remaining <= 0) {
        await reader.cancel();
        break;
      }

      if (value.byteLength > remaining) {
        chunks.push(value.subarray(0, remaining));
        total += remaining;
        await reader.cancel();
        break;
      }

      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total);
}

/**
 * Performs an SSRF-safe outbound HTTP(S) fetch with manual redirect re-validation,
 * strict timeout, and bounded response body reading.
 */
export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const {
    method = "GET",
    headers = {},
    timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
    maxRedirects = DEFAULT_MAX_REDIRECTS,
    maxBytes = DEFAULT_MAX_HTML_BYTES,
    lookupFn = defaultLookup,
    fetchFn = fetch,
  } = options;

  let currentUrl = normalizePublicUrl(rawUrl);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafePublicUrl(currentUrl, lookupFn);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetchFn(currentUrl.toString(), {
        method,
        headers: {
          "User-Agent": USER_AGENT,
          Accept:
            method === "HEAD"
              ? "*/*"
              : "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          ...headers,
        },
        redirect: "manual",
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === "AbortError") {
        throw new UnsafeUrlError(
          `Request timed out after ${Math.round(timeoutMs / 1000)}s.`,
          504
        );
      }
      throw new UnsafeUrlError("Unable to reach the target URL.", 502);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      clearTimeout(timer);
      if (!location) {
        throw new UnsafeUrlError("Received an invalid redirect without a Location header.", 502);
      }
      if (hop === maxRedirects) {
        throw new UnsafeUrlError(`Too many redirects (max ${maxRedirects}).`, 502);
      }
      try {
        const nextUrl = new URL(location, currentUrl);
        currentUrl = normalizePublicUrl(nextUrl.toString());
      } catch (err) {
        if (err instanceof UnsafeUrlError) throw err;
        throw new UnsafeUrlError("Redirect target URL is invalid.", 502);
      }
      continue;
    }

    try {
      const body = method === "HEAD" ? Buffer.alloc(0) : await readBoundedBody(response, maxBytes);
      return {
        finalUrl: currentUrl.toString(),
        status: response.status,
        headers: response.headers,
        body,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new UnsafeUrlError(`Too many redirects (max ${maxRedirects}).`, 502);
}
