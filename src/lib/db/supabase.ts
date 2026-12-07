import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Category,
  FeedHealth,
  Grouped,
  History,
  Rate,
  Scope,
  Status,
  TickerItem,
} from "@/lib/contract";
import type {
  JobLogWrite,
  RateWrite,
  RatesStore,
  StoredRate,
} from "@/lib/ingest/run-job";
import type { JobName } from "@/lib/ingest/types";

/**
 * Server-only Supabase access. Never import this from client components —
 * it uses the service role key.
 */

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/* ------------------------------ status mapping ----------------------------- */

/** Expected freshness per ingest job, in minutes. */
const JOB_MAX_AGE_MIN: Record<JobName, number> = {
  gold_international: 45,
  silver: 45,
  currency: 45,
  crypto: 45,
  psx: 45,
  gold_sarafa: 36 * 60,
  fuel: 36 * 60,
};

/** Which ingest job refreshes each category+scope combination. */
function jobForRate(category: Category, scope: Scope): JobName {
  if (category === "gold") {
    return scope === "international" ? "gold_international" : "gold_sarafa";
  }
  if (category === "silver") {
    // International silver is refreshed by the silver job; sarafa silver too.
    return "silver";
  }
  if (category === "fuel") return "fuel";
  if (category === "psx") return "psx";
  return category === "currency" ? "currency" : "crypto";
}

function computeStatus(
  row: RateRow,
  category: Category,
  scope: Scope,
  now: number
): Status {
  // 'static' is reserved for values from the static config file (fuel
  // schedule). Scraped sources like forex.pk carry an effectiveDate for
  // display but are still live/stale by freshness.
  if (row.effective_date && category === "fuel") return "static";
  const maxAge = JOB_MAX_AGE_MIN[jobForRate(category, scope)];
  const ageMin = (now - new Date(row.updated_at).getTime()) / 60000;
  if (ageMin > maxAge) return "stale";
  if (row.is_estimated) return "estimated";
  return "live";
}

/* --------------------------------- row types ------------------------------- */

interface RateRow {
  id: string;
  category: Category;
  market_scope: Scope;
  symbol: string;
  name: string;
  purity_karat: number | null;
  unit: string;
  buy_price: number | null;
  sell_price: number | null;
  price_usd: number | null;
  price_pkr: number | null;
  change_value: number | null;
  change_percent: number | null;
  source_name: string;
  is_estimated: boolean;
  effective_date: string | null;
  updated_at: string;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function toContractRate(row: RateRow, now: number): Rate {
  return {
    symbol: row.symbol,
    name: row.name,
    category: row.category,
    marketScope: row.market_scope,
    purityKarat: row.purity_karat,
    unit: row.unit,
    buyPrice: num(row.buy_price),
    sellPrice: num(row.sell_price),
    priceUsd: num(row.price_usd),
    pricePkr: num(row.price_pkr),
    changeValue: num(row.change_value),
    changePercent: num(row.change_percent),
    sourceName: row.source_name,
    status: computeStatus(row, row.category, row.market_scope, now),
    effectiveDate: row.effective_date,
    updatedAt: row.updated_at,
  };
}

/* ------------------------------ store impl --------------------------------- */

export function createRatesStore(): RatesStore {
  const sb = getSupabase();

  return {
    async listRates(): Promise<StoredRate[]> {
      const { data, error } = await sb
        .from("latest_rates")
        .select(
          "id, symbol, market_scope, price_usd, price_pkr, buy_price, sell_price, change_value, change_percent, updated_at"
        );
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: r.id as string,
        symbol: r.symbol as string,
        marketScope: r.market_scope as string,
        priceUsd: num(r.price_usd),
        pricePkr: num(r.price_pkr),
        buyPrice: num(r.buy_price),
        sellPrice: num(r.sell_price),
        changeValue: num(r.change_value),
        changePercent: num(r.change_percent),
        updatedAt: r.updated_at as string,
      }));
    },

    async findRateId(symbol, marketScope) {
      const { data, error } = await sb
        .from("latest_rates")
        .select("id")
        .eq("symbol", symbol)
        .eq("market_scope", marketScope)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data?.id as string | undefined) ?? null;
    },

    async historyValueBefore(rateId, beforeIso) {
      const { data, error } = await sb
        .from("rate_history")
        .select("price_usd, price_pkr")
        .eq("rate_id", rateId)
        .lte("recorded_at", beforeIso)
        .order("recorded_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      return { priceUsd: num(data.price_usd), pricePkr: num(data.price_pkr) };
    },

    async upsertRate(rate: RateWrite) {
      const { data, error } = await sb
        .from("latest_rates")
        .upsert(
          {
            category: rate.category,
            market_scope: rate.marketScope,
            symbol: rate.symbol,
            name: rate.name,
            purity_karat: rate.purityKarat,
            unit: rate.unit,
            buy_price: rate.buyPrice,
            sell_price: rate.sellPrice,
            price_usd: rate.priceUsd,
            price_pkr: rate.pricePkr,
            change_value: rate.changeValue,
            change_percent: rate.changePercent,
            source_name: rate.sourceName,
            is_estimated: rate.isEstimated,
            effective_date: rate.effectiveDate,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "symbol,market_scope" }
        )
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },

    async appendHistory(rateId, point) {
      const { error } = await sb.from("rate_history").insert({
        rate_id: rateId,
        price_usd: point.priceUsd,
        price_pkr: point.pricePkr,
      });
      if (error) throw new Error(error.message);
    },

    async insertLog(log: JobLogWrite) {
      const { error } = await sb.from("scraper_logs").insert({
        job_name: log.jobName,
        status: log.status,
        records_updated: log.recordsUpdated,
        error_message: log.errorMessage,
        execution_ms: log.executionMs,
        active_source: log.activeSource,
        source_role: log.sourceRole,
      });
      if (error) throw new Error(error.message);
    },
  };
}

/* ------------------------------ read queries ------------------------------- */

async function fetchAllRateRows(): Promise<RateRow[]> {
  const sb = getSupabase();
  const { data, error } = await sb.from("latest_rates").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []) as RateRow[];
}

export async function getGroupedRates(): Promise<Grouped> {
  const now = Date.now();
  const rows = await fetchAllRateRows();
  const grouped: Grouped = {
    gold: { international: [], pakistan: [] },
    silver: { international: [], pakistan: [] },
    currency: { international: [], pakistan: [] },
    fuel: { international: [], pakistan: [] },
    crypto: { international: [], pakistan: [] },
    psx: { international: [], pakistan: [] },
  };
  for (const row of rows) {
    const rate = toContractRate(row, now);
    const bucket =
      row.market_scope === "international"
        ? grouped[row.category].international
        : grouped[row.category].pakistan;
    bucket.push(rate);
  }
  return grouped;
}

export async function getCategoryRates(
  category: Category
): Promise<{ international: Rate[]; pakistan: Rate[] }> {
  const grouped = await getGroupedRates();
  return grouped[category];
}

/* ------------------------------- history ----------------------------------- */

const SYMBOL_DEFAULT_SCOPE: Record<string, Scope> = {
  XAU_USD_OZ: "international",
  XAU_USD_G: "international",
  XAG_USD_OZ: "international",
  GOLD_24K_TOLA: "sarafa",
  GOLD_22K_TOLA: "sarafa",
  GOLD_21K_TOLA: "sarafa",
  GOLD_18K_TOLA: "sarafa",
  GOLD_24K_10G: "sarafa",
  GOLD_22K_10G: "sarafa",
  GOLD_21K_10G: "sarafa",
  GOLD_18K_10G: "sarafa",
  SILVER_TOLA: "sarafa",
  SILVER_10G: "sarafa",
  USD_PKR: "pakistan_interbank",
  EUR_PKR: "pakistan_interbank",
  GBP_PKR: "pakistan_interbank",
  SAR_PKR: "pakistan_interbank",
  AED_PKR: "pakistan_interbank",
  PETROL: "pakistan_open",
  HSD: "pakistan_open",
  KEROSENE: "pakistan_open",
  LDO: "pakistan_open",
  BTC: "international",
  ETH: "international",
  USDT: "international",
  KSE100: "pakistan_open",
};

export const KNOWN_SYMBOLS = new Set(Object.keys(SYMBOL_DEFAULT_SCOPE));

export async function getHistory(
  symbol: string,
  days: 7 | 30,
  scope?: string
): Promise<History | null> {
  const sb = getSupabase();
  const effectiveScope =
    (scope as Scope | undefined) ?? SYMBOL_DEFAULT_SCOPE[symbol];
  if (!effectiveScope) return null;

  const { data: rate, error: rateErr } = await sb
    .from("latest_rates")
    .select("id")
    .eq("symbol", symbol)
    .eq("market_scope", effectiveScope)
    .maybeSingle();
  if (rateErr) throw new Error(rateErr.message);
  if (!rate) return null;

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { data: points, error: ptsErr } = await sb
    .from("rate_history")
    .select("price_usd, price_pkr, recorded_at")
    .eq("rate_id", rate.id)
    .gte("recorded_at", since)
    .order("recorded_at", { ascending: true });
  if (ptsErr) throw new Error(ptsErr.message);

  const { data: earliest, error: earlyErr } = await sb
    .from("rate_history")
    .select("recorded_at")
    .eq("rate_id", rate.id)
    .order("recorded_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (earlyErr) throw new Error(earlyErr.message);

  return {
    symbol,
    days,
    collectingSince: (earliest?.recorded_at as string | undefined) ?? null,
    points: (points ?? []).map((p) => ({
      recordedAt: p.recorded_at as string,
      priceUsd: num(p.price_usd),
      pricePkr: num(p.price_pkr),
    })),
  };
}

/* --------------------------------- ticker ---------------------------------- */

const TICKER_DEFS: {
  symbol: string;
  label: string;
  scope: Scope;
  pick: "priceUsd" | "pricePkr";
  unit: string;
}[] = [
  { symbol: "XAU_USD_OZ", label: "Gold $/oz", scope: "international", pick: "priceUsd", unit: "USD/oz" },
  { symbol: "GOLD_24K_TOLA", label: "Gold 24K/Tola", scope: "sarafa", pick: "pricePkr", unit: "PKR/tola" },
  { symbol: "USD_PKR", label: "USD/PKR", scope: "pakistan_interbank", pick: "pricePkr", unit: "PKR" },
  { symbol: "PETROL", label: "Petrol/L", scope: "pakistan_open", pick: "pricePkr", unit: "PKR/L" },
  { symbol: "BTC", label: "BTC", scope: "international", pick: "priceUsd", unit: "USD" },
  { symbol: "KSE100", label: "KSE-100", scope: "pakistan_open", pick: "pricePkr", unit: "pts" },
];

function directionOf(change: number | null): "up" | "down" | "flat" {
  if (change === null) return "flat";
  if (change > 0) return "up";
  if (change < 0) return "down";
  return "flat";
}

export async function getTickerItems(): Promise<TickerItem[]> {
  const now = Date.now();
  const rows = await fetchAllRateRows();
  const byKey = new Map(rows.map((r) => [`${r.symbol}|${r.market_scope}`, r]));

  return TICKER_DEFS.map((def) => {
    const row = byKey.get(`${def.symbol}|${def.scope}`);
    if (!row) {
      return {
        symbol: def.symbol,
        label: def.label,
        value: null,
        unit: def.unit,
        changePercent: null,
        direction: "flat" as const,
        isEstimated: false,
        updatedAt: new Date(0).toISOString(),
      };
    }
    const rate = toContractRate(row, now);
    const value = def.pick === "priceUsd" ? rate.priceUsd : rate.pricePkr;
    return {
      symbol: def.symbol,
      label: def.label,
      value,
      unit: def.unit,
      changePercent: rate.changePercent,
      direction: directionOf(rate.changePercent),
      isEstimated: rate.status === "estimated",
      updatedAt: rate.updatedAt,
    };
  });
}

/* --------------------------------- health ---------------------------------- */

export async function getFeedHealth(): Promise<FeedHealth[]> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("scraper_logs")
    .select("job_name, status, active_source, source_role, ran_at")
    .order("ran_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);

  const jobs: JobName[] = [
    "gold_international",
    "gold_sarafa",
    "silver",
    "currency",
    "fuel",
    "crypto",
    "psx",
  ];

  return jobs.map((job) => {
    const rows = (data ?? []).filter((r) => r.job_name === job);
    const latest = rows[0];
    const lastSuccess = rows.find((r) => r.status !== "failed");
    return {
      job,
      status: (latest?.status as FeedHealth["status"]) ?? "failed",
      activeSource: (latest?.active_source as string | null) ?? null,
      sourceRole: (latest?.source_role as FeedHealth["sourceRole"]) ?? null,
      lastRunAt: (latest?.ran_at as string | undefined) ?? null,
      lastSuccessAt: (lastSuccess?.ran_at as string | undefined) ?? null,
    };
  });
}
