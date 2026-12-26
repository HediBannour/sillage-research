/** Les calculs derrière la couleur, le cadrage, la sélection, la disponibilité, les trajets et le texte en points. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load-component.mjs";

const { contrastOf, edgesOf, fromHsv, nearestLegible, readHex, toHsv } = await load("packages/ui/lib/color.ts");
const { cropOf, heldIn, shareOf, zoomAt } = await load("packages/ui/interactions/image-cropper.tsx");
const { caught } = await load("packages/ui/interactions/marquee-select.tsx");
const { uptimeOf, writeUptime } = await load("packages/ui/charts/uptime-strip.tsx");
const { layoutOf } = await load("packages/ui/charts/sankey-chart.tsx");
const { retarget } = await load("packages/ui/effects/particle-text.tsx");

test("couleur : on lit ce que les gens collent, et rien d'autre", () => {
  const cases = { "#1F5FD6": "#1f5fd6", "1f5fd6": "#1f5fd6", " #abc ": "#aabbcc", "rgb(31, 95, 214)": "#1f5fd6", "rgb(31 95 214 / 0.5)": "#1f5fd6", "#12345": null, "#12345z": null, "": null, bleu: null, "rgb(300, 0, 0)": "#ff0000" };
  for (const [given, want] of Object.entries(cases)) assert.equal(readHex(given), want, given);
});
test("couleur : l'aller et retour rend la même, et un gris garde la teinte qu'on lui donne", () => {
  for (let i = 0; i < 4096; i += 7) {
    const hex = `#${i.toString(16).padStart(3, "0").replace(/./g, "$&$&")}`;
    assert.equal(fromHsv(toHsv(hex)), hex);
  }
  assert.deepEqual(toHsv("#808080", 212)[0], 212);
  assert.equal(toHsv("#ff0004")[0] > 350, true, "un rouge à peine rosé n'est pas négatif");
});
test("couleur : la ligne de lecture sépare vraiment ce qui se lit de ce qui ne se lit pas", () => {
  for (const [hue, ground, ratio] of [[41, "#ffffff", 4.5], [220, "#ffffff", 4.5], [220, "#000000", 7], [120, "#e9e9ee", 3]]) {
    for (const { above, points } of edgesOf(hue, ground, ratio)) {
      for (const [s, b] of points) {
        const [inside, outside] = [b + (above ? 0.03 : -0.03), b + (above ? -0.03 : 0.03)];
        if (inside >= 0 && inside <= 1) assert.ok(contrastOf(fromHsv([hue, s, inside]), ground) >= ratio, `${hue} ${ground} ${s} ${inside}`);
        if (outside >= 0 && outside <= 1) assert.ok(contrastOf(fromHsv([hue, s, outside]), ground) < ratio, `${hue} ${ground} ${s} ${outside}`);
      }
    }
  }
});
test("couleur : la correction passe toujours, reste dans la teinte, et ne touche pas ce qui passait déjà", () => {
  for (let hue = 0; hue < 360; hue += 15) {
    for (const ground of ["#ffffff", "#000000", "#e9e9ee"]) {
      const fixed = nearestLegible([hue, 0.8, 0.8], ground, 4.5);
      assert.ok(fixed, `${hue} sur ${ground}`);
      assert.ok(contrastOf(fromHsv(fixed), ground) >= 4.5, `${hue} sur ${ground}`);
      assert.equal(fixed[0], hue);
    }
  }
  const fine = [220, 0.86, 0.5];
  assert.equal(nearestLegible(fine, "#ffffff", 4.5), fine);
  assert.equal(nearestLegible([240, 1, 1], "#777777", 7), null, "aucune nuance ne passe : on ne promet rien");
});

test("cadrage : le cadre est toujours plein, quelle que soit la forme de la photo", () => {
  for (const fit of [0.3, 1, 2.4]) {
    for (const zoom of [0.2, 1, 1.7, 9]) {
      for (const [x, y] of [[-3, 0.5], [0.5, 4], [0.9, 0.1]]) {
        const view = heldIn({ x, y, zoom }, fit, 5);
        const [w, h] = shareOf(fit, view.zoom);
        assert.ok(view.zoom >= 1 && view.zoom <= 5);
        assert.ok(view.x - w / 2 >= -1e-9 && view.x + w / 2 <= 1 + 1e-9 && view.y - h / 2 >= -1e-9 && view.y + h / 2 <= 1 + 1e-9, JSON.stringify({ fit, zoom, view }));
      }
    }
  }
});
test("cadrage : grossir autour d'un point ne le déplace pas", () => {
  const [before, at] = [{ x: 0.4, y: 0.6, zoom: 1.5 }, [0.3, -0.2]];
  const spot = (view) => shareOf(1.6, view.zoom).map((share, i) => (i ? view.y : view.x) + at[i] * share);
  const [a, b] = [spot(before), spot(zoomAt(before, 1.6, 3.2, at))];
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9));
});
test("cadrage : la découpe est en pixels entiers et ne dépasse jamais la photo", () => {
  for (let i = 0; i < 400; i++) {
    const [width, height] = [101 + ((i * 37) % 900), 77 + ((i * 53) % 700)];
    const fit = width / height / 1.5;
    const view = heldIn({ x: (i % 11) / 10, y: (i % 7) / 6, zoom: 1 + (i % 9) / 4 }, fit, 5);
    const { left, top, width: w, height: h } = cropOf(view, fit, width, height, 0);
    assert.ok([left, top, w, h].every(Number.isInteger) && left >= 0 && top >= 0 && w > 0 && h > 0 && left + w <= width && top + h <= height, JSON.stringify({ width, height, left, top, w, h }));
  }
});

test("sélection : le cadre ajoute, retire en mode inverse, et rend toujours l'ordre de la grille", () => {
  const places = Array.from({ length: 6 }, (_, i) => ({ id: String(i), box: { left: (i % 3) * 10, top: Math.floor(i / 3) * 10, right: (i % 3) * 10 + 8, bottom: Math.floor(i / 3) * 10 + 8 } }));
  const frame = { left: 9, top: 0, right: 19, bottom: 15 };
  assert.deepEqual(caught(places, frame, [], false), ["1", "4"]);
  assert.deepEqual(caught(places, frame, ["5", "1"], false), ["1", "4", "5"]);
  assert.deepEqual(caught(places, frame, ["5", "1"], true), ["4", "5"]);
  assert.deepEqual(caught(places, { left: 8, top: 0, right: 10, bottom: 8 }, ["2"], false), ["2"], "l'écart entre deux vignettes ne prend rien");
});

test("disponibilité : le taux s'arrondit vers le bas, et un jour sans mesure ne compte pas", () => {
  assert.equal(writeUptime(1, "en-US"), "100%");
  assert.equal(writeUptime(0.99996, "en-US"), "99.99%");
  assert.equal(writeUptime(0.999999, "en-US"), "99.99%", "un arrêt d'une seconde n'est pas cent pour cent");
  assert.equal(writeUptime(0.9999, "en-US"), "99.99%", "un nombre exact ne perd rien");
  assert.equal(writeUptime(0.57, "en-US"), "57.00%");
  const { share, down, measured } = uptimeOf([{ date: "2026-01-01", down: 144 }, { date: "2026-01-02", unknown: true, down: 900 }, { date: "2026-01-03", slow: 300 }, { date: "2026-01-04", down: 9_999 }]);
  assert.equal(measured, 3 * 1440);
  assert.equal(down, 144 + 1440, "un jour ne s'arrête pas plus de vingt-quatre heures");
  assert.ok(Math.abs(share - (1 - 1584 / 4320)) < 1e-12);
  assert.deepEqual(uptimeOf([]), { share: 0, down: 0, measured: 0 });
});

test("trajets : rien ne se perd, rien ne se chevauche, une seule échelle", () => {
  const data = [["a", "x", 610], ["a", "y", 30], ["b", "x", 240], ["b", "y", 40], ["c", "x", 180], ["x", "p", 720], ["x", "q", 310], ["y", "p", 62], ["p", "r", 741], ["p", "s", 41]].map(([from, to, value]) => ({ from, to, value }));
  const { nodes, ribbons, columns } = layoutOf(data);
  assert.equal(columns, 4);
  assert.equal(ribbons.length, data.length);
  const scale = nodes[0].tall / nodes[0].value;
  for (const node of nodes) {
    assert.ok(Math.abs(node.tall - node.value * scale) < 1e-9);
    assert.ok(node.top >= -1e-6 && node.top + node.tall <= 100 + 1e-6, `${node.name} sort du dessin`);
    for (const other of nodes) if (other !== node && other.column === node.column) assert.ok(other.top >= node.top + node.tall - 1e-6 || other.top + other.tall <= node.top + 1e-6, `${node.name} et ${other.name} se chevauchent`);
    // Les rubans d'une étape se rangent l'un sous l'autre, dans sa hauteur.
    for (const side of ["from", "to"]) {
      const list = ribbons.filter((r) => r[side] === node.name).map((r) => [side === "from" ? r.start : r.end, r.tall]).sort((a, b) => a[0] - b[0]);
      list.forEach(([top, tall], i) => assert.ok(top + tall <= (list[i + 1]?.[0] ?? node.top + node.tall) + 1e-6, `rubans de ${node.name}`));
    }
  }
});
test("trajets : une boucle, un trajet vide ou une étape vers elle-même ne bloquent rien", () => {
  const { nodes, ribbons } = layoutOf([{ from: "a", to: "b", value: 5 }, { from: "b", to: "a", value: 3 }, { from: "b", to: "c", value: 4 }, { from: "c", to: "a", value: 1 }, { from: "c", to: "c", value: 9 }, { from: "a", to: "d", value: 0 }]);
  assert.deepEqual(ribbons.map((r) => r.from + r.to), ["ab", "bc"]);
  assert.deepEqual(nodes.map((n) => n.name).sort(), ["a", "b", "c"]);
  assert.deepEqual(layoutOf([]), { nodes: [], ribbons: [], columns: 0 });
  // Un réseau dense se calcule sans exploser : chaque étape n'est parcourue qu'une fois.
  const dense = Array.from({ length: 24 }, (_, i) => Array.from({ length: 23 - i }, (_, j) => ({ from: `n${i}`, to: `n${i + j + 1}`, value: 1 }))).flat();
  const start = performance.now();
  assert.equal(layoutOf(dense).ribbons.length, 276);
  assert.ok(performance.now() - start < 1500, "trop long");
});

test("texte en points : aucun point ne saute, les en trop s'effacent, les manquants naissent sur place", () => {
  const goals = (n) => new Float32Array(Array.from({ length: n }, (_, i) => [i * 10, 5, 2]).flat());
  const first = retarget(new Float32Array(0), goals(4));
  assert.deepEqual([...first.subarray(0, 8)], [0, 5, 0, 0, 0, 5, 2, 2], "au départ, chacun est déjà à sa place");
  const fewer = retarget(first, goals(2));
  assert.equal(fewer.length, 4 * 8, "personne ne disparaît d'un coup");
  assert.deepEqual([0, 1, 2, 3].map((i) => fewer[i * 8 + 7]), [2, 0, 2, 0], "deux points visent la même place, le second s'y efface");
  const more = retarget(first, goals(9));
  assert.equal(more.length, 9 * 8);
  for (let i = 0; i < 9; i++) assert.ok([0, 10, 20, 30].includes(more[i * 8]), "un nouveau point naît sur un ancien");
  assert.equal(retarget(first, goals(0)).length, 0, "un texte vide n'a pas de points");
});
