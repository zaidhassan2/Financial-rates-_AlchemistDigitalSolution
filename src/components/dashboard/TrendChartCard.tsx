"use client";

import React, { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { HISTORY_ASSET_OPTIONS } from "@/lib/preview/ui-fixture";
import { formatNumber, formatPktTimeOnly } from "@/lib/rates/format";
import type {
  BlockState,
  HistoryAssetKey,
  HistorySeries,
} from "@/lib/rates/types";

interface TrendChartCardProps {
  historyMap: Record<HistoryAssetKey, { d7: HistorySeries; d30: HistorySeries }>;
  state: BlockState;
  onRetry?: () => void;
}

function formatYAxisTick(val: number): string {
  if (Math.abs(val) >= 1000) {
    return `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
  }
  return String(val);
}

export function TrendChartCard({
  historyMap,
  state,
  onRetry,
}: TrendChartCardProps) {
  const [asset, setAsset] = useState<HistoryAssetKey>("GOLD_24K_TOLA");
  const [days, setDays] = useState<7 | 30>(7);
  const [viewAsTable, setViewAsTable] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 699px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (state === "loading") {
    return <SkeletonCard rows={6} />;
  }

  if (state === "error") {
    return <ErrorBlock title="Price trend chart unavailable" onRetry={onRetry} />;
  }

  const series = days === 7 ? historyMap[asset].d7 : historyMap[asset].d30;
  const decimals = asset === "USD_PKR" ? 2 : 0;
  const latestPoint =
    series.points.length > 0 ? series.points[series.points.length - 1] : null;

  return (
    <section
      aria-labelledby="trend-chart-title"
      className="flex h-full flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      {/* Top row: Title + Controls */}
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2
              id="trend-chart-title"
              className="text-[15px] font-semibold text-[var(--ink)]"
            >
              {series.title}
            </h2>
            <p className="text-[12px] text-[var(--muted)]">{series.unitLabel}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label htmlFor="chart-asset-select" className="sr-only">
              Select asset trend
            </label>
            <select
              id="chart-asset-select"
              value={asset}
              onChange={(e) => setAsset(e.target.value as HistoryAssetKey)}
              className="min-h-[44px] rounded-[10px] border border-[var(--line)] bg-[var(--raise)] px-2.5 text-[16px] text-[var(--ink)] min-[700px]:text-[12px]"
            >
              {HISTORY_ASSET_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Chart timeframe"
              className="inline-flex overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--raise)]"
            >
              <button
                type="button"
                onClick={() => setDays(7)}
                aria-pressed={days === 7}
                className={`min-h-[44px] px-2.5 text-[12px] font-semibold transition-colors ${
                  days === 7
                    ? "bg-[var(--accent)] text-[var(--ink-on-gold)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                7D
              </button>
              <button
                type="button"
                onClick={() => setDays(30)}
                aria-pressed={days === 30}
                className={`min-h-[44px] px-2.5 text-[12px] font-semibold transition-colors ${
                  days === 30
                    ? "bg-[var(--accent)] text-[var(--ink-on-gold)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                30D
              </button>
            </div>
          </div>
        </div>

        {/* Hero lime-green figure matching image's Asia's Performance card */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="text-[24px] leading-tight font-bold tabular-nums text-[var(--accent)]">
            {latestPoint ? formatNumber(latestPoint.value, decimals) : "Unavailable"}
          </p>
          {state === "stale" ? (
            <OriginLabelBadge
              origin="stale"
              staleTime={formatPktTimeOnly(series.updatedAt)}
            />
          ) : null}
        </div>
      </div>

      {/* Chart / Table / Empty */}
      <div className="mt-3">
        {series.points.length === 0 ? (
          <div className="flex h-[180px] items-center justify-center rounded-[10px] border border-dashed border-[var(--line)] bg-[var(--raise)] px-4 text-center text-[13px] text-[var(--muted)]">
            Collecting data since {series.collectingSince ?? "today"}
          </div>
        ) : viewAsTable ? (
          <div className="max-h-[180px] overflow-y-auto rounded-[10px] border border-[var(--line)]">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead className="sticky top-0 bg-[var(--raise)]">
                <tr className="border-b border-[var(--line)] text-[var(--muted)]">
                  <th scope="col" className="px-3 py-2 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {series.unitLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {series.points.map((pt) => (
                  <tr key={pt.isoDate}>
                    <td className="px-3 py-1.5 text-[var(--ink)]">{pt.dateLabel}</td>
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-[var(--ink)]">
                      {formatNumber(pt.value, decimals)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={series.points}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--line)"
                  strokeDasharray="2 3"
                />
                <XAxis
                  dataKey="dateLabel"
                  stroke="var(--muted)"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--line)" }}
                  interval={isMobile ? "preserveStartEnd" : days === 30 ? 5 : 1}
                  minTickGap={isMobile ? 36 : 18}
                />
                <YAxis
                  stroke="var(--muted)"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                  domain={["auto", "auto"]}
                  tickFormatter={formatYAxisTick}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--raise)",
                    borderColor: "var(--line)",
                    borderRadius: "8px",
                    color: "var(--ink)",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "var(--muted)", marginBottom: "2px" }}
                  formatter={(val) => [
                    formatNumber(Number(val), decimals),
                    series.unitLabel,
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: "var(--accent)",
                    stroke: "var(--card)",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Footer with accessible table toggle + source metadata */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5 text-[12px] text-[var(--muted)]">
        <button
          type="button"
          onClick={() => setViewAsTable((prev) => !prev)}
          disabled={series.points.length === 0}
          className="inline-flex min-h-[44px] items-center font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {viewAsTable ? "View as chart" : "View as table"}
        </button>
        <span className="truncate">
          {series.sourceName}
          {series.updatedAt ? ` · ${formatPktTimeOnly(series.updatedAt)}` : ""}
        </span>
      </div>
    </section>
  );
}
