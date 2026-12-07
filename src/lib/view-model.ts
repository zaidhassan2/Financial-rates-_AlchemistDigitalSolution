import {
  directionFromChange,
  formatNumber,
  formatPkr,
  formatUsd,
} from "./rates/format";
import { usdPerOzToPerGram } from "./rates/formulas";
import type {
  BlockState,
  CurrencyBoardData,
  CurrencyRow,
  CryptoBoardData,
  CryptoRow,
  DashboardRatesPayload,
  DeltaDirection,
  FeedOrigin,
  FuelBoardData,
  FuelRow,
  HistoryAssetKey,
  HistoryPoint,
  HistorySeries,
  MetalBoardData,
  MetalKaratRow,
  ScraperFeedStatus,
  StatCardItem,
  TickerItem as ViewTickerItem,
} from "./rates/types";
import type {
  FeedHealth,
  Grouped,
  History,
  Rate,
  Status,
  TickerItem as ContractTickerItem,
} from "./contract";
import { FEED_JOB_LABELS } from "@/fixtures/health";

/**
 * Adapters: convert the API contract shapes into the view-model types the
 * existing dashboard components already consume. No numbers are invented
 * here — everything is derived from Rate/History/TickerItem contract data.
 */

export function originFromStatus(status: Status): FeedOrigin {
  return status;
}

export const EMPTY_GROUPED: Grouped = {
  gold: { international: [], pakistan: [] },
  silver: { international: [], pakistan: [] },
  currency: { international: [], pakistan: [] },
  fuel: { international: [], pakistan: [] },
  crypto: { international: [], pakistan: [] },
  psx: { international: [], pakistan: [] },
};

function directionOf(rate: Rate | null | undefined): DeltaDirection {
  return directionFromChange(rate?.changePercent ?? null);
}

function latestIso(rates: Rate[]): string | null {
  let latest: string | null = null;
  for (const r of rates) {
    if (!latest || r.updatedAt > latest) latest = r.updatedAt;
  }
  return latest;
}

function aggregateOrigin(rates: Rate[]): FeedOrigin {
  if (rates.length === 0) return "live";
  if (rates.some((r) => r.status === "stale")) return "stale";
  if (rates.every((r) => r.status === "static")) return "static";
  if (rates.some((r) => r.status === "estimated")) return "estimated";
  return "live";
}

function sourceSummary(rates: Rate[]): string {
  const names = Array.from(new Set(rates.map((r) => r.sourceName).filter(Boolean)));
  if (names.length === 0) return "Sources: awaiting feed.";
  return `Sources: ${names.slice(0, 6).join(", ")}${names.length > 6 ? ", …" : ""}.`;
}

/* ---------------------------------- ticker --------------------------------- */

function formatTickerValue(item: ContractTickerItem): string {
  const v = item.value;
  if (v === null || !Number.isFinite(v)) return "–";
  switch (item.unit) {
    case "USD/oz":
    case "USD/g":
      return formatUsd(v, 2);
    case "USD":
      return formatUsd(v, item.symbol === "USDT" ? 4 : item.symbol === "ETH" ? 2 : 0);
    case "PKR/tola":
    case "PKR/10g":
    case "PKR/L":
      return formatPkr(v, item.unit === "PKR/L" ? 2 : 0);
    case "pts":
      return formatNumber(v, 0);
    case "PKR":
    default:
      return formatNumber(v, 2);
  }
}

export function toViewTicker(item: ContractTickerItem): ViewTickerItem {
  return {
    symbol: item.symbol,
    label: item.label,
    value: formatTickerValue(item),
    unit: item.unit,
    changePercent: item.changePercent,
    direction: item.direction,
    isEstimated: item.isEstimated,
    updatedAt: item.updatedAt,
  };
}

/* ---------------------------------- boards --------------------------------- */

function findRate(
  rates: Rate[],
  symbol: string,
  scope?: string
): Rate | null {
  return (
    rates.find((r) => r.symbol === symbol && (!scope || r.marketScope === scope)) ??
    null
  );
}

export function buildMetalBoard(
  metal: "gold" | "silver",
  grouped: Grouped
): MetalBoardData {
  const intl = grouped[metal].international;
  const pak = grouped[metal].pakistan;
  const all = [...intl, ...pak];

  const spotOz = findRate(intl, metal === "gold" ? "XAU_USD_OZ" : "XAG_USD_OZ");
  const spotG =
    metal === "gold"
      ? findRate(intl, "XAU_USD_G")
      : spotOz?.priceUsd != null
        ? { priceUsd: usdPerOzToPerGram(spotOz.priceUsd) }
        : null;

  let rows: MetalKaratRow[] = [];
  if (metal === "gold") {
    rows = ([24, 22, 21, 18] as const).map((karat) => {
      const tola = findRate(pak, `GOLD_${karat}K_TOLA`);
      const tenG = findRate(pak, `GOLD_${karat}K_10G`);
      const ref = tola ?? tenG;
      return {
        karat,
        label: `${karat}K`,
        perTolaPkr: tola?.pricePkr ?? null,
        per10gPkr: tenG?.pricePkr ?? null,
        changePercent: ref?.changePercent ?? null,
        direction: directionOf(ref),
      };
    });
  } else {
    const tola = findRate(pak, "SILVER_TOLA");
    const tenG = findRate(pak, "SILVER_10G");
    const ref = tola ?? tenG;
    rows = [
      {
        label: "Silver",
        perTolaPkr: tola?.pricePkr ?? null,
        per10gPkr: tenG?.pricePkr ?? null,
        changePercent: ref?.changePercent ?? null,
        direction: directionOf(ref),
      },
    ];
  }

  return {
    metal,
    spotUsdPerOz: spotOz?.priceUsd ?? null,
    spotUsdPerGram:
      spotG && "priceUsd" in spotG ? (spotG.priceUsd ?? null) : null,
    spotChangePercent: spotOz?.changePercent ?? null,
    spotDirection: directionOf(spotOz),
    rows,
    isEstimated: all.some((r) => r.status === "estimated"),
    sourceName: sourceSummary(all).replace(/^Sources: /, "").replace(/\.$/, ""),
    updatedAt: latestIso(all),
    origin: aggregateOrigin(all),
  };
}

export function buildFuelBoard(grouped: Grouped): FuelBoardData {
  const rates = grouped.fuel.pakistan;
  const rows: FuelRow[] = rates.map((r) => ({
    symbol: r.symbol,
    product: r.name,
    pricePkr: r.pricePkr,
    changePercent: r.changePercent,
    direction: directionOf(r),
  }));
  return {
    rows,
    isStatic: rates.every((r) => r.status === "static"),
    effectiveDate: rates.find((r) => r.effectiveDate)?.effectiveDate ?? null,
    sourceName: sourceSummary(rates).replace(/^Sources: /, "").replace(/\.$/, ""),
    updatedAt: latestIso(rates),
    origin: aggregateOrigin(rates),
  };
}

const CURRENCY_CODES = ["USD", "EUR", "GBP", "SAR", "AED"] as const;

export function buildCurrencyBoard(grouped: Grouped): CurrencyBoardData {
  const rates = grouped.currency.pakistan;
  const rows: CurrencyRow[] = CURRENCY_CODES.map((code) => {
    const symbol = `${code}_PKR`;
    const interbank = findRate(rates, symbol, "pakistan_interbank");
    const open = findRate(rates, symbol, "pakistan_open");
    const ref = interbank ?? open;
    const name = (interbank ?? open)?.name
      ?.replace(/\s*\((interbank|open market)\)\s*$/i, "")
      .trim();
    return {
      code,
      name: name || code,
      interbankPkr: interbank?.pricePkr ?? null,
      openBuyPkr: open?.buyPrice ?? null,
      openSellPkr: open?.sellPrice ?? open?.pricePkr ?? null,
      changePercent: ref?.changePercent ?? null,
      direction: directionOf(ref),
    };
  });
  return {
    rows,
    sourceName: sourceSummary(rates).replace(/^Sources: /, "").replace(/\.$/, ""),
    updatedAt: latestIso(rates),
    origin: aggregateOrigin(rates),
  };
}

export function buildCryptoBoard(grouped: Grouped): CryptoBoardData {
  const rates = grouped.crypto.international;
  const rows: CryptoRow[] = rates.map((r) => ({
    symbol: r.symbol,
    name: r.name,
    priceUsd: r.priceUsd,
    pricePkr: r.pricePkr,
    changePercent: r.changePercent,
    direction: directionOf(r),
  }));
  return {
    rows,
    sourceName: sourceSummary(rates).replace(/^Sources: /, "").replace(/\.$/, ""),
    updatedAt: latestIso(rates),
    origin: aggregateOrigin(rates),
  };
}

/* ---------------------------------- feeds ---------------------------------- */

export function buildFeeds(health: FeedHealth[]): ScraperFeedStatus[] {
  return health.map((h) => ({
    id: h.job,
    label: FEED_JOB_LABELS[h.job] ?? h.job,
    modeLabel:
      h.status === "failed"
        ? "Last good value kept"
        : h.sourceRole === "fallback"
          ? "Fallback"
          : "Primary",
    activeSource: h.activeSource ?? "Unavailable",
    isFallback: h.sourceRole === "fallback",
    status: h.status,
    lastRunAt: h.lastRunAt,
    lastSuccessAt: h.lastSuccessAt,
  }));
}

/* --------------------------------- history --------------------------------- */

const HISTORY_META: Record<
  HistoryAssetKey,
  { title: string; unitLabel: string; pick: "priceUsd" | "pricePkr" }
> = {
  GOLD_24K_TOLA: {
    title: "Gold 24K trend",
    unitLabel: "PKR per Tola",
    pick: "pricePkr",
  },
  SILVER_TOLA: {
    title: "Silver trend",
    unitLabel: "PKR per Tola",
    pick: "pricePkr",
  },
  USD_PKR: {
    title: "USD/PKR trend",
    unitLabel: "PKR per USD (Interbank)",
    pick: "pricePkr",
  },
  BTC: { title: "Bitcoin trend", unitLabel: "USD", pick: "priceUsd" },
  KSE100: {
    title: "KSE-100 trend",
    unitLabel: "Index points",
    pick: "pricePkr",
  },
};

export const HISTORY_ASSET_KEYS = Object.keys(HISTORY_META) as HistoryAssetKey[];

export function historyToSeries(
  asset: HistoryAssetKey,
  history: History | null
): HistorySeries {
  const meta = HISTORY_META[asset];
  const points: HistoryPoint[] = (history?.points ?? [])
    .map((p) => {
      const value = meta.pick === "priceUsd" ? p.priceUsd : p.pricePkr;
      if (value === null || !Number.isFinite(value)) return null;
      const d = new Date(p.recordedAt);
      return {
        dateLabel: new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }).format(d),
        isoDate: p.recordedAt.slice(0, 10),
        value,
      };
    })
    .filter((p): p is HistoryPoint => p !== null);

  return {
    asset,
    title: meta.title,
    unitLabel: meta.unitLabel,
    days: history?.days ?? 7,
    points,
    sourceName: "",
    updatedAt: history?.points.at(-1)?.recordedAt ?? null,
    collectingSince: history?.collectingSince ?? null,
  };
}

/* ------------------------------ dashboard payload --------------------------- */

function sparklineFrom(history: History | null, pick: "priceUsd" | "pricePkr", n = 7): number[] {
  if (!history) return [];
  return history.points
    .slice(-n)
    .map((p) => (pick === "priceUsd" ? p.priceUsd : p.pricePkr))
    .filter((v): v is number => v !== null && Number.isFinite(v));
}

export function buildDashboardPayload(
  grouped: Grouped,
  ticker: ContractTickerItem[],
  health: FeedHealth[],
  histories: Partial<Record<HistoryAssetKey, { d7: History | null; d30: History | null }>>
): DashboardRatesPayload {
  const gold = buildMetalBoard("gold", grouped);
  const silver = buildMetalBoard("silver", grouped);
  const fuel = buildFuelBoard(grouped);
  const currency = buildCurrencyBoard(grouped);
  const crypto = buildCryptoBoard(grouped);

  const gold24 = findRate(grouped.gold.pakistan, "GOLD_24K_TOLA");
  const usdPkr = findRate(grouped.currency.pakistan, "USD_PKR", "pakistan_interbank");
  const kse = findRate(grouped.psx.pakistan, "KSE100");
  const btc = findRate(grouped.crypto.international, "BTC");

  const stats: StatCardItem[] = [
    {
      id: "gold-24k",
      title: "Gold 24K per Tola",
      valueDisplay: gold24?.pricePkr != null ? formatPkr(gold24.pricePkr, 0) : "Unavailable",
      changePercent: gold24?.changePercent ?? null,
      direction: directionOf(gold24),
      sparkline: sparklineFrom(histories.GOLD_24K_TOLA?.d7 ?? null, "pricePkr"),
      origin: originFromStatus(gold24?.status ?? "live"),
      updatedAt: gold24?.updatedAt ?? null,
    },
    {
      id: "usd-pkr",
      title: "US Dollar (Interbank)",
      valueDisplay: usdPkr?.pricePkr != null ? formatPkr(usdPkr.pricePkr, 2) : "Unavailable",
      changePercent: usdPkr?.changePercent ?? null,
      direction: directionOf(usdPkr),
      sparkline: sparklineFrom(histories.USD_PKR?.d7 ?? null, "pricePkr"),
      origin: originFromStatus(usdPkr?.status ?? "live"),
      updatedAt: usdPkr?.updatedAt ?? null,
    },
    {
      id: "kse-100",
      title: "KSE-100",
      valueDisplay: kse?.pricePkr != null ? formatNumber(kse.pricePkr, 0) : "Unavailable",
      changePercent: kse?.changePercent ?? null,
      changePointsDisplay:
        kse?.changeValue != null ? `${kse.changeValue > 0 ? "+" : ""}${formatNumber(kse.changeValue, 0)} pts` : null,
      direction: directionOf(kse),
      sparkline: sparklineFrom(histories.KSE100?.d7 ?? null, "pricePkr"),
      origin: originFromStatus(kse?.status ?? "live"),
      updatedAt: kse?.updatedAt ?? null,
    },
    {
      id: "btc-usd",
      title: "Bitcoin",
      valueDisplay: btc?.priceUsd != null ? formatUsd(btc.priceUsd, 0) : "Unavailable",
      changePercent: btc?.changePercent ?? null,
      direction: directionOf(btc),
      sparkline: sparklineFrom(histories.BTC?.d7 ?? null, "priceUsd"),
      origin: originFromStatus(btc?.status ?? "live"),
      updatedAt: btc?.updatedAt ?? null,
    },
  ];

  const history = {} as Record<
    HistoryAssetKey,
    { d7: HistorySeries; d30: HistorySeries }
  >;
  for (const asset of HISTORY_ASSET_KEYS) {
    const pair = histories[asset];
    history[asset] = {
      d7: historyToSeries(asset, pair?.d7 ?? null),
      d30: historyToSeries(asset, pair?.d30 ?? null),
    };
  }

  const allRates = Object.values(grouped).flatMap((g) => [
    ...g.international,
    ...g.pakistan,
  ]);
  const lastSyncedAt = latestIso(allRates);

  return {
    lastSyncedAt,
    isTickerLive: ticker.length > 0,
    ticker: ticker.map(toViewTicker),
    stats,
    gold,
    silver,
    fuel,
    currency,
    crypto,
    history,
    feeds: buildFeeds(health),
    sourcesSummary: sourceSummary(allRates),
  };
}

export type { BlockState };
