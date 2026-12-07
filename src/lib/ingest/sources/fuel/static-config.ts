import { readFileSync } from "node:fs";
import path from "node:path";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * Static fuel schedule from config/fuel-fallback.json. OGRA publishes
 * revisions as notifications, not an API — values are labelled static with
 * their effective_date.
 */

interface FuelConfig {
  source: string;
  sourceUrl?: string;
  effective_date: string;
  prices: Record<string, { name: string; price_pkr: number }>;
}

export function loadFuelConfig(): FuelConfig {
  const p = path.join(process.cwd(), "config", "fuel-fallback.json");
  const raw = readFileSync(p, "utf8");
  const cfg = JSON.parse(raw) as FuelConfig;
  if (!cfg.effective_date || !cfg.prices) {
    throw new Error("fuel-fallback.json missing effective_date or prices");
  }
  return cfg;
}

export const staticFuel: SourceAdapter = {
  id: "fuel-static-config",
  role: "primary",
  sourceName: "Static fuel schedule",
  async fetchRates(): Promise<NormalizedRate[]> {
    const cfg = loadFuelConfig();
    return Object.entries(cfg.prices).map(([symbol, p]) => ({
      symbol,
      name: p.name,
      category: "fuel" as const,
      marketScope: "pakistan_open" as const,
      purityKarat: null,
      unit: "PKR/litre",
      buyPrice: null,
      sellPrice: null,
      priceUsd: null,
      pricePkr: p.price_pkr,
      changeValue: null,
      changePercent: null,
      sourceName: cfg.source,
      isEstimated: false,
      effectiveDate: cfg.effective_date,
    }));
  },
};
