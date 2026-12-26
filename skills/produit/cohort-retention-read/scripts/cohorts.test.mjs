import assert from "node:assert/strict";
import { test } from "node:test";
import { cohorts, parse } from "./cohorts.mjs";

const rows = parse("user,date\na,2026-01-05\na,2026-02-10\na,2026-03-02\nb,2026-01-20\nb,2026-03-15\nc,2026-02-01\nc,2026-03-03\nd,2026-03-09");

test("le mois en cours n'est jamais compté", () => {
  const r = cohorts(rows, "2026-03-20");
  assert.equal(r.lastClosed, "2026-02");
  assert.deepEqual(r.cohorts.map((c) => c.kept), [[2, 1], [1], []]);
});
test("le dernier jour du mois ferme le mois", () => {
  const r = cohorts(rows, "2026-03-31");
  assert.deepEqual(r.cohorts.map((c) => c.kept), [[2, 1, 2], [1, 1], [1]]);
  // M1 : cohorte de janvier (1 sur 2) et de février (1 sur 1). Mars n'y est pas encore.
  assert.deepEqual(r.overall[1], { period: 1, cohorts: 2, size: 3, rate: 2 / 3 });
});
test("un retour après une absence compte dans sa période (b : absent en février, présent en mars)", () => {
  assert.equal(cohorts(rows, "2026-03-31").cohorts[0].kept[2], 2);
});
test("la date d'inscription prime sur la première activité, et l'année change bien", () => {
  const r = cohorts(parse("user,date,signup\nz,2026-01-03,2025-12-30"), "2026-01-31");
  assert.deepEqual(r.cohorts, [{ cohort: "2025-12", size: 1, kept: [0, 1] }]);
});
test("erreurs lisibles", () => {
  assert.throws(() => cohorts(rows, "2026-03-01"), /postérieure/);
  assert.throws(() => parse("id,jour\n1,2"), /En-tête/);
  assert.throws(() => cohorts([{ user: "a", date: "05/01/2026" }], "2026-12-31"), /illisible/);
});
// Une cohorte par ligne : mois d'arrivée, puis personnes actives chaque mois à partir de l'arrivée.
const table = (...lines) =>
  lines.flatMap(([start, ...counts]) =>
    counts.flatMap((n, m) =>
      Array.from({ length: n }, (_, i) => ({ user: `${start}-${i}`, date: `2026-${String(start + m).padStart(2, "0")}-10`, signup: `2026-${String(start).padStart(2, "0")}-01` })),
    ),
  );
test("une fermeture d'avril : trois cohortes baissent puis remontent", () => {
  const { drops } = cohorts(table([1, 100, 61, 52, 33, 48], [2, 100, 59, 34, 50], [3, 100, 37, 51]), "2026-05-31");
  assert.deepEqual(drops, [{ month: "2026-04", cohorts: 3, seen: 3 }]);
});
test("une marche de juin sans remontée est signalée aussi, avec la cohorte la plus récente", () => {
  const { drops } = cohorts(table([2, 100, 64, 57, 55, 42, 40], [3, 100, 65, 56, 43, 42], [4, 100, 63, 46, 44], [5, 100, 49, 47], [6, 100, 62]), "2026-07-31");
  assert.deepEqual(drops, [{ month: "2026-06", cohorts: 4, seen: 4 }]);
});
test("une seule cohorte faible, ou des cohortes de quelques personnes, ne font pas un événement", () => {
  assert.deepEqual(cohorts(table([1, 100, 60, 52, 50], [2, 100, 61, 53], [3, 100, 40]), "2026-04-30").drops, []);
  assert.deepEqual(cohorts(table([1, 9, 6, 5, 2], [2, 9, 6, 2], [3, 9, 2]), "2026-04-30").drops, []);
});
