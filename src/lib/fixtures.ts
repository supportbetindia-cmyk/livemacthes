import type { Match } from "./provider";

export const FORMATS = ["test", "odi", "t20"];
export const PAGE_SIZE = 20;

export type FixturesPage = { matches: Match[]; next: string | null }; // next: cursor for the following page, null at the end

// Position in the list = start time, then id. A cursor instead of a page number: when matches start they leave the
// list, and page numbers would then skip others for someone who is still scrolling.
const cursor = (m: Match) => `${m.dateTimeGMT}_${m.id}`;

export const isFormat = (value: unknown): value is string => typeof value === "string" && FORMATS.includes(value);
export const isCursor = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d\d-\d\dT[\d:.]{5,12}Z?_\d{1,10}$/.test(value);

// Upcoming matches, soonest first: the PAGE_SIZE that follow `after` (from the start without it).
export function fixturesPage(all: Match[], type?: string, after?: string): FixturesPage {
  const list = all
    .filter((m) => !m.matchStarted && (!type || m.matchType === type))
    .map((match) => ({ match, at: cursor(match) }))
    .filter(({ at }) => !after || at > after)
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const page = list.slice(0, PAGE_SIZE);
  return { matches: page.map((x) => x.match), next: list.length > PAGE_SIZE ? page[page.length - 1].at : null };
}
