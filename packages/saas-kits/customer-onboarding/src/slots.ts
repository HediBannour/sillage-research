/**
 * De la phrase aux créneaux. Aucune horloge ici : l'heure vient de votre serveur.
 * Un moment s'écrit « 2027-01-05T09:00 », à l'heure de l'atelier : on y vient à pied, personne n'a de fuseau à convertir.
 */
export interface Page {
  name: string;
  /** Ce que l'on vient réserver : « une révision de vélo ». */
  service: string;
  /** Durée d'un rendez-vous, en minutes. */
  minutes: number;
  /** Jours d'ouverture : 1 pour lundi, 7 pour dimanche. */
  days: readonly number[];
  /** Ouverture et fermeture, en minutes depuis minuit. */
  from: number;
  to: number;
}
/** Un moment qui n'est plus libre. */
export interface Taken {
  start: string;
  minutes: number;
}

/** Une page neuve a déjà des horaires : on corrige plus vite que l'on ne remplit. */
export const BLANK: Page = { name: "", service: "", minutes: 45, days: [2, 3, 4, 5, 6], from: 540, to: 1080 };
export const LENGTHS = [15, 30, 45, 60, 90, 120] as const;
const HALF = 30;
const [EARLY, LATE] = [360, 1380];
const halves = (from: number, to: number) => Array.from({ length: (to - from) / HALF + 1 }, (_, i) => from + i * HALF);
export const OPENINGS = halves(EARLY, LATE - 120);
/** On ferme au plus tôt après un rendez-vous entier. */
export const closings = ({ from, minutes }: Page) => halves(EARLY, LATE).filter((at) => at >= from + minutes);

/** Applique un changement. S'il ne reste plus la place d'un rendez-vous, la fermeture recule. */
export function change(page: Page, next: Partial<Page>): Page {
  const all = { ...page, ...next };
  return { ...all, to: Math.max(all.to, Math.ceil((all.from + all.minutes) / HALF) * HALF) };
}

/** Ce qui empêche la page d'exister, et où le corriger. */
export function missingIn(page: Page): { at: "name" | "service" | "days"; why: string } | null {
  if (!page.name.trim()) return { at: "name", why: "Donnez un nom à votre page." };
  if (!page.service.trim()) return { at: "service", why: "Dites ce que l’on vient y réserver." };
  if (page.days.length === 0) return { at: "days", why: "Choisissez au moins un jour." };
  return null;
}

const two = (n: number) => String(n).padStart(2, "0");
/** 570 minutes après minuit : « 09:30 ». */
export const clockOf = (minute: number) => `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
const minuteOf = (start: string) => Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));
const dayAfter = (day: string, count: number) => new Date(Date.parse(day) + count * 86_400_000).toISOString().slice(0, 10);
const weekdayOf = (start: string) => new Date(start.slice(0, 10)).getUTCDay() || 7;

/** Les départs encore libres d'un jour. Un rendez-vous finit toujours avant la fermeture. */
export function slotsOf(page: Page, day: string, taken: readonly Taken[], now: string): string[] {
  if (!page.days.includes(weekdayOf(day))) return [];
  const busy = taken.filter((t) => t.start.startsWith(day)).map((t) => ({ start: minuteOf(t.start), end: minuteOf(t.start) + t.minutes }));
  const free: string[] = [];
  for (let at = page.from; at + page.minutes <= page.to; at += page.minutes) {
    const start = `${day}T${clockOf(at)}`;
    if (start > now && !busy.some((b) => at < b.end && at + page.minutes > b.start)) free.push(start);
  }
  return free;
}
/** Les prochains jours où il reste de la place, sur quatre semaines. */
export const openDays = (page: Page, taken: readonly Taken[], now: string, count = 5) =>
  Array.from({ length: 28 }, (_, i) => dayAfter(now.slice(0, 10), i))
    .map((day) => ({ day, slots: slotsOf(page, day, taken, now) }))
    .filter(({ slots }) => slots.length > 0)
    .slice(0, count);
/** Combien de rendez-vous une semaine peut contenir. */
export const perWeek = (page: Page) => page.days.length * Math.max(0, Math.floor((page.to - page.from) / page.minutes));
/** Les rendez-vous déjà pris qui tombent hors des horaires. Ils restent : quelqu'un compte dessus. */
export const outside = <T extends Taken>(page: Page, taken: readonly T[]) => taken.filter(({ start, minutes }) => !page.days.includes(weekdayOf(start)) || minuteOf(start) < page.from || minuteOf(start) + minutes > page.to);

/** « Atelier Pignon & Fils » devient « atelier-pignon-fils ». Vide quand le nom n'a ni lettre latine ni chiffre : votre serveur choisira. */
export const slugOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-|-$/g, "");

const writer = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" });
  return (at: string) => format.format(new Date(at.length > 10 ? `${at}Z` : at));
};
/** « mardi 5 janvier », « mar. 5 », « 9:00 ». */
export const longDay = writer({ weekday: "long", day: "numeric", month: "long" });
export const shortDay = writer({ weekday: "short", day: "numeric" });
export const hour = writer({ hour: "numeric", minute: "2-digit" });
/** Les sept jours, du lundi au dimanche : la lettre qui se voit, le nom qui s'entend. Le 4 janvier 2027 est un lundi. */
const [letter, whole] = [writer({ weekday: "narrow" }), writer({ weekday: "long" })];
export const WEEK = [1, 2, 3, 4, 5, 6, 7].map((id) => {
  const day = dayAfter("2027-01-04", id - 1);
  return { id, letter: letter(day), name: whole(day) };
});
