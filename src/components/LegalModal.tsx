"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export type LegalDocType = "privacy" | "terms";

interface LegalModalProps {
  doc: LegalDocType | null;
  onClose: () => void;
}

const LICENSE_URL = "https://github.com/Drinergy/unfurl/blob/main/LICENSE";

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
        className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#111113]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E4E7] px-6 py-4 dark:border-zinc-800">
          <div>
            <h2 id="legal-modal-title" className="text-base font-semibold tracking-tight">
              {isPrivacy ? "Privacy Policy" : "Terms of Use"}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
              Unfurl · Open Source (GNU GPL v3.0)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-[#09090B] dark:hover:bg-zinc-900 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {isPrivacy ? (
            <>
              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  1. Stateless Architecture &amp; Zero Storage
                </h3>
                <p className="mt-1">
                  Unfurl has no user accounts, no database, and no tracking cookies. URLs you submit,
                  raw HTML you paste, and metadata you edit are processed transiently in memory to
                  generate your audit and previews and are never stored by Unfurl.
                </p>
              </section>

              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  2. Server-Side Fetching &amp; Abuse Prevention
                </h3>
                <p className="mt-1">
                  When you inspect a live URL, Unfurl&apos;s server fetches the target public page
                  (plus its <code className="font-mono text-xs">og:image</code> and{" "}
                  <code className="font-mono text-xs">/llms.txt</code>) on your behalf. Request IP
                  addresses are used transiently in memory for rate limiting and standard edge
                  delivery logs maintained by the hosting infrastructure (Vercel).
                </p>
              </section>

              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  3. Dynamic OG Image Caching
                </h3>
                <p className="mt-1">
                  Images rendered via <code className="font-mono text-xs">/api/v1/og</code> are
                  publicly cacheable by CDN nodes for up to 24 hours based on the query parameters in
                  the URL. Do not include confidential, private, or personally identifiable
                  information in <code className="font-mono text-xs">/api/v1/og</code> URLs.
                </p>
              </section>

              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  4. Browser Storage &amp; Third-Party Links
                </h3>
                <p className="mt-1">
                  Only your light/dark theme preference is saved locally in your browser&apos;s{" "}
                  <code className="font-mono text-xs">localStorage</code>. External shortcuts (such
                  as Facebook Sharing Debugger, LinkedIn Post Inspector, X Card Validator, and
                  GitHub) are governed by those third parties&apos; respective privacy policies.
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  1. Open Source &amp; Free Forever (GNU GPL v3.0)
                </h3>
                <p className="mt-1">
                  Unfurl is free, open-source software licensed under the{" "}
                  <a
                    href={LICENSE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#09090B] underline underline-offset-2 dark:text-[#FAFAFA]"
                  >
                    GNU General Public License v3.0 (GPL-3.0)
                  </a>
                  . You are free to use, study, self-host, modify, and redistribute the source code
                  under the same copyleft license so it remains free and open for everyone.
                </p>
              </section>

              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  2. Acceptable Use of the Hosted Service
                </h3>
                <p className="mt-1">
                  You may use the hosted Unfurl instance to inspect and audit public URLs you own or
                  are authorized to test. Automated bulk scraping, circumventing rate limits,
                  generating abusive content via <code className="font-mono text-xs">/api/v1/og</code>,
                  or attempting to probe private or internal networks is prohibited.
                </p>
              </section>

              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  3. Preview Accuracy
                </h3>
                <p className="mt-1">
                  Social, messaging, search, and GEO previews are best-effort approximations.
                  Third-party platforms change their truncation, image aspect ratios, and crawler
                  rules independently; always verify live links using each platform&apos;s official
                  debugger.
                </p>
              </section>

              <section>
                <h3 className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  4. Disclaimer of Warranty &amp; Liability
                </h3>
                <p className="mt-1">
                  In accordance with Sections 15 and 16 of the GNU GPL v3.0, Unfurl is provided{" "}
                  <strong>&ldquo;AS IS&rdquo;</strong> without warranty of any kind, express or
                  implied. In no event shall the authors or contributors be liable for any direct,
                  indirect, incidental, or consequential damages arising from use of the software or
                  hosted service.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E4E4E7] px-6 py-3.5 dark:border-zinc-800">
          <a
            href={LICENSE_URL}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-[11px] text-zinc-500 underline hover:text-[#09090B] dark:hover:text-white"
          >
            View GPL-3.0 License
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#09090B] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
