#!/usr/bin/env node
/**
 * Deadline for answering a rights request (GDPR, Article 12): one month, to the same day.
 * Usage: node deadline.mjs 2026-01-31 [--question=2026-02-03 --answer=2026-02-10] [--extended]
 * The calculation follows Guidelines 01/2022 of the European Data Protection Board, points 159 to 162.
 * Public holidays of mainland France, without the two days specific to Alsace-Moselle. Elsewhere, replace them.
 */
import { pathToFileURL } from "node:url";

const DAY = 86400000;
const read = (iso) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(t) || write(t) !== iso) throw new Error(`Unreadable date: “${iso}”. Expected: YYYY-MM-DD.`);
  return t;
};
const write = (t) => new Date(t).toISOString().slice(0, 10);
const full = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const spell = (iso) => full.format(read(iso)).replace(" 1 ", " 1 ");
const days = (n) => `${n} day${n > 1 ? "s" : ""}`;

/** Easter Sunday, Gregorian calendar (Meeus's method). */
export function easter(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return write(Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1));
}

export function holidays(year) {
  const sunday = read(easter(year));
  return new Map([
    [`${year}-01-01`, "New Year's Day"],
    [write(sunday + DAY), "Easter Monday"],
    [`${year}-05-01`, "Labor Day"],
    [`${year}-05-08`, "Victory Day"],
    [write(sunday + 39 * DAY), "Ascension Day"],
    [write(sunday + 50 * DAY), "Whit Monday"],
    [`${year}-07-14`, "Bastille Day"],
    [`${year}-08-15`, "Assumption Day"],
    [`${year}-11-01`, "All Saints' Day"],
    [`${year}-11-11`, "Armistice Day"],
    [`${year}-12-25`, "Christmas Day"],
  ]);
}

/** Same day of the month n months later; last day of the month if it does not exist. */
export function addMonths(iso, n) {
  const d = new Date(read(iso));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return write(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last)));
}

const WEEKEND = { 0: "Sunday", 6: "Saturday" };
export function nextWorkingDay(iso) {
  let t = read(iso);
  const crossed = [];
  for (;;) {
    const at = write(t), weekday = new Date(t).getUTCDay();
    const off = holidays(new Date(t).getUTCFullYear()).get(at) ?? WEEKEND[weekday];
    if (!off) return { date: at, crossed };
    crossed.push(off);
    t += DAY;
  }
}

/** `asked` and `answered`: the question asked to check the identity or clarify the request, and its answer. */
export function deadline({ received, asked, answered, extended = false }) {
  let pause = 0;
  if (asked || answered) {
    if (!asked || !answered) throw new Error("Give both dates: the question and the answer.");
    if (read(asked) < read(received)) throw new Error("The question is dated before the request.");
    if (read(answered) < read(asked)) throw new Error("The answer is dated before the question.");
    pause = (read(answered) - read(asked)) / DAY;
  }
  const end = (months) => {
    const plain = write(read(addMonths(received, months)) + pause * DAY);
    return { plain, ...nextWorkingDay(plain) };
  };
  return { ...end(extended ? 3 : 1), pause, waited: asked ? (read(asked) - read(received)) / DAY : 0, notice: end(1).date };
}

function main() {
  const words = process.argv.slice(2);
  const flag = (name) => words.find((w) => w.startsWith(`--${name}=`))?.split("=")[1];
  const received = words.find((w) => !w.startsWith("--"));
  if (!received) {
    console.error("Usage: node deadline.mjs YYYY-MM-DD [--question=YYYY-MM-DD --answer=YYYY-MM-DD] [--extended]");
    process.exit(2);
  }
  const extended = words.includes("--extended");
  const out = deadline({ received, asked: flag("question"), answered: flag("answer"), extended });
  console.log(`Request received on ${spell(received)}.`);
  if (out.pause) console.log(`Clock stopped for ${days(out.pause)}, the time to get the answer. This only holds if the question went out without delay: here, ${days(out.waited)} after the request.`);
  console.log(`Answer due by ${spell(out.date)} at the latest.`);
  if (out.crossed.length) {
    const [first] = out.crossed;
    console.log(`The deadline of ${spell(out.plain)}${Object.values(WEEKEND).includes(first) ? "" : `, ${first},`} moves to the next working day.`);
  }
  if (extended) console.log(`Extension: the person must be told the reason by ${spell(out.notice)} at the latest. A lot of work is not enough to justify it.`);
  else console.log("This is a maximum: the rule is to answer without undue delay.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
