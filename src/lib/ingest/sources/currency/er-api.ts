import { fetchJson } from "../../http";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * open.er-api.com — free daily reference rates (USD base). Verified
 * 2026-12-04: returns ~160 currencies incl. PKR, EUR, GBP, SAR, AED.
 *
 * Fallback only: produces a single interbank reference rate per currency —
 * no buy/sell spread is invented. Open-market rows are simply absent.
 */

interface ErApiResponse {
  result: string;
  base_code: string;
  rates: Record<string, number>;
}

const CODES = ["PKR"] as const;
const USD_QUOTES = ["EUR", "GBP", "SAR", "AED"] as const;

export const erApiCurrency: SourceAdapter = {
  id: "open-er-api",
  role: "fallback",
  sourceName: "open.er-api.com",
  async fetchRates() {
    const data = await fetchJson<ErApiResponse>(
      "https://open.er-api.com/v6/latest/USD"
    );
    if (data.result !== "success" || !data.rates) {
      throw new Error("er-api: unsuccessful response");
    }
    const pkrPerUsd = data.rates.PKR;
    if (typeof pkrPerUsd !== "number" || pkrPerUsd <= 0) {
      throw new Error("er-api: missing PKR rate");
    }

    const rates: NormalizedRate[] = [];
    const push = (code: string, pkrPerUnit: number) => {
      rates.push({
        symbol: `${code}_PKR`,
        name: `${code}/PKR (interbank reference)`,
        category: "currency",
        marketScope: "pakistan_interbank",
        purityKarat: null,
        unit: "PKR",
        buyPrice: null,
        sellPrice: null,
        priceUsd: null,
        pricePkr: pkrPerUnit,
        changeValue: null,
        changePercent: null,
        sourceName: "open.er-api.com reference",
        isEstimated: true, // reference mid-rate, not a bank quote
        effectiveDate: null,
      });
    };

    push("USD", pkrPerUsd);
    for (const code of USD_QUOTES) {
      const perUsd = data.rates[code];
      if (typeof perUsd === "number" && perUsd > 0) {
        // rates[code] = units of `code` per 1 USD → PKR per 1 `code`.
        push(code, pkrPerUsd / perUsd);
      }
    }
    void CODES;
    return rates;
  },
};
