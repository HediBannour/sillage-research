// Ce qui fait qu'une voix se voit sans trembler. Chaque règle vient d'un défaut constaté.
import { test } from "node:test";
import assert from "node:assert/strict";
import { approach, breath, createCalm, createGate } from "../../packages/ui/lib/voice.ts";

/** Fait passer `sound` (secondes → force) dans le lissage, à une cadence d'écran donnée. */
function follow(sound, seconds, fps) {
  const calm = createCalm(1);
  const path = [];
  for (let i = 0; i < seconds * fps; i++) path.push(calm([sound(i / fps)], 1 / fps)[0]);
  return path;
}
/** Changements de sens d'au moins `least`. */
function turns(path, least) {
  let [ref, dir, count] = [path[0], 0, 0];
  for (const v of path) {
    if ((v - ref) * dir >= 0 && dir) ref = v;
    else if (Math.abs(v - ref) >= least) {
      if (dir) count++;
      dir = Math.sign(v - ref);
      ref = v;
    }
  }
  return count;
}
/** Hasard rejouable : un test qui échoue une fois sur cent ne sert à rien. */
function dice(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
}

test("voix : un volume qui saute à chaque image ne fait pas trembler", () => {
  const next = dice(7);
  const jitter = Array.from({ length: 600 }, () => 0.5 + 0.3 * next());
  const path = follow((t) => jitter[Math.round(t * 60)] ?? 0, 10, 60).slice(60);
  assert.ok(turns(jitter, 0.05) > 300, "le son d'essai est bien nerveux");
  // Au-delà de trois par seconde, un changement de lumière compte comme un éclat (WCAG 2.3.1). On reste sous la moitié.
  assert.ok(turns(path, 0.05) / 9 < 1.5, `${turns(path, 0.05)} renversements en neuf secondes`);
});

test("voix : la montée est douce, la descente lente, et aucune image ne saute", () => {
  const up = follow(() => 1, 1, 60);
  const step = Math.max(...up.map((v, i) => v - (up[i - 1] ?? 0)));
  assert.ok(step < 0.08, `plus grand pas : ${step.toFixed(3)}`);
  assert.ok(up[0] < step / 2, "le départ est arrondi, pas anguleux");
  const down = follow((t) => (t < 2 ? 1 : 0), 4, 60).slice(120);
  const third = down.findIndex((v) => v < Math.exp(-1)) / 60;
  assert.ok(third > 0.2 && third < 0.45, `retombe d'un tiers en ${third.toFixed(2)} s`);
});

test("voix : le même mouvement à 30, 60 et 120 images par seconde", () => {
  const speech = (t) => Math.max(0, Math.sin(t * 5)) * 0.8;
  const [slow, usual, fast] = [30, 60, 120].map((fps) => follow(speech, 4, fps));
  for (let i = 1; i < slow.length; i++) {
    assert.ok(Math.abs(slow[i] - usual[i * 2]) < 0.09, `à ${i / 30} s : ${slow[i]} et ${usual[i * 2]}`);
    assert.ok(Math.abs(usual[i * 2] - fast[i * 4]) < 0.05, `à ${i / 30} s : ${usual[i * 2]} et ${fast[i * 4]}`);
  }
});

test("voix : jamais plus de 1, et une mesure absurde ne casse rien", () => {
  const calm = createCalm(3);
  for (let i = 0; i < 200; i++) calm([40, Number.NaN, -3], 1 / 60);
  const [high, nothing, low] = calm([40, Number.NaN, -3], 1 / 60);
  assert.ok(high > 0.99 && high <= 1);
  assert.equal(nothing, 0);
  assert.equal(low, 0);
  // Un onglet resté caché rend un écart énorme : le mouvement reprend, il ne saute pas.
  const back = createCalm(1);
  assert.ok(back([1], 30)[0] < 0.25);
});

test("micro : le souffle de la pièce et le claquement d'ouverture ne font rien bouger", () => {
  for (const room of [-72, -55, -45]) {
    const gate = createGate();
    const next = dice(11);
    let most = 0;
    for (let i = 0; i < 600; i++) most = Math.max(most, gate(i < 6 ? -18 : room + next() * 3, 1 / 60));
    assert.equal(most, 0, `pièce à ${room} dB : ${most}`);
  }
});

test("micro : une voix passe, un ventilateur qui se met en route finit par se taire", () => {
  const gate = createGate();
  for (let i = 0; i < 120; i++) gate(-65, 1 / 60);
  assert.ok(gate(-24, 1 / 60) > 0.7, "une voix proche");
  assert.ok(gate(-42, 1 / 60) > 0.2, "une voix lointaine");
  let level = 0;
  for (let i = 0; i < 60 * 8; i++) level = gate(-48, 1 / 60);
  assert.equal(level, 0, "bruit continu depuis huit secondes");
  // Des zéros exacts, avant le premier vrai son, ne passent pas pour le silence de la pièce.
  const late = createGate();
  for (let i = 0; i < 60; i++) assert.equal(late(-Infinity, 1 / 60), 0);
  let most = 0;
  for (let i = 0; i < 120; i++) most = Math.max(most, late(-50, 1 / 60));
  assert.equal(most, 0);
});

test("silence : une respiration de quatre à sept secondes, sans à-coup", () => {
  const path = Array.from({ length: 60 * 40 }, (_, i) => breath(i / 60));
  assert.ok(path.every((v) => v >= 0 && v <= 1));
  assert.ok(Math.max(...path.map((v, i) => Math.abs(v - (path[i - 1] ?? v)))) < 0.015);
  const cycles = turns(path, 0.4) / 2;
  assert.ok(40 / cycles > 4 && 40 / cycles < 7, `${(40 / cycles).toFixed(1)} s par cycle`);
});

test("approche : les deux tiers du chemin au bout du temps donné", () => {
  assert.ok(Math.abs(approach(0, 1, 0.3, 0.3) - 0.632) < 0.001);
  assert.equal(approach(5, 5, 1, 0.1), 5);
});
