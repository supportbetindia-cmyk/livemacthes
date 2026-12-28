import Link from "next/link";
import type { BallEvent, Match } from "@/lib/provider";
import { inningsOf, oversPage, type CommentaryView } from "@/lib/commentary";
import { Empty } from "@/components/ui";
import type { Dict } from "@/app/[lang]/dictionaries";
import { CommentaryList } from "./CommentaryList";

// "South Africa Inning 2" -> "SA 2nd" in a Test, "SA" in a one-innings match.
function inningsLabel(label: string, match: Match, dict: Dict["match"]) {
  const team = match.teamInfo?.find((t) => label.startsWith(t.name + " "));
  if (!team) return label;
  const name = team.shortname || team.name;
  const n = Number(label.match(/\d+$/)?.[0] ?? 1);
  if (match.matchType === "test") return (n === 1 ? dict.firstInnings : dict.secondInnings).replace("{team}", name);
  return n > 1 ? `${name} ${n}` : name;
}

const pill = "rounded-full px-4 py-1.5 text-sm font-semibold text-muted aria-[current=page]:bg-accent aria-[current=page]:text-white";

// Ball-by-ball commentary, from the match data the page already has (no extra API request). Newest overs first, older
// ones load on scroll. ?view= "live" (every ball) or "over" (one row per over), ?inn= one innings only.
export function CommentaryTab({ commentary, match, view, inn, before, dict }: { commentary: BallEvent[]; match: Match; view: CommentaryView; inn?: number; before?: string; dict: Dict["match"] }) {
  if (commentary.length === 0) return <Empty>{dict.noCommentary}</Empty>;
  const all = inningsOf(commentary);
  const innings = inn !== undefined && inn < all.length ? inn : undefined;

  const link = (v: CommentaryView, i: number | undefined, label: string) => (
    <Link
      key={`${v}-${i}`}
      href={`?tab=commentary&view=${v}${i === undefined ? "" : `&inn=${i}`}`}
      scroll={false}
      aria-current={view === v && innings === i ? "page" : undefined}
      className={pill}
    >
      {label}
    </Link>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <div className="flex gap-1 rounded-full bg-raised p-1">
          {link("live", innings, dict.commentaryLive)}
          {link("over", innings, dict.commentaryOver)}
        </div>
        {all.length > 1 && (
          <div className="flex max-w-full gap-1 overflow-x-auto whitespace-nowrap rounded-full bg-raised p-1 [scrollbar-width:none]">
            {link(view, undefined, dict.allInnings)}
            {all.map((label, i) => link(view, i, inningsLabel(label, match, dict)))}
          </div>
        )}
      </div>
      {/* key: another innings starts from its own newest overs */}
      <CommentaryList
        key={`${innings}|${before}`}
        latest={oversPage(commentary, { view, innings, before })}
        matchId={match.id}
        view={view}
        innings={innings}
        labels={{ over: dict.over, to: dict.commentaryTo, wicket: dict.wktShort, loadMore: dict.loadMoreOvers, loading: dict.loading, loadError: dict.loadOversError }}
      />
    </div>
  );
}
