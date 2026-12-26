#!/usr/bin/env node
/**
 * Dessine les trois images d'exemple de Mosaic Reveal : un relief calculé, trois lumières.
 * Déterministe : même graine, même image. Rien n'est repris d'ailleurs.
 */
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const W = 1200;
const H = 900;
const folder = fileURLToPath(new URL("../apps/showcase/public/plates/", import.meta.url));
mkdirSync(folder, { recursive: true });

function noise2(seed) {
  const p = new Uint8Array(512);
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const grad = (h, x, y) => {
    const a = (h / 256) * Math.PI * 2;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y);
    const fx = x - X, fy = y - Y;
    const a = p[(X & 255) + p[Y & 255]], b = p[((X + 1) & 255) + p[Y & 255]];
    const c = p[(X & 255) + p[(Y + 1) & 255]], d = p[((X + 1) & 255) + p[(Y + 1) & 255]];
    const u = fade(fx), v = fade(fy);
    const top = grad(a, fx, fy) * (1 - u) + grad(b, fx - 1, fy) * u;
    const low = grad(c, fx, fy - 1) * (1 - u) + grad(d, fx - 1, fy - 1) * u;
    return (top * (1 - v) + low * v) * 1.5;
  };
}
const fbm = (n, x, y, octaves, ridged) => {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < octaves; i++) {
    const v = n(x * f, y * f);
    sum += amp * (ridged ? 1 - Math.abs(v) * 2 : v);
    amp *= 0.5;
    f *= 2.03;
  }
  return sum;
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ramp = (stops) => {
  const s = stops.map(([v, c]) => [v, hex(c)]);
  return (v) => {
    for (let i = 1; i < s.length; i++)
      if (v <= s[i][0]) {
        const t = Math.max(0, (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]));
        return s[i - 1][1].map((c, k) => c + (s[i][1][k] - c) * t);
      }
    return s.at(-1)[1];
  };
};

const ember = ramp([[-1, "#fff3df"], [-0.72, "#ffc56a"], [-0.5, "#ff7a2c"], [-0.3, "#b5330d"], [-0.14, "#3a120a"], [0, "#151112"], [0.4, "#201c1d"], [1, "#4a4240"]]);
const stone = ramp([[-1, "#0a0a0c"], [-0.3, "#18181b"], [0.1, "#333338"], [0.5, "#77777f"], [0.8, "#c9c9cf"], [1, "#f5f5f7"]]);
const ice = ramp([[-1, "#04070b"], [-0.45, "#0b1b2a"], [-0.1, "#15405f"], [0.2, "#3f8fc8"], [0.55, "#a8d8fb"], [0.85, "#eef8ff"], [1, "#ffffff"]]);

const folded = (n, x, y) => {
  const wx = fbm(n, x + 5.2, y + 1.3, 5) * 0.9, wy = fbm(n, x + 1.7, y + 9.2, 5) * 0.9;
  return fbm(n, (x + wx) * 0.8 + (y + wy) * 0.6, (y + wy) * 0.8 - (x + wx) * 0.6, 6, true);
};
const plates = [
  { name: "caldeira", seed: 11, scale: 2.1, tint: ember, shade: 1.3, height: (n, x, y) => 0.32 - 1.45 * Math.exp(-((fbm(n, x + fbm(n, x, y + 3, 4), y + fbm(n, x + 8, y, 4), 5) * 11) ** 2)) + 0.35 * fbm(n, x * 2 + 4, y * 2, 5) },
  { name: "massif", seed: 47, scale: 2.2, tint: stone, shade: 2.1, height: (n, x, y) => folded(n, x, y) * 1.5 - 0.72 + x * 0.05 },
  { name: "banquise", seed: 83, scale: 1.8, tint: ice, shade: 1.1, height: (n, x, y) => fbm(n, x + fbm(n, x, y + 3, 4) * 1.4, y + fbm(n, x + 8, y, 4) * 1.4, 6) * 1.9 + 0.12 },
];

await Promise.all(
  plates.map(async ({ name, seed, scale, tint, shade, height }) => {
    const n = noise2(seed);
    const z = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) z[j * W + i] = Math.max(-1, Math.min(1, height(n, (i / H) * scale, (j / H) * scale)));
    const out = Buffer.alloc(W * H * 3);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = j * W + i;
        const v = z[k];
        const dx = z[j * W + Math.min(W - 1, i + 1)] - z[j * W + Math.max(0, i - 1)];
        const dy = z[Math.min(H - 1, j + 1) * W + i] - z[Math.max(0, j - 1) * W + i];
        const c = tint(v);
        const light = 1 + Math.max(-0.7, Math.min(0.6, (dx + dy) * 9 * shade * (tint === ember && v < -0.2 ? 0.15 : 1)));
        for (let q = 0; q < 3; q++) out[k * 3 + q] = Math.max(0, Math.min(255, c[q] * light));
      }
    const info = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(`${folder}${name}.webp`);
    console.log(`${name}.webp ${(info.size / 1024).toFixed(0)} Ko`);
  }),
);
