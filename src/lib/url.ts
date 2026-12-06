/**
 * Lightweight synchronous check for URLs rendered in UI attributes (href / src).
 * Rejects javascript:, data:, vbscript:, file:, etc.
 */
export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isLocalOgPath(raw: string): boolean {
  return raw.startsWith("/api/v1/og?") || raw.startsWith("/api/og?");
}

export function qualifyLocalOgUrl(raw: string, origin: string): string {
  if (!origin || !isLocalOgPath(raw)) return raw;
  return `${origin}${raw}`;
}
