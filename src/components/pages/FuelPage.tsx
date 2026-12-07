"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { FuelTableCard } from "@/components/dashboard/FuelTableCard";
import { ErrorBlock, SkeletonCard } from "@/components/common/StateCard";
import { fetchCategoryRates } from "@/lib/api";
import { buildFuelBoard, EMPTY_GROUPED } from "@/lib/view-model";
import { EMPTY_DASHBOARD_PAYLOAD } from "@/lib/preview/ui-fixture";
import { formatPktTimeOnly } from "@/lib/rates/format";
import type { Rate } from "@/lib/contract";
import type { BlockState, FuelBoardData } from "@/lib/rates/types";

export function FuelPage() {
  const [state, setState] = useState<BlockState>("loading");
  const [data, setData] = useState<FuelBoardData>(EMPTY_DASHBOARD_PAYLOAD.fuel);
  const [rates, setRates] = useState<Rate[]>([]);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setState("loading");
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await fetchCategoryRates("fuel");
      if (cancelled) return;
      if ("error" in res) {
        setState("error");
        return;
      }
      const hasData = res.data.pakistan.length > 0;
      if (!hasData) {
        setState("empty");
        return;
      }
      const grouped = { ...EMPTY_GROUPED, fuel: res.data };
      setData(buildFuelBoard(grouped));
      setRates(res.data.pakistan);
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return (
    <SiteShell>
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">Fuel</h1>
        <p className="text-[12px] text-[var(--muted)]">
          Petrol, high-speed diesel, kerosene and light diesel prices per
          litre.
        </p>
      </div>

      <div className="space-y-4">
        {state === "loading" ? (
          <SkeletonCard rows={4} />
        ) : state === "error" ? (
          <ErrorBlock title="Fuel rates unavailable" onRetry={reload} />
        ) : state === "empty" ? (
          <ErrorBlock
            title="No fuel rates published yet"
            message="Prices will appear here once the fuel feed is connected."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <FuelTableCard data={data} state="ready" />
              </div>
              <div className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5">
                <h2 className="mb-3 text-[16px] font-semibold text-[var(--ink)]">
                  Source &amp; effective date
                </h2>
                <dl className="space-y-3 text-[13px]">
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--muted)]">
                      Source
                    </dt>
                    <dd className="mt-0.5 text-[var(--ink)]">
                      {data.sourceName || "Static fuel schedule"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--muted)]">
                      Effective date
                    </dt>
                    <dd className="mt-0.5 tabular-nums text-[var(--ink)]">
                      {data.effectiveDate ?? "–"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-medium text-[var(--muted)]">
                      Last updated
                    </dt>
                    <dd className="mt-0.5 tabular-nums text-[var(--ink)]">
                      {formatPktTimeOnly(data.updatedAt)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 border-t border-[var(--line)] pt-3 text-[12px] text-[var(--muted)]">
                  Fuel prices are revised by OGRA notification, not continuously.
                  Values shown are the latest published schedule.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--card)]">
              <div className="border-b border-[var(--line)] px-5 py-3.5">
                <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                  Per-product detail
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
                      <th scope="col" className="px-5 py-2.5 font-medium">
                        Product
                      </th>
                      <th scope="col" className="px-4 py-2.5 font-medium">
                        Source
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">
                        Effective
                      </th>
                      <th scope="col" className="px-5 py-2.5 text-right font-medium">
                        Updated
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {rates.map((r) => (
                      <tr key={r.symbol}>
                        <td className="px-5 py-2.5 font-medium text-[var(--ink)]">
                          {r.name}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--muted)]">
                          {r.sourceName}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-[var(--muted)]">
                          {r.effectiveDate ?? "–"}
                        </td>
                        <td className="px-5 py-2.5 text-right tabular-nums text-[var(--muted)]">
                          {formatPktTimeOnly(r.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
