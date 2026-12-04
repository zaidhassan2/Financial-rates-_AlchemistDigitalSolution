import React from "react";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { formatNumber, formatPktTimeOnly, formatUsd } from "@/lib/rates/format";
import type { BlockState, GoldKarat, MetalBoardData } from "@/lib/rates/types";

interface MetalBoardProps {
  id?: string;
  title: string;
  data: MetalBoardData;
  state: BlockState;
  onRetry?: () => void;
}

const KARAT_DOT_COLORS: Record<GoldKarat, string> = {
  24: "bg-[var(--viz-sky)]",
  22: "bg-[var(--viz-lime)]",
  21: "bg-[var(--viz-orchid)]",
  18: "bg-[var(--viz-amber)]",
};

function PurityMatrixPanel({ data }: { data: MetalBoardData }) {
  return (
    <div className="border-t border-[var(--line)] px-5 py-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] font-semibold text-[var(--ink)]">
          Purity matrix (parts pure out of 24)
        </p>
        <p className="text-[12px] text-[var(--muted)]">
          Proportional karat composition
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[900px]:grid-cols-12 min-[900px]:items-center">
        {/* Left dot matrix (24 circles per karat) */}
        <div className="space-y-2 min-[900px]:col-span-8">
          {data.rows.map((row) => {
            const k = row.karat ?? 24;
            const dotColor = KARAT_DOT_COLORS[k];
            return (
              <div key={row.label} className="flex items-center gap-2.5">
                <span className="w-8 shrink-0 text-[12px] font-semibold tabular-nums text-[var(--muted)]">
                  {row.label}
                </span>
                <div
                  aria-label={`${k} of 24 parts pure`}
                  className="flex flex-wrap gap-1.5"
                >
                  {Array.from({ length: 24 }).map((_, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`h-3 w-3 rounded-full min-[700px]:h-3.5 min-[700px]:w-3.5 ${
                        idx < k ? dotColor : "bg-[var(--raise)]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right matrix legend matching image's 120M / 85M / 140M / 65M column */}
        <div className="grid grid-cols-2 gap-3 min-[900px]:col-span-4 min-[900px]:grid-cols-1">
          {data.rows.map((row) => {
            const k = row.karat ?? 24;
            const dotColor = KARAT_DOT_COLORS[k];
            return (
              <div key={row.label} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 rounded-full ${dotColor}`}
                />
                <div className="min-w-0">
                  <p className="text-[14px] leading-tight font-bold tabular-nums text-[var(--ink)]">
                    {row.perTolaPkr !== null
                      ? `Rs ${formatNumber(row.perTolaPkr, 0)}`
                      : "–"}
                  </p>
                  <p className="text-[12px] text-[var(--muted)]">
                    {row.label} · {k}/24 pure
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MetalBoard({
  id,
  title,
  data,
  state,
  onRetry,
}: MetalBoardProps) {
  const isGold = data.metal === "gold";
  const effectiveOrigin = state === "stale" ? "stale" : data.origin;

  return (
    <section id={id} aria-labelledby={`${data.metal}-board-title`}>
      {state === "loading" ? (
        <SkeletonCard rows={isGold ? 5 : 2} />
      ) : state === "error" ? (
        <ErrorBlock title={`${title} unavailable`} onRetry={onRetry} />
      ) : (
        <div className="overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--card)]">
          {/* Card header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-5 py-3.5">
            <h2
              id={`${data.metal}-board-title`}
              className="text-[16px] font-semibold text-[var(--ink)]"
            >
              {title}
            </h2>
            <OriginLabelBadge
              origin={effectiveOrigin}
              staleTime={formatPktTimeOnly(data.updatedAt)}
            />
          </div>

          <div className="grid grid-cols-1 min-[700px]:grid-cols-12">
            {/* Left international spot panel */}
            <div className="border-b border-[var(--line)] bg-[var(--raise)] p-5 min-[700px]:col-span-3 min-[700px]:border-r min-[700px]:border-b-0">
              <p className="text-[12px] font-medium text-[var(--muted)]">
                International spot · {isGold ? "Gold" : "Silver"}
              </p>
              <p className="mt-2 text-[20px] leading-tight font-bold tabular-nums text-[var(--accent)] min-[700px]:text-[28px]">
                {data.spotUsdPerOz !== null
                  ? formatUsd(data.spotUsdPerOz, 2)
                  : "Unavailable"}
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                per troy ounce
              </p>

              <div className="mt-2.5 text-[12px]">
                <DeltaBadge
                  changePercent={data.spotChangePercent}
                  direction={data.spotDirection}
                />
              </div>

              <p className="mt-2.5 text-[12px] tabular-nums text-[var(--muted)]">
                {data.spotUsdPerGram !== null ? (
                  <>
                    <span className="font-semibold text-[var(--ink)]">
                      {formatUsd(data.spotUsdPerGram, 2)}
                    </span>{" "}
                    per gram
                  </>
                ) : (
                  "Per gram unavailable"
                )}
              </p>
            </div>

            {/* Right Pakistan table */}
            <div className="overflow-x-auto min-[700px]:col-span-9">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
                    <th scope="col" className="px-5 py-3 font-medium">
                      Pakistan {isGold ? "gold" : "silver"} (PKR)
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Per Tola
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Per 10 g
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">
                      24h
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {data.rows.map((row) => {
                    const purityRatio = row.karat
                      ? Math.round((row.karat / 24) * 100)
                      : null;

                    return (
                      <tr key={row.label}>
                        <td className="px-5 py-3 font-medium text-[var(--ink)]">
                          <div className="flex items-center gap-3">
                            <span className="min-w-[36px]">{row.label}</span>
                            {purityRatio !== null ? (
                              <span
                                aria-label={`${row.karat} of 24 parts pure`}
                                className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-[var(--raise)] sm:inline-block"
                              >
                                <span
                                  className="block h-full rounded-full bg-[var(--accent)]"
                                  style={{ width: `${purityRatio}%` }}
                                />
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink)]">
                          {formatNumber(row.perTolaPkr, 0)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-[var(--ink)]">
                          {formatNumber(row.per10gPkr, 0)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <DeltaBadge
                            changePercent={row.changePercent}
                            direction={row.direction}
                            className="justify-end text-[12px] font-medium"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {isGold ? <PurityMatrixPanel data={data} /> : null}
        </div>
      )}
    </section>
  );
}
