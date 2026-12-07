import { load } from "cheerio";
import { fetchText } from "../../http";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * forex.com.pk — publishes open-market and interbank PKR tables daily
 * (~7:55 AM PKT). Verified 2026-12-04.
 *   Open market: https://www.forex.com.pk/  (Buying / Selling columns)
 *   Interbank:   https://www.forex.com.pk/inter_bank_rates.asp
 * Rows are <tr> with name td + two numeric tds.
 */

const OPEN_URL = "https://www.forex.com.pk/";
const INTERBANK_URL = "https://www.forex.com.pk/inter_bank_rates.asp";
const SOURCE = "forex.com.pk";

const NAME_TO_CODE: Record<string, string> = {
  "us dollar": "USD",
  "u.s. dollar": "USD",
  "usd": "USD",
  euro: "EUR",
  "uk pound sterling": "GBP",
  "pound sterling": "GBP",
  "saudi riyal": "SAR",
  "saudi arabia riyal": "SAR",
  "u.a.e dirham": "AED",
  "uae dirham": "AED",
  dirham: "AED",
};

export interface ParsedRow {
  code: string;
  buy: number;
  sell: number;
}

export function parseRateTable(html: string): ParsedRow[] {
  const $ = load(html);
  const rows: ParsedRow[] = [];
  $("tr").each((_, tr) => {
    const tds = $(tr).find("td");
    if (tds.length < 3) return;
    const name = $(tds[0])
      .text()
      .replace(/\u00a0/g, " ")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
    const nums = tds
      .slice(1)
      .map((_, td) => {
        const t = $(td).text().replace(/,/g, "").trim();
        const n = Number(t);
        return Number.isFinite(n) && n > 0 ? n : null;
      })
      .get()
      .filter((n): n is number => n !== null);
    if (nums.length < 2) return;
    const code = NAME_TO_CODE[name];
    if (!code) return;
    const buy = nums[0];
    const sell = nums[nums.length - 1];
    if (buy === undefined || sell === undefined) return;
    rows.push({ code, buy, sell });
  });
  return rows;
}

function toRates(
  rows: ParsedRow[],
  scope: "pakistan_interbank" | "pakistan_open"
): NormalizedRate[] {
  return rows.map((r) => ({
    symbol: `${r.code}_PKR`,
    name: `${r.code}/PKR ${scope === "pakistan_open" ? "(open market)" : "(interbank)"}`,
    category: "currency",
    marketScope: scope,
    purityKarat: null,
    unit: "PKR",
    buyPrice: r.buy,
    sellPrice: r.sell,
    priceUsd: null,
    pricePkr: r.sell,
    changeValue: null,
    changePercent: null,
    sourceName: scope === "pakistan_open" ? `${SOURCE} open market` : `${SOURCE} interbank`,
    isEstimated: false,
    effectiveDate: null,
  }));
}

export const forexComPkCurrency: SourceAdapter = {
  id: "forex-com-pk",
  role: "primary",
  sourceName: SOURCE,
  async fetchRates() {
    const [openHtml, interbankHtml] = await Promise.all([
      fetchText(OPEN_URL),
      fetchText(INTERBANK_URL),
    ]);
    const rates = [
      ...toRates(parseRateTable(interbankHtml), "pakistan_interbank"),
      ...toRates(parseRateTable(openHtml), "pakistan_open"),
    ];
    // Require at least USD in both scopes — a partial table means the page
    // layout changed and we should not trust the parse.
    const hasUsdBoth =
      rates.some(
        (r) => r.symbol === "USD_PKR" && r.marketScope === "pakistan_interbank"
      ) &&
      rates.some(
        (r) => r.symbol === "USD_PKR" && r.marketScope === "pakistan_open"
      );
    if (!hasUsdBoth) {
      throw new Error("forex.com.pk: USD rate missing in open or interbank table");
    }
    return rates;
  },
};
