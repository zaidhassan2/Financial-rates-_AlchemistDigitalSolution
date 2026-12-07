"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { CryptoTableCard } from "@/components/dashboard/CryptoTableCard";
import { RateTrendCard } from "@/components/charts/RateTrendCard";
import { ErrorBlock, SkeletonCard } from "@/components/common/StateCard";
import { fetchCategoryRates } from "@/lib/api";
import { buildCryptoBoard, EMPTY_GROUPED } from "@/lib/view-model";
import { EMPTY_DASHBOARD_PAYLOAD } from "@/lib/preview/ui-fixture";
import type { BlockState, CryptoBoardData } from "@/lib/rates/types";

const CHARTS = [
  { symbol: "BTC", title: "Bitcoin trend", unit: "USD", decimals: 0 },
  { symbol: "ETH", title: "Ethereum trend", unit: "USD", decimals: 2 },
  { symbol: "USDT", title: "Tether trend", unit: "USD", decimals: 4 },
] as const;

export function CryptoPage() {
  const [state, setState] = useState<BlockState>("loading");
  const [data, setData] = useState<CryptoBoardData>(
    EMPTY_DASHBOARD_PAYLOAD.crypto
  );
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setState("loading");
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await fetchCategoryRates("crypto");
      if (cancelled) return;
      if ("error" in res) {
        setState("error");
        return;
      }
      const hasData = res.data.international.length > 0;
      if (!hasData) {
        setState("empty");
        return;
      }
      const grouped = { ...EMPTY_GROUPED, crypto: res.data };
      setData(buildCryptoBoard(grouped));
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return (
    <SiteShell>
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">Crypto</h1>
        <p className="text-[12px] text-[var(--muted)]">
          Bitcoin, Ethereum and Tether prices in USD and PKR.
        </p>
      </div>

      <div className="space-y-4">
        {state === "loading" ? (
          <>
            <SkeletonCard rows={3} />
            <SkeletonCard rows={5} />
          </>
        ) : state === "error" ? (
          <ErrorBlock title="Crypto rates unavailable" onRetry={reload} />
        ) : state === "empty" ? (
          <ErrorBlock
            title="No crypto rates published yet"
            message="Prices will appear here once the crypto feed is connected."
          />
        ) : (
          <>
            <CryptoTableCard data={data} state="ready" />

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {CHARTS.map((c) => (
                <RateTrendCard
                  key={c.symbol}
                  symbol={c.symbol}
                  title={c.title}
                  unitLabel={`${c.unit} price`}
                  valueKey="priceUsd"
                  decimals={c.decimals}
                />
              ))}
            </div>

            <p className="text-[12px] text-[var(--muted)]">
              PKR values are derived from the latest USD/PKR interbank rate.
              Crypto markets trade 24/7; prices update continuously.
            </p>
          </>
        )}
      </div>
    </SiteShell>
  );
}
