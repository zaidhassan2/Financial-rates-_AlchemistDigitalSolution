import { getCategoryRates } from "@/lib/db/supabase";
import { okJson, errJson, optionsResponse, latestUpdatedAt } from "@/lib/api/http";
import { CATEGORY_ORDER } from "@/lib/contract";
import type { Category } from "@/lib/contract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  const { category } = await params;
  if (!CATEGORY_ORDER.includes(category as Category)) {
    return errJson("not_found", "Unknown category.", 404);
  }
  try {
    const data = await getCategoryRates(category as Category);
    const all = [...data.international, ...data.pakistan];
    return okJson(data, latestUpdatedAt(all));
  } catch (e) {
    console.error("[api] src/app/api/rates/[category]/route.ts:", e);
    return errJson("internal_error", "Failed to load rates.", 500);
  }
}

export { optionsResponse as OPTIONS };
