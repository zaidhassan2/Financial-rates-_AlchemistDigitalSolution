import type { TickerItem } from "@/lib/contract";
import { directionFromChange } from "@/lib/rates/format";
import { FIXTURE_GROUPED, FIXTURE_UPDATED_AT } from "./rates";

/**
 * SAMPLE DATA ticker fixtures (contract shape: numeric value + unit).
 */

function findRate(symbol: string, scope?: string) {
  for (const group of Object.values(FIXTURE_GROUPED)) {
    for (const arr of [group.international, group.pakistan]) {
      const hit = arr.find(
        (r) => r.symbol === symbol && (!scope || r.marketScope === scope)
      );
      if (hit) return hit;
    }
  }
  return null;
}

function tickerItem(
  symbol: string,
  label: string,
  scope: string | undefined,
  pick: "priceUsd" | "pricePkr",
  unit: string
): TickerItem {
  const r = findRate(symbol, scope);
  const raw = r ? r[pick] : null;
  return {
    symbol,
    label,
    value: raw === null ? null : Number(raw),
    unit,
    changePercent: r?.changePercent ?? null,
    direction: directionFromChange(r?.changePercent ?? null),
    isEstimated: r?.status === "estimated",
    updatedAt: r?.updatedAt ?? FIXTURE_UPDATED_AT,
  };
}

export const FIXTURE_TICKER: TickerItem[] = [
  tickerItem("XAU_USD_OZ", "Gold $/oz", "international", "priceUsd", "USD/oz"),
  tickerItem("GOLD_24K_TOLA", "Gold 24K/Tola", "sarafa", "pricePkr", "PKR/tola"),
  tickerItem("USD_PKR", "USD/PKR", "pakistan_interbank", "pricePkr", "PKR"),
  tickerItem("PETROL", "Petrol/L", "pakistan_open", "pricePkr", "PKR/L"),
  tickerItem("BTC", "BTC", "international", "priceUsd", "USD"),
  tickerItem("KSE100", "KSE-100", "pakistan_open", "pricePkr", "pts"),
];
