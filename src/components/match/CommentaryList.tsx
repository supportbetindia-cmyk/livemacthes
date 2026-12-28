"use client";

import { useState } from "react";
import { appendOlder, mergeLatest, type CommentaryView, type OversPage } from "@/lib/commentary";
import type { BallEvent } from "@/lib/provider";
import { LoadMore, fetchPage, type LoadMoreLabels } from "@/components/LoadMore";

type Labels = LoadMoreLabels & { over: string; to: string; wicket: string };

const chipCls = (label: string) =>
  label === "W" ? "bg-red-600 text-white"
    : label === "6" ? "bg-emerald-600 text-white"
      : label === "4" ? "bg-sky-600 text-white"
        : /[a-z]/.test(label) ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
          : "bg-raised";

const Chip = ({ label }: { label: string }) => (
  <span className={`grid h-7 min-w-7 shrink-0 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums ${chipCls(label)}`}>{label}</span>
);

const outcome = (b: BallEvent) => (b.wicket ? "OUT" : b.label === "4" ? "FOUR" : b.label === "6" ? "SIX" : b.runs === 1 ? "1 run" : `${b.runs} runs`);

// The overs, newest first. `latest` is the server's newest page; AutoRefresh replaces it during play, and it is then
// merged with the older overs loaded here.
export function CommentaryList({ latest, matchId, view, innings, labels }: { latest: OversPage; matchId: string; view: CommentaryView; innings?: number; labels: Labels }) {
  const [shown, setShown] = useState(latest);
  const [merged, setMerged] = useState(latest);
  if (merged !== latest) {
    setMerged(latest);
    setShown(mergeLatest(shown, latest));
  }
  const { overs, next } = shown;
  const query = next && new URLSearchParams({ view, ...(innings !== undefined && { inn: String(innings) }), before: next }).toString();

  return (
    <>
      {view === "over" ? (
        <div className="surface divide-y divide-border">
          {overs.map((o) => {
            const runs = o.balls.reduce((s, b) => s + b.runs, 0);
            const wkts = o.balls.filter((b) => b.wicket).length;
            return (
              <div key={o.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-12 shrink-0 text-sm font-semibold text-muted">{labels.over.replace("{n}", String(o.over))}</span>
                <div className="flex flex-1 flex-wrap gap-1.5">{o.balls.map((b, i) => <Chip key={i} label={b.label} />)}</div>
                <span className="shrink-0 text-sm tabular-nums"><b>{runs}</b> <span className="text-muted">{wkts ? `· ${wkts}${labels.wicket}` : ""}</span></span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {overs.map((o) => (
            <section key={o.id} className="surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-sm">
                <span className="font-semibold">{labels.over.replace("{n}", String(o.over))}</span>
                <span className="truncate text-muted">{o.balls[0]?.bowler}</span>
              </div>
              <ul className="divide-y divide-border">
                {[...o.balls].reverse().map((b, i) => (
                  <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                    <Chip label={b.label} />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      <span className="text-muted">{b.bowler} {labels.to} </span>
                      <span className="font-medium">{b.batsman}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-muted">{outcome(b)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {next && (
        <LoadMore
          href={`?tab=commentary&${query}`}
          labels={labels}
          load={async () => {
            const older = await fetchPage<OversPage>(`/api/v1/match/${matchId}/commentary?${query}`);
            setShown((now) => appendOlder(now, next, older));
          }}
        />
      )}
    </>
  );
}
