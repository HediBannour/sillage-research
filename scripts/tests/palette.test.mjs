/** Une couleur de marque, dans les deux modes : ce qui doit se lire se lit, quelle que soit la couleur. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { paletteOf } from "../lib-standalone.mjs";
import { load } from "./load-component.mjs";

const { PLAIN, brandSheet, brandVars, fontOf, hexFrom, hexOf, inlineVars, lchOf, ratio } = await load("apps/showcase/src/lib/palette.ts");
const FLOORS = ["paper", "surface", "card"];
const STATES = ["good", "warn", "bad", "code-string", "code-number"];
const base = paletteOf([...FLOORS, "side", "lift", "ink", "ink-2", "ink-3", "edge", "mark", "on-mark", "mark-wash", ...STATES, "series-0", "series-1", "series-2", "series-3"]);

/** Toutes les teintes, du pâle au vif et du presque noir au presque blanc. */
const samples = ["#000000", "#ffffff", "#808080", "#0b1f4b", "#ffe66d", "#f97316", "#2563eb", "#16a34a"];
for (let h = 0; h < 360; h += 15) for (const l of [0.2, 0.45, 0.65, 0.85]) for (const c of [0.05, 0.14, 0.25]) samples.push(hexFrom([l, c, (h * Math.PI) / 180]));

test("couleur : un aller-retour par OKLCH rend la même", () => {
  for (const hex of ["#2563eb", "#ff5b24", "#050505", "#ffffff", "#63cf97"]) assert.equal(hexFrom(lchOf(hex)), hex);
});
test("couleur : les écritures courantes sont comprises, le reste est refusé", () => {
  assert.equal(hexOf(" 2563EB "), "#2563eb");
  assert.equal(hexOf("#25e"), "#2255ee");
  for (const wrong of ["", "bleu", "#12345", "rgb(0 0 0)", "#2563eb;}"]) assert.equal(hexOf(wrong), "");
});
for (const tint of [false, true])
  test(`marque : ${samples.length} couleurs, ${tint ? "gris teintés" : "gris neutres"} : boutons visibles, textes lisibles`, () => {
    for (const color of samples) {
      const vars = brandVars({ ...PLAIN, color, tint }, base);
      for (const side of [0, 1]) {
        const of = (name) => (vars[`--sr-${name}`] ?? base[name])[side];
        const least = (a, b, min) => assert.ok(ratio(of(a), of(b)) >= min, `${color}, ${side ? "sombre" : "clair"} : ${a} ${of(a)} sur ${b} ${of(b)} = ${ratio(of(a), of(b)).toFixed(2)} < ${min}`);
        for (const floor of FLOORS) {
          least("mark", floor, 3);
          for (const ink of ["ink", "ink-2", "ink-3"]) least(ink, floor, 4.5);
          least("edge", floor, 3);
        }
        least("on-mark", "mark", 4.5);
        least("on-mark", "mark-hover", 4.5);
        for (const ink of ["ink", "ink-2"]) least(ink, "mark-wash", 4.5);
        // Les états et les séries ne bougent pas : les fonds teintés ne doivent pas les effacer.
        for (const floor of FLOORS) for (const state of STATES) least(state, floor, 4.5);
        for (const floor of ["paper", "surface"]) for (const n of [0, 1, 2, 3]) least(`series-${n}`, floor, 3);
      }
    }
  });
test("marque : une couleur déjà visible n'est pas touchée", () => {
  const [light, dark] = brandVars({ ...PLAIN, color: "#2563eb" }, base)["--sr-mark"];
  assert.equal(light, "#2563eb");
  assert.notEqual(dark, "#000000");
});
test("marque : un noir de marque devient clair sur fond sombre, et reste noir sur fond clair", () => {
  const { "--sr-mark": mark, "--sr-on-mark": on } = brandVars({ ...PLAIN, color: "#0a0a0b" }, base);
  assert.equal(mark[0], "#0a0a0b");
  assert.ok(lchOf(mark[1])[0] > 0.8);
  assert.deepEqual(on, ["#ffffff", "#050505"]);
});
test("marque : rien de choisi, rien d'écrit", () => {
  assert.deepEqual(brandVars(PLAIN, base), {});
  assert.deepEqual(Object.keys(brandVars({ ...PLAIN, radius: 0 }, base)), ["--sr-radius-inner", "--sr-radius-control", "--sr-radius-panel"]);
});
test("police : le nom reste entre ses guillemets", () => {
  assert.equal(fontOf('Inter"; } body { display: none'), "Inter body display none");
  assert.equal(inlineVars(brandVars({ ...PLAIN, font: "  Söhne   Breit " }, base))["--sr-font-sans"], '"Söhne Breit", system-ui, sans-serif');
});
test("feuille : clair sur :root, sombre sous .dark, chaque valeur une fois", () => {
  const css = brandSheet(brandVars({ ...PLAIN, color: "#2563eb", radius: 12 }, base));
  const [light, dark] = css.split(".dark");
  assert.ok(light.includes("--sr-mark: #2563eb;") && light.includes("--sr-radius-control: 12px;"));
  assert.ok(dark.includes("--sr-mark: #") && !dark.includes("--sr-radius"));
  assert.ok(!css.includes("light-dark("));
});
