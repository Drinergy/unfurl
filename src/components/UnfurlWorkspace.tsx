"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Code,
  ExternalLink,
  Github,
  Globe,
  HelpCircle,
  Loader2,
  Moon,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from "lucide-react";
import { applyQuickFixes, auditMetadata } from "@/lib/audit";
import { DEFAULT_OG_STATE } from "@/lib/og";
import { DEFAULT_SAMPLE_RESPONSE, SAMPLE_CHIPS } from "@/lib/sample-fixture";
import type { AnalyzeResponse, ImageHealth, OgBuilderState, UnfurlMetadata } from "@/lib/types";
import { CodeExportBar } from "./CodeExportBar";
import { HealthAuditStrip } from "./HealthAuditStrip";
import { HowItWorksModal } from "./HowItWorksModal";
import { MetaEditor } from "./MetaEditor";
import { OgImageBuilder } from "./OgImageBuilder";
import { PlatformPreviews } from "./PlatformPreviews";
import { UnfurlLogo } from "./UnfurlLogo";

const GITHUB_URL = "https://github.com/Drinergy/unfurl";

function buildDebuggerLinks(targetUrl: string) {
  const encoded = encodeURIComponent(targetUrl);
  return [
    {
      label: "Facebook Sharing Debugger",
      href: `https://developers.facebook.com/tools/debug/?q=${encoded}`,
    },
    {
      label: "LinkedIn Post Inspector",
      href: `https://www.linkedin.com/post-inspector/inspect/${encoded}`,
    },
    {
      label: "X Card Validator",
      href: "https://cards-dev.twitter.com/validator",
    },
  ];
}

export function UnfurlWorkspace({ initialUrlParam }: { initialUrlParam?: string }) {
  const [inputMode, setInputMode] = useState<"url" | "html">("url");
  const [urlInput, setUrlInput] = useState(initialUrlParam || DEFAULT_SAMPLE_RESPONSE.finalUrl);
  const [rawHtmlInput, setRawHtmlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; suggestRawHtml: boolean } | null>(
    null
  );

  const [meta, setMeta] = useState<UnfurlMetadata>(DEFAULT_SAMPLE_RESPONSE.meta);
  const [imageHealth, setImageHealth] = useState<ImageHealth>(DEFAULT_SAMPLE_RESPONSE.imageHealth);
  const [activeTab, setActiveTab] = useState<"editor" | "og-builder">("editor");
  const [ogState, setOgState] = useState<OgBuilderState>(DEFAULT_OG_STATE);
  const [revealKey, setRevealKey] = useState(0);

  const [darkMode, setDarkMode] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const fieldRefs = useRef<Partial<Record<keyof UnfurlMetadata, HTMLElement | null>>>({});

  // Live audit recalculation whenever metadata changes in the editor
  const liveAudit = useMemo(() => auditMetadata(meta, imageHealth), [meta, imageHealth]);

  // Theme initialization
  useEffect(() => {
    const saved = window.localStorage.getItem("unfurl-theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDarkMode(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  function toggleTheme() {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("unfurl-theme", next ? "dark" : "light");
      return next;
    });
  }

  const analyzeUrl = useCallback(async (targetUrl: string, syncQuery = true) => {
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      setErrorState({ message: "Please enter a URL to inspect.", suggestRawHtml: false });
      return;
    }

    setLoading(true);
    setErrorState(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = (await res.json()) as AnalyzeResponse & {
        error?: string;
        suggestRawHtml?: boolean;
      };

      if (!res.ok) {
        setErrorState({
          message: data.error || "Could not analyze that URL.",
          suggestRawHtml: Boolean(data.suggestRawHtml),
        });
        return;
      }

      setMeta(data.meta);
      setImageHealth(data.imageHealth);
      setUrlInput(data.finalUrl);
      setRevealKey((k) => k + 1);

      if (syncQuery && typeof window !== "undefined") {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("url", data.finalUrl);
        window.history.replaceState({}, "", nextUrl.toString());
      }
    } catch {
      setErrorState({
        message: "Network error while analyzing URL. Please try again.",
        suggestRawHtml: false,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const analyzeRawHtml = useCallback(async (html: string) => {
    if (!html.trim()) {
      setErrorState({
        message: "Paste your page's <head> or full HTML markup first.",
        suggestRawHtml: false,
      });
      return;
    }

    setLoading(true);
    setErrorState(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html }),
      });

      const data = (await res.json()) as AnalyzeResponse & { error?: string };
      if (!res.ok) {
        setErrorState({
          message: data.error || "Could not parse the provided HTML.",
          suggestRawHtml: false,
        });
        return;
      }

      setMeta(data.meta);
      setImageHealth(data.imageHealth);
      setRevealKey((k) => k + 1);
    } catch {
      setErrorState({
        message: "Failed to parse raw HTML. Please try again.",
        suggestRawHtml: false,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-unfurl ONLY when ?url= query parameter is explicitly present
  useEffect(() => {
    if (initialUrlParam && initialUrlParam.trim()) {
      void analyzeUrl(initialUrlParam, false);
    }
  }, [initialUrlParam, analyzeUrl]);

  function handleMetaPatch(patch: Partial<UnfurlMetadata>) {
    setMeta((prev) => ({ ...prev, ...patch }));
  }

  function handleFocusField(field: keyof UnfurlMetadata) {
    setActiveTab("editor");
    setTimeout(() => {
      fieldRefs.current[field]?.focus();
    }, 30);
  }

  function handleFixMissing() {
    const { nextMeta, firstUnresolvedField } = applyQuickFixes(meta);
    setMeta(nextMeta);
    setActiveTab("editor");
    if (firstUnresolvedField) {
      setTimeout(() => {
        fieldRefs.current[firstUnresolvedField]?.focus();
      }, 30);
    }
  }

  function syncOgFromMeta() {
    let domain = "unfurl.dev";
    try {
      domain = new URL(meta.ogUrl || meta.canonicalUrl || meta.sourceUrl).hostname.replace(
        /^www\./,
        ""
      );
    } catch {
      // keep default
    }
    setOgState((prev) => ({
      ...prev,
      title: (meta.ogTitle || meta.title || prev.title).slice(0, 100),
      subtitle: (meta.ogDescription || meta.description || prev.subtitle).slice(0, 180),
      domain: domain.slice(0, 60),
    }));
  }

  async function handleShareLink() {
    if (typeof window === "undefined") return;
    const shareUrl = new URL(window.location.href);
    const target = meta.ogUrl || meta.canonicalUrl || meta.sourceUrl || urlInput;
    if (target) {
      shareUrl.searchParams.set("url", target);
    }
    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  const debuggerLinks = useMemo(
    () => buildDebuggerLinks(meta.ogUrl || meta.canonicalUrl || meta.sourceUrl || "https://example.com"),
    [meta.ogUrl, meta.canonicalUrl, meta.sourceUrl]
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* 1. Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAFAFA]/90 backdrop-blur dark:border-zinc-800 dark:bg-[#09090B]/90">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 sm:px-6">
          <Link href="/" className="focus:outline-none">
            <UnfurlLogo />
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleShareLink}
              title="Copy shareable audit link"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copiedShare ? "Link Copied" : "Share"}</span>
            </button>

            <button
              type="button"
              onClick={() => setHowItWorksOpen(true)}
              title="How it works"
              aria-label="How it works"
              className="rounded-lg border border-[#E4E4E7] bg-white p-2 text-zinc-600 transition hover:bg-zinc-50 hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle theme"
              className="rounded-lg border border-[#E4E4E7] bg-white p-2 text-zinc-600 transition hover:bg-zinc-50 hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              title="View on GitHub"
              aria-label="GitHub repository"
              className="rounded-lg border border-[#E4E4E7] bg-white p-2 text-zinc-600 transition hover:bg-zinc-50 hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-8 sm:px-6">
        {/* 2. Command Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-[#09090B] sm:text-3xl dark:text-[#FAFAFA]">
            Inspect, audit, and generate Open Graph cards.
          </h1>

          {/* Mode Switcher */}
          <div className="mt-4 inline-flex rounded-full border border-[#E4E4E7] bg-white p-0.5 dark:border-zinc-800 dark:bg-[#111113]">
            <button
              type="button"
              onClick={() => {
                setInputMode("url");
                setErrorState(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition ${
                inputMode === "url"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              URL
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode("html");
                setErrorState(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition ${
                inputMode === "html"
                  ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              <Code className="h-3.5 w-3.5" />
              Raw HTML
            </button>
          </div>

          {/* Primary Input */}
          {inputMode === "url" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void analyzeUrl(urlInput);
              }}
              className="mt-4"
            >
              <div className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white p-1.5 shadow-xs focus-within:border-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:focus-within:border-zinc-500">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://stripe.com"
                  aria-label="Target website URL"
                  className="w-full bg-transparent px-3 py-2 font-mono text-sm text-[#09090B] placeholder:text-zinc-400 focus:outline-none dark:text-[#FAFAFA]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#09090B] px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Unfurl
                </button>
              </div>

              {/* Sample Chips */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-500">
                <span>Try:</span>
                {SAMPLE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setUrlInput(chip.url);
                      void analyzeUrl(chip.url);
                    }}
                    className="rounded-full border border-[#E4E4E7] bg-white px-2.5 py-0.5 font-mono text-xs text-zinc-700 transition hover:border-[#09090B] hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void analyzeRawHtml(rawHtmlInput);
              }}
              className="mt-4 text-left"
            >
              <div className="rounded-xl border border-[#E4E4E7] bg-white p-3 shadow-xs focus-within:border-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:focus-within:border-zinc-500">
                <textarea
                  rows={5}
                  value={rawHtmlInput}
                  onChange={(e) => setRawHtmlInput(e.target.value)}
                  placeholder={`<title>My Localhost App</title>\n<meta name="description" content="Testing meta tags before deploy..." />\n<meta property="og:image" content="https://example.com/og.png" />`}
                  aria-label="Raw HTML head markup"
                  className="w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-[#09090B] placeholder:text-zinc-400 focus:outline-none dark:text-[#FAFAFA]"
                />
                <div className="mt-2 flex items-center justify-between border-t border-[#E4E4E7] pt-2.5 dark:border-zinc-800">
                  <span className="text-xs text-zinc-500">
                    Great for <code className="font-mono">localhost</code> or auth-gated pages.
                  </span>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#09090B] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
                  >
                    {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Unfurl HTML
                  </button>
                </div>
              </div>
            </form>
          )}

          {errorState && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 py-2.5 text-left text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorState.message}</span>
              </div>
              {errorState.suggestRawHtml && inputMode === "url" && (
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("html");
                    setErrorState(null);
                  }}
                  className="shrink-0 font-medium underline"
                >
                  Switch to Raw HTML mode
                </button>
              )}
            </div>
          )}
        </section>

        {/* 3. Split-Screen Workspace (40% Left / 60% Right) */}
        <section className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column (40% = 5/12) */}
          <div className="space-y-4 lg:col-span-5">
            <HealthAuditStrip
              audit={liveAudit}
              imageHealth={imageHealth}
              currentOgImage={meta.ogImage}
              onFixMissing={handleFixMissing}
              onFocusField={handleFocusField}
            />

            <div className="rounded-xl border border-[#E4E4E7] bg-white dark:border-zinc-800 dark:bg-[#111113]">
              {/* Workspace Tab Header */}
              <div className="flex border-b border-[#E4E4E7] px-3 pt-2 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveTab("editor")}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-medium transition ${
                    activeTab === "editor"
                      ? "border-[#09090B] text-[#09090B] dark:border-white dark:text-white"
                      : "border-transparent text-zinc-500 hover:text-[#09090B] dark:hover:text-zinc-300"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Meta Editor
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("og-builder")}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-medium transition ${
                    activeTab === "og-builder"
                      ? "border-[#09090B] text-[#09090B] dark:border-white dark:text-white"
                      : "border-transparent text-zinc-500 hover:text-[#09090B] dark:hover:text-zinc-300"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  OG Image Builder
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    FREE
                  </span>
                </button>
              </div>

              <div className="p-4">
                {activeTab === "editor" ? (
                  <MetaEditor
                    meta={meta}
                    onChange={handleMetaPatch}
                    onOpenOgBuilder={() => {
                      syncOgFromMeta();
                      setActiveTab("og-builder");
                    }}
                    fieldRefs={fieldRefs}
                  />
                ) : (
                  <OgImageBuilder
                    state={ogState}
                    onChange={(patch) => setOgState((prev) => ({ ...prev, ...patch }))}
                    onSyncFromMeta={syncOgFromMeta}
                    onApplyToMeta={(ogUrl) => {
                      handleMetaPatch({ ogImage: ogUrl, ogImageRaw: ogUrl });
                      setImageHealth({
                        checked: true,
                        url: ogUrl,
                        isAbsolute: true,
                        ok: true,
                        status: 200,
                        contentType: "image/png",
                        sizeBytes: null,
                        width: 1200,
                        height: 630,
                        error: null,
                      });
                    }}
                  />
                )}
              </div>
            </div>

            {/* Official Cache Debugger Links */}
            <div className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#111113]">
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Clear Platform Caches
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {debuggerLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs text-zinc-700 transition hover:border-[#09090B] hover:text-[#09090B] dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
                  >
                    {link.label}
                    <ExternalLink className="h-3 w-3 text-zinc-400" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (60% = 7/12) */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-7">
            <PlatformPreviews meta={meta} revealKey={revealKey} />
            <CodeExportBar meta={meta} />
          </div>
        </section>
      </main>

      <HowItWorksModal open={howItWorksOpen} onClose={() => setHowItWorksOpen(false)} />
    </div>
  );
}
