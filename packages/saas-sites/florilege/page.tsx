"use client";

import { useRef, useState } from "react";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#faf6ea",
  card: "#fffdf6",
  ink: "#2c1730",
  soft: "#655065",
  line: "#ddd0d2",
  tint: "#5a2a5c",
  onTint: "#ffffff",
  display: "'EB Garamond Variable', 'EB Garamond', serif",
  text: "'EB Garamond Variable', 'EB Garamond', serif",
  round: 2,
  press: 2,
  weight: 500,
  track: -0.03,
  lead: 1,
  size: 4.5,
};
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const dice = (n: number) => {
  const s = Math.sin(n * 61.7 + 2.3) * 43758.5;
  return s - Math.floor(s);
};

// --- La réunion --------------------------------------------------------------
/** Une couleur par voix : du creux du pétale à son bord. */
const VOICES = {
  Ada: ["#4d1440", "#a83a86", "#eaa6d3"],
  Léonce: ["#7d1a0d", "#dd4f2b", "#ffb58c"],
  Mirabelle: ["#8a4a06", "#eda224", "#ffe195"],
  Baptiste: ["#16245f", "#4467c9", "#b5cbff"],
} as const;
type Name = keyof typeof VOICES;
/** Un genre de phrase, une fleur. */
const KINDS = {
  dahlia: ["Dahlia", "une décision", "les décisions"],
  anemone: ["Anémone", "une idée", "les idées"],
  poppy: ["Coquelicot", "une question", "les questions"],
  cornflower: ["Bleuet", "un doute", "les doutes"],
  sunflower: ["Tournesol", "un chiffre", "les chiffres"],
  daisy: ["Marguerite", "un merci", "les mercis"],
} as const;
type Kind = keyof typeof KINDS;
interface Passage {
  at: string;
  who: Name;
  kind: Kind;
  long: number;
  text: string;
}
const MEETING: readonly Passage[] = [
  { at: "0:42", who: "Ada", kind: "poppy", long: 9, text: "Qu’est-ce que les gens doivent raconter en sortant du musée\u00a0?" },
  { at: "1:10", who: "Léonce", kind: "anemone", long: 14, text: "Qu’ils ont touché quelque chose. Dans un musée, on ne touche jamais rien." },
  { at: "2:31", who: "Ada", kind: "cornflower", long: 7, text: "Les tissus anciens ne vont pas aimer." },
  { at: "2:44", who: "Mirabelle", kind: "anemone", long: 17, text: "Alors on en fait tisser des neufs, à l’identique. Ceux-là, on les laisse s’user, et on les expose usés." },
  { at: "5:02", who: "Baptiste", kind: "sunflower", long: 11, text: "J’ai compté avec ma tante\u00a0: un mètre, c’est onze jours de métier." },
  { at: "7:15", who: "Léonce", kind: "daisy", long: 5, text: "Merci à ta tante." },
  { at: "9:40", who: "Mirabelle", kind: "dahlia", long: 13, text: "On en commande douze. Si ça déborde, je le prends sur les affiches." },
  { at: "12:08", who: "Ada", kind: "poppy", long: 10, text: "Et ceux qui ne voient pas\u00a0? C’est pour eux d’abord, cette salle." },
  { at: "12:21", who: "Baptiste", kind: "anemone", long: 12, text: "Dans ce cas les étiquettes aussi se touchent. En relief, à hauteur de main." },
  { at: "18:55", who: "Léonce", kind: "cornflower", long: 6, text: "Il nous reste six semaines." },
  { at: "19:05", who: "Ada", kind: "dahlia", long: 15, text: "On ouvre avec trois salles au lieu de cinq. Les deux autres attendront le printemps." },
  { at: "24:30", who: "Mirabelle", kind: "daisy", long: 6, text: "C’est la meilleure réunion depuis novembre, merci à tous." },
];
const spell = (s: number) => (s < 60 ? `${s} secondes` : `${Math.floor(s / 60)}\u00a0min ${String(s % 60).padStart(2, "0")}`);

// --- Les fleurs --------------------------------------------------------------
type Pen = CanvasRenderingContext2D;
type Tints = readonly [string, string, string];
/** Un pétale, du cœur vers le haut. `sharp` : du bout rond (0) au bout pointu (1). */
function petal(c: Pen, long: number, wide: number, sharp: number, [deep, body, pale]: Tints, veins = 0) {
  const [px, py] = [wide * (1 - 0.85 * sharp), -long * (1.03 - 0.22 * sharp)];
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(wide * 0.75, -long * 0.3, px, py, 0, -long);
  c.bezierCurveTo(-px, py, -wide * 0.75, -long * 0.3, 0, 0);
  const paint = c.createLinearGradient(0, 0, 0, -long);
  paint.addColorStop(0.08, deep);
  paint.addColorStop(0.5, body);
  paint.addColorStop(1, pale);
  c.fillStyle = paint;
  c.fill();
  c.strokeStyle = deep;
  c.globalAlpha = 0.34;
  c.lineWidth = 0.012;
  c.stroke();
  for (let i = 0; i < veins; i++) {
    const side = (i / (veins - 1 || 1) - 0.5) * 1.3;
    c.beginPath();
    c.moveTo(0, -long * 0.2);
    c.quadraticCurveTo(side * wide * 0.7, -long * 0.5, side * wide * 0.6, -long * (0.88 - Math.abs(side) * 0.12));
    c.stroke();
  }
  c.globalAlpha = 1;
}
const crown = (c: Pen, many: number, turn: number, draw: (i: number) => void) => {
  for (let i = 0; i < many; i++) {
    c.save();
    c.rotate((i / many) * 2 * Math.PI + turn);
    draw(i);
    c.restore();
  }
};
const dot = (c: Pen, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
/** Les graines suivent l'angle d'or : aucune n'est cachée par la précédente. */
const seeds = (c: Pen, many: number, r: number, colors: readonly string[]) => {
  dot(c, 0, 0, r * 1.06, colors[0] ?? "");
  for (let i = 0; i < many; i++) dot(c, Math.cos(i * GOLDEN) * r * Math.sqrt(i / many), Math.sin(i * GOLDEN) * r * Math.sqrt(i / many), (r * 0.82) / Math.sqrt(many), colors[1 + (i % (colors.length - 1))] ?? "");
};
/** Chaque fleur est vue de face, dans un cercle de rayon un. */
const FLOWERS: Record<Kind, (c: Pen, tints: Tints) => void> = {
  dahlia(c, tints) {
    for (let i = 96; i > 0; i--) {
      const t = i / 96;
      c.save();
      c.rotate(i * GOLDEN);
      petal(c, 0.2 + 0.8 * t ** 0.62, 0.1 + 0.1 * t, 0.62, t > 0.3 ? tints : [tints[0], tints[0], tints[1]]);
      c.restore();
    }
  },
  anemone(c, tints) {
    crown(c, 7, 0.2, (i) => petal(c, 0.96 + dice(i) * 0.04, 0.47, 0.05, tints, 5));
    crown(c, 6, 0.62, (i) => petal(c, 0.8 + dice(i + 9) * 0.05, 0.42, 0.05, tints, 5));
    const halo = c.createRadialGradient(0, 0, 0.12, 0, 0, 0.42);
    halo.addColorStop(0.3, "#fff8ec");
    halo.addColorStop(1, "#fff8ec00");
    dot(c, 0, 0, 0.42, "#0000");
    c.fillStyle = halo;
    c.fill();
    for (let i = 0; i < 46; i++) dot(c, Math.cos(i * 0.1366) * (0.23 + dice(i) * 0.1), Math.sin(i * 0.1366) * (0.23 + dice(i) * 0.1), 0.017, "#1d1230");
    seeds(c, 40, 0.15, ["#1d1230", "#3d2a63", "#120a20"]);
  },
  poppy(c, [deep, body, pale]) {
    // Deux pétales derrière, deux devant, froissés comme du papier de soie.
    [0.35, 3.45, 1.95, 5.1].forEach((turn, k) => {
      c.save();
      c.rotate(turn);
      const edge = (more: number) => {
        c.beginPath();
        c.moveTo(0, 0);
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60 - 0.5) * 2.5;
          const r = (k < 2 ? 0.98 : 0.9) * (1 - 0.2 * Math.abs(i / 30 - 1) ** 3.2) + 0.022 * Math.sin(i * 0.9 + k * 3) + 0.016 * Math.sin(i * 2.3 + k) + more;
          c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
        }
        c.closePath();
      };
      c.fillStyle = deep;
      c.globalAlpha = 0.28;
      edge(0.035);
      c.fill();
      c.globalAlpha = 1;
      const paint = c.createRadialGradient(0, -0.35, 0.05, 0, -0.35, 0.86);
      for (const [at, color] of [[0, body], [0.45, body], [0.8, pale], [1, body]] as const) paint.addColorStop(at, color);
      c.fillStyle = paint;
      edge(0);
      c.fill();
      c.strokeStyle = deep;
      c.lineWidth = 0.012;
      c.globalAlpha = 0.55;
      c.stroke();
      c.globalAlpha = 0.22;
      for (let i = -8; i < 9; i++) { const [a, r] = [i * 0.14, 0.8 - Math.abs(i) * 0.02 - dice(i + 20 + k * 40) * 0.16]; c.beginPath(); c.moveTo(Math.sin(a) * 0.2, -Math.cos(a) * 0.2); c.quadraticCurveTo(Math.sin(a * 0.7) * 0.5, -Math.cos(a * 0.7) * 0.5, Math.sin(a) * r, -Math.cos(a) * r); c.stroke(); }
      const blot = c.createRadialGradient(0, -0.2, 0.04, 0, -0.2, 0.26);
      blot.addColorStop(0.5, "#1d1230");
      blot.addColorStop(1, "#1d123000");
      c.globalAlpha = 0.92;
      dot(c, 0, -0.2, 0.26, "#0000");
      c.fillStyle = blot;
      c.fill();
      c.restore();
    });
    c.lineWidth = 0.012;
    for (let i = 0; i < 64; i++) {
      const [a, r] = [i * GOLDEN, 0.21 + dice(i) * 0.13];
      c.strokeStyle = "#4b3a68";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      c.stroke();
      dot(c, Math.cos(a) * r, Math.sin(a) * r, 0.021, i % 4 ? "#120a20" : "#7d6aa8");
    }
    dot(c, 0, 0, 0.13, "#8fae6a");
    c.strokeStyle = "#3c5230";
    c.lineWidth = 0.02;
    crown(c, 9, 0, () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.118); c.stroke(); });
  },
  cornflower(c, tints) {
    const floret = (long: number) => {
      c.beginPath();
      for (const [x, y] of [[0, 0], [-0.05, -0.4], [-0.29, -0.86], [-0.16, -0.8], [-0.13, -1], [-0.03, -0.82], [0.05, -1.03], [0.11, -0.82], [0.24, -0.96], [0.24, -0.8], [0.32, -0.8], [0.05, -0.4]] as const) c.lineTo(x * long, y * long);
      c.closePath();
      const paint = c.createLinearGradient(0, 0, 0, -long);
      tints.forEach((color, i) => paint.addColorStop(0.25 + i * 0.36, color));
      c.fillStyle = paint;
      c.fill();
      c.strokeStyle = tints[0];
      c.lineWidth = 0.009;
      c.stroke();
    };
    crown(c, 11, 0, (i) => floret(0.94 + dice(i) * 0.06));
    crown(c, 9, 0.3, (i) => floret(0.66 + dice(i + 20) * 0.08));
    c.lineCap = "round";
    crown(c, 30, 0, (i) => { const r = 0.2 + dice(i + 40) * 0.16; c.strokeStyle = tints[0]; c.lineWidth = 0.034; c.beginPath(); c.moveTo(0, -0.03); c.lineTo(0, -r); c.stroke(); dot(c, 0, -r, 0.024, "#fff8ec"); });
  },
  sunflower(c, tints) {
    crown(c, 21, 0, (i) => petal(c, 0.95 + dice(i) * 0.05, 0.16, 0.85, tints, 2));
    crown(c, 21, 0.15, (i) => petal(c, 0.8 + dice(i + 30) * 0.06, 0.15, 0.85, tints, 2));
    seeds(c, 260, 0.45, ["#2a1408", "#6d3b17", "#40210d", "#8a5526"]);
  },
  daisy(c, tints) {
    const soft: Tints = [tints[1], "#fff8ec", "#ffffff"];
    crown(c, 21, 0, (i) => petal(c, 0.94 + dice(i) * 0.06, 0.125, 0.1, soft, 2));
    crown(c, 13, 0.1, (i) => petal(c, 0.8 + dice(i + 30) * 0.06, 0.12, 0.1, soft, 2));
    seeds(c, 120, 0.27, [tints[1], tints[2], "#ffd45c", "#f2b02c"]);
  },
};
/** Une fleur se dessine une fois, à la bonne taille ; ensuite on ne fait plus que la poser. */
function pressFlower(kind: Kind, who: Name, r: number) {
  const size = Math.ceil(r * 2.3);
  const sheet = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const c = sheet.getContext("2d");
  if (!c) return sheet;
  c.translate(size / 2, size / 2);
  c.scale(r, r);
  c.lineJoin = "round";
  FLOWERS[kind](c, VOICES[who]);
  return sheet;
}

interface Bloom {
  x: number;
  y: number;
  r: number;
  /** De 0, en bouton, à 1, ouverte. */
  open: number;
}
function Bouquet({ picked }: { picked: readonly number[] }) {
  const host = useRef<HTMLDivElement>(null);
  const blooms = useRef(new Map<number, Bloom>());
  const sheets = useRef(new Map<string, HTMLCanvasElement>());
  /** Un gros bouquet serre ses fleurs : douze doivent tenir là où sept s'étalent. */
  const snug = useRef(1);
  const total = picked.reduce((sum, id) => sum + (MEETING[id]?.long ?? 0), 0);
  useDrawing(host, (c, { width, height, time, delta, still }) => {
    const [unit, all] = [Math.min(width / 560, height / 720), blooms.current];
    const [mx, my, knot] = [width / 2, height * 0.37, { x: width / 2, y: height * 0.79 }];
    const first = !all.size && time < 1;
    /** Le rayon suit la place du moment : un téléphone que l'on tourne rapetisse aussi les fleurs déjà là. */
    const reach = (id: number) => (34 + Math.sqrt(MEETING[id]?.long ?? 1) * 15.5) * unit;
    for (const id of picked) if (!all.has(id)) all.set(id, { x: mx + (dice(id) - 0.5) * 260 * unit, y: first || still ? my + (dice(id + 7) - 0.5) * 260 * unit : knot.y, r: reach(id), open: first || still ? 1 : 0 });
    let moving = 0;
    snug.current += (Math.min(1, Math.sqrt(7.5 / Math.max(1, picked.length))) - snug.current) * (first || still ? 1 : 1 - Math.exp(-delta * 4.5));
    const size = (one: Bloom) => one.r * one.open * snug.current;
    for (const [id, one] of all) {
      one.r = reach(id);
      const goal = picked.includes(id) ? 1 : 0;
      const step = still ? goal - one.open : (goal - one.open) * (1 - Math.exp(-delta * 4.5));
      one.open += step;
      moving += Math.abs(step);
      if (!goal && one.open < 0.02) all.delete(id);
    }
    // Un vrai rangement de cercles : tout le monde tire vers le milieu, personne n'écrase son voisin.
    const list = [...all.values()];
    const was = list.map(({ x, y }) => [x, y] as const);
    for (let turn = 0; turn < (first || still ? 500 : 8); turn++) {
      for (const one of list) {
        const [px, py] = [(mx - one.x) * 0.028, (my - one.y) * 0.04];
        one.x += px;
        one.y += py;
      }
      for (const a of list) for (const b of list) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const [far, need] = [Math.hypot(dx, dy) || 1, (size(a) + size(b)) * 0.87];
        if (a === b || far >= need) continue;
        const push = ((need - far) / far) * 0.25;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
      // Personne ne sort du papier, ni ne descend dans le nœud.
      for (const one of list) {
        const r = size(one) * 1.03;
        one.x = Math.min(width - r, Math.max(r, one.x));
        one.y = Math.min(knot.y - r - 30 * unit, Math.max(r, one.y));
      }
    }
    moving += list.reduce((sum, { x, y }, i) => sum + Math.hypot(x - (was[i]?.[0] ?? x), y - (was[i]?.[1] ?? y)), 0) / 400;
    c.clearRect(0, 0, width, height);
    c.lineCap = "round";
    const edge = Math.max(90 * unit, ...list.map((one) => Math.hypot(one.x - mx, one.y - my) + size(one)));
    // Les feuilles, tout autour, puis les brins de gypsophile qui dépassent.
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + (i / 25 - 0.5) * 4.7;
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      const [x, y] = [mx + cos * edge * 0.62, my + sin * edge * 0.62];
      // Un brin trop long pour le papier est raccourci, il n'est pas coupé.
      const lean = a + (dice(i + 5) - 0.5) * 0.5;
      const [right, down] = [Math.cos(lean), Math.sin(lean)];
      const room = Math.max(0, Math.min((right < 0 ? x : width - x) / Math.max(0.01, Math.abs(right)), (down < 0 ? y : height - y) / Math.max(0.01, Math.abs(down))) - 12 * unit);
      const long = Math.min((96 + dice(i) * 66) * unit + edge * 0.42, room);
      c.strokeStyle = "#54704a";
      c.lineWidth = 2.4 * unit;
      c.beginPath();
      c.moveTo(knot.x, knot.y);
      c.quadraticCurveTo(mx + cos * edge * 0.2, my + edge * 0.7, x, y);
      c.stroke();
      c.save();
      c.translate(x, y);
      c.rotate(lean + Math.PI / 2);
      if (i % 3 === 1) {
        const fit = Math.min(1, room / (edge * 0.38 + 96 * unit));
        c.scale(fit, fit);
        for (let k = 0; k < 9; k++) {
          const [bx, by] = [(dice(i * 9 + k) - 0.5) * 62 * unit, -edge * 0.38 - (30 + dice(i * 9 + k + 4) * 62) * unit];
          c.strokeStyle = "#7d9468";
          c.lineWidth = 1.3 * unit;
          c.beginPath();
          c.moveTo(0, -edge * 0.2);
          c.quadraticCurveTo(0, by * 0.8, bx, by);
          c.stroke();
          dot(c, bx, by, (3.6 + dice(k) * 2.6) * unit, k % 3 ? "#ffffff" : "#f1dfe6");
        }
      } else {
        c.scale(unit, unit);
        const green: Tints = i % 2 ? ["#24422f", "#4a7050", "#8fae82"] : ["#3b5426", "#6d8a48", "#b4c98a"];
        petal(c, long / unit, Math.min(25 + dice(i) * 12, (long / unit) * 0.21), 0.7, green);
        c.strokeStyle = green[2];
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, (-long / unit) * 0.9);
        c.stroke();
      }
      c.restore();
    }
    // Les tiges se croisent dans le nœud et ressortent de l'autre côté.
    for (const [id, one] of all) {
      c.strokeStyle = id % 2 ? "#55743f" : "#3f5f38";
      c.lineWidth = 6.5 * unit;
      c.beginPath();
      c.moveTo(one.x, one.y);
      c.bezierCurveTo(one.x * 0.75 + mx * 0.25, one.y + (knot.y - one.y) * 0.5, knot.x + (one.x - mx) * 0.12, knot.y - 60 * unit, knot.x + (one.x - mx) * 0.05, knot.y);
      c.lineTo(knot.x - (one.x - mx) * 0.32, height * (0.965 - dice(id) * 0.03));
      c.stroke();
    }
    c.shadowColor = "rgb(44 23 48 / 0.42)";
    if (sheets.current.size > 40) sheets.current.clear();
    for (const [id, one] of [...all].sort((a, b) => b[1].r - a[1].r)) {
      const said = MEETING[id];
      if (!said) continue;
      const key = `${id}-${Math.round(one.r)}`;
      const sheet = sheets.current.get(key) ?? pressFlower(said.kind, said.who, one.r);
      sheets.current.set(key, sheet);
      c.save();
      c.translate(one.x, one.y);
      c.rotate(dice(id) * 6 + (1 - one.open) * 2);
      c.scale(one.open * snug.current, one.open * snug.current);
      c.shadowBlur = 20 * unit;
      c.shadowOffsetY = 8 * unit;
      c.drawImage(sheet, -sheet.width / 2, -sheet.height / 2);
      c.restore();
    }
    c.shadowColor = "transparent";
    // Le ruban : deux boucles, deux pans, et la bande qui porte la durée.
    c.save();
    c.translate(knot.x, knot.y);
    c.scale(unit, unit);
    for (const way of [1, -1]) {
      for (const [d, color] of [["M0 6C30 26 44 66 74 104L52 108L42 122C22 86 8 48 -4 14Z", "#47204a"], ["M0 0C30 -44 104 -50 112 -14C118 18 50 26 0 8Z", "#7b3f7e"], ["M8 0C36 -26 84 -30 92 -12C96 6 48 14 8 5Z", "#3b183d"]] as const) {
        c.save();
        c.scale(way, 1);
        c.fillStyle = color;
        c.fill(new Path2D(d));
        c.restore();
      }
    }
    c.restore();
    return moving > 0.0008 || time < 0.4;
  });
  return (
    <div className="relative max-sm:-mx-5">
      <div ref={host} aria-hidden className="relative h-[34rem] sm:h-[44rem] lg:h-[min(46rem,calc(100svh-7rem))]" />
      <p role="status" className="absolute start-1/2 top-[79%] w-max -translate-x-1/2 -translate-y-1/2 bg-(--tint) px-5 py-2 text-[1.375rem] leading-none font-medium text-(--on-tint) italic">{picked.length ? spell(total) : "Rien encore"}</p>
    </div>
  );
}

function Garden({ picked, own, onPick, onMove }: { picked: readonly number[]; own: boolean; onPick: (id: number) => void; onMove: (at: number, by: 1 | -1) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const total = picked.reduce((sum, id) => sum + (MEETING[id]?.long ?? 0), 0);
  useTour(host, own ? [] : [[2600, () => onPick(7)], [2100, () => onPick(4)], [2100, () => onPick(11)], [2600, () => onPick(2)], [2400, () => onPick(2)]], 0.15);
  return (
    <section data-part="hero" className="px-5 pt-8 pb-16 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[88rem]">
        <div className="grid items-end gap-x-14 gap-y-7 lg:grid-cols-[1.35fr_1fr]">
          <h1 className="font-(family-name:--display) text-[clamp(3.75rem,10vw,9.75rem)] leading-[0.91] font-(--title-weight) tracking-[-0.055em]"><span className="block">D’une heure, </span><span className="block ps-[2em]">gardez </span><span className="block">les fleurs</span></h1>
          <div className="lg:pb-3">
            <Lead className="text-[1.375rem]! leading-snug! text-(--ink)!">Florilège relit la réunion avec vous. Touchez une phrase, elle rejoint le bouquet. Le bouquet est un montage&nbsp;: il s’écoute, il se range, il s’envoie à ceux qui n’étaient pas là.</Lead>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><Go href="#debut" className="text-[1.125rem]!">Relire une réunion</Go><Go kind="bare" href="#fonctions" className="text-[1.125rem]!">Comment on cueille</Go></p>
          </div>
        </div>
        <div ref={host} data-part="demo" id="demo" className="mt-12 grid scroll-mt-6 grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div>
            <p className="border-t-2 border-(--ink) pt-3 text-[1.125rem] text-(--soft) italic">Comité du musée du Fil, mardi, 47 minutes. Quatre voix, douze passages.</p>
            <ol className="mt-3">
              {MEETING.map(({ at, who, kind, long, text }, id) => {
                const on = picked.includes(id);
                return (
                  <li key={at}>
                    <button type="button" aria-pressed={on} onClick={() => onPick(id)} className={join(RING, "group grid w-full cursor-pointer gap-x-6 border-b border-(--line) py-3 text-start sm:grid-cols-[8.5rem_1fr]")}>
                      <span className="flex items-baseline justify-between gap-3 text-[1.0625rem] text-(--soft) sm:block"><i className="text-[1.1875rem] text-(--ink)">{who}</i><span className="tabular-nums sm:block">{at}, {long}&nbsp;s</span></span>
                      <span>
                        <span style={{ backgroundImage: `linear-gradient(${VOICES[who][2]}, ${VOICES[who][2]})`, backgroundSize: on ? "100% 0.42em" : "0% 0.42em" }} className="bg-no-repeat text-[1.5rem] leading-[1.28] transition-[background-size] duration-500 [background-position:0_88%] group-hover:text-(--tint) motion-reduce:transition-none sm:text-[1.6875rem]">{text}</span>
                        <span className="mt-0.5 block text-[1.0625rem] text-(--soft)">{KINDS[kind][0]}, {KINDS[kind][1]}{on ? ", dans le bouquet" : ""}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="max-lg:order-first lg:self-stretch"><div className="lg:sticky lg:top-4"><Bouquet picked={picked} /></div></div>
          <div className="lg:col-span-2">
            <h2 className="text-[1.5rem] leading-tight font-medium">{picked.length ? <>Le montage dure {spell(total)}, pour 47 minutes de réunion</> : "Rien à monter pour l’instant"}</h2>
            <ol className="mt-4 flex gap-1 overflow-x-auto pb-3 [scrollbar-width:thin]">
              {picked.map((id, at) => {
                const said = MEETING[id];
                return said && (
                  <li key={id} style={{ flexGrow: said.long, borderColor: VOICES[said.who][1] }} className="flex w-44 shrink-0 basis-44 flex-col border-t-8 bg-(--card) p-3">
                    <span className="line-clamp-3 text-[1.125rem] leading-tight">{said.text}</span>
                    <span className="mt-auto flex items-center gap-1 pt-3"><span className="me-auto text-(--soft) tabular-nums">{said.long}&nbsp;s</span>
                      <button type="button" disabled={!at} aria-label="Mettre ce passage plus tôt" onClick={() => onMove(at, -1)} className={join(RING, "size-11 cursor-pointer text-[1.5rem] disabled:opacity-25")}>‹</button>
                      <button type="button" disabled={at === picked.length - 1} aria-label="Mettre ce passage plus tard" onClick={() => onMove(at, 1)} className={join(RING, "size-11 cursor-pointer text-[1.5rem] disabled:opacity-25")}>›</button>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Une grande fleur, seule. */
function Portrait({ kind, who }: { kind: Kind; who: Name }) {
  const host = useRef<HTMLSpanElement>(null);
  useDrawing(host, (c, { width, height }) => {
    const sheet = pressFlower(kind, who, Math.min(width, height) * 0.47);
    c.clearRect(0, 0, width, height);
    c.translate(width / 2, height / 2);
    c.drawImage(sheet, -sheet.width / 2, -sheet.height / 2);
    c.setTransform(1, 0, 0, 1, 0, 0);
    return false;
  });
  return <span ref={host} aria-hidden className="relative block aspect-square w-full" />;
}
const FACES: readonly (readonly [Kind, Name])[] = [["dahlia", "Mirabelle"], ["anemone", "Baptiste"], ["poppy", "Léonce"], ["cornflower", "Baptiste"], ["sunflower", "Mirabelle"], ["daisy", "Ada"]];

export function FlorilegePage() {
  const [picked, setPicked] = useState<readonly number[]>([1, 3, 6, 8, 10]);
  const pick = (id: number) => setPicked((all) => (all.includes(id) ? all.filter((one) => one !== id) : [...all, id]));
  const move = (at: number, by: 1 | -1) => setPicked((all) => all.map((id, i) => (i === at ? (all[at + by] ?? id) : i === at + by ? (all[at] ?? id) : id)));
  /** Un bouquet composé à la main reste : la démonstration n'y touche plus. */
  const [own, setOwn] = useState(false);
  /** Toutes les phrases d'un genre, d'un coup ; les reprendre si elles y sont déjà. */
  const sweepKind = (kind: Kind) => {
    setOwn(true);
    const ids = MEETING.flatMap((said, id) => (said.kind === kind ? [id] : []));
    setPicked((all) => (ids.every((id) => all.includes(id)) ? all.filter((id) => !ids.includes(id)) : [...all, ...ids.filter((id) => !all.includes(id))]));
  };
  const mark = <svg viewBox="-12 -12 24 24" aria-hidden className="size-8">{[0, 1, 2, 3, 4, 5, 6].map((i) => <ellipse key={i} cy="-6.5" rx="3.6" ry="5" transform={`rotate(${(i * 360) / 7})`} fill="#a83a86" stroke="#faf6ea" strokeWidth="0.8" />)}<circle r="3" fill="#eda224" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-[1.125rem] text-balance">
      <NavIndex name="Florilège" mark={mark} links={[["La réunion", "#demo"], ["La cueillette", "#fonctions"], ["Les prix", "#tarifs"], ["Questions", "#questions"]]} notes={["Douze passages", "Du son au bouquet", "Trois lignes", "Et leurs réponses"]} act={["Relire une réunion", "#debut"]} />
      <main>
        <Garden picked={picked} own={own} onPick={pick} onMove={move} />
        <Part name="extra" tone="tint">
          <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-2">
            <Title>Chaque fleur dit de quoi il s’agit</Title>
            <Lead className="text-[1.25rem]!">Une forme par genre de phrase, une couleur par voix, une taille par durée. Touchez une fleur&nbsp;: toutes ses sœurs rejoignent le bouquet.</Lead>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {FACES.map(([kind, who]) => {
              const [name, , many] = KINDS[kind];
              const ids = MEETING.flatMap((said, id) => (said.kind === kind ? [id] : []));
              const on = ids.every((id) => picked.includes(id));
              return (
                <li key={kind}>
                  <button type="button" aria-pressed={on} onClick={() => sweepKind(kind)} className={join(RING, "group w-full cursor-pointer text-center")}>
                    <span className="mx-auto block w-full max-w-72 transition-[rotate,scale] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-hover:rotate-12 motion-reduce:transition-none"><Portrait kind={kind} who={who} /></span>
                    <span className="mt-4 block text-[1.75rem] leading-tight font-medium">{name}</span>
                    <span className="block text-(--soft)">{on ? "Au bouquet\u00a0: " : "Cueillir "}{many}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Part>
        <ProofLedger
          tone="card"
          title="Ce qu’ils ont gardé"
          heads={["Qui", "Sa cueillette", "Pour qui"]}
          rows={[
            ["Clinique des Trois Pommiers", "Une minute vingt sur deux heures de transmission\u00a0: les trois phrases à ne pas oublier.", "L’équipe de nuit"],
            ["Maison Lagarrigue", "Tous les doutes d’un trimestre, à la file. Onze minutes, très écoutées.", "La direction"],
            ["Collectif Ortie", "Le moment exact où tout le monde a ri.", "Eux-mêmes"],
            ["Lycée Alma-Reyes", "Les questions des élèves, sans les réponses.", "Les professeurs"],
          ]}
          note="Exemples inventés&nbsp;: ces maisons n’existent pas."
        />
        <Spec
          title="Du latin, fleur et choisir"
          lead="Flos, la fleur, et legere, cueillir. Les Grecs appelaient la même cueillette une anthologie."
          items={[
            { title: "Écouter", text: "Florilège s’assoit au fond de la réunion et le dit en arrivant. Une seule personne refuse, il ressort." },
            { title: "Écrire", text: "Chaque phrase garde sa voix, son heure et son silence. Les noms propres se corrigent une fois, partout." },
            { title: "Trier", text: "Décisions, idées, questions, doutes. Vous changez une fleur d’espèce si nous nous sommes trompés." },
            { title: "Nouer", text: "Le montage s’envoie par un lien. Ceux qui l’ouvrent entendent les passages, dans votre ordre, et rien d’autre." },
            { title: "Faner", text: "Une réunion s’efface au bout de quatre-vingt-dix jours. Les bouquets restent, jusqu’à ce que vous les jetiez." },
          ]}
        />
        <FaqStack
          tone="card"
          title="Quatre questions, sans bouquet"
          items={[
            ["Tout le monde sait que c’est enregistré\u00a0?", "Oui. Florilège s’annonce à voix haute et par écrit. Chacun peut l’arrêter, même un invité, et ce qui a été pris est effacé."],
            ["Un passage sorti de son contexte peut-il mentir\u00a0?", "Il peut. Chaque fleur garde donc sa tige\u00a0: un clic ramène à la minute d’avant et à celle d’après."],
            ["Qui relit nos réunions\u00a0?", "Vous. Aucun humain chez nous, et vos voix n’entraînent aucun modèle."],
            ["Et les réunions sans rien à garder\u00a0?", "Elles existent. Florilège le dit, et propose de ne pas refaire la même la semaine prochaine."],
          ]}
        />
        <PlanLines
          title="Au poids des heures"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Brin", text: "Trois heures relues par mois, quatre voix reconnues, autant de bouquets que vous voulez.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Botte", text: "Vingt-cinq heures, vingt voix, et vous choisissez quand les réunions s’effacent.", prices: ["12\u00a0€", "120\u00a0€"] },
            { name: "Gerbe", text: "Des heures sans compter, et quelqu’un qui vous répond en français.", prices: ["29\u00a0€", "290\u00a0€"] },
          ]}
          act="Relire une réunion"
          note="Pour toute l’équipe, pas par personne. À l’année, deux mois sont offerts."
        />
        <EndQuiet title="La prochaine réunion a sûrement une bonne phrase" act={["Aller la cueillir", "#demo"]} />
      </main>
      <FootColophon name="Florilège" mark={mark} links={[["La réunion", "#demo"], ["La cueillette", "#fonctions"], ["Les prix", "#tarifs"]]} note="Page de démonstration. Florilège, le musée, ses quatre voix, ses clients et ses prix sont imaginaires. L’origine du mot est vraie. Les fleurs, leur rangement et les durées sont calculés dans la page." />
    </div>
  );
}
