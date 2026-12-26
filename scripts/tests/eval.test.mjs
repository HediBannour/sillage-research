import assert from "node:assert/strict";
import { test } from "node:test";
import { repeats } from "../lib-eval.mjs";

const skill = "> 6 200 € dépensés, 41 clients selon la plateforme, 29 en caisse, dont 11 déjà clients. L’étape arrivée → début est anormale sur mobile.";

test("cas : une phrase recopiée est reconnue malgré les accents, la casse et la ponctuation", () => {
  const r = repeats(skill, "BILAN : « l'etape arrivee, debut, est anormale sur mobile » ?");
  assert.equal(r.run, "l etape arrivee debut est anormale sur mobile");
  assert.ok(r.copied);
});
test("cas : les mêmes nombres dans une autre phrase sont une reprise", () => {
  const r = repeats(skill, "On a payé 6200 €. L'outil annonce 41 ventes ; la caisse en montre 29.");
  assert.deepEqual(r.numbers, ["6200", "41", "29"]);
  assert.ok(r.copied);
});
test("cas : un vocabulaire commun et des nombres courants n'en sont pas une", () => {
  const r = repeats(`${skill} Contrôle à 30 jours, le 15 juin 2026.`, "Salle d'escalade : 3 900 € dépensés, 62 essais. Contrôle le 15, dans 30 jours, en 2026. Que conclure sur mobile ?");
  assert.deepEqual(r.numbers, []);
  assert.ok(!r.copied);
});
