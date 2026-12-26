/** day : des jours écrits « 2026-12-22 », sans heure ni fuseau. Un jour choisi à Nantes reste le même à Tokyo. */

const pad = (n: number, size = 2) => String(n).padStart(size, "0");
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
const write = (at: number) => new Date(at).toISOString().slice(0, 10);

/** Un jour qui existe, ou `null` : le 31 avril n'en est pas un. */
export function dayOf(year: number, month: number, day: number): string | null {
  const text = `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
  const at = time(text);
  return Number.isNaN(at) || write(at) !== text ? null : text;
}
/** Le jour qu'il est, à l'heure de la personne. */
export const dayNow = (now = new Date()) => `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const addDays = (day: string, count: number) => write(time(day) + count * 86_400_000);
export const daysBetween = (from: string, to: string) => Math.round((time(to) - time(from)) / 86_400_000);
/** Le même jour, `count` mois plus loin. Le 31 janvier donne le 28 février. */
export function addMonths(day: string, count: number): string {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1 + count, 1));
  const last = new Date(Date.UTC(year, month + count, 0)).getUTCDate();
  return `${pad(first.getUTCFullYear(), 4)}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(date, last))}`;
}
/** Le premier du mois. */
export const monthOf = (day: string) => `${day.slice(0, 7)}-01`;
/** 1 lundi … 7 dimanche. */
export const weekdayOf = (day: string) => new Date(time(day)).getUTCDay() || 7;
/** Le premier jour de la semaine de ce jour. */
export const weekOf = (day: string, first: number) => addDays(day, -((weekdayOf(day) - first + 7) % 7));

const SUNDAY = "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const SATURDAY = "AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";
/** Le jour qui ouvre la semaine dans cette langue : lundi en France, dimanche aux États-Unis, samedi en Égypte. */
export function weekStart(locale: string): number {
  // Tous les navigateurs ne savent pas le dire : sans cette liste, le serveur et la page ne seraient pas d'accord.
  const region = new Intl.Locale(locale).maximize().region ?? "";
  return SUNDAY.includes(region) ? 7 : SATURDAY.includes(region) ? 6 : 1;
}

/** Écrit un jour. Toujours en temps universel : c'est ainsi qu'il est rangé. */
export const dayWriter = (locale: string, style: Intl.DateTimeFormatOptions) => {
  const full = new Intl.DateTimeFormat(locale, { ...style, timeZone: "UTC" });
  return (day: string) => full.format(time(day));
};

/** Sans accents ni ponctuation. « 1er », « 2nd » et « 3º » deviennent des nombres. */
const flat = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’ʼ]/g, "'").replace(/[.,]/g, " ").replace(/(\d)(?:er|st|nd|rd|th|[ºª])(?=\s|$)/g, "$1").replace(/\s+/g, " ").trim();

interface Reading {
  now: string;
  locale: string;
  /** Sans année écrite, le jour est cherché entre ces bornes. */
  min?: string;
  max?: string;
}

interface Words {
  /** « demain », « dans 3 jours », « la semaine prochaine » : la phrase, et le jour où elle mène. */
  near: [string, string][];
  weekdays: string[][];
  months: string[][];
  /** L'ordre du jour, du mois et de l'année dans un nombre comme 12/3. */
  order: ("day" | "month" | "year")[];
}
/** Les mots du temps dans cette langue, demandés au navigateur : rien n'est traduit ici. */
function wordsOf(now: string, locale: string): Words {
  // « avant-hier » et « il y a 2 jours » se disent tous les deux.
  const near = (["auto", "always"] as const)
    .map((numeric) => new Intl.RelativeTimeFormat(locale, { numeric }))
    .flatMap((ago) => [
      ...Array.from({ length: 91 }, (_, i) => i - 30).map((n): [string, string] => [flat(ago.format(n, "day")), addDays(now, n)]),
      ...[-3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12].map((n): [string, string] => [flat(ago.format(n, "week")), addDays(now, n * 7)]),
      ...[-12, -6, -3, -2, -1, 1, 2, 3, 4, 5, 6, 9, 12].map((n): [string, string] => [flat(ago.format(n, "month")), addMonths(now, n)]),
    ])
    .sort((a, b) => Math.abs(daysBetween(now, a[1])) - Math.abs(daysBetween(now, b[1])));
  const weekdays = (["long", "short"] as const).map((weekday) => dayWriter(locale, { weekday }));
  // Certaines langues n'écrivent pas « mars » et « 12 mars » avec le même mot.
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
  // « 87 » est 1987, « 31 » est 2031 : au-delà de vingt ans devant soi, l'année est passée.
  return age + year > Number(now.slice(0, 4)) + 20 ? age + year - 100 : age + year;
};

/** Le seul nom que ce début désigne, ou -1. « jui » hésite entre juin et juillet. */
function nameAt(names: readonly (readonly string[])[], word: string): number {
  const exact = names.findIndex((all) => all.includes(word));
  if (exact >= 0 || word.length < 3) return exact;
  const found = names.flatMap((all, i) => (all.some((n) => n.startsWith(word)) ? [i] : []));
  return found.length === 1 ? (found[0] ?? -1) : -1;
}

/**
 * Le jour qu'une personne vient de taper : « 12/3 », « 12 mars », « demain », « lundi », « dans 10 jours », « 2027-03-12 ».
 * `null` si rien n'est sûr.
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
  // « mar. 22 décembre » : un mardi, et non le mois de mars.
  const parts = split.length > 2 && nameAt(weekdays, split[0] ?? "") >= 0 && split.slice(1).some((p) => nameAt(months, p) >= 0) ? split.slice(1) : split;
  const numbers = parts.filter((p) => /^\d+$/.test(p));
  const named = parts.filter((p) => /^\D+$/.test(p)).map((p) => nameAt(months, p)).find((m) => m >= 0);
  if (!numbers.length || numbers.length > 3) return null;
  /** Sans année : le prochain jour qui convienne, sinon le dernier qui soit passé. */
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
  // Un mot que l'on ne comprend pas : mieux vaut le dire que d'en faire un jour au hasard.
  if (parts.length !== numbers.length) return null;
  const [first = "", second, third] = numbers;
  if (second === undefined) {
    // « 15 » : le prochain 15.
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
  // 3/25 ne se lit que dans un sens, quelle que soit la langue.
  return at(date, month) ?? (month > 12 ? at(month, date) : null);
}

/** « du 12 au 18 mars », « March 12-18 », « 12/3 - 18/3 », « demain → lundi ». Un seul jour donne une période ouverte. */
export function readSpan(text: string, reading: Reading): [string, string | null] | null {
  // Quand un mois est écrit en lettres, un tiret collé entre deux nombres sépare deux jours.
  const said = /\p{L}/u.test(text) ? text.replace(/(?<![\d-])(\d{1,2})-(\d{1,2})(?![\d-])/, "$1 – $2") : text;
  const [a = "", b] = said.trim().split(/\s+(?:au|à|jusqu.?au|to|until|through|al?|bis|-|–|→)\s+|\s*[–→]\s*/iu);
  const first = a.replace(/^(?:du|le|from|del?|vom|von)\s+/iu, "");
  if (b === undefined) {
    const day = readDay(first, reading);
    return day ? [day, null] : null;
  }
  const [, date, of] = /^(\d{1,2})(?:,?\s+(\d{4}))?$/.exec(b.trim()) ?? [];
  if (date && !/^\d{1,2}$/.test(first)) {
    // « March 12 to 18 », « 28 décembre au 3 » : le dernier jour est le premier à porter ce nombre après le début.
    const start = readDay(of ? `${first} ${of}` : first, reading);
    if (!start) return null;
    const last = [start, addMonths(monthOf(start), 1)].map((day) => dayOf(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(date))).find((day) => day !== null && day >= start);
    return last ? [start, last] : null;
  }
  const end = readDay(b, reading);
  if (!end) return null;
  const year = Number(end.slice(0, 4));
  // « 12 au 18 mars » : le 12 est du même mois que le 18. « 28 décembre au 3 janvier 2027 » : décembre est de l'année d'avant.
  const start = /^\d{1,2}$/.test(first) ? dayOf(year, Number(end.slice(5, 7)), Number(first)) : (readDay(`${first} ${year}`, reading) ?? readDay(first, reading));
  if (!start) return null;
  if (start <= end) return [start, end];
  const before = readDay(`${first} ${year - 1}`, reading);
  // Écrits à l'envers, ou à cheval sur deux années : la période la plus courte est la bonne.
  return before && before <= end && daysBetween(before, end) < daysBetween(end, start) ? [before, end] : [end, start];
}
