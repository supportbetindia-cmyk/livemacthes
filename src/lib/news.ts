// News comes from the central API: our own articles (written in the admin panel) merged with the
// ESPNcricinfo / BBC feeds, newest first. Cached for two minutes, so a newly published article shows up quickly.
import { cacheLife } from "next/cache";
import type { PortableTextBlock } from "@portabletext/react";
import { api, NotFound } from "./api-client";

export type NewsItem = {
  title: string;
  link: string; // external URL, or /<lang>/news/<slug> for our articles
  date: string;
  excerpt?: string;
  image?: string;
  source: string;
  author?: string; // our articles only
  ours?: boolean;
  via?: "currents"; // headline from Currents API, whose terms require a credit
};
// body: rich text blocks (paragraphs, headings, lists, links, photos with their `url`).
export type Article = { title: string; body?: PortableTextBlock[]; publishedAt: string; image?: string; author?: string; excerpt?: string; metaTitle?: string; metaDescription?: string };

const twoMinutes = { stale: 60, revalidate: 120, expire: 3600 };

async function fetchNews(lang: string): Promise<NewsItem[]> {
  "use cache";
  cacheLife(twoMinutes);
  return api<NewsItem[]>(`/news?lang=${lang}`);
}

// A failure is thrown inside the cached function (so it isn't cached) and turned into an empty list here.
export async function getNews(lang: string): Promise<NewsItem[]> {
  return fetchNews(lang).catch(() => []);
}

// The newest few only, so Home and the footer don't read the whole feed (~100 stories) on every page view.
async function fetchLatestNews(lang: string, count: number): Promise<NewsItem[]> {
  "use cache";
  cacheLife(twoMinutes);
  return (await fetchNews(lang)).slice(0, count);
}

export async function getLatestNews(lang: string, count: number): Promise<NewsItem[]> {
  return fetchLatestNews(lang, count).catch(() => []);
}

export async function getArticle(slug: string, lang: string): Promise<Article | null> {
  "use cache";
  cacheLife(twoMinutes);
  try {
    return await api<Article>(`/news/${encodeURIComponent(slug)}?lang=${lang}`);
  } catch (e) {
    if (e instanceof NotFound) return null;
    throw e;
  }
}
