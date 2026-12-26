#!/usr/bin/env node
/**
 * Last day to give notice on a contract that renews by itself, counted back from the end of the period.
 * Usage: node notice.mjs 2027-08-31 6m [--renews=24m] [--margin=14]
 * Notice period: 6m for six months, 90d for ninety days. The margin gives the letter time to arrive.
 * Public holidays of mainland France, without the two days specific to Alsace-Moselle.
 */
import { pathToFileURL } from "node:url";

const DAY = 86400000;
const write = (t) => new Date(t).toISOString().slice(0, 10);
const read = (iso) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(t) || write(t) !== iso) throw new Error(`Unreadable date: “${iso}”. Expected: YYYY-MM-DD.`);
  return t;
};
const full = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const spell = (iso) => full.format(read(iso)).replace(" 1 ", " 1 ");
const days = (n) => `${n} day${n > 1 ? "s" : ""}`;

/** A period and its unit. `d` reads like `j`. */
export function span(text) {
  const [, n, unit] = /^([1-9]\d{0,2})([mjd])$/.exec(text ?? "") ?? [];
  if (!n) throw new Error(`Unreadable period: “${text}”. Expected: 3m for three months, 90d for ninety days.`);
  return { n: Number(n), month: unit === "m" };
}

/** Same day of the month n months away; last day of the month if it does not exist. */
export function addMonths(iso, n) {
  const d = new Date(read(iso));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return write(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last)));
}
const move = (iso, text, way) => {
  const { n, month } = span(text);
  return month ? addMonths(iso, way * n) : write(read(iso) + way * n * DAY);
};

/** Easter Sunday, Gregorian calendar (Meeus's method). */
function easter(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}
const FIXED = ["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"];
const isOff = (t) => {
  const year = new Date(t).getUTCFullYear();
  return [0, 6].includes(new Date(t).getUTCDay()) || FIXED.includes(write(t).slice(5)) || [1, 39, 50].some((n) => easter(year) + n * DAY === t);
};
/** The day itself, or the first working day before it: a letter that is one day late is worth nothing. */
export function workingDayBefore(iso) {
  let t = read(iso);
  while (isOff(t)) t -= DAY;
  return write(t);
}

/** `end`: last day of the current period. `today` is only used to say how much time is left. */
export function notice({ end, period, renewal, margin = 14, today }) {
  const last = move(end, period, -1);
  const post = workingDayBefore(write(read(last) - margin * DAY));
  // The next period is counted from its first day: from March 1 to February 29, in a leap year.
  const next = renewal ? write(read(move(write(read(end) + DAY), renewal, 1)) - DAY) : undefined;
  const from = (iso) => (read(iso) - read(today)) / DAY;
  return { last, working: workingDayBefore(last), post, next, ...(today ? { left: from(post), late: -from(last) } : {}) };
}

function main() {
  const words = process.argv.slice(2);
  const flag = (name) => words.find((w) => w.startsWith(`--${name}=`))?.split("=")[1];
  const [end, period] = words.filter((w) => !w.startsWith("--"));
  if (!end || !period) {
    console.error("Usage: node notice.mjs <last day of the period, YYYY-MM-DD> <notice period, 6m or 90d> [--renews=24m] [--margin=14]");
    process.exit(2);
  }
  const margin = Number(flag("margin") ?? 14);
  if (!Number.isInteger(margin) || margin < 0) throw new Error("The margin is a number of days, from 0 up.");
  const out = notice({ end, period, renewal: flag("renews"), margin, today: write(Date.now()) });
  console.log(`The period ends on ${spell(end)}.`);
  console.log(`Last day to give notice: ${spell(out.last)}.${out.working === out.last ? "" : ` Last working day before it: ${spell(out.working)}.`}`);
  console.log(`To be mailed by ${spell(out.post)}, to give the letter ${days(margin)}.`);
  if (out.late > 0) console.log(`The notice date was missed by ${days(out.late)}: read the renewal clause and the exit clause.`);
  else if (out.left < 0) console.log("The recommended day has passed, the notice period is still open: choose a faster delivery that the contract accepts.");
  else console.log(`${days(out.left)} left.`);
  if (out.next) console.log(`Without a letter: committed until ${spell(out.next)}.`);
  console.log("The contract prevails over this calculation: it may count to the end of the month, or require the letter to be received.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
