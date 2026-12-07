import { fetchJson } from "../../http";
import { pakistanMetalRatesFromSpot } from "../../formulas";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * Formula fallback for gold_sarafa: international spot × USD/PKR interbank.
 * Output is always labelled estimated — excludes local premiums, duties and
 * making charges.
 */

const GOLD_API = "https://api.gold-api.com/price/XAU";

export const formulaGoldSarafa: SourceAdapter = {
  id: "formula-spot-pkr",
  role: "fallback",
  sourceName: "Spot × USD/PKR formula",
  async fetchRates(ctx): Promise<NormalizedRate[]> {
    if (ctx.usdPkrInterbank === null) {
      throw new Error("formula fallback needs USD/PKR interbank rate");
    }
    const data = await fetchJson<{ price?: number }>(GOLD_API);
    const xau = data.price;
    if (typeof xau !== "number" || !Number.isFinite(xau) || xau <= 0) {
      throw new Error("gold-api returned invalid XAU price");
    }
    return pakistanMetalRatesFromSpot({
      metal: "gold",
      usdPerOz: xau,
      usdPkr: ctx.usdPkrInterbank,
      sourceName: "gold-api.com × USD/PKR formula",
    });
  },
};
