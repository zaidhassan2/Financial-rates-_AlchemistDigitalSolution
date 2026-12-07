import { fetchJson } from "../../http";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * dps.psx.com.pk — official PSX data portal, no key.
 *
 * KNOWN ISSUE (verified 2026-12-04): the zone rotates nodes and some return
 * 404 for every data route while serving the site fine; others return 503
 * maintenance. The adapter tries the documented endpoints and lets the
 * runner keep the last good value (shown as stale) when all fail.
 *
 * Endpoints (per psx-dps project docs):
 *   GET /timeseries/eod/KSE100  → daily bars for the index
 *   GET /market-watch           → live board snapshot
 */

const BASE = "https://dps.psx.com.pk";
const SOURCE = "dps.psx.com.pk";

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

async function fetchKse100Eod(): Promise<EodPoint[]> {
  const data = await fetchJson<unknown>(`${BASE}/timeseries/eod/KSE100`);
  return parseEodSeries(data);
}

export const psxKse100: SourceAdapter = {
  id: "dps-psx",
  role: "primary",
  sourceName: SOURCE,
  async fetchRates(): Promise<NormalizedRate[]> {
    const points = await fetchKse100Eod();
    const latest = points.at(-1);
    if (!latest) {
      throw new Error("dps.psx.com.pk: no KSE100 points parsed");
    }
    const prev = points.length > 1 ? points.at(-2) : null;
    const changeValue = prev ? latest.close - prev.close : null;
    const changePercent =
      prev && prev.close > 0
        ? (changeValue! / prev.close) * 100
        : null;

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
        pricePkr: latest.close,
        changeValue,
        changePercent,
        sourceName: SOURCE,
        isEstimated: false,
        effectiveDate: null,
      },
    ];
  },
};
