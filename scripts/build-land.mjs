#!/usr/bin/env node
/**
 * Refait packages/ui/lib/land.ts : une case de 1,5 degré de côté vaut 1 si la terre y domine.
 * Source : Natural Earth 1:50m, domaine public, dans la mise en forme du paquet npm world-atlas (licence ISC).
 * Usage : npm pack world-atlas@2.0.2, l'ouvrir, puis  node scripts/build-land.mjs chemin/vers/land-50m.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = process.argv[2];
if (!source) throw new Error("Donner le chemin de land-50m.json.");
const { arcs, transform, objects } = JSON.parse(readFileSync(source, "utf8"));
const [kx, ky] = transform.scale;
const [ox, oy] = transform.translate;
// TopoJSON : chaque point est l'écart avec le précédent, en unités de la grille.
const lines = arcs.map((arc) => {
  let [x, y] = [0, 0];
  return arc.map(([dx, dy]) => [(x += dx) * kx + ox, (y += dy) * ky + oy]);
});
const ringOf = (ids) => ids.flatMap((id, i) => (id < 0 ? lines[~id].toReversed() : lines[id]).slice(i ? 1 : 0));
const shapes = objects.land.type === "GeometryCollection" ? objects.land.geometries : [objects.land];
const rings = shapes.flatMap((s) => (s.type === "Polygon" ? [s.arcs] : s.arcs)).flatMap((polygon) => polygon.map(ringOf));

/** Longitudes où la côte coupe une latitude, une fois pour toutes : ensuite, pair ou impair. Un trou (la Caspienne) s'annule de lui-même. */
function coastAt(lat) {
  const cuts = [];
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [[xi, yi], [xj, yj]] = [ring[i], ring[j]];
      if (yi > lat !== yj > lat) cuts.push(((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    }
  return (lon) => cuts.filter((x) => lon < x).length % 2 === 1;
}

const [CELL, COLS, ROWS] = [1.5, 240, 120];
const bits = new Uint8Array((COLS * ROWS) / 8);
const inside = [0.18, 0.5, 0.82].map((part) => part * CELL);
for (let row = 0; row < ROWS; row++) {
  const tests = inside.map((b) => coastAt(90 - row * CELL - b));
  for (let col = 0; col < COLS; col++) {
    const hits = tests.reduce((n, onLand) => n + inside.filter((a) => onLand(-180 + col * CELL + a)).length, 0);
    const at = row * COLS + col;
    if (hits >= 4) bits[at >> 3] |= 1 << (at & 7);
  }
}
const text = Buffer.from(bits).toString("base64");
writeFileSync(
  fileURLToPath(new URL("../packages/ui/lib/land.ts", import.meta.url)),
  `/**
 * land : où il y a de la terre, à 1,5 degré près. Assez pour un globe, pas pour une carte de pays.
 * Source : Natural Earth 1:50m, domaine public. Fichier écrit par scripts/build-land.mjs.
 */
const MASK =
  "${text}";

let cells: Uint8Array | undefined;
/** Vrai si la case qui contient ce point est surtout de la terre. Latitude et longitude en degrés. */
export function isLand(lat: number, lon: number): boolean {
  cells ??= Uint8Array.from(atob(MASK), (c) => c.charCodeAt(0));
  const row = Math.min(${ROWS - 1}, Math.max(0, Math.floor((90 - lat) / ${CELL})));
  const col = Math.floor(((((lon + 180) % 360) + 360) % 360) / ${CELL});
  const at = row * ${COLS} + col;
  return (((cells[at >> 3] ?? 0) >> (at & 7)) & 1) === 1;
}

/** Point de la sphère de rayon 1 : x vers l'est, y vers le nord, z vers le méridien d'origine. */
export function onSphere(lat: number, lon: number): [number, number, number] {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}

/** Des points posés à distance égale sur les terres, sans l'Antarctique. Trois nombres par point. */
export function landDots(step = 1.5): Float32Array {
  const dots: number[] = [];
  for (let lat = 84; lat > -58; lat -= step) {
    const count = Math.max(1, Math.round((360 / step) * Math.cos((lat * Math.PI) / 180)));
    for (let i = 0; i < count; i++) {
      const lon = (i / count) * 360 - 180;
      if (isLand(lat, lon)) dots.push(...onSphere(lat, lon));
    }
  }
  return new Float32Array(dots);
}

/** Direction du soleil à cet instant. À un demi-degré près, ce qui suffit pour dire où il fait jour. */
export function sunAt(date: Date): [number, number, number] {
  const day = (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86_400_000;
  const tilt = -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365.24);
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60;
  return onSphere(tilt, (12 - hours) * 15);
}
`,
);
const count = bits.reduce((n, b) => n + b.toString(2).replaceAll("0", "").length, 0);
console.log(`${count} cases de terre sur ${COLS * ROWS}, ${text.length} caractères.`);
for (let row = 5; row < 100; row += 4) console.log(Array.from({ length: COLS / 2 }, (_, c) => { const at = row * COLS + c * 2; return (bits[at >> 3] >> (at & 7)) & 1 ? "#" : "."; }).join(""));
