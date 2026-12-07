import { getHistory, KNOWN_SYMBOLS } from "@/lib/db/supabase";
import { okJson, errJson, optionsResponse } from "@/lib/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await params;
  const url = new URL(req.url);
  const daysRaw = url.searchParams.get("days") ?? "7";
  const days = Number(daysRaw);
  if (days !== 7 && days !== 30) {
    return errJson("bad_request", "days must be 7 or 30.", 400);
  }
  const scope = url.searchParams.get("scope") ?? undefined;

  if (!KNOWN_SYMBOLS.has(symbol)) {
    return errJson("not_found", "Unknown symbol.", 404);
  }

  try {
    const history = await getHistory(symbol, days as 7 | 30, scope);
    if (!history) {
      return errJson("not_found", "No data for this symbol and scope.", 404);
    }
    const last = history.points.at(-1)?.recordedAt ?? null;
    return okJson(history, last);
  } catch (e) {
    console.error("[api] src/app/api/rates/history/[symbol]/route.ts:", e);
    return errJson("internal_error", "Failed to load history.", 500);
  }
}

export { optionsResponse as OPTIONS };
