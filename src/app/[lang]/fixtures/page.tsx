import Link from "next/link";
import { Suspense } from "react";
import { getFixtures } from "@/lib/cricket";
import { FORMATS, isCursor, isFormat } from "@/lib/fixtures";
import { FixturesList } from "@/components/FixturesList";
import { Empty, PageHeader, Skeleton } from "@/components/ui";
import { getDictionary, alternates, getLocale } from "../dictionaries";

async function Fixtures({ searchParams }: Pick<PageProps<"/[lang]/fixtures">, "searchParams">) {
  const params = await searchParams;
  // Anything unknown in the URL counts as not given.
  const type = isFormat(params.type) ? params.type : undefined;
  const after = isCursor(params.after) ? params.after : undefined;
  const [dict, lang, page] = await Promise.all([getDictionary(), getLocale(), getFixtures(type, after)]);

  const tab = (value: string | undefined, label: string) => (
    <Link
      key={label}
      href={value ? `?type=${value}` : "?"}
      aria-current={type === value ? "page" : undefined}
      className="chip"
    >
      {label}
    </Link>
  );

  return (
    <>
      <div className="mb-8 flex flex-wrap gap-2">
        {tab(undefined, dict.fixtures.all)}
        {FORMATS.map((f) => tab(f, f.toUpperCase()))}
      </div>
      {page.matches.length ? (
        // key: another category starts again from its own first page
        <FixturesList
          key={`${type}|${after}`}
          initial={page}
          type={type}
          lang={lang}
          labels={{ loadMore: dict.fixtures.loadMore, loading: dict.fixtures.loading, loadError: dict.fixtures.loadError, card: dict.card }}
        />
      ) : (
        <Empty>{dict.fixtures.empty}</Empty>
      )}
    </>
  );
}

export async function generateMetadata() {
  return { title: (await getDictionary()).fixtures.title, alternates: await alternates("/fixtures") };
}

export default async function FixturesPage({ searchParams }: PageProps<"/[lang]/fixtures">) {
  const dict = await getDictionary();
  return (
    <>
      <PageHeader title={dict.fixtures.title} />
      <Suspense fallback={<Skeleton />}>
        <Fixtures searchParams={searchParams} />
      </Suspense>
    </>
  );
}
