import { getGroupedRates } from "@/lib/db/supabase";
import { okJson, errJson, optionsResponse } from "@/lib/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const grouped = await getGroupedRates();
    const all = Object.values(grouped).flatMap((g) => [
      ...g.international,
      ...g.pakistan,
    ]);
    let latest: string | null = null;
    for (const r of all) {
      if (!latest || r.updatedAt > latest) latest = r.updatedAt;
    }
    return okJson(grouped, latest);
  } catch (e) {
    console.error("[api] src/app/api/rates/all/route.ts:", e);
    return errJson("internal_error", "Failed to load rates.", 500);
  }
}

export { optionsResponse as OPTIONS };
