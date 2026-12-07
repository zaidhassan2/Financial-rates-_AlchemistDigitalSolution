"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { RateTrendCard } from "@/components/charts/RateTrendCard";
import { DeltaBadge } from "@/components/common/DeltaBadge";
import { ErrorBlock, OriginLabelBadge, SkeletonCard } from "@/components/common/StateCard";
import { fetchCategoryRates } from "@/lib/api";
import { formatNumber, formatPktDateTime, formatPktTimeOnly } from "@/lib/rates/format";
import { directionFromChange } from "@/lib/rates/format";
import type { Rate } from "@/lib/contract";
import type { BlockState } from "@/lib/rates/types";

export function PsxPage() {
  const [state, setState] = useState<BlockState>("loading");
  const [rate, setRate] = useState<Rate | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setState("loading");
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await fetchCategoryRates("psx");
      if (cancelled) return;
      if ("error" in res) {
        setState("error");
        return;
      }
      const all = [...res.data.international, ...res.data.pakistan];
      const kse = all.find((r) => r.symbol === "KSE100") ?? null;
      if (!kse) {
        setState("empty");
        return;
      }
      setRate(kse);
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const direction = directionFromChange(rate?.changePercent ?? null);

  return (
    <SiteShell>
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">
          Pakistan Stock Exchange
        </h1>
        <p className="text-[12px] text-[var(--muted)]">
          KSE-100 index value and daily change.
        </p>
      </div>

      <div className="space-y-4">
        {state === "loading" ? (
          <>
            <SkeletonCard rows={3} />
            <SkeletonCard rows={5} />
          </>
        ) : state === "error" ? (
          <ErrorBlock title="PSX data unavailable" onRetry={reload} />
        ) : state === "empty" ? (
          <ErrorBlock
            title="No PSX data published yet"
            message="The KSE-100 quote will appear once the exchange feed connects."
          />
        ) : rate ? (
          <>
            <section
              aria-labelledby="kse100-hero"
              className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2
                    id="kse100-hero"
                    className="text-[15px] font-semibold text-[var(--ink)]"
                  >
                    KSE-100 Index
                  </h2>
                  <p className="text-[12px] text-[var(--muted)]">
                    Pakistan Stock Exchange
                  </p>
                </div>
                <OriginLabelBadge
                  origin={rate.status === "live" ? "live" : rate.status}
                  staleTime={formatPktTimeOnly(rate.updatedAt)}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
                <p className="text-[32px] leading-none font-bold tabular-nums text-[var(--accent)] min-[700px]:text-[40px]">
                  {rate.pricePkr !== null
                    ? formatNumber(rate.pricePkr, 0)
                    : "Unavailable"}
                </p>
                <div className="flex items-center gap-4 pb-1 text-[14px]">
                  <DeltaBadge
                    changePercent={rate.changePercent}
                    direction={direction}
                    className="text-[14px] font-semibold"
                  />
                  {rate.changeValue !== null ? (
                    <span className="tabular-nums text-[var(--muted)]">
                      {rate.changeValue > 0 ? "+" : ""}
                      {formatNumber(rate.changeValue, 0)} pts
                    </span>
                  ) : null}
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3 text-[12px] min-[700px]:grid-cols-4">
                <div>
                  <dt className="text-[var(--muted)]">Source</dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink)]">
                    {rate.sourceName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--muted)]">Last updated</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-[var(--ink)]">
                    {formatPktDateTime(rate.updatedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--muted)]">Status</dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink)] capitalize">
                    {rate.status}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--muted)]">Unit</dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink)]">
                    {rate.unit}
                  </dd>
                </div>
              </dl>
            </section>

            <RateTrendCard
              symbol="KSE100"
              title="KSE-100 trend"
              unitLabel="Index points"
              valueKey="pricePkr"
              decimals={0}
            />
          </>
        ) : null}
      </div>
    </SiteShell>
  );
}

