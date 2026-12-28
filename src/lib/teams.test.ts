import assert from "node:assert/strict";
import { test } from "node:test";
import type { Team } from "./provider";
import { groupTeams, PAGE_SIZE, teamsPage } from "./teams.ts";

const team = (id: number, name: string, national = false) => ({ id: String(id), name, national }) as Team;

test("teams are split into men, women and leagues, each by name", () => {
  const groups = groupTeams([team(1, "Pakistan", true), team(2, "India W", true), team(3, "Mumbai"), team(4, "India", true), team(5, "Delhi W")]);
  assert.deepEqual(groups.international.map((t) => t.name), ["India", "Pakistan"]);
  assert.deepEqual(groups.women.map((t) => t.name), ["India W"]);
  assert.deepEqual(groups.leagues.map((t) => t.name), ["Delhi W", "Mumbai"]);
});

test("pages cover every team once, in order", () => {
  const all = Array.from({ length: PAGE_SIZE * 2 + 5 }, (_, i) => team(i, `T${i}`));
  const seen: Team[] = [];
  for (let from: number | null = 0; from !== null; ) {
    const page = teamsPage(all, from);
    assert.ok(page.teams.length <= PAGE_SIZE);
    seen.push(...page.teams);
    from = page.next;
  }
  assert.deepEqual(seen, all);
});

test("no next page when the list ends exactly at a page, is empty, or was passed", () => {
  const all = Array.from({ length: PAGE_SIZE }, (_, i) => team(i, `T${i}`));
  assert.equal(teamsPage(all).next, null);
  assert.deepEqual(teamsPage([]), { teams: [], next: null });
  assert.deepEqual(teamsPage(all, 100_000), { teams: [], next: null });
});
