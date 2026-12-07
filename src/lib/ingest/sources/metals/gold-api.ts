import { fetchJson } from "../../http";
import { internationalSpotRates } from "../../formulas";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * gold-api.com — free no-key spot feed for XAU/XAG in USD.
 * Verified 2026-12-04: GET /price/XAU → { price, updatedAt }.
 */

interface GoldApiPrice {
  price: number;
  updatedAt?: string;
  name?: string;
}

async function spot(symbol: "XAU" | "XAG"): Promise<number> {
  const data = await fetchJson<GoldApiPrice>(
    `https://api.gold-api.com/price/${symbol}`
  );
  if (typeof data.price !== "number" || !Number.isFinite(data.price)) {
    throw new Error(`gold-api returned invalid price for ${symbol}`);
  }
  return data.price;
}

/** gold_international primary: XAU USD/oz + USD/g. */
export const goldApiGoldIntl: SourceAdapter = {
  id: "gold-api-xau",
  role: "primary",
  sourceName: "gold-api.com",
  async fetchRates() {
    const xau = await spot("XAU");
    return internationalSpotRates({
      metal: "gold",
      symbol: "XAU_USD_OZ",
      gramSymbol: "XAU_USD_G",
      name: "Gold spot",
      usdPerOz: xau,
      sourceName: "gold-api.com",
    });
  },
};

/** silver job primary: XAG USD/oz + formula PKR silver. */
export const goldApiSilver: SourceAdapter = {
  id: "gold-api-xag",
  role: "primary",
  sourceName: "gold-api.com",
  async fetchRates(ctx) {
    const rates: NormalizedRate[] = [];
    const xag = await spot("XAG");
    rates.push(
      ...internationalSpotRates({
        metal: "silver",
        symbol: "XAG_USD_OZ",
        gramSymbol: null,
        name: "Silver spot",
        usdPerOz: xag,
        sourceName: "gold-api.com",
      })
    );
    if (ctx.usdPkrInterbank !== null) {
      const { pakistanMetalRatesFromSpot } = await import("../../formulas");
      rates.push(
        ...pakistanMetalRatesFromSpot({
          metal: "silver",
          usdPerOz: xag,
          usdPkr: ctx.usdPkrInterbank,
          sourceName: "gold-api.com × USD/PKR formula",
        })
      );
    }
    return rates;
  },
};
