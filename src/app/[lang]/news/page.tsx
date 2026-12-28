import { Suspense } from "react";
import { getNews } from "@/lib/news";
import { Empty, NewsCard, NewsFeatured, PageHeader, Skeleton } from "@/components/ui";
import { getDictionary, alternates, getLocale } from "../dictionaries";

async function NewsList() {
  const [dict, lang] = await Promise.all([getDictionary(), getLocale()]);
  const news = await getNews(lang);
  const [lead, ...rest] = news;
  if (!lead) return <Empty>{dict.news.empty}</Empty>;
  return (
    <>
      <NewsFeatured item={lead} lang={lang} />
      <div className="grid sm:gap-4 md:grid-cols-2">
        {/* ponytail: newest 30 only (the feed has ~100, which made a 669 KB page); add paging if older stories are wanted. */}
        {rest.slice(0, 30).map((n) => <NewsCard key={n.link} item={n} lang={lang} />)}
      </div>
      {news.some((n) => n.via === "currents") && (
        <p className="mt-6 text-center text-xs text-muted">
          <a href="https://currentsapi.services" target="_blank" rel="noopener noreferrer" className="hover:underline">Powered by Currents News API</a>
        </p>
      )}
    </>
  );
}

export async function generateMetadata() {
  return { title: (await getDictionary()).news.title, alternates: await alternates("/news") };
}

export default async function NewsPage() {
  const dict = await getDictionary();
  return (
    <>
      <PageHeader title={dict.news.title} />
      <Suspense fallback={<Skeleton />}>
        <NewsList />
      </Suspense>
    </>
  );
}
