import { NextResponse } from "next/server";

/** Shared helpers for contract-shaped API responses + CORS. */

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

export function okJson<T>(data: T, updatedAt: string | null = null): NextResponse {
  return NextResponse.json(
    { data, meta: { updatedAt } },
    { headers: { ...CORS_HEADERS, ...CACHE_HEADERS } }
  );
}

export function errJson(
  code: string,
  message: string,
  status: number
): NextResponse {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: CORS_HEADERS }
  );
}

export function optionsResponse(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/** Latest updatedAt across contract rates, for meta.updatedAt. */
export function latestUpdatedAt(
  rates: { updatedAt: string }[]
): string | null {
  let latest: string | null = null;
  for (const r of rates) {
    if (!latest || r.updatedAt > latest) latest = r.updatedAt;
  }
  return latest;
}
