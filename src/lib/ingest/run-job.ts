import type {
  JobName,
  JobResult,
  JobStatus,
  NormalizedRate,
  SourceAdapter,
  SourceRole,
} from "./types";
import { headlineField, headlinePrice, validateBatch } from "./validate";

/**
 * Persistence boundary. The Supabase implementation lives in
 * src/lib/db/supabase.ts; tests use an in-memory fake.
 */
export interface StoredRate {
  id: string;
  symbol: string;
  marketScope: string;
  priceUsd: number | null;
  pricePkr: number | null;
  buyPrice: number | null;
  sellPrice: number | null;
  changeValue: number | null;
  changePercent: number | null;
  updatedAt: string;
}

export interface RateWrite {
  category: string;
  marketScope: string;
  symbol: string;
  name: string;
  purityKarat: number | null;
  unit: string;
  buyPrice: number | null;
  sellPrice: number | null;
  priceUsd: number | null;
  pricePkr: number | null;
  changeValue: number | null;
  changePercent: number | null;
  sourceName: string;
  isEstimated: boolean;
  effectiveDate: string | null;
}

export interface JobLogWrite {
  jobName: JobName;
  status: JobStatus;
  recordsUpdated: number;
  errorMessage: string | null;
  executionMs: number;
  activeSource: string | null;
  sourceRole: SourceRole | null;
}

export interface RatesStore {
  /** All rows in latest_rates (used for previous-value checks). */
  listRates(): Promise<StoredRate[]>;
  /** id of an existing latest_rates row, or null. */
  findRateId(symbol: string, marketScope: string): Promise<string | null>;
  /**
   * Newest history point recorded at or before `beforeIso`, or null.
   * Used for the "≥24h old" 24h-change comparison.
   */
  historyValueBefore(
    rateId: string,
    beforeIso: string
  ): Promise<{ priceUsd: number | null; pricePkr: number | null } | null>;
  /** Upsert on (symbol, market_scope); returns the row id. */
  upsertRate(rate: RateWrite): Promise<string>;
  appendHistory(
    rateId: string,
    point: { priceUsd: number | null; pricePkr: number | null }
  ): Promise<void>;
  insertLog(log: JobLogWrite): Promise<void>;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Hard cap per adapter attempt — slow sources must not stall the run. */
const ADAPTER_TIMEOUT_MS = 8_000;

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label}: timed out after ${ms}ms`)), ms)
    ),
  ]);
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * Compute 24h change for a rate: prefer the newest history point at least
 * 24h old; fall back to the previous snapshot (latest_rates row before this
 * run). Returns nulls when nothing to compare against.
 */
async function computeChange(
  store: RatesStore,
  rate: NormalizedRate,
  previous: StoredRate | undefined,
  now: Date
): Promise<{ changeValue: number | null; changePercent: number | null }> {
  // Source-published change (e.g. KSE-100 daily change) wins.
  if (rate.changePercent !== null || rate.changeValue !== null) {
    return {
      changeValue: rate.changeValue,
      changePercent: rate.changePercent,
    };
  }

  const head = headlinePrice(rate);
  if (head === null) return { changeValue: null, changePercent: null };

  const rateId = await store.findRateId(rate.symbol, rate.marketScope);
  const cutoff = new Date(now.getTime() - DAY_MS).toISOString();
  const hist = rateId ? await store.historyValueBefore(rateId, cutoff) : null;

  // Compare like-for-like: use the same field that produced the headline.
  const field = headlineField(rate);
  const pick = (
    v: { priceUsd: number | null; pricePkr: number | null } | StoredRate | undefined
  ): number | null => {
    if (!v) return null;
    if (field === "priceUsd") return v.priceUsd;
    if (field === "pricePkr") return v.pricePkr;
    // sellPrice/buyPrice aren't stored in history — fall back to pricePkr.
    return v.pricePkr ?? v.priceUsd ?? null;
  };

  const baseline = hist !== null ? pick(hist) : pick(previous);

  if (baseline === null || baseline === undefined || baseline === 0) {
    return { changeValue: null, changePercent: null };
  }
  const changeValue = head - baseline;
  const changePercent = (changeValue / baseline) * 100;
  return { changeValue, changePercent };
}

/**
 * Run one ingest job: primary adapter → secondary → last good value.
 * Always writes exactly one scraper_logs row.
 */
export async function runJob(
  job: JobName,
  adapters: SourceAdapter[],
  store: RatesStore,
  opts: { usdPkrInterbank?: number | null } = {}
): Promise<JobResult> {
  const started = Date.now();
  const allRates = await store.listRates();

  const previousByKey = new Map<string, number>();
  const previousRowByKey = new Map<string, StoredRate>();
  let usdPkr = opts.usdPkrInterbank ?? null;
  for (const r of allRates) {
    const key = `${r.symbol}|${r.marketScope}`;
    // Same precedence as validate.headlinePrice: USD first so crypto stays
    // comparable before/after pricePkr starts being populated.
    const head = r.priceUsd ?? r.pricePkr ?? r.sellPrice ?? r.buyPrice;
    if (head !== null && head !== undefined) {
      previousByKey.set(key, head);
      previousRowByKey.set(key, r);
    }
    if (r.symbol === "USD_PKR" && r.marketScope === "pakistan_interbank") {
      usdPkr = r.pricePkr ?? usdPkr;
    }
  }

  const finish = async (
    partial: Omit<JobResult, "executionMs">
  ): Promise<JobResult> => {
    const result: JobResult = {
      ...partial,
      executionMs: Date.now() - started,
    };
    try {
      await store.insertLog({
        jobName: job,
        status: result.status,
        recordsUpdated: result.recordsUpdated,
        errorMessage: result.errorMessage,
        executionMs: result.executionMs,
        activeSource: result.activeSource,
        sourceRole: result.sourceRole,
      });
    } catch (e) {
      console.error(`[ingest] failed to write scraper_log for ${job}:`, e);
    }
    return result;
  };

  if (adapters.length === 0) {
    return finish({
      job,
      status: "failed",
      rates: [],
      activeSource: null,
      sourceRole: null,
      recordsUpdated: 0,
      errorMessage: "no adapters configured",
    });
  }

  let lastError: string | null = null;

  for (const adapter of adapters) {
    try {
      const raw = await withTimeout(
        adapter.fetchRates({
          usdPkrInterbank: usdPkr,
          previous: previousByKey,
        }),
        ADAPTER_TIMEOUT_MS,
        adapter.id
      );
      const { accepted, issues } = validateBatch(raw, (r) =>
        previousByKey.get(`${r.symbol}|${r.marketScope}`)
      );
      if (issues.length > 0) {
        console.warn(
          `[ingest] ${job}/${adapter.id} rejected ${issues.length} rate(s):`,
          issues.map((i) => `${i.symbol}: ${i.reason}`).join("; ")
        );
      }
      if (accepted.length === 0) {
        const msg = `${adapter.id}: all ${raw.length} rates failed validation`;
        lastError = lastError ? `${lastError} | ${msg}` : msg;
        continue;
      }

      // Persist: upsert latest_rates, append history, stamp 24h change.
      const now = new Date();
      let updated = 0;
      for (const rate of accepted) {
        const prevRow = previousRowByKey.get(
          `${rate.symbol}|${rate.marketScope}`
        );
        const change = await computeChange(store, rate, prevRow, now);
        const id = await store.upsertRate({
          category: rate.category,
          marketScope: rate.marketScope,
          symbol: rate.symbol,
          name: rate.name,
          purityKarat: rate.purityKarat,
          unit: rate.unit,
          buyPrice: rate.buyPrice,
          sellPrice: rate.sellPrice,
          priceUsd: rate.priceUsd,
          pricePkr: rate.pricePkr,
          changeValue: change.changeValue,
          changePercent: change.changePercent,
          sourceName: rate.sourceName,
          isEstimated: rate.isEstimated,
          effectiveDate: rate.effectiveDate,
        });
        await store.appendHistory(id, {
          priceUsd: rate.priceUsd,
          pricePkr: rate.pricePkr,
        });
        updated++;
      }

      return finish({
        job,
        status: adapter.role === "primary" ? "success" : "fallback_used",
        rates: accepted,
        activeSource: adapter.sourceName,
        sourceRole: adapter.role,
        recordsUpdated: updated,
        errorMessage: null,
      });
    } catch (e) {
      const msg = `${adapter.id}: ${errMsg(e)}`;
      lastError = lastError ? `${lastError} | ${msg}` : msg;
      console.error(`[ingest] ${job}/${adapter.id} failed:`, e);
    }
  }

  // Both sources failed — keep last good values (rows untouched → they age
  // into 'stale' at read time).
  return finish({
    job,
    status: "failed",
    rates: [],
    activeSource: null,
    sourceRole: null,
    recordsUpdated: 0,
    errorMessage: lastError,
  });
}
