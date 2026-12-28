// Shared by server + client code (proxy, language switcher, date formatting).
export const LOCALES = ["en", "hi"] as const;
export const DEFAULT_LOCALE = "en";
export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
];

// Creating an Intl formatter is far slower than using one, and a page formats hundreds of dates: make each
// formatter once per locale, on first use, and keep it.
function perLocale<T>(create: (locale: string) => T) {
  const made = new Map<string, T>();
  return (locale: string) => {
    let formatter = made.get(locale);
    if (!formatter) made.set(locale, (formatter = create(locale)));
    return formatter;
  };
}

const parse = (gmt: string) => new Date(gmt.endsWith("Z") ? gmt : gmt + "Z");
// Intl's format() throws on an invalid date (toLocaleString doesn't): one bad date must not break the page.
const format = (f: Intl.DateTimeFormat, d: Date) => (Number.isNaN(d.getTime()) ? "Invalid Date" : f.format(d));

// ponytail: dates shown in IST for everyone; switch to a client-side LocalDate if you get many non-India visitors.
function dateFormatter(o: Intl.DateTimeFormatOptions) {
  const formatter = perLocale((tag) => new Intl.DateTimeFormat(tag, { timeZone: "Asia/Kolkata", ...o }));
  return (gmt: string, locale: string) => format(formatter(locale === "hi" ? "hi-IN" : "en-IN"), parse(gmt));
}

const fullDate = dateFormatter({ day: "numeric", month: "short", year: "numeric" });
const fullDateTime = dateFormatter({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const formatDate = (gmt: string, locale: string, withTime = true) => (withTime ? fullDateTime : fullDate)(gmt, locale);

// "18 Oct" + "01:30 pm" for match cards.
export const formatDay = dateFormatter({ day: "numeric", month: "short" });
export const formatTime = dateFormatter({ hour: "2-digit", minute: "2-digit" });

const relative = perLocale((lang) => new Intl.RelativeTimeFormat(lang, { numeric: "auto" }));
const isoDay = perLocale((tag) => new Intl.DateTimeFormat(tag, { timeZone: "Asia/Kolkata" }));
const istDay = (d: Date) => Date.parse(format(isoDay("en-CA"), d)); // midnight of the IST date

// "Today" / "Tomorrow" / "Yesterday", else "18 Oct".
export function relativeDay(gmt: string, lang: string, now: number) {
  const days = Math.round((istDay(parse(gmt)) - istDay(new Date(now))) / 86400000);
  if (Math.abs(days) > 1) return formatDay(gmt, lang);
  const s = relative(lang).format(days, "day");
  return s[0].toUpperCase() + s.slice(1);
}

// "11 minutes ago"
export function timeAgo(date: string, lang: string, now: number) {
  const mins = Math.round((Date.parse(date) - now) / 60000);
  if (Math.abs(mins) < 60) return relative(lang).format(mins, "minute");
  if (Math.abs(mins) < 60 * 24) return relative(lang).format(Math.round(mins / 60), "hour");
  return relative(lang).format(Math.round(mins / 1440), "day");
}
