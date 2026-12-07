"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Search, SlidersHorizontal, X } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import {
  EMPTY_DASHBOARD_PAYLOAD,
  UI_PREVIEW_PAYLOAD,
} from "@/lib/preview/ui-fixture";
import { formatPktDateTime } from "@/lib/rates/format";
import type { BlockState, DashboardRatesPayload } from "@/lib/rates/types";
import { TickerBar } from "@/components/ticker/TickerBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SampleDataBadge } from "@/components/layout/SiteShell";
import { StatusDrawer } from "@/components/status/StatusDrawer";
import { useDashboardData } from "@/lib/use-dashboard-data";
import { StatCardsRow } from "@/components/dashboard/StatCardsRow";
import { AnalyticsOverviewRow } from "@/components/dashboard/AnalyticsOverviewRow";
import { MetalBoard } from "@/components/dashboard/MetalBoard";
import { FuelTableCard } from "@/components/dashboard/FuelTableCard";
import { CurrencyTableCard } from "@/components/dashboard/CurrencyTableCard";
import { GoldCalculatorCard } from "@/components/dashboard/GoldCalculatorCard";
import { CurrencyConverterCard } from "@/components/dashboard/CurrencyConverterCard";
import { CryptoTableCard } from "@/components/dashboard/CryptoTableCard";

type CategoryFilter = "all" | "gold-silver" | "currency" | "fuel" | "crypto";

const PREVIEW_STATES: { key: BlockState; label: string }[] = [
  { key: "ready", label: "Live" },
  { key: "loading", label: "Loading" },
  { key: "empty", label: "Empty" },
  { key: "error", label: "Error" },
  { key: "stale", label: "Stale" },
];

export function DashboardShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [viewState, setViewState] = useState<BlockState>("ready");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const statusButtonRef = useRef<HTMLButtonElement | null>(null);

  const { state: fetchState, payload: fetchedPayload, reload } =
    useDashboardData();

  // "ready" in the state selector means "use live/fetched data"; the other
  // options force a visual state for design review.
  const isAuto = viewState === "ready";
  const blockState: BlockState = isAuto ? fetchState : viewState;
  const retry = () => {
    if (isAuto) reload();
    else setViewState("ready");
  };

  const baseData: DashboardRatesPayload = isAuto
    ? fetchedPayload
    : viewState === "empty"
      ? EMPTY_DASHBOARD_PAYLOAD
      : UI_PREVIEW_PAYLOAD;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredData = useMemo<DashboardRatesPayload>(() => {
    if (!normalizedQuery) return baseData;

    return {
      ...baseData,
      gold: {
        ...baseData.gold,
        rows: baseData.gold.rows.filter(
          (r) =>
            r.label.toLowerCase().includes(normalizedQuery) ||
            "gold".includes(normalizedQuery)
        ),
      },
      silver: {
        ...baseData.silver,
        rows: baseData.silver.rows.filter(
          (r) =>
            r.label.toLowerCase().includes(normalizedQuery) ||
            "silver".includes(normalizedQuery)
        ),
      },
      fuel: {
        ...baseData.fuel,
        rows: baseData.fuel.rows.filter(
          (r) =>
            r.product.toLowerCase().includes(normalizedQuery) ||
            r.symbol.toLowerCase().includes(normalizedQuery) ||
            "fuel".includes(normalizedQuery)
        ),
      },
      currency: {
        ...baseData.currency,
        rows: baseData.currency.rows.filter(
          (r) =>
            r.code.toLowerCase().includes(normalizedQuery) ||
            r.name.toLowerCase().includes(normalizedQuery) ||
            "currency".includes(normalizedQuery)
        ),
      },
      crypto: {
        ...baseData.crypto,
        rows: baseData.crypto.rows.filter(
          (r) =>
            r.name.toLowerCase().includes(normalizedQuery) ||
            r.symbol.toLowerCase().includes(normalizedQuery) ||
            "crypto".includes(normalizedQuery)
        ),
      },
    };
  }, [baseData, normalizedQuery]);

  const isStale = blockState === "stale" || !baseData.isTickerLive;

  const showGoldSilver =
    categoryFilter === "all" || categoryFilter === "gold-silver";
  const showFuel = categoryFilter === "all" || categoryFilter === "fuel";
  const showCurrency =
    categoryFilter === "all" || categoryFilter === "currency";
  const showCrypto = categoryFilter === "all" || categoryFilter === "crypto";

  return (
    <div id="top" className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* 1. Ticker */}
      <TickerBar
        items={baseData.ticker}
        isLive={blockState === "ready" && baseData.isTickerLive}
        loading={blockState === "loading"}
        error={blockState === "error"}
        onRetry={retry}
      />

      {/* 2. Header */}
      <SiteHeader
        feeds={baseData.feeds}
        isDataStale={isStale}
        statusTriggerRef={statusButtonRef}
        onOpenStatus={() => setDrawerOpen(true)}
      />

      {/* Main Container */}
      <main className="mx-auto max-w-[1360px] px-4 py-5 min-[700px]:px-6">
        {/* Search + Filter + State Bar (matching reference image toolbar) */}
        <div className="mb-4 grid grid-cols-1 gap-3 min-[700px]:grid-cols-12">
          <div className="relative min-[700px]:col-span-6 lg:col-span-7">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <label htmlFor="market-search" className="sr-only">
              Search market rates
            </label>
            <input
              id="market-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gold, USD, petrol, Bitcoin, KSE-100..."
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--raise)] pr-9 pl-10 text-[16px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none min-[700px]:text-[13px]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 min-[700px]:col-span-6 lg:col-span-5">
            <div className="relative flex items-center">
              <SlidersHorizontal
                className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[var(--muted)]"
                aria-hidden="true"
              />
              <label htmlFor="category-filter" className="sr-only">
                Filter by category
              </label>
              <select
                id="category-filter"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as CategoryFilter)
                }
                className="min-h-[44px] w-full appearance-none rounded-[10px] border border-[var(--line)] bg-[var(--raise)] pr-4 pl-9 text-[16px] font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none min-[700px]:text-[13px]"
              >
                <option value="all">Filter: All markets</option>
                <option value="gold-silver">Filter: Gold & Silver</option>
                <option value="currency">Filter: Currency</option>
                <option value="fuel">Filter: Fuel</option>
                <option value="crypto">Filter: Crypto</option>
              </select>
            </div>

            <div className="relative flex items-center">
              <ArrowUpDown
                className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[var(--muted)]"
                aria-hidden="true"
              />
              <label htmlFor="ui-state-select" className="sr-only">
                UI state preview
              </label>
              <select
                id="ui-state-select"
                value={viewState}
                onChange={(e) => setViewState(e.target.value as BlockState)}
                className="min-h-[44px] w-full appearance-none rounded-[10px] border border-[var(--line)] bg-[var(--raise)] pr-4 pl-9 text-[16px] font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none min-[700px]:text-[13px]"
              >
                {PREVIEW_STATES.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    State: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Title + Sync timestamp */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-[20px] font-semibold text-[var(--ink)]">
              {BRAND_CONFIG.pageTitle}
            </h1>
            <p className="text-[12px] text-[var(--muted)]">
              {blockState === "empty"
                ? "Last synced: Awaiting live feed"
                : `Last synced ${formatPktDateTime(baseData.lastSyncedAt)}`}
            </p>
            <SampleDataBadge className="mt-1" />
          </div>

          <Link
            href="/widget/ticker?theme=dark"
            className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 text-[12px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            Embeddable ticker ↗
          </Link>
        </div>

        <div className="space-y-4">
          {/* Row 1: Centered KPI Cards */}
          <StatCardsRow
            items={baseData.stats}
            state={blockState}
            onRetry={retry}
          />

          {/* Row 2: 3-Column Visual Analytics Grid (Gold Karat Bars | Currency Spread Bars | Trend Line) */}
          <AnalyticsOverviewRow
            gold={baseData.gold}
            currency={baseData.currency}
            history={baseData.history}
            state={blockState}
            onRetry={retry}
          />

          {/* Row 3: 2/3 Gold Board + Matrix Purity | 1/3 Fuel Table (matching bottom row of image) */}
          {(showGoldSilver || showFuel) && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {showGoldSilver ? (
                <div className={showFuel ? "lg:col-span-2" : "lg:col-span-3"}>
                  <MetalBoard
                    id="gold-silver"
                    title="Gold: international and Pakistan"
                    data={filteredData.gold}
                    state={blockState}
                    onRetry={retry}
                  />
                </div>
              ) : null}

              {showFuel ? (
                <div className={showGoldSilver ? "lg:col-span-1" : "lg:col-span-3"}>
                  <FuelTableCard
                    data={filteredData.fuel}
                    state={blockState}
                    onRetry={retry}
                  />
                </div>
              ) : null}
            </div>
          )}

          {/* Row 4: Silver Board */}
          {showGoldSilver ? (
            <MetalBoard
              title="Silver"
              data={filteredData.silver}
              state={blockState}
              onRetry={retry}
            />
          ) : null}

          {/* Row 5: Currency Table + Gold Calculator + Currency Converter */}
          {(showCurrency || showGoldSilver) && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {showCurrency ? (
                <CurrencyTableCard
                  data={filteredData.currency}
                  state={blockState}
                  onRetry={retry}
                />
              ) : null}
              {showGoldSilver ? (
                <GoldCalculatorCard
                  goldData={baseData.gold}
                  state={blockState}
                  onRetry={retry}
                />
              ) : null}
              {showCurrency ? (
                <CurrencyConverterCard
                  currencyData={baseData.currency}
                  state={blockState}
                  onRetry={retry}
                />
              ) : null}
            </div>
          )}

          {/* Row 6: Crypto Table */}
          {showCrypto ? (
            <CryptoTableCard
              data={filteredData.crypto}
              state={blockState}
              onRetry={retry}
            />
          ) : null}
        </div>

        {/* Footer */}
        <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-[var(--line)] pt-4 text-[12px] text-[var(--muted)] sm:flex-row sm:items-center">
          <p>{BRAND_CONFIG.disclaimer}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a href="/about" className="underline-offset-2 hover:text-[var(--ink)] hover:underline">About</a>
            <a href="/embed" className="underline-offset-2 hover:text-[var(--ink)] hover:underline">Embed</a>
            {baseData.sourcesSummary}{" "}
            {baseData.lastSyncedAt
              ? `Last update: ${formatPktDateTime(baseData.lastSyncedAt)}.`
              : ""}
          </p>
        </footer>
      </main>

      {/* Status Drawer */}
      <StatusDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        feeds={baseData.feeds}
        returnFocusRef={statusButtonRef}
      />
    </div>
  );
}
