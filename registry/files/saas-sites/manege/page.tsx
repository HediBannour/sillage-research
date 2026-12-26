"use client";

import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une dernière phrase, un bouton. Le bandeau porte l'accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
      {art}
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

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
function Strip({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} className="overflow-hidden">
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul tabIndex={0} aria-label={title} className={join(RING, "-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8")}>
        {items.map((item) => (
          <li key={item.title} className="flex w-[min(82vw,24rem)] shrink-0 snap-start flex-col rounded-(--round) border border-(--line) bg-(--card) p-6">
            <div className="mb-6 min-w-0">{item.figure}</div>
            <h3 className="mt-auto text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}

interface Plan {
  name: string;
  price: string;
  /** Ce qui suit le prix : « par mois », « pour toujours ». */
  per: string;
  text: string;
  points: readonly string[];
  act: string;
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Les offres côte à côte. Celle que l'on conseille est posée sur l'accent. */
function PlanCards({ title, lead, plans, best, tone, note }: PlanBlock & { plans: readonly Plan[]; best?: number }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className={join("mt-12 grid grid-cols-[minmax(0,1fr)] gap-5", plans.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {plans.map((plan, i) => (
          <li key={plan.name} style={i === best ? TONES.tint : undefined} className={join("flex flex-col rounded-(--round) border p-7", i === best ? "border-transparent" : "border-(--line) bg-(--card)")}>
            <h3 className="text-[1.125rem] font-semibold">{plan.name}</h3>
            <p className="mt-4 flex flex-wrap items-baseline gap-2"><span className="font-(family-name:--display) text-[2.75rem] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums min-[360px]:whitespace-nowrap">{plan.price}</span>{plan.per}</p>
            <p className="mt-4 leading-relaxed text-(--soft)">{plan.text}</p>
            <Points points={plan.points} className="mt-6 mb-8" />
            <Go href="#debut" kind={i === best ? "solid" : "line"} className="mt-auto">{plan.act}</Go>
          </li>
        ))}
      </ul>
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

/** Vrai tant qu'une part de l'élément est à l'écran. */
function useSeen(host: RefObject<Element | null>, part = 0.35): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: enough(el, part) });
    watch.observe(el);
    return () => watch.disconnect();
  }, [host, part]);
  return seen;
}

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

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
