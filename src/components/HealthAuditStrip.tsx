"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { formatBytes } from "@/lib/audit";
import type { AuditResult, AuditStatus, ImageHealth, UnfurlMetadata } from "@/lib/types";

export interface QuickFixFeedback {
  previousScore: number;
  newScore: number;
  fixedFields: Array<keyof UnfurlMetadata>;
  firstUnresolvedField: keyof UnfurlMetadata | null;
}

const FIELD_LABELS: Partial<Record<keyof UnfurlMetadata, string>> = {
  title: "<title>",
  ogTitle: "og:title",
  description: "meta description",
  ogDescription: "og:description",
  ogImage: "og:image",
  ogUrl: "og:url",
  canonicalUrl: "canonical",
  twitterCard: "twitter:card",
};

type AuditFilter = "issues" | AuditStatus | "all";

interface HealthAuditStripProps {
  audit: AuditResult;
  imageHealth: ImageHealth;
  currentOgImage: string;
  quickFixFeedback: QuickFixFeedback | null;
  onDismissQuickFix: () => void;
  onViewExportCode: () => void;
  onViewAiPrompt: () => void;
  onOpenOgBuilder: () => void;
  onFixMissing: () => void;
  onFocusField: (field: keyof UnfurlMetadata) => void;
}

export function HealthAuditStrip({
  audit,
  imageHealth,
  currentOgImage,
  quickFixFeedback,
  onDismissQuickFix,
  onViewExportCode,
  onViewAiPrompt,
  onOpenOgBuilder,
  onFixMissing,
  onFocusField,
}: HealthAuditStripProps) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<AuditFilter>("issues");

  const issueCount = audit.counts.error + audit.counts.warn;
  const hasIssues = issueCount > 0;

  // If user is on "issues" tab but everything now passes, fall back cleanly to "pass"
  const activeFilter: AuditFilter = filter === "issues" && !hasIssues ? "pass" : filter;

  const visibleItems = audit.items.filter((item) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "issues") return item.status !== "pass";
    return item.status === activeFilter;
  });

  // Sort errors before warnings when viewing issues/all
  const sortedItems = [...visibleItems].sort((a, b) => {
    const rank = { error: 0, warn: 1, pass: 2 };
    return rank[a.status] - rank[b.status];
  });

  const scoreColor =
    audit.score >= 85
      ? "text-emerald-700 dark:text-emerald-400"
      : audit.score >= 60
        ? "text-amber-700 dark:text-amber-400"
        : "text-red-700 dark:text-red-400";

  const barColor =
    audit.score >= 85
      ? "bg-emerald-600 dark:bg-emerald-400"
      : audit.score >= 60
        ? "bg-amber-500 dark:bg-amber-400"
        : "bg-red-600 dark:bg-red-400";

  const statusLabel =
    audit.score >= 85 ? "Share-ready" : audit.score >= 60 ? "Needs polish" : "Missing key tags";

  function openWithFilter(next: AuditFilter) {
    if (expanded && activeFilter === next) {
      setExpanded(false);
    } else {
      setFilter(next);
      setExpanded(true);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs dark:border-zinc-800 dark:bg-[#111113]">
      <div className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-1">
              <span className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${scoreColor}`}>
                {audit.score}
              </span>
              <span className="font-mono text-xs text-zinc-400">/100</span>
            </div>
            <div className="h-6 w-px bg-[#E4E4E7] dark:bg-zinc-800" />
            <div>
              <div className="text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                {statusLabel}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openWithFilter("pass")}
                  title="Show passed checks"
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
                    activeFilter === "pass" && expanded
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                      : "text-emerald-700 hover:bg-zinc-100 dark:text-emerald-400 dark:hover:bg-zinc-900"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {audit.counts.pass}
                </button>
                <button
                  type="button"
                  onClick={() => openWithFilter("warn")}
                  title="Show warnings"
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
                    activeFilter === "warn" && expanded
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                      : "text-amber-700 hover:bg-zinc-100 dark:text-amber-400 dark:hover:bg-zinc-900"
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  {audit.counts.warn}
                </button>
                <button
                  type="button"
                  onClick={() => openWithFilter("error")}
                  title="Show errors"
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
                    activeFilter === "error" && expanded
                      ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                      : "text-red-700 hover:bg-zinc-100 dark:text-red-400 dark:hover:bg-zinc-900"
                  }`}
                >
                  <XCircle className="h-3 w-3" />
                  {audit.counts.error}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasIssues && (
              <button
                type="button"
                onClick={onFixMissing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Quick Fix
              </button>
            )}
            <button
              type="button"
              onClick={onViewAiPrompt}
              title="Generate an AI prompt to fix your OG & GEO tags"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-[#09090B] hover:bg-white hover:text-[#09090B] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
            >
              <Sparkles className="h-3 w-3" />
              Fix with AI
            </button>
            <button
              type="button"
              onClick={() => {
                if (!expanded) setFilter(hasIssues ? "issues" : "pass");
                setExpanded((prev) => !prev);
              }}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {expanded ? "Hide" : "Audit"}
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Crisp score meter */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${audit.score}%` }}
          />
        </div>

        {/* Post Quick-Fix guidance banner */}
        {quickFixFeedback && (
          <div className="mt-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                {quickFixFeedback.fixedFields.length > 0 ? (
                  <div className="font-medium text-emerald-900 dark:text-emerald-300">
                    Score {quickFixFeedback.previousScore} → {quickFixFeedback.newScore} · Auto-filled{" "}
                    <span className="font-mono">
                      {quickFixFeedback.fixedFields
                        .map((f) => FIELD_LABELS[f] ?? f)
                        .join(", ")}
                    </span>
                  </div>
                ) : (
                  <div className="font-medium text-emerald-900 dark:text-emerald-300">
                    Nothing could be auto-filled from existing tags — fill the highlighted field below.
                  </div>
                )}
                <p className="leading-relaxed text-emerald-800/90 dark:text-emerald-300/80">
                  <strong>Next step:</strong> This only updates your preview here — your live site
                  isn&apos;t changed yet. Copy the fixed tags or hand the AI prompt to your coding agent.
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissQuickFix}
                aria-label="Dismiss quick fix notice"
                className="rounded p-0.5 text-emerald-700/70 hover:bg-emerald-100 hover:text-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onViewExportCode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-zinc-800 dark:bg-white dark:text-[#09090B] dark:hover:bg-zinc-200"
              >
                <Code2 className="h-3 w-3" />
                View &amp; Copy Fixed Code
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={onViewAiPrompt}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-emerald-900 transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-300"
              >
                <Sparkles className="h-3 w-3" />
                Fix with AI
              </button>
              {quickFixFeedback.firstUnresolvedField === "ogImage" && (
                <button
                  type="button"
                  onClick={onOpenOgBuilder}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-emerald-900 transition hover:bg-emerald-50 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-300"
                >
                  <Sparkles className="h-3 w-3" />
                  Generate missing og:image
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {imageHealth.checked && imageHealth.url && imageHealth.url === currentOgImage && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2 font-mono text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400">
          <span>
            og:image{" "}
            <strong className={imageHealth.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}>
              {imageHealth.status ? `HTTP ${imageHealth.status}` : imageHealth.ok ? "OK" : "Unreachable"}
            </strong>
          </span>
          {imageHealth.width && imageHealth.height && (
            <span>
              {imageHealth.width}×{imageHealth.height}px
            </span>
          )}
          {imageHealth.sizeBytes !== null && <span>{formatBytes(imageHealth.sizeBytes)}</span>}
          {imageHealth.contentType && <span>{imageHealth.contentType}</span>}
        </div>
      )}

      {expanded && (
        <div className="border-t border-[#E4E4E7] dark:border-zinc-800">
          {/* Compact segmented filter bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAFAFA] px-4 py-2 dark:bg-zinc-950/70">
            <div className="inline-flex rounded-lg border border-[#E4E4E7] bg-white p-0.5 dark:border-zinc-800 dark:bg-[#111113]">
              <button
                type="button"
                onClick={() => setFilter("issues")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  activeFilter === "issues" || activeFilter === "error" || activeFilter === "warn"
                    ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                    : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                Issues ({issueCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter("pass")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  activeFilter === "pass"
                    ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                    : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                Passed ({audit.counts.pass})
              </button>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  activeFilter === "all"
                    ? "bg-[#09090B] text-white dark:bg-white dark:text-[#09090B]"
                    : "text-zinc-600 hover:text-[#09090B] dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                All ({audit.items.length})
              </button>
            </div>

            {(activeFilter === "error" || activeFilter === "warn") && (
              <button
                type="button"
                onClick={() => setFilter("issues")}
                className="font-mono text-[11px] text-zinc-500 underline hover:text-[#09090B] dark:hover:text-white"
              >
                Show all issues
              </button>
            )}
          </div>

          {/* Bounded scrollable results so Meta Editor stays visible */}
          <div className="max-h-72 overflow-y-auto px-4 py-3">
            {activeFilter === "pass" ? (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {sortedItems.map((item) => (
                  <div
                    key={item.id}
                    title={item.message}
                    className="flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA]/60 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate font-medium text-[#09090B] dark:text-[#FAFAFA]">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            ) : sortedItems.length === 0 ? (
              <div className="py-4 text-center text-xs text-zinc-500">
                No issues found in this filter.
              </div>
            ) : (
              <ul className="divide-y divide-[#E4E4E7] dark:divide-zinc-800">
                {sortedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {item.status === "pass" && (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {item.status === "warn" && (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                      {item.status === "error" && (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                            {item.label}
                          </span>
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                            {item.category}
                          </span>
                        </div>
                        <p className="mt-0.5 leading-snug text-zinc-600 dark:text-zinc-400">
                          {item.message}
                        </p>
                      </div>
                    </div>
                    {item.field && item.status !== "pass" && (
                      <button
                        type="button"
                        onClick={() => onFocusField(item.field!)}
                        className="shrink-0 rounded-md border border-[#E4E4E7] px-2 py-0.5 font-mono text-[11px] text-zinc-600 transition hover:border-[#09090B] hover:text-[#09090B] dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-white"
                      >
                        Edit
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
