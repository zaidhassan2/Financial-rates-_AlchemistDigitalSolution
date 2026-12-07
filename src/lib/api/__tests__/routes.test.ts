import { describe, expect, it } from "vitest";
import { GET as historyGET } from "@/app/api/rates/history/[symbol]/route";
import { GET as categoryGET } from "@/app/api/rates/[category]/route";
import { GET as cronGET, POST as cronPOST } from "@/app/api/cron/sync/route";

function req(url: string, init?: RequestInit): Request {
  return new Request(url, init);
}

describe("history endpoint validation", () => {
  it("rejects bad days with 400", async () => {
    const res = await historyGET(
      req("http://x/api/rates/history/BTC?days=99"),
      { params: Promise.resolve({ symbol: "BTC" }) }
    );
    expect(res.status).toBe(400);
  });

  it("404s unknown symbol before touching the DB", async () => {
    const res = await historyGET(
      req("http://x/api/rates/history/NOT_A_SYMBOL?days=7"),
      { params: Promise.resolve({ symbol: "NOT_A_SYMBOL" }) }
    );
    expect(res.status).toBe(404);
  });
});

describe("category endpoint validation", () => {
  it("404s unknown category", async () => {
    const res = await categoryGET(req("http://x/api/rates/nope"), {
      params: Promise.resolve({ category: "nope" }),
    });
    expect(res.status).toBe(404);
  });
});

describe("cron sync auth", () => {
  it("rejects missing secret with 401", async () => {
    const res = await cronGET(req("http://x/api/cron/sync?group=fast"));
    expect(res.status).toBe(401);
  });

  it("rejects wrong secret with 401", async () => {
    const res = await cronPOST(
      req("http://x/api/cron/sync?group=all", {
        headers: { authorization: "Bearer wrong" },
      })
    );
    expect(res.status).toBe(401);
  });
});
