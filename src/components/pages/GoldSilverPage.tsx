"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { MetalBoard } from "@/components/dashboard/MetalBoard";
import { GoldCalculatorCard } from "@/components/dashboard/GoldCalculatorCard";
import { RateTrendCard } from "@/components/charts/RateTrendCard";
import { ErrorBlock, SkeletonCard } from "@/components/common/StateCard";
import { fetchCategoryRates } from "@/lib/api";
import { buildMetalBoard } from "@/lib/view-model";
import { EMPTY_DASHBOARD_PAYLOAD } from "@/lib/preview/ui-fixture";
import type { Grouped } from "@/lib/contract";
import type { BlockState, MetalBoardData } from "@/lib/rates/types";

export function GoldSilverPage() {
  const [state, setState] = useState<BlockState>("loading");
  const [gold, setGold] = useState<MetalBoardData>(
    EMPTY_DASHBOARD_PAYLOAD.gold
  );
  const [silver, setSilver] = useState<MetalBoardData>(
    EMPTY_DASHBOARD_PAYLOAD.silver
  );
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setState("loading");

    (async () => {
      const [goldRes, silverRes] = await Promise.all([
        fetchCategoryRates("gold"),
        fetchCategoryRates("silver"),
      ]);
      if (cancelled) return;

      if ("error" in goldRes || "error" in silverRes) {
        setState("error");
        return;
      }

      const grouped: Grouped = {
        ...EMPTY_GROUPED,
        gold: goldRes.data,
        silver: silverRes.data,
      };
      const hasData =
        goldRes.data.international.length +
          goldRes.data.pakistan.length +
          silverRes.data.international.length +
          silverRes.data.pakistan.length >
        0;
      if (!hasData) {
        setState("empty");
        setGold(EMPTY_DASHBOARD_PAYLOAD.gold);
        setSilver(EMPTY_DASHBOARD_PAYLOAD.silver);
        return;
      }

      setGold(buildMetalBoard("gold", grouped));
      setSilver(buildMetalBoard("silver", grouped));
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
          Gold &amp; Silver
        </h1>
        <p className="text-[12px] text-[var(--muted)]">
          International spot prices and Pakistan sarafa rates per tola and per
          10 grams.
        </p>
      </div>

      <div className="space-y-4">
        {state === "loading" ? (
          <>
            <SkeletonCard rows={5} />
            <SkeletonCard rows={3} />
          </>
        ) : state === "error" ? (
          <ErrorBlock
            title="Gold & silver rates unavailable"
            onRetry={reload}
          />
        ) : state === "empty" ? (
          <ErrorBlock
            title="No gold or silver rates published yet"
            message="Rates will appear here once the metals feeds are connected."
          />
        ) : (
          <>
            <MetalBoard
              id="gold-board"
              title="Gold: international and Pakistan"
              data={gold}
              state="ready"
            />
            <MetalBoard
              title="Silver"
              data={silver}
              state="ready"
            />

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <RateTrendCard
                symbol="GOLD_24K_TOLA"
                title="Gold 24K trend"
                unitLabel="PKR per Tola"
                valueKey="pricePkr"
                decimals={0}
              />
              <RateTrendCard
                symbol="XAU_USD_OZ"
                title="Gold spot trend"
                unitLabel="USD per troy ounce"
                valueKey="priceUsd"
                decimals={2}
              />
              <RateTrendCard
                symbol="SILVER_TOLA"
                title="Silver trend"
                unitLabel="PKR per Tola"
                valueKey="pricePkr"
                decimals={0}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <GoldCalculatorCard goldData={gold} state="ready" />
              </div>
              <div className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5 lg:col-span-2">
                <h2 className="mb-3 text-[16px] font-semibold text-[var(--ink)]">
                  How Pakistan gold pricing works
                </h2>
                <ul className="list-disc space-y-2 pl-5 text-[13px] leading-relaxed text-[var(--muted)]">
                  <li>
                    International spot (USD per troy ounce) is converted to PKR
                    per gram using the live USD/PKR interbank rate.
                  </li>
                  <li>
                    24K is pure gold; 22K, 21K and 18K are proportional
                    alloys priced at karat ÷ 24 of the 24K rate.
                  </li>
                  <li>
                    1 tola = 11.664 grams. Rates shown per tola and per 10 g
                    use the same underlying gram price.
                  </li>
                  <li>
                    Values marked <strong className="text-[var(--ink)]">Estimated</strong>{" "}
                    are formula-derived until a direct sarafa feed is
                    available.
                  </li>
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}

const EMPTY_GROUPED: Grouped = {
  gold: { international: [], pakistan: [] },
  silver: { international: [], pakistan: [] },
  currency: { international: [], pakistan: [] },
  fuel: { international: [], pakistan: [] },
  crypto: { international: [], pakistan: [] },
  psx: { international: [], pakistan: [] },
};
