import React from "react";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { formatNumber, formatPktTimeOnly } from "@/lib/rates/format";
import type { BlockState, CurrencyBoardData } from "@/lib/rates/types";

interface CurrencyTableCardProps {
  data: CurrencyBoardData;
  state: BlockState;
  onRetry?: () => void;
}

export function CurrencyTableCard({
  data,
  state,
  onRetry,
}: CurrencyTableCardProps) {
  if (state === "loading") {
    return <SkeletonCard rows={5} />;
  }

  if (state === "error") {
    return <ErrorBlock title="Currency rates unavailable" onRetry={onRetry} />;
  }

  const effectiveOrigin = state === "stale" ? "stale" : data.origin;

  return (
    <section
      id="currency"
      aria-labelledby="currency-board-title"
      className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2
            id="currency-board-title"
            className="text-[16px] font-semibold text-[var(--ink)]"
          >
            Currency
          </h2>
          <span className="text-[12px] text-[var(--muted)]">PKR</span>
        </div>
        <OriginLabelBadge
          origin={effectiveOrigin}
          staleTime={formatPktTimeOnly(data.updatedAt)}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
              <th scope="col" className="py-2.5 pr-2 font-medium">
                Code
              </th>
              <th scope="col" className="px-2 py-2.5 text-right font-medium">
                Interbank
              </th>
              <th scope="col" className="px-2 py-2.5 text-right font-medium">
                Open buy
              </th>
              <th scope="col" className="px-2 py-2.5 text-right font-medium">
                Open sell
              </th>
              <th scope="col" className="py-2.5 pl-2 text-right font-medium">
                24h
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {data.rows.map((row) => (
              <tr key={row.code}>
                <td className="py-2.5 pr-2 font-semibold text-[var(--ink)]">
                  {row.code}
                </td>
                <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-[var(--ink)]">
                  {formatNumber(row.interbankPkr, 2)}
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums text-[var(--ink)]">
                  {formatNumber(row.openBuyPkr, 2)}
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums text-[var(--ink)]">
                  {formatNumber(row.openSellPkr, 2)}
                </td>
                <td className="py-2.5 pl-2 text-right">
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
    </section>
  );
}
