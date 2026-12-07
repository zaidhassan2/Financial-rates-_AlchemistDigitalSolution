import { fetchText } from "../../http";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * forex.pk bullion page — published Pakistan gold (sarafa-bazaar style)
 * rates. Verified 2026-12-07: "Gold Price for 10 Gram is PKR 369170",
 * "Per tola Gold rate in Pakistan as on Monday 7th of December 2026 is
 * PKR 430143".
 *
 * Only 24K is published; other karats are proportional (k/24), the same
 * convention local markets use.
 */

const URL = "https://www.forex.pk/bullion-rates-gold-xau-pkr.php";
const SOURCE = "forex.pk bullion rates";

const MONTHS: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

function parsePkr(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** "Monday 7th of December 2026" → "2026-12-07" */
export function parseEffectiveDate(text: string | undefined): string | null {
  if (!text) return null;
  const m = text.match(
    /(\d{1,2})(?:st|nd|rd|th)?\s+of\s+([A-Za-z]+)\s+(\d{4})/i
  );
  if (!m) return null;
  const day = Number(m[1]);
  const month = MONTHS[(m[2] ?? "").toLowerCase()];
  const year = Number(m[3]);
  if (month === undefined || !Number.isFinite(day) || !Number.isFinite(year)) {
    return null;
  }
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseBullionPage(html: string): {
  tola24: number;
  tenGram24: number;
  effectiveDate: string | null;
} | null {
  const tolaMatch = html.match(
    /Per tola Gold rate in Pakistan as on ([^<]*?) is PKR ([\d,]+)/i
  );
  const tenGMatch = html.match(
    /Gold\s+Price\s+for\s+10\s*Gram\s+is\s+PKR\s+([\d,]+)/i
  );
  const tola24 = tolaMatch ? parsePkr(tolaMatch[2]) : null;
  const tenGram24 = tenGMatch ? parsePkr(tenGMatch[1]) : null;
  if (tola24 === null && tenGram24 === null) return null;
  const effectiveDate = tolaMatch
    ? parseEffectiveDate(tolaMatch[1])
    : parseEffectiveDate(html);
  return {
    tola24: tola24 ?? (tenGram24 !== null ? (tenGram24 / 10) * 11.664 : 0),
    tenGram24: tenGram24 ?? (tola24 !== null ? (tola24 / 11.664) * 10 : 0),
    effectiveDate,
  };
}

export const forexPkGoldSarafa: SourceAdapter = {
  id: "forex-pk-gold",
  role: "primary",
  sourceName: SOURCE,
  async fetchRates() {
    const html = await fetchText(URL);
    const parsed = parseBullionPage(html);
    if (!parsed) throw new Error("forex.pk: gold rates not found in page");

    const rates: NormalizedRate[] = [];
    for (const karat of [24, 22, 21, 18] as const) {
      const factor = karat / 24;
      rates.push(
        {
          symbol: `GOLD_${karat}K_TOLA`,
          name: `Gold ${karat}K per Tola`,
          category: "gold",
          marketScope: "sarafa",
          purityKarat: karat,
          unit: "PKR/tola",
          buyPrice: null,
          sellPrice: null,
          priceUsd: null,
          pricePkr: parsed.tola24 * factor,
          changeValue: null,
          changePercent: null,
          sourceName: SOURCE,
          isEstimated: false,
          effectiveDate: parsed.effectiveDate,
        },
        {
          symbol: `GOLD_${karat}K_10G`,
          name: `Gold ${karat}K per 10g`,
          category: "gold",
          marketScope: "sarafa",
          purityKarat: karat,
          unit: "PKR/10g",
          buyPrice: null,
          sellPrice: null,
          priceUsd: null,
          pricePkr: parsed.tenGram24 * factor,
          changeValue: null,
          changePercent: null,
          sourceName: SOURCE,
          isEstimated: false,
          effectiveDate: parsed.effectiveDate,
        }
      );
    }
    return rates;
  },
};
