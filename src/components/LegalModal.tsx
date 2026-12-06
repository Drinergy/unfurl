"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export type LegalDocType = "privacy" | "terms";

interface LegalModalProps {
  doc: LegalDocType | null;
  onClose: () => void;
}

export function LegalModal({ doc, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === "privacy";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-[#111113]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="legal-modal-title" className="text-base font-semibold tracking-tight">
            {isPrivacy ? "Privacy Policy" : "Terms of Use"}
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

        {isPrivacy ? (
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            <p>
              <strong className="text-[#09090B] dark:text-[#FAFAFA]">Zero database, zero accounts.</strong>{" "}
              Unfurl is a stateless developer tool. URLs you submit, raw HTML you paste, and metadata
              you edit are processed in memory for your request and are never stored in a database.
            </p>
            <p>
              <strong className="text-[#09090B] dark:text-[#FAFAFA]">Local preferences.</strong>{" "}
              Only your light/dark theme preference is saved locally in your browser&apos;s{" "}
              <code className="font-mono text-xs">localStorage</code>.
            </p>
            <p>
              <strong className="text-[#09090B] dark:text-[#FAFAFA]">Dynamic OG images.</strong>{" "}
              Images generated via <code className="font-mono text-xs">/api/v1/og</code> may be cached
              by the hosting CDN for up to 24 hours based on the query parameters you provide. Do not
              put sensitive or private data in <code className="font-mono text-xs">/api/v1/og</code> URLs.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            <p>
              <strong className="text-[#09090B] dark:text-[#FAFAFA]">Acceptable use.</strong>{" "}
              Unfurl is provided free of charge to inspect public web pages you own or have permission
              to test. Automated bulk scraping, abuse of rate limits, or attempts to probe private
              networks are prohibited.
            </p>
            <p>
              <strong className="text-[#09090B] dark:text-[#FAFAFA]">As-is warranty.</strong>{" "}
              Previews approximate how third-party social platforms and search engines render link
              cards, which may change without notice. Always verify final cards with each platform&apos;s
              official debugger.
            </p>
            <p>
              <strong className="text-[#09090B] dark:text-[#FAFAFA]">Open source.</strong>{" "}
              Unfurl&apos;s source code is released under the MIT License.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#09090B] px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
