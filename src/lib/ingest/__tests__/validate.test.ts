import { describe, expect, it } from "vitest";
import { validateBatch, validateRate } from "../validate";
import type { NormalizedRate } from "../types";

function rate(partial: Partial<NormalizedRate> = {}): NormalizedRate {
  return {
    symbol: "XAU_USD_OZ",
    name: "Gold spot",
    category: "gold",
    marketScope: "international",
    purityKarat: null,
    unit: "USD/oz",
    buyPrice: null,
    sellPrice: null,
    priceUsd: 4000,
    pricePkr: null,
    changeValue: null,
    changePercent: null,
    sourceName: "test",
    isEstimated: false,
    effectiveDate: null,
    ...partial,
  };
}

describe("validateRate", () => {
  it("accepts a normal positive rate", () => {
    expect(validateRate(rate())).toBeNull();
  });

  it("rejects null/NaN/zero/negative prices", () => {
    expect(validateRate(rate({ priceUsd: null, pricePkr: null }))).toMatch(/no price/);
    expect(validateRate(rate({ priceUsd: NaN }))).toMatch(/not a positive/);
    expect(validateRate(rate({ priceUsd: 0 }))).toMatch(/not a positive/);
    expect(validateRate(rate({ priceUsd: -5 }))).toMatch(/not a positive/);
    expect(validateRate(rate({ pricePkr: Infinity }))).toMatch(/not a positive/);
  });

  it("rejects buy > sell", () => {
    expect(
      validateRate(rate({ priceUsd: null, buyPrice: 300, sellPrice: 200 }))
    ).toMatch(/buyPrice/);
    expect(
      validateRate(rate({ priceUsd: null, buyPrice: 200, sellPrice: 300 }))
    ).toBeNull();
  });

  it("rejects moves over 30% vs previous", () => {
    expect(validateRate(rate({ priceUsd: 6000 }), 4000)).toMatch(/30%/);
    expect(validateRate(rate({ priceUsd: 4100 }), 4000)).toBeNull();
    // Exactly 30% is allowed — only moves *over* 30% are rejected.
    expect(validateRate(rate({ priceUsd: 5200 }), 4000)).toBeNull();
    expect(validateRate(rate({ priceUsd: 5201 }), 4000)).toMatch(/30%/);
  });

  it("rejects missing required fields", () => {
    expect(validateRate(rate({ symbol: "" }))).toMatch(/symbol/);
    expect(validateRate(rate({ sourceName: "" }))).toMatch(/source/);
  });
});

describe("validateBatch", () => {
  it("drops invalid rates and duplicates, keeps valid", () => {
    const { accepted, issues } = validateBatch(
      [
        rate({ symbol: "A", priceUsd: 100 }),
        rate({ symbol: "A", priceUsd: 100, marketScope: "international" }), // dup
        rate({ symbol: "B", priceUsd: -1 }),
        rate({ symbol: "C", priceUsd: 50 }),
      ],
      () => null
    );
    expect(accepted.map((r) => r.symbol)).toEqual(["A", "C"]);
    expect(issues.length).toBe(2);
  });
});
