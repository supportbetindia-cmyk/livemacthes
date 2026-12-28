import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, formatDay, formatTime, relativeDay, timeAgo } from "./i18n.ts";

// The code from before formatters were reused. The displayed text must stay exactly the same.
const oldFmt = (gmt: string, locale: string, o: Intl.DateTimeFormatOptions) =>
  new Date(gmt.endsWith("Z") ? gmt : gmt + "Z").toLocaleString(locale === "hi" ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", ...o });
const oldDate = (gmt: string, locale: string, withTime = true) =>
  oldFmt(gmt, locale, { day: "numeric", month: "short", year: "numeric", ...(withTime && { hour: "numeric", minute: "2-digit" }) });
const oldDay = (gmt: string, locale: string) => oldFmt(gmt, locale, { day: "numeric", month: "short" });
const oldTime = (gmt: string, locale: string) => oldFmt(gmt, locale, { hour: "2-digit", minute: "2-digit" });
const oldIstDay = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
function oldRelativeDay(gmt: string, lang: string, now: number) {
  const days = Math.round((oldIstDay(new Date(gmt.endsWith("Z") ? gmt : gmt + "Z")) - oldIstDay(new Date(now))) / 86400000);
  if (Math.abs(days) > 1) return oldDay(gmt, lang);
  const s = new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day");
  return s[0].toUpperCase() + s.slice(1);
}
function oldTimeAgo(date: string, lang: string, now: number) {
  const mins = Math.round((Date.parse(date) - now) / 60000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  if (Math.abs(mins) < 60 * 24) return rtf.format(Math.round(mins / 60), "hour");
  return rtf.format(Math.round(mins / 1440), "day");
}

// Every month, both sides of midnight in India (18:30 UTC) and in UTC, with and without the "Z".
const dates = Array.from({ length: 12 }, (_, m) => String(m + 1).padStart(2, "0")).flatMap((m) =>
  ["01T00:00:00", "09T18:29:59", "09T18:30:00Z", "28T23:59:59.000Z", "15T06:30:00"].map((t) => `2026-${m}-${t}`),
);

for (const lang of ["en", "hi"]) {
  test(`${lang}: dates and times read exactly as before`, () => {
    for (const d of [...dates, "1990-04-24", "not a date", "2026-10-06T13:30:00+05:30"]) {
      assert.equal(formatDate(d, lang), oldDate(d, lang), d);
      assert.equal(formatDate(d, lang, false), oldDate(d, lang, false), d);
      assert.equal(formatDay(d, lang), oldDay(d, lang), d);
      assert.equal(formatTime(d, lang), oldTime(d, lang), d);
    }
  });

  test(`${lang}: "Today" and "11 minutes ago" read exactly as before`, () => {
    const now = Date.parse("2026-10-06T18:29:00Z"); // one minute before midnight in India
    const minute = 60_000;
    for (const mins of [0, 1, 2, 11, 59, 60, 61, 89, 90, 720, 1439, 1440, 1441, 2160, 2880, 2881, 20_000].flatMap((n) => [n, -n])) {
      const date = new Date(now + mins * minute).toISOString();
      assert.equal(relativeDay(date, lang, now), oldRelativeDay(date, lang, now), date);
      assert.equal(relativeDay(date.slice(0, 19), lang, now), oldRelativeDay(date.slice(0, 19), lang, now), date);
      assert.equal(timeAgo(date, lang, now), oldTimeAgo(date, lang, now), date);
    }
  });
}

test("an invalid date is shown as such instead of breaking the page", () => {
  assert.equal(formatDate("", "en"), "Invalid Date");
  assert.equal(formatDay("nope", "hi"), "Invalid Date");
});

test("formatters are created once and reused", (t) => {
  const now = Date.parse("2026-10-06T12:00:00Z");
  const use = () => {
    for (const lang of ["en", "hi"]) {
      for (const d of dates) {
        formatDate(d, lang);
        formatDate(d, lang, false);
        formatDay(d, lang);
        formatTime(d, lang);
        relativeDay(d, lang, now);
        timeAgo(`${d.slice(0, 19)}Z`, lang, now);
      }
    }
  };
  use();
  const dateTime = t.mock.method(Intl, "DateTimeFormat");
  const relative = t.mock.method(Intl, "RelativeTimeFormat");
  use();
  assert.equal(dateTime.mock.callCount(), 0);
  assert.equal(relative.mock.callCount(), 0);
});
