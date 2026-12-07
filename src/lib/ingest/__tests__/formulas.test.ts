import { describe, expect, it } from "vitest";
import {
  per10gFrom24kGram,
  perTolaFrom24kGram,
  pkr24kPerGramFromSpot,
  TOLA_G,
  TROY_OZ_G,
  usdPerOzToPerGram,
} from "@/lib/rates/formulas";
import { cryptoPkr, pakistanMetalRatesFromSpot } from "../formulas";

describe("unit conversions", () => {
  it("troy oz → gram", () => {
    expect(usdPerOzToPerGram(31.1034768)).toBeCloseTo(1, 6);
  });
  it("1 tola = 11.664 g", () => {
    expect(TOLA_G).toBe(11.664);
    expect(TROY_OZ_G).toBeCloseTo(31.1034768, 6);
  });
});

describe("karat conversions", () => {
  const pkr24kPerGram = 30000; // PKR per gram of 24K gold

  it("24K per tola = gram × 11.664", () => {
    expect(perTolaFrom24kGram(pkr24kPerGram, 24)).toBeCloseTo(
      30000 * 11.664,
      6
    );
  });

  it("22K is 22/24 of 24K", () => {
    const k24 = perTolaFrom24kGram(pkr24kPerGram, 24);
    const k22 = perTolaFrom24kGram(pkr24kPerGram, 22);
    expect(k22 / k24).toBeCloseTo(22 / 24, 6);
  });

  it("10g follows same karat ratio", () => {
    const g10_24 = per10gFrom24kGram(pkr24kPerGram, 24);
    const g10_18 = per10gFrom24kGram(pkr24kPerGram, 18);
    expect(g10_18 / g10_24).toBeCloseTo(18 / 24, 6);
    expect(g10_24).toBeCloseTo(30000 * 10, 6);
  });

  it("spot → PKR gram chain", () => {
    // $4000/oz, USD/PKR 250 → per gram = 4000/31.1034768*250
    const pkrG = pkr24kPerGramFromSpot(4000, 250);
    expect(pkrG).toBeCloseTo((4000 / TROY_OZ_G) * 250, 4);
  });
});

describe("pakistanMetalRatesFromSpot", () => {
  it("produces all karat tola+10g rows marked estimated", () => {
    const rates = pakistanMetalRatesFromSpot({
      metal: "gold",
      usdPerOz: 4000,
      usdPkr: 250,
      sourceName: "test formula",
    });
    expect(rates).toHaveLength(8); // 4 karats × 2 units
    expect(rates.every((r) => r.isEstimated)).toBe(true);
    expect(rates.every((r) => r.marketScope === "sarafa")).toBe(true);
    const k24tola = rates.find((r) => r.symbol === "GOLD_24K_TOLA");
    expect(k24tola?.pricePkr).toBeGreaterThan(0);
  });

  it("silver produces tola+10g only", () => {
    const rates = pakistanMetalRatesFromSpot({
      metal: "silver",
      usdPerOz: 50,
      usdPkr: 250,
      sourceName: "test formula",
    });
    expect(rates.map((r) => r.symbol).sort()).toEqual([
      "SILVER_10G",
      "SILVER_TOLA",
    ]);
  });
});

describe("cryptoPkr", () => {
  it("converts via USD/PKR, null-safe", () => {
    expect(cryptoPkr(100, 250)).toBe(25000);
    expect(cryptoPkr(100, null)).toBeNull();
    expect(cryptoPkr(100, 0)).toBeNull();
  });
});
