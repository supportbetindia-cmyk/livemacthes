import type { Match } from "./provider";

// The matches in the Home strip. We don't measure popularity, so "hot" is a set of rules:
// live, then just finished, then starting soon, with the teams and series below first in each group.
// Edit these two lists to change what gets promoted.
const FEATURED_TEAMS = ["India", "India W"]; // exact team names
const FEATURED_SERIES = ["Indian Premier League", "Women's Premier League", "World Cup", "Champions Trophy", "Asia Cup", "World Test Championship", "One Day International", "Twenty20 International"]; // part of the series name

const TARGET = 10;
const MAX_FINISHED = 4; // a busy day has dozens of results; leave room for upcoming matches
const HOUR = 3_600_000;
const SOON = 72 * HOUR; // featured upcoming matches jump the queue only when this close

const startOf = (m: Match) => Date.parse(m.dateTimeGMT.endsWith("Z") ? m.dateTimeGMT : m.dateTimeGMT + "Z");
// The data has no end time. A Test or first-class match can run five days, others finish within the day.
const recentlyFinished = (m: Match, now: number) => now - startOf(m) < (m.matchType === "test" ? 6 * 24 : 32) * HOUR;

// 2 = featured team, 1 = featured series, 0 = other
const rank = (m: Match) =>
  m.teams.some((t) => FEATURED_TEAMS.includes(t)) ? 2 : FEATURED_SERIES.some((s) => m.seriesName?.includes(s)) ? 1 : 0;

export function hotMatches(all: Match[], now: number): Match[] {
  const live = all.filter((m) => m.matchStarted && !m.matchEnded).sort((a, b) => rank(b) - rank(a) || startOf(b) - startOf(a));
  const finished = all
    .filter((m) => m.matchEnded && recentlyFinished(m, now))
    .sort((a, b) => rank(b) - rank(a) || startOf(b) - startOf(a))
    .slice(0, MAX_FINISHED);
  const boost = (m: Match) => (startOf(m) - now < SOON ? rank(m) : 0);
  const next = all.filter((m) => !m.matchStarted && !m.matchEnded).sort((a, b) => boost(b) - boost(a) || startOf(a) - startOf(b));
  // Live matches are never dropped, even when there are more than TARGET.
  return [...live, ...[...finished, ...next].slice(0, Math.max(0, TARGET - live.length))];
}
