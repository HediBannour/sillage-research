import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { forecast } from "./runway.mjs";

const base = { start: "2027-01-04", cash: 100, floor: 0 };

test("le creux est trouvé au jour près, même si la semaine finit positive", () => {
  const r = forecast({ ...base, in: [{ label: "x", date: "2027-01-08", amount: 500 }], out: [{ label: "y", date: "2027-01-05", amount: 300 }] });
  assert.equal(r.rows[0].end, 300);
  assert.deepEqual(r.low, { cash: -200, date: "2027-01-05" });
  assert.equal(r.under, "2027-01-05");
});
test("mensuel au 31 : ramené au dernier jour du mois, sans dériver", () => {
  const r = forecast({ ...base, out: [{ label: "z", date: "2027-01-31", amount: 1, every: "month" }] });
  assert.equal(r.end, 97); // 31 janvier, 28 février, 31 mars ; fin d'horizon le 4 avril
});
test("un retard ne touche ni les sorties ni les prélèvements fixes", () => {
  const lines = { in: [{ label: "f", date: "2027-01-10", amount: 10, fixed: true }, { label: "g", date: "2027-03-30", amount: 50 }], out: [{ label: "o", date: "2027-01-10", amount: 5 }] };
  assert.equal(forecast({ ...base, ...lines }).end, 155);
  assert.equal(forecast({ ...base, ...lines }, { delayDays: 21 }).end, 105);
});
test("seulement le sûr", () => {
  assert.equal(forecast({ ...base, in: [{ label: "peut-être", date: "2027-02-01", amount: 50 }, { label: "sûr", date: "2027-02-01", amount: 7, sure: true }] }, { onlySure: true }).end, 107);
});
test("erreurs lisibles", () => {
  assert.throws(() => forecast({ ...base, in: [{ label: "vieux", date: "2026-12-01", amount: 5 }] }), /avant le début/);
  assert.throws(() => forecast({ ...base, out: [{ label: "neg", date: "2027-01-05", amount: -5 }] }), /montant positif/);
});
test("l'exemple livré se calcule", () => {
  const input = JSON.parse(readFileSync(new URL("../assets/previsions-exemple.json", import.meta.url), "utf8"));
  assert.equal(forecast(input).rows.length, 13);
});
