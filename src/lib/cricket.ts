// Cricket data for the pages. Since phase 3a it comes from the central API (src/lib/api-client.ts), which is the
// only thing that calls Sportmonks and caches it (and caps lookups of unlisted ids). These caches only save an API
// round trip per render; the public getters below are unchanged.
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { api, NotFound } from "./api-client";
import { fixturesPage } from "./fixtures";
import { hotMatches } from "./hot-matches";
import * as p from "./provider";
import { groupTeams, teamsPage } from "./teams";
import type { League, Match, PlayerProfile, PlayerStat, PointsRow, Ranking, Team } from "./provider";

export type * from "./provider";
export { derived } from "./provider";

function validId(id: string) {
  if (!/^\d{1,10}$/.test(id)) notFound();
  return String(Number(id));
}

// The API already caches live data for 2 minutes, so this one only needs to be short.
const live = { stale: 30, revalidate: 30, expire: 300 };
const fiveMinutes = { stale: 60, revalidate: 300, expire: 3600 };
const tenMinutes = { stale: 300, revalidate: 600, expire: 3600 };
const halfHour = { stale: 300, revalidate: 1800, expire: 7200 };

// A missing id becomes null (cached), anything else (timeout, API down) still throws and isn't cached.
const orNull = <T>(promise: Promise<T>) => promise.catch((e) => (e instanceof NotFound ? null : Promise.reject(e)));

type MatchDetail = Awaited<ReturnType<typeof p.fetchMatchDetail>>;
type SeriesDetail = { matches: Awaited<ReturnType<typeof p.fetchSeries>>; pointsTable: PointsRow[] };

async function cachedCurrentMatches() {
  "use cache";
  cacheLife(live);
  return api<Match[]>("/live");
}

async function cachedMatchDetail(id: string) {
  "use cache";
  const detail = await orNull(api<MatchDetail>(`/match/${id}`));
  if (!detail || detail.match.matchEnded) cacheLife("days");
  else if (detail.match.matchStarted) cacheLife(live);
  else cacheLife(tenMinutes);
  return detail;
}

async function cachedMatches() {
  "use cache";
  cacheLife(tenMinutes);
  return api<Match[]>("/fixtures");
}

async function cachedSeriesDetail(id: string) {
  "use cache";
  cacheLife(halfHour);
  return api<SeriesDetail>(`/series/${id}`);
}

async function cachedTeams() {
  "use cache";
  cacheLife("days");
  return api<Team[]>("/teams");
}

async function cachedPlayer(id: string) {
  "use cache";
  cacheLife("days");
  return orNull(api<PlayerProfile>(`/players/${id}`));
}

async function cachedTeamMatches(id: string) {
  "use cache";
  cacheLife(halfHour);
  return (await api<{ matches: Match[] }>(`/teams/${id}`)).matches;
}

async function cachedRecentMatches(id: string) {
  "use cache";
  cacheLife("hours"); // form only changes when a match ends
  return api<Match[]>(`/teams/${id}/results`);
}

async function cachedHeadToHead(a: string, b: string) {
  "use cache";
  cacheLife("hours");
  return api<Match[]>(`/h2h/${a}/${b}`);
}

async function cachedRankings() {
  "use cache";
  cacheLife("days");
  return api<Ranking[]>("/rankings");
}

async function cachedLeagues() {
  "use cache";
  cacheLife("days");
  return api<League[]>("/leagues");
}

async function cachedSeasonStats(seasonId: string) {
  "use cache";
  cacheLife("hours");
  return api<{ season: string; players: PlayerStat[] }>(`/seasons/${seasonId}/stats`);
}

// ---------- Small results cut from the lists above ----------
// Cached on their own, so a page view doesn't have to read and sort a whole list to show a few rows of it.
// A failed API call throws, and an error is never cached.

async function cachedHomeMatches() {
  "use cache";
  cacheLife(live);
  const [all, current] = await Promise.all([cachedMatches(), cachedCurrentMatches()]);
  // The live list is fresher, so it wins for a match that is in both.
  return hotMatches([...new Map([...all, ...current].map((m) => [m.id, m])).values()], Date.now());
}

async function cachedFirstFixtures(type?: string) {
  "use cache";
  cacheLife(fiveMinutes);
  return fixturesPage(await cachedMatches(), type);
}

async function cachedTeamGroups() {
  "use cache";
  cacheLife("days");
  const { leagues, ...national } = groupTeams(await cachedTeams());
  return { ...national, leagues: teamsPage(leagues) };
}

type NamedLink = { id: string; name: string };

async function cachedLatestSeries(count: number): Promise<NamedLink[]> {
  "use cache";
  cacheLife(tenMinutes);
  return seriesList(await cachedMatches()).slice(-count).reverse().map(({ id, name }) => ({ id, name }));
}

async function cachedTeamsNamed(names: string[]): Promise<NamedLink[]> {
  "use cache";
  cacheLife("hours");
  const teams = await cachedTeams();
  return names.flatMap((name) => teams.find((t) => t.name === name) ?? []).map(({ id, name }) => ({ id, name }));
}

// Top run-scorers of the IPL, or of T20Is if the plan doesn't include the IPL.
async function cachedTopBatters(count: number): Promise<NamedLink[]> {
  "use cache";
  cacheLife("hours");
  const leagues = await cachedLeagues();
  const league = leagues.find((l) => l.code === "IPL") ?? leagues.find((l) => l.code === "T20I") ?? leagues[0];
  if (!league) return [];
  const { players } = await cachedSeasonStats(league.seasonId);
  return [...players].sort((a, b) => b.runs - a.runs).filter((x) => x.id).slice(0, count).map(({ id, name }) => ({ id: id!, name }));
}

// ---------- Public getters for static pages ----------
// No connection(), so this data is built into the page; Next.js rebuilds the page in the background when it gets old.

export const getTeamGroups = () => cachedTeamGroups();

// Footer columns.
export const getLatestSeries = (count: number) => cachedLatestSeries(count);
export const getTeamsNamed = (names: string[]) => cachedTeamsNamed(names);
export const getTopBatters = (count: number) => cachedTopBatters(count);

// ---------- Public getters (request time only) ----------

// The Home strip: about 10 matches, see hot-matches.ts.
export async function getHomeMatches() {
  await connection();
  return cachedHomeMatches();
}

// One page of upcoming matches. Only first pages are cached: `after` comes from the URL and could be anything.
export async function getFixtures(type?: string, after?: string) {
  await connection();
  return after ? fixturesPage(await cachedMatches(), type, after) : cachedFirstFixtures(type);
}

export async function getCurrentMatches() {
  await connection();
  return cachedCurrentMatches();
}

export async function getMatches() {
  await connection();
  return cachedMatches();
}

// Built from the cached match list: no extra API request.
function seriesList(matches: Match[]) {
  const bySeries = Map.groupBy(matches, (m) => m.series_id);
  return [...bySeries].map(([id, ms]) => p.seriesFromMatches(id, ms)).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export async function getSeriesList() {
  return seriesList(await getMatches());
}

export async function getTeams() {
  await connection();
  return cachedTeams();
}

// Later pages of the Teams page's league list. Not cached per page: `from` comes from the URL and could be anything.
export async function getLeagueTeams(from: number) {
  return teamsPage(groupTeams(await getTeams()).leagues, from);
}

export async function getRankings() {
  await connection();
  return cachedRankings();
}

export async function getLeagues() {
  await connection();
  return cachedLeagues();
}

export async function getSeasonStats(seasonId: string) {
  await connection();
  return cachedSeasonStats(validId(seasonId));
}

export async function getMatchDetail(id: string) {
  await connection();
  return (await cachedMatchDetail(validId(id))) ?? notFound();
}

// Series matches and points table come from one API request, cached once.
export async function getSeries(id: string) {
  await connection();
  return (await cachedSeriesDetail(validId(id))).matches;
}

export async function getPointsTable(id: string) {
  await connection();
  return (await cachedSeriesDetail(validId(id))).pointsTable;
}

export async function getTeamMatches(id: string) {
  const canonical = validId(id);
  if (!(await getTeams()).some((team) => team.id === canonical)) notFound();
  return cachedTeamMatches(canonical);
}

// Team Form on the match page: past results only. The id comes from match data, not the URL, so a team missing
// from the teams list must not 404 the whole match page as getTeamMatches would.
export async function getRecentMatches(teamId: string) {
  await connection();
  return cachedRecentMatches(validId(teamId));
}

// Sorted ids: IND-WI and WI-IND share one cache entry.
export async function getHeadToHead(a: string, b: string) {
  await connection();
  const [x, y] = [validId(a), validId(b)].sort();
  return cachedHeadToHead(x, y);
}

export async function getPlayer(id: string) {
  await connection();
  return (await cachedPlayer(validId(id))) ?? notFound();
}

export const upcoming = (ms: Match[]) =>
  ms.filter((m) => !m.matchStarted).sort((a, b) => a.dateTimeGMT.localeCompare(b.dateTimeGMT));
