import fs from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { parseOgParams } from "@/lib/og";
import { getClientIp, ogRateLimiter } from "@/lib/rate-limit";
import { safeFetch } from "@/lib/ssrf";

export const runtime = "nodejs";

const ALLOWED_LOGO_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

interface LoadedFonts {
  sansRegular: Buffer;
  sansBold: Buffer;
  monoRegular: Buffer;
}

let cachedFontsPromise: Promise<LoadedFonts> | null = null;

function loadFonts(): Promise<LoadedFonts> {
  if (!cachedFontsPromise) {
    const fontsRoot = path.join(process.cwd(), "node_modules", "geist", "dist", "fonts");
    cachedFontsPromise = Promise.all([
      fs.readFile(path.join(fontsRoot, "geist-sans", "Geist-Regular.ttf")),
      fs.readFile(path.join(fontsRoot, "geist-sans", "Geist-Bold.ttf")),
      fs.readFile(path.join(fontsRoot, "geist-mono", "GeistMono-Regular.ttf")),
    ])
      .then(([sansRegular, sansBold, monoRegular]) => ({
        sansRegular,
        sansBold,
        monoRegular,
      }))
      .catch((err) => {
        cachedFontsPromise = null;
        throw err;
      });
  }
  return cachedFontsPromise;
}

async function fetchSafeLogoDataUri(logoUrl: string): Promise<string | null> {
  if (!logoUrl) return null;
  try {
    const res = await safeFetch(logoUrl, {
      method: "GET",
      timeoutMs: 3000,
      maxBytes: 256_000,
    });
    if (res.status < 200 || res.status >= 300) return null;
    const contentType = res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
    if (!ALLOWED_LOGO_TYPES.has(contentType)) return null;
    if (res.body.length === 0) return null;
    return `data:${contentType};base64,${res.body.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(request: Request): Promise<Response> {
  const rate = ogRateLimiter.check(getClientIp(request.headers));
  if (!rate.allowed) {
    return new Response("Too many requests", {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  const { searchParams } = new URL(request.url);
  const config = parseOgParams(searchParams);
  const [fonts, logoDataUri] = await Promise.all([
    loadFonts(),
    fetchSafeLogoDataUri(config.logo),
  ]);

  const isDark = config.theme === "dark";
  const bg = isDark ? "#09090B" : "#FAFAFA";
  const cardBg = isDark ? "#111113" : "#FFFFFF";
  const border = isDark ? "#27272A" : "#E4E4E7";
  const ink = isDark ? "#FAFAFA" : "#09090B";
  const muted = isDark ? "#A1A1AA" : "#52525B";

  let element: React.ReactElement;

  if (config.template === "blog") {
    element = (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: bg,
          color: ink,
          padding: "64px 72px",
          fontFamily: "Geist",
          borderTop: `12px solid ${config.accent}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {logoDataUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoDataUri}
                alt=""
                width={40}
                height={40}
                style={{ borderRadius: "8px", objectFit: "cover" }}
              />
            ) : (
              <div
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "999px",
                  backgroundColor: config.accent,
                }}
              />
            )}
            <span style={{ fontFamily: "GeistMono", fontSize: "22px", color: muted }}>
              {config.domain}
            </span>
          </div>
          <span
            style={{
              fontFamily: "GeistMono",
              fontSize: "18px",
              color: muted,
              border: `1px solid ${border}`,
              padding: "6px 14px",
              borderRadius: "999px",
            }}
          >
            ARTICLE
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "980px" }}>
          <div style={{ fontSize: "60px", fontWeight: 700, lineHeight: 1.12, letterSpacing: "-0.03em" }}>
            {config.title}
          </div>
          <div style={{ fontSize: "26px", lineHeight: 1.4, color: muted }}>
            {config.subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${border}`,
            paddingTop: "24px",
            fontFamily: "GeistMono",
            fontSize: "18px",
            color: muted,
          }}
        >
          <span>{config.domain}</span>
          <span>1200 × 630</span>
        </div>
      </div>
    );
  } else if (config.template === "saas") {
    element = (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: bg,
          color: ink,
          padding: "56px",
          fontFamily: "Geist",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: cardBg,
            border: `1px solid ${border}`,
            borderRadius: "24px",
            padding: "52px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {logoDataUri ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoDataUri}
                  alt=""
                  width={44}
                  height={44}
                  style={{ borderRadius: "10px", objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    backgroundColor: config.accent,
                    display: "flex",
                  }}
                />
              )}
              <span style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                {config.domain}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontFamily: "GeistMono",
                fontSize: "16px",
                color: muted,
              }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "999px",
                  backgroundColor: config.accent,
                }}
              />
              <span>OPEN GRAPH</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "900px" }}>
            <div style={{ fontSize: "56px", fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
              {config.title}
            </div>
            <div style={{ fontSize: "25px", lineHeight: 1.4, color: muted }}>
              {config.subtitle}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                height: "6px",
                width: "96px",
                borderRadius: "999px",
                backgroundColor: config.accent,
              }}
            />
            <span style={{ fontFamily: "GeistMono", fontSize: "18px", color: muted }}>
              {config.domain}
            </span>
          </div>
        </div>
      </div>
    );
  } else {
    // Minimalist
    element = (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: bg,
          color: ink,
          padding: "72px 80px",
          fontFamily: "Geist",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          {logoDataUri ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoDataUri}
              alt=""
              width={44}
              height={44}
              style={{ borderRadius: "10px", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "6px",
                backgroundColor: config.accent,
              }}
            />
          )}
          <span style={{ fontFamily: "GeistMono", fontSize: "22px", color: muted }}>
            {config.domain}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "22px", maxWidth: "980px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.035em" }}>
            {config.title}
          </div>
          <div style={{ fontSize: "27px", lineHeight: 1.4, color: muted }}>
            {config.subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            width: "100%",
            height: "2px",
            backgroundColor: border,
          }}
        />
      </div>
    );
  }

  return new ImageResponse(element, {
    width: 1200,
    height: 630,
    headers: {
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
    fonts: [
      {
        name: "Geist",
        data: fonts.sansRegular,
        style: "normal",
        weight: 400,
      },
      {
        name: "Geist",
        data: fonts.sansBold,
        style: "normal",
        weight: 700,
      },
      {
        name: "GeistMono",
        data: fonts.monoRegular,
        style: "normal",
        weight: 400,
      },
    ],
  });
}
