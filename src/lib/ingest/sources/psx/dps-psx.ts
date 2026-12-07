import { load } from "cheerio";
import { fetchText, fetchJson } from "../../http";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * dps.psx.com.pk — official PSX data portal, no key.
 *
 * The JSON endpoints (/timeseries/eod, /market-watch) rotate broken nodes
 * and frequently 404. The /indices page is server-rendered and reliably
 * contains the KSE-100 row, so it is the primary parse target; the EOD
 * JSON endpoint is kept as an in-adapter fallback.
 *
 * /indices table columns: Index | High | Low | Current | Change | %Change
 */

const BASE = "https://dps.psx.com.pk";
const SOURCE = "dps.psx.com.pk";

export interface KseQuote {
  current: number;
  change: number | null;
  changePercent: number | null;
}

/** Parse the server-rendered /indices page for the KSE100 row. */
export function parseIndicesPage(html: string): KseQuote | null {
  const $ = load(html);
  const cells = $('a[data-code="KSE100"]')
    .closest("tr")
    .find("td[data-order]")
    .map((_, td) => Number($(td).attr("data-order")))
    .get()
    .filter((n) => Number.isFinite(n));
  // [High, Low, Current, Change, %Change]
  if (cells.length < 5) return null;
  const [, , current, change, changePercent] = cells;
  if (current === undefined || current <= 0) return null;
  return {
    current,
    change: change ?? null,
    changePercent: changePercent ?? null,
  };
}

interface EodPoint {
  close: number;
  ts?: number | string;
}

/** Tolerant parser for the EOD feed: accepts arrays or objects. */
export function parseEodSeries(data: unknown): EodPoint[] {
  const points: EodPoint[] = [];
  const push = (v: unknown) => {
    if (Array.isArray(v)) {
      // Rows look like [timestamp|date, close, volume, open]. The close is
      // the first numeric element at index >= 1.
      for (let i = 1; i < v.length; i++) {
        const x = v[i];
        if (typeof x === "number" && Number.isFinite(x) && x > 0) {
          points.push({ close: x, ts: v[0] as number | string | undefined });
          return;
        }
      }
    } else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const close = Number(o.close ?? o.value ?? o.price ?? o["1"]);
      if (Number.isFinite(close) && close > 0) {
        points.push({
          close,
          ts: (o.timestamp ?? o.date ?? o.t) as number | string | undefined,
        });
      }
    }
  };
  if (Array.isArray(data)) data.forEach(push);
  else if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    for (const key of ["data", "series", "points", "result", "values"]) {
      if (Array.isArray(o[key])) {
        (o[key] as unknown[]).forEach(push);
        break;
      }
    }
  }
  return points;
}

async function fetchKseQuote(): Promise<KseQuote> {
  // 1) Server-rendered indices page (most reliable).
  try {
    const html = await fetchText(`${BASE}/indices`);
    const quote = parseIndicesPage(html);
    if (quote) return quote;
  } catch {
    // fall through to EOD endpoint
  }

  // 2) EOD JSON endpoint.
  const data = await fetchJson<unknown>(`${BASE}/timeseries/eod/KSE100`);
  const points = parseEodSeries(data);
  const latest = points.at(-1);
  if (!latest) throw new Error("dps.psx.com.pk: no KSE100 data parsed");
  const prev = points.length > 1 ? points.at(-2) : null;
  const change = prev ? latest.close - prev.close : null;
  return {
    current: latest.close,
    change,
    changePercent:
      prev && prev.close > 0 ? ((change ?? 0) / prev.close) * 100 : null,
  };
}

export const psxKse100: SourceAdapter = {
  id: "dps-psx",
  role: "primary",
  sourceName: SOURCE,
  async fetchRates(): Promise<NormalizedRate[]> {
    const quote = await fetchKseQuote();
    return [
      {
        symbol: "KSE100",
        name: "KSE-100 Index",
        category: "psx",
        marketScope: "pakistan_open",
        purityKarat: null,
        unit: "pts",
        buyPrice: null,
        sellPrice: null,
        priceUsd: null,
        pricePkr: quote.current,
        // Source-published daily change wins (run-job keeps it).
        changeValue: quote.change,
        changePercent: quote.changePercent,
        sourceName: SOURCE,
        isEstimated: false,
        effectiveDate: null,
      },
    ];
  },
};
