export type ThemeMode = "dark" | "light";

export type DeltaDirection = "up" | "down" | "flat";

export type CategoryKey =
  | "gold"
  | "silver"
  | "currency"
  | "fuel"
  | "crypto"
  | "psx";

export type FeedOrigin = "live" | "estimated" | "static" | "stale";

export type BlockState = "ready" | "loading" | "empty" | "error" | "stale";

export type HistoryAssetKey =
  | "GOLD_24K_TOLA"
  | "SILVER_TOLA"
  | "USD_PKR"
  | "BTC"
  | "KSE100";

export type CurrencyCode = "PKR" | "USD" | "EUR" | "GBP" | "SAR" | "AED";

export type GoldKarat = 24 | 22 | 21 | 18;

export interface TickerItem {
  symbol: string;
  label: string;
  value: string;
  unit: string;
  changePercent: number | null;
  direction: DeltaDirection;
  isEstimated: boolean;
  updatedAt: string | null;
}

export interface StatCardItem {
  id: string;
  title: string;
  valueDisplay: string;
  changePercent: number | null;
  changePointsDisplay?: string | null;
  direction: DeltaDirection;
  sparkline: number[];
  origin: FeedOrigin;
  updatedAt: string | null;
}

export interface MetalKaratRow {
  karat?: GoldKarat;
  label: string;
  perTolaPkr: number | null;
  per10gPkr: number | null;
  changePercent: number | null;
  direction: DeltaDirection;
}

export interface MetalBoardData {
  metal: "gold" | "silver";
  spotUsdPerOz: number | null;
  spotUsdPerGram: number | null;
  spotChangePercent: number | null;
  spotDirection: DeltaDirection;
  rows: MetalKaratRow[];
  isEstimated: boolean;
  sourceName: string;
  updatedAt: string | null;
  origin: FeedOrigin;
}

export interface FuelRow {
  symbol: string;
  product: string;
  pricePkr: number | null;
  changePercent: number | null;
  direction: DeltaDirection;
}

export interface FuelBoardData {
  rows: FuelRow[];
  isStatic: boolean;
  effectiveDate: string | null;
  sourceName: string;
  updatedAt: string | null;
  origin: FeedOrigin;
}

export interface CurrencyRow {
  code: Exclude<CurrencyCode, "PKR">;
  name: string;
  interbankPkr: number | null;
  openBuyPkr: number | null;
  openSellPkr: number | null;
  changePercent: number | null;
  direction: DeltaDirection;
}

export interface CurrencyBoardData {
  rows: CurrencyRow[];
  sourceName: string;
  updatedAt: string | null;
  origin: FeedOrigin;
}

export interface CryptoRow {
  symbol: string;
  name: string;
  priceUsd: number | null;
  pricePkr: number | null;
  changePercent: number | null;
  direction: DeltaDirection;
}

export interface CryptoBoardData {
  rows: CryptoRow[];
  sourceName: string;
  updatedAt: string | null;
  origin: FeedOrigin;
}

export interface HistoryPoint {
  dateLabel: string;
  isoDate: string;
  value: number;
}

export interface HistorySeries {
  asset: HistoryAssetKey;
  title: string;
  unitLabel: string;
  days: 7 | 30;
  points: HistoryPoint[];
  sourceName: string;
  updatedAt: string | null;
  collectingSince: string | null;
}

export type ScraperJobStatus = "success" | "fallback_used" | "failed";

export interface ScraperFeedStatus {
  id: string;
  label: string;
  modeLabel: string;
  activeSource: string;
  isFallback: boolean;
  status: ScraperJobStatus;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
}

export interface DashboardRatesPayload {
  lastSyncedAt: string | null;
  isTickerLive: boolean;
  ticker: TickerItem[];
  stats: StatCardItem[];
  gold: MetalBoardData;
  silver: MetalBoardData;
  fuel: FuelBoardData;
  currency: CurrencyBoardData;
  crypto: CryptoBoardData;
  history: Record<HistoryAssetKey, { d7: HistorySeries; d30: HistorySeries }>;
  feeds: ScraperFeedStatus[];
  sourcesSummary: string;
}
