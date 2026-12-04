"use client";

import React, { useEffect, useRef } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import { formatPktTimeOnly } from "@/lib/rates/format";
import type { ScraperFeedStatus } from "@/lib/rates/types";

interface StatusDrawerProps {
  open: boolean;
  onClose: () => void;
  feeds: ScraperFeedStatus[];
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

export function StatusDrawer({
  open,
  onClose,
  feeds,
  returnFocusRef,
}: StatusDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef.current?.focus();
    }
  }, [open, returnFocusRef]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const healthyCount = feeds.filter((f) => f.status === "success").length;
  const fallbackCount = feeds.filter((f) => f.status === "fallback_used").length;
  const failedCount = feeds.filter((f) => f.status === "failed").length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--overlay)]"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="status-drawer-title"
        className="relative z-10 flex h-full w-full max-w-[400px] flex-col border-l border-[var(--line)] bg-[var(--card)] text-[var(--ink)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
          <div>
            <h2
              id="status-drawer-title"
              className="text-[18px] font-semibold text-[var(--ink)]"
            >
              Data feed status
            </h2>
            <p className="mt-1 text-[12px] text-[var(--muted)]">
              {feeds.length === 0
                ? "No feeds have run yet"
                : `${healthyCount} healthy · ${fallbackCount} on fallback · ${failedCount} failed`}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close data feed status"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--line)] bg-[var(--raise)] px-3 text-[12px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {feeds.length === 0 ? (
            <div className="py-8 text-[14px] text-[var(--muted)]">
              Feed telemetry will appear here once ingestion jobs run.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {feeds.map((feed) => {
                const isSuccess = feed.status === "success";
                const isFallback = feed.status === "fallback_used";

                return (
                  <li key={feed.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[var(--ink)]">
                          {feed.label}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                          {feed.modeLabel} · {feed.activeSource}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        {isSuccess ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--up)]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Success
                          </span>
                        ) : isFallback ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--warn)]">
                            <AlertTriangle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Fallback
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--down)]">
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Failed
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] tabular-nums text-[var(--muted)]">
                      <span>Last run: {formatPktTimeOnly(feed.lastRunAt)}</span>
                      <span>
                        Last success: {formatPktTimeOnly(feed.lastSuccessAt)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
