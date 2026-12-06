"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Wand2 } from "lucide-react";
import { buildOgImagePath } from "@/lib/og";
import type { OgBuilderState, OgTemplate, OgTheme } from "@/lib/types";

interface OgImageBuilderProps {
  state: OgBuilderState;
  onChange: (patch: Partial<OgBuilderState>) => void;
  onSyncFromMeta: () => void;
  onApplyToMeta: (ogUrl: string) => void;
}

const ACCENT_PRESETS = ["#09090B", "#2563EB", "#059669", "#D97706", "#DC2626", "#7C3AED"];

const INPUT_CLASS =
  "w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#09090B] focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-[#FAFAFA] dark:focus:border-zinc-400 dark:focus:bg-[#111113]";

export function OgImageBuilder({
  state,
  onChange,
  onSyncFromMeta,
  onApplyToMeta,
}: OgImageBuilderProps) {
  const [debouncedPath, setDebouncedPath] = useState(() => buildOgImagePath(state));
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPath(buildOgImagePath(state));
    }, 300);
    return () => clearTimeout(timer);
  }, [state]);

  function getAbsoluteOgUrl(): string {
    const path = buildOgImagePath(state);
    if (typeof window === "undefined") return path;
    return `${window.location.origin}${path}`;
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(getAbsoluteOgUrl());
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function handleApply() {
    onApplyToMeta(getAbsoluteOgUrl());
    setApplied(true);
    setTimeout(() => setApplied(false), 1800);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            Dynamic 1200×630 OG Card
          </h3>
          <p className="text-[11px] text-zinc-500">
            Powered by next/og — free PNG download or hosted dynamic URL.
          </p>
        </div>
        <button
          type="button"
          onClick={onSyncFromMeta}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          <Wand2 className="h-3 w-3" />
          Pull from Meta
        </button>
      </div>

      {/* Live 1200x630 preview */}
      <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="aspect-[1200/630] w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={debouncedPath}
            alt="Generated Open Graph preview"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Template & Theme selectors */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Template
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
            {(
              [
                { id: "minimalist", label: "Minimal" },
                { id: "blog", label: "Blog" },
                { id: "saas", label: "SaaS" },
              ] as Array<{ id: OgTemplate; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange({ template: t.id })}
                className={`rounded-md py-1 text-xs font-medium transition ${
                  state.template === t.id
                    ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                    : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Card Theme
          </label>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
            {(["light", "dark"] as OgTheme[]).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() =>
                  onChange({
                    theme,
                    accent:
                      state.accent === "#09090B" && theme === "dark"
                        ? "#FAFAFA"
                        : state.accent === "#FAFAFA" && theme === "light"
                          ? "#09090B"
                          : state.accent,
                  })
                }
                className={`rounded-md py-1 text-xs font-medium capitalize transition ${
                  state.theme === theme
                    ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                    : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400"
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Text controls */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="og-title" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Card Title
          </label>
          <span className="font-mono text-[11px] text-zinc-400">{state.title.length}/100</span>
        </div>
        <input
          id="og-title"
          type="text"
          maxLength={100}
          value={state.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="og-subtitle" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Subtitle
          </label>
          <span className="font-mono text-[11px] text-zinc-400">{state.subtitle.length}/180</span>
        </div>
        <textarea
          id="og-subtitle"
          rows={2}
          maxLength={180}
          value={state.subtitle}
          onChange={(e) => onChange({ subtitle: e.target.value })}
          className={`${INPUT_CLASS} resize-none`}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="og-domain" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Domain / Handle
          </label>
          <input
            id="og-domain"
            type="text"
            maxLength={60}
            value={state.domain}
            onChange={(e) => onChange({ domain: e.target.value })}
            placeholder="unfurl.dev"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
        </div>

        <div>
          <label htmlFor="og-logo" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Logo URL <span className="text-zinc-400">(optional PNG/JPG)</span>
          </label>
          <input
            id="og-logo"
            type="text"
            value={state.logo}
            onChange={(e) => onChange({ logo: e.target.value })}
            placeholder="https://example.com/logo.png"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
        </div>
      </div>

      {/* Accent color */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
          Accent Color
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_PRESETS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onChange({ accent: hex })}
              aria-label={`Set accent color ${hex}`}
              className={`h-6 w-6 rounded-full border transition ${
                state.accent.toLowerCase() === hex.toLowerCase()
                  ? "scale-110 ring-2 ring-[#09090B] ring-offset-2 dark:ring-white dark:ring-offset-[#111113]"
                  : "border-[#E4E4E7] dark:border-zinc-700"
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
          <input
            type="text"
            value={state.accent}
            onChange={(e) => onChange({ accent: e.target.value })}
            aria-label="Custom accent hex color"
            className="w-24 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-1 font-mono text-xs text-[#09090B] dark:border-zinc-800 dark:bg-zinc-950 dark:text-[#FAFAFA]"
          />
        </div>
      </div>

      {/* Export actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleApply}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-3 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
        >
          {applied ? <Check className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
          {applied ? "Applied to og:image" : "Use as og:image"}
        </button>

        <a
          href={debouncedPath}
          download="og-image-1200x630.png"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          <Download className="h-3.5 w-3.5" />
          Download PNG
        </a>

        <button
          type="button"
          onClick={handleCopyUrl}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedUrl ? "Copied URL" : "Copy Dynamic URL"}
        </button>
      </div>
    </div>
  );
}
