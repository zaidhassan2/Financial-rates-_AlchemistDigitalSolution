import type { Category, Scope } from "@/lib/contract";

/**
 * Normalized shape every source adapter must return. Field names mirror the
 * contract Rate minus transport concerns (updatedAt is stamped by the runner).
 */
export interface NormalizedRate {
  symbol: string;
  name: string;
  category: Category;
  marketScope: Scope;
  purityKarat: number | null;
  unit: string;
  buyPrice: number | null;
  sellPrice: number | null;
  priceUsd: number | null;
  pricePkr: number | null;
  changeValue: number | null;
  changePercent: number | null;
  /** Human-readable provenance, e.g. "gold-api.com". */
  sourceName: string;
  /** True when the value is formula-derived rather than source-published. */
  isEstimated: boolean;
  /** ISO date (YYYY-MM-DD) for static published schedules. */
  effectiveDate: string | null;
}

export type SourceRole = "primary" | "fallback";

export interface FetchContext {
  /** Latest stored USD/PKR interbank rate for formula conversions. */
  usdPkrInterbank: number | null;
  /** Previous accepted values keyed by `${symbol}|${marketScope}`. */
  previous: Map<string, number>;
  signal?: AbortSignal;
}

export interface SourceAdapter {
  /** Stable identifier, e.g. "gold-api". */
  id: string;
  role: SourceRole;
  /** Human-readable source name stored on rates. */
  sourceName: string;
  fetchRates(ctx: FetchContext): Promise<NormalizedRate[]>;
}

export type JobName =
  | "gold_international"
  | "gold_sarafa"
  | "silver"
  | "currency"
  | "fuel"
  | "crypto"
  | "psx";

export type JobStatus = "success" | "fallback_used" | "failed";

export interface JobResult {
  job: JobName;
  status: JobStatus;
  rates: NormalizedRate[];
  activeSource: string | null;
  sourceRole: SourceRole | null;
  recordsUpdated: number;
  errorMessage: string | null;
  executionMs: number;
}
