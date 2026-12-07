/**
 * Unit, karat and PKR conversion helpers for the ingest pipeline.
 * Re-exports the shared constants and adds rate-building helpers.
 */

export {
  TOLA_G,
  TROY_OZ_G,
  usdPerOzToPerGram,
  pkr24kPerGramFromSpot,
  perTolaFrom24kGram,
  per10gFrom24kGram,
} from "@/lib/rates/formulas";

import {
  per10gFrom24kGram,
  perTolaFrom24kGram,
  pkr24kPerGramFromSpot,
  usdPerOzToPerGram,
} from "@/lib/rates/formulas";
import type { NormalizedRate } from "./types";

export const GOLD_KARATS = [24, 22, 21, 18] as const;

export interface SpotInputs {
  xauUsdPerOz: number;
  xagUsdPerOz: number | null;
  usdPkr: number;
}

function base(
  partial: Omit<NormalizedRate, "changeValue" | "changePercent" | "effectiveDate" | "isEstimated"> & {
    changeValue?: number | null;
    changePercent?: number | null;
    effectiveDate?: string | null;
    isEstimated?: boolean;
  }
): NormalizedRate {
  return {
    changeValue: partial.changeValue ?? null,
    changePercent: partial.changePercent ?? null,
    effectiveDate: partial.effectiveDate ?? null,
    isEstimated: partial.isEstimated ?? false,
    ...partial,
  };
}

/**
 * Build international spot rates (USD per oz + per gram) from a USD spot price.
 */
export function internationalSpotRates(opts: {
  metal: "gold" | "silver";
  symbol: string;
  gramSymbol: string | null;
  name: string;
  usdPerOz: number;
  changePercent?: number | null;
  sourceName: string;
}): NormalizedRate[] {
  const rates: NormalizedRate[] = [
    base({
      symbol: opts.symbol,
      name: opts.name,
      category: opts.metal,
      marketScope: "international",
      purityKarat: null,
      unit: "USD/oz",
      buyPrice: null,
      sellPrice: null,
      priceUsd: opts.usdPerOz,
      pricePkr: null,
      changePercent: opts.changePercent ?? null,
      sourceName: opts.sourceName,
    }),
  ];
  if (opts.gramSymbol) {
    rates.push(
      base({
        symbol: opts.gramSymbol,
        name: `${opts.name} per gram`,
        category: opts.metal,
        marketScope: "international",
        purityKarat: null,
        unit: "USD/g",
        buyPrice: null,
        sellPrice: null,
        priceUsd: usdPerOzToPerGram(opts.usdPerOz),
        pricePkr: null,
        changePercent: opts.changePercent ?? null,
        sourceName: opts.sourceName,
      })
    );
  }
  return rates;
}

/**
 * Build formula-derived Pakistan gold/silver rates from spot + USD/PKR.
 * All outputs are labelled estimated — they exclude local premiums,
 * duties and making charges.
 */
export function pakistanMetalRatesFromSpot(opts: {
  metal: "gold" | "silver";
  usdPerOz: number;
  usdPkr: number;
  changePercent?: number | null;
  sourceName: string;
}): NormalizedRate[] {
  const pkrPerGram = pkr24kPerGramFromSpot(opts.usdPerOz, opts.usdPkr);
  const rates: NormalizedRate[] = [];

  if (opts.metal === "gold") {
    for (const karat of GOLD_KARATS) {
      rates.push(
        base({
          symbol: `GOLD_${karat}K_TOLA`,
          name: `Gold ${karat}K per Tola`,
          category: "gold",
          marketScope: "sarafa",
          purityKarat: karat,
          unit: "PKR/tola",
          buyPrice: null,
          sellPrice: null,
          priceUsd: null,
          pricePkr: perTolaFrom24kGram(pkrPerGram, karat),
          changePercent: opts.changePercent ?? null,
          sourceName: opts.sourceName,
          isEstimated: true,
        }),
        base({
          symbol: `GOLD_${karat}K_10G`,
          name: `Gold ${karat}K per 10g`,
          category: "gold",
          marketScope: "sarafa",
          purityKarat: karat,
          unit: "PKR/10g",
          buyPrice: null,
          sellPrice: null,
          priceUsd: null,
          pricePkr: per10gFrom24kGram(pkrPerGram, karat),
          changePercent: opts.changePercent ?? null,
          sourceName: opts.sourceName,
          isEstimated: true,
        })
      );
    }
  } else {
    rates.push(
      base({
        symbol: "SILVER_TOLA",
        name: "Silver per Tola",
        category: "silver",
        marketScope: "sarafa",
        purityKarat: null,
        unit: "PKR/tola",
        buyPrice: null,
        sellPrice: null,
        priceUsd: null,
        pricePkr: perTolaFrom24kGram(pkrPerGram, 24),
        changePercent: opts.changePercent ?? null,
        sourceName: opts.sourceName,
        isEstimated: true,
      }),
      base({
        symbol: "SILVER_10G",
        name: "Silver per 10g",
        category: "silver",
        marketScope: "sarafa",
        purityKarat: null,
        unit: "PKR/10g",
        buyPrice: null,
        sellPrice: null,
        priceUsd: null,
        pricePkr: per10gFrom24kGram(pkrPerGram, 24),
        changePercent: opts.changePercent ?? null,
        sourceName: opts.sourceName,
        isEstimated: true,
      })
    );
  }
  return rates;
}

/** PKR price for crypto: USD price × latest USD/PKR interbank. */
export function cryptoPkr(usd: number, usdPkr: number | null): number | null {
  return usdPkr !== null && usdPkr > 0 ? usd * usdPkr : null;
}
