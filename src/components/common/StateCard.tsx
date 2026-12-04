"use client";

import React from "react";
import { AlertCircle, Clock, RotateCw } from "lucide-react";

export function SkeletonCard({ rows = 4 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading market data"
      className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="skeleton-block h-4 w-36" />
        <div className="skeleton-block h-4 w-20" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-3">
            <div className="skeleton-block h-4 w-28" />
            <div className="skeleton-block h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorBlock({
  title,
  message = "Unable to load this market feed.",
  onRetry,
}: {
  title: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--down)]"
          aria-hidden="true"
        />
        <div>
          <p className="text-[14px] font-semibold text-[var(--ink)]">{title}</p>
          <p className="text-[12px] text-[var(--muted)]">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--raise)] px-3.5 text-[12px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function OriginLabelBadge({
  origin,
  effectiveDate,
  staleTime,
}: {
  origin: "live" | "estimated" | "static" | "stale";
  effectiveDate?: string | null;
  staleTime?: string | null;
}) {
  if (origin === "live") return null;

  if (origin === "estimated") {
    return (
      <span className="inline-flex items-center rounded-full border border-[var(--accent)] bg-[var(--gold-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--accent)]">
        Estimated
      </span>
    );
  }

  if (origin === "static") {
    return (
      <span className="inline-flex items-center rounded-full border border-[var(--warn)] bg-[var(--warn-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--warn)]">
        Static{effectiveDate ? ` · ${effectiveDate}` : ""}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warn)] bg-[var(--warn-soft)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--warn)]">
      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Stale{staleTime ? ` · ${staleTime}` : ""}</span>
    </span>
  );
}
