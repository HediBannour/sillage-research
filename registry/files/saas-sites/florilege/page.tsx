"use client";

import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/eb-garamond/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
function Drawer({ links, act, className }: Pick<NavProps, "links" | "act"> & { className?: string }) {
  return (
    <Menu className={className}>
      <summary className={join(RING, "flex size-11 cursor-pointer list-none items-center justify-center rounded-(--press) [&::-webkit-details-marker]:hidden")}>
        <span className="sr-only">Menu</span>
        <span aria-hidden className="grid w-5 gap-1.5">
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:translate-y-1 group-open:rotate-45" />
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:-translate-y-1 group-open:-rotate-45" />
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-60 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-(--line) bg-(--paper) px-5 pt-1 pb-5 text-(--ink) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={join(RING, "flex min-h-13 items-center border-b border-(--line) text-[1.125rem]")}>{label}</a>
        ))}
        <Go href={act[1]} className="mt-4 w-full">{act[0]}</Go>
      </div>
    </Menu>
  );
}

/** Une table des matières en haut de page : chaque entrée dit ce qu'elle contient. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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

/** L'achevé d'imprimer d'un livre : tout en un paragraphe. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
      </div>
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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
    let finger: PointerEvent | null = null;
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
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
