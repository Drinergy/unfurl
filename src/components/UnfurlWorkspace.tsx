"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Code,
  ExternalLink,
  Eye,
  Github,
  Globe,
  HelpCircle,
  Loader2,
  Moon,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from "lucide-react";
import { applyQuickFixes, auditMetadata } from "@/lib/audit";
import { hasMetadataChanges } from "@/lib/exporters";
import { DEFAULT_OG_STATE } from "@/lib/og";
import { DEFAULT_SAMPLE_RESPONSE, SAMPLE_CHIPS } from "@/lib/sample-fixture";
import type {
  AnalyzeResponse,
  ImageHealth,
  LlmsTxtHealth,
  OgBuilderState,
  UnfurlMetadata,
} from "@/lib/types";
import { AiFixPromptModal } from "./AiFixPromptModal";
import { CodeExportBar } from "./CodeExportBar";
import { HealthAuditStrip, type QuickFixFeedback } from "./HealthAuditStrip";
import { HeroMagnifier } from "./HeroMagnifier";
import { HowItWorksModal } from "./HowItWorksModal";
import { LegalModal, type LegalDocType } from "./LegalModal";
import { MetaEditor } from "./MetaEditor";
import { OgImageBuilder } from "./OgImageBuilder";
import { PlatformPreviews } from "./PlatformPreviews";
import { TurnstileWidget } from "./TurnstileWidget";
import { UnfurlLogo } from "./UnfurlLogo";

const GITHUB_URL = "https://github.com/Drinergy/unfurl";

function buildDebuggerLinks(targetUrl: string) {
  const encoded = encodeURIComponent(targetUrl);
  return [
    {
      label: "Facebook Debugger",
      href: `https://developers.facebook.com/tools/debug/?q=${encoded}`,
    },
    {
      label: "LinkedIn Inspector",
      href: `https://www.linkedin.com/post-inspector/inspect/${encoded}`,
    },
    {
      label: "X Card Validator",
      href: "https://cards-dev.twitter.com/validator",
    },
  ];
}

function getHostnameLabel(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return raw || "localhost";
  }
}

interface UnfurlWorkspaceProps {
  initialUrlParam?: string;
  analyzeToken: string;
  turnstileSiteKey?: string;
}

export function UnfurlWorkspace({
  initialUrlParam,
  analyzeToken,
  turnstileSiteKey = "",
}: UnfurlWorkspaceProps) {
  const hasInitialUrl = Boolean(initialUrlParam && initialUrlParam.trim());
  const [inputMode, setInputMode] = useState<"url" | "html">("url");
  const [urlInput, setUrlInput] = useState(
    hasInitialUrl ? initialUrlParam!.trim() : DEFAULT_SAMPLE_RESPONSE.finalUrl
  );
  const [rawHtmlInput, setRawHtmlInput] = useState("");
  const [loading, setLoading] = useState(hasInitialUrl);
  const [initialPending, setInitialPending] = useState(hasInitialUrl);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const initialTriggeredRef = useRef(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    suggestRawHtml: boolean;
    tokenExpired?: boolean;
  } | null>(null);

  const [activeSource, setActiveSource] = useState<string>(
    hasInitialUrl ? initialUrlParam!.trim() : DEFAULT_SAMPLE_RESPONSE.finalUrl
  );
  const [isSample, setIsSample] = useState<boolean>(!hasInitialUrl);
  const [baselineMeta, setBaselineMeta] = useState<UnfurlMetadata>(DEFAULT_SAMPLE_RESPONSE.meta);
  const [meta, setMeta] = useState<UnfurlMetadata>(DEFAULT_SAMPLE_RESPONSE.meta);
  const [imageHealth, setImageHealth] = useState<ImageHealth>(DEFAULT_SAMPLE_RESPONSE.imageHealth);
  const [llmsTxt, setLlmsTxt] = useState<LlmsTxtHealth | undefined>(
    DEFAULT_SAMPLE_RESPONSE.llmsTxt
  );
  const [activeTab, setActiveTab] = useState<"editor" | "og-builder">("editor");
  const [ogState, setOgState] = useState<OgBuilderState>(DEFAULT_OG_STATE);
  const [revealKey, setRevealKey] = useState(0);
  const [quickFixFeedback, setQuickFixFeedback] = useState<QuickFixFeedback | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [aiPromptOpen, setAiPromptOpen] = useState(false);

  const [darkMode, setDarkMode] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const fieldRefs = useRef<Partial<Record<keyof UnfurlMetadata, HTMLElement | null>>>({});
  const exportRef = useRef<HTMLDivElement | null>(null);

  const registerField = useCallback((key: keyof UnfurlMetadata, el: HTMLElement | null) => {
    fieldRefs.current[key] = el;
  }, []);

  const liveAudit = useMemo(
    () => auditMetadata(meta, imageHealth, llmsTxt),
    [meta, imageHealth, llmsTxt]
  );

  const hasEdits = useMemo(
    () => hasMetadataChanges(meta, baselineMeta),
    [meta, baselineMeta]
  );

  useEffect(() => {
    const saved = window.localStorage.getItem("unfurl-theme");
    const prefersDark =
      saved === "dark" ||
      (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", prefersDark);
    const frame = window.requestAnimationFrame(() => setDarkMode(prefersDark));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleTheme(event: React.MouseEvent<HTMLButtonElement>) {
    const next = !darkMode;
    const applyTheme = () => {
      flushSync(() => {
        setDarkMode(next);
      });
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("unfurl-theme", next ? "dark" : "light");
    };

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { ready: Promise<void> };
    };
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || prefersReducedMotion) {
      applyTheme();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(applyTheme);
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Ignore if transition was interrupted
      });
  }

  const analyzeUrl = useCallback(
    async (targetUrl: string, syncQuery = true, overrideTurnstileToken?: string | null) => {
      const trimmed = targetUrl.trim();
      if (!trimmed) {
        setErrorState({ message: "Please enter a URL to inspect.", suggestRawHtml: false });
        return;
      }

      const activeTurnstile = overrideTurnstileToken ?? turnstileToken;
      if (turnstileSiteKey && !activeTurnstile) {
        setErrorState({
          message: "Please wait for human verification to complete, then click Unfurl.",
          suggestRawHtml: false,
        });
        return;
      }

      setLoading(true);
      setErrorState(null);

      try {
        const res = await fetch("/api/v1/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-unfurl-token": analyzeToken,
          },
          body: JSON.stringify({
            url: trimmed,
            ...(activeTurnstile ? { turnstileToken: activeTurnstile } : {}),
          }),
        });

        const data = (await res.json()) as AnalyzeResponse & {
          error?: string;
          suggestRawHtml?: boolean;
          tokenExpired?: boolean;
        };

        if (!res.ok) {
          setErrorState({
            message: data.error || "Could not analyze that URL.",
            suggestRawHtml: Boolean(data.suggestRawHtml),
            tokenExpired: Boolean(data.tokenExpired),
          });
          return;
        }

        setBaselineMeta(data.meta);
        setMeta(data.meta);
        setImageHealth(data.imageHealth);
        setLlmsTxt(data.llmsTxt);
        setUrlInput(data.finalUrl);
        setActiveSource(data.finalUrl);
        setIsSample(false);
        setQuickFixFeedback(null);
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
        setInitialPending(false);
        if (turnstileSiteKey) {
          setTurnstileResetKey((k) => k + 1);
        }
      }
    },
    [analyzeToken, turnstileSiteKey, turnstileToken]
  );

  const analyzeRawHtml = useCallback(
    async (html: string) => {
      if (!html.trim()) {
        setErrorState({
          message: "Paste your page's <head> or full HTML markup first.",
          suggestRawHtml: false,
        });
        return;
      }

      if (turnstileSiteKey && !turnstileToken) {
        setErrorState({
          message: "Please wait for human verification to complete, then try again.",
          suggestRawHtml: false,
        });
        return;
      }

      setLoading(true);
      setErrorState(null);

      try {
        const res = await fetch("/api/v1/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-unfurl-token": analyzeToken,
          },
          body: JSON.stringify({
            html,
            ...(turnstileToken ? { turnstileToken } : {}),
          }),
        });

        const data = (await res.json()) as AnalyzeResponse & {
          error?: string;
          tokenExpired?: boolean;
        };
        if (!res.ok) {
          setErrorState({
            message: data.error || "Could not parse the provided HTML.",
            suggestRawHtml: false,
            tokenExpired: Boolean(data.tokenExpired),
          });
          return;
        }

        setBaselineMeta(data.meta);
        setMeta(data.meta);
        setImageHealth(data.imageHealth);
        setLlmsTxt(undefined);
        setActiveSource(data.finalUrl || "Raw HTML");
        setIsSample(false);
        setQuickFixFeedback(null);
        setRevealKey((k) => k + 1);
      } catch {
        setErrorState({
          message: "Failed to parse raw HTML. Please try again.",
          suggestRawHtml: false,
        });
      } finally {
        setLoading(false);
        setInitialPending(false);
        if (turnstileSiteKey) {
          setTurnstileResetKey((k) => k + 1);
        }
      }
    },
    [analyzeToken, turnstileSiteKey, turnstileToken]
  );

  useEffect(() => {
    if (!initialUrlParam || !initialUrlParam.trim()) return;
    if (initialTriggeredRef.current) return;
    if (turnstileSiteKey && !turnstileToken) return;

    initialTriggeredRef.current = true;
    const timer = window.setTimeout(() => {
      void analyzeUrl(initialUrlParam, false, turnstileToken);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialUrlParam, analyzeUrl, turnstileSiteKey, turnstileToken]);

  // Prevent infinite skeleton on /?url=... if Turnstile is blocked by an ad-blocker
  useEffect(() => {
    if (!initialPending || !turnstileSiteKey || turnstileToken) return;
    const fallbackTimer = window.setTimeout(() => {
      setInitialPending(false);
      setLoading(false);
      setErrorState({
        message:
          "Human verification could not load (it may be blocked by an ad-blocker). Allow Cloudflare Turnstile or refresh to try again.",
        suggestRawHtml: false,
      });
    }, 8000);
    return () => window.clearTimeout(fallbackTimer);
  }, [initialPending, turnstileSiteKey, turnstileToken]);

  const handleTurnstileError = useCallback(() => {
    if (initialPending) {
      setInitialPending(false);
      setLoading(false);
    }
    setErrorState({
      message:
        "Human verification failed to load (it may be blocked by an ad-blocker). Allow Cloudflare Turnstile or refresh to continue.",
      suggestRawHtml: false,
    });
  }, [initialPending]);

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
    const previousScore = liveAudit.score;
    const { nextMeta, fixedFields, firstUnresolvedField } = applyQuickFixes(meta);
    const nextAudit = auditMetadata(nextMeta, imageHealth, llmsTxt);
    setMeta(nextMeta);
    setActiveTab("editor");
    setQuickFixFeedback({
      previousScore,
      newScore: nextAudit.score,
      fixedFields,
      firstUnresolvedField,
    });
    if (firstUnresolvedField) {
      setTimeout(() => {
        fieldRefs.current[firstUnresolvedField]?.focus();
      }, 30);
    }
  }

  function handleViewExportCode() {
    setExportOpen(true);
    setTimeout(() => {
      exportRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 30);
  }

  function syncOgFromMeta() {
    const domain = getHostnameLabel(meta.ogUrl || meta.canonicalUrl || meta.sourceUrl);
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
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7]/80 bg-[#FAFAFA]/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#09090B]/85">
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between px-4 sm:px-6">
          <Link href="/" className="focus:outline-none">
            <UnfurlLogo />
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHowItWorksOpen(true)}
              title="How it works"
              aria-label="How it works"
              className="rounded-lg border border-[#E4E4E7] bg-white p-2 text-zinc-600 transition hover:border-zinc-300 hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:text-white"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle theme"
              className="group relative h-8 w-8 overflow-hidden rounded-lg border border-[#E4E4E7] bg-white text-zinc-600 transition hover:border-zinc-300 hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:text-white"
            >
              <Sun
                className={`absolute inset-0 m-auto h-4 w-4 transition-all duration-300 ${
                  darkMode
                    ? "rotate-0 scale-100 opacity-100"
                    : "-rotate-90 scale-50 opacity-0"
                }`}
              />
              <Moon
                className={`absolute inset-0 m-auto h-4 w-4 transition-all duration-300 ${
                  darkMode
                    ? "rotate-90 scale-50 opacity-0"
                    : "rotate-0 scale-100 opacity-100"
                }`}
              />
            </button>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              title="View on GitHub"
              aria-label="GitHub repository"
              className="rounded-lg border border-[#E4E4E7] bg-white p-2 text-zinc-600 transition hover:border-zinc-300 hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:text-white"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      {/* 2. Editorial Command Hero */}
      <section className="relative overflow-hidden border-b border-[#E4E4E7] bg-white/60 dark:border-zinc-800/80 dark:bg-[#09090B]">
        <div
          aria-hidden="true"
          className="bg-hero-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_30%,#000_55%,transparent_100%)]"
        />

        <div className="relative mx-auto max-w-3xl px-4 pb-10 pt-12 text-center sm:px-6 sm:pb-12 sm:pt-14">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-zinc-600 shadow-2xs dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            OPEN GRAPH, SEO &amp; GEO INSPECTOR · FREE OG BUILDER · OPEN SOURCE
          </div>

          {/* Display Headline with first-load optical magnifier */}
          <HeroMagnifier className="mt-5">
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-[#09090B] sm:text-5xl dark:text-[#FAFAFA]">
              See how your links unfurl{" "}
              <span className="block text-zinc-400 dark:text-zinc-500">
                across social, search, and AI.
              </span>
            </h1>
          </HeroMagnifier>

          {/* Elevated Command Box */}
          <div className="mx-auto mt-7 max-w-2xl">
            {/* Mode Switcher */}
            <div className="mb-3 flex items-center justify-center">
              <div className="inline-flex rounded-full border border-[#E4E4E7] bg-white p-0.5 shadow-2xs dark:border-zinc-800 dark:bg-[#111113]">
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
                  Live URL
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
                  Raw HTML (localhost)
                </button>
              </div>
            </div>

            {inputMode === "url" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void analyzeUrl(urlInput);
                }}
              >
                <div className="flex items-center gap-2 rounded-2xl border border-[#E4E4E7] bg-white p-2 shadow-lg shadow-zinc-950/[0.04] ring-1 ring-black/[0.02] transition focus-within:border-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:shadow-none dark:focus-within:border-zinc-500">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://karlroque.netlify.app"
                    aria-label="Target website URL"
                    className="w-full bg-transparent px-3 py-2 font-mono text-sm text-[#09090B] placeholder:text-zinc-400 focus:outline-none dark:text-[#FAFAFA]"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#09090B] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        Unfurl
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {/* Sample Chips */}
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-500">
                  <span>Try live:</span>
                  {SAMPLE_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setUrlInput(chip.url);
                        void analyzeUrl(chip.url);
                      }}
                      className="rounded-full border border-[#E4E4E7] bg-white px-3 py-0.5 font-mono text-xs text-zinc-700 transition hover:border-[#09090B] hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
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
                className="text-left"
              >
                <div className="rounded-2xl border border-[#E4E4E7] bg-white p-3.5 shadow-lg shadow-zinc-950/[0.04] focus-within:border-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:shadow-none dark:focus-within:border-zinc-500">
                  <textarea
                    rows={5}
                    value={rawHtmlInput}
                    onChange={(e) => setRawHtmlInput(e.target.value)}
                    placeholder={`<title>My Localhost App</title>\n<meta name="description" content="Testing meta tags before deploy..." />\n<meta property="og:image" content="https://example.com/og.png" />`}
                    aria-label="Raw HTML head markup"
                    className="w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-[#09090B] placeholder:text-zinc-400 focus:outline-none dark:text-[#FAFAFA]"
                  />
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#E4E4E7] pt-3 dark:border-zinc-800">
                    <span className="text-xs text-zinc-500">
                      Parsed directly — ideal for <code className="font-mono">localhost</code> or auth-gated pages.
                    </span>
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#09090B] px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
                    >
                      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Unfurl HTML
                    </button>
                  </div>
                </div>
              </form>
            )}

            <TurnstileWidget
              siteKey={turnstileSiteKey}
              theme={darkMode ? "dark" : "light"}
              resetKey={turnstileResetKey}
              onToken={setTurnstileToken}
              onError={handleTurnstileError}
            />

            {errorState && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/80 px-4 py-2.5 text-left text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorState.message}</span>
                </div>
                {errorState.tokenExpired && (
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="shrink-0 font-medium underline"
                  >
                    Refresh session
                  </button>
                )}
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
          </div>

          {/* Single-Line Value Strip */}
          <div className="mx-auto mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-500 sm:flex-nowrap dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
              OG, SEO &amp; GEO Audit
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Eye className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
              8 Live Previews
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
              Free OG Builder
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Code className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
              AI Fix Prompt
            </span>
          </div>
        </div>
      </section>

      {/* 3. Unified Split-Screen Workbench */}
      <main className="mx-auto max-w-[1380px] px-4 pb-16 pt-8 sm:px-6">
        {/* Workspace Context Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Workbench
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="font-mono text-xs font-medium text-[#09090B] dark:text-[#FAFAFA]">
              {getHostnameLabel(activeSource)}
            </span>
            {isSample && (
              <span className="rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400">
                Sample Fixture
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
              Edits update previews &amp; score in real time
            </span>
            <button
              type="button"
              onClick={handleShareLink}
              title={`Copy shareable audit link for ${getHostnameLabel(activeSource)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-[#09090B] hover:text-[#09090B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
            >
              {copiedShare ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedShare ? "Audit Link Copied" : "Share Audit"}
            </button>
          </div>
        </div>

        {initialPending ? (
          <section
            aria-busy="true"
            aria-label="Loading metadata preview"
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
                  <span className="font-mono text-xs text-zinc-500">
                    Inspecting {getHostnameLabel(activeSource)}…
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <div className="space-y-3 rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
                <div className="h-4 w-28 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-9 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
                <div className="h-4 w-32 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-20 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
                <div className="h-9 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
                <div className="border-b border-[#E4E4E7] px-4 py-3 dark:border-zinc-800">
                  <div className="h-6 w-64 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
                </div>
                <div className="bg-preview-dots bg-[#FAFAFA]/70 p-8 dark:bg-zinc-950/60">
                  <div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white dark:border-zinc-800 dark:bg-[#111113]">
                    <div className="aspect-[1.91/1] w-full animate-pulse bg-zinc-100 dark:bg-zinc-900" />
                    <div className="space-y-2 p-4">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column (40% = 5/12): Audit, Editor & OG Builder */}
          <div className="space-y-4 lg:col-span-5">
            <HealthAuditStrip
              audit={liveAudit}
              imageHealth={imageHealth}
              currentOgImage={meta.ogImage}
              hasEdits={hasEdits}
              quickFixFeedback={quickFixFeedback}
              onDismissQuickFix={() => setQuickFixFeedback(null)}
              onViewExportCode={handleViewExportCode}
              onViewAiPrompt={() => setAiPromptOpen(true)}
              onOpenOgBuilder={() => {
                syncOgFromMeta();
                setActiveTab("og-builder");
              }}
              onFixMissing={handleFixMissing}
              onFocusField={handleFocusField}
            />

            <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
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

              <div className="p-4 sm:p-5">
                {activeTab === "editor" ? (
                  <MetaEditor
                    meta={meta}
                    highlightedFields={quickFixFeedback?.fixedFields}
                    onChange={handleMetaPatch}
                    onOpenOgBuilder={() => {
                      syncOgFromMeta();
                      setActiveTab("og-builder");
                    }}
                    registerField={registerField}
                  />
                ) : (
                  <OgImageBuilder
                    state={ogState}
                    onChange={(patch) => setOgState((prev) => ({ ...prev, ...patch }))}
                    onSyncFromMeta={syncOgFromMeta}
                    onApplyToMeta={(ogUrl) => {
                      handleMetaPatch({ ogImage: ogUrl, ogImageRaw: ogUrl, twitterImage: ogUrl });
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
            <div className="rounded-2xl border border-[#E4E4E7] bg-white px-4 py-3.5 shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
              <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Refresh Platform Caches
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {debuggerLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-1.5 text-xs text-zinc-700 transition hover:border-[#09090B] hover:bg-white hover:text-[#09090B] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
                  >
                    {link.label}
                    <ExternalLink className="h-3 w-3 text-zinc-400" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column (60% = 7/12): Studio Preview Stage + Docked Code Export */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-7">
            <PlatformPreviews meta={meta} revealKey={revealKey} />
            <CodeExportBar
              meta={meta}
              open={exportOpen}
              onOpenChange={setExportOpen}
              containerRef={exportRef}
            />
          </div>
        </section>
        )}

        {/* Minimal Footer */}
        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E7] pt-6 text-xs text-zinc-500 dark:border-zinc-800">
          <span>Unfurl is stateless and stores zero URLs or metadata.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLegalDoc("privacy")}
              className="transition hover:text-[#09090B] hover:underline dark:hover:text-white"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc("terms")}
              className="transition hover:text-[#09090B] hover:underline dark:hover:text-white"
            >
              Terms
            </button>
          </div>
        </footer>
      </main>

      <HowItWorksModal open={howItWorksOpen} onClose={() => setHowItWorksOpen(false)} />
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      <AiFixPromptModal
        open={aiPromptOpen}
        onClose={() => setAiPromptOpen(false)}
        meta={meta}
        baselineMeta={baselineMeta}
        audit={liveAudit}
      />
    </div>
  );
}
