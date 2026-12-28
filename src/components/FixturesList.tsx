"use client";

import { useState } from "react";
import { formatDate } from "@/lib/i18n";
import type { FixturesPage } from "@/lib/fixtures";
import { Icon } from "./Icon";
import { LoadMore, fetchPage, type LoadMoreLabels } from "./LoadMore";
import { MatchCard, grid, type CardLabels } from "./MatchCard";

type Labels = LoadMoreLabels & { card: CardLabels };

// Fixtures grouped by day. Starts with the server's first page; LoadMore adds the next ones.
export function FixturesList({ initial, type, lang, labels }: { initial: FixturesPage; type?: string; lang: string; labels: Labels }) {
  const [{ matches, next }, setList] = useState(initial);
  const query = next && new URLSearchParams({ ...(type && { type }), after: next }).toString();

  return (
    <>
      {[...Map.groupBy(matches, (m) => formatDate(m.dateTimeGMT, lang, false))].map(([day, ms]) => (
        <section key={day} className="mb-10">
          <h2 className="mb-4 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.1em] text-muted">
            <Icon name="calendar" className="h-4 w-4" /> <span suppressHydrationWarning>{day}</span>
          </h2>
          <div className={grid}>
            {ms.map((m) => <MatchCard key={m.id} match={m} lang={lang} t={labels.card} />)}
          </div>
        </section>
      ))}
      {query && (
        <LoadMore
          href={`?${query}`}
          labels={labels}
          load={async () => {
            const page = await fetchPage<FixturesPage>(`/api/v1/fixtures?${query}`);
            setList((list) => {
              const seen = new Set(list.matches.map((m) => m.id)); // a rescheduled match can come round again
              return { matches: [...list.matches, ...page.matches.filter((m) => !seen.has(m.id))], next: page.next };
            });
          }}
        />
      )}
    </>
  );
}
