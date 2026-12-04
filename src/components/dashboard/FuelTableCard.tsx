import React from "react";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { formatNumber, formatPktTimeOnly } from "@/lib/rates/format";
import type { BlockState, FuelBoardData } from "@/lib/rates/types";

interface FuelTableCardProps {
  data: FuelBoardData;
  state: BlockState;
  onRetry?: () => void;
}

export function FuelTableCard({ data, state, onRetry }: FuelTableCardProps) {
  if (state === "loading") {
    return <SkeletonCard rows={4} />;
  }

  if (state === "error") {
    return <ErrorBlock title="Fuel rates unavailable" onRetry={onRetry} />;
  }

  const effectiveOrigin = state === "stale" ? "stale" : data.origin;

  return (
    <section
      id="fuel"
      aria-labelledby="fuel-board-title"
      className="flex h-full flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2
              id="fuel-board-title"
              className="text-[16px] font-semibold text-[var(--ink)]"
            >
              Fuel
            </h2>
            <span className="text-[12px] text-[var(--muted)]">PKR / litre</span>
          </div>
          <OriginLabelBadge
            origin={effectiveOrigin}
            effectiveDate={data.effectiveDate}
            staleTime={formatPktTimeOnly(data.updatedAt)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
                <th scope="col" className="py-2.5 pr-3 font-medium">
                  Product
                </th>
                <th scope="col" className="px-2 py-2.5 text-right font-medium">
                  Price
                </th>
                <th scope="col" className="py-2.5 pl-2 text-right font-medium">
                  24h
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {data.rows.map((row) => (
                <tr key={row.symbol}>
                  <td className="py-3 pr-3 text-[var(--ink)]">{row.product}</td>
                  <td className="px-2 py-3 text-right font-semibold tabular-nums text-[var(--ink)]">
                    {formatNumber(row.pricePkr, 2)}
                  </td>
                  <td className="py-3 pl-2 text-right">
                    <DeltaBadge
                      changePercent={row.changePercent}
                      direction={row.direction}
                      className="justify-end text-[12px] font-medium"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 border-t border-[var(--line)] pt-3 text-[12px] text-[var(--muted)]">
        {data.isStatic && data.effectiveDate
          ? `Static config values effective ${data.effectiveDate}.`
          : "Static fallback values are labelled with their effective date."}
      </p>
    </section>
  );
}
