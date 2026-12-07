/**
 * Backfill 30 days of real history into rate_history.
 *
 * Sources that provide history:
 *   - CoinGecko /coins/{id}/market_chart (BTC, ETH, USDT→BTC proxy skip)
 *   - fawazahmed0 currency-api dated snapshots (USD→PKR and crosses)
 *
 * Metals spot, PSX and fuel have no free history endpoint — those charts
 * show "Collecting data since …" until live sync accumulates points.
 *
 * Run:  npx tsx scripts/backfill.ts
 * Env:  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

import { getSupabase } from "../src/lib/db/supabase";

const DAY_MS = 24 * 60 * 60 * 1000;

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

interface HistoryPoint {
  recordedAt: string;
  priceUsd: number | null;
  pricePkr: number | null;
}

/** CoinGecko market_chart → daily-ish USD points. */
async function coingeckoHistory(
  coinId: string,
  days = 30
): Promise<HistoryPoint[]> {
  const data = (await fetchJson(
    `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`
  )) as { prices?: [number, number][] };
  return (data.prices ?? []).map(([ts, price]) => ({
    recordedAt: new Date(ts).toISOString(),
    priceUsd: price,
    pricePkr: null,
  }));
}

/** fawazahmed0 dated currency snapshots → PKR points per currency. */
async function fawazHistory(
  code: string, // e.g. "EUR" — USD is the base
  days = 30
): Promise<HistoryPoint[]> {
  const points: HistoryPoint[] = [];
  const now = Date.now();
  for (let i = days; i >= 1; i--) {
    const d = new Date(now - i * DAY_MS);
    const date = d.toISOString().slice(0, 10);
    try {
      const data = (await fetchJson(
        `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.json`
      )) as { usd?: Record<string, number> };
      const usdToQuote = data.usd?.[code.toLowerCase()];
      const pkr = data.usd?.pkr;
      if (typeof usdToQuote === "number" && typeof pkr === "number") {
        points.push({
          recordedAt: new Date(`${date}T12:00:00Z`).toISOString(),
          priceUsd: null,
          // PKR per 1 unit of `code` = PKR-per-USD / quote-per-USD
          pricePkr: pkr / usdToQuote,
        });
      }
    } catch {
      // Weekends/holidays may lack snapshots — skip silently.
    }
    await new Promise((r) => setTimeout(r, 250)); // be polite to jsDelivr
  }
  return points;
}

async function rateIdFor(symbol: string, scope: string): Promise<string | null> {
  const sb = getSupabase();
  const { data } = await sb
    .from("latest_rates")
    .select("id")
    .eq("symbol", symbol)
    .eq("market_scope", scope)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

async function insertPoints(
  rateId: string,
  points: HistoryPoint[]
): Promise<number> {
  if (points.length === 0) return 0;
  const sb = getSupabase();
  const rows = points.map((p) => ({
    rate_id: rateId,
    price_usd: p.priceUsd,
    price_pkr: p.pricePkr,
    recorded_at: p.recordedAt,
  }));
  // Insert in chunks to stay under payload limits.
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from("rate_history").insert(rows.slice(i, i + 500));
    if (error) throw new Error(error.message);
    inserted += Math.min(500, rows.length - i);
  }
  return inserted;
}

async function main() {
  const jobs: { symbol: string; scope: string; load: () => Promise<HistoryPoint[]> }[] = [
    { symbol: "BTC", scope: "international", load: () => coingeckoHistory("bitcoin") },
    { symbol: "ETH", scope: "international", load: () => coingeckoHistory("ethereum") },
    { symbol: "USD_PKR", scope: "pakistan_interbank", load: () => fawazHistory("USD") },
    { symbol: "EUR_PKR", scope: "pakistan_interbank", load: () => fawazHistory("EUR") },
    { symbol: "GBP_PKR", scope: "pakistan_interbank", load: () => fawazHistory("GBP") },
    { symbol: "SAR_PKR", scope: "pakistan_interbank", load: () => fawazHistory("SAR") },
    { symbol: "AED_PKR", scope: "pakistan_interbank", load: () => fawazHistory("AED") },
  ];

  for (const job of jobs) {
    const rateId = await rateIdFor(job.symbol, job.scope);
    if (!rateId) {
      console.log(`skip ${job.symbol}|${job.scope} — no latest_rates row yet`);
      continue;
    }
    try {
      const points = await job.load();
      const n = await insertPoints(rateId, points);
      console.log(`${job.symbol}|${job.scope}: inserted ${n} history points`);
    } catch (e) {
      console.error(`${job.symbol}|${job.scope}: backfill failed —`, e);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
