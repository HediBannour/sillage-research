"use client";

import { useEffect, useRef, useState } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useSeen, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#0a3336",
  card: "#10454a",
  ink: "#fdeef2",
  soft: "#a9cfcf",
  line: "#256066",
  tint: "#ff8fb0",
  onTint: "#3a0a1c",
  display: "'Unbounded Variable', Unbounded, sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  dark: true,
  round: 24,
  press: 999,
  weight: 640,
  track: -0.045,
  lead: 1.06,
  size: 2.875,
};

// --- Le scénario : six modules, de vraies commandes -----------------------------
interface Parcel {
  who: string;
  town: string;
  paid: boolean;
  goods: readonly string[];
}
const order = (who: string, town: string, paid: boolean, ...goods: string[]): Parcel => ({ who, town, paid, goods });
const ORDERS: readonly Parcel[] = [
  order("Lina", "Brest", true, "lampe", "abat-jour"), order("Marc", "Lyon", true, "tabouret"), order("Awa", "Brest", true, "vase", "bol", "plateau"), order("Idriss", "Metz", false, "miroir"),
  order("Jeanne", "Pau", true, "lampe"), order("Paul", "Lyon", true, "coussin", "plaid"), order("Solène", "Metz", true, "vase"), order("Yann", "Brest", false, "tabouret", "bol"),
  order("Nora", "Pau", true, "horloge", "cadre"), order("Hugo", "Nice", true, "bol", "bol", "plateau"), order("Inès", "Lyon", true, "miroir"), order("Lina", "Brest", true, "ampoule"),
];
type Crate = "town" | "who";
const MODULES: readonly { name: string; many: readonly [string, string]; hue: string; work: (all: readonly Parcel[], by: Crate) => readonly Parcel[] }[] = [
  { name: "Relever", many: ["commande", "commandes"], hue: "#ff8fb0", work: () => ORDERS },
  { name: "Trier", many: ["payée", "payées"], hue: "#ffd08a", work: (all) => all.filter((one) => one.paid) },
  { name: "Détailler", many: ["article", "articles"], hue: "#8fe3d2", work: (all) => all.flatMap((one) => one.goods.map((good) => ({ ...one, goods: [good] }))) },
  { name: "Regrouper", many: ["paquet", "paquets"], hue: "#cdbcff", work: (all, by) => [...all.reduce((boxes, one) => boxes.set(one[by], { ...one, goods: [...(boxes.get(one[by])?.goods ?? []), ...one.goods] }), new Map<string, Parcel>()).values()] },
  { name: "Étiqueter", many: ["étiquette", "étiquettes"], hue: "#fff0b8", work: (all) => all },
  { name: "Prévenir", many: ["message", "messages"], hue: "#ff9a76", work: (all) => all },
];
/** Un tour : chaque module reçoit ce que le précédent a rendu. Un module coupé ne reçoit rien, et ceux d'après non plus. */
function ride(on: readonly boolean[], by: Crate) {
  let load: readonly Parcel[] = ORDERS;
  const stop = on.indexOf(false);
  const reach = stop < 0 ? MODULES.length : stop;
  const gave = MODULES.map(({ work }, i) => (i < reach ? (load = work(load, by)) : []));
  return { reach, gave, out: gave.map((all) => all.length), last: load };
}

// --- La scène ------------------------------------------------------------------
const TURN = Math.PI * 2;
const HOP = 0.95;
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
let lamp: HTMLCanvasElement | null = null;
/** Le halo d'une ampoule, dessiné une fois puis recopié cent fois. */
function halo() {
  if (lamp) return lamp;
  lamp = document.createElement("canvas");
  lamp.width = lamp.height = 64;
  const c = lamp.getContext("2d");
  const glow = c?.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (!c || !glow) return lamp;
  for (const [at, tone] of [[0, "rgb(255 250 238)"], [0.12, "rgb(255 226 196 / 0.95)"], [0.3, "rgb(255 160 170 / 0.32)"], [1, "rgb(255 120 160 / 0)"]] as const) glow.addColorStop(at, tone);
  c.fillStyle = glow;
  c.fillRect(0, 0, 64, 64);
  return lamp;
}

function Carousel({ out, reach, run, onCount }: { out: readonly number[]; reach: number; run: number; onCount: (counts: readonly number[]) => void }) {
  const host = useRef<HTMLDivElement>(null);
  /** `from` : l'angle déjà parcouru. Relancer un tour en plein tour repart de là. */
  const s = useRef({ run, clock: 99, told: "", from: 0 });
  const seen = useSeen(host, 0.01);
  const goal = out.join();
  // Hors de l'écran, rien ne se dessine : les comptes vont droit au résultat.
  useEffect(() => {
    if (seen) return;
    s.current = { ...s.current, run, clock: 99, told: goal };
    onCount(goal.split(",").map(Number));
  }, [seen, goal, run, onCount]);
  useDrawing(host, (c, { width: w, height: h, dpr, time, delta, still }) => {
    const turned = (clock: number) => TURN * smooth(clock / (reach * HOP + 0.8));
    if (s.current.run !== run) s.current = { ...s.current, run, from: s.current.from + turned(s.current.clock), clock: 0 };
    s.current.clock = still ? 99 : s.current.clock + delta;
    const clock = s.current.clock;
    const wide = w > 1000 * dpr;
    const unit = wide ? Math.min(h * 0.285, w * 0.205) : Math.min(w * 0.36, h * 0.33);
    const [cx, floor] = wide ? [w * 0.712, h * 0.712] : [w * 0.5, h * 0.85];
    const [eye, away] = [0.6, 3.1];
    const horizon = floor - eye * unit;
    const spin = time * 0.11 + 0.5 + s.current.from + turned(clock);
    // Le paysage : la nuit, une lisière d'arbres, quelques lampions au loin.
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#0a3336");
    sky.addColorStop(1, "#1b6264");
    c.fillStyle = sky;
    c.fillRect(0, 0, w, horizon + 1);
    c.fillStyle = "#0b3a3d";
    for (let i = 0; i < 46; i++) {
      const far = Math.sin(i * 91.7) * 0.5 + 0.5;
      c.beginPath();
      c.ellipse((i / 45) * w, horizon, w * 0.034, unit * (0.08 + far * 0.2), 0, Math.PI, 0);
      c.fill();
    }
    const soil = c.createLinearGradient(0, horizon, 0, h);
    soil.addColorStop(0, "#0c4245");
    soil.addColorStop(1, "#0a3336");
    c.fillStyle = soil;
    c.fillRect(0, horizon, w, h - horizon);

    const at = (r: number, a: number, y: number, flip: number): readonly [number, number, number] => {
      const k = away / (away - r * Math.cos(a));
      return [cx + r * Math.sin(a) * k * unit, horizon - (y * flip - eye) * k * unit, k];
    };
    const shape = (fill: string | CanvasGradient, points: readonly (readonly [number, number, number])[]) => {
      c.fillStyle = fill;
      c.beginPath();
      points.forEach(([x, y]) => c.lineTo(x, y));
      c.fill();
    };
    const circle = (r: number, y: number, flip: number) => Array.from({ length: 48 }, (_, i) => at(r, (i / 48) * TURN, y, flip));
    const bulb = (r: number, a: number, y: number, flip: number, size: number, i: number) => {
      const [x, v, k] = at(r, a, y, flip);
      const side = size * k * unit * (0.8 + 0.35 * Math.sin(time * 5 + i * 2.1));
      c.drawImage(halo(), x - side, v - side, side * 2, side * 2);
    };
    const N = 24;
    const facing = (a: number) => Math.cos(a) > 0;
    const cloth = (i: number, dim: number) => (i % 2 ? `rgb(${255 * dim} ${143 * dim} ${176 * dim})` : `rgb(${255 * dim} ${240 * dim} ${229 * dim})`);

    const gondola = (i: number, flip: number) => {
      const a = spin + (i / MODULES.length) * TURN;
      const bob = 0.07 * Math.sin(spin * 3 + i * 1.7);
      const [x, y, k] = at(0.8, a, 0.52 + bob, flip);
      const [, top] = at(0.8, a, 1.42, flip);
      const [, low] = at(0.8, a, 0.1, flip);
      const lit = i < reach;
      const size = 0.195 * unit * k;
      c.strokeStyle = "#e8b98a";
      c.lineWidth = 0.022 * unit * k;
      c.beginPath();
      c.moveTo(x, top);
      c.lineTo(x, low);
      c.stroke();
      c.save();
      c.translate(x, y);
      c.scale(size, size * flip);
      // Le dais, ses montants, puis la coque.
      c.fillStyle = lit ? (MODULES[i]?.hue ?? "#fff") : "#46686b";
      c.beginPath();
      c.moveTo(-1.02, -1.02);
      c.quadraticCurveTo(-0.55, -1.75, 0, -1.8);
      c.quadraticCurveTo(0.55, -1.75, 1.02, -1.02);
      for (let n = 0; n < 5; n++) c.quadraticCurveTo(1.02 - (n + 0.5) * 0.408, -0.78, 1.02 - (n + 1) * 0.408, -1.02);
      c.fill();
      c.fillStyle = lit ? "#ffe9c4" : "#2b4f52";
      c.beginPath();
      c.ellipse(0, 0, 0.98, 0.24, 0, 0, TURN);
      c.fill();
      c.strokeStyle = lit ? "#fff4e2" : "#5d7f82";
      c.lineWidth = 0.09;
      c.beginPath();
      c.moveTo(-0.86, -1);
      c.lineTo(-0.86, 0);
      c.moveTo(0.86, -1);
      c.lineTo(0.86, 0);
      c.stroke();
      c.fillStyle = lit ? (MODULES[i]?.hue ?? "#fff") : "#46686b";
      c.beginPath();
      c.moveTo(-1.08, 0);
      c.bezierCurveTo(-1.08, 0.95, -0.55, 1.3, 0, 1.3);
      c.bezierCurveTo(0.55, 1.3, 1.08, 0.95, 1.08, 0);
      c.bezierCurveTo(0.6, 0.3, -0.6, 0.3, -1.08, 0);
      c.fill();
      if (flip > 0) {
        c.fillStyle = lit ? "#3a0a1c" : "#a9cfcf";
        c.font = "800 0.72px 'Unbounded Variable', Unbounded, sans-serif";
        c.textAlign = "center";
        c.fillText(String(counts[i] ?? 0), 0, 0.92);
      }
      c.restore();
      if (lit) {
        c.globalCompositeOperation = "lighter";
        const glow = size * 2.1;
        c.globalAlpha *= 0.36;
        c.drawImage(halo(), x - glow, y - glow * 1.2, glow * 2, glow * 2);
        c.globalAlpha /= 0.36;
        c.globalCompositeOperation = "source-over";
      }
    };

    const merry = (flip: number) => {
      // Le dessous du chapiteau, puis le lambrequin du fond, vu de l'intérieur.
      const [mx, my] = at(0, 0, 1.44, flip);
      const roof = c.createRadialGradient(mx, my, 0, mx, my, unit * 1.3);
      roof.addColorStop(0, "#ffb9a6");
      roof.addColorStop(0.45, "#a34f69");
      roof.addColorStop(1, "#3f3248");
      shape(roof, circle(1.17, 1.44, flip));
      c.strokeStyle = "rgb(255 220 205 / 0.35)";
      c.lineWidth = 0.012 * unit;
      for (let i = 0; i < N / 2; i++) {
        const [x, y] = at(1.17, spin + (i / (N / 2)) * TURN, 1.44, flip);
        c.beginPath();
        c.moveTo(mx, my);
        c.lineTo(x, y);
        c.stroke();
      }
      const valance = (i: number, dim: number) => {
        const [a, b] = [spin + (i / N) * TURN, spin + ((i + 1) / N) * TURN];
        const points = [at(1.17, a, 1.47, flip), at(1.17, b, 1.47, flip), at(1.17, b, 1.31, flip)];
        const [mid, end] = [at(1.17, (a + b) / 2, 1.17, flip), at(1.17, a, 1.31, flip)];
        c.fillStyle = cloth(i + 1, dim);
        c.beginPath();
        points.forEach(([x, y]) => c.lineTo(x, y));
        c.quadraticCurveTo(mid[0], mid[1], end[0], end[1]);
        c.fill();
      };
      for (let i = 0; i < N; i++) if (!facing(spin + ((i + 0.5) / N) * TURN)) valance(i, 0.42);
      // Le plancher : son chant, puis ses planches.
      for (let i = 0; i < N; i++) {
        const [a, b] = [spin + (i / N) * TURN, spin + ((i + 1) / N) * TURN];
        if (facing((a + b) / 2)) shape(cloth(i, 0.55 + 0.4 * Math.cos((a + b) / 2)), [at(1.1, a, 0.1, flip), at(1.1, b, 0.1, flip), at(1.1, b, -0.03, flip), at(1.1, a, -0.03, flip)]);
      }
      const [fx, fy] = at(0, 0, 0.1, flip);
      const deck = c.createRadialGradient(fx, fy, 0, fx, fy, unit * 1.2);
      deck.addColorStop(0, "#ffd3ae");
      deck.addColorStop(0.5, "#c9708a");
      deck.addColorStop(1, "#6f3450");
      shape(deck, circle(1.1, 0.1, flip));
      const order = MODULES.map((_, i) => i).sort((a, b) => Math.cos(spin + (a / MODULES.length) * TURN) - Math.cos(spin + (b / MODULES.length) * TURN));
      const back = order.filter((i) => !facing(spin + (i / MODULES.length) * TURN));
      back.forEach((i) => gondola(i, flip));
      // La colonne de miroirs.
      for (let i = 0; i < 12; i++) {
        const [a, b] = [spin + (i / 12) * TURN, spin + ((i + 1) / 12) * TURN];
        const face = Math.cos((a + b) / 2);
        if (face <= 0) continue;
        shape(i % 2 ? `rgb(${255 * (0.5 + face * 0.5)} ${226 * (0.5 + face * 0.5)} ${205 * (0.5 + face * 0.5)})` : `rgb(${240 * (0.5 + face * 0.5)} ${140 * (0.5 + face * 0.5)} ${165 * (0.5 + face * 0.5)})`, [at(0.3, a, 1.44, flip), at(0.3, b, 1.44, flip), at(0.3, b, 0.1, flip), at(0.3, a, 0.1, flip)]);
      }
      order.filter((i) => !back.includes(i)).forEach((i) => gondola(i, flip));
      const [ax, ay] = at(0, 0, 2.18, flip);
      for (let i = 0; i < N; i++) {
        const [p, q] = [at(1.17, spin + (i / N) * TURN, 1.46, flip), at(1.17, spin + ((i + 1) / N) * TURN, 1.46, flip)];
        if (((p[0] - ax) * (q[1] - ay) - (p[1] - ay) * (q[0] - ax)) * flip >= 0) continue;
        const slope = c.createLinearGradient((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ax, ay);
        slope.addColorStop(0, cloth(i, 1));
        slope.addColorStop(1, cloth(i, 0.5));
        shape(slope, [[ax, ay, 1], p, q]);
      }
      for (let i = 0; i < N; i++) if (facing(spin + ((i + 0.5) / N) * TURN)) valance(i, 0.98);
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < N; i++) {
        const a = spin + (i / N) * TURN;
        if (facing(a)) bulb(1.11, a, 0.04, flip, 0.045, i);
        bulb(1.18, a, 1.47, flip, facing(a) ? 0.075 : 0.04, i);
      }
      for (let i = 0; i < 9; i++) for (const a of [-0.5, 0.5]) bulb(0.31, a, 0.22 + i * 0.14, flip, 0.03, i);
      c.globalCompositeOperation = "source-over";
      if (flip < 0) return;
      const [, tip] = at(0, 0, 2.42, 1);
      const wave = Math.sin(time * 2.2) * 0.02 * unit;
      c.strokeStyle = "#e8b98a";
      c.lineWidth = 0.014 * unit;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(ax, tip);
      c.stroke();
      c.fillStyle = "#ff8fb0";
      c.beginPath();
      c.moveTo(ax, tip);
      c.quadraticCurveTo(ax + 0.12 * unit, tip + 0.02 * unit + wave, ax + 0.27 * unit, tip + 0.075 * unit);
      c.quadraticCurveTo(ax + 0.12 * unit, tip + 0.1 * unit - wave, ax, tip + 0.15 * unit);
      c.fill();
    };

    // Les paquets : combien sont déjà arrivés à chaque nacelle, à cet instant du tour.
    const lands = (i: number, j: number, many: number) => i * HOP + (j / Math.max(1, many)) * 0.5 + 0.45;
    const counts = out.map((many, i) => (i < reach ? Array.from({ length: many }, (_, j) => lands(i, j, many)).filter((when) => when <= clock).length : 0));
    if (counts.join() !== s.current.told) {
      s.current.told = counts.join();
      onCount(counts);
    }

    c.save();
    c.globalAlpha = 0.3;
    merry(-1);
    c.restore();
    // Le sol boit le reflet, et garde une flaque de lumière.
    const drink = c.createLinearGradient(0, floor - unit * 0.1, 0, h);
    drink.addColorStop(0, "rgb(11 58 61 / 0)");
    drink.addColorStop(1, "#0a3336");
    c.fillStyle = drink;
    c.fillRect(0, horizon, w, h - horizon);
    c.save();
    c.translate(cx, floor);
    c.scale(1, 0.24);
    const pool = c.createRadialGradient(0, 0, unit * 0.4, 0, 0, unit * 2.4);
    pool.addColorStop(0, "rgb(255 150 170 / 0.5)");
    pool.addColorStop(1, "rgb(255 143 176 / 0)");
    c.fillStyle = pool;
    c.fillRect(-unit * 2.5, -unit * 2.5, unit * 5, unit * 5);
    c.restore();
    merry(1);
    for (let i = 0; i < reach; i++) {
      const many = out[i] ?? 0;
      for (let j = 0; j < many; j++) {
        const u = 1 - (lands(i, j, many) - clock) / 0.45;
        if (u <= 0 || u >= 1) continue;
        const [a, b] = [spin + ((i - 1) / MODULES.length) * TURN, spin + (i / MODULES.length) * TURN];
        const [x, y, k] = i ? at(0.8 + 0.3 * Math.sin(u * Math.PI), a + (b - a) * u, 0.6 + 0.5 * Math.sin(u * Math.PI), 1) : at(2.3 - 1.5 * u, b + (1 - u) * 0.6, 0.6 * u + 0.8 * Math.sin(u * Math.PI), 1);
        const side = 0.036 * unit * k;
        c.fillStyle = MODULES[i]?.hue ?? "#fff";
        c.fillRect(x - side, y - side, side * 2, side * 2);
        c.fillStyle = "#3a0a1c";
        c.fillRect(x - side * 0.22, y - side, side * 0.44, side * 2);
        c.globalCompositeOperation = "lighter";
        c.drawImage(halo(), x - side * 2.6, y - side * 2.6, side * 5.2, side * 5.2);
        c.globalCompositeOperation = "source-over";
      }
    }
    return true;
  });
  return <div ref={host} aria-hidden className="relative h-[24rem] sm:h-[30rem] lg:absolute lg:inset-0 lg:h-auto" />;
}

/** La même nacelle, au trait, pour les cartes. */
const Gondola = ({ hue, lit = true, children, className }: { hue: string; lit?: boolean; children?: string; className?: string }) => (
  <svg viewBox="-12 -20 24 34" aria-hidden className={className} style={{ color: lit ? hue : "#46686b" }}>
    <path d="M0-20V14" stroke="#e8b98a" strokeWidth="1" />
    <path d="M-9 -11V0M9 -11V0" stroke={lit ? "#fff4e2" : "#5d7f82"} strokeWidth="1" />
    <path d="M-11-11Q-6-18 0-18.5T11-11Q8.25-8.5 5.5-11 2.75-8.5 0-11-2.75-8.5-5.5-11-8.25-8.5-11-11ZM-11.5 0C-11.5 10-6 13.5 0 13.5S11.5 10 11.5 0C6 3-6 3-11.5 0Z" fill="currentColor" />
    {children && <text y="10" textAnchor="middle" fontSize="7" className="fill-(--on-tint) font-(family-name:--display) font-extrabold">{children}</text>}
  </svg>
);

const plural = new Intl.PluralRules("fr-FR");
function Fair() {
  const host = useRef<HTMLElement>(null);
  const [on, setOn] = useState<readonly boolean[]>(() => MODULES.map(() => true));
  const [by, setBy] = useState<Crate>("town");
  const [run, setRun] = useState(0);
  const { reach, out, last } = ride(on, by);
  const [counts, setCounts] = useState<readonly number[]>(out);
  const whole = reach === MODULES.length;
  const done = counts.join() === out.join();
  const flip = (i: number, now?: boolean) => setOn((all) => all.map((one, k) => (k === i ? (now ?? !one) : one)));
  const stuck = reach ? (out[reach - 1] ?? 0) : ORDERS.length;
  useTour(host, [
    [1200, () => setRun((n) => n + 1)],
    [8200, () => flip(3, false)],
    [900, () => setRun((n) => n + 1)],
    [4600, () => flip(3, true)],
    [900, () => setRun((n) => n + 1)],
  ], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden lg:grid lg:min-h-[max(100svh,55rem)] lg:grid-rows-[1fr_auto]">
      <div className="relative z-10 mx-auto w-full max-w-(--wide) px-5 pt-26 sm:px-8 lg:pt-36 xl:px-0">
        <h1 className="font-(family-name:--display) text-[clamp(2.75rem,5.2vw,4.75rem)] leading-[1.02] font-(--title-weight) tracking-[-0.06em]">Un tour,<br />et c’est livré</h1>
        <Lead className="mt-6 max-w-[27em]! lg:max-w-[min(27em,40vw)]!">Manège fait tourner le travail qui se répète. Chaque nacelle a une tâche, les commandes passent de l’une à l’autre, et tout le monde voit où elles en sont.</Lead>
        <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Monter mon manège</Go><Go kind="bare" href="#fonctions">Sous le chapiteau</Go></p>
      </div>
      <Carousel out={out} reach={reach} run={run} onCount={setCounts} />
      <div data-part="demo" id="demo" className="relative z-10 mx-auto w-full max-w-(--wide) scroll-mt-4 px-5 pb-8 sm:px-8 xl:px-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-4">
          <Act onClick={() => setRun(run + 1)}>Lancer un tour</Act>
          <p aria-live="polite" className="min-w-0 flex-1 basis-64 text-[1.0625rem] leading-snug">
            {!done ? "Le manège tourne…" : whole ? <><b className="font-semibold">{counts.reduce((sum, one) => sum + one, 0)} passages, {last.length} colis prêts&nbsp;: </b>{last.map((one) => `${one[by]} (${one.goods.length})`).join(", ")}.</> : <><b className="font-semibold">{stuck} {reach === 2 ? "commandes payées" : MODULES[Math.max(0, reach - 1)]?.many[1]} attendent devant «&nbsp;{MODULES[reach]?.name}&nbsp;».</b> Rouvrez-la, relancez un tour.</>}
          </p>
          <Choice className="rounded-full bg-(--paper) p-1" label="Regrouper les articles" options={[["town", "Un colis par ville"], ["who", "Un colis par client"]]} value={by} onChange={setBy} />
        </div>
        <ul className="grid gap-2.5 min-[22rem]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {MODULES.map(({ name, many, hue }, i) => {
            const lit = i < reach;
            const count = counts[i] ?? 0;
            return (
              <li key={name}>
                <button type="button" role="switch" aria-checked={on[i]} onClick={() => flip(i)} className={join(RING, "flex w-full cursor-pointer items-center gap-2 rounded-[18px] border p-2.5 text-start transition-colors duration-150 sm:gap-3 sm:p-3 lg:max-xl:gap-1.5 lg:max-xl:p-2", lit ? "border-(--line) bg-(--card) hover:border-(--ink)" : "border-dashed border-[#4d7f83] bg-(--paper)")}>
                  <Gondola hue={hue} lit={lit} className="h-13 shrink-0 lg:max-xl:h-11" />
                  <span className="min-w-0 leading-tight"><b className="block font-semibold">{name}</b><span className="mt-0.5 block text-[0.9375rem] text-(--soft) tabular-nums lg:max-xl:text-[0.875rem]">{!on[i] ? "Coupée" : lit ? `${count} ${many[plural.select(count) === "one" ? 0 : 1]}` : "À l’arrêt"}</span></span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// --- Le pompon -----------------------------------------------------------------
const degrees = (angle: number) => Math.round(Math.abs(angle) * (180 / Math.PI));
/** Un vrai pendule : la fréquence vient de la longueur du fil, la touffe traîne derrière lui. */
function Pompon() {
  const host = useRef<HTMLDivElement>(null);
  const swing = useRef({ angle: 0, speed: 0, reach: 0.9, still: false });
  const [game, setGame] = useState<"wait" | "play" | "won">("wait");
  const [misses, setMisses] = useState<readonly number[]>([]);
  const grace = 9 + misses.length * 4;
  useDrawing(host, (c, { width: w, height: h, delta, still }) => {
    const p = swing.current;
    p.still = still;
    const steps = 4;
    for (let i = 0; i < steps && !still; i++) {
      p.speed += (-(9.81 / 1.7) * Math.sin(p.angle) - (game === "play" ? 0 : 1.1) * p.speed) * (delta / steps);
      p.angle += p.speed * (delta / steps);
    }
    if (still) p.angle = 0;
    const long = h * 0.56;
    const r = Math.min(w, h) * 0.2;
    // Sur un écran étroit, la course se raccourcit : le pompon ne sort jamais du dessin.
    p.reach = Math.asin(Math.min(0.81, (w / 2 - r * 1.12) / long));
    const tilt = Math.PI / 2 - p.angle;
    const [x, y] = [w / 2 + Math.cos(tilt) * long, Math.sin(tilt) * long];
    c.lineCap = "round";
    // La zone où le bras arrive.
    c.fillStyle = "rgb(58 10 28 / 0.12)";
    c.beginPath();
    c.moveTo(w / 2, 0);
    c.arc(w / 2, 0, long + r * 1.5, Math.PI / 2 - (grace * Math.PI) / 180, Math.PI / 2 + (grace * Math.PI) / 180);
    c.fill();
    c.strokeStyle = "#3a0a1c";
    c.lineWidth = r * 0.07;
    c.beginPath();
    c.moveTo(w / 2, -4);
    c.lineTo(x, y);
    c.stroke();
    const [px, py] = game === "won" ? [w / 2, h * 0.72] : [x, y + r * 0.5];
    const size = game === "won" ? r * 1.5 : r;
    for (let i = 0; i < 520; i++) {
      const a = i * 2.39996;
      // Du bord vers le cœur : les brins du dessus sont plus courts et plus clairs.
      const deep = 1 - Math.floor(i / 104) / 5;
      const out = size * deep * (0.86 + 0.2 * Math.abs(Math.sin(i * 12.9)));
      const lag = game === "won" ? 0 : -p.speed * r * 0.13;
      c.strokeStyle = ["#6d0c32", "#8f1644", "#b01f56", "#cf356f", "#e65b8d"][Math.min(4, Math.floor(i / 104) + (i % 3 ? 0 : 1))] ?? "#b01f56";
      c.lineWidth = size * 0.075;
      c.beginPath();
      c.moveTo(px + Math.cos(a) * out * 0.2, py + Math.sin(a) * out * 0.2);
      c.quadraticCurveTo(px + Math.cos(a) * out * 0.7, py + Math.sin(a) * out * 0.7, px + Math.cos(a) * out + lag * deep, py + Math.sin(a) * out * 0.96 + size * 0.14 * deep);
      c.stroke();
    }
    return game === "play" || Math.abs(p.speed) > 0.01 || Math.abs(p.angle) > 0.01;
  });
  const press = () => {
    const p = swing.current;
    if (game !== "play") {
      p.angle = p.reach;
      p.speed = 0;
      setMisses([]);
      setGame("play");
    } else if (degrees(p.angle) <= grace) setGame("won");
    else setMisses([...misses, degrees(p.angle)]);
  };
  const last = misses.at(-1);
  return (
    <div className="grid content-start justify-items-center gap-5 text-center">
      <div ref={host} aria-hidden className="relative h-[23rem] w-full max-w-[32rem]" />
      <Act onClick={press}>{game === "play" ? "Attraper" : game === "won" ? "Encore un tour" : "Lancer le pompon"}</Act>
      <p aria-live="polite" className="min-h-14 max-w-sm text-[1.0625rem] leading-snug">{game === "won" ? "Attrapé. Le prochain tour est pour nous." : last !== undefined ? `Raté de ${last} degrés. Le forain a vu, il élargit un peu.` : game === "play" ? "Il passe devant vous à l’aller comme au retour. Visez le bas de sa course." : "Le forain tient la ficelle, il attend que vous soyez prêt."}</p>
    </div>
  );
}

const Trio = ({ load }: { load: readonly (readonly [number, number, boolean])[] }) => (
  <div className="flex items-end justify-around rounded-[18px] bg-(--paper) px-4 pt-3 pb-5">{load.map(([i, many, lit]) => <Gondola key={i} hue={MODULES[i]?.hue ?? "#fff"} lit={lit} className="h-28">{lit ? String(many) : undefined}</Gondola>)}</div>
);
/** Le cadran des départs : vingt-quatre lampions, allumés aux heures choisies. */
const Dialled = ({ hours }: { hours: readonly number[] }) => (
  <svg viewBox="0 0 200 128" aria-hidden className="h-36 w-full rounded-[18px] bg-(--paper)">
    {Array.from({ length: 24 }, (_, i) => { const a = Math.PI + (i / 23) * Math.PI; return <circle key={i} cx={100 + Math.cos(a) * 84} cy={106 + Math.sin(a) * 84} r={hours.includes(i) ? 6.5 : 3} fill={hours.includes(i) ? "#ffd08a" : "#3c6c70"} />; })}
    <text x="100" y="98" textAnchor="middle" fontSize="26" className="fill-(--ink) font-(family-name:--display) font-semibold">{hours.length} tours</text>
  </svg>
);

export function ManegePage() {
  const mark = <svg viewBox="0 0 32 32" aria-hidden className="size-8"><path d="M16 2v4M16 6L3 14.5h26z" fill="#ff8fb0" stroke="#ff8fb0" strokeWidth="2" strokeLinejoin="round" /><path d="M6 14v13M16 14v13M26 14v13M3 28h26" stroke="#fdeef2" strokeWidth="2.4" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Manège" mark={mark} links={[["Le tour", "#demo"], ["Sous le chapiteau", "#fonctions"], ["La caisse", "#tarifs"], ["Questions", "#questions"]]} act={["Monter mon manège", "#debut"]} />
      <main>
        <Fair />
        <Strip
          tone="card"
          title="Sous le chapiteau"
          items={[
            { title: "Chaque nacelle compte", text: "Douze commandes entrent, dix sont payées, dix-sept articles sortent. L’erreur se voit au nombre, avant de se voir au dépôt.", figure: <Trio load={[[0, 12, true], [1, 10, true], [2, 17, true]]} /> },
            { title: "On coupe, rien ne tombe", text: "Une nacelle fermée retient ce qui arrive. Vous la réparez, vous la rouvrez, la file reprend dans l’ordre.", figure: <Trio load={[[1, 10, true], [3, 0, false], [4, 0, false]]} /> },
            { title: "Il part à l’heure dite", text: "Toutes les heures, deux fois par jour, ou dès qu’une commande sonne. La nuit, il dort si vous le voulez.", figure: <Dialled hours={[8, 11, 14, 17]} /> },
            { title: "Quelqu’un garde la main", text: "Au-dessus d’un montant, le manège s’arrête et vous demande. Un oui, et les paquets repartent.", figure: <Trio load={[[4, 5, true], [5, 0, false]]} /> },
          ]}
        />
        <ProofVoice voice={{ text: "Avant, je recopiais les commandes le dimanche soir. Maintenant je regarde les nombres tourner, et je vais marcher.", who: "Nora Calvet", role: "céramiste, elle expédie dans quarante villes" }} note="Témoignage d’exemple&nbsp;: cette personne est imaginaire." />
        <Part name="extra" tone="tint" inner="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <Title>Qui attrape le pompon ne paie pas</Title>
            <Lead className="mt-6">Sur les manèges de France, un pompon passe au-dessus des têtes. L’enfant qui l’attrape gagne un tour. Nous faisons pareil&nbsp;: quand un tour échoue, le suivant est offert, sans formulaire et sans discuter.</Lead>
          </div>
          <Pompon />
        </Part>
        <PlanCards
          title="À la caisse"
          best={1}
          plans={[
            { name: "Le ticket", price: "0\u00a0€", per: "pour toujours", text: "Un manège, pour voir s’il vous fait gagner du temps.", points: ["Six nacelles", "Mille passages par mois", "Un départ par heure"], act: "Prendre un ticket" },
            { name: "Le carnet", price: "14\u00a0€", per: "par mois", text: "Pour une boutique ou une petite équipe.", points: ["Manèges sans limite", "Vingt mille passages par mois", "Départ dès que ça sonne"], act: "Prendre un carnet" },
            { name: "La fête", price: "49\u00a0€", per: "par mois", text: "Quand plusieurs personnes tiennent la caisse.", points: ["Cent mille passages par mois", "Accord demandé avant de repartir", "Trace gardée un an"], act: "Ouvrir la fête" },
          ]}
          note="Un passage, c’est un paquet traité par une nacelle&nbsp;: exactement le nombre affiché après chaque tour, en haut de cette page."
        />
        <FaqOpen
          tone="card"
          title="Avant de monter"
          items={[
            ["Que se passe-t-il si une nacelle casse\u00a0?", "Celles d’avant ont fini leur travail, celles d’après attendent. Vous recevez un message avec le paquet fautif, ouvert à la bonne page."],
            ["Peut-on faire deux choses à la fois\u00a0?", "Oui. Une nacelle peut envoyer ses paquets dans deux directions, et chacune garde son compte."],
            ["Faut-il apprendre un langage\u00a0?", "Non. Chaque nacelle se règle par des menus. Pour les cas rares, une nacelle accepte quelques lignes de code."],
            ["Où passent les données\u00a0?", "Dans vos logiciels. Manège n’en garde que la trace, trente jours, ou un an avec La fête. Elle est chiffrée, et vous pouvez l’effacer plus tôt."],
          ]}
        />
        <EndBand tone="ink" title="Il reste une nacelle, montez" lead="Un quart d’heure, et vos commandes tournent." act={["Monter mon manège", "#haut"]} second={["Revoir le tour", "#demo"]} art={<div aria-hidden className="absolute end-0 -bottom-(--air) flex gap-10 max-lg:hidden">{[0, 3, 5].map((i, k) => <Gondola key={i} hue={MODULES[i]?.hue ?? "#fff"} className={join("[&>path:nth-child(2)]:stroke-[#e8b98a]", ["mb-24 h-60 max-xl:hidden", "mb-10 h-72", "mb-28 h-52"][k])} />)}</div>} />
      </main>
      <FootGiant name="Manège" letter={0.84} links={[["Le tour", "#demo"], ["Sous le chapiteau", "#fonctions"], ["La caisse", "#tarifs"]]} note="Page de démonstration. Manège, ses clients, ses commandes et ses tarifs sont imaginaires. Les nombres du tour sont vraiment comptés&nbsp;: douze commandes d’exemple passent par chaque nacelle, dans votre navigateur. Le pompon existe, demandez à un enfant." />
    </div>
  );
}
