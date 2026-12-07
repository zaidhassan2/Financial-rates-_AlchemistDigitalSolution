import { describe, expect, it } from "vitest";
import { runJob, type RatesStore, type StoredRate, type RateWrite, type JobLogWrite } from "../run-job";
import type { NormalizedRate, SourceAdapter } from "../types";

/** In-memory RatesStore for runner tests. */
class MemStore implements RatesStore {
  rates = new Map<string, StoredRate & { write: RateWrite }>();
  history = new Map<string, { priceUsd: number | null; pricePkr: number | null; recordedAt: string }[]>();
  logs: JobLogWrite[] = [];
  private seq = 0;

  async listRates() {
    return [...this.rates.values()].map((r) => {
      const { write: _w, ...rest } = r;
      void _w;
      return rest;
    });
  }
  async findRateId(symbol: string, scope: string) {
    return this.rates.get(`${symbol}|${scope}`)?.id ?? null;
  }
  async historyValueBefore(rateId: string, beforeIso: string) {
    const pts = (this.history.get(rateId) ?? [])
      .filter((p) => p.recordedAt <= beforeIso)
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
    const p = pts[0];
    return p ? { priceUsd: p.priceUsd, pricePkr: p.pricePkr } : null;
  }
  async upsertRate(rate: RateWrite) {
    const key = `${rate.symbol}|${rate.marketScope}`;
    const existing = this.rates.get(key);
    const id = existing?.id ?? `id-${++this.seq}`;
    const head = rate.pricePkr ?? rate.priceUsd ?? rate.sellPrice ?? rate.buyPrice;
    this.rates.set(key, {
      id,
      symbol: rate.symbol,
      marketScope: rate.marketScope,
      priceUsd: rate.priceUsd,
      pricePkr: rate.pricePkr,
      buyPrice: rate.buyPrice,
      sellPrice: rate.sellPrice,
      changeValue: rate.changeValue,
      changePercent: rate.changePercent,
      updatedAt: new Date().toISOString(),
      write: rate,
    });
    void head;
    return id;
  }
  async appendHistory(rateId: string, point: { priceUsd: number | null; pricePkr: number | null }) {
    const arr = this.history.get(rateId) ?? [];
    arr.push({ ...point, recordedAt: new Date().toISOString() });
    this.history.set(rateId, arr);
  }
  async insertLog(log: JobLogWrite) {
    this.logs.push(log);
  }
}

function adapter(
  id: string,
  role: "primary" | "fallback",
  rates: NormalizedRate[] | (() => Promise<NormalizedRate[]>)
): SourceAdapter {
  return {
    id,
    role,
    sourceName: id,
    fetchRates: typeof rates === "function" ? rates : async () => rates,
  };
}

function sampleRate(symbol = "XAU_USD_OZ", priceUsd = 4000): NormalizedRate {
  return {
    symbol,
    name: "Gold spot",
    category: "gold",
    marketScope: "international",
    purityKarat: null,
    unit: "USD/oz",
    buyPrice: null,
    sellPrice: null,
    priceUsd,
    pricePkr: null,
    changeValue: null,
    changePercent: null,
    sourceName: "test",
    isEstimated: false,
    effectiveDate: null,
  };
}

describe("runJob fallback behaviour", () => {
  it("primary success → status success, primary role", async () => {
    const store = new MemStore();
    const res = await runJob(
      "gold_international",
      [adapter("good", "primary", [sampleRate()]), adapter("bad", "fallback", async () => { throw new Error("no"); })],
      store
    );
    expect(res.status).toBe("success");
    expect(res.sourceRole).toBe("primary");
    expect(res.recordsUpdated).toBe(1);
    expect(store.logs).toHaveLength(1);
    expect(store.logs[0]!.status).toBe("success");
  });

  it("primary fails → fallback used, log says fallback_used", async () => {
    const store = new MemStore();
    const res = await runJob(
      "gold_international",
      [
        adapter("bad", "primary", async () => { throw new Error("primary down"); }),
        adapter("good", "fallback", [sampleRate("XAU_USD_OZ", 4100)]),
      ],
      store
    );
    expect(res.status).toBe("fallback_used");
    expect(res.sourceRole).toBe("fallback");
    expect(res.rates[0]?.priceUsd).toBe(4100);
    expect(store.logs[0]!.status).toBe("fallback_used");
    expect(store.logs[0]!.activeSource).toBe("good");
  });

  it("primary returns only invalid rates → fallback used", async () => {
    const store = new MemStore();
    const res = await runJob(
      "gold_international",
      [
        adapter("bad", "primary", [sampleRate("XAU_USD_OZ", -1)]),
        adapter("good", "fallback", [sampleRate("XAU_USD_OZ", 3900)]),
      ],
      store
    );
    expect(res.status).toBe("fallback_used");
  });

  it("both fail → status failed, last good value kept (row untouched)", async () => {
    const store = new MemStore();
    // Seed a previous good value.
    await store.upsertRate({
      category: "gold", marketScope: "international", symbol: "XAU_USD_OZ",
      name: "Gold spot", purityKarat: null, unit: "USD/oz",
      buyPrice: null, sellPrice: null, priceUsd: 3800, pricePkr: null,
      changeValue: null, changePercent: null, sourceName: "old",
      isEstimated: false, effectiveDate: null,
    });
    const before = await store.listRates();

    const res = await runJob(
      "gold_international",
      [
        adapter("bad1", "primary", async () => { throw new Error("down"); }),
        adapter("bad2", "fallback", async () => { throw new Error("down"); }),
      ],
      store
    );
    expect(res.status).toBe("failed");
    expect(res.recordsUpdated).toBe(0);
    const after = await store.listRates();
    expect(after).toHaveLength(1);
    expect(after[0]!.priceUsd).toBe(3800); // unchanged — kept as stale later
    expect(before).toHaveLength(1);
    expect(store.logs[0]!.status).toBe("failed");
    expect(store.logs[0]!.errorMessage).toContain("bad2");
  });

  it("rejects >30% move and falls back to secondary", async () => {
    const store = new MemStore();
    await store.upsertRate({
      category: "gold", marketScope: "international", symbol: "XAU_USD_OZ",
      name: "Gold spot", purityKarat: null, unit: "USD/oz",
      buyPrice: null, sellPrice: null, priceUsd: 4000, pricePkr: null,
      changeValue: null, changePercent: null, sourceName: "old",
      isEstimated: false, effectiveDate: null,
    });
    const res = await runJob(
      "gold_international",
      [
        adapter("spike", "primary", [sampleRate("XAU_USD_OZ", 9999)]), // +150%
        adapter("sane", "fallback", [sampleRate("XAU_USD_OZ", 4010)]),
      ],
      store
    );
    expect(res.status).toBe("fallback_used");
    expect(res.rates[0]?.priceUsd).toBe(4010);
  });

  it("does not false-reject when pricePkr appears on a USD-priced rate", async () => {
    const store = new MemStore();
    // Previous BTC row: USD price only, no PKR yet.
    await store.upsertRate({
      category: "crypto", marketScope: "international", symbol: "BTC",
      name: "Bitcoin", purityKarat: null, unit: "USD",
      buyPrice: null, sellPrice: null, priceUsd: 46000, pricePkr: null,
      changeValue: null, changePercent: null, sourceName: "old",
      isEstimated: false, effectiveDate: null,
    });
    // New rate gains pricePkr — headline must stay USD-comparable.
    const res = await runJob(
      "crypto",
      [adapter("cg", "primary", [{
        ...sampleRate("BTC", 46500),
        category: "crypto",
        name: "Bitcoin",
        unit: "USD",
        pricePkr: 46500 * 276.75,
      }])],
      store
    );
    expect(res.status).toBe("success");
    expect(res.recordsUpdated).toBe(1);
  });

  it("computes 24h change from history when available", async () => {
    const store = new MemStore();
    const id = await store.upsertRate({
      category: "gold", marketScope: "international", symbol: "XAU_USD_OZ",
      name: "Gold spot", purityKarat: null, unit: "USD/oz",
      buyPrice: null, sellPrice: null, priceUsd: 4000, pricePkr: null,
      changeValue: null, changePercent: null, sourceName: "old",
      isEstimated: false, effectiveDate: null,
    });
    // History point 25h ago at 3800.
    store.history.set(id, [{
      priceUsd: 3800, pricePkr: null,
      recordedAt: new Date(Date.now() - 25 * 3600 * 1000).toISOString(),
    }]);
    const res = await runJob(
      "gold_international",
      [adapter("good", "primary", [sampleRate("XAU_USD_OZ", 4000)])],
      store
    );
    expect(res.status).toBe("success");
    const row = [...store.rates.values()][0]!;
    expect(row.write.changeValue).toBeCloseTo(200, 5);
    expect(row.write.changePercent).toBeCloseTo((200 / 3800) * 100, 3);
  });
});
