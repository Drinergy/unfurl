interface RateBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_STORE_KEYS = 2000;

/**
 * Stateless per-isolate sliding-window rate limiter with bounded memory.
 * shortcut: resets on serverless cold starts; sufficient for Hobby/MVP abuse mitigation.
 */
export class RateLimiter {
  private readonly store = new Map<string, RateBucket>();
  private readonly limit: number;
  private readonly windowMs: number;

  constructor(limit: number, windowMs: number) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  check(key: string, now = Date.now()): RateLimitResult {
    const existing = this.store.get(key);

    if (!existing || now >= existing.resetAt) {
      // Bound map growth by pruning expired entries or oldest key
      if (this.store.size >= MAX_STORE_KEYS) {
        for (const [k, v] of this.store) {
          if (now >= v.resetAt) this.store.delete(k);
        }
        if (this.store.size >= MAX_STORE_KEYS) {
          const oldestKey = this.store.keys().next().value;
          if (oldestKey !== undefined) this.store.delete(oldestKey);
        }
      }

      const resetAt = now + this.windowMs;
      this.store.set(key, { count: 1, resetAt });
      return {
        allowed: true,
        remaining: Math.max(0, this.limit - 1),
        retryAfterSeconds: Math.ceil(this.windowMs / 1000),
      };
    }

    if (existing.count >= this.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, this.limit - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
}

export const analyzeRateLimiter = new RateLimiter(30, 60_000);
export const ogRateLimiter = new RateLimiter(60, 60_000);

export function getClientIp(headers: Headers): string {
  // Prefer platform-set trusted headers over client-spoofable leading x-forwarded-for values
  const vercelForwarded = headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const ip = vercelForwarded.split(",")[0]?.trim();
    if (ip) return ip;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return "unknown";
}
