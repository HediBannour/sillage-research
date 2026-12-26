import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonths, deadline, easter, holidays, nextWorkingDay } from "./deadline.mjs";

test("Pâques tombe juste", () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2028, 2038].map(easter), ["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2028-04-16", "2038-04-25"]);
});
test("onze jours fériés par an", () => {
  const days = holidays(2026);
  assert.equal(days.size, 11);
  assert.equal(days.get("2026-05-14"), "Ascension");
  assert.equal(days.get("2026-05-25"), "lundi de Pentecôte");
});
test("les exemples du Comité européen : 5 mars, 31 août", () => {
  assert.equal(deadline({ received: "2024-03-05" }).date, "2024-04-05");
  assert.equal(deadline({ received: "2026-08-31" }).date, "2026-09-30");
});
test("un quantième absent se ramène au dernier jour du mois", () => {
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonths("2026-11-30", 3), "2027-02-28");
});
test("un samedi, un pont ou une fin d'année repoussent au jour ouvrable suivant", () => {
  assert.equal(deadline({ received: "2026-01-31" }).date, "2026-03-02");
  assert.deepEqual(nextWorkingDay("2026-04-05"), { date: "2026-04-07", crossed: ["dimanche", "lundi de Pâques"] });
  assert.equal(deadline({ received: "2026-04-01" }).date, "2026-05-04");
  assert.equal(nextWorkingDay("2027-12-31").date, "2027-12-31");
  assert.equal(nextWorkingDay("2028-01-01").date, "2028-01-03");
});
test("la question suspend le délai jusqu'à la réponse", () => {
  const out = deadline({ received: "2026-03-02", asked: "2026-03-04", answered: "2026-03-11" });
  assert.equal(out.pause, 7);
  assert.equal(out.waited, 2);
  assert.equal(out.date, "2026-04-09");
});
test("une prolongation mène à trois mois, et s'annonce avant la fin du premier", () => {
  const out = deadline({ received: "2026-06-15", extended: true });
  assert.equal(out.date, "2026-09-15");
  assert.equal(out.notice, "2026-07-15");
});
test("refuse une date impossible ou des dates dans le désordre", () => {
  assert.throws(() => deadline({ received: "2026-02-30" }), /illisible/);
  assert.throws(() => deadline({ received: "31/01/2026" }), /illisible/);
  assert.throws(() => deadline({ received: "2026-03-02", asked: "2026-03-04" }), /deux dates/);
  assert.throws(() => deadline({ received: "2026-03-02", asked: "2026-03-01", answered: "2026-03-04" }), /avant la demande/);
  assert.throws(() => deadline({ received: "2026-03-02", asked: "2026-03-04", answered: "2026-03-03" }), /avant la question/);
});
