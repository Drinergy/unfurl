"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, Code2, Copy } from "lucide-react";
import { generateHtmlMetaTags, generateNextJsMetadata } from "@/lib/exporters";
import type { UnfurlMetadata } from "@/lib/types";

interface CodeExportBarProps {
  meta: UnfurlMetadata;
}

export function CodeExportBar({ meta }: CodeExportBarProps) {
  const [format, setFormat] = useState<"html" | "nextjs">("html");
  const [open, setOpen] = useState(false);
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

  const snippet = useMemo(
    () => (format === "html" ? generateHtmlMetaTags(exportMeta) : generateNextJsMetadata(exportMeta)),
    [format, exportMeta]
  );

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
    <div className="sticky bottom-4 z-20 rounded-xl border border-[#E4E4E7] bg-white/95 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-[#111113]/95">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-zinc-500" />
          <div className="inline-flex rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setFormat("html")}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                format === "html"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              HTML &lt;meta&gt;
            </button>
            <button
              type="button"
              onClick={() => setFormat("nextjs")}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                format === "nextjs"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              Next.js metadata
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            {open ? "Hide Code" : "View Code"}
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : `Copy ${format === "html" ? "HTML" : "Next.js"}`}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#E4E4E7] p-3 dark:border-zinc-800">
          <pre className="max-h-72 overflow-auto rounded-lg bg-[#FAFAFA] p-3 font-mono text-xs leading-relaxed text-[#09090B] dark:bg-zinc-950 dark:text-zinc-200">
            <code>{snippet}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
