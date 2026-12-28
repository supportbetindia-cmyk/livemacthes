"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate } from "@/lib/i18n";
import type { FixturesPage } from "@/lib/fixtures";
import { Icon } from "./Icon";
import { MatchCard, grid, type CardLabels } from "./MatchCard";

type Labels = { loadMore: string; loading: string; loadError: string; card: CardLabels };

// Fixtures grouped by day. Starts with the server's first page and adds the next one when the reader gets near the
// end. The button is a real link to the next page, so it also works without JavaScript and for crawlers.
export function FixturesList({ initial, type, lang, labels }: { initial: FixturesPage; type?: string; lang: string; labels: Labels }) {
  const [{ matches, next }, setList] = useState(initial);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const more = useRef<HTMLAnchorElement>(null);
  const query = next && new URLSearchParams({ ...(type && { type }), after: next }).toString();

  async function load() {
    if (!query || status === "loading") return;
    setStatus("loading");
    try {
      const res = await fetch(`/api/v1/fixtures?${query}`, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const page: FixturesPage = await res.json();
      setList((list) => {
        const seen = new Set(list.matches.map((m) => m.id)); // a rescheduled match can come round again
        return { matches: [...list.matches, ...page.matches.filter((m) => !seen.has(m.id))], next: page.next };
      });
      setStatus("idle");
    } catch {
      setStatus("error"); // no automatic retry: the reader presses the button
    }
  }

  // A new observer per page: it reports straight away if the button is still in range after a short page.
  useEffect(() => {
    if (!more.current || status !== "idle") return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && load(), { rootMargin: "600px" });
    observer.observe(more.current);
    return () => observer.disconnect();
  });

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
        <div className="flex flex-col items-center gap-3" aria-live="polite">
          {status === "error" && <p className="text-sm text-muted">{labels.loadError}</p>}
          <a
            ref={more}
            href={`?${query}`}
            className="chip"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return; // open in a new tab as usual
              e.preventDefault();
              load();
            }}
          >
            {status === "loading" ? labels.loading : labels.loadMore}
          </a>
        </div>
      )}
    </>
  );
}
