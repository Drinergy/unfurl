"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Sparkles, XCircle } from "lucide-react";
import { formatBytes } from "@/lib/audit";
import type { AuditResult, AuditStatus, ImageHealth, UnfurlMetadata } from "@/lib/types";

interface HealthAuditStripProps {
  audit: AuditResult;
  imageHealth: ImageHealth;
  currentOgImage: string;
  onFixMissing: () => void;
  onFocusField: (field: keyof UnfurlMetadata) => void;
}

export function HealthAuditStrip({
  audit,
  imageHealth,
  currentOgImage,
  onFixMissing,
  onFocusField,
}: HealthAuditStripProps) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<AuditStatus | "all">("all");

  const hasIssues = audit.counts.error > 0 || audit.counts.warn > 0;
  const visibleItems =
    filter === "all" ? audit.items : audit.items.filter((item) => item.status === filter);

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
                  onClick={() => {
                    setFilter(filter === "pass" && expanded ? "all" : "pass");
                    setExpanded(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
                    filter === "pass" && expanded
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                      : "text-emerald-700 hover:bg-zinc-100 dark:text-emerald-400 dark:hover:bg-zinc-900"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {audit.counts.pass}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilter(filter === "warn" && expanded ? "all" : "warn");
                    setExpanded(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
                    filter === "warn" && expanded
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                      : "text-amber-700 hover:bg-zinc-100 dark:text-amber-400 dark:hover:bg-zinc-900"
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  {audit.counts.warn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilter(filter === "error" && expanded ? "all" : "error");
                    setExpanded(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] transition ${
                    filter === "error" && expanded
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

          <div className="flex items-center gap-2">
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
              onClick={() => setExpanded((prev) => !prev)}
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
        <div className="border-t border-[#E4E4E7] px-4 py-3.5 dark:border-zinc-800">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Audit Checklist ({visibleItems.length})
            </span>
            {filter !== "all" && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="text-xs text-zinc-500 underline hover:text-[#09090B] dark:hover:text-white"
              >
                Show all
              </button>
            )}
          </div>
          <ul className="space-y-2">
            {visibleItems.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#E4E4E7] px-3 py-2.5 text-xs dark:border-zinc-800"
              >
                <div className="flex items-start gap-2">
                  {item.status === "pass" && (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {item.status === "warn" && (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  )}
                  {item.status === "error" && (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" />
                  )}
                  <div>
                    <div className="font-medium text-[#09090B] dark:text-[#FAFAFA]">
                      {item.label}{" "}
                      <span className="font-normal text-zinc-400">· {item.category}</span>
                    </div>
                    <p className="mt-0.5 leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.message}
                    </p>
                  </div>
                </div>
                {item.field && item.status !== "pass" && (
                  <button
                    type="button"
                    onClick={() => onFocusField(item.field!)}
                    className="shrink-0 font-mono text-[11px] text-zinc-500 underline hover:text-[#09090B] dark:hover:text-white"
                  >
                    Edit
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
