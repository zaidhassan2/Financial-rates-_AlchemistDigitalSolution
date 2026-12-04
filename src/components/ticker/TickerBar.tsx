"use client";

import React, { useState } from "react";
import { Pause, Play } from "lucide-react";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import type { TickerItem } from "@/lib/rates/types";

interface TickerBarProps {
  items: TickerItem[];
  isLive: boolean;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}

function TickerTrackList({ items }: { items: TickerItem[] }) {
  return (
    <div className="flex shrink-0 items-center">
      {items.map((item) => (
        <div
          key={item.symbol}
          className="flex shrink-0 items-center gap-2 border-r border-[var(--line)] px-4 text-[12px] leading-none whitespace-nowrap"
        >
          <span className="text-[var(--muted)]">{item.label}</span>
          <span className="font-semibold tabular-nums text-[var(--ink)]">
            {item.value}
          </span>
          <DeltaBadge
            changePercent={item.changePercent}
            direction={item.direction}
            className="text-[12px] font-medium"
          />
          {item.isEstimated ? (
            <span className="text-[12px] text-[var(--muted)]">(Est.)</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function TickerBar({
  items,
  isLive,
  loading = false,
  error = false,
  onRetry,
}: TickerBarProps) {
  const [paused, setPaused] = useState(false);

  return (
    <div
      role="region"
      aria-label="Live market ticker"
      className="flex h-[44px] w-full items-center border-b border-[var(--line)] bg-[var(--card)] text-[12px]"
    >
      {/* Left LIVE / DELAYED status pill */}
      <div className="flex h-full shrink-0 items-center gap-2 border-r-2 border-r-[var(--gold)] bg-[var(--card)] px-3">
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${
            isLive ? "bg-[var(--up)]" : "bg-[var(--warn)]"
          }`}
        />
        <span className="font-semibold tracking-wider text-[var(--ink)] uppercase">
          {isLive ? "LIVE" : "DELAYED"}
        </span>
      </div>

      {/* Scrolling / state track */}
      <div className="ticker-viewport relative flex h-full min-w-0 flex-1 items-center overflow-hidden">
        {loading ? (
          <div className="flex items-center gap-4 px-4">
            <div className="skeleton-block h-3.5 w-28" />
            <div className="skeleton-block h-3.5 w-32" />
            <div className="skeleton-block hidden h-3.5 w-28 sm:block" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 px-4 text-[12px] text-[var(--muted)]">
            <span>Ticker unavailable</span>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[44px] px-2 font-medium text-[var(--gold)] underline"
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 text-[12px] text-[var(--muted)]">
            No ticker rates available yet
          </div>
        ) : (
          <div className="ticker-track" data-paused={paused ? "true" : "false"}>
            <TickerTrackList items={items} />
            <div className="ticker-clone flex shrink-0" aria-hidden="true">
              <TickerTrackList items={items} />
            </div>
          </div>
        )}
      </div>

      {/* Right pause/resume control with 44px touch target */}
      <button
        type="button"
        onClick={() => setPaused((prev) => !prev)}
        aria-pressed={paused}
        aria-label={paused ? "Resume ticker scroll" : "Pause ticker scroll"}
        title={paused ? "Resume ticker" : "Pause ticker"}
        className="flex h-[44px] w-[44px] shrink-0 items-center justify-center border-l border-[var(--line)] bg-[var(--card)] text-[var(--ink)] transition-colors hover:bg-[var(--raise)]"
      >
        {paused ? (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
