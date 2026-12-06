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

  return (
    <section className="rounded-xl border border-[#E4E4E7] bg-white dark:border-zinc-800 dark:bg-[#111113]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-1">
            <span className={`font-mono text-xl font-semibold tabular-nums ${scoreColor}`}>
              {audit.score}
            </span>
            <span className="font-mono text-xs text-zinc-500">/100</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFilter(filter === "pass" && expanded ? "all" : "pass");
                setExpanded(true);
              }}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-xs transition ${
                filter === "pass" && expanded
                  ? "border-emerald-600/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                  : "border-[#E4E4E7] text-emerald-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-emerald-400 dark:hover:bg-zinc-900"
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
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-xs transition ${
                filter === "warn" && expanded
                  ? "border-amber-600/40 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                  : "border-[#E4E4E7] text-amber-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-amber-400 dark:hover:bg-zinc-900"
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
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-xs transition ${
                filter === "error" && expanded
                  ? "border-red-600/40 bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                  : "border-[#E4E4E7] text-red-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-red-400 dark:hover:bg-zinc-900"
              }`}
            >
              <XCircle className="h-3 w-3" />
              {audit.counts.error}
            </button>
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
              Fix Missing Tags
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            {expanded ? "Hide" : "Details"}
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {imageHealth.checked && imageHealth.url && imageHealth.url === currentOgImage && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E4E4E7] px-4 py-2 font-mono text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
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
        <div className="border-t border-[#E4E4E7] px-4 py-3 dark:border-zinc-800">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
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
                className="flex items-start justify-between gap-3 rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs dark:border-zinc-800"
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
                    <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">{item.message}</p>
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
