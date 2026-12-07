"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { BRAND_CONFIG } from "@/config/brand";
import { USE_FIXTURES, fetchFeedHealth, fetchTicker } from "@/lib/api";
import { buildFeeds, toViewTicker } from "@/lib/view-model";
import { formatPktDateTime } from "@/lib/rates/format";
import type { ScraperFeedStatus } from "@/lib/rates/types";
import type { TickerItem } from "@/lib/contract";
import { TickerBar } from "@/components/ticker/TickerBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { StatusDrawer } from "@/components/status/StatusDrawer";

export function SampleDataBadge({ className = "" }: { className?: string }) {
  if (!USE_FIXTURES) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full border border-[var(--warn)] bg-[var(--warn-soft)] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--warn)] uppercase ${className}`}
    >
      Sample data
    </span>
  );
}

type TickerState = "loading" | "ready" | "error";

/**
 * Shared chrome for inner pages: ticker, header/nav, status drawer,
 * consistent main container and footer.
 */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const [tickerState, setTickerState] = useState<TickerState>("loading");
  const [tickerItems, setTickerItems] = useState<TickerItem[]>([]);
  const [feeds, setFeeds] = useState<ScraperFeedStatus[]>([]);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const statusButtonRef = useRef<HTMLButtonElement | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setTickerState("loading");
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [tickerRes, healthRes] = await Promise.all([
        fetchTicker(),
        fetchFeedHealth(),
      ]);
      if (cancelled) return;

      if ("error" in tickerRes) {
        setTickerState("error");
        setTickerItems([]);
      } else {
        setTickerState("ready");
        setTickerItems(tickerRes.data);
        setLastSync(tickerRes.meta.updatedAt);
      }
      setFeeds("error" in healthRes ? [] : buildFeeds(healthRes.data));
    })();

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const isDataStale = feeds.some((f) => f.status !== "success");

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <TickerBar
        items={tickerItems.map(toViewTicker)}
        isLive={tickerState === "ready" && tickerItems.length > 0}
        loading={tickerState === "loading"}
        error={tickerState === "error"}
        onRetry={reload}
      />

      <SiteHeader
        feeds={feeds}
        isDataStale={isDataStale}
        statusTriggerRef={statusButtonRef}
        onOpenStatus={() => setDrawerOpen(true)}
      />

      <main className="mx-auto max-w-[1360px] px-4 py-5 min-[700px]:px-6">
        <SampleDataBadge className="mb-3" />
        {children}

        <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-[var(--line)] pt-4 text-[12px] text-[var(--muted)] sm:flex-row sm:items-center">
          <p>{BRAND_CONFIG.disclaimer}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a href="/about" className="underline-offset-2 hover:text-[var(--ink)] hover:underline">About</a>
            <a href="/embed" className="underline-offset-2 hover:text-[var(--ink)] hover:underline">Embed</a>
            {lastSync ? `Last update: ${formatPktDateTime(lastSync)}.` : ""}
          </p>
        </footer>
      </main>

      <StatusDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        feeds={feeds}
        returnFocusRef={statusButtonRef}
      />
    </div>
  );
}
