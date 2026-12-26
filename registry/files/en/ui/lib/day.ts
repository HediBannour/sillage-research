/** day: days written “2026-12-22”, without an hour or a time zone. A day chosen in Nantes stays the same in Tokyo. */

const pad = (n: number, size = 2) => String(n).padStart(size, "0");
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
const write = (at: number) => new Date(at).toISOString().slice(0, 10);

/** A day that exists, or `null`: April 31 is not one. */
export function dayOf(year: number, month: number, day: number): string | null {
  const text = `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
  const at = time(text);
  return Number.isNaN(at) || write(at) !== text ? null : text;
}
/** What day it is, in the person's own time. */
export const dayNow = (now = new Date()) => `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const addDays = (day: string, count: number) => write(time(day) + count * 86_400_000);
export const daysBetween = (from: string, to: string) => Math.round((time(to) - time(from)) / 86_400_000);
/** The same day, `count` months further on. January 31 gives February 28. */
export function addMonths(day: string, count: number): string {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + count, 1));
  const last = new Date(Date.UTC(year, month + count, 0)).getUTCDate();
  return `${pad(first.getUTCFullYear(), 4)}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(date, last))}`;
}
/** The first of the month. */
export const monthOf = (day: string) => `${day.slice(0, 7)}-01`;
/** 1 Monday … 7 Sunday. */
export const weekdayOf = (day: string) => new Date(time(day)).getUTCDay() || 7;
/** The first day of this day's week. */
export const weekOf = (day: string, first: number) => addDays(day, -((weekdayOf(day) - first + 7) % 7));

const SUNDAY = "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const SATURDAY = "AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";
/** The day that opens the week in this language: Monday in France, Sunday in the United States, Saturday in Egypt. */
export function weekStart(locale: string): number {
  // Not every browser can say it: without this list, the server and the page would not agree.
  const region = new Intl.Locale(locale).maximize().region ?? "";
  return SUNDAY.includes(region) ? 7 : SATURDAY.includes(region) ? 6 : 1;
}

/** Writes a day. Always in universal time: that is how it is stored. */
export const dayWriter = (locale: string, style: Intl.DateTimeFormatOptions) => {
  const full = new Intl.DateTimeFormat(locale, { ...style, timeZone: "UTC" });
  return (day: string) => full.format(time(day));
};

/** Without accents or punctuation. “1er”, “2nd” and “3º” become numbers. */
const flat = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’ʼ]/g, "'").replace(/[.,]/g, " ").replace(/(\d)(?:er|st|nd|rd|th|[ºª])(?=\s|$)/g, "$1").replace(/\s+/g, " ").trim();

interface Reading {
  now: string;
  locale: string;
  /** Without a year written, the day is looked for between these bounds. */
  min?: string;
  max?: string;
}

interface Words {
  /** “tomorrow”, “in 3 days”, “next week”: the phrase, and the day it leads to. */
  near: [string, string][];
  weekdays: string[][];
  months: string[][];
  /** The order of day, month and year in a number such as 12/3. */
  order: ("day" | "month" | "year")[];
}
/** The words of time in this language, asked from the browser: nothing is translated here. */
function wordsOf(now: string, locale: string): Words {
  // “the day before yesterday” and “2 days ago” can both be said.
  const near = (["auto", "always"] as const)
    .map((numeric) => new Intl.RelativeTimeFormat(locale, { numeric }))
    .flatMap((ago) => [
      ...Array.from({ length: 91 }, (_, i) => i - 30).map((n): [string, string] => [flat(ago.format(n, "day")), addDays(now, n)]),
      ...[-3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12].map((n): [string, string] => [flat(ago.format(n, "week")), addDays(now, n * 7)]),
      ...[-12, -6, -3, -2, -1, 1, 2, 3, 4, 5, 6, 9, 12].map((n): [string, string] => [flat(ago.format(n, "month")), addMonths(now, n)]),
    ])
    .sort((a, b) => Math.abs(daysBetween(now, a[1])) - Math.abs(daysBetween(now, b[1])));
  const weekdays = (["long", "short"] as const).map((weekday) => dayWriter(locale, { weekday }));
  // Some languages do not write “March” and “March 12” with the same word.
  const styles: Intl.DateTimeFormatOptions[] = [{ month: "long" }, { month: "short" }];
  const months = Array.from({ length: 12 }, (_, i) => {
    const at = Date.UTC(2024, i, 12);
    return styles.flatMap((style) => [
      flat(new Intl.DateTimeFormat(locale, { ...style, timeZone: "UTC" }).format(at)),
      flat(new Intl.DateTimeFormat(locale, { ...style, day: "numeric", timeZone: "UTC" }).formatToParts(at).find((p) => p.type === "month")?.value ?? ""),
    ]);
  });
  const order = new Intl.DateTimeFormat(locale, { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" })
    .formatToParts(0)
    .map((p) => p.type)
    .filter((t): t is "day" | "month" | "year" => t === "day" || t === "month" || t === "year");
  return { near, weekdays: Array.from({ length: 7 }, (_, i) => weekdays.map((name) => flat(name(addDays("2024-01-01", i))))), months, order };
}

const yearOf = (text: string, now: string) => {
  const year = Number(text);
  if (text.length > 2) return year;
  const age = Math.floor(Number(now.slice(0, 4)) / 100) * 100;
  // “87” is 1987, “31” is 2031: more than twenty years ahead, the year is in the past.
  return age + year > Number(now.slice(0, 4)) + 20 ? age + year - 100 : age + year;
};

/** The only name this beginning can mean, or -1. In French, “jui” hesitates between June and July. */
function nameAt(names: readonly (readonly string[])[], word: string): number {
  const exact = names.findIndex((all) => all.includes(word));
  if (exact >= 0 || word.length < 3) return exact;
  const found = names.flatMap((all, i) => (all.some((n) => n.startsWith(word)) ? [i] : []));
  return found.length === 1 ? (found[0] ?? -1) : -1;
}

/**
 * The day a person has just typed: “12/3”, “March 12”, “tomorrow”, “Monday”, “in 10 days”, “2027-03-12”.
 * `null` if nothing is certain.
 */
export function readDay(text: string, { now, locale, min, max }: Reading): string | null {
  const said = flat(text);
  if (!said) return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(said);
  if (iso) return dayOf(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const { near, weekdays, months, order } = wordsOf(now, locale);

  if (!/^\d/.test(said) || /[^\d\s/.-]/.test(said)) {
    const exact = near.find(([words]) => words === said) ?? (said.length > 2 ? near.find(([words]) => words.startsWith(said)) : undefined);
    if (exact) return exact[1];
    const day = nameAt(weekdays, said);
    if (day >= 0) return addDays(now, ((day + 1 - weekdayOf(now) + 6) % 7) + 1);
  }

  const split = said.split(/[\s/-]+/).filter(Boolean);
  // In French, “mar. 22 décembre” is a Tuesday, not the month of March.
  const parts = split.length > 2 && nameAt(weekdays, split[0] ?? "") >= 0 && split.slice(1).some((p) => nameAt(months, p) >= 0) ? split.slice(1) : split;
  const numbers = parts.filter((p) => /^\d+$/.test(p));
  const named = parts.filter((p) => /^\D+$/.test(p)).map((p) => nameAt(months, p)).find((m) => m >= 0);
  if (!numbers.length || numbers.length > 3) return null;
  /** Without a year: the next day that fits, or else the last one that has passed. */
  const pick = (month: number, date: number) => {
    const year = Number(now.slice(0, 4));
    const all = Array.from({ length: 10 }, (_, i) => dayOf(year - 4 + i, month, date)).filter((d) => d !== null);
    const allowed = all.filter((d) => (!min || d >= min) && (!max || d <= max));
    const list = allowed.length ? allowed : all;
    return list.find((d) => d >= now) ?? list.findLast((d) => d < now) ?? null;
  };
  if (named !== undefined) {
    const [a = "", b] = numbers;
    const date = a.length === 4 ? b : a;
    const year = a.length === 4 ? a : b;
    if (date === undefined) return dayOf(Number(year), named + 1, 1);
    return year === undefined ? pick(named + 1, Number(date)) : dayOf(yearOf(year, now), named + 1, Number(date));
  }
  // A word that is not understood: better to say so than to turn it into a random day.
  if (parts.length !== numbers.length) return null;
  const [first = "", second, third] = numbers;
  if (second === undefined) {
    // “15”: the next 15th.
    const date = Number(first);
    if (first.length > 2 || date < 1 || date > 31) return null;
    for (let i = 0; i < 12; i++) {
      const month = addMonths(monthOf(now), i);
      const day = dayOf(Number(month.slice(0, 4)), Number(month.slice(5, 7)), date);
      if (day && day >= now) return day;
    }
    return null;
  }
  if (first.length === 4) return dayOf(Number(first), Number(second), Number(third ?? 1));
  const dayFirst = order.indexOf("day") < order.indexOf("month");
  const [date, month] = (dayFirst ? [first, second] : [second, first]).map(Number) as [number, number];
  const at = (d: number, m: number) => (third === undefined ? pick(m, d) : dayOf(yearOf(third, now), m, d));
  // 3/25 can only be read one way, whatever the language.
  return at(date, month) ?? (month > 12 ? at(month, date) : null);
}

/** “March 12-18”, “12/3 - 18/3”, “tomorrow → Monday”. A single day gives an open period. */
export function readSpan(text: string, reading: Reading): [string, string | null] | null {
  // When a month is written in letters, a hyphen stuck between two numbers separates two days.
  const said = /\p{L}/u.test(text) ? text.replace(/(?<![\d-])(\d{1,2})-(\d{1,2})(?![\d-])/, "$1 – $2") : text;
  const [a = "", b] = said.trim().split(/\s+(?:au|à|jusqu.?au|to|until|through|al?|bis|-|–|→)\s+|\s*[–→]\s*/iu);
  const first = a.replace(/^(?:du|le|from|del?|vom|von)\s+/iu, "");
  if (b === undefined) {
    const day = readDay(first, reading);
    return day ? [day, null] : null;
  }
  const [, date, of] = /^(\d{1,2})(?:,?\s+(\d{4}))?$/.exec(b.trim()) ?? [];
  if (date && !/^\d{1,2}$/.test(first)) {
    // “March 12 to 18”, “December 28 to 3”: the last day is the first one to carry that number after the start.
    const start = readDay(of ? `${first} ${of}` : first, reading);
    if (!start) return null;
    const last = [start, addMonths(monthOf(start), 1)].map((day) => dayOf(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(date))).find((day) => day !== null && day >= start);
    return last ? [start, last] : null;
  }
  const end = readDay(b, reading);
  if (!end) return null;
  const year = Number(end.slice(0, 4));
  // “12 to 18 March”: the 12th is in the same month as the 18th. “December 28 to January 3, 2027”: December belongs to the year before.
  const start = /^\d{1,2}$/.test(first) ? dayOf(year, Number(end.slice(5, 7)), Number(first)) : (readDay(`${first} ${year}`, reading) ?? readDay(first, reading));
  if (!start) return null;
  if (start <= end) return [start, end];
  const before = readDay(`${first} ${year - 1}`, reading);
  // Written backwards, or straddling two years: the shortest period is the right one.
  return before && before <= end && daysBetween(before, end) < daysBetween(end, start) ? [before, end] : [end, start];
}
