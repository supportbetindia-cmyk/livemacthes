import type { NextRequest } from "next/server";
import { getLeagueTeams } from "@/lib/cricket";
import { json } from "@/app/api/v1/respond";

// League teams by name, 60 at a time: ?from=<the previous page's `next`> (optional).
export async function GET(request: NextRequest) {
  const from = request.nextUrl.searchParams.get("from") ?? "0";
  if (!/^\d{1,6}$/.test(from)) return Response.json({ error: "Invalid from." }, { status: 400 });
  return json(() => getLeagueTeams(Number(from)));
}
