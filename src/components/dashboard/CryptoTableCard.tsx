import React from "react";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { formatNumber, formatPktTimeOnly } from "@/lib/rates/format";
import type { BlockState, CryptoBoardData } from "@/lib/rates/types";

interface CryptoTableCardProps {
  data: CryptoBoardData;
  state: BlockState;
  onRetry?: () => void;
}

export function CryptoTableCard({
  data,
  state,
  onRetry,
}: CryptoTableCardProps) {
  if (state === "loading") {
    return <SkeletonCard rows={3} />;
  }

  if (state === "error") {
    return <ErrorBlock title="Crypto rates unavailable" onRetry={onRetry} />;
  }

  const effectiveOrigin = state === "stale" ? "stale" : data.origin;

  return (
    <section
      id="crypto"
      aria-labelledby="crypto-board-title"
      className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="crypto-board-title"
          className="text-[16px] font-semibold text-[var(--ink)]"
        >
          Crypto
        </h2>
        <OriginLabelBadge
          origin={effectiveOrigin}
          staleTime={formatPktTimeOnly(data.updatedAt)}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Asset
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                USD
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                PKR
              </th>
              <th scope="col" className="py-2.5 pl-4 text-right font-medium">
                24h
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {data.rows.map((row) => (
              <tr key={row.symbol}>
                <td className="py-3 pr-4 font-medium text-[var(--ink)]">
                  {row.name}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--ink)]">
                  {formatNumber(row.priceUsd, 2)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[var(--ink)]">
                  {formatNumber(row.pricePkr, 0)}
                </td>
                <td className="py-3 pl-4 text-right">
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
