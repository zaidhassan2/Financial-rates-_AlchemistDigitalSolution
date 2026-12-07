import { fetchJson } from "../../http";
import { internationalSpotRates } from "../../formulas";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * Swissquote public BBO feed — no-key fallback for XAU/XAG.
 * Verified 2026-12-04: returns spread-profile arrays; we take the mid of
 * the first (tightest) profile's bid/ask.
 */

interface SqProfile {
  bid: number;
  ask: number;
}
interface SqEntry {
  spreadProfilePrices: SqProfile[];
}

async function midPrice(instrument: "XAU" | "XAG"): Promise<number> {
  const data = await fetchJson<SqEntry[]>(
    `https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/${instrument}/USD`
  );
  // Entries are per venue/profile set; use the first entry's first profile.
  const profiles = data?.[0]?.spreadProfilePrices;
  if (!Array.isArray(profiles) || profiles.length === 0) {
    throw new Error(`swissquote: no profiles for ${instrument}`);
  }
  const profile = profiles[0];
  if (!profile) throw new Error(`swissquote: empty profile for ${instrument}`);
  const { bid, ask } = profile;
  if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0 || ask <= 0) {
    throw new Error(`swissquote: invalid quote for ${instrument}`);
  }
  return (bid + ask) / 2;
}

export const swissquoteGoldIntl: SourceAdapter = {
  id: "swissquote-xau",
  role: "fallback",
  sourceName: "Swissquote public feed",
  async fetchRates(): Promise<NormalizedRate[]> {
    const xau = await midPrice("XAU");
    return internationalSpotRates({
      metal: "gold",
      symbol: "XAU_USD_OZ",
      gramSymbol: "XAU_USD_G",
      name: "Gold spot",
      usdPerOz: xau,
      sourceName: "Swissquote public feed",
    });
  },
};

export const swissquoteSilver: SourceAdapter = {
  id: "swissquote-xag",
  role: "fallback",
  sourceName: "Swissquote public feed",
  async fetchRates(ctx): Promise<NormalizedRate[]> {
    const rates: NormalizedRate[] = [];
    const xag = await midPrice("XAG");
    rates.push(
      ...internationalSpotRates({
        metal: "silver",
        symbol: "XAG_USD_OZ",
        gramSymbol: null,
        name: "Silver spot",
        usdPerOz: xag,
        sourceName: "Swissquote public feed",
      })
    );
    if (ctx.usdPkrInterbank !== null) {
      const { pakistanMetalRatesFromSpot } = await import("../../formulas");
      rates.push(
        ...pakistanMetalRatesFromSpot({
          metal: "silver",
          usdPerOz: xag,
          usdPkr: ctx.usdPkrInterbank,
          sourceName: "Swissquote public feed × USD/PKR formula",
        })
      );
    }
    return rates;
  },
};
