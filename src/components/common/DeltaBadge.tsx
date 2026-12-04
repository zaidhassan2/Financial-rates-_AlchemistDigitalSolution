import React from "react";
import { formatPercentDelta, getDirectionSymbol } from "@/lib/rates/format";
import type { DeltaDirection } from "@/lib/rates/types";

interface DeltaBadgeProps {
  changePercent: number | null | undefined;
  direction: DeltaDirection;
  suffix?: string;
  extraText?: string | null;
  className?: string;
}

export function DeltaBadge({
  changePercent,
  direction,
  suffix,
  extraText,
  className = "",
}: DeltaBadgeProps) {
  if (changePercent === null || changePercent === undefined || !Number.isFinite(changePercent)) {
    return (
      <span
        className={`inline-flex items-center gap-1 tabular-nums text-[var(--muted)] ${className}`}
      >
        <span aria-hidden="true">–</span>
        <span className="sr-only">No change data</span>
      </span>
    );
  }

  const symbol = getDirectionSymbol(direction);
  const colorVar =
    direction === "up"
      ? "text-[var(--up)]"
      : direction === "down"
      ? "text-[var(--down)]"
      : "text-[var(--muted)]";

  const srDirection =
    direction === "up" ? "Up" : direction === "down" ? "Down" : "Unchanged";

  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums ${colorVar} ${className}`}
    >
      <span aria-hidden="true" className="text-[10px] leading-none">
        {symbol}
      </span>
      <span className="sr-only">{srDirection}</span>
      <span>{formatPercentDelta(changePercent)}</span>
      {extraText ? <span>{extraText}</span> : null}
      {suffix ? (
        <span className="text-[var(--muted)]">{suffix}</span>
      ) : null}
    </span>
  );
}
