import { safeFetch, type SafeFetchOptions } from "./ssrf";
import type { ImageHealth, UnfurlMetadata } from "./types";

const MAX_SNIFF_BYTES = 65_536;

export interface ImageDimensions {
  width: number;
  height: number;
}

/**
 * Reads pixel dimensions from the leading bytes of PNG, GIF, WebP, or JPEG buffers.
 */
export function sniffImageDimensions(buf: Buffer): ImageDimensions | null {
  if (buf.length < 24) return null;

  // PNG: 8-byte signature + IHDR chunk (width at 16, height at 20)
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    if (width > 0 && height > 0) return { width, height };
  }

  // GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    const width = buf.readUInt16LE(6);
    const height = buf.readUInt16LE(8);
    if (width > 0 && height > 0) return { width, height };
  }

  // WebP (RIFF....WEBP)
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP" &&
    buf.length >= 30
  ) {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === "VP8 " && buf.length >= 30) {
      const width = buf.readUInt16LE(26) & 0x3fff;
      const height = buf.readUInt16LE(28) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === "VP8L" && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      if (width > 0 && height > 0) return { width, height };
    }
  }

  // JPEG: scan SOF0 / SOF1 / SOF2 markers
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = buf.readUInt16BE(offset + 5);
        const width = buf.readUInt16BE(offset + 7);
        if (width > 0 && height > 0) return { width, height };
        break;
      }
      const segmentLength = buf.readUInt16BE(offset + 2);
      if (segmentLength < 2) break;
      offset += 2 + segmentLength;
    }
  }

  return null;
}

function parseContentRangeTotal(header: string | null): number | null {
  if (!header) return null;
  const match = header.match(/\/(\d+)$/);
  if (!match) return null;
  const n = Number.parseInt(match[1], 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function parseContentLength(header: string | null): number | null {
  if (!header) return null;
  const n = Number.parseInt(header, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function createUncheckedImageHealth(meta: UnfurlMetadata): ImageHealth {
  const raw = meta.ogImageRaw || meta.ogImage;
  const isAbsolute = /^https?:\/\//i.test(raw);
  return {
    checked: false,
    url: meta.ogImage || raw,
    isAbsolute,
    ok: false,
    status: null,
    contentType: null,
    sizeBytes: null,
    width: meta.ogImageWidth,
    height: meta.ogImageHeight,
    error: null,
  };
}

/**
 * Checks og:image reachability, Content-Type, file size, and pixel dimensions
 * via the shared SSRF-safe fetcher.
 */
export async function checkOgImageHealth(
  meta: UnfurlMetadata,
  fetchOptions?: Pick<SafeFetchOptions, "lookupFn" | "fetchFn" | "timeoutMs">
): Promise<ImageHealth> {
  const raw = meta.ogImageRaw || meta.ogImage;
  if (!raw) {
    return {
      checked: true,
      url: "",
      isAbsolute: false,
      ok: false,
      status: null,
      contentType: null,
      sizeBytes: null,
      width: null,
      height: null,
      error: "No og:image tag found.",
    };
  }

  const isAbsolute = /^https?:\/\//i.test(raw);
  const targetUrl = meta.ogImage || raw;

  if (!/^https?:\/\//i.test(targetUrl)) {
    return {
      checked: true,
      url: targetUrl,
      isAbsolute: false,
      ok: false,
      status: null,
      contentType: null,
      sizeBytes: null,
      width: meta.ogImageWidth,
      height: meta.ogImageHeight,
      error: "Relative image URL cannot be fetched without a public base URL.",
    };
  }

  try {
    let status: number | null = null;
    let contentType: string | null = null;
    let sizeBytes: number | null = null;
    let width = meta.ogImageWidth;
    let height = meta.ogImageHeight;

    // 1. Try lightweight HEAD first
    const headRes = await safeFetch(targetUrl, {
      ...fetchOptions,
      method: "HEAD",
      timeoutMs: fetchOptions?.timeoutMs ?? 4000,
    });

    status = headRes.status;
    contentType = headRes.headers.get("content-type")?.split(";")[0]?.trim() ?? null;
    sizeBytes = parseContentLength(headRes.headers.get("content-length"));

    const headRejected = status === 405 || status === 403 || status === 501;
    const needsSniff = headRejected || (status >= 200 && status < 300 && (!width || !height));

    // 2. Fallback or sniff first 64KB via Range GET for dimensions / servers rejecting HEAD
    if (needsSniff) {
      try {
        const rangeRes = await safeFetch(targetUrl, {
          ...fetchOptions,
          method: "GET",
          headers: { Range: `bytes=0-${MAX_SNIFF_BYTES - 1}` },
          maxBytes: MAX_SNIFF_BYTES,
          timeoutMs: fetchOptions?.timeoutMs ?? 4000,
        });

        if (headRejected || rangeRes.status === 200 || rangeRes.status === 206) {
          status = rangeRes.status === 206 ? 200 : rangeRes.status;
          contentType =
            rangeRes.headers.get("content-type")?.split(";")[0]?.trim() ?? contentType;
          sizeBytes =
            parseContentRangeTotal(rangeRes.headers.get("content-range")) ??
            parseContentLength(rangeRes.headers.get("content-length")) ??
            sizeBytes;

          if (!width || !height) {
            const dims = sniffImageDimensions(rangeRes.body);
            if (dims) {
              width = dims.width;
              height = dims.height;
            }
          }
        }
      } catch {
        // Keep HEAD telemetry if range sniff fails
      }
    }

    const ok = status !== null && status >= 200 && status < 300;
    return {
      checked: true,
      url: targetUrl,
      isAbsolute,
      ok,
      status,
      contentType,
      sizeBytes,
      width,
      height,
      error: ok ? null : `Image returned HTTP ${status}.`,
    };
  } catch (err) {
    return {
      checked: true,
      url: targetUrl,
      isAbsolute,
      ok: false,
      status: null,
      contentType: null,
      sizeBytes: null,
      width: meta.ogImageWidth,
      height: meta.ogImageHeight,
      error: err instanceof Error ? err.message : "Failed to verify image URL.",
    };
  }
}
