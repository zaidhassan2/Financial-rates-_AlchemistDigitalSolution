"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { TrendChartCard } from "@/components/dashboard/TrendChartCard";
import { formatNumber, formatPktTimeOnly, formatUsd } from "@/lib/rates/format";
import type {
  BlockState,
  CurrencyBoardData,
  HistoryAssetKey,
  HistorySeries,
  MetalBoardData,
} from "@/lib/rates/types";

interface AnalyticsOverviewRowProps {
  gold: MetalBoardData;
  currency: CurrencyBoardData;
  history: Record<HistoryAssetKey, { d7: HistorySeries; d30: HistorySeries }>;
  state: BlockState;
  onRetry?: () => void;
}

export function AnalyticsOverviewRow({
  gold,
  currency,
  history,
  state,
  onRetry,
}: AnalyticsOverviewRowProps) {
  const goldBarData = gold.rows
    .filter((r) => r.perTolaPkr !== null)
    .map((r) => ({
      karat: r.label,
      perTola: Math.round(r.perTolaPkr ?? 0),
    }));

  const currencyBarData = currency.rows
    .filter((r) => r.interbankPkr !== null)
    .map((r) => ({
      code: r.code,
      interbank: r.interbankPkr ?? 0,
      openSell: r.openSellPkr ?? r.interbankPkr ?? 0,
    }));

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {/* Column 1: Vertical Bar Chart (Gold Karat PKR / Tola) */}
      {state === "loading" ? (
        <SkeletonCard rows={5} />
      ) : state === "error" ? (
        <ErrorBlock title="Gold karat chart unavailable" onRetry={onRetry} />
      ) : (
        <section
          aria-labelledby="gold-karat-chart-title"
          className="flex flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2
                id="gold-karat-chart-title"
                className="text-[15px] font-semibold text-[var(--ink)]"
              >
                Gold rate by karat
              </h2>
              <p className="text-[12px] text-[var(--muted)]">
                PKR per Tola · Spot{" "}
                {gold.spotUsdPerOz !== null
                  ? formatUsd(gold.spotUsdPerOz, 2)
                  : "–"}
              </p>
            </div>
            <OriginLabelBadge
              origin={state === "stale" ? "stale" : gold.origin}
              staleTime={formatPktTimeOnly(gold.updatedAt)}
            />
          </div>

          <div className="mt-4 h-[210px] w-full">
            {goldBarData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[var(--line)] bg-[var(--raise)] text-[13px] text-[var(--muted)]">
                Gold karat data unavailable
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={goldBarData}
                  margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="var(--line)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="karat"
                    stroke="var(--muted)"
                    tick={{ fill: "var(--muted)", fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: "var(--line)" }}
                  />
                  <YAxis
                    orientation="right"
                    stroke="var(--muted)"
                    tick={{ fill: "var(--muted)", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                    tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--raise)" }}
                    contentStyle={{
                      backgroundColor: "var(--raise)",
                      borderColor: "var(--line)",
                      borderRadius: "8px",
                      color: "var(--ink)",
                      fontSize: "12px",
                    }}
                    formatter={(val) => [
                      `Rs ${formatNumber(Number(val), 0)}`,
                      "Per Tola",
                    ]}
                  />
                  <Bar
                    dataKey="perTola"
                    fill="var(--accent)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={26}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      )}

      {/* Column 2: Horizontal Paired Bar Chart (Currency Interbank vs Open Sell) */}
      {state === "loading" ? (
        <SkeletonCard rows={5} />
      ) : state === "error" ? (
        <ErrorBlock title="Currency comparison unavailable" onRetry={onRetry} />
      ) : (
        <section
          aria-labelledby="currency-bars-title"
          className="flex flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="currency-bars-title"
                  className="text-[15px] font-semibold text-[var(--ink)]"
                >
                  Currency rates
                </h2>
                <p className="text-[12px] text-[var(--muted)]">
                  Interbank vs Open sell (PKR)
                </p>
              </div>
              <OriginLabelBadge
                origin={state === "stale" ? "stale" : currency.origin}
                staleTime={formatPktTimeOnly(currency.updatedAt)}
              />
            </div>

            <div className="mt-3 h-[195px] w-full">
              {currencyBarData.length === 0 ? (
                <div className="flex h-full items-center justify-center rounded-[10px] border border-dashed border-[var(--line)] bg-[var(--raise)] text-[13px] text-[var(--muted)]">
                  Currency data unavailable
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={currencyBarData}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: -12, bottom: 0 }}
                    barGap={2}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="code"
                      stroke="var(--muted)"
                      tick={{ fill: "var(--muted)", fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--raise)" }}
                      contentStyle={{
                        backgroundColor: "var(--raise)",
                        borderColor: "var(--line)",
                        borderRadius: "8px",
                        color: "var(--ink)",
                        fontSize: "12px",
                      }}
                      formatter={(val, name) => [
                        `Rs ${formatNumber(Number(val), 2)}`,
                        name === "interbank" ? "Interbank" : "Open sell",
                      ]}
                    />
                    <Bar
                      dataKey="interbank"
                      fill="var(--accent)"
                      radius={[0, 3, 3, 0]}
                      barSize={8}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="openSell"
                      fill="var(--accent-soft)"
                      radius={[0, 3, 3, 0]}
                      barSize={8}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-4 text-[12px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]"
              />
              Interbank
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent-soft)]"
              />
              Open sell
            </span>
          </div>
        </section>
      )}

      {/* Column 3: Hero Trend Line Chart */}
      <TrendChartCard historyMap={history} state={state} onRetry={onRetry} />
    </div>
  );
}
