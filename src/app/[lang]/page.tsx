import { Suspense } from "react";
import { getHomeMatches } from "@/lib/cricket";
import { getLatestNews } from "@/lib/news";
import { MatchCarousel } from "@/components/MatchCarousel";
import { Empty, NewsCard, NewsFeatured, QuickLinks, Section, Skeleton } from "@/components/ui";
import { alternates, getDictionary, getLocale } from "./dictionaries";

export async function generateMetadata() {
  return { alternates: await alternates() };
}

async function TopMatches() {
  const [dict, lang, matches] = await Promise.all([getDictionary(), getLocale(), getHomeMatches()]);
  if (!matches.length) return <Empty>{dict.home.noLive}</Empty>;
  return (
    <MatchCarousel
      matches={matches}
      lang={lang}
      labels={{ top: dict.home.top, live: dict.home.liveTab, schedule: dict.home.schedule, seeAll: dict.home.seeAll, card: dict.card }}
    />
  );
}

async function TopNews() {
  const [dict, lang] = await Promise.all([getDictionary(), getLocale()]);
  const [lead, ...rest] = await getLatestNews(lang, 7);
  if (!lead) return <Empty>{dict.news.empty}</Empty>;
  return (
    <>
      <NewsFeatured item={lead} lang={lang} />
      <Section title={dict.home.latestNews} href={`/${lang}/news`} linkLabel={dict.home.viewAll}>
        <div className="grid sm:mt-6 sm:gap-3 md:grid-cols-2">
          {rest.map((n) => <NewsCard key={n.link} item={n} lang={lang} />)}
        </div>
      </Section>
    </>
  );
}

export default async function Home() {
  const [dict, lang] = await Promise.all([getDictionary(), getLocale()]);
  const quick = [
    ["/fixtures", dict.home.schedule],
    ["/rankings", dict.rankings.title],
    ["/series", dict.nav.series],
    ["/stats", dict.nav.stats],
    ["/teams", dict.nav.teams],
    ["/news", dict.nav.news],
  ].map(([href, label]) => ({ href: `/${lang}${href}`, label }));
  return (
    <>
      {/* The page's main heading for Google and screen readers; the match cards already say it visually. */}
      <h1 className="sr-only">{dict.seo.homeTitle}</h1>
      <Suspense fallback={<div className="mb-10 flex gap-5"><Skeleton /><Skeleton /><Skeleton /></div>}>
        <TopMatches />
      </Suspense>
      <QuickLinks links={quick} />
      <Suspense fallback={<Skeleton />}>
        <TopNews />
      </Suspense>
    </>
  );
}
