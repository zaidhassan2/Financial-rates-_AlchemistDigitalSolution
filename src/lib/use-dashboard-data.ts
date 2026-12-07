"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAllRates,
  fetchFeedHealth,
  fetchHistory,
  fetchTicker,
} from "./api";
import { buildDashboardPayload, HISTORY_ASSET_KEYS } from "./view-model";
import { EMPTY_DASHBOARD_PAYLOAD } from "./preview/ui-fixture";
import type { BlockState, DashboardRatesPayload } from "./rates/types";
import type { History } from "./contract";

export interface DashboardDataState {
  state: BlockState;
  payload: DashboardRatesPayload;
  reload: () => void;
}

/**
 * Loads the full dashboard payload through the contract API client.
 * Returns fixture-derived data when NEXT_PUBLIC_USE_FIXTURES=true.
 */
export function useDashboardData(): DashboardDataState {
  const [state, setState] = useState<BlockState>("loading");
  const [payload, setPayload] = useState<DashboardRatesPayload>(
    EMPTY_DASHBOARD_PAYLOAD
  );
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setState("loading");
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [ratesRes, tickerRes, healthRes] = await Promise.all([
        fetchAllRates(),
        fetchTicker(),
        fetchFeedHealth(),
      ]);

      if (cancelled) return;

      if ("error" in ratesRes || "error" in tickerRes) {
        setState("error");
        return;
      }

      const grouped = ratesRes.data;
      const tickerItems = tickerRes.data;
      const health = "error" in healthRes ? [] : healthRes.data;

      const hasAnyRate = Object.values(grouped).some(
        (g) => g.international.length + g.pakistan.length > 0
      );
      if (!hasAnyRate) {
        setState("empty");
        setPayload(EMPTY_DASHBOARD_PAYLOAD);
        return;
      }

      // History for the chart assets (7D + 30D).
      const histories: Partial<
        Record<(typeof HISTORY_ASSET_KEYS)[number], { d7: History | null; d30: History | null }>
      > = {};
      await Promise.all(
        HISTORY_ASSET_KEYS.map(async (asset) => {
          const scope =
            asset === "USD_PKR"
              ? "pakistan_interbank"
              : asset === "BTC"
                ? "international"
                : undefined;
          const [d7, d30] = await Promise.all([
            fetchHistory(asset, 7, scope),
            fetchHistory(asset, 30, scope),
          ]);
          histories[asset] = {
            d7: "error" in d7 ? null : d7.data,
            d30: "error" in d30 ? null : d30.data,
          };
        })
      );

      if (cancelled) return;

      setPayload(
        buildDashboardPayload(grouped, tickerItems, health, histories)
      );
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return { state, payload, reload };
}
