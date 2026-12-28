import assert from "node:assert/strict";
import { test } from "node:test";
import { appendOlder, inningsOf, isInnings, isOverCursor, mergeLatest, oversPage, type OversPage } from "./commentary.ts";
import type { BallEvent } from "./provider";

const balls = (inning: string, overs: number, last = 6): BallEvent[] =>
  Array.from({ length: overs }, (_, o) => Array.from({ length: o === overs - 1 ? last : 6 }, () => ({ inning, over: o + 1, label: "1", runs: 1, wicket: false }))).flat();
const game = (third: number, last = 6) => [...balls("SA Inning 1", 60), ...balls("ENG Inning 1", 45), ...balls("SA Inning 2", third, last)];
const ids = (p: OversPage) => p.overs.map((o) => o.id);
const live = { view: "live" } as const;

function readAll(commentary: BallEvent[], start: OversPage, options: { view: "live" | "over"; innings?: number }) {
  let list = start;
  while (list.next) list = appendOlder(list, list.next, oversPage(commentary, { ...options, before: list.next }));
  return list;
}

test("starts with the newest 10 overs, with all their balls", () => {
  const page = oversPage(game(28, 2), live);
  assert.deepEqual(ids(page), Array.from({ length: 10 }, (_, i) => `2-${28 - i}`));
  assert.equal(page.overs[0].balls.length, 2);
  assert.equal(page.overs[1].balls.length, 6);
});

test("loading more reaches every over once, across innings", () => {
  for (const view of ["live", "over"] as const) {
    const all = readAll(game(28), oversPage(game(28), { view }), { view });
    assert.equal(all.overs.length, 133);
    assert.equal(new Set(ids(all)).size, 133);
    assert.equal(all.overs[132].id, "0-1");
  }
});

test("one innings only", () => {
  const all = readAll(game(28), oversPage(game(28), { ...live, innings: 1 }), { ...live, innings: 1 });
  assert.equal(all.overs.length, 45);
  assert.ok(ids(all).every((id) => id.startsWith("1-")));
  assert.deepEqual(oversPage(game(28), { ...live, innings: 7 }), { overs: [], next: null });
});

test("a refresh adds new overs, completes the current one and keeps what was loaded", () => {
  let list = oversPage(game(28, 2), live);
  list = appendOlder(list, list.next!, oversPage(game(28, 2), { ...live, before: list.next! }));
  const now = game(30, 3);
  list = mergeLatest(list, oversPage(now, live));
  assert.deepEqual(ids(list), Array.from({ length: 22 }, (_, i) => `2-${30 - i}`));
  assert.equal(list.overs[2].balls.length, 6); // over 28 had 2 balls before
  assert.equal(readAll(now, list, live).overs.length, 135); // and older overs still load without gaps
});

test("a refresh after a long gap starts again instead of hiding the missing overs", () => {
  const latest = oversPage(game(50), live);
  assert.deepEqual(mergeLatest(oversPage(game(28), live), latest), latest);
});

test("switching to the longer over-by-over page keeps going from its end", () => {
  const over = oversPage(game(28), { view: "over" });
  assert.deepEqual(mergeLatest(oversPage(game(28), live), over), over);
});

test("older overs that arrive after the list was restarted are ignored", () => {
  const restarted = oversPage(game(50), live);
  assert.equal(appendOlder(restarted, "2-19", oversPage(game(28), { ...live, before: "2-19" })), restarted);
});

test("innings order, and what URLs may contain", () => {
  assert.deepEqual(inningsOf(game(1)), ["SA Inning 1", "ENG Inning 1", "SA Inning 2"]);
  assert.ok(isOverCursor("2-28") && !isOverCursor("2") && !isOverCursor("x-1") && !isOverCursor(["2-28"]));
  assert.ok(isInnings("0") && !isInnings("-1") && !isInnings("") && !isInnings(undefined));
});
