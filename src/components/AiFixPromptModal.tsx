"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Sparkles, X } from "lucide-react";
import { generateAiFixPrompt } from "@/lib/exporters";
import type { AuditResult, UnfurlMetadata } from "@/lib/types";

interface AiFixPromptModalProps {
  open: boolean;
  onClose: () => void;
  meta: UnfurlMetadata;
  baselineMeta: UnfurlMetadata;
  audit: AuditResult;
}

export function AiFixPromptModal({
  open,
  onClose,
  meta,
  baselineMeta,
  audit,
}: AiFixPromptModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const prompt = useMemo(() => {
    if (!open) return "";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const qualifiedMeta: UnfurlMetadata = origin
      ? {
          ...meta,
          ogImage: meta.ogImage.startsWith("/api/og?") ? `${origin}${meta.ogImage}` : meta.ogImage,
          twitterImage: meta.twitterImage.startsWith("/api/og?")
            ? `${origin}${meta.twitterImage}`
            : meta.twitterImage,
        }
      : meta;
    return generateAiFixPrompt(qualifiedMeta, audit, baselineMeta);
  }, [open, meta, baselineMeta, audit]);

  if (!open) return null;

  const remainingCount = audit.items.filter((i) => i.status !== "pass").length;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-fix-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#111113]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E4E7] px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 id="ai-fix-modal-title" className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                Fix with AI Prompt
              </h2>
              <p className="text-xs text-zinc-500">
                Paste into Cursor, Claude Code, Antigravity, or Copilot to apply your OG &amp; GEO fixes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI prompt modal"
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-[#09090B] dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-[#FAFAFA] p-5 dark:bg-zinc-950">
          <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#09090B] dark:text-zinc-200">
            <code>{prompt}</code>
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E7] px-5 py-3.5 dark:border-zinc-800">
          <span className="font-mono text-[11px] text-zinc-500">
            Includes your live→target edits{remainingCount > 0 ? ` + ${remainingCount} remaining OG/GEO checks` : ""}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Prompt Copied" : "Copy Prompt"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
