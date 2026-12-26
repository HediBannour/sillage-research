import assert from "node:assert/strict";
import { test } from "node:test";
import { check, contrast, separation } from "./check-palette.mjs";

test("contrastes connus", () => {
  assert.equal(contrast("#000", "#fff"), 21);
  assert.ok(Math.abs(contrast("#767676", "#ffffff") - 4.54) < 0.01);
  assert.ok(Math.abs(contrast("#10B981", "#ffffff") - 2.54) < 0.01); // chiffre cité dans SKILL.md
});
test("un rouge et un vert de même clarté se confondent en deutéranopie, pas en vision normale", () => {
  const { vision, value } = separation("#b5533c", "#7f7a2a");
  assert.notEqual(vision, "normale");
  assert.ok(value < 8, `${value}`);
});
test("l'exemple de palette du SKILL.md passe", () => {
  const rows = check({
    surfaces: { page: "#eef1f2", panneau: "#fbfcfc" },
    text: { encre: "#12262b", "encre-2": "#45595f" },
    marks: { "bord-champ": "#75868b" },
    series: { A: "#0c6b74", B: "#b04a00", C: "#7a52ab" },
  });
  assert.deepEqual(rows.filter((r) => r.state !== "ok"), []);
});
test("erreurs lisibles", () => {
  assert.throws(() => check({ text: { a: "#000" } }), /Aucun fond/);
  assert.throws(() => contrast("rgba(0,0,0,.5)", "#fff"), /Couleur illisible/);
});
