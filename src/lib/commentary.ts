import type { BallEvent } from "./provider";

// id = "<innings index>-<over>", e.g. "2-28". It is also the cursor for loading older overs: during play new overs
// appear at the top, so page numbers would repeat overs the reader already has.
export type Over = { id: string; over: number; balls: BallEvent[] };
export type OversPage = { overs: Over[]; next: string | null }; // newest first; next: cursor for older overs, null at the end

export type CommentaryView = "live" | "over";
// "Over by over" is one short row per over, so a screenful needs more of them.
const PAGE_SIZE: Record<CommentaryView, number> = { live: 10, over: 30 };

export const isOverCursor = (value: unknown): value is string => typeof value === "string" && /^\d{1,2}-\d{1,3}$/.test(value);
export const isInnings = (value: unknown): value is string => typeof value === "string" && /^\d{1,2}$/.test(value);

// Innings labels in playing order. Their index is the innings number used in URLs.
export const inningsOf = (commentary: BallEvent[]) => [...new Set(commentary.map((b) => b.inning))];

const position = (id: string) => {
  const [innings, over] = id.split("-").map(Number);
  return innings * 1000 + over;
};

// The newest overs, or with `before` the ones just older than that over. `innings` limits it to one innings.
export function oversPage(commentary: BallEvent[], { view, innings, before }: { view: CommentaryView; innings?: number; before?: string }): OversPage {
  const all = inningsOf(commentary);
  const byId = new Map<string, Over>();
  for (const ball of commentary) {
    const index = all.indexOf(ball.inning);
    if (innings !== undefined && index !== innings) continue;
    const id = `${index}-${ball.over}`;
    const over = byId.get(id);
    if (over) over.balls.push(ball);
    else byId.set(id, { id, over: ball.over, balls: [ball] });
  }
  const older = [...byId.values()]
    .filter((o) => !before || position(o.id) < position(before))
    .sort((a, b) => position(b.id) - position(a.id));
  const overs = older.slice(0, PAGE_SIZE[view]);
  return { overs, next: older.length > overs.length ? overs[overs.length - 1].id : null };
}

// The page refreshed: put its newest overs on top and keep the older ones the reader has loaded.
export function mergeLatest(shown: OversPage, latest: OversPage): OversPage {
  const fresh = new Set(latest.overs.map((o) => o.id));
  // Nothing in common: so much was bowled since the last refresh (a tab left in the background) that overs in
  // between are missing. Start again from the newest instead of showing a gap.
  if (!shown.overs.some((o) => fresh.has(o.id))) return latest;
  const reachesEnd = fresh.has(shown.overs[shown.overs.length - 1].id);
  return { overs: [...latest.overs, ...shown.overs.filter((o) => !fresh.has(o.id))], next: reachesEnd ? latest.next : shown.next };
}

// Older overs arrived for cursor `before`. Ignored if a refresh changed the end of the list meanwhile.
export function appendOlder(shown: OversPage, before: string, older: OversPage): OversPage {
  return shown.next === before ? { overs: [...shown.overs, ...older.overs], next: older.next } : shown;
}
