"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { CurrencyTableCard } from "@/components/dashboard/CurrencyTableCard";
import { CurrencyConverterCard } from "@/components/dashboard/CurrencyConverterCard";
import { RateTrendCard } from "@/components/charts/RateTrendCard";
import { ErrorBlock, SkeletonCard } from "@/components/common/StateCard";
import { fetchCategoryRates } from "@/lib/api";
import { buildCurrencyBoard, EMPTY_GROUPED } from "@/lib/view-model";
import { EMPTY_DASHBOARD_PAYLOAD } from "@/lib/preview/ui-fixture";
import type { BlockState, CurrencyBoardData } from "@/lib/rates/types";

export function CurrencyPage() {
  const [state, setState] = useState<BlockState>("loading");
  const [data, setData] = useState<CurrencyBoardData>(
    EMPTY_DASHBOARD_PAYLOAD.currency
  );
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setState("loading");
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await fetchCategoryRates("currency");
      if (cancelled) return;
      if ("error" in res) {
        setState("error");
        return;
      }
      const hasData =
        res.data.international.length + res.data.pakistan.length > 0;
      if (!hasData) {
        setState("empty");
        return;
      }
      const grouped: typeof EMPTY_GROUPED = {
        ...EMPTY_GROUPED,
        currency: res.data,
      };
      setData(buildCurrencyBoard(grouped));
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return (
    <SiteShell>
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">
          Currency
        </h1>
        <p className="text-[12px] text-[var(--muted)]">
          PKR exchange rates — interbank and open market buy/sell for USD, EUR,
          GBP, SAR and AED.
        </p>
      </div>

      <div className="space-y-4">
        {state === "loading" ? (
          <>
            <SkeletonCard rows={5} />
            <SkeletonCard rows={4} />
          </>
        ) : state === "error" ? (
          <ErrorBlock title="Currency rates unavailable" onRetry={reload} />
        ) : state === "empty" ? (
          <ErrorBlock
            title="No currency rates published yet"
            message="Rates will appear here once the exchange feeds are connected."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <CurrencyTableCard data={data} state="ready" />
              </div>
              <CurrencyConverterCard currencyData={data} state="ready" />
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <RateTrendCard
                symbol="USD_PKR"
                title="USD/PKR trend"
                unitLabel="PKR per USD (interbank)"
                scope="pakistan_interbank"
                valueKey="pricePkr"
                decimals={2}
              />
              <RateTrendCard
                symbol="EUR_PKR"
                title="EUR/PKR trend"
                unitLabel="PKR per Euro (interbank)"
                scope="pakistan_interbank"
                valueKey="pricePkr"
                decimals={2}
              />
            </div>

            <div className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5">
              <h2 className="mb-3 text-[16px] font-semibold text-[var(--ink)]">
                About these rates
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-[13px] leading-relaxed text-[var(--muted)]">
                <li>
                  <strong className="text-[var(--ink)]">Interbank</strong> rates
                  are the TT (telegraphic transfer) buying and selling rates
                  published for banks.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Open market</strong> buy
                  and sell rates are cash market quotes from licensed money
                  changers.
                </li>
                <li>
                  The converter uses the interbank mid reference. Your bank or
                  dealer rate will differ.
                </li>
              </ul>
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}


