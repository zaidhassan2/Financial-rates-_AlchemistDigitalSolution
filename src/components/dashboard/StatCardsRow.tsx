import React from "react";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { formatPktTimeOnly } from "@/lib/rates/format";
import type { BlockState, DeltaDirection, StatCardItem } from "@/lib/rates/types";

interface StatCardsRowProps {
  items: StatCardItem[];
  state: BlockState;
  onRetry?: () => void;
}

function Sparkline({
  values,
  direction,
}: {
  values: number[];
  direction: DeltaDirection;
}) {
  if (values.length < 2) {
    return (
      <div
        aria-hidden="true"
        className="mt-3 h-[24px] w-full border-b border-dashed border-[var(--line)]"
      />
    );
  }

  const width = 200;
  const height = 24;
  const pad = 2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = values
    .map((val, idx) => {
      const x = (idx / (values.length - 1)) * width;
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const strokeColor =
    direction === "up"
      ? "var(--up)"
      : direction === "down"
      ? "var(--down)"
      : "var(--muted)";

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="mt-3 h-[24px] w-full overflow-visible"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function StatCardsRow({ items, state, onRetry }: StatCardsRowProps) {
  if (state === "loading") {
    return (
      <div className="grid grid-cols-2 gap-3 min-[1024px]:grid-cols-4">
        <SkeletonCard rows={2} />
        <SkeletonCard rows={2} />
        <SkeletonCard rows={2} />
        <SkeletonCard rows={2} />
      </div>
    );
  }

  if (state === "error") {
    return (
      <ErrorBlock
        title="Key market indicators unavailable"
        onRetry={onRetry}
      />
    );
  }

  return (
    <section
      id="overview"
      aria-label="Key market indicators"
      className="grid grid-cols-2 gap-3 min-[1024px]:grid-cols-4"
    >
      {items.map((item) => {
        const effectiveOrigin = state === "stale" ? "stale" : item.origin;

        return (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] px-4 py-5 text-center"
          >
            <div className="flex flex-col items-center">
              {effectiveOrigin === "stale" ? (
                <div className="mb-1.5">
                  <OriginLabelBadge
                    origin="stale"
                    staleTime={formatPktTimeOnly(item.updatedAt)}
                  />
                </div>
              ) : null}

              <p className="text-[20px] leading-tight font-bold tabular-nums text-[var(--accent)] min-[700px]:text-[28px]">
                {item.valueDisplay}
              </p>

              <h2 className="mt-1.5 text-[13px] font-medium text-[var(--muted)]">
                {item.title}
              </h2>

              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[12px]">
                <DeltaBadge
                  changePercent={item.changePercent}
                  direction={item.direction}
                  extraText={item.changePointsDisplay}
                  suffix={item.changePercent !== null ? "24h" : undefined}
                />
              </div>
            </div>

            <Sparkline values={item.sparkline} direction={item.direction} />
          </article>
        );
      })}
    </section>
  );
}
