#!/usr/bin/env node
/**
 * Checks a palette: WCAG 2 contrast and separation of the series (normal vision and three kinds of color blindness).
 * Usage: node check-palette.mjs palette.json
 * Exits with 1 if a pair fails. No dependency.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const TEXT = 4.5, MARK = 3, APART = 8, FLOOR = 6;

function rgb(hex) {
  const h = String(hex).replace(/^#/, "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  if (!/^[\da-f]{6}$/i.test(full)) throw new Error(`Unreadable color: “${hex}”. Expected: #rrggbb, without transparency.`);
  return [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
}
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export function contrast(a, b) {
  const [x, y] = [luminance(rgb(a)), luminance(rgb(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Machado, Oliveira and Fernandes (2009), full deficiency, in linear RGB.
const VISION = [
  ["normal", [[1, 0, 0], [0, 1, 0], [0, 0, 1]]],
  ["protanopia", [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]],
  ["deuteranopia", [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]],
  ["tritanopia", [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]],
];
const see = (c, m) => m.map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2])));
function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/** Smallest difference between two colors, across every kind of vision. */
export function separation(a, b) {
  return VISION.map(([vision, m]) => {
    const [p, q] = [oklab(see(rgb(a), m)), oklab(see(rgb(b), m))];
    return { vision, value: 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) };
  }).reduce((x, y) => (x.value <= y.value ? x : y));
}

export function check({ surfaces = {}, text = {}, marks = {}, series = {} }) {
  if (!Object.keys(surfaces).length) throw new Error("No background (“surfaces”): nothing to compare with.");
  const rows = [];
  const against = (group, min) => {
    for (const [name, color] of Object.entries(group))
      for (const [ground, base] of Object.entries(surfaces)) {
        const value = contrast(color, base);
        rows.push({ pair: `${name} on ${ground}`, value, min, unit: ":1", state: value >= min ? "ok" : "fail" });
      }
  };
  against(text, TEXT);
  against(marks, MARK);
  against(series, MARK);
  const list = Object.entries(series);
  list.forEach(([a, x], i) =>
    list.slice(i + 1).forEach(([b, y]) => {
      const { vision, value } = separation(x, y);
      rows.push({ pair: `${a} and ${b} (${vision})`, value, min: APART, unit: "", state: value >= APART ? "ok" : value >= FLOOR ? "name" : "fail" });
    }),
  );
  return rows;
}

function main() {
  if (!process.argv[2]) {
    console.error("Usage: node check-palette.mjs palette.json");
    process.exit(2);
  }
  const input = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const modes = input.surfaces ? { palette: input } : input;
  let failed = 0;
  for (const [mode, palette] of Object.entries(modes)) {
    const rows = check(palette);
    const bad = rows.filter((r) => r.state !== "ok");
    failed += rows.filter((r) => r.state === "fail").length;
    const tight = rows.reduce((a, b) => (a.value / a.min <= b.value / b.min ? a : b));
    console.log(`${mode}: ${rows.length} pairs. The tightest: ${tight.pair}, ${tight.value.toFixed(2)}${tight.unit} for ${tight.min}.`);
    for (const r of bad) console.log(`  ${r.state === "fail" ? "FAIL  " : "NAME  "} ${r.pair}: ${r.value.toFixed(2)}${r.unit}, minimum ${r.min}`);
  }
  process.exit(failed ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
