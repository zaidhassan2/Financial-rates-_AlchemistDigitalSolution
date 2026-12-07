import { fetchJson } from "../../http";
import { cryptoPkr } from "../../formulas";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * CoinGecko public API — primary crypto source.
 * Verified 2026-12-04: simple/price returns usd + usd_24h_change.
 */

interface CoingeckoResponse {
  [id: string]: { usd?: number; usd_24h_change?: number };
}

const COINS: { id: string; symbol: string; name: string }[] = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "tether", symbol: "USDT", name: "Tether" },
];

export const coingeckoCrypto: SourceAdapter = {
  id: "coingecko",
  role: "primary",
  sourceName: "CoinGecko Public API",
  async fetchRates(ctx): Promise<NormalizedRate[]> {
    const ids = COINS.map((c) => c.id).join(",");
    const data = await fetchJson<CoingeckoResponse>(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
    );
    return COINS.map((coin) => {
      const d = data[coin.id];
      const usd = d?.usd;
      if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) {
        throw new Error(`coingecko: missing price for ${coin.id}`);
      }
      const change = d?.usd_24h_change;
      return {
        symbol: coin.symbol,
        name: coin.name,
        category: "crypto" as const,
        marketScope: "international" as const,
        purityKarat: null,
        unit: "USD",
        buyPrice: null,
        sellPrice: null,
        priceUsd: usd,
        pricePkr: cryptoPkr(usd, ctx.usdPkrInterbank),
        changeValue: null,
        changePercent:
          typeof change === "number" && Number.isFinite(change) ? change : null,
        sourceName: "CoinGecko Public API",
        isEstimated: false,
        effectiveDate: null,
      };
    });
  },
};
