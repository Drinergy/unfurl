"use client";

import { ImagePlus } from "lucide-react";
import type { TwitterCardType, UnfurlMetadata } from "@/lib/types";

interface MetaEditorProps {
  meta: UnfurlMetadata;
  highlightedFields?: Array<keyof UnfurlMetadata>;
  onChange: (patch: Partial<UnfurlMetadata>) => void;
  onOpenOgBuilder: () => void;
  fieldRefs: React.MutableRefObject<Partial<Record<keyof UnfurlMetadata, HTMLElement | null>>>;
}

function CharCount({
  length,
  min,
  max,
}: {
  length: number;
  min: number;
  max: number;
}) {
  const tone =
    length === 0
      ? "text-red-600 dark:text-red-400"
      : length > max || length < min
        ? "text-amber-600 dark:text-amber-400"
        : "text-emerald-600 dark:text-emerald-400";

  return (
    <span className={`font-mono text-[11px] tabular-nums ${tone}`}>
      {length}/{max}
    </span>
  );
}

const INPUT_CLASS =
  "w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#09090B] focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-[#FAFAFA] dark:focus:border-zinc-400 dark:focus:bg-[#111113]";

const HIGHLIGHT_RING =
  "border-emerald-500 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:ring-emerald-500/20";

function FixedBadge() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
      Auto-filled
    </span>
  );
}

export function MetaEditor({
  meta,
  highlightedFields = [],
  onChange,
  onOpenOgBuilder,
  fieldRefs,
}: MetaEditorProps) {
  const isHighlighted = (...keys: Array<keyof UnfurlMetadata>) =>
    keys.some((k) => highlightedFields.includes(k));

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="meta-title" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Title <span className="font-mono text-[11px] text-zinc-400">&lt;title&gt; &amp; og:title</span>
            {isHighlighted("title", "ogTitle") && <FixedBadge />}
          </label>
          <CharCount length={(meta.ogTitle || meta.title).length} min={15} max={60} />
        </div>
        <input
          id="meta-title"
          ref={(el) => {
            fieldRefs.current.title = el;
            fieldRefs.current.ogTitle = el;
          }}
          type="text"
          value={meta.ogTitle || meta.title}
          onChange={(e) =>
            onChange({
              title: e.target.value,
              ogTitle: e.target.value,
              twitterTitle: e.target.value,
            })
          }
          placeholder="Page title (recommended 50–60 chars)"
          className={`${INPUT_CLASS} ${isHighlighted("title", "ogTitle") ? HIGHLIGHT_RING : ""}`}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="meta-desc" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Description <span className="font-mono text-[11px] text-zinc-400">meta &amp; og:description</span>
            {isHighlighted("description", "ogDescription") && <FixedBadge />}
          </label>
          <CharCount length={(meta.ogDescription || meta.description).length} min={50} max={160} />
        </div>
        <textarea
          id="meta-desc"
          ref={(el) => {
            fieldRefs.current.description = el;
            fieldRefs.current.ogDescription = el;
          }}
          rows={3}
          value={meta.ogDescription || meta.description}
          onChange={(e) =>
            onChange({
              description: e.target.value,
              ogDescription: e.target.value,
              twitterDescription: e.target.value,
            })
          }
          placeholder="Concise summary for search engines and social cards (110–160 chars)"
          className={`${INPUT_CLASS} resize-none ${isHighlighted("description", "ogDescription") ? HIGHLIGHT_RING : ""}`}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="meta-image" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            OG Image URL <span className="font-mono text-[11px] text-zinc-400">og:image</span>
            {isHighlighted("ogImage") && <FixedBadge />}
          </label>
          <button
            type="button"
            onClick={onOpenOgBuilder}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 underline hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
          >
            <ImagePlus className="h-3 w-3" />
            Generate free card
          </button>
        </div>
        <input
          id="meta-image"
          ref={(el) => {
            fieldRefs.current.ogImage = el;
          }}
          type="text"
          value={meta.ogImage}
          onChange={(e) =>
            onChange({
              ogImage: e.target.value,
              ogImageRaw: e.target.value,
              twitterImage: e.target.value,
            })
          }
          placeholder="https://example.com/og-image.png"
          className={`${INPUT_CLASS} font-mono text-xs ${isHighlighted("ogImage") ? HIGHLIGHT_RING : ""}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="meta-url" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Canonical / OG URL
            {isHighlighted("ogUrl", "canonicalUrl") && <FixedBadge />}
          </label>
          <input
            id="meta-url"
            ref={(el) => {
              fieldRefs.current.ogUrl = el;
              fieldRefs.current.canonicalUrl = el;
            }}
            type="text"
            value={meta.ogUrl || meta.canonicalUrl}
            onChange={(e) => onChange({ ogUrl: e.target.value, canonicalUrl: e.target.value })}
            placeholder="https://example.com"
            className={`${INPUT_CLASS} font-mono text-xs ${isHighlighted("ogUrl", "canonicalUrl") ? HIGHLIGHT_RING : ""}`}
          />
        </div>

        <div>
          <label htmlFor="meta-twitter-card" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            X (Twitter) Card
            {isHighlighted("twitterCard") && <FixedBadge />}
          </label>
          <select
            id="meta-twitter-card"
            ref={(el) => {
              fieldRefs.current.twitterCard = el;
            }}
            value={meta.twitterCard}
            onChange={(e) => onChange({ twitterCard: e.target.value as TwitterCardType })}
            className={`${INPUT_CLASS} font-mono text-xs ${isHighlighted("twitterCard") ? HIGHLIGHT_RING : ""}`}
          >
            <option value="">Not set (missing)</option>
            <option value="summary_large_image">summary_large_image</option>
            <option value="summary">summary</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="meta-site-name" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Site Name <span className="font-mono text-[11px] text-zinc-400">og:site_name</span>
          </label>
          <input
            id="meta-site-name"
            type="text"
            value={meta.ogSiteName}
            onChange={(e) => onChange({ ogSiteName: e.target.value })}
            placeholder="Six Over Eight"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="meta-twitter-site" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            X Handle <span className="font-mono text-[11px] text-zinc-400">twitter:site</span>
          </label>
          <input
            id="meta-twitter-site"
            type="text"
            value={meta.twitterSite}
            onChange={(e) => onChange({ twitterSite: e.target.value })}
            placeholder="@handle"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
        </div>
      </div>
    </div>
  );
}
