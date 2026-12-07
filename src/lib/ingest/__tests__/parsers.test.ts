import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseBullionPage, parseEffectiveDate } from "../sources/metals/forex-pk";
import { parseRateTable } from "../sources/currency/forex-com-pk";
import { parseIndicesPage, parseEodSeries } from "../sources/psx/dps-psx";
import { parseFuelPdfText, parseLongDate, parsePublicationList } from "../sources/fuel/ogra";

function fixture(name: string): string {
  return readFileSync(path.join(process.cwd(), "tests/fixtures", name), "utf8");
}

describe("forex.pk bullion parser", () => {
  it("extracts 24K tola, 10g and effective date", () => {
    const html = fixture("forex-pk-gold.html");
    const parsed = parseBullionPage(html);
    expect(parsed).not.toBeNull();
    expect(parsed!.tola24).toBe(430143);
    expect(parsed!.tenGram24).toBe(369170);
    expect(parsed!.effectiveDate).toBe("2026-12-07");
  });

  it("parses effective date formats", () => {
    expect(parseEffectiveDate("Monday 7th of December 2026")).toBe("2026-12-07");
    expect(parseEffectiveDate("1st of January 2027")).toBe("2027-01-01");
    expect(parseEffectiveDate("no date")).toBeNull();
    expect(parseEffectiveDate(undefined)).toBeNull();
  });

  it("returns null when rates are absent", () => {
    expect(parseBullionPage("<html>nothing here</html>")).toBeNull();
  });
});

describe("forex.com.pk rate table parser", () => {
  it("parses open market buy/sell rows", () => {
    const rows = parseRateTable(fixture("forex-com-pk-open.html"));
    const usd = rows.find((r) => r.code === "USD");
    expect(usd).toEqual({ code: "USD", buy: 277.5, sell: 280.5 });
    expect(rows.find((r) => r.code === "EUR")?.buy).toBe(298.5);
    expect(rows.find((r) => r.code === "GBP")?.sell).toBe(366.8);
    expect(rows.find((r) => r.code === "SAR")).toBeDefined();
    expect(rows.find((r) => r.code === "AED")).toBeDefined();
  });

  it("parses interbank rows", () => {
    const rows = parseRateTable(fixture("forex-com-pk-ib.html"));
    expect(rows.find((r) => r.code === "USD")).toEqual({
      code: "USD",
      buy: 276.25,
      sell: 276.75,
    });
  });

  it("ignores non-target currencies", () => {
    const rows = parseRateTable(
      "<table><tr><td>Thai Bhat</td><td>8.14</td><td>8.16</td></tr></table>"
    );
    expect(rows).toHaveLength(0);
  });
});

describe("PSX /indices page parser", () => {
  it("extracts KSE100 current, change and %change", () => {
    const html = fixture("psx-indices-row.html");
    const q = parseIndicesPage(html);
    expect(q).not.toBeNull();
    expect(q!.current).toBeCloseTo(171835.65, 2);
    expect(q!.change).toBeCloseTo(-1953.65, 1);
    expect(q!.changePercent).toBeCloseTo(-1.1241, 3);
  });

  it("does not confuse KSE100PR with KSE100", () => {
    const html = fixture("psx-indices-row.html") +
      '<tr><td><a data-code="KSE100PR">KSE100PR</a></td>' +
      '<td data-order="1">1</td><td data-order="2">2</td>' +
      '<td data-order="3">3</td><td data-order="4">4</td>' +
      '<td data-order="5">5</td></tr>';
    expect(parseIndicesPage(html)!.current).toBeCloseTo(171835.65, 2);
  });

  it("returns null when row missing", () => {
    expect(parseIndicesPage("<html>no table</html>")).toBeNull();
  });
});

describe("OGRA fuel parsers", () => {
  it("parses notified prices from real PDF text", () => {
    const text = fixture("ogra-fuel-pdf.txt");
    const prices = parseFuelPdfText(text);
    expect(prices).not.toBeNull();
    expect(prices!.petrol).toBe(313.0);
    expect(prices!.hsd).toBe(341.0);
  });

  it("finds latest publication link + effective date", () => {
    const html = fixture("ogra-price-publications.html");
    const pub = parsePublicationList(html);
    expect(pub).not.toBeNull();
    expect(pub!.pdfUrl).toContain("/download/18912");
    expect(pub!.effectiveDate).toBe("2026-12-05");
  });

  it("parses long-form dates", () => {
    expect(parseLongDate("December 05, 2026")).toBe("2026-12-05");
    expect(parseLongDate("1st of January 2027")).toBeNull(); // needs month-first format
    expect(parseLongDate(undefined)).toBeNull();
  });

  it("returns null on PDF text without prices", () => {
    expect(parseFuelPdfText("no prices here")).toBeNull();
  });
});

describe("PSX EOD parser", () => {
  it("parses [date, close, volume, open] rows", () => {
    const data = JSON.parse(fixture("psx-eod.json"));
    const points = parseEodSeries(data);
    expect(points).toHaveLength(3);
    expect(points.at(-1)?.close).toBe(101357);
    expect(points.at(-2)?.close).toBe(101100);
  });

  it("handles wrapped {data: [...]} shapes", () => {
    const points = parseEodSeries({ data: [["2026-12-03", 555, 1, 550]] });
    expect(points[0]?.close).toBe(555);
  });

  it("returns empty for garbage", () => {
    expect(parseEodSeries({ foo: "bar" })).toHaveLength(0);
    expect(parseEodSeries(null)).toHaveLength(0);
  });
});
