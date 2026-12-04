import type { DeltaDirection } from "./types";

export function formatNumber(
  value: number | null | undefined,
  decimals = 0
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "–";
  }
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPkr(
  value: number | null | undefined,
  decimals = 0,
  withPrefix = true
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "–";
  }
  const formatted = formatNumber(value, decimals);
  return withPrefix ? `Rs ${formatted}` : formatted;
}

export function formatUsd(
  value: number | null | undefined,
  decimals = 2,
  withPrefix = true
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "–";
  }
  const formatted = formatNumber(value, decimals);
  return withPrefix ? `$${formatted}` : formatted;
}

export function formatPercentDelta(
  changePercent: number | null | undefined
): string {
  if (
    changePercent === null ||
    changePercent === undefined ||
    !Number.isFinite(changePercent)
  ) {
    return "–";
  }
  return `${Math.abs(changePercent).toFixed(2)}%`;
}

export function getDirectionSymbol(direction: DeltaDirection): string {
  if (direction === "up") return "▲";
  if (direction === "down") return "▼";
  return "–";
}

export function directionFromChange(
  value: number | null | undefined
): DeltaDirection {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "flat";
  }
  if (value > 0) return "up";
  if (value < 0) return "down";
  return "flat";
}

export function formatPktDateTime(iso: string | null | undefined): string {
  if (!iso) return "Unavailable";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unavailable";

  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted.replace(/\bam\b/i, "AM").replace(/\bpm\b/i, "PM")} PKT`;
}

export function formatPktTimeOnly(iso: string | null | undefined): string {
  if (!iso) return "–";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "–";

  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted} PKT`;
}
