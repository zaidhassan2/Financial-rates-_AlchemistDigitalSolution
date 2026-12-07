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
import { ErrorBlock } from "@/components/common/StateCard";
import { fetchHistory } from "@/lib/api";
import { formatNumber, formatPktTimeOnly } from "@/lib/rates/format";
import type { History } from "@/lib/contract";

type LoadState = "loading" | "ready" | "error";

interface RateTrendCardProps {
  symbol: string;
  title: string;
  unitLabel: string;
  valueKey?: "priceUsd" | "pricePkr";
  scope?: string;
  decimals?: number;
}

interface ChartPoint {
  dateLabel: string;
  isoDate: string;
  value: number;
}

function toPoints(history: History, valueKey: "priceUsd" | "pricePkr"): ChartPoint[] {
  return history.points
    .map((p) => {
      const value = p[valueKey];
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
    .filter((p): p is ChartPoint => p !== null);
}

function formatYAxisTick(val: number): string {
  if (Math.abs(val) >= 1000) {
    return `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
  }
  return String(val);
}

/**
 * 7D/30D trend chart for a single contract symbol. Mirrors the visual
 * language of TrendChartCard (card chrome, segmented toggle, tooltip,
 * empty state, view-as-table).
 */
export function RateTrendCard({
  symbol,
  title,
  unitLabel,
  valueKey = "pricePkr",
  scope,
  decimals = 0,
}: RateTrendCardProps) {
  const [days, setDays] = useState<7 | 30>(7);
  const [state, setState] = useState<LoadState>("loading");
  const [history, setHistory] = useState<History | null>(null);
  const [viewAsTable, setViewAsTable] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 699px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchHistory(symbol, days, scope).then((res) => {
      if (cancelled) return;
      if ("error" in res) {
        setState("error");
        setHistory(null);
      } else {
        setState("ready");
        setHistory(res.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [symbol, days, scope]);

  const points = history ? toPoints(history, valueKey) : [];
  const latest = points.at(-1) ?? null;
  const updatedAt = history?.points.at(-1)?.recordedAt ?? null;

  return (
    <section
      aria-labelledby={`trend-${symbol}-title`}
      className="flex h-full flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2
              id={`trend-${symbol}-title`}
              className="text-[15px] font-semibold text-[var(--ink)]"
            >
              {title}
            </h2>
            <p className="text-[12px] text-[var(--muted)]">{unitLabel}</p>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe"
            className="inline-flex overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--raise)]"
          >
            <button
              type="button"
              onClick={() => {
                if (days !== 7) {
                  setDays(7);
                  setState("loading");
                }
              }}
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
              onClick={() => {
                if (days !== 30) {
                  setDays(30);
                  setState("loading");
                }
              }}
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

        <div className="mt-2">
          <p className="text-[24px] leading-tight font-bold tabular-nums text-[var(--accent)]">
            {state === "loading"
              ? "…"
              : latest
                ? formatNumber(latest.value, decimals)
                : "Unavailable"}
          </p>
        </div>
      </div>

      <div className="mt-3">
        {state === "loading" ? (
          <div className="skeleton-block h-[180px] w-full" aria-busy="true" />
        ) : state === "error" ? (
          <ErrorBlock title="Price trend unavailable" />
        ) : points.length === 0 ? (
          <div className="flex h-[180px] items-center justify-center rounded-[10px] border border-dashed border-[var(--line)] bg-[var(--raise)] px-4 text-center text-[13px] text-[var(--muted)]">
            Collecting data
            {history?.collectingSince
              ? ` since ${history.collectingSince.slice(0, 10)}`
              : " — history not yet available"}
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
                    {unitLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {points.map((pt) => (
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
                data={points}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--line)" strokeDasharray="2 3" />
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
                    unitLabel,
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

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5 text-[12px] text-[var(--muted)]">
        <button
          type="button"
          onClick={() => setViewAsTable((prev) => !prev)}
          disabled={points.length === 0}
          className="inline-flex min-h-[44px] items-center font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {viewAsTable ? "View as chart" : "View as table"}
        </button>
        <span className="truncate">
          {symbol}
          {updatedAt ? ` · ${formatPktTimeOnly(updatedAt)}` : ""}
        </span>
      </div>
    </section>
  );
}
