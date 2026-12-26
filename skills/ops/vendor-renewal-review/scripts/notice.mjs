#!/usr/bin/env node
/**
 * Dernier jour pour dénoncer un contrat qui se reconduit tout seul, compté à rebours depuis la fin de la période.
 * Usage : node notice.mjs 2027-08-31 6m [--reconduit=24m] [--marge=14]
 * Préavis : 6m pour six mois, 90j pour quatre-vingt-dix jours. La marge laisse à la lettre le temps d'arriver.
 * Jours fériés de France métropolitaine, sans les deux jours propres à l'Alsace-Moselle.
 */
import { pathToFileURL } from "node:url";

const DAY = 86400000;
const write = (t) => new Date(t).toISOString().slice(0, 10);
const read = (iso) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(t) || write(t) !== iso) throw new Error(`Date illisible : « ${iso} ». Attendu : AAAA-MM-JJ.`);
  return t;
};
const full = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const spell = (iso) => full.format(read(iso)).replace(" 1 ", " 1er ");
const days = (n) => `${n} jour${n > 1 ? "s" : ""}`;

/** Une durée et son unité. `d` se lit comme `j`. */
export function span(text) {
  const [, n, unit] = /^([1-9]\d{0,2})([mjd])$/.exec(text ?? "") ?? [];
  if (!n) throw new Error(`Durée illisible : « ${text} ». Attendu : 3m pour trois mois, 90j pour quatre-vingt-dix jours.`);
  return { n: Number(n), month: unit === "m" };
}

/** Même quantième n mois plus loin ; dernier jour du mois s'il n'existe pas. */
export function addMonths(iso, n) {
  const d = new Date(read(iso));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return write(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last)));
}
const move = (iso, text, way) => {
  const { n, month } = span(text);
  return month ? addMonths(iso, way * n) : write(read(iso) + way * n * DAY);
};

/** Dimanche de Pâques, calendrier grégorien (méthode de Meeus). */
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
/** Le jour même, ou le premier jour ouvré avant lui : une lettre en retard d'un jour ne vaut rien. */
export function workingDayBefore(iso) {
  let t = read(iso);
  while (isOff(t)) t -= DAY;
  return write(t);
}

/** `end` : dernier jour de la période en cours. `today` ne sert qu'à dire le temps qu'il reste. */
export function notice({ end, period, renewal, margin = 14, today }) {
  const last = move(end, period, -1);
  const post = workingDayBefore(write(read(last) - margin * DAY));
  // La période suivante se compte depuis son premier jour : du 1er mars au 29 février, une année bissextile.
  const next = renewal ? write(read(move(write(read(end) + DAY), renewal, 1)) - DAY) : undefined;
  const from = (iso) => (read(iso) - read(today)) / DAY;
  return { last, working: workingDayBefore(last), post, next, ...(today ? { left: from(post), late: -from(last) } : {}) };
}

function main() {
  const words = process.argv.slice(2);
  const flag = (name) => words.find((w) => w.startsWith(`--${name}=`))?.split("=")[1];
  const [end, period] = words.filter((w) => !w.startsWith("--"));
  if (!end || !period) {
    console.error("Usage : node notice.mjs <dernier jour de la période, AAAA-MM-JJ> <préavis, 6m ou 90j> [--reconduit=24m] [--marge=14]");
    process.exit(2);
  }
  const margin = Number(flag("marge") ?? 14);
  if (!Number.isInteger(margin) || margin < 0) throw new Error("La marge est un nombre de jours, à partir de 0.");
  const out = notice({ end, period, renewal: flag("reconduit"), margin, today: write(Date.now()) });
  console.log(`La période se termine le ${spell(end)}.`);
  console.log(`Dernier jour pour dénoncer : le ${spell(out.last)}.${out.working === out.last ? "" : ` Dernier jour ouvré avant lui : le ${spell(out.working)}.`}`);
  console.log(`À poster au plus tard le ${spell(out.post)}, pour laisser ${days(margin)} à la lettre.`);
  if (out.late > 0) console.log(`Le préavis est dépassé de ${days(out.late)} : lire la clause de reconduction et la clause de sortie.`);
  else if (out.left < 0) console.log("Le jour conseillé est passé, le préavis court encore : choisir un envoi plus rapide que le contrat accepte.");
  else console.log(`Il reste ${days(out.left)}.`);
  if (out.next) console.log(`Sans lettre : engagement jusqu'au ${spell(out.next)}.`);
  console.log("Le contrat l'emporte sur ce calcul : il peut compter en fin de mois, ou exiger que la lettre soit reçue.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
