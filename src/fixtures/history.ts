import type { History } from "@/lib/contract";
import { FIXTURE_GROUPED, FIXTURE_UPDATED_AT } from "./rates";

/**
 * SAMPLE DATA history fixtures. Deterministic seeded walks so the UI can
 * preview charts before the backend history endpoint exists.
 */

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SeriesConfig {
  /** Which price field carries the walked value. */
  field: "usd" | "pkr" | "both";
  /** Relative daily volatility. */
  vol: number;
  /** Decimals for rounding. */
  decimals: number;
  /** PKR-per-USD used when field === "both". */
  usdPkr?: number;
}

const SERIES_CONFIG: Record<string, SeriesConfig> = {
  XAU_USD_OZ: { field: "usd", vol: 0.006, decimals: 2 },
  GOLD_24K_TOLA: { field: "pkr", vol: 0.005, decimals: 0 },
  SILVER_TOLA: { field: "pkr", vol: 0.008, decimals: 0 },
  USD_PKR: { field: "pkr", vol: 0.0015, decimals: 2 },
  EUR_PKR: { field: "pkr", vol: 0.002, decimals: 2 },
  GBP_PKR: { field: "pkr", vol: 0.002, decimals: 2 },
  SAR_PKR: { field: "pkr", vol: 0.001, decimals: 2 },
  AED_PKR: { field: "pkr", vol: 0.001, decimals: 2 },
  PETROL: { field: "pkr", vol: 0.0, decimals: 2 },
  HSD: { field: "pkr", vol: 0.0, decimals: 2 },
  KEROSENE: { field: "pkr", vol: 0.0, decimals: 2 },
  LDO: { field: "pkr", vol: 0.0, decimals: 2 },
  BTC: { field: "both", vol: 0.025, decimals: 2, usdPkr: 278.45 },
  ETH: { field: "both", vol: 0.028, decimals: 2, usdPkr: 278.45 },
  USDT: { field: "both", vol: 0.0005, decimals: 4, usdPkr: 278.45 },
  KSE100: { field: "pkr", vol: 0.007, decimals: 0 },
};

function findBaseRate(symbol: string) {
  for (const group of Object.values(FIXTURE_GROUPED)) {
    for (const scope of ["international", "pakistan"] as const) {
      const hit = group[scope].find((r) => r.symbol === symbol);
      if (hit) return hit;
    }
  }
  // USD_PKR appears twice; prefer the interbank quote.
  const usd = FIXTURE_GROUPED.currency.pakistan.find(
    (r) => r.symbol === symbol && r.marketScope === "pakistan_interbank"
  );
  return usd ?? null;
}

function buildHistory(symbol: string, days: 7 | 30): History {
  const cfg = SERIES_CONFIG[symbol];
  const base = findBaseRate(symbol);
  const baseValue = base?.pricePkr ?? base?.priceUsd ?? null;

  const end = new Date(FIXTURE_UPDATED_AT);
  const rand = mulberry32(hashSeed(`${symbol}:${days}`));

  // Latest-first seeded walk, then reversed so points are chronological.
  const values: number[] = [];
  let current = baseValue ?? 0;
  for (let i = 0; i < days; i++) {
    values.push(current);
    if (cfg && cfg.vol > 0) {
      // Approximate normal noise from two uniforms.
      const u1 = Math.max(rand(), 1e-9);
      const u2 = rand();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      current = current / (1 + z * cfg.vol);
    }
  }
  values.reverse();

  const points = values.map((v, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - (days - 1 - i));
    const rounded = cfg ? Number(v.toFixed(cfg.decimals)) : v;
    const point: History["points"][number] = {
      recordedAt: d.toISOString(),
      priceUsd: null,
      pricePkr: null,
    };
    if (!cfg) return point;
    if (cfg.field === "usd") point.priceUsd = rounded;
    else if (cfg.field === "pkr") point.pricePkr = rounded;
    else {
      point.priceUsd = rounded;
      point.pricePkr = Number((rounded * (cfg.usdPkr ?? 1)).toFixed(2));
    }
    return point;
  });

  // Guarantee the final point equals the current rate exactly.
  const lastPoint = points.at(-1);
  if (base && lastPoint) {
    if (cfg?.field === "usd" || cfg?.field === "both") {
      lastPoint.priceUsd = base.priceUsd ?? lastPoint.priceUsd;
    }
    if (cfg?.field === "pkr" || cfg?.field === "both") {
      lastPoint.pricePkr = base.pricePkr ?? lastPoint.pricePkr;
    }
  }

  return {
    symbol,
    days,
    collectingSince: null,
    points,
  };
}

const cache = new Map<string, History>();

export function getFixtureHistory(
  symbol: string,
  days: 7 | 30
): History {
  const key = `${symbol}:${days}`;
  let h = cache.get(key);
  if (!h) {
    h = SERIES_CONFIG[symbol] ? buildHistory(symbol, days) : {
      symbol,
      days,
      collectingSince: null,
      points: [],
    };
    cache.set(key, h);
  }
  return h;
}

export const FIXTURE_HISTORY_SYMBOLS = Object.keys(SERIES_CONFIG);
