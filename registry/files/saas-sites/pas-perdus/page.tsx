"use client";

import "@fontsource-variable/martian-mono/wdth.css";
import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#1c2946",
  card: "#283a5e",
  ink: "#fdf1d6",
  soft: "#b9c3da",
  line: "#45587f",
  tint: "#ffd166",
  onTint: "#1b2440",
  display: "'Martian Mono Variable', 'Martian Mono', monospace",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  dark: true,
  round: 4,
  press: 4,
  weight: 700,
  track: -0.07,
  lead: 1.05,
  size: 2.9,
};
const dice = (n: number) => {
  const s = Math.sin(n * 71.3 + 3.9) * 43758.5;
  return s - Math.floor(s);
};
type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + ((b[i] ?? 0) - v) * t) as unknown as Rgb;
const css = (c: Rgb, alpha = 1) => `rgb(${c.map(Math.round).join(" ")} / ${alpha})`;

/** Le ciel, haut et bas, la teinte de la salle, et la part de jour, à quelques heures choisies. */
const HOURS = ([
  [0, "#070b26", "#1a2350", "#5262a6", 0.05], [5, "#1f2a63", "#7c4f7e", "#6f72b0", 0.12], [7, "#6fa5e2", "#ffcf9d", "#ffd2bd", 0.7], [10, "#4d9eec", "#c3e6ff", "#fffaf0", 1], [15, "#4d9eec", "#d3ecff", "#fffaf0", 1],
  [18, "#5a83cf", "#ffc37d", "#ffd3a6", 0.75], [19.8, "#4a3585", "#ff7f56", "#d08a9a", 0.4], [21.5, "#10163f", "#3b3576", "#6470b4", 0.08], [24, "#070b26", "#1a2350", "#5262a6", 0.05],
] as const).map(([at, top, low, tint, day]) => ({ at, top: rgb(top), low: rgb(low), tint: rgb(tint), day }));
function light(hour: number) {
  const i = Math.max(1, HOURS.findIndex(({ at }) => at >= hour));
  const [a, b] = [HOURS[i - 1] ?? HOURS[0], HOURS[i] ?? HOURS[0]];
  if (!a || !b) throw new Error("heure");
  const t = (hour - a.at) / (b.at - a.at || 1);
  return { top: mix(a.top, b.top, t), low: mix(a.low, b.low, t), tint: mix(a.tint, b.tint, t), day: a.day + (b.day - a.day) * t };
}

const WIDE = 780;
const BAY = WIDE / 4;
type Pen = CanvasRenderingContext2D;
/** Des feuilles de brouillon gardées d'une image à l'autre : en créer deux par image ferait ramer les vieux téléphones. */
const drafts: Record<string, HTMLCanvasElement> = {};
function draft(use: string, w: number, h: number) {
  const leaf = (drafts[use] ??= document.createElement("canvas"));
  if (leaf.width !== w || leaf.height !== h) Object.assign(leaf, { width: w, height: h });
  const c = leaf.getContext("2d");
  c?.clearRect(0, 0, w, h);
  return { leaf, c };
}
const box = (c: Pen, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const arch = (c: Pen, x: number, floor: number, w: number, tall: number, foot: number) => {
  c.beginPath();
  c.arc(x, floor - tall + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w / 2, floor - foot);
  c.lineTo(x - w / 2, floor - foot);
  c.closePath();
};
/** La salle vide, dessinée une fois, en blanc de midi. Les fenêtres sont de vrais trous : le ciel et les trains passent derrière. */
function hall(c: Pen, h: number, floor: number) {
  c.clearRect(0, 0, WIDE, h);
  box(c, "#e8d5ab", 0, 0, WIDE, floor);
  for (let y = floor - 52; y > 0; y -= 9) for (let x = (y % 2) * 11; x < WIDE; x += 22) box(c, "#dfc99a", x, y, 21, 1);
  for (let bay = 0; bay < 4; bay++) {
    const x = (bay + 0.5) * BAY;
    c.fillStyle = "#c9ad77";
    arch(c, x, floor, 142, 166, 50);
    c.fill();
    c.fillStyle = "#f6e8c6";
    arch(c, x, floor, 132, 160, 52);
    c.fill();
    c.globalCompositeOperation = "destination-out";
    arch(c, x, floor, 120, 154, 56);
    c.fill();
    c.globalCompositeOperation = "source-over";
    // Les fers des fenêtres : des montants, une traverse, un éventail.
    for (const at of [-40, -20, 0, 20, 40]) box(c, "#3c5a58", x + at - 1, floor - 96, at ? 1 : 2, 42);
    box(c, "#3c5a58", x - 60, floor - 97, 120, 2);
    box(c, "#3c5a58", x - 60, floor - 76, 120, 1);
    for (let k = 1; k < 8; k++) for (let r = 6; r < 60; r++) box(c, "#3c5a58", x - Math.cos((k * Math.PI) / 8) * r, floor - 97 - Math.sin((k * Math.PI) / 8) * r, 1, 1);
    for (let a = 0; a <= Math.PI; a += 0.03) box(c, "#3c5a58", x - Math.cos(a) * 32, floor - 97 - Math.sin(a) * 32, 1, 1);
  }
  // Le soubassement vert, puis les piliers.
  box(c, "#2f6b5e", 0, floor - 50, WIDE, 50);
  box(c, "#e8c56a", 0, floor - 51, WIDE, 2);
  for (let x = 6; x < WIDE; x += 26) { box(c, "#24564b", x, floor - 42, 20, 32); box(c, "#3d8071", x + 1, floor - 41, 18, 30); }
  box(c, "#1d433b", 0, floor - 5, WIDE, 5);
  for (let i = 0; i <= 4; i++) {
    const x = i * BAY;
    box(c, "#cdb27d", x - 11, 0, 22, floor);
    box(c, "#f2e3bd", x - 8, 0, 6, floor);
    box(c, "#dcc593", x, 0, 4, floor);
    box(c, "#a98d58", x + 7, 0, 4, floor);
    for (const [y, w, tall] of [[floor - 8, 32, 8], [floor - 12, 27, 4], [floor - 172, 32, 5], [floor - 167, 27, 3]] as const) { box(c, "#bfa269", x - w / 2, y, w, tall); box(c, "#f2e3bd", x - w / 2, y, w, 1); }
  }
  // Le sol : un damier qui s'élargit en venant vers nous.
  let y = floor;
  for (let row = 0; y < h; row++) {
    const tall = 5 + row * 1.6;
    for (let x = -30; x < WIDE + 30; x += 22) box(c, (Math.floor((x + 30) / 22) + row) % 2 ? "#efe3c8" : "#9fb2c2", x + (row % 2) * 3, y, 22, tall + 1);
    box(c, "rgb(20 30 60 / 0.16)", 0, y, WIDE, 1);
    y += tall;
  }
  // Le guichet, les bancs, le piano, le kiosque.
  const wood = (x: number, w: number, tall: number) => { box(c, "#7a4a25", x, floor + 6 - tall, w, tall); box(c, "#a86c38", x + 2, floor + 8 - tall, w - 4, tall - 6); };
  wood(BAY * 1.5 - 52, 104, 74);
  box(c, "#5c3416", BAY * 1.5 - 56, floor - 72, 112, 6);
  box(c, "#e8c56a", BAY * 1.5 - 56, floor - 72, 112, 1);
  for (const at of [-38, 8]) { box(c, "#1d2b45", BAY * 1.5 + at, floor - 56, 30, 28); box(c, "#ffe7a6", BAY * 1.5 + at + 2, floor - 54, 26, 24); for (let k = 5; k < 26; k += 5) box(c, "#8a5a2c", BAY * 1.5 + at + k, floor - 54, 1, 24); box(c, "#e9c48f", BAY * 1.5 + at - 3, floor - 28, 36, 4); }
  for (const at of [54, 108, BAY * 3 - 74]) { box(c, "#7a4a25", at, floor - 12, 44, 3); box(c, "#a86c38", at, floor - 20, 44, 6); box(c, "#a86c38", at, floor - 2, 44, 4); for (const leg of [3, 38]) box(c, "#4c2c12", at + leg, floor + 2, 3, 7); }
  const piano = BAY * 2 + 46;
  box(c, "#1d1a26", piano, floor - 28, 38, 32);
  box(c, "#3b3549", piano + 1, floor - 27, 36, 2);
  box(c, "#0f0d16", piano - 4, floor - 11, 46, 4);
  for (let k = 0; k < 42; k += 2) box(c, k % 6 === 4 ? "#0f0d16" : "#fff8e6", piano - 2 + k, floor - 11, 1.4, 3);
  box(c, "#f6e8c6", piano + 12, floor - 23, 14, 9);
  const shop = BAY * 3.5;
  wood(shop - 44, 88, 30);
  for (let k = 0; k < 11; k++) { box(c, k % 2 ? "#fff3da" : "#d9483b", shop - 50 + k * 9, floor - 66, 9, 13); box(c, k % 2 ? "#fff3da" : "#d9483b", shop - 48 + k * 9, floor - 53, 5, 2); }
  for (const at of [-44, 42]) box(c, "#5c3416", shop + at, floor - 53, 3, 30);
  for (const [at, color] of [[-30, "#fff8e6"], [-22, "#fff8e6"], [2, "#e08b3a"], [9, "#e08b3a"], [16, "#d9a441"], [30, "#7fc4d9"]] as const) box(c, color, shop + at, floor - 30, 5, 6);
  for (const at of [BAY + 24, BAY * 3 + 24]) { box(c, "#c8683a", at, floor - 10, 14, 14); for (let k = 0; k < 7; k++) for (let r = 0; r < 20; r++) box(c, k % 2 ? "#2f8f4d" : "#46b063", at + 7 + (k - 3) * r * 0.42, floor - 12 - r * (1.5 - Math.abs(k - 3) * 0.2) + (r * r) / 26, 2, 2); }
}

interface Folk {
  coat: string;
  skin: string;
  hair: string;
  hat?: string;
  bag?: string;
}
/** Douze pixels de large, vingt-cinq de haut, et une façon de marcher. */
function person(c: Pen, x: number, y: number, { coat, skin, hair, hat, bag }: Folk, stride: number, way: number) {
  const [px, py, step] = [Math.round(x), Math.round(y), Math.round(Math.sin(stride) * 2)];
  const put = (color: string, dx: number, dy: number, w: number, h: number) => box(c, color, way > 0 ? px + dx : px - dx - w, py + dy, w, h);
  put("rgb(10 14 40 / 0.3)", -7, -1, 14, 3);
  if (bag) { put(bag, -13, -8, 7, 8); put("#1b2440", -11, -11, 3, 3); }
  put("#26304f", -4 + step, -7, 3, 6 - Math.max(0, step) * 0.5);
  put("#34406a", 1 - step, -7, 3, 6 - Math.max(0, -step) * 0.5);
  put("#141a30", -4 + step, -1, 4, 1);
  put("#141a30", 1 - step, -1, 4, 1);
  put(coat, -5, -17, 10, 11);
  put("rgb(0 0 0 / 0.2)", -5, -17, 3, 11);
  put(coat, 4 - step, -16, 3, 8);
  put("rgb(255 255 255 / 0.18)", 4 - step, -16, 3, 8);
  put(skin, 4 - step, -8, 3, 2);
  put(skin, -4, -25, 9, 8);
  put(hair, -5, -27, 10, 3);
  put(hair, -5, -25, 3, 6);
  put("#1b2440", 1, -22, 1, 2);
  put("#1b2440", 4, -22, 1, 2);
  put("#e98b7a", 2, -19, 2, 1);
  if (hat) { put(hat, -7, -27, 14, 2); put(hat, -4, -31, 8, 4); }
}

interface Circle {
  name: string;
  x: number;
  y: number;
  folk: readonly (Folk & { dx: number; dy: number; way: number })[];
  lines: readonly (readonly [string, string])[];
}
/** Ceux qui sont là. `y` compte depuis le pied du mur, vers nous. */
const CIRCLES: readonly Circle[] = [
  { name: "Odile et Marcel", x: BAY * 1.5, y: 22, folk: [{ dx: -13, dy: 0, way: 1, coat: "#d9483b", skin: "#f0c095", hair: "#e6e0d4" }, { dx: 14, dy: 2, way: -1, coat: "#3f7fc0", skin: "#c98a5a", hair: "#2a1a12", hat: "#7a4a25" }], lines: [["Odile", "Tu as vu passer la facture de mars\u00a0?"], ["Marcel", "Elle est partie avec le café de mardi."], ["Odile", "Alors on la refait, et on la boit moins vite."]] },
  { name: "Jeanne, au piano", x: BAY * 2 + 66, y: 13, folk: [{ dx: 0, dy: 0, way: 1, coat: "#8a4fa0", skin: "#8a5534", hair: "#1c1210" }], lines: [["Jeanne", "Je cherche la fin de ce morceau depuis lundi."], ["Jeanne", "Il manque toujours une note, jamais la même."]] },
  { name: "Inès, Paul et Kofi", x: BAY * 3.5, y: 24, folk: [{ dx: -20, dy: -2, way: 1, coat: "#e0a030", skin: "#e8b58a", hair: "#5a2d14" }, { dx: 0, dy: 6, way: 1, coat: "#2f8f7a", skin: "#f3cda5", hair: "#c9772e" }, { dx: 21, dy: -1, way: -1, coat: "#f0e6d2", skin: "#6b3f24", hair: "#120c0a" }], lines: [["Inès", "Qui a une idée pour lundi\u00a0?"], ["Paul", "On pourrait ne rien ajouter."], ["Kofi", "Adopté. Prochaine question."]] },
  { name: "Yanis, casque sur les oreilles", x: 76, y: 8, folk: [{ dx: 0, dy: 0, way: 1, coat: "#4b5fae", skin: "#d8a072", hair: "#1c1210", hat: "#ffd166" }], lines: [["Yanis", "Pas maintenant. À onze heures, avec plaisir."]] },
];
const WALKERS: readonly Folk[] = [{ coat: "#c26a86", skin: "#f0c095", hair: "#2a1a12", bag: "#d9483b" }, { coat: "#56708f", skin: "#a86b42", hair: "#1c1210" }, { coat: "#6b8f4e", skin: "#f3cda5", hair: "#e6c069", hat: "#4c2c12" }, { coat: "#a3622f", skin: "#e8b58a", hair: "#7d7d86", bag: "#2f8f7a" }];
const YOU: Folk = { coat: "#ffd166", skin: "#f0c095", hair: "#6b2e1a" };

interface Stage {
  /** L'heure montrée, qui rejoint celle que l'on choisit. */
  hour: number;
  x: number;
  y: number;
  goal: readonly [number, number];
  way: number;
  steps: number;
  camera: number;
  keys: Set<string>;
}
/** Tout ce que l'on voit, une image de `w` sur `h` gros pixels. Rien n'est une image : que des rectangles. */
function paint(c: Pen, room: HTMLCanvasElement, w: number, h: number, floor: number, left: number, hour: number, time: number) {
  const { top, low, tint, day } = light(hour);
  const sky = c.createLinearGradient(0, floor - 150, 0, floor - 54);
  sky.addColorStop(0, css(top));
  sky.addColorStop(1, css(low));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, floor);
  for (let i = 0; i < 90; i++) if (day < 0.3) box(c, css([255, 246, 214], (0.3 - day) * 3 * dice(i)), dice(i + 9) * WIDE - left, floor - 60 - dice(i + 33) * 95, 1, 1);
  const sun = (hour - 6) / 14;
  const orb = sun > 0 && sun < 1 ? sun : ((hour + 4) % 24) / 10;
  c.fillStyle = sun > 0 && sun < 1 ? "#fff2b8" : "#e8ecff";
  c.beginPath();
  c.arc(Math.round(orb * WIDE - left), Math.round(floor - 62 - Math.sin(orb * Math.PI) * 78), sun > 0 && sun < 1 ? 9 : 6, 0, 7);
  c.fill();
  for (let i = 0; i < 34; i++) {
    const [x, tall] = [i * 24 - left * 0.94, 8 + dice(i + 70) * 26];
    box(c, css(mix(low, [30, 38, 80], 0.62)), x, floor - 56 - tall, 23, tall);
    for (let k = 0; k < 6; k++) if (dice(i * 7 + k) > 0.45 + day * 0.6) box(c, "#ffd98a", x + 4 + (k % 3) * 6, floor - 52 - tall + Math.floor(k / 3) * 7, 2, 2);
  }
  const train = ((time * 95) % 2300) - 420;
  for (let car = 0; car < 5; car++) {
    const x = train - car * 78 - left;
    box(c, css(mix([222, 72, 59], tint, 0.25)), x, floor - 78, 76, 20);
    box(c, css(mix([255, 240, 214], tint, 0.3)), x, floor - 69, 76, 3);
    for (let k = 0; k < 6; k++) box(c, day < 0.6 ? "#ffe39a" : "#bfe0f5", x + 5 + k * 12, floor - 76, 8, 6);
  }
  // La salle prend la teinte de l'heure, puis les lampes rendent un peu de chaud.
  const { leaf: shade, c: s } = draft("teinte", w, h);
  if (!s) return;
  s.globalCompositeOperation = "source-over";
  s.drawImage(room, -left, 0);
  s.fillStyle = css(tint);
  s.globalCompositeOperation = "multiply";
  s.fillRect(0, 0, w, h);
  s.globalCompositeOperation = "destination-in";
  s.drawImage(room, -left, 0);
  c.drawImage(shade, 0, 0);
  const slant = (13 - hour) * 15;
  const beam = sun > 0 && sun < 1 ? day * 0.2 : 0.04;
  c.globalCompositeOperation = "screen";
  for (let bay = 0; bay < 4; bay++) {
    const x = (bay + 0.5) * BAY - left;
    if (x < -260 || x > w + 260) continue;
    c.fillStyle = css(mix([255, 236, 190], low, 0.4), beam);
    c.beginPath();
    for (const [px, py] of [[x - 58, floor - 58], [x - 58, floor - 130], [x, floor - 152], [x + 58, floor - 130], [x + 58, floor - 58], [x + 62 - slant, h], [x - 70 - slant, h]] as const) c.lineTo(px, py);
    c.fill();
    for (let k = -2; k < 3; k++) { c.beginPath(); for (const [px, py] of [[x + k * 22 - 9 - slant * 0.5, floor + 6], [x + k * 22 + 9 - slant * 0.5, floor + 6], [x + k * 25 + 11 - slant * 0.9, h], [x + k * 25 - 11 - slant * 0.9, h]] as const) c.lineTo(px, py); c.fill(); }
  }
  c.globalCompositeOperation = "source-over";
  for (let bay = 0; bay < 4; bay++) {
    const x = Math.round((bay + 0.5) * BAY - left);
    const y = floor - 122;
    box(c, "#7a5a26", x, 0, 1, y - 4);
    box(c, "#7a5a26", x - 12, y - 4, 25, 1);
    for (const [dx, dy] of [[-12, 0], [0, 5], [12, 0]] as const) {
      box(c, "#fff3cf", x + dx - 3, y + dy - 2, 7, 6);
      box(c, "#fff3cf", x + dx - 2, y + dy - 3, 5, 8);
      if (day > 0.62) continue;
      c.globalCompositeOperation = "screen";
      for (const r of [62, 34, 14]) { c.fillStyle = `rgb(255 190 90 / ${(0.62 - day) * 0.16})`; c.beginPath(); c.arc(x + dx, y + dy + 1, r, 0, 7); c.fill(); }
      c.globalCompositeOperation = "source-over";
    }
    if (day < 0.62) { c.globalCompositeOperation = "screen"; for (const r of [1, 0.66, 0.36]) { c.fillStyle = `rgb(255 196 110 / ${(0.62 - day) * 0.2})`; c.beginPath(); c.ellipse(x, floor + 24, 88 * r, 20 * r, 0, 0, 7); c.fill(); } c.globalCompositeOperation = "source-over"; }
  }
  // Le guichet reste ouvert la nuit.
  if (day < 0.62) for (const at of [-36, 10]) { box(c, "#ffd98a", BAY * 1.5 + at - left, floor - 54, 26, 24); for (let k = 3; k < 26; k += 5) box(c, "#7a4a25", BAY * 1.5 + at + k - left, floor - 54, 1, 24); }
  // L'horloge dit l'heure choisie.
  const cx = Math.round(BAY * 2 - left);
  for (const [r, color] of [[21, "#7a5a26"], [19, "#e8c56a"], [16, "#fff8e6"]] as const) { c.fillStyle = color; c.beginPath(); c.arc(cx, floor - 106, r, 0, 7); c.fill(); }
  for (const [turn, long] of [[hour / 12, 9], [hour, 13]] as const) for (let r = 0; r < long; r++) box(c, "#1b2440", cx + Math.sin(turn * 2 * Math.PI) * r - 0.5, floor - 106 - Math.cos(turn * 2 * Math.PI) * r, long < 10 ? 2 : 1, long < 10 ? 2 : 1);
}
const clockOf = (hour: number) => `${String(Math.floor(hour) % 24).padStart(2, "0")}:${String(Math.round((hour % 1) * 60) % 60).padStart(2, "0")}`;
const HEARD = [30, 118] as const;
/** Ce que tournent les jambes par gros pixel parcouru : un demi-tour fait un pas. */
const STRIDE = 0.34;
/** La taille d'un gros pixel : plus grande encore sur un écran si large que la salle n'en ferait pas le tour. */
const grain = (wide: number) => Math.max(wide < 640 ? 3 : 4, Math.ceil(wide / WIDE));

/** Où mènent les flèches tenues : un pas plus loin, de côté, vers le fond ou vers nous. */
const ahead = ({ x, y, keys }: Stage): [number, number] => [x + (Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"))) * 12, y + (Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"))) * 12];

function Station({ hour, own, onHour }: { hour: number; own: boolean; onHour: (hour: number) => void }) {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [bubbles, mine, walked] = [useRef<HTMLUListElement>(null), useRef<HTMLParagraphElement>(null), useRef<HTMLSpanElement>(null)];
  const room = useRef<HTMLCanvasElement | null>(null);
  const stage = useRef<Stage>({ hour, x: BAY * 1.1, y: 34, goal: [BAY * 1.1, 34], way: 1, steps: 0, camera: -1, keys: new Set() });
  const [near, setNear] = useState(-1);
  const [said, setSaid] = useState<readonly string[]>([]);
  const redraw = useDrawing(scene, (c, { width, height, dpr, time, delta, still }) => {
    const [me, size] = [stage.current, grain(width / dpr) * dpr];
    const [w, h] = [Math.ceil(width / size), Math.ceil(height / size)];
    const floor = h - 66;
    const wall = (room.current ??= document.createElement("canvas"));
    if (wall.height !== h) {
      Object.assign(wall, { width: WIDE, height: h });
      const brush = wall.getContext("2d");
      if (brush) hall(brush, h, floor);
    }
    me.hour += (hour - me.hour) * (still ? 1 : 1 - Math.exp(-delta * 3));
    if (me.keys.size) me.goal = ahead(me);
    me.goal = [Math.max(14, Math.min(WIDE - 14, me.goal[0])), Math.max(10, Math.min(60, me.goal[1]))];
    const [dx, dy] = [me.goal[0] - me.x, me.goal[1] - me.y];
    const far = Math.hypot(dx, dy);
    const go = still ? far : Math.min(far, delta * 74);
    if (far > 0.5) {
      me.x += (dx / far) * go;
      me.y += (dy / far) * go;
      me.steps += go;
      if (Math.abs(dx) > 1) me.way = Math.sign(dx);
    }
    const want = Math.max(0, Math.min(WIDE - w, me.x - w * (w < 200 ? 0.5 : 0.56)));
    me.camera = me.camera < 0 || still ? want : me.camera + (want - me.camera) * (1 - Math.exp(-delta * 4));
    const { leaf: small, c: p } = draft("scène", w, h);
    if (!p) return false;
    const left = Math.round(me.camera);
    paint(p, wall, w, h, floor, left, me.hour, time + 13);
    const cast: { x: number; y: number; draw: () => void }[] = [];
    const add = (x: number, y: number, folk: Folk, stride: number, way: number) => cast.push({ x, y, draw: () => person(p, x - left, floor + y, folk, stride, way) });
    CIRCLES.forEach((one) => one.folk.forEach((folk) => add(one.x + folk.dx, one.y + folk.dy, folk, 0, Math.abs(me.x - one.x) < 40 && one.folk.length < 3 ? Math.sign(me.x - one.x - folk.dx) || 1 : folk.way)));
    WALKERS.forEach((folk, i) => { const way = i % 2 ? -1 : 1; const at = (dice(i) * 900 + time * (17 + i * 5)) % (WIDE + 80); add(way > 0 ? at - 40 : WIDE + 40 - at, 40 + i * 5, folk, time * (5 + i), way); });
    add(me.x, me.y, YOU, far > 0.5 ? me.steps * STRIDE : 0, me.way);
    // Les pigeons picorent, et s'envolent quand on vient trop près.
    for (let i = 0; i < 5; i++) {
      const [bx, by] = [BAY * 2.62 + i * 13 + Math.sin(time * 0.4 + i * 2) * 5, 44 + (i % 3) * 6];
      const scare = Math.max(0, 1 - Math.hypot(me.x - bx, (me.y - by) * 1.6) / 46);
      cast.push({ x: bx, y: by, draw: () => { const [x, y] = [bx - left + scare * 60 * (i % 2 ? 1 : -1), floor + by - scare * 95]; box(p, "#7d86a8", x, y - 4, 6, 3); box(p, "#5a6288", x + 5, y - 6, 3, 3); box(p, "#e98b7a", x + 8, y - 5, 1, 1); box(p, scare ? "#c9d0e6" : "#5a6288", x + 1, scare && Math.sin(time * 40) > 0 ? y - 8 : y - 3, 4, scare ? 4 : 1); } });
    }
    cast.sort((a, b) => a.y - b.y).forEach(({ draw }) => draw());
    // Les notes de Jeanne.
    for (let i = 0; i < 4; i++) { const t = (time * 0.4 + i / 4) % 1; box(p, `rgb(255 209 102 / ${1 - t})`, BAY * 2 + 70 + Math.sin(t * 6 + i) * 7 - left, floor - 34 - t * 34, 2, 5); box(p, `rgb(255 209 102 / ${1 - t})`, BAY * 2 + 68 + Math.sin(t * 6 + i) * 7 - left, floor - 30 - t * 34, 3, 2); }
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, width, height);
    c.drawImage(small, 0, 0, w * size, h * size);
    // Une phrase s'entend à mesure que l'on approche : mot après mot, les autres restent des points.
    let close = -1;
    CIRCLES.forEach((one, i) => {
      const d = Math.hypot(me.x - one.x, (me.y - one.y) * 1.3);
      if (d < HEARD[0] + one.folk.length * 6) close = i;
      const el = bubbles.current?.children[i] as HTMLElement | undefined;
      const text = el?.firstElementChild;
      if (!el || !text) return;
      const clear = Math.max(0, Math.min(1, (HEARD[1] - d) / (HEARD[1] - HEARD[0] - 16)));
      const words = (one.lines[Math.floor(time / 4.2 + i) % one.lines.length]?.[1] ?? "").split(" ");
      const next = words.map((word, k) => (dice(k * 3 + i) < clear ? word : word.replace(/[\p{L}’]/gu, "·"))).join(" ");
      if (text.textContent !== next) text.textContent = next;
      // Une bulle dont le parleur est au bord reste entière dans l'écran.
      const [at, half, wide] = [((one.x - left) * size) / dpr, el.offsetWidth / 2 + 12, width / dpr];
      const held = at > -40 && at < wide + 40 ? Math.max(half, Math.min(wide - half, at)) : at;
      el.style.transform = `translate(${held}px, ${((floor + one.y - 36) * size) / dpr}px) translate(-50%, -100%)`;
      el.style.opacity = close === i ? "0" : String(0.35 + clear * 0.65);
    });
    if (mine.current) mine.current.style.transform = `translate(${((me.x - left) * size) / dpr}px, ${((floor + me.y - 30) * size) / dpr}px) translate(-50%, -100%)`;
    if (walked.current) walked.current.textContent = String(Math.round((me.steps * STRIDE) / Math.PI));
    if (close !== near) { setNear(close); setSaid([]); }
    return true;
  });
  const visit = (i: number) => {
    const one = CIRCLES[i];
    if (one) stage.current.goal = [one.x + (stage.current.x < one.x ? -1 : 1) * (one.folk.length > 1 ? 34 : 24), one.y + 10];
    redraw();
  };
  const keys = (event: KeyboardEvent, down: boolean) => {
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    const me = stage.current;
    if (!down) me.keys.delete(event.key);
    else {
      me.keys.add(event.key);
      // Une flèche à peine touchée fait un pas elle aussi : elle peut être relâchée avant l'image suivante.
      me.goal = ahead(me);
    }
    redraw();
  };
  const walk = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const size = grain(box.width);
    stage.current.goal = [(event.clientX - box.left) / size + stage.current.camera, (event.clientY - box.top) / size - (Math.ceil(box.height / size) - 66)];
    redraw();
  };
  const speak = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const words = String(new FormData(event.currentTarget).get("words") ?? "").trim();
    if (words) setSaid([...said, words].slice(-3));
    event.currentTarget.reset();
  };
  const slide = (to: number) => () => onHour(to);
  useTour(host, own ? [] : [[2400, () => visit(1)], [5200, slide(23)], [2600, () => visit(2)], [5000, slide(7.25)], [2600, () => visit(0)], [5200, slide(19.5)]], 0.3);
  const circle = CIRCLES[near];
  return (
    <section ref={host} data-part="hero" className="relative isolate">
      <div data-part="demo" id="demo" className="relative overflow-hidden">
        <div ref={scene} tabIndex={0} role="application" aria-label="La salle. Les flèches vous font marcher&nbsp;; s’approcher de quelqu’un ouvre sa conversation." onKeyDown={(e) => keys(e, true)} onKeyUp={(e) => keys(e, false)} onBlur={() => stage.current.keys.clear()} onPointerDown={walk} className={join(RING, "relative h-[56rem] cursor-pointer bg-[#5a4a78] focus-visible:outline-offset-[-6px]! lg:h-[max(46rem,calc(100svh-5.5rem))]")} />
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <ul ref={bubbles} aria-hidden className="text-[0.9375rem] leading-snug font-semibold text-[#1b2440]">
            {CIRCLES.map(({ name }) => <li key={name} className="absolute start-0 top-0 w-max max-w-56 border-3 border-[#1b2440] bg-[#fff8e6] px-3 py-1.5 opacity-0"><span /></li>)}
          </ul>
          <p ref={mine} aria-hidden className="absolute start-0 top-0 w-max max-w-56 border-3 border-[#1b2440] bg-(--tint) px-3 py-1.5 text-[0.9375rem] leading-snug font-semibold text-(--on-tint)">{said.at(-1) ?? "Vous"}</p>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 px-5 pt-[6.5rem] sm:px-8 lg:px-12">
          <div className="pointer-events-auto relative w-fit max-w-full border-4 border-[#0c1226] bg-[#141c36] p-3 shadow-[0_18px_0_-6px_rgb(12_18_38/0.35)] sm:p-4">
            <span aria-hidden className="absolute bottom-full start-10 h-24 w-1 bg-[#0c1226]" /><span aria-hidden className="absolute end-10 bottom-full h-24 w-1 bg-[#0c1226]" />
            <h1 aria-label="On se croise, on se parle" className="grid gap-1">
              {["On se croise,", "on se parle"].map((line) => <span key={line} aria-hidden className="flex gap-[2px]">{Array.from({ length: 13 }, (_, i) => <span key={i} className="flex h-[clamp(2rem,6.4vw,4.75rem)] w-[clamp(1.05rem,max(3.6vw,min(5.35vw,1.2rem)),2.75rem)] items-center justify-center bg-[linear-gradient(#26345c_0_49%,#0c1226_49%_52%,#1f2b4e_52%)] font-(family-name:--display) text-[clamp(1.375rem,4.3vw,3.25rem)] leading-none font-bold text-(--tint)">{line[i] ?? ""}</span>)}</span>)}
            </h1>
            <table className="mt-3 w-full text-start text-[0.9375rem] sm:text-[1.0625rem]">
              <caption className="sr-only">Réunions du jour</caption>
              <tbody>{[["09:30", "Point hebdomadaire", "Supprimé"], ["10:15", "Café avec Odile", "À l’heure"], ["11:00", "«\u00a0On s’appelle\u00a0?\u00a0»", "Sans intérêt"]].map(([when, what, state]) => <tr key={when} className="border-t border-[#33416b]"><td className="py-1.5 pe-3 tabular-nums">{when}</td><td className="py-1.5 pe-3">{what}</td><td className="py-1.5 text-end font-semibold text-(--tint)">{state}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
        {/* La poutre d'où pend le tableau : à midi le mur est clair, et le nom doit rester lisible. */}
        <div aria-hidden style={{ backgroundImage: "repeating-linear-gradient(90deg, #26345c 0 4px, #0000 4px 64px)" }} className="pointer-events-none absolute inset-x-0 top-0 h-20 border-b-4 border-[#0c1226] bg-[#141c36]" />
        {circle && (
          <aside aria-live="polite" aria-label={`Conversation\u00a0: ${circle.name}`} className="absolute inset-x-4 top-[21.5rem] border-4 border-[#0c1226] bg-(--paper) p-4 sm:start-auto sm:end-8 sm:top-[6.5rem] sm:w-88 lg:end-12">
            <h2 className="font-semibold">{circle.name}</h2>
            <ul className="mt-2 grid gap-2 leading-snug">{circle.lines.map(([who, line]) => <li key={line}><b className="font-semibold text-(--tint)">{who}</b> {line}</li>)}{said.map((line, i) => <li key={`${line}${i}`}><b className="font-semibold text-(--tint)">Vous</b> {line}</li>)}</ul>
            <form onSubmit={speak} className="mt-3 flex gap-2"><input name="words" aria-label="Votre réponse" maxLength={60} autoComplete="off" placeholder="Dire quelque chose" className={join(RING, "h-11 min-w-0 flex-1 border border-(--soft) bg-transparent px-3 text-[1rem] placeholder:text-(--soft)")} /><Act type="submit">Dire</Act></form>
          </aside>
        )}
      </div>
      <div className="grid items-center gap-x-10 gap-y-3 px-5 py-4 sm:px-8 lg:grid-cols-[1.2fr_2fr_auto] lg:items-end lg:px-12">
        <div className="flex items-end gap-3"><Dial className="grow" label="L’heure dans la salle" shown={clockOf(hour)} value={hour} min={0} max={23.75} step={0.25} onChange={onHour} /><Act kind="line" onClick={() => { const now = new Date(); onHour(now.getHours() + Math.floor(now.getMinutes() / 15) / 4); }}>Maintenant</Act></div>
        <div className="flex flex-wrap gap-2">{CIRCLES.map(({ name }, i) => <Act key={name} kind="line" aria-pressed={near === i} onClick={() => visit(i)}>{near === i && <Glyph name="check" />}{name.split(",")[0]}</Act>)}</div>
        <p className="text-(--soft) lg:leading-[2.75rem]">Pas perdus&nbsp;: <span ref={walked} className="font-semibold text-(--ink) tabular-nums">0</span></p>
      </div>
    </section>
  );
}

/** Huit vitrines sur la même salle, à trois heures d'écart. */
function Lights({ hour, onHour }: { hour: number; onHour: (hour: number) => void }) {
  const wall = useRef<HTMLDivElement>(null);
  useDrawing(wall, (c, { width, height }) => {
    const across = width / height > 2 ? 4 : 2;
    const [w, h] = [150, 118];
    const room = Object.assign(document.createElement("canvas"), { width: WIDE, height: 200 });
    const brush = room.getContext("2d");
    if (!brush) return false;
    hall(brush, 200, 168);
    c.imageSmoothingEnabled = false;
    const [cw, ch] = [width / across, height / (8 / across)];
    for (let i = 0; i < 8; i++) {
      const { leaf: small, c: p } = draft("vitrine", w, 200);
      if (!p) continue;
      paint(p, room, w, 200, 168, Math.round(BAY * 1.5 + i * 40) % 520, i * 3, i * 5 + 6);
      person(p, 40 + ((i * 37) % 70), 186, WALKERS[i % 4] ?? YOU, i, i % 2 ? 1 : -1);
      c.drawImage(small, 0, 200 - h, w, h, (i % across) * cw + 6, Math.floor(i / across) * ch + 6, cw - 12, ch - 12);
    }
    return false;
  });
  return (
    <Part name="extra" tone="card">
      <Title>Une salle, huit lumières</Title>
      <Lead className="mt-5">La salle vit à votre heure, ou à celle de l’équipe. Choisissez une vitrine&nbsp;: la grande salle s’y met aussi.</Lead>
      <div ref={wall} className="relative mt-10 grid aspect-[2/2.6] grid-cols-2 lg:aspect-[4/1.62] lg:grid-cols-4 [&>canvas]:pointer-events-none">
        {Array.from({ length: 8 }, (_, i) => <button key={i} type="button" aria-pressed={hour === i * 3} aria-label={`${clockOf(i * 3)}, mettre la salle à cette heure`} onClick={() => onHour(i * 3)} className={join(RING, "z-10 flex cursor-pointer items-end justify-start border-4 p-4 transition-colors duration-150", hour === i * 3 ? "border-(--tint)" : "border-transparent hover:border-(--line)")}><span className="bg-[#141c36] px-2 py-1 font-semibold text-(--tint) tabular-nums">{clockOf(i * 3)}</span></button>)}
      </div>
    </Part>
  );
}

const INKS: Record<string, string> = { a: "#ffd166", b: "#fdf1d6", c: "#d9483b", d: "#7a4a25", e: "#2f8f7a", f: "#7d86a8", g: "#1b2440", h: "#f0c095" };
/** Un petit dessin en lettres : une lettre, un pixel. */
const Pix = ({ art, className }: { art: string; className?: string }) => {
  const rows = art.split("/");
  return <svg viewBox={`0 0 ${rows[0]?.length ?? 1} ${rows.length}`} shapeRendering="crispEdges" aria-hidden className={className}>{rows.flatMap((row, y) => [...row].map((key, x) => INKS[key] && <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={INKS[key]} />))}</svg>;
};
const PIGEON = "....fff...../...fgfff..../..cfffff..../....fffff.../...ffffffff./..fffbbbffff/..ffffbbfff./...ffffff.../....c..c..../...cc.cc....";

export function PasPerdusPage() {
  const [hour, setHour] = useState(19.5);
  /** Une heure choisie dans la vitrine reste : la démonstration ne la change plus. */
  const [own, setOwn] = useState(false);
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Pas perdus" mark={<Pix art={PIGEON} className="h-7" />} links={[["La salle", "#demo"], ["Les usages", "#fonctions"], ["Billets", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une salle", "#debut"]} />
      <main>
        <Station hour={hour} own={own} onHour={setHour} />
        <Part name="extra" tone="tint" inner="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <p className="max-w-[30em] text-[clamp(1.375rem,2.6vw,2.125rem)] leading-snug font-semibold">Pas perdus est la salle d’attente d’une équipe dispersée. On y marche, on tombe sur quelqu’un, on se parle deux minutes. Puis chacun reprend son train.</p>
          <Go href="#debut">Ouvrir une salle</Go>
        </Part>
        <Bento
          title="Les usages de la salle"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "On entend ceux qui sont près", text: "À trois pas, tout. À dix, des bouts de phrase. Plus loin, des points\u00a0: on sait que ça parle, pas de quoi.", figure: <p aria-hidden className="grid gap-1.5 text-[1.125rem] leading-snug font-semibold sm:grid-cols-3">{["·· · ··· ····· ·· ·····", "On a une ····· au ·····", "On a une place au piano"].map((line) => <span key={line} className="border-3 border-[#1b2440] bg-[#fff8e6] px-3 py-2 text-[#1b2440]">{line}</span>)}</p> },
            { title: "Le casque veut dire non", text: "Mettez-le\u00a0: personne ne vous aborde, et votre personnage garde le sourire.", figure: <Pix art="...gggggg.../..gaaaaaag../.gaggggggag./.gghhhhhhgg./ccghghhghgcc/ccghghhghgcc/ccghhhhhhgcc/..ghhcchhg../...hhhhhh..." className="h-24" /> },
            { title: "Les pigeons sont fournis", text: "Ils n’ont aucune fonction. Ce sont les plus demandés.", figure: <Pix art={PIGEON} className="h-24" /> },
            { title: "La porte se ferme quand il faut", text: "Les petits salons ont une clé. On voit qui est dedans, jamais ce qui s’y dit. On frappe, et quelqu’un ouvre ou fait semblant de ne pas être là.", figure: <Pix art="gggggggg....gggggggg....gggggggg/gddddddg....gddddddg....gbbbbbbg/gdaaaadg....gdaaaadg....gbbhhbbg/gdaaaadg....gdaaaadg....gbbhhbbg/gddddddg....gddddddg....gbccccbg/gddddadg....gddddadg....gbccccbg/gddddddg....gddddddg....gbggggbg/gddddddg....gddddddg....gbgbbgbg" className="h-auto w-full max-w-110" /> },
          ]}
        />
        <Lights hour={hour} onHour={(next) => { setOwn(true); setHour(next); }} />
        <ProofBand names={["Atelier Mirabeau", "Les Cartographes", "Quincaillerie Ondine", "Ferme du Haut-Pré", "Labo Quatorze", "Éditions du Quai"]} note="Équipes d’exemple&nbsp;: elles n’existent pas, leurs réunions non plus." />
        <PlanLines
          title="Prenez votre billet"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Quai", text: "Une salle, huit personnes, tous les pigeons.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Seconde", text: "Des salons qui ferment à clé et des invités de passage. Par personne.", prices: ["7\u00a0€", "70\u00a0€"] },
            { name: "Première", text: "Vos murs, vos horaires, votre compagnie de chemin de fer. Par personne.", prices: ["14\u00a0€", "140\u00a0€"] },
          ]}
          act="Ouvrir une salle"
          note="À l’année, vous payez dix mois sur douze. Une personne absente tout le mois ne compte pas."
        />
        <FaqTalk
          tone="card"
          title="Renseignements"
          items={[
            ["Est-ce que mon chef voit où je suis\u00a0?", "Il voit si vous êtes dans la salle, comme vous le voyez. Aucun historique n’est gardé, ni pour lui, ni pour nous."],
            ["Faut-il laisser la caméra allumée\u00a0?", "Non. On se parle d’abord avec la voix ou des mots. L’image s’ouvre si les deux personnes appuient."],
            ["Ça marche sur un vieil ordinateur\u00a0?", "La salle pèse moins qu’une photo de vacances\u00a0: elle est faite de rectangles."],
            ["Et ceux qui n’aiment pas les jeux\u00a0?", "Une liste des personnes et de leurs conversations suit la salle. On peut travailler toute l’année sans marcher."],
          ]}
        />
        <EndCard title="Le prochain départ est quand vous voulez" lead="Une salle s’ouvre en une minute. Les autres vous y retrouveront." act={["Ouvrir une salle", "#haut"]} art={<Pix art={PIGEON} className="relative mx-auto mb-6 h-20" />} />
      </main>
      <FootGiant name="Pas perdus" letter={0.76} links={[["La salle", "#demo"], ["Billets", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Pas perdus, ses voyageurs, ses clients et ses tarifs sont imaginaires. La salle est vraiment dessinée par le code, pixel par pixel, et vos pas sont vraiment comptés." />
    </div>
  );
}

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
  const lost = contrast(look.tint, look.ink) < 3;
  const { round = 16, press = 10, weight = 600, track = -0.02, lead = 1.08, size = 3.25, wide = 76, air = 8 } = look;
  return {
    ...SOURCES,
    "--page-lamp": lost ? look.paper : look.tint,
    "--page-on-lamp": lost ? look.ink : look.onTint,
    "--page-ink-soft": softest(look.paper, look.ink),
    "--page-tint-soft": softest(look.onTint, look.tint),
    "--paper": look.paper,
    "--card": look.card,
    "--ink": look.ink,
    "--soft": look.soft,
    "--line": look.line,
    "--tint": look.tint,
    "--on-tint": look.onTint,
    "--display": look.display,
    "--round": `${round}px`,
    "--press": `${press}px`,
    "--title-weight": weight,
    "--title-track": `${track}em`,
    "--title-lead": lead,
    "--title-size": `clamp(${Math.min(2, size * 0.68).toFixed(2)}rem, ${(size * 1.55).toFixed(2)}vw, ${size}rem)`,
    "--wide": `${wide}rem`,
    "--air": `clamp(${(air * 0.55).toFixed(2)}rem, ${(air * 1.25).toFixed(1)}vw, ${air}rem)`,
    colorScheme: look.dark ? "dark" : "light",
    fontFamily: look.text,
    lineHeight: 1.5,
    background: look.paper,
    color: look.ink,
  } as CSSProperties;
}

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
type Tone = "paper" | "card" | "ink" | "tint";
const mixed = (a: string, part: number, b: string) => `color-mix(in oklab, var(${a}) ${part}%, var(${b}))`;
const swap = (paper: string, ink: string, soft: string, tint: string, onTint: string) =>
  ({
    "--paper": `var(${paper})`,
    "--ink": `var(${ink})`,
    "--card": mixed(ink, SURFACE, paper),
    "--soft": `var(${soft})`,
    "--line": mixed(ink, 26, paper),
    "--tint": `var(${tint})`,
    "--on-tint": `var(${onTint})`,
  }) as CSSProperties;
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
  if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
  style.overflow = "hidden";
}
function release() {
  holds--;
  if (holds > 0) return;
  const { style } = document.documentElement;
  style.overflow = before.overflow;
  style.scrollbarGutter = before.gutter;
}

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
function Part({ name, id, tone = "paper", className, inner, children }: { name: string; id?: string; tone?: Tone; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} data-part={name} style={TONES[tone]} className={join("scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12", className)}>
      <div className={join("mx-auto max-w-(--wide)", inner)}>{children}</div>
    </section>
  );
}

const TITLE = "font-(family-name:--display) text-(length:--title-size) leading-(--title-lead) font-(--title-weight) tracking-(--title-track) text-balance";
function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h2 className={join(TITLE, className)}>{children}</h2>;
}
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
function Lead({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={join("max-w-[38em] text-[1.0625rem] leading-relaxed text-(--soft) sm:text-[1.125rem]", className)}>{children}</p>;
}

type PressKind = "solid" | "line" | "bare";
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

const DRAWN = {
  check: "M4 12.5l5 5L20 6.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cross: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
} as const;
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
  );
}

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
function Crest({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const turn = (seed >> 4) % 4;
  const shapes = [
    <path key="a" d="M4 20V4h8a8 8 0 010 16z" />,
    <path key="b" d="M12 3l9 9-9 9-9-9zM12 8.5L8.5 12l3.5 3.5 3.5-3.5z" fillRule="evenodd" />,
    <path key="c" d="M3 12a9 9 0 0118 0zM7 14h10v3H7zM9 18.5h6V21H9z" />,
    <path key="d" d="M3 3h8v8H3zM13 13h8v8h-8zM21 3v8a8 8 0 01-8-8zM3 21v-8a8 8 0 018 8z" />,
    <path key="e" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10z" fillRule="evenodd" />,
    <path key="f" d="M3 6h18v3H3zM6 11h12v3H6zM9 16h6v3H9z" />,
  ];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.35em] shrink-0 fill-current", className)}>
      <g transform={`rotate(${turn * 90} 12 12)`}>{shapes[seed % shapes.length]}</g>
    </svg>
  );
}

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
  mark?: ReactNode;
  links: readonly Way[];
  act: Way;
}

function Brand({ name, mark, className }: Pick<NavProps, "name" | "mark"> & { className?: string }) {
  return (
    <a href="#haut" className={join(RING, "inline-flex min-h-11 items-center gap-2.5 rounded-(--press) font-(family-name:--display) text-[1.25rem] font-(--title-weight) tracking-(--title-track)", className)}>
      {mark}
      {name}
    </a>
  );
}

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  usePageHold(open);
  const shut = () => {
    if (box.current) box.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    const menu = box.current;
    if (!open || !menu) return;
    const ears = new AbortController();
    const { signal } = ears;
    const keys = (event: globalThis.KeyboardEvent) => {
      const stops = [...menu.querySelectorAll<HTMLElement>("summary, a")];
      if (event.key === "Escape") {
        shut();
        stops[0]?.focus();
      }
      const at = stops.findIndex((stop) => stop === document.activeElement);
      if (event.key !== "Tab" || (at >= 0 && at !== (event.shiftKey ? 0 : stops.length - 1))) return;
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
    const fit = () => menu.getClientRects().length === 0 && shut();
    window.addEventListener("keydown", keys, { signal });
    window.addEventListener("pointerdown", away, { signal });
    window.addEventListener("resize", fit, { signal });
    return () => ears.abort();
  }, [open]);
  return (
    <details ref={box} onToggle={(event) => setOpen(event.currentTarget.open)} onClick={({ target }) => target instanceof Element && target.closest("a") && shut()} className={join("group", className)}>
      {children}
    </details>
  );
}

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Un cadre centré, qui reprend un dessin du haut de la page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
    </footer>
  );
}

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Des cases de tailles inégales. `spans` : la place de chacune sur six colonnes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
          </li>
        ))}
      </ul>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
 */
function useReducedMotion(ref?: RefObject<Element | null>): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(QUERY);
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-motion"],
    });
    return () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }, []);

  const read = useCallback(() => {
    if (window.matchMedia(QUERY).matches) return true;
    const from = ref?.current ?? document.documentElement;
    return from.closest('[data-motion="reduce"]') !== null;
  }, [ref]);

  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Monte une scène 2D dans `host`, qui doit être positionné. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
 */
function useTour(host: RefObject<HTMLElement | null>, beats: readonly Beat[], part = 0.4): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(beats);
  const leave = useRef(() => {});
  useEffect(() => {
    latest.current = beats;
  });
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    const scene = el.closest("section") ?? el;
    let at = 0;
    let timer = 0;
    let seen = false;
    let over = false;
    let finger: globalThis.PointerEvent | null = null;
    const next = () => {
      window.clearTimeout(timer);
      const beat = latest.current[at];
      if (over || finger || !seen || !beat) return;
      timer = window.setTimeout(() => {
        at++;
        latest.current[at - 1]?.[1]();
        next();
      }, beat[0]);
    };
    const end = () => {
      over = true;
      window.clearTimeout(timer);
    };
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLInputElement && event.target.type === "range") stop(event);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false;
        if (now === seen) return;
        seen = now;
        next();
      },
      { threshold: enough(el, part) },
    );
    watch.observe(el);
    leave.current = end;
    const ears = new AbortController();
    const { signal } = ears;
    for (const gesture of ["click", "keydown", "input"]) scene.addEventListener(gesture, stop, { signal });
    scene.addEventListener("pointerdown", press, { signal });
    scene.addEventListener("pointerup", lift, { signal });
    scene.addEventListener("pointercancel", lift, { signal });
    el.addEventListener("pointermove", hover, { signal });
    return () => {
      end();
      watch.disconnect();
      ears.abort();
    };
  }, [host, reduced, part]);
  return () => leave.current();
}

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
}

/** Une bande qui défile. Elle s'arrête sous le pointeur, ou d'un bouton pour le doigt et le clavier. En mouvement réduit, une liste posée. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // Une rangée couvre au moins l'écran : plus courte, elle laisserait un trou à droite à la fin de chaque tour.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Reprendre le défilement" : "Arrêter le défilement"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
