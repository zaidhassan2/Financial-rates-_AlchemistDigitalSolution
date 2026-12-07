import { fetchJson } from "../../http";
import { cryptoPkr } from "../../formulas";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * Binance public API — crypto fallback.
 * Verified reachable 2026-12-04 from dev machine; may be geo-blocked on
 * some hosting regions — CoinGecko remains primary.
 */

interface BinanceTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
}

const PAIRS: { binance: string; symbol: string; name: string }[] = [
  { binance: "BTCUSDT", symbol: "BTC", name: "Bitcoin" },
  { binance: "ETHUSDT", symbol: "ETH", name: "Ethereum" },
  { binance: "USDCUSDT", symbol: "USDT", name: "Tether" }, // closest USDT pair
];

export const binanceCrypto: SourceAdapter = {
  id: "binance",
  role: "fallback",
  sourceName: "Binance public API",
  async fetchRates(ctx): Promise<NormalizedRate[]> {
    const rates: NormalizedRate[] = [];
    for (const pair of PAIRS) {
      const data = await fetchJson<BinanceTicker>(
        `https://api.binance.com/api/v3/ticker/24hr?symbol=${pair.binance}`
      );
      const usd = Number(data.lastPrice);
      const change = Number(data.priceChangePercent);
      if (!Number.isFinite(usd) || usd <= 0) {
        throw new Error(`binance: invalid price for ${pair.binance}`);
      }
      rates.push({
        symbol: pair.symbol,
        name: pair.name,
        category: "crypto",
        marketScope: "international",
        purityKarat: null,
        unit: "USD",
        buyPrice: null,
        sellPrice: null,
        priceUsd: usd,
        pricePkr: cryptoPkr(usd, ctx.usdPkrInterbank),
        changeValue: null,
        changePercent: Number.isFinite(change) ? change : null,
        sourceName: "Binance public API",
        isEstimated: false,
        effectiveDate: null,
      });
    }
    return rates;
  },
};
