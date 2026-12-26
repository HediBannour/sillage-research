/** Les jours : calcul sans fuseau, et lecture de ce que l'on tape. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { addDays, addMonths, dayNow, dayOf, dayWriter, daysBetween, readDay, readSpan, weekOf, weekStart, weekdayOf } = await load("packages/ui/lib/day.ts");
const now = "2026-12-22"; // un mardi
const fr = { now, locale: "fr-FR" };

test("jour : le calcul ne dépend ni de l'heure ni du fuseau", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-29", 1), "2026-03-30", "le jour du changement d'heure dure un jour");
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2026-12-15", -12), "2025-12-15");
  assert.equal(daysBetween("2026-12-22", "2027-01-01"), 10);
  assert.equal(dayOf(2026, 2, 29), null);
  assert.equal(dayOf(2028, 2, 29), "2028-02-29");
  assert.equal(weekdayOf(now), 2);
  assert.equal(dayNow(new Date(2026, 11, 22, 23, 59)), now);
});
test("semaine : elle commence le jour voulu par la langue", () => {
  assert.deepEqual(["fr-FR", "en-US", "en-GB", "ar-EG", "de", "en"].map(weekStart), [1, 7, 1, 6, 1, 7]);
  assert.equal(weekOf(now, 1), "2026-12-21");
  assert.equal(weekOf(now, 7), "2026-12-20");
});
test("saisie en français : les mots, les chiffres et les abréviations", () => {
  const cases = {
    "aujourd\u2019hui": now, "aujourd'hui": now, demain: "2026-12-23", dem: "2026-12-23", "après-demain": "2026-12-24", hier: "2026-12-21",
    "dans 10 jours": "2027-01-01", "il y a 2 jours": "2026-12-20", "la semaine prochaine": "2026-12-29", "dans 2 mois": "2027-02-22",
    lundi: "2026-12-28", mardi: "2026-12-29", sam: "2026-12-26",
    "12/3": "2027-03-12", "12-3": "2027-03-12", "12 mars": "2027-03-12", "24 déc": "2026-12-24", "24 dec.": "2026-12-24", "avant-hier": "2026-12-20", "mar. 9 juin": "2027-06-09", "1er mars": "2027-03-01",
    "12/3/26": "2026-03-12", "12/3/1987": "1987-03-12", "12/3/87": "1987-03-12", "12 mars 2028": "2028-03-12", "2027-03-12": "2027-03-12",
    "15": "2027-01-15", "31/2": null, "32": null, "jui": null, "14 jui": null, bonjour: null, "": null, "12 avrilll": null,
  };
  const wrong = Object.entries(cases).filter(([text, day]) => readDay(text, fr) !== day).map(([text, day]) => `${text} : ${readDay(text, fr)}, attendu ${day}`);
  assert.deepEqual(wrong, []);
});
test("saisie dans d'autres langues : l'ordre et les mots viennent du navigateur", () => {
  assert.equal(readDay("12/3", { now, locale: "en-US" }), "2027-12-03");
  assert.equal(readDay("tomorrow", { now, locale: "en-US" }), "2026-12-23");
  assert.equal(readDay("March 12, 2027", { now, locale: "en-US" }), "2027-03-12");
  assert.equal(readDay("12/3", { now, locale: "en-GB" }), "2027-03-12");
  assert.equal(readDay("mañana", { now, locale: "es" }), "2026-12-23");
  assert.equal(readDay("morgen", { now, locale: "de" }), "2026-12-23");
  assert.equal(readDay("3/25", { now, locale: "fr-FR" }), "2027-03-25");
});
test("saisie : ce que la pièce écrit, elle sait le relire", () => {
  for (const locale of ["fr-FR", "en-US", "en-GB", "de-DE", "es-ES", "it-IT", "pt-PT", "nl-NL", "pl-PL"]) {
    const show = dayWriter(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    for (const day of ["2026-12-22", "2027-03-01", "2027-06-09", "2027-07-14", "2027-05-31"]) assert.equal(readDay(show(day), { now, locale }), day, `${locale} : ${show(day)}`);
  }
});
test("saisie : sans année, les bornes décident", () => {
  assert.equal(readDay("12 mars", { ...fr, max: now }), "2026-03-12");
  assert.equal(readDay("12 mars", { ...fr, min: now }), "2027-03-12");
});
test("période : le premier jour prend le mois du dernier, et l'ordre se rétablit", () => {
  assert.deepEqual(readSpan("du 12 au 18 mars", fr), ["2027-03-12", "2027-03-18"]);
  assert.deepEqual(readSpan("12/3 - 18/3", fr), ["2027-03-12", "2027-03-18"]);
  assert.deepEqual(readSpan("demain → lundi", fr), ["2026-12-23", "2026-12-28"]);
  assert.deepEqual(readSpan("28 déc au 24 déc", fr), ["2026-12-24", "2026-12-28"]);
  assert.deepEqual(readSpan("28 décembre – 3 janvier 2028", fr), ["2027-12-28", "2028-01-03"]);
  assert.deepEqual(readSpan("12 mars – 18 mars 2029", fr), ["2029-03-12", "2029-03-18"]);
  assert.deepEqual(readSpan("Dec 28 – Jan 3, 2028", { now, locale: "en-US" }), ["2027-12-28", "2028-01-03"]);
  assert.deepEqual(readSpan("demain", fr), ["2026-12-23", null]);
  assert.equal(readSpan("12 au 45", fr), null);
});
test("période : le mois écrit une seule fois vaut pour les deux jours, devant comme derrière", () => {
  const en = { now, locale: "en-US" };
  const cases = [
    ["March 12 to 18", en, ["2027-03-12", "2027-03-18"]],
    ["March 12-18", en, ["2027-03-12", "2027-03-18"]],
    ["from March 12 to 18, 2028", en, ["2028-03-12", "2028-03-18"]],
    ["Dec 28 to 3", en, ["2026-12-28", "2027-01-03"]],
    ["12-18 mars", fr, ["2027-03-12", "2027-03-18"]],
    ["du 12-18 mars 2028", fr, ["2028-03-12", "2028-03-18"]],
    ["12/3 au 18", fr, ["2027-03-12", "2027-03-18"]],
    ["demain au 28", fr, ["2026-12-23", "2026-12-28"]],
    ["12 au 18", fr, ["2027-01-12", "2027-01-18"]],
    // Un seul jour écrit avec des tirets reste un seul jour.
    ["12-3-2027", fr, ["2027-03-12", null]],
    ["12-mars-2027", fr, ["2027-03-12", null]],
    ["2027-03-12", fr, ["2027-03-12", null]],
    ["March 12, 2027", en, ["2027-03-12", null]],
    ["12 mars au 45", fr, null],
  ];
  const wrong = cases.filter(([text, reading, days]) => JSON.stringify(readSpan(text, reading)) !== JSON.stringify(days)).map(([text, reading, days]) => `${text} : ${readSpan(text, reading)}, attendu ${days}`);
  assert.deepEqual(wrong, []);
});
