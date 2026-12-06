"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: HowItWorksModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-[#111113]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="how-it-works-title" className="text-base font-semibold tracking-tight">
            How Unfurl Works
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-[#09090B] dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          <div>
            <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
              1. Stateless OG, SEO &amp; GEO Audit
            </h3>
            <p className="mt-1">
              Submit any public URL to fetch its <code className="font-mono text-xs">&lt;head&gt;</code>{" "}
              server-side, verify <code className="font-mono text-xs">og:image</code> status, size, and
              dimensions, and check GEO / AI readiness (<code className="font-mono text-xs">JSON-LD</code>,{" "}
              <code className="font-mono text-xs">robots</code>, <code className="font-mono text-xs">lang</code>,
              and <code className="font-mono text-xs">/llms.txt</code>). Nothing is stored in a database.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
              2. Quick Fix &amp; AI Fix Prompt
            </h3>
            <p className="mt-1">
              Patch missing tags in the live editor, export clean HTML or Next.js tags, or click{" "}
              <strong>Fix with AI</strong> to copy a stack-agnostic prompt (with your exact{" "}
              <code className="font-mono text-xs">live → target</code> diff plus JSON-LD and{" "}
              <code className="font-mono text-xs">/llms.txt</code> templates) for Cursor, Claude Code, or
              Antigravity.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
              3. Localhost Mode &amp; Free Dynamic OG Builder
            </h3>
            <p className="mt-1">
              Switch to <strong>Raw HTML</strong> to test <code className="font-mono text-xs">localhost</code>{" "}
              pages before deploying, or open the <strong>OG Image Builder</strong> tab to design a free{" "}
              <code className="font-mono text-xs">1200×630</code> PNG and copy its{" "}
              <code className="font-mono text-xs">/api/v1/og?...</code> URL.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#09090B] px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
