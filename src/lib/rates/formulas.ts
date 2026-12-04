import type { GoldKarat } from "./types";

export const TOLA_G = 11.664;
export const TROY_OZ_G = 31.1034768;

export function usdPerOzToPerGram(usdPerOz: number): number {
  return usdPerOz / TROY_OZ_G;
}

export function pkr24kPerGramFromSpot(
  usdPerOz: number,
  usdPkr: number
): number {
  return usdPerOzToPerGram(usdPerOz) * usdPkr;
}

export function perTolaFrom24kGram(
  pkr24kPerGram: number,
  karat: GoldKarat | number = 24
): number {
  return (pkr24kPerGram * TOLA_G * karat) / 24;
}

export function per10gFrom24kGram(
  pkr24kPerGram: number,
  karat: GoldKarat | number = 24
): number {
  return (pkr24kPerGram * 10 * karat) / 24;
}

export function calcGoldWeightValue(options: {
  weight: number;
  unit: "tola" | "gram";
  karat: GoldKarat;
  perTola24kPkr: number;
}): {
  estimatedPkr: number;
  equivalentGrams: number;
  equivalentTolas: number;
} {
  const { weight, unit, karat, perTola24kPkr } = options;
  const equivalentTolas = unit === "tola" ? weight : weight / TOLA_G;
  const equivalentGrams = unit === "gram" ? weight : weight * TOLA_G;
  const estimatedPkr = perTola24kPkr * equivalentTolas * (karat / 24);
  return {
    estimatedPkr,
    equivalentGrams,
    equivalentTolas,
  };
}
