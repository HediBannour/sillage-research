#!/usr/bin/env node
/**
 * Date limite pour répondre à une demande de droits (RGPD, article 12) : un mois, au même quantième.
 * Usage : node deadline.mjs 2026-01-31 [--question=2026-02-03 --reponse=2026-02-10] [--prolonge]
 * Le calcul suit les lignes directrices 01/2022 du Comité européen, points 159 à 162.
 * Jours fériés de France métropolitaine, sans les deux jours propres à l'Alsace-Moselle.
 */
import { pathToFileURL } from "node:url";

const DAY = 86400000;
const read = (iso) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(t) || write(t) !== iso) throw new Error(`Date illisible : « ${iso} ». Attendu : AAAA-MM-JJ.`);
  return t;
};
const write = (t) => new Date(t).toISOString().slice(0, 10);
const full = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const spell = (iso) => full.format(read(iso)).replace(" 1 ", " 1er ");
const days = (n) => `${n} jour${n > 1 ? "s" : ""}`;

/** Dimanche de Pâques, calendrier grégorien (méthode de Meeus). */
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
    [`${year}-01-01`, "jour de l'an"],
    [write(sunday + DAY), "lundi de Pâques"],
    [`${year}-05-01`, "fête du Travail"],
    [`${year}-05-08`, "8 mai"],
    [write(sunday + 39 * DAY), "Ascension"],
    [write(sunday + 50 * DAY), "lundi de Pentecôte"],
    [`${year}-07-14`, "14 juillet"],
    [`${year}-08-15`, "15 août"],
    [`${year}-11-01`, "Toussaint"],
    [`${year}-11-11`, "11 novembre"],
    [`${year}-12-25`, "Noël"],
  ]);
}

/** Même quantième n mois plus tard ; dernier jour du mois s'il n'existe pas. */
export function addMonths(iso, n) {
  const d = new Date(read(iso));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return write(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), last)));
}

const WEEKEND = { 0: "dimanche", 6: "samedi" };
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

/** `asked` et `answered` : la question posée pour vérifier l'identité ou préciser la demande, et sa réponse. */
export function deadline({ received, asked, answered, extended = false }) {
  let pause = 0;
  if (asked || answered) {
    if (!asked || !answered) throw new Error("Donner les deux dates : la question et la réponse.");
    if (read(asked) < read(received)) throw new Error("La question est datée d'avant la demande.");
    if (read(answered) < read(asked)) throw new Error("La réponse est datée d'avant la question.");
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
    console.error("Usage : node deadline.mjs AAAA-MM-JJ [--question=AAAA-MM-JJ --reponse=AAAA-MM-JJ] [--prolonge]");
    process.exit(2);
  }
  const extended = words.includes("--prolonge");
  const out = deadline({ received, asked: flag("question"), answered: flag("reponse"), extended });
  console.log(`Demande reçue le ${spell(received)}.`);
  if (out.pause) console.log(`Délai suspendu ${days(out.pause)}, le temps d'obtenir la réponse. Cela ne vaut que si la question est partie sans tarder : ici, ${days(out.waited)} après la demande.`);
  console.log(`Réponse due au plus tard le ${spell(out.date)}.`);
  if (out.crossed.length) {
    const [first] = out.crossed;
    console.log(`L'échéance du ${spell(out.plain)}${Object.values(WEEKEND).includes(first) ? "" : `, ${first},`} est reportée au jour ouvrable suivant.`);
  }
  if (extended) console.log(`Prolongation : la personne doit en connaître le motif au plus tard le ${spell(out.notice)}. Un gros travail ne suffit pas à la justifier.`);
  else console.log("C'est un maximum : la règle est de répondre dans les meilleurs délais.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
