import type { NextRequest } from "next/server";
import { getMatchDetail } from "@/lib/cricket";
import { isInnings, isOverCursor, oversPage } from "@/lib/commentary";
import { json } from "@/app/api/v1/respond";

// A match's overs, newest first: ?view=live|over (page size), ?inn=<innings index>, ?before=<the previous page's `next`>.
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const query = request.nextUrl.searchParams;
  const inn = query.get("inn") ?? undefined;
  const before = query.get("before") ?? undefined;
  if ((inn !== undefined && !isInnings(inn)) || (before !== undefined && !isOverCursor(before))) {
    return Response.json({ error: "Invalid inn or before." }, { status: 400 });
  }
  return json(async () => {
    const { commentary } = await getMatchDetail((await ctx.params).id);
    return oversPage(commentary, { view: query.get("view") === "over" ? "over" : "live", innings: inn === undefined ? undefined : Number(inn), before });
  });
}
