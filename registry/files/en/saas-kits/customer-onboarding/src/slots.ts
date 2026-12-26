/**
 * From the sentence to the slots. No clock here: the time comes from your server.
 * A time is written “2027-01-05T09:00”, in the workshop's own time: people walk in, nobody has a time zone to convert.
 */
export interface Page {
  name: string;
  /** What people come to book: “a bike tune-up”. */
  service: string;
  /** Length of an appointment, in minutes. */
  minutes: number;
  /** Opening days: 1 for Monday, 7 for Sunday. */
  days: readonly number[];
  /** Opening and closing, in minutes since midnight. */
  from: number;
  to: number;
}
/** A time that is no longer free. */
export interface Taken {
  start: string;
  minutes: number;
}

/** A new page already has hours: correcting is faster than filling in. */
export const BLANK: Page = { name: "", service: "", minutes: 45, days: [2, 3, 4, 5, 6], from: 540, to: 1080 };
export const LENGTHS = [15, 30, 45, 60, 90, 120] as const;
const HALF = 30;
const [EARLY, LATE] = [360, 1380];
const halves = (from: number, to: number) => Array.from({ length: (to - from) / HALF + 1 }, (_, i) => from + i * HALF);
export const OPENINGS = halves(EARLY, LATE - 120);
/** Closing comes at the earliest after one full appointment. */
export const closings = ({ from, minutes }: Page) => halves(EARLY, LATE).filter((at) => at >= from + minutes);

/** Applies a change. If there is no longer room for one appointment, closing time moves later. */
export function change(page: Page, next: Partial<Page>): Page {
  const all = { ...page, ...next };
  return { ...all, to: Math.max(all.to, Math.ceil((all.from + all.minutes) / HALF) * HALF) };
}

/** What keeps the page from existing, and where to fix it. */
export function missingIn(page: Page): { at: "name" | "service" | "days"; why: string } | null {
  if (!page.name.trim()) return { at: "name", why: "Give your page a name." };
  if (!page.service.trim()) return { at: "service", why: "Say what people come to book." };
  if (page.days.length === 0) return { at: "days", why: "Choose at least one day." };
  return null;
}

const two = (n: number) => String(n).padStart(2, "0");
/** 570 minutes after midnight: “09:30”. */
export const clockOf = (minute: number) => `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
const minuteOf = (start: string) => Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));
const dayAfter = (day: string, count: number) => new Date(Date.parse(day) + count * 86_400_000).toISOString().slice(0, 10);
const weekdayOf = (start: string) => new Date(start.slice(0, 10)).getUTCDay() || 7;

/** The start times still free on a day. An appointment always ends before closing. */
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
/** The next days with room left, over four weeks. */
export const openDays = (page: Page, taken: readonly Taken[], now: string, count = 5) =>
  Array.from({ length: 28 }, (_, i) => dayAfter(now.slice(0, 10), i))
    .map((day) => ({ day, slots: slotsOf(page, day, taken, now) }))
    .filter(({ slots }) => slots.length > 0)
    .slice(0, count);
/** How many bookings a week can hold. */
export const perWeek = (page: Page) => page.days.length * Math.max(0, Math.floor((page.to - page.from) / page.minutes));
/** The bookings already made that fall outside the hours. They stay: someone is counting on them. */
export const outside = <T extends Taken>(page: Page, taken: readonly T[]) => taken.filter(({ start, minutes }) => !page.days.includes(weekdayOf(start)) || minuteOf(start) < page.from || minuteOf(start) + minutes > page.to);

/** “Atelier Pignon & Fils” becomes “atelier-pignon-fils”. Empty when the name has neither a Latin letter nor a digit: your server will choose. */
export const slugOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-|-$/g, "");

const writer = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
  return (at: string) => format.format(new Date(at.length > 10 ? `${at}Z` : at));
};
/** “Tuesday, January 5”, “5 Tue”, “9:00 AM”. */
export const longDay = writer({ weekday: "long", day: "numeric", month: "long" });
export const shortDay = writer({ weekday: "short", day: "numeric" });
export const hour = writer({ hour: "numeric", minute: "2-digit" });
/** The seven days, from Monday to Sunday: the letter that is seen, the name that is heard. January 4, 2027 is a Monday. */
const [letter, whole] = [writer({ weekday: "narrow" }), writer({ weekday: "long" })];
export const WEEK = [1, 2, 3, 4, 5, 6, 7].map((id) => {
  const day = dayAfter("2027-01-04", id - 1);
  return { id, letter: letter(day), name: whole(day) };
});
