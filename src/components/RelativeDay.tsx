"use client";

import { useSyncExternalStore } from "react";
import { formatDay, relativeDay } from "@/lib/i18n";

const noop = () => () => {};

// "Today" / "Tomorrow" / "Yesterday", else "18 Oct". Server renders the plain date (it's cached, so "now" there is stale).
export function RelativeDay({ gmt, lang }: { gmt: string; lang: string }) {
  const text = useSyncExternalStore(
    noop,
    () => relativeDay(gmt, lang, Date.now()),
    () => formatDay(gmt, lang),
  );
  return <span suppressHydrationWarning>{text}</span>;
}
