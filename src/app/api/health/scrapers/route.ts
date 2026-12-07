import { getFeedHealth } from "@/lib/db/supabase";
import { okJson, errJson, optionsResponse } from "@/lib/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const feeds = await getFeedHealth();
    return okJson(feeds, null);
  } catch {
    // Never leak internal error details through the health endpoint.
    return errJson("internal_error", "Failed to load feed health.", 500);
  }
}

export { optionsResponse as OPTIONS };
