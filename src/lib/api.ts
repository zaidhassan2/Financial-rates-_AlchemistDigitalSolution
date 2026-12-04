import type {
  ApiResult,
  Category,
  FeedHealth,
  Grouped,
  History,
  Ok,
  TickerItem,
} from "./contract";
import { FIXTURE_GROUPED } from "@/fixtures/rates";
import { getFixtureHistory } from "@/fixtures/history";
import { FIXTURE_TICKER } from "@/fixtures/ticker";
import { FIXTURE_HEALTH } from "@/fixtures/health";

/**
 * Single client for all market-rate data.
 *
 * When NEXT_PUBLIC_USE_FIXTURES=true the client reads src/fixtures and pages
 * must show a visible "SAMPLE DATA" label. Otherwise it calls the REST
 * endpoints described in the data contract.
 */

export const USE_FIXTURES =
  process.env.NEXT_PUBLIC_USE_FIXTURES === "true";

function ok<T>(data: T, updatedAt: string | null = null): Ok<T> {
  return { data, meta: { updatedAt } };
}

function err<T = never>(code: string, message: string): ApiResult<T> {
  return { error: { code, message } };
}

async function getJson<T>(path: string): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      return err(res.status === 404 ? "not_found" : "http_error", `Request failed (${res.status})`);
    }
    const json = (await res.json()) as ApiResult<T>;
    if ("error" in json) return json;
    return json;
  } catch {
    return err("network_error", "Could not reach the rates API.");
  }
}

export async function fetchAllRates(): Promise<ApiResult<Grouped>> {
  if (USE_FIXTURES) return ok(FIXTURE_GROUPED, "2026-12-01T10:15:00.000Z");
  return getJson<Grouped>("/api/rates/all");
}

export async function fetchCategoryRates(
  category: Category
): Promise<ApiResult<{ international: Grouped[Category]["international"]; pakistan: Grouped[Category]["pakistan"] }>> {
  if (USE_FIXTURES) {
    const group = FIXTURE_GROUPED[category];
    return ok({ international: group.international, pakistan: group.pakistan });
  }
  return getJson(`/api/rates/${category}`);
}

export async function fetchHistory(
  symbol: string,
  days: 7 | 30,
  scope?: string
): Promise<ApiResult<History>> {
  if (USE_FIXTURES) return ok(getFixtureHistory(symbol, days));
  const params = new URLSearchParams({ days: String(days) });
  if (scope) params.set("scope", scope);
  return getJson<History>(`/api/rates/history/${encodeURIComponent(symbol)}?${params}`);
}

export async function fetchTicker(): Promise<ApiResult<TickerItem[]>> {
  if (USE_FIXTURES) return ok(FIXTURE_TICKER, "2026-12-01T10:15:00.000Z");
  return getJson<TickerItem[]>("/api/ticker");
}

export async function fetchFeedHealth(): Promise<ApiResult<FeedHealth[]>> {
  if (USE_FIXTURES) return ok(FIXTURE_HEALTH, "2026-12-01T10:15:00.000Z");
  return getJson<FeedHealth[]>("/api/health/scrapers");
}
