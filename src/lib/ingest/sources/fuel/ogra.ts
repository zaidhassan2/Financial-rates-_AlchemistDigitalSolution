import { load } from "cheerio";
import { fetchBuffer, fetchText } from "../../http";
import { loadFuelConfig } from "./static-config";
import type { NormalizedRate, SourceAdapter } from "../../types";

/**
 * OGRA notified petroleum prices — fully automatic.
 *
 * OGRA publishes each price revision as a PDF on
 * https://ogra.org.pk/price-publications ("Daily Fuel Prices"). The newest
 * listing is scraped, its PDF downloaded and the notified pump prices
 * parsed out. Verified 2026-12-07: latest PDF effective Dec 05 2026 gives
 * Petrol 313.00 and Diesel (HSD) 341.00 RS/LTR.
 *
 * The PDF covers only Petrol and HSD. Kerosene and Light Diesel keep the
 * static config values (labelled static with their own effective_date).
 */

const LIST_URL = "https://ogra.org.pk/price-publications";
const SOURCE = "OGRA notified prices";

const MONTHS: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

export interface OgPdfPrices {
  petrol: number;
  hsd: number;
  effectiveDate: string | null;
}

/** "December 05, 2026" / "December 05,2026" → "2026-12-05" */
export function parseLongDate(text: string | undefined): string | null {
  if (!text) return null;
  const m = text.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (!m) return null;
  const month = MONTHS[(m[1] ?? "").toLowerCase()];
  const day = Number(m[2]);
  const year = Number(m[3]);
  if (month === undefined || !Number.isFinite(day) || !Number.isFinite(year)) {
    return null;
  }
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Extract notified prices from the PDF's text layer. */
export function parseFuelPdfText(text: string): { petrol: number; hsd: number } | null {
  const petrolMatch = text.match(
    /Total Petrol Price[\s\S]*?Y=\(V\+W\+X\)\s+([\d,]+\.?\d*)/
  );
  const dieselMatch = text.match(
    /Total Diesel Price[\s\S]*?Z=\(W\+X\+Y\)\s+([\d,]+\.?\d*)/
  );
  const petrolRaw = petrolMatch?.[1];
  const dieselRaw = dieselMatch?.[1];
  const petrol = petrolRaw ? Number(petrolRaw.replace(/,/g, "")) : NaN;
  const hsd = dieselRaw ? Number(dieselRaw.replace(/,/g, "")) : NaN;
  if (!Number.isFinite(petrol) || petrol <= 0) return null;
  if (!Number.isFinite(hsd) || hsd <= 0) return null;
  return { petrol, hsd };
}

/** Find the newest publication's EN PDF link + effective date. */
export function parsePublicationList(html: string): {
  pdfUrl: string;
  effectiveDate: string | null;
} | null {
  const $ = load(html);
  const item = $(".download-list li").first();
  if (item.length === 0) return null;
  const title = item.find(".dowload-title p, .download-title").first().text();
  const href = item.find('a.download-pdf[href*="lang=en"]').first().attr("href");
  if (!href) return null;
  const dateMatch = title.match(/Effective Dated\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4})/i);
  return {
    pdfUrl: href,
    effectiveDate: parseLongDate(dateMatch?.[1]),
  };
}

async function extractPdfText(pdf: Buffer): Promise<string> {
  // Lazy import: pdf-parse/pdfjs is heavy and must never break module load
  // of the shared jobs registry on serverless runtimes.
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(pdf) });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

function fuelRate(
  symbol: string,
  name: string,
  price: number,
  effectiveDate: string | null,
  sourceName: string
): NormalizedRate {
  return {
    symbol,
    name,
    category: "fuel",
    marketScope: "pakistan_open",
    purityKarat: null,
    unit: "PKR/litre",
    buyPrice: null,
    sellPrice: null,
    priceUsd: null,
    pricePkr: price,
    changeValue: null,
    changePercent: null,
    sourceName,
    isEstimated: false,
    effectiveDate,
  };
}

export const ograFuel: SourceAdapter = {
  id: "ogra-pdf",
  role: "primary",
  sourceName: SOURCE,
  async fetchRates(): Promise<NormalizedRate[]> {
    const listHtml = await fetchText(LIST_URL);
    const pub = parsePublicationList(listHtml);
    if (!pub) throw new Error("OGRA: no price publication found");

    const pdf = await fetchBuffer(pub.pdfUrl);
    const text = await extractPdfText(pdf);
    const prices = parseFuelPdfText(text);
    if (!prices) throw new Error("OGRA: could not parse notified prices from PDF");

    const rates: NormalizedRate[] = [
      fuelRate("PETROL", "Petrol (Super)", prices.petrol, pub.effectiveDate, SOURCE),
      fuelRate("HSD", "High-Speed Diesel", prices.hsd, pub.effectiveDate, SOURCE),
    ];

    // Kerosene & Light Diesel are not in this publication — keep the
    // configured static values with their own effective date.
    const cfg = loadFuelConfig();
    for (const symbol of ["KEROSENE", "LDO"] as const) {
      const p = cfg.prices[symbol];
      if (p) {
        rates.push(
          fuelRate(symbol, p.name, p.price_pkr, cfg.effective_date, cfg.source)
        );
      }
    }
    return rates;
  },
};
