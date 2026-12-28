import { getTeamGroups } from "@/lib/cricket";
import { LeagueTeams, TeamsGrid } from "@/components/TeamsGrid";
import { PageHeader, Section } from "@/components/ui";
import { getDictionary, alternates, getLocale } from "../dictionaries";

export async function generateMetadata() {
  return { title: (await getDictionary()).teams.title, alternates: await alternates("/teams") };
}

// Static: built once and rebuilt in the background, so nothing here may depend on the request (searchParams, cookies).
export default async function TeamsPage() {
  const [dict, lang, groups] = await Promise.all([getDictionary(), getLocale(), getTeamGroups()]);
  const t = dict.teams;
  return (
    <>
      <PageHeader title={t.title} />
      {groups.international.length > 0 && (
        <Section title={t.international}>
          <TeamsGrid teams={groups.international} lang={lang} />
        </Section>
      )}
      {groups.women.length > 0 && (
        <Section title={t.women}>
          <TeamsGrid teams={groups.women} lang={lang} />
        </Section>
      )}
      {groups.leagues.teams.length > 0 && (
        <Section title={t.leagues}>
          <LeagueTeams initial={groups.leagues} lang={lang} labels={{ loadMore: t.loadMore, loading: t.loading, loadError: t.loadError }} />
        </Section>
      )}
    </>
  );
}
