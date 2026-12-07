import type { JobName, SourceAdapter } from "./types";
import { goldApiGoldIntl, goldApiSilver } from "./sources/metals/gold-api";
import { swissquoteGoldIntl, swissquoteSilver } from "./sources/metals/swissquote";
import { forexPkGoldSarafa } from "./sources/metals/forex-pk";
import { formulaGoldSarafa } from "./sources/metals/formula-pkr";
import { forexComPkCurrency } from "./sources/currency/forex-com-pk";
import { erApiCurrency } from "./sources/currency/er-api";
import { coingeckoCrypto } from "./sources/crypto/coingecko";
import { krakenCrypto } from "./sources/crypto/kraken";
import { ograFuel } from "./sources/fuel/ogra";
import { staticFuel } from "./sources/fuel/static-config";
import { psxKse100 } from "./sources/psx/dps-psx";

/**
 * Job registry: each job tries adapters in order (primary → fallback).
 * Jobs are independent — one failure never blocks the others.
 */

export const JOB_ADAPTERS: Record<JobName, SourceAdapter[]> = {
  gold_international: [goldApiGoldIntl, swissquoteGoldIntl],
  gold_sarafa: [forexPkGoldSarafa, formulaGoldSarafa],
  silver: [goldApiSilver, swissquoteSilver],
  currency: [forexComPkCurrency, erApiCurrency],
  fuel: [ograFuel, staticFuel],
  crypto: [coingeckoCrypto, krakenCrypto],
  psx: [psxKse100],
};

export const FAST_JOBS: JobName[] = [
  "crypto",
  "currency",
  "gold_international",
  "silver",
  "psx",
  "gold_sarafa",
];

export const DAILY_JOBS: JobName[] = ["fuel", "gold_sarafa"];

export const ALL_JOBS: JobName[] = [
  ...FAST_JOBS,
  ...DAILY_JOBS.filter((j) => !FAST_JOBS.includes(j)),
];

export function jobsForGroup(group: "fast" | "daily" | "all"): JobName[] {
  if (group === "fast") return FAST_JOBS;
  if (group === "daily") return DAILY_JOBS;
  return ALL_JOBS;
}
