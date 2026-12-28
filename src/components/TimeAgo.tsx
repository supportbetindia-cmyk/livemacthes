"use client";

import { useSyncExternalStore } from "react";
import { timeAgo } from "@/lib/i18n";

const noop = () => () => {};

// "11 minutes ago". Computed in the browser only (server output is cached, so "now" there would be stale).
export function TimeAgo({ date, lang }: { date: string; lang: string }) {
  const text = useSyncExternalStore(
    noop,
    () => timeAgo(date, lang, Date.now()),
    () => null,
  );
  return <time dateTime={date}>{text}</time>;
}
