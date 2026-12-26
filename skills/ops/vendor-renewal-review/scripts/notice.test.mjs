import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonths, notice, span, workingDayBefore } from "./notice.mjs";

test("le préavis se compte à rebours, au même quantième", () => {
  assert.equal(notice({ end: "2027-06-30", period: "3m" }).last, "2027-03-30");
  assert.equal(notice({ end: "2027-08-31", period: "90j" }).last, "2027-06-02");
  assert.equal(notice({ end: "2027-08-31", period: "90d" }).last, "2027-06-02");
});
test("un quantième absent se ramène au dernier jour du mois", () => {
  assert.equal(notice({ end: "2027-08-31", period: "6m" }).last, "2027-02-28");
  assert.equal(notice({ end: "2028-08-31", period: "6m" }).last, "2028-02-29");
  assert.equal(addMonths("2027-01-31", -2), "2026-11-30");
});
test("un week-end ou un jour férié avancent la date, jamais l'inverse", () => {
  assert.equal(workingDayBefore("2027-02-28"), "2027-02-26");
  assert.equal(workingDayBefore("2027-05-01"), "2027-04-30");
  // Lundi de Pâques, puis Ascension.
  assert.equal(workingDayBefore("2027-03-29"), "2027-03-26");
  assert.equal(workingDayBefore("2027-05-06"), "2027-05-05");
  assert.equal(workingDayBefore("2026-01-01"), "2025-12-31");
});
test("la lettre part avec sa marge", () => {
  assert.equal(notice({ end: "2027-08-31", period: "6m" }).post, "2027-02-12");
  assert.equal(notice({ end: "2027-08-31", period: "6m", margin: 0 }).post, "2027-02-26");
});
test("sans lettre, la période suivante se compte depuis son premier jour", () => {
  assert.equal(notice({ end: "2027-08-31", period: "6m", renewal: "24m" }).next, "2029-08-31");
  assert.equal(notice({ end: "2027-02-28", period: "2m", renewal: "12m" }).next, "2028-02-29");
  assert.equal(notice({ end: "2027-06-30", period: "3m" }).next, undefined);
});
test("dit le temps qu'il reste, ou le retard", () => {
  const at = (today) => notice({ end: "2027-08-31", period: "6m", today });
  assert.equal(at("2027-02-02").left, 10);
  assert.equal(at("2027-02-20").left, -8);
  assert.ok(at("2027-02-28").late <= 0);
  assert.equal(at("2027-03-03").late, 3);
});
test("refuse une durée ou une date illisible", () => {
  for (const wrong of ["6", "m", "0m", "6 mois", "-3m", undefined]) assert.throws(() => span(wrong), /illisible/);
  assert.throws(() => notice({ end: "2027-02-30", period: "3m" }), /illisible/);
  assert.throws(() => notice({ end: "30/06/2027", period: "3m" }), /illisible/);
});
