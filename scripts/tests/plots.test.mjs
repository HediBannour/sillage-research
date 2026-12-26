/** Les calculs derrière les graphiques, les grilles et les listes. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { bandOf, feetOf, gutterOf, heightOf, leastOf, lineOf, scaleOf, spreadOf, ticksOf } = await load("packages/ui/lib/plot.ts");
const { parseColor } = await load("packages/ui/lib/canvas-surface.ts");
const { heatSteps } = await load("packages/ui/charts/activity-heatmap.tsx");
const { foldLines } = await load("packages/ui/agent-ui/log-stream.tsx");
const { treeOf } = await load("packages/ui/interactions/file-tree.tsx");
const { packBento } = await load("packages/ui/interactions/bento-grid.tsx");
const { themeProps } = await load("packages/ui/interactions/theme-switcher.tsx");

test("graduations : elles couvrent l'intervalle, à pas égal, sans dépasser six", () => {
  for (const [low, high] of [[0, 7], [0, 9_999], [-40, 25], [0.2, 0.9], [980, 1_020], [0, 1], [-3, -1]]) {
    const ticks = ticksOf(low, high);
    assert.ok(ticks[0] <= low && ticks.at(-1) >= high, `${low} à ${high} : ${ticks}`);
    assert.ok(ticks.length >= 2 && ticks.length <= 6, `${low} à ${high} : ${ticks.length}`);
    const steps = ticks.slice(1).map((t, i) => Number((t - ticks[i]).toPrecision(6)));
    assert.equal(new Set(steps).size, 1, `${low} à ${high} : ${steps}`);
  }
});
test("graduations : aucune ne s'écrit de travers une fois arrondie, et des unités ne se coupent pas", () => {
  assert.ok(ticksOf(0, 10).every(Number.isInteger), String(ticksOf(0, 10)));
  assert.ok(ticksOf(0, 3, leastOf([1, 2, 3])).every(Number.isInteger));
  assert.equal(leastOf([1, 2.5]), 0);
  assert.deepEqual(ticksOf(5, 5, 1).length >= 2, true);
});
test("courbe : un point manquant coupe la ligne au lieu d'inventer une valeur", () => {
  assert.equal(lineOf([[0, 0], [1, 1], null, [3, 3], [4, 4]]), "M0.00 0.00L1.00 1.00M3.00 3.00L4.00 4.00");
  assert.equal(bandOf([[0, 0], [1, 0]], [[0, 5], [1, 5]]), "M0.00 0.00L1.00 0.00L1.00 5.00L0.00 5.00Z");
});
test("courbe : une mesure seule entre deux trous reste dessinée", () => {
  assert.equal(lineOf([[0, 0], null, [2, 2], null, [4, 4], [5, 5]]), "M0.00 0.00h0M2.00 2.00h0M4.00 4.00L5.00 5.00");
  assert.equal(lineOf([]), "");
});
test("axe : deux graduations ne s'écrivent jamais pareil, même avec un format qui arrondit", () => {
  const round = (v) => `${Math.round(v / 1000)} k`;
  for (const [values, format] of [[[1050, 1400, 1600, 1900], undefined], [[12_000, 12_030, 12_080], undefined], [[1050, 1400, 1900], round], [[0.2, 0.5, 1], undefined], [[0.001, 0.002], undefined], [[5, 5, 5], undefined]]) {
    const { low, high, marks } = scaleOf(values, "fr-FR", format);
    const texts = marks.map((m) => m.text);
    assert.equal(new Set(texts).size, texts.length, texts.join(" / "));
    assert.ok(low <= Math.min(...values) && high >= Math.max(...values), `${low} à ${high}`);
  }
});
test("axe : court tant que c'est exact, et une valeur impossible ne le casse pas", () => {
  const texts = (values) => scaleOf(values, "fr-FR").marks.map((m) => m.text.replace(/\s/g, " "));
  assert.ok(texts([0, 40_000]).includes("20 k"), texts([0, 40_000]).join(" / "));
  assert.ok(texts([12_000, 12_080]).every((t) => !t.includes("k")), texts([12_000, 12_080]).join(" / "));
  assert.ok(scaleOf([NaN, 3, Infinity, 8], "fr-FR").marks.every((m) => Number.isFinite(m.at)));
  assert.ok(scaleOf([], "fr-FR").marks.length >= 2);
});
test("noms au bout des courbes : écartés, dans le cadre, chacun à son rang", () => {
  const put = spreadOf([50, 51, 52, 99], 8);
  const sorted = [...put].sort((a, b) => a - b);
  assert.deepEqual(put, sorted, "le rang est gardé");
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 8 - 1e-9, put.join(" / "));
  assert.ok(put.every((v) => v <= 100));
  assert.deepEqual(spreadOf([], 8), []);
});
test("repères sous l'axe : le premier, le milieu, le dernier, sans doublon", () => {
  assert.deepEqual(feetOf(10), [0, 5, 10]);
  assert.deepEqual(feetOf(1), [0, 1]);
  assert.deepEqual(feetOf(0), [0]);
  assert.deepEqual(feetOf(-1), []);
});
test("couleurs : les trois écritures que rend le navigateur, toujours entre 0 et 1", () => {
  assert.deepEqual(parseColor("rgb(255, 0, 51)"), [1, 0, 0.2, 1]);
  assert.deepEqual(parseColor("rgba(0, 0, 0, 0.5)"), [0, 0, 0, 0.5]);
  assert.deepEqual(parseColor("color(srgb 0.5 0.25 1 / 0.4)"), [0.5, 0.25, 1, 0.4]);
  assert.deepEqual(parseColor("color(srgb 1.2 -0.1 1e-7)"), [1, 0, 1e-7, 1], "une couleur hors de l'écran est ramenée dedans");
});
test("hauteur : le plus grand en haut, et une série plate ne divise pas par zéro", () => {
  assert.equal(heightOf(10, 0, 10), 0);
  assert.equal(heightOf(0, 0, 10), 100);
  assert.ok(Number.isFinite(heightOf(4, 4, 4)));
});
test("marge : elle suit la plus longue graduation", () => {
  assert.equal(gutterOf(["0", "5"]), "2.75rem");
  assert.ok(parseFloat(gutterOf(["15 000 000 €"])) > parseFloat(gutterOf(["15 000 €"])));
});
test("activité : une journée record n'écrase pas les autres", () => {
  const usual = Array.from({ length: 40 }, (_, i) => (i % 8) + 1);
  assert.deepEqual(heatSteps([...usual, 9_000]), heatSteps([...usual, 9]));
  assert.ok(heatSteps([0, 0, 0]).every((s) => s > 0), "une année vide garde des seuils utilisables");
});
test("journal : les lignes identiques qui se suivent se regroupent, les autres non", () => {
  const line = (id, text, level = "info") => ({ id, time: id, level, text });
  const folded = foldLines([line("1", "a"), line("2", "a"), line("3", "b"), line("4", "a"), line("5", "a", "error")]);
  assert.deepEqual(folded.map((l) => [l.text, l.count, l.time]), [["a", 2, "2"], ["b", 1, "3"], ["a", 1, "4"], ["a", 1, "5"]]);
});
test("fichiers : dossiers d'abord, chemins profonds compris", () => {
  assert.deepEqual(treeOf(["b.ts", "src/z.ts", "src/lib/a.ts", "a.ts"]), [{ name: "src", children: [{ name: "lib", children: [{ name: "a.ts" }] }, { name: "z.ts" }] }, { name: "a.ts" }, { name: "b.ts" }]);
});
test("bento : ni trou ni chevauchement, à toute largeur", () => {
  const sets = [
    [{ wide: 2, tall: true }, {}, {}, { wide: 2 }, {}, { tall: true }],
    [{}, { wide: 3 }, {}, { tall: true }, { wide: 2 }],
    [{ tall: true }, { tall: true }, {}],
    [{ wide: 4 }],
  ];
  for (const wishes of sets)
    for (const columns of [1, 2, 3, 4]) {
      const cells = new Map();
      for (const p of packBento(wishes, columns)) for (let r = p.row; r < p.row + p.height; r++) for (let c = p.column; c < p.column + p.width; c++) cells.set(`${r}/${c}`, (cells.get(`${r}/${c}`) ?? 0) + 1);
      const rows = Math.max(...[...cells.keys()].map((k) => Number(k.split("/")[0]))) + 1;
      assert.ok([...cells.values()].every((n) => n === 1), `chevauchement à ${columns} colonnes`);
      assert.ok([...cells.keys()].every((k) => Number(k.split("/")[1]) < columns), `débordement à ${columns} colonnes`);
      assert.equal(cells.size, rows * columns, `trou à ${columns} colonnes : ${JSON.stringify(wishes)}`);
    }
});
test("thème : le choix ne pose que des variables du système", () => {
  const presets = [{ id: "a", label: "A", vars: { "--sr-mark": "#fff" } }];
  const { style, "data-mode": mode } = themeProps({ preset: "a", mode: "light", radius: 12 }, presets);
  assert.equal(mode, "light");
  assert.ok(Object.keys(style).filter((k) => k !== "colorScheme").every((k) => k.startsWith("--sr-")), Object.keys(style).join(", "));
});
