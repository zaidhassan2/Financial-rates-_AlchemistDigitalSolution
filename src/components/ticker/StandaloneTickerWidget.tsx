"use client";

import React, { useEffect, useState } from "react";
import { TickerBar } from "@/components/ticker/TickerBar";
import { UI_PREVIEW_PAYLOAD } from "@/lib/preview/ui-fixture";
import type { ThemeMode, TickerItem } from "@/lib/rates/types";

interface StandaloneTickerWidgetProps {
  theme: ThemeMode;
  initialItems: TickerItem[];
  initialIsLive: boolean;
}

export function StandaloneTickerWidget({
  theme,
  initialItems,
  initialIsLive,
}: StandaloneTickerWidgetProps) {
  const [items, setItems] = useState<TickerItem[]>(initialItems);
  const [isLive, setIsLive] = useState<boolean>(initialIsLive);

  // Apply explicit widget theme without overwriting user's main portal preference
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Refresh every 60s without remounting TickerBar so CSS animation never restarts
  useEffect(() => {
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch("/api/ticker", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          data?: { items?: TickerItem[]; isLive?: boolean };
        };
        if (Array.isArray(json.data?.items) && json.data.items.length > 0) {
          setItems(json.data.items);
          setIsLive(Boolean(json.data.isLive));
        }
      } catch {
        // Keep existing ticker items silently when API is not yet wired
      }
    }, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div
      data-theme={theme}
      className="min-h-[44px] w-full bg-[var(--bg)] text-[var(--ink)]"
    >
      <TickerBar items={items} isLive={isLive} />
    </div>
  );
}

export function StandaloneTickerPreview({ theme }: { theme: ThemeMode }) {
  return (
    <StandaloneTickerWidget
      theme={theme}
      initialItems={UI_PREVIEW_PAYLOAD.ticker}
      initialIsLive={UI_PREVIEW_PAYLOAD.isTickerLive}
    />
  );
}
