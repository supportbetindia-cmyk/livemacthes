import type { NextRequest } from "next/server";
import { getFixtures } from "@/lib/cricket";
import { isCursor, isFormat } from "@/lib/fixtures";
import { json } from "@/app/api/v1/respond";

// Upcoming matches, 20 at a time: ?type=test|odi|t20 (optional) & ?after=<the previous page's `next`> (optional).
export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type") ?? undefined;
  const after = request.nextUrl.searchParams.get("after") ?? undefined;
  if ((type !== undefined && !isFormat(type)) || (after !== undefined && !isCursor(after))) {
    return Response.json({ error: "Invalid type or after." }, { status: 400 });
  }
  return json(() => getFixtures(type, after));
}
