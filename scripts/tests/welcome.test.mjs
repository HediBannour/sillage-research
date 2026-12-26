import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { blanksOf } = await load("packages/ui/agent-ui/prompt-suggestions.tsx");
const { mustAsk } = await load("packages/ui/interactions/consent-banner.tsx");
const { bySeverity } = await load("packages/ui/interactions/notice-banner.tsx");

test("suggestions : chaque trou est à sa place dans le texte sans accolades", () => {
  const cases = {
    "Rien à remplir": [],
    "{tout}": ["tout"],
    "Compare {ce mois} à {un autre}": ["ce mois", "un autre"],
    "{a}{b}": ["a", "b"],
    "Un objet JSON : {}": [],
    "Une accolade { seule": [],
    "Émoji 👩‍🚀 avant {le trou}": ["le trou"],
  };
  for (const [prompt, want] of Object.entries(cases)) {
    const { text, blanks } = blanksOf(prompt);
    assert.deepEqual(blanks.map(({ start, end }) => text.slice(start, end)), want, prompt);
  }
  assert.equal(blanksOf("Compare {ce mois} à {un autre}.").text, "Compare ce mois à un autre.");
  assert.equal(blanksOf("Garde {} et { tels quels").text, "Garde {} et { tels quels");
});

test("cookies : on ne demande que s'il y a quelque chose à refuser, et pas deux fois pour rien", () => {
  const need = { id: "session", label: "Connexion", detail: "", required: true };
  const audience = { id: "audience", label: "Visites", detail: "" };
  const ads = { id: "ads", label: "Annonces", detail: "" };
  const saved = (asked, at = "2026-06-01T10:00:00.000Z") => ({ given: [], asked, at });
  const now = new Date("2026-08-15T10:00:00.000Z");
  assert.equal(mustAsk([need], null, now), false, "rien à refuser, rien à demander");
  assert.equal(mustAsk([need, audience], null, now), true, "aucun choix enregistré");
  assert.equal(mustAsk([need, audience], saved(["audience"]), now), false, "un refus se respecte comme un accord");
  assert.equal(mustAsk([need, audience, ads], saved(["audience"]), now), true, "un usage s'est ajouté");
  assert.equal(mustAsk([need, audience], saved(["audience", "ads"]), now), false, "un usage retiré ne redemande rien");
  assert.equal(mustAsk([audience], saved(["audience"]), new Date("2026-12-02T10:00:00.000Z")), true, "six mois ont passé");
  assert.equal(mustAsk([audience], saved(["audience"]), new Date("2026-11-30T10:00:00.000Z")), false, "pas encore six mois");
  assert.equal(mustAsk([audience], saved(["audience"]), new Date("2027-05-01T10:00:00.000Z"), 13), false, "la durée se règle");
  assert.equal(mustAsk([audience], saved(["audience"], "hier"), now), true, "une date illisible ne prouve rien");
});

test("bandeau : le plus grave d'abord, sans changer l'ordre à gravité égale ni toucher au tableau reçu", () => {
  const given = [["a", "info"], ["b", "good"], ["c", "bad"], ["d", "warn"], ["e", "bad"], ["f", "info"]].map(([id, tone]) => ({ id, tone, text: id }));
  const copy = structuredClone(given);
  assert.equal(bySeverity(given).map((one) => one.id).join(""), "cedafb");
  assert.deepEqual(given, copy);
});
