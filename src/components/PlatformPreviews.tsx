"use client";

import { useState } from "react";
import { ImageOff, LayoutGrid, Maximize2 } from "lucide-react";
import { isLocalOgPath, isSafeHttpUrl } from "@/lib/url";
import type { PreviewPlatform, UnfurlMetadata } from "@/lib/types";

interface PlatformPreviewsProps {
  meta: UnfurlMetadata;
  revealKey: number;
}

const PLATFORMS: Array<{
  id: PreviewPlatform;
  shortLabel: string;
  label: string;
  group: string;
  specHint: string;
}> = [
  { id: "x", shortLabel: "X", label: "X (Twitter)", group: "Social", specHint: "1.91:1 large card" },
  { id: "facebook", shortLabel: "Facebook", label: "Facebook", group: "Social", specHint: "1200×630 feed card" },
  { id: "linkedin", shortLabel: "LinkedIn", label: "LinkedIn", group: "Social", specHint: "1.91:1 post card" },
  { id: "discord", shortLabel: "Discord", label: "Discord", group: "Messaging", specHint: "Rich embed" },
  { id: "slack", shortLabel: "Slack", label: "Slack", group: "Messaging", specHint: "Link unfurl" },
  { id: "whatsapp", shortLabel: "WhatsApp", label: "WhatsApp / iMessage", group: "Messaging", specHint: "Chat bubble" },
  { id: "google-desktop", shortLabel: "Google", label: "Google Desktop", group: "Search", specHint: "SERP snippet" },
  { id: "google-mobile", shortLabel: "Mobile", label: "Google Mobile", group: "Search", specHint: "Mobile SERP" },
];

function getDisplayImage(meta: UnfurlMetadata): string | null {
  const candidate = (meta.ogImage || meta.twitterImage || "").trim();
  if (!candidate) return null;
  if (isLocalOgPath(candidate)) return candidate;
  return isSafeHttpUrl(candidate) ? candidate : null;
}

function getDisplayDomain(meta: UnfurlMetadata): string {
  const raw = meta.ogUrl || meta.canonicalUrl || meta.sourceUrl;
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "example.com";
  }
}

function getDisplayUrl(meta: UnfurlMetadata): string {
  return meta.canonicalUrl || meta.ogUrl || meta.sourceUrl || "https://example.com";
}

function CardImage({
  src,
  alt,
  aspectClass = "aspect-[1.91/1]",
}: {
  src: string | null;
  alt: string;
  aspectClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex ${aspectClass} w-full flex-col items-center justify-center gap-1.5 bg-zinc-100 text-zinc-400 dark:bg-zinc-900 dark:text-zinc-600`}
      >
        <ImageOff className="h-5 w-5" />
        <span className="font-mono text-[11px]">No preview image</span>
      </div>
    );
  }

  return (
    <div className={`relative ${aspectClass} w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function PreviewCard({ platform, meta }: { platform: PreviewPlatform; meta: UnfurlMetadata }) {
  const title = meta.ogTitle || meta.title || "Untitled Page";
  const desc = meta.ogDescription || meta.description || "No description provided.";
  const domain = getDisplayDomain(meta);
  const fullUrl = getDisplayUrl(meta);
  const image = getDisplayImage(meta);
  const siteName = meta.ogSiteName || domain;

  switch (platform) {
    case "x": {
      const isSummarySmall = meta.twitterCard === "summary";
      if (isSummarySmall) {
        return (
          <div className="flex overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
            <div className="w-28 shrink-0 border-r border-[#E4E4E7] dark:border-zinc-800">
              <CardImage key={image ?? "empty"} src={image} alt={title} aspectClass="h-full min-h-[112px]" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center p-3.5">
              <span className="truncate text-xs text-zinc-500">{domain}</span>
              <h4 className="mt-0.5 line-clamp-1 text-sm font-medium text-[#09090B] dark:text-[#FAFAFA]">
                {meta.twitterTitle || title}
              </h4>
              <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                {meta.twitterDescription || desc}
              </p>
            </div>
          </div>
        );
      }

      return (
        <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
          <div className="relative">
            <CardImage key={image ?? "empty"} src={image} alt={title} />
            <span className="absolute bottom-3 left-3 max-w-[88%] truncate rounded-md bg-black/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              {meta.twitterTitle || title}
            </span>
          </div>
          <div className="px-3.5 py-2.5 text-xs text-zinc-500 dark:text-zinc-400">From {domain}</div>
        </div>
      );
    }

    case "facebook":
      return (
        <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <CardImage key={image ?? "empty"} src={image} alt={title} />
          <div className="border-t border-[#E4E4E7] px-4 py-3 dark:border-zinc-800">
            <div className="truncate font-mono text-[11px] uppercase tracking-wide text-zinc-500">
              {domain}
            </div>
            <h4 className="mt-0.5 line-clamp-1 text-[15px] font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              {title}
            </h4>
            <p className="mt-0.5 line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400">{desc}</p>
          </div>
        </div>
      );

    case "linkedin":
      return (
        <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
          <CardImage key={image ?? "empty"} src={image} alt={title} />
          <div className="border-t border-[#E4E4E7] bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
            <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-[#09090B] dark:text-[#FAFAFA]">
              {title}
            </h4>
            <div className="mt-1 truncate text-xs text-zinc-500">{domain}</div>
          </div>
        </div>
      );

    case "discord":
      return (
        <div className="rounded-lg border border-[#E4E4E7] border-l-4 border-l-zinc-900 bg-white p-4 shadow-xs dark:border-zinc-800 dark:border-l-zinc-200 dark:bg-[#111113]">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{siteName}</div>
          <h4 className="mt-1 line-clamp-2 text-sm font-semibold text-[#09090B] underline-offset-2 hover:underline dark:text-[#FAFAFA]">
            {title}
          </h4>
          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {desc}
          </p>
          <div className="mt-3 overflow-hidden rounded-md border border-[#E4E4E7] dark:border-zinc-800">
            <CardImage key={image ?? "empty"} src={image} alt={title} />
          </div>
        </div>
      );

    case "slack":
      return (
        <div className="flex gap-3 rounded-xl border border-[#E4E4E7] bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
          <div className="w-1 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{siteName}</div>
            <h4 className="mt-0.5 line-clamp-1 text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              {title}
            </h4>
            <p className="mt-0.5 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">{desc}</p>
            <div className="mt-2.5 max-w-[340px] overflow-hidden rounded-md border border-[#E4E4E7] dark:border-zinc-800">
              <CardImage key={image ?? "empty"} src={image} alt={title} />
            </div>
          </div>
        </div>
      );

    case "whatsapp":
      return (
        <div className="mx-auto max-w-[360px] rounded-2xl border border-[#E4E4E7] bg-white p-2.5 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
          <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] dark:border-zinc-800 dark:bg-zinc-900">
            <CardImage key={image ?? "empty"} src={image} alt={title} />
            <div className="p-3">
              <h4 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#09090B] dark:text-[#FAFAFA]">
                {title}
              </h4>
              <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{desc}</p>
              <div className="mt-1 truncate font-mono text-[11px] text-zinc-400">{domain}</div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between px-1">
            <span className="truncate font-mono text-[11px] text-zinc-500">{fullUrl}</span>
            <span className="font-mono text-[10px] text-zinc-400">09:41</span>
          </div>
        </div>
      );

    case "google-desktop":
      return (
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E4E7] bg-zinc-50 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              {domain[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-[#09090B] dark:text-[#FAFAFA]">
                {siteName}
              </div>
              <div className="truncate font-mono text-[11px] text-zinc-500">{fullUrl}</div>
            </div>
          </div>
          <h4 className="mt-2.5 line-clamp-1 text-lg font-medium tracking-tight text-[#09090B] underline decoration-zinc-300 underline-offset-4 dark:text-[#FAFAFA] dark:decoration-zinc-700">
            {meta.title || title}
          </h4>
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            {meta.description || desc}
          </p>
        </div>
      );

    case "google-mobile":
      return (
        <div className="mx-auto max-w-[360px] rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E4E4E7] bg-zinc-50 font-mono text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              {domain[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-[#09090B] dark:text-[#FAFAFA]">
                {siteName}
              </div>
              <div className="truncate font-mono text-[10px] text-zinc-500">{domain}</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h4 className="line-clamp-2 text-[15px] font-medium leading-snug text-[#09090B] dark:text-[#FAFAFA]">
                {meta.title || title}
              </h4>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {meta.description || desc}
              </p>
            </div>
            {image && (
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] dark:border-zinc-800">
                <CardImage key={image} src={image} alt={title} aspectClass="h-full" />
              </div>
            )}
          </div>
        </div>
      );
  }
}

export function PlatformPreviews({ meta, revealKey }: PlatformPreviewsProps) {
  const [viewMode, setViewMode] = useState<"focus" | "grid">("focus");
  const [focusedPlatform, setFocusedPlatform] = useState<PreviewPlatform>("x");

  const activePlatformMeta = PLATFORMS.find((p) => p.id === focusedPlatform) ?? PLATFORMS[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
      {/* Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] px-4 py-3 dark:border-zinc-800">
        {viewMode === "focus" ? (
          <div className="flex flex-wrap items-center gap-1">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setFocusedPlatform(p.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  focusedPlatform === p.id
                    ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-[#09090B] dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
                }`}
              >
                {p.shortLabel}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              All 8 Platforms
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              Social · Messaging · Search
            </span>
          </div>
        )}

        <div className="inline-flex shrink-0 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
          <button
            type="button"
            onClick={() => setViewMode("focus")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "focus"
                ? "bg-white text-[#09090B] shadow-2xs dark:bg-zinc-800 dark:text-white"
                : "text-zinc-500 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <Maximize2 className="h-3 w-3" />
            Focus
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "grid"
                ? "bg-white text-[#09090B] shadow-2xs dark:bg-zinc-800 dark:text-white"
                : "text-zinc-500 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <LayoutGrid className="h-3 w-3" />
            Grid (8)
          </button>
        </div>
      </div>

      {/* Studio Preview Stage */}
      <div className="bg-preview-dots bg-[#FAFAFA]/70 p-5 sm:p-8 dark:bg-zinc-950/60">
        {viewMode === "focus" ? (
          <div key={`${revealKey}-${focusedPlatform}`} className="animate-unfurl mx-auto max-w-xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                  {activePlatformMeta.label}
                </span>
                <span className="rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  {activePlatformMeta.group}
                </span>
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                {activePlatformMeta.specHint}
              </span>
            </div>
            <PreviewCard platform={focusedPlatform} meta={meta} />
          </div>
        ) : (
          <div key={revealKey} className="animate-unfurl grid grid-cols-1 gap-4 xl:grid-cols-2">
            {PLATFORMS.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#E4E4E7] bg-white/95 p-4 shadow-2xs dark:border-zinc-800 dark:bg-[#111113]"
              >
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedPlatform(p.id);
                      setViewMode("focus");
                    }}
                    className="text-xs font-semibold text-[#09090B] hover:underline dark:text-[#FAFAFA]"
                  >
                    {p.label}
                  </button>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    {p.group}
                  </span>
                </div>
                <PreviewCard platform={p.id} meta={meta} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
