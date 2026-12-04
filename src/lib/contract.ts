export type Category =
  | "gold"
  | "silver"
  | "currency"
  | "fuel"
  | "crypto"
  | "psx";

export type Scope =
  | "international"
  | "pakistan_interbank"
  | "pakistan_open"
  | "sarafa";

export type Status = "live" | "estimated" | "static" | "stale";

export interface Rate {
  symbol: string;
  name: string;
  category: Category;
  marketScope: Scope;
  purityKarat: number | null;
  unit: string;
  buyPrice: number | null;
  sellPrice: number | null;
  priceUsd: number | null;
  pricePkr: number | null;
  changeValue: number | null;
  changePercent: number | null;
  sourceName: string;
  status: Status;
  effectiveDate: string | null;
  updatedAt: string;
}

export type Grouped = Record<
  Category,
  { international: Rate[]; pakistan: Rate[] }
>;

export interface History {
  symbol: string;
  days: 7 | 30;
  collectingSince: string | null;
  points: {
    recordedAt: string;
    priceUsd: number | null;
    pricePkr: number | null;
  }[];
}

export interface TickerItem {
  symbol: string;
  label: string;
  value: number | null;
  unit: string;
  changePercent: number | null;
  direction: "up" | "down" | "flat";
  isEstimated: boolean;
  updatedAt: string;
}

export type FeedJob =
  | "gold_international"
  | "gold_sarafa"
  | "silver"
  | "currency"
  | "fuel"
  | "crypto"
  | "psx";

export interface FeedHealth {
  job: FeedJob;
  status: "success" | "fallback_used" | "failed";
  activeSource: string | null;
  sourceRole: "primary" | "fallback" | null;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
}

export interface Ok<T> {
  data: T;
  meta: { updatedAt: string | null };
}

export interface Err {
  error: { code: string; message: string };
}

export type ApiResult<T> = Ok<T> | Err;

export const CATEGORY_ORDER: Category[] = [
  "gold",
  "silver",
  "currency",
  "fuel",
  "crypto",
  "psx",
];
