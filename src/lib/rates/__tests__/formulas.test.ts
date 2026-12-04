import { describe, expect, it } from "vitest";
import {
  TOLA_G,
  TROY_OZ_G,
  calcGoldWeightValue,
  per10gFrom24kGram,
  perTolaFrom24kGram,
  pkr24kPerGramFromSpot,
  usdPerOzToPerGram,
} from "../formulas";

describe("gold & silver conversion formulas", () => {
  it("matches exact constants and per-gram spot conversion", () => {
    expect(TOLA_G).toBe(11.664);
    expect(TROY_OZ_G).toBe(31.1034768);
    const usdPerGram = usdPerOzToPerGram(3110.34768);
    expect(usdPerGram).toBeCloseTo(100, 6);
  });

  it("ensures 2 tola of 22K equals 2 * perTola(24) * 22/24", () => {
    const pkr24kGram = pkr24kPerGramFromSpot(2650, 278.5);
    const perTola24 = perTolaFrom24kGram(pkr24kGram, 24);
    const expected = 2 * perTola24 * (22 / 24);

    const calc = calcGoldWeightValue({
      weight: 2,
      unit: "tola",
      karat: 22,
      perTola24kPkr: perTola24,
    });

    expect(calc.estimatedPkr).toBeCloseTo(expected, 6);
    expect(calc.equivalentGrams).toBeCloseTo(2 * TOLA_G, 6);
  });

  it("computes per 10g proportionally by karat", () => {
    const pkr24kGram = 24000;
    expect(per10gFrom24kGram(pkr24kGram, 24)).toBeCloseTo(240000, 6);
    expect(per10gFrom24kGram(pkr24kGram, 18)).toBeCloseTo(180000, 6);
  });
});
