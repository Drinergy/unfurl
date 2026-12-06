"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, Code2, Copy, Sparkles } from "lucide-react";
import {
  generateAiFixPrompt,
  generateHtmlMetaTags,
  generateNextJsMetadata,
} from "@/lib/exporters";
import type { AuditResult, UnfurlMetadata } from "@/lib/types";

export type ExportFormat = "html" | "nextjs" | "ai-prompt";

interface CodeExportBarProps {
  meta: UnfurlMetadata;
  baselineMeta: UnfurlMetadata;
  audit: AuditResult;
  format: ExportFormat;
  onFormatChange: (format: ExportFormat) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

export function CodeExportBar({
  meta,
  baselineMeta,
  audit,
  format,
  onFormatChange,
  open,
  onOpenChange,
  containerRef,
}: CodeExportBarProps) {
  const [copied, setCopied] = useState(false);

  const exportMeta = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    if (!origin) return meta;
    return {
      ...meta,
      ogImage: meta.ogImage.startsWith("/api/og?") ? `${origin}${meta.ogImage}` : meta.ogImage,
      twitterImage: meta.twitterImage.startsWith("/api/og?")
        ? `${origin}${meta.twitterImage}`
        : meta.twitterImage,
    };
  }, [meta]);

  const snippet = useMemo(() => {
    if (format === "html") return generateHtmlMetaTags(exportMeta);
    if (format === "nextjs") return generateNextJsMetadata(exportMeta);
    return generateAiFixPrompt(exportMeta, audit, baselineMeta);
  }, [format, exportMeta, audit, baselineMeta]);

  const copyLabel =
    format === "html" ? "Copy HTML" : format === "nextjs" ? "Copy Next.js" : "Copy AI Prompt";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard is unavailable
    }
  }

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <Code2 className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              Export Ready-to-Paste Tags
            </div>
            <div className="font-mono text-[11px] text-zinc-500">
              Synced live with your Meta Editor
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => onFormatChange("html")}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                format === "html"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              HTML
            </button>
            <button
              type="button"
              onClick={() => onFormatChange("nextjs")}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                format === "nextjs"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              Next.js
            </button>
            <button
              type="button"
              onClick={() => onFormatChange("ai-prompt")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                format === "ai-prompt"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              AI Prompt
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(!open)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            {open ? "Hide" : "Preview"}
            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : copyLabel}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <pre className="max-h-72 overflow-auto font-mono text-xs leading-relaxed text-[#09090B] dark:text-zinc-200">
            <code>{snippet}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
