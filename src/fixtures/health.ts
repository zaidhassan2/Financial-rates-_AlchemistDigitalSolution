import type { FeedHealth, FeedJob } from "@/lib/contract";
import { FIXTURE_UPDATED_AT } from "./rates";

/** SAMPLE DATA feed health fixtures. */

const PRIOR = "2026-12-01T08:45:00.000Z";

export const FIXTURE_HEALTH: FeedHealth[] = [
  {
    job: "gold_international",
    status: "success",
    activeSource: "Metals spot API",
    sourceRole: "primary",
    lastRunAt: FIXTURE_UPDATED_AT,
    lastSuccessAt: FIXTURE_UPDATED_AT,
  },
  {
    job: "gold_sarafa",
    status: "fallback_used",
    activeSource: "Spot × interbank formula",
    sourceRole: "fallback",
    lastRunAt: FIXTURE_UPDATED_AT,
    lastSuccessAt: PRIOR,
  },
  {
    job: "silver",
    status: "success",
    activeSource: "Metals spot API",
    sourceRole: "primary",
    lastRunAt: FIXTURE_UPDATED_AT,
    lastSuccessAt: FIXTURE_UPDATED_AT,
  },
  {
    job: "currency",
    status: "success",
    activeSource: "SBP / Exchange API",
    sourceRole: "primary",
    lastRunAt: FIXTURE_UPDATED_AT,
    lastSuccessAt: FIXTURE_UPDATED_AT,
  },
  {
    job: "fuel",
    status: "fallback_used",
    activeSource: "config/fuel-fallback.json",
    sourceRole: "fallback",
    lastRunAt: "2026-12-01T04:00:00.000Z",
    lastSuccessAt: "2026-12-01T04:00:00.000Z",
  },
  {
    job: "crypto",
    status: "success",
    activeSource: "CoinGecko API",
    sourceRole: "primary",
    lastRunAt: FIXTURE_UPDATED_AT,
    lastSuccessAt: FIXTURE_UPDATED_AT,
  },
  {
    job: "psx",
    status: "failed",
    activeSource: "dps.psx.com.pk",
    sourceRole: "primary",
    lastRunAt: FIXTURE_UPDATED_AT,
    lastSuccessAt: PRIOR,
  },
];

export const FEED_JOB_LABELS: Record<FeedJob, string> = {
  gold_international: "Gold (international)",
  gold_sarafa: "Gold (Sarafa)",
  silver: "Silver",
  currency: "Currency",
  fuel: "Fuel",
  crypto: "Crypto",
  psx: "KSE-100",
};
