import assert from "node:assert/strict";
import { test } from "node:test";
import { fixturesPage, isCursor, isFormat, PAGE_SIZE } from "./fixtures.ts";
import type { Match } from "./provider";

// Three matches share each start time, so pages also break between matches that start together.
const make = (i: number, extra: Partial<Match> = {}) =>
  ({ id: String(100 + i), matchType: i % 5 ? "t20" : "odi", dateTimeGMT: `2026-12-${String(1 + Math.floor(i / 3)).padStart(2, "0")}T08:00:00`, matchStarted: false, matchEnded: false, ...extra }) as Match;
const all = Array.from({ length: 50 }, (_, i) => make(i)).reverse();

function walk(type?: string, change = (list: Match[]) => list) {
  let list = all;
  const seen: string[] = [];
  let after: string | undefined;
  for (;;) {
    const page = fixturesPage(list, type, after);
    assert.ok(page.matches.length <= PAGE_SIZE);
    seen.push(...page.matches.map((m) => m.id));
    if (!page.next) return seen;
    assert.ok(isCursor(page.next));
    after = page.next;
    list = change(list);
  }
}

test("pages cover every upcoming match once, soonest first", () => {
  assert.deepEqual(walk(), Array.from({ length: 50 }, (_, i) => String(100 + i)));
});

test("a category is filtered before paging", () => {
  assert.deepEqual(walk("odi"), Array.from({ length: 10 }, (_, i) => String(100 + i * 5)));
  assert.equal(fixturesPage(all, "t20").matches.length, PAGE_SIZE);
});

test("matches starting while someone scrolls don't make later ones disappear", () => {
  const started = walk(undefined, (list) => list.map((m) => (Number(m.id) < 110 ? { ...m, matchStarted: true } : m)));
  assert.equal(new Set(started).size, 50);
});

test("no next page when the list ends exactly at a page", () => {
  assert.equal(fixturesPage(all.slice(0, PAGE_SIZE)).next, null);
  assert.deepEqual(fixturesPage([]), { matches: [], next: null });
});

test("started matches are left out", () => {
  assert.equal(fixturesPage([make(1, { matchStarted: true })]).matches.length, 0);
});

test("only known categories and well-formed cursors are accepted", () => {
  assert.ok(isFormat("odi") && !isFormat("x") && !isFormat(["odi"]) && !isFormat(undefined));
  assert.ok(isCursor("2026-12-28T08:15:00_70811") && !isCursor("20") && !isCursor("2026-12-28T08:15:00_") && !isCursor(["a"]));
});
