import type { Team } from "./provider";

export const PAGE_SIZE = 60;

export type TeamsPage = { teams: Team[]; next: number | null }; // next: where the following page starts, null at the end

// Sportmonks marks national sides; women's sides are named "India W", "Australia W"...
export function groupTeams(teams: Team[]) {
  const sorted = [...teams].sort((a, b) => a.name.localeCompare(b.name));
  const women = (t: Team) => t.name.endsWith(" W");
  return {
    international: sorted.filter((t) => t.national && !women(t)),
    women: sorted.filter((t) => t.national && women(t)),
    leagues: sorted.filter((t) => !t.national),
  };
}

// A plain position is enough here (fixtures need a cursor): this list changes about once a day at most.
export function teamsPage(list: Team[], from = 0): TeamsPage {
  const next = from + PAGE_SIZE;
  return { teams: list.slice(from, next), next: next < list.length ? next : null };
}
