import {
  per10gFrom24kGram,
  perTolaFrom24kGram,
  pkr24kPerGramFromSpot,
  usdPerOzToPerGram,
} from "@/lib/rates/formulas";
import type { Grouped, Rate, Scope } from "@/lib/contract";

/**
 * SAMPLE DATA fixtures — used only when NEXT_PUBLIC_USE_FIXTURES=true.
 * Production builds must never ship these; the API client reads live
 * endpoints otherwise.
 */

export const FIXTURE_UPDATED_AT = "2026-12-01T10:15:00.000Z";
const FIXTURE_EFFECTIVE_DATE = "2026-11-16";

const XAU_USD_OZ = 2642.8;
const XAG_USD_OZ = 30.95;
const USD_PKR = 278.45;

const XAU_USD_G = usdPerOzToPerGram(XAU_USD_OZ);
const XAG_USD_G = usdPerOzToPerGram(XAG_USD_OZ);

const GOLD_24K_PKR_G = pkr24kPerGramFromSpot(XAU_USD_OZ, USD_PKR);
const SILVER_PKR_G = pkr24kPerGramFromSpot(XAG_USD_OZ, USD_PKR);

const GOLD_CHANGE_PCT = 0.59;
const SILVER_CHANGE_PCT = -0.32;

function rate(partial: Omit<Rate, "updatedAt"> & { updatedAt?: string }): Rate {
  return { ...partial, updatedAt: partial.updatedAt ?? FIXTURE_UPDATED_AT };
}

function goldRow(
  karat: number,
  scope: Scope
): Rate[] {
  const perTola = perTolaFrom24kGram(GOLD_24K_PKR_G, karat);
  const per10g = per10gFrom24kGram(GOLD_24K_PKR_G, karat);
  return [
    rate({
      symbol: `GOLD_${karat}K_TOLA`,
      name: `Gold ${karat}K per Tola`,
      category: "gold",
      marketScope: scope,
      purityKarat: karat,
      unit: "PKR/tola",
      buyPrice: null,
      sellPrice: null,
      priceUsd: null,
      pricePkr: perTola,
      changeValue: null,
      changePercent: GOLD_CHANGE_PCT,
      sourceName: "Sarafa feed / spot formula",
      status: "estimated",
      effectiveDate: null,
    }),
    rate({
      symbol: `GOLD_${karat}K_10G`,
      name: `Gold ${karat}K per 10g`,
      category: "gold",
      marketScope: scope,
      purityKarat: karat,
      unit: "PKR/10g",
      buyPrice: null,
      sellPrice: null,
      priceUsd: null,
      pricePkr: per10g,
      changeValue: null,
      changePercent: GOLD_CHANGE_PCT,
      sourceName: "Sarafa feed / spot formula",
      status: "estimated",
      effectiveDate: null,
    }),
  ];
}

const goldPakistan: Rate[] = ([24, 22, 21, 18] as const).flatMap((k) =>
  goldRow(k, "sarafa")
);

const silverPakistan: Rate[] = [
  rate({
    symbol: "SILVER_TOLA",
    name: "Silver per Tola",
    category: "silver",
    marketScope: "sarafa",
    purityKarat: null,
    unit: "PKR/tola",
    buyPrice: null,
    sellPrice: null,
    priceUsd: null,
    pricePkr: perTolaFrom24kGram(SILVER_PKR_G, 24),
    changeValue: null,
    changePercent: SILVER_CHANGE_PCT,
    sourceName: "Sarafa feed / spot formula",
    status: "estimated",
    effectiveDate: null,
  }),
  rate({
    symbol: "SILVER_10G",
    name: "Silver per 10g",
    category: "silver",
    marketScope: "sarafa",
    purityKarat: null,
    unit: "PKR/10g",
    buyPrice: null,
    sellPrice: null,
    priceUsd: null,
    pricePkr: per10gFrom24kGram(SILVER_PKR_G, 24),
    changeValue: null,
    changePercent: SILVER_CHANGE_PCT,
    sourceName: "Sarafa feed / spot formula",
    status: "estimated",
    effectiveDate: null,
  }),
];

interface CurrencyDef {
  code: string;
  name: string;
  interbank: number;
  openBuy: number;
  openSell: number;
  changePercent: number;
}

const CURRENCIES: CurrencyDef[] = [
  { code: "USD", name: "US Dollar", interbank: USD_PKR, openBuy: 278.9, openSell: 280.4, changePercent: -0.04 },
  { code: "EUR", name: "Euro", interbank: 294.18, openBuy: 294.5, openSell: 297.2, changePercent: 0.21 },
  { code: "GBP", name: "British Pound", interbank: 353.62, openBuy: 354.1, openSell: 357.5, changePercent: 0.18 },
  { code: "SAR", name: "Saudi Riyal", interbank: 74.14, openBuy: 74.25, openSell: 74.9, changePercent: -0.03 },
  { code: "AED", name: "UAE Dirham", interbank: 75.81, openBuy: 75.9, openSell: 76.6, changePercent: 0.02 },
];

const currencyPakistan: Rate[] = CURRENCIES.flatMap((c) => [
  rate({
    symbol: `${c.code}_PKR`,
    name: `${c.name} (interbank)`,
    category: "currency",
    marketScope: "pakistan_interbank",
    purityKarat: null,
    unit: "PKR",
    buyPrice: null,
    sellPrice: null,
    priceUsd: null,
    pricePkr: c.interbank,
    changeValue: null,
    changePercent: c.changePercent,
    sourceName: "SBP / interbank feed",
    status: "live",
    effectiveDate: null,
  }),
  rate({
    symbol: `${c.code}_PKR`,
    name: `${c.name} (open market)`,
    category: "currency",
    marketScope: "pakistan_open",
    purityKarat: null,
    unit: "PKR",
    buyPrice: c.openBuy,
    sellPrice: c.openSell,
    priceUsd: null,
    pricePkr: c.openSell,
    changeValue: null,
    changePercent: c.changePercent,
    sourceName: "Open market feed",
    status: "live",
    effectiveDate: null,
  }),
]);

const fuelPakistan: Rate[] = [
  { symbol: "PETROL", name: "Petrol (Super)", pkr: 252.1, change: 0, status: "static" as const },
  { symbol: "HSD", name: "High-Speed Diesel", pkr: 258.43, change: 1.15, status: "static" as const },
  { symbol: "KEROSENE", name: "Kerosene", pkr: 164.98, change: -0.42, status: "static" as const },
  { symbol: "LDO", name: "Light Diesel", pkr: 151.73, change: 0, status: "static" as const },
].map((f) =>
  rate({
    symbol: f.symbol,
    name: f.name,
    category: "fuel",
    marketScope: "pakistan_open",
    purityKarat: null,
    unit: "PKR/litre",
    buyPrice: null,
    sellPrice: null,
    priceUsd: null,
    pricePkr: f.pkr,
    changeValue: null,
    changePercent: f.change,
    sourceName: "Static fuel schedule",
    status: f.status,
    effectiveDate: FIXTURE_EFFECTIVE_DATE,
    updatedAt: "2026-12-01T04:00:00.000Z",
  })
);

const cryptoInternational: Rate[] = [
  { symbol: "BTC", name: "Bitcoin", usd: 96420.0, change: -1.18 },
  { symbol: "ETH", name: "Ethereum", usd: 3684.5, change: 1.62 },
  { symbol: "USDT", name: "Tether", usd: 1.0, change: 0.01 },
].map((c) =>
  rate({
    symbol: c.symbol,
    name: c.name,
    category: "crypto",
    marketScope: "international",
    purityKarat: null,
    unit: "USD",
    buyPrice: null,
    sellPrice: null,
    priceUsd: c.usd,
    pricePkr: c.usd * USD_PKR,
    changeValue: null,
    changePercent: c.change,
    sourceName: "CoinGecko Public API",
    status: "live",
    effectiveDate: null,
  })
);

const psxPakistan: Rate[] = [
  rate({
    symbol: "KSE100",
    name: "KSE-100 Index",
    category: "psx",
    marketScope: "pakistan_open",
    purityKarat: null,
    unit: "pts",
    buyPrice: null,
    sellPrice: null,
    priceUsd: null,
    pricePkr: 101357,
    changeValue: 884,
    changePercent: 0.88,
    sourceName: "PSX Data Portal",
    status: "live",
    effectiveDate: null,
  }),
];

export const FIXTURE_GROUPED: Grouped = {
  gold: {
    international: [
      rate({
        symbol: "XAU_USD_OZ",
        name: "Gold spot",
        category: "gold",
        marketScope: "international",
        purityKarat: null,
        unit: "USD/oz",
        buyPrice: null,
        sellPrice: null,
        priceUsd: XAU_USD_OZ,
        pricePkr: null,
        changeValue: null,
        changePercent: 0.64,
        sourceName: "International metals spot",
        status: "live",
        effectiveDate: null,
      }),
      rate({
        symbol: "XAU_USD_G",
        name: "Gold spot per gram",
        category: "gold",
        marketScope: "international",
        purityKarat: null,
        unit: "USD/g",
        buyPrice: null,
        sellPrice: null,
        priceUsd: XAU_USD_G,
        pricePkr: null,
        changeValue: null,
        changePercent: 0.64,
        sourceName: "International metals spot",
        status: "live",
        effectiveDate: null,
      }),
    ],
    pakistan: goldPakistan,
  },
  silver: {
    international: [
      rate({
        symbol: "XAG_USD_OZ",
        name: "Silver spot",
        category: "silver",
        marketScope: "international",
        purityKarat: null,
        unit: "USD/oz",
        buyPrice: null,
        sellPrice: null,
        priceUsd: XAG_USD_OZ,
        pricePkr: null,
        changeValue: null,
        changePercent: -0.28,
        sourceName: "International metals spot",
        status: "live",
        effectiveDate: null,
      }),
    ],
    pakistan: silverPakistan,
  },
  currency: { international: [], pakistan: currencyPakistan },
  fuel: { international: [], pakistan: fuelPakistan },
  crypto: { international: cryptoInternational, pakistan: [] },
  psx: { international: [], pakistan: psxPakistan },
};
