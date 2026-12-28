import assert from "node:assert/strict";
import { test } from "node:test";
import { hotMatches } from "./hot-matches.ts";
import type { Match } from "./provider";

const now = Date.parse("2026-12-28T12:00:00Z");
let id = 0;
const make = (state: "live" | "ended" | "next", hours: number, extra: Partial<Match> = {}) =>
  ({
    id: String(++id), matchType: "t20", teams: ["A", "B"], seriesName: "Local Cup",
    dateTimeGMT: new Date(now + hours * 3_600_000).toISOString().slice(0, 19),
    matchStarted: state !== "next", matchEnded: state === "ended", ...extra,
  }) as Match;
const many = (n: number, f: (i: number) => Match) => Array.from({ length: n }, (_, i) => f(i));

test("live, then finished, then upcoming; 10 in total", () => {
  const picked = hotMatches([...many(20, (i) => make("next", i + 1)), ...many(9, (i) => make("ended", -4 - i)), ...many(2, () => make("live", -1))], now);
  assert.deepEqual(picked.map((m) => (m.matchEnded ? "E" : m.matchStarted ? "L" : "N")).join(""), "LLEEEENNNN");
});

test("live matches are never dropped", () => {
  const picked = hotMatches([...many(13, () => make("live", -1)), make("next", 1)], now);
  assert.equal(picked.length, 13);
});

test("featured teams, then featured series, come first in their group", () => {
  const plain = make("next", 1), series = make("next", 5, { seriesName: "Indian Premier League 2027" }), team = make("next", 9, { teams: ["India", "B"] });
  assert.deepEqual(hotMatches([plain, series, team], now), [team, series, plain]);
});

test("a featured match weeks away doesn't push out today's", () => {
  const today = make("next", 1), far = make("next", 400, { teams: ["India", "B"] });
  assert.deepEqual(hotMatches([far, today], now), [today, far]);
});

test("old results are left out, but a five-day Test that just ended isn't", () => {
  const old = make("ended", -40), five = make("ended", -110, { matchType: "test" });
  assert.deepEqual(hotMatches([old, five], now), [five]);
});
