import { getTickerItems } from "@/lib/db/supabase";
import { okJson, errJson, optionsResponse } from "@/lib/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await getTickerItems();
    const latest = items.reduce<string | null>(
      (acc, i) => (acc === null || i.updatedAt > acc ? i.updatedAt : acc),
      null
    );
    return okJson(items, latest);
  } catch (e) {
    console.error("[api] src/app/api/ticker/route.ts:", e);
    return errJson("internal_error", "Failed to load ticker.", 500);
  }
}

export { optionsResponse as OPTIONS };
