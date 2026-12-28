"use client";

import Link from "next/link";
import { useState } from "react";
import type { Team } from "@/lib/provider";
import type { TeamsPage } from "@/lib/teams";
import { Icon } from "./Icon";
import { LoadMore, fetchPage, type LoadMoreLabels } from "./LoadMore";
import { Logo } from "./Logo";

export function TeamsGrid({ teams, lang }: { teams: Team[]; lang: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {teams.map((t) => (
        <Link
          key={t.id}
          href={`/${lang}/teams/${t.id}`}
          className="surface surface-hover group flex items-center gap-3.5 px-4 py-3.5"
        >
          <Logo src={t.genericFlag} size={32} />
          <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
          <Icon name="chevronRight" className="h-4 w-4 text-muted opacity-0 transition group-hover:opacity-100" />
        </Link>
      ))}
    </div>
  );
}

// League teams: starts with the first page, LoadMore adds the next ones. The page is static, so it can't show a later
// part by URL: without JavaScript the button leads to the search page (and the sitemap lists every team).
export function LeagueTeams({ initial, lang, labels }: { initial: TeamsPage; lang: string; labels: LoadMoreLabels }) {
  const [{ teams, next }, setList] = useState(initial);
  return (
    <div className="flex flex-col gap-6">
      <TeamsGrid teams={teams} lang={lang} />
      {next !== null && (
        <LoadMore
          href={`/${lang}/search`}
          labels={labels}
          load={async () => {
            const page = await fetchPage<TeamsPage>(`/api/v1/teams/leagues?from=${next}`);
            setList((list) => {
              const seen = new Set(list.teams.map((t) => t.id)); // a new team can push others onto the next page
              return { teams: [...list.teams, ...page.teams.filter((t) => !seen.has(t.id))], next: page.next };
            });
          }}
        />
      )}
    </div>
  );
}
