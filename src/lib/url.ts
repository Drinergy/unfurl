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
