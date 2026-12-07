import { fetchJson } from "../../http";
import { cryptoPkr } from "../../formulas";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * Kraken public API — crypto fallback.
 * Verified reachable 2026-12-07. Binance is geo-blocked on several cloud
 * egress regions (HTTP 451), so Kraken is the reliable fallback.
 *
 * Response shape: { error: [], result: { PAIR: { c: [lastPrice, vol],
 * o: "openPrice", ... } } }. 24h change is derived from open → last.
 */

interface KrakenTicker {
  c?: [string, string, string];
  o?: string;
}
interface KrakenResponse {
  error?: string[];
  result?: Record<string, KrakenTicker>;
}

const PAIRS: { kraken: string; symbol: string; name: string }[] = [
  { kraken: "XBTUSD", symbol: "BTC", name: "Bitcoin" },
  { kraken: "ETHUSD", symbol: "ETH", name: "Ethereum" },
  { kraken: "USDTZUSD", symbol: "USDT", name: "Tether" },
];

export const krakenCrypto: SourceAdapter = {
  id: "kraken",
  role: "fallback",
  sourceName: "Kraken public API",
  async fetchRates(ctx): Promise<NormalizedRate[]> {
    const pairParam = PAIRS.map((p) => p.kraken).join(",");
    const data = await fetchJson<KrakenResponse>(
      `https://api.kraken.com/0/public/Ticker?pair=${pairParam}`
    );
    if (data.error && data.error.length > 0) {
      throw new Error(`kraken: ${data.error.join("; ")}`);
    }
    const result = data.result ?? {};

    return PAIRS.map((pair) => {
      const t = result[pair.kraken];
      const usd = t?.c ? Number(t.c[0]) : NaN;
      const open = t?.o ? Number(t.o) : NaN;
      if (!Number.isFinite(usd) || usd <= 0) {
        throw new Error(`kraken: missing price for ${pair.kraken}`);
      }
      const changePercent =
        Number.isFinite(open) && open > 0
          ? ((usd - open) / open) * 100
          : null;
      return {
        symbol: pair.symbol,
        name: pair.name,
        category: "crypto" as const,
        marketScope: "international" as const,
        purityKarat: null,
        unit: "USD",
        buyPrice: null,
        sellPrice: null,
        priceUsd: usd,
        pricePkr: cryptoPkr(usd, ctx.usdPkrInterbank),
        changeValue: null,
        changePercent,
        sourceName: "Kraken public API",
        isEstimated: false,
        effectiveDate: null,
      };
    });
  },
};
