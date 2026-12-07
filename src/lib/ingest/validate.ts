import type { NormalizedRate } from "./types";

/**
 * Sanity validation for normalized rates. Every rule here maps to a rejection
 * reason; the runner logs rejects and falls back when a source misbehaves.
 */

export const MAX_MOVE_FRACTION = 0.3; // reject moves > 30% vs previous value

export interface ValidationIssue {
  symbol: string;
  reason: string;
}

function isPositiveFinite(v: number | null | undefined): v is number {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

/** Which price field is the headline for move/change comparisons. */
export type HeadlineField = "priceUsd" | "pricePkr" | "sellPrice" | "buyPrice";

/**
 * The "headline" price used for move validation per rate.
 * USD-first keeps crypto comparable before/after PKR conversion is added;
 * PKR-only rates (currency, fuel, Sarafa) fall through to pricePkr.
 */
export function headlineField(rate: NormalizedRate): HeadlineField | null {
  if (rate.priceUsd !== null) return "priceUsd";
  if (rate.pricePkr !== null) return "pricePkr";
  if (rate.sellPrice !== null) return "sellPrice";
  if (rate.buyPrice !== null) return "buyPrice";
  return null;
}

export function headlinePrice(rate: NormalizedRate): number | null {
  const field = headlineField(rate);
  return field === null ? null : rate[field];
}

/**
 * Validate one rate. Returns a reason string when invalid, else null.
 * `previous` is the last accepted headline value for the same
 * symbol+scope, when one exists.
 */
export function validateRate(
  rate: NormalizedRate,
  previous?: number | null
): string | null {
  if (!rate.symbol || rate.symbol.trim() === "") return "missing symbol";
  if (!rate.name || rate.name.trim() === "") return "missing name";
  if (!rate.sourceName || rate.sourceName.trim() === "")
    return "missing source name";
  if (!rate.unit || rate.unit.trim() === "") return "missing unit";

  const hasAnyPrice =
    rate.priceUsd !== null ||
    rate.pricePkr !== null ||
    rate.buyPrice !== null ||
    rate.sellPrice !== null;
  if (!hasAnyPrice) return "no price fields";

  // Every non-null price field must be a positive finite number.
  for (const [field, v] of [
    ["priceUsd", rate.priceUsd],
    ["pricePkr", rate.pricePkr],
    ["buyPrice", rate.buyPrice],
    ["sellPrice", rate.sellPrice],
  ] as const) {
    if (v !== null && !isPositiveFinite(v)) {
      return `${field} is not a positive finite number (${String(v)})`;
    }
  }

  // buy must not exceed sell when both exist.
  if (
    rate.buyPrice !== null &&
    rate.sellPrice !== null &&
    rate.buyPrice > rate.sellPrice
  ) {
    return `buyPrice ${rate.buyPrice} > sellPrice ${rate.sellPrice}`;
  }

  // Implausible move vs previous accepted value.
  const head = headlinePrice(rate);
  if (
    head !== null &&
    previous !== null &&
    previous !== undefined &&
    previous > 0
  ) {
    const move = Math.abs(head - previous) / previous;
    if (move > MAX_MOVE_FRACTION) {
      return `move ${(move * 100).toFixed(1)}% exceeds 30% limit`;
    }
  }

  return null;
}

/**
 * Validate a batch. Returns the accepted rates plus per-rate issues.
 * A rate failing validation is dropped, never partially kept.
 */
export function validateBatch(
  rates: NormalizedRate[],
  previousFor: (rate: NormalizedRate) => number | null | undefined
): { accepted: NormalizedRate[]; issues: ValidationIssue[] } {
  const accepted: NormalizedRate[] = [];
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();

  for (const rate of rates) {
    const key = `${rate.symbol}|${rate.marketScope}`;
    if (seen.has(key)) {
      issues.push({ symbol: rate.symbol, reason: "duplicate symbol+scope" });
      continue;
    }
    const reason = validateRate(rate, previousFor(rate));
    if (reason) {
      issues.push({ symbol: rate.symbol, reason });
      continue;
    }
    seen.add(key);
    accepted.push(rate);
  }

  return { accepted, issues };
}
