"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Match } from "@/lib/cricket";
import { MatchCard, matchTitle, type CardLabels } from "./MatchCard";
import { useLiveScores, withLive } from "./useLiveScores";
import { Icon } from "./Icon";

type Labels = { top: string; live: string; schedule: string; seeAll: string; card: CardLabels };

// Home strip: Top / Live tabs and links to the series being shown, over a horizontally scrolling row of match cards
// that ends in "See all matches". It only gets the matches it shows (hot-matches.ts), not the whole list.
export function MatchCarousel({ matches: initial, lang, labels }: { matches: Match[]; lang: string; labels: Labels }) {
  const [tab, setTab] = useState<"top" | "live">("top");
  const liveScores = useLiveScores(initial.some((m) => m.matchStarted && !m.matchEnded));
  const matches = initial.map((m) => withLive(m, liveScores));
  const row = useRef<HTMLDivElement>(null);

  const live = matches.filter((m) => m.matchStarted && !m.matchEnded);
  const series = Map.groupBy(matches, (m) => m.series_id);
  const tabs = [
    { key: "top", label: labels.top },
    { key: "live", label: `${labels.live} (${live.length})` },
  ] as const;
  const list = tab === "live" ? live : matches;
  const tabClass = "whitespace-nowrap border-b-2 border-transparent px-1 py-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground aria-pressed:border-brand aria-pressed:text-foreground";

  const scroll = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.9, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-[0_4px_14px_rgb(0_0_0/0.12)] transition hover:scale-105 md:flex";

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center gap-3">
        {/* Compact underlined tabs above the match strip. */}
        <div className="flex min-w-0 flex-1 gap-4 overflow-x-auto [scrollbar-width:none]">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                row.current?.scrollTo({ left: 0 });
              }}
              aria-pressed={tab === t.key}
              className={tabClass}
            >
              {t.label}
            </button>
          ))}
          {[...series].map(([id, ms]) => (
            <Link key={id} href={`/${lang}/series/${id}`} className={tabClass}>{ms[0].seriesName ?? matchTitle(ms[0])}</Link>
          ))}
        </div>
        <Link href={`/${lang}/fixtures`} className="hidden shrink-0 items-center gap-0.5 text-sm font-medium text-link hover:underline sm:flex">
          {labels.schedule} <Icon name="chevronRight" className="h-4 w-4" />
        </Link>
      </div>

      <div className="relative">
        <button type="button" aria-label="Previous" onClick={() => scroll(-1)} className={`${arrow} -left-4`}><Icon name="chevronRight" className="h-4 w-4 rotate-180" /></button>
        <div ref={row} className="flex snap-x gap-3 overflow-x-auto scroll-smooth px-0.5 pb-3 pt-0.5 [scrollbar-width:none]">
          {list.map((m) => (
            <div key={m.id} className="flex w-[88%] shrink-0 snap-start sm:w-[20.5rem]">
              <MatchCard match={m} lang={lang} t={labels.card} compact />
            </div>
          ))}
          <Link href={`/${lang}/fixtures`} className="flex min-h-[172px] w-40 shrink-0 snap-start items-center justify-center gap-1 rounded-2xl border border-border bg-card px-4 text-center text-sm font-semibold text-link shadow-card transition-colors hover:border-link/40">
            {labels.seeAll} <Icon name="chevronRight" className="h-4 w-4" />
          </Link>
        </div>
        <button type="button" aria-label="Next" onClick={() => scroll(1)} className={`${arrow} -right-4`}><Icon name="chevronRight" className="h-4 w-4" /></button>
      </div>
    </section>
  );
}
