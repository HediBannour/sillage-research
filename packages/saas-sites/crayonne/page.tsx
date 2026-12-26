"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Choice, Dial, Flip, Go, Key, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f4f4f1",
  ink: "#1b1b1d",
  soft: "#5a5a5e",
  line: "#dadad5",
  tint: "#1b1b1d",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 22,
  press: 12,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 4.5,
};
const [INK, RED, ORANGE, YELLOW, GREEN, BLUE, PLUM] = ["#1b1b1d", "#e0322f", "#f47b0a", "#ffc400", "#23994a", "#2563f0", "#8a2f7d"];
const PENCILS = [["noir", INK], ["rouge", RED], ["orange", ORANGE], ["jaune", YELLOW], ["vert", GREEN], ["bleu", BLUE], ["prune", PLUM]] as const;
type Dot = readonly [number, number];
const dice = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.3) * 43758.5;
  return s - Math.floor(s);
};

// --- Le tremblé --------------------------------------------------------------
type Tool = "pencil" | "line" | "arrow" | "box" | "round" | "eraser";
interface Mark {
  tool: Exclude<Tool, "eraser"> | "word";
  color: string;
  seed: number;
  /** Deux points pour une forme, plusieurs pour un tracé ou un polygone. */
  dots: readonly Dot[];
  fill?: string;
  word?: string;
  /** Fait partie du dessin de départ : ses points sont à l'échelle de la feuille. */
  art?: boolean;
}
interface Stroke {
  path: readonly Dot[];
  color: string;
  wide: number;
}
/** Un segment à main levée : il rate un peu ses bouts, et il a du ventre. Tout sort de la graine, jamais du hasard. */
function wobbly(a: Dot, b: Dot, seed: number, shake: number): Dot[] {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const off = (k: number, by: number) => (dice(seed + k) - 0.5) * by * shake;
  const [ends, belly, many] = [Math.min(9, 2 + long * 0.05), Math.min(26, long * 0.09), Math.max(3, Math.ceil(long / 12))];
  const [nx, ny] = [-(b[1] - a[1]) / (long || 1), (b[0] - a[0]) / (long || 1)];
  return Array.from({ length: many + 1 }, (_, i) => {
    const t = i / many;
    const bow = Math.sin(t * Math.PI) * off(5, belly) + Math.sin(t * Math.PI * 2.3 + 1) * off(6, belly * 0.4);
    return [a[0] + (b[0] - a[0]) * t + off(1, ends) * (1 - t) + off(2, ends) * t + nx * bow, a[1] + (b[1] - a[1]) * t + off(3, ends) * (1 - t) + off(4, ends) * t + ny * bow];
  });
}
/** Des hachures en biais, coupées net par n'importe quel contour. */
function hatch(edge: readonly Dot[], seed: number, shake: number, gap: number): Dot[][] {
  const turn = -0.75 + (dice(seed) - 0.5) * 0.5;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const flat = edge.map(([x, y]) => [x * cos + y * sin, y * cos - x * sin] as Dot);
  const rows: Dot[][] = [];
  const [top, end] = [Math.min(...flat.map(([, y]) => y)), Math.max(...flat.map(([, y]) => y))];
  for (let y = top + gap / 2; y < end; y += gap * (0.85 + dice(seed + y) * 0.3)) {
    const cuts = flat.flatMap(([x1, y1], i) => {
      const [x2, y2] = flat[(i + 1) % flat.length] ?? [x1, y1];
      return y1 > y !== y2 > y ? [x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)] : [];
    }).sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [a, b] = [cuts[i] ?? 0, cuts[i + 1] ?? 0];
      rows.push(wobbly([a * cos - y * sin, a * sin + y * cos], [b * cos - y * sin, b * sin + y * cos], seed + y, shake * 0.6));
    }
  }
  return rows;
}
const PEN = 4;
/** Une marque devient des traits, dans l'ordre où une main les ferait. Le canvas et le fichier SVG lisent les mêmes. */
function strokesOf({ tool, color, seed, dots, fill }: Mark, shake: number): Stroke[] {
  const [a = [0, 0], b = [0, 0]] = [dots[0], dots.at(-1)] as [Dot?, Dot?];
  const ink = (path: readonly Dot[], wide = PEN): Stroke => ({ path, color, wide });
  const twice = (from: Dot, to: Dot, k = 0) => [ink(wobbly(from, to, seed + k, shake)), ink(wobbly(from, to, seed + k + 40, shake), PEN * 0.7)];
  if (tool === "pencil") {
    const lazy = dots.map(([x, y], i) => [x + (dice(seed + Math.floor(i / 4)) - 0.5) * shake * 3, y + (dice(seed + 9 + Math.floor(i / 4)) - 0.5) * shake * 3] as Dot);
    return [ink(lazy.map((dot, i) => [((lazy[i - 1] ?? dot)[0] + dot[0] * 2 + (lazy[i + 1] ?? dot)[0]) / 4, ((lazy[i - 1] ?? dot)[1] + dot[1] * 2 + (lazy[i + 1] ?? dot)[1]) / 4]), PEN * 1.15)];
  }
  if (tool === "line") return twice(a, b);
  if (tool === "arrow") {
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const barb = Math.min(22, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.5);
    const wing = (side: number): Dot => [b[0] - Math.cos(turn + side) * barb, b[1] - Math.sin(turn + side) * barb];
    return [...twice(a, b), ink(wobbly(wing(0.5), b, seed + 80, shake)), ink(wobbly(wing(-0.5), b, seed + 81, shake))];
  }
  const colored = (edge: readonly Dot[]) => (fill ? hatch(edge, seed, shake, 9).map((path): Stroke => ({ path, color: fill, wide: 5 })) : []);
  if (tool === "round") {
    const [cx, cy, rx, ry] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2];
    const lap = (k: number, more: number) => Array.from({ length: 41 }, (_, i) => {
      const t = (i / 40) * (2 * Math.PI + more) - 1.9 + dice(seed + k) * 0.4;
      const r = 1 + (Math.sin(t * 2 + dice(seed + k + 1) * 6) * 0.05 + (dice(seed + k + 2) - 0.5) * 0.07) * shake;
      return [cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r] as Dot;
    });
    return [...colored(lap(0, 0)), ink(lap(0, 0.25)), ink(lap(20, 0.1), PEN * 0.7)];
  }
  const corners: readonly Dot[] = dots.length > 2 ? dots : [a, [b[0], a[1]], b, [a[0], b[1]]];
  return [...colored(corners), ...corners.flatMap((dot, i) => twice(dot, corners[(i + 1) % corners.length] ?? dot, i * 11))];
}

// --- Le dessin de départ -----------------------------------------------------
const art = (tool: Mark["tool"], color: string, dots: readonly Dot[], more?: Partial<Mark>): Mark => ({ tool, color, dots, seed: dots.length * 7 + (dots[0]?.[0] ?? 0) + (dots[0]?.[1] ?? 0) * 3, art: true, ...more });
const curl = (x: number, y: number, r: number, turns: number, way: number): Dot[] => Array.from({ length: 40 }, (_, i) => [x + way * Math.cos((i / 39) * turns * 6.283) * r * (1 - i / 60) + way * i * 0.7, y - Math.sin((i / 39) * turns * 6.283) * r * (1 - i / 60) - i * 1.1]);
/** Une maison à pédales. Elle attendait d'être inventée. */
const COTTAGE: readonly Mark[] = [
  art("line", INK, [[-400, 216], [400, 214]]),
  art("box", INK, [[-214, -58], [190, 112]], { fill: YELLOW }),
  art("box", INK, [[-250, -54], [-12, -206], [226, -54]], { fill: RED }),
  art("box", INK, [[92, -206], [134, -128]], { fill: ORANGE }),
  art("pencil", BLUE, curl(112, -226, 17, 1.6, 1)),
  art("pencil", BLUE, curl(158, -262, 13, 1.4, 1)),
  art("box", INK, [[-38, 4], [28, 112]], { fill: BLUE }),
  art("round", INK, [[14, 58], [22, 66]]),
  art("box", INK, [[-172, -24], [-88, 48]], { fill: "#bfe0ff" }),
  art("line", INK, [[-130, -24], [-130, 48]]),
  art("line", INK, [[-172, 12], [-88, 12]]),
  art("box", INK, [[72, -24], [152, 40]], { fill: "#bfe0ff" }),
  art("box", INK, [[64, 42], [160, 60]], { fill: GREEN }),
  art("pencil", RED, curl(88, 34, 7, 1.2, 1)),
  art("pencil", PLUM, curl(126, 34, 7, 1.2, 1)),
  art("round", INK, [[-222, 84], [-90, 216]], { fill: "#e3e3de" }),
  art("round", INK, [[108, 84], [240, 216]], { fill: "#e3e3de" }),
  ...[[-156, 150], [174, 150]].flatMap(([x = 0, y = 0]) => [0, 1, 2].map((k) => art("line", INK, [[x - Math.cos(k * 1.05) * 60, y - Math.sin(k * 1.05) * 60], [x + Math.cos(k * 1.05) * 60, y + Math.sin(k * 1.05) * 60]]))),
  art("round", INK, [[-14, 128], [34, 176]], { fill: ORANGE }),
  art("line", INK, [[-156, 142], [10, 126]]),
  art("line", INK, [[-156, 160], [10, 178]]),
  art("line", INK, [[10, 152], [42, 196]]),
  art("box", INK, [[28, 194], [62, 206]], { fill: INK }),
  art("line", INK, [[174, 150], [262, -34]]),
  art("pencil", INK, Array.from({ length: 24 }, (_, i): Dot => [262 + Math.sin(i / 7) * 44, -34 - i * 2.2 + (i > 12 ? (i - 12) * 4.4 : 0)])),
  art("line", INK, [[-236, -58], [-240, -178]]),
  art("box", INK, [[-240, -178], [-320, -156], [-239, -132]], { fill: GREEN }),
  art("word", INK, [[-226, -240]], { word: "salon et moteur" }),
  art("arrow", RED, [[-200, -224], [-134, -150]]),
  art("word", INK, [[318, 42]], { word: "freins\u00a0?" }),
  art("arrow", RED, [[312, 58], [246, 118]]),
  art("word", INK, [[-60, 276]], { word: "pédaler dans le sens de la marche" }),
  art("arrow", RED, [[60, 244], [50, 212]]),
];
const HUT: readonly Mark[] = [art("box", INK, [[-34, -4], [34, 44]], { fill: YELLOW }), art("box", INK, [[-44, -4], [0, -46], [44, -4]], { fill: RED }), art("box", INK, [[-9, 16], [10, 44]], { fill: BLUE }), art("line", INK, [[-56, 45], [56, 45]])];
const [LEAD, WOOD, BODY] = ["M0 0L-5 -13L5 -13Z", "M-5 -13L-14 -40Q-9 -46 -4 -40Q0 -47 5 -40Q9 -46 14 -40L5 -13Z", "M-14 -40Q-9 -46 -4 -40Q0 -47 5 -40Q9 -46 14 -40V-250H-14Z"];

/** Des traits sur le papier. `part` : ce que la main a déjà fait. Renvoie la place de la mine. */
function lay(c: CanvasRenderingContext2D, strokes: readonly Stroke[], part = 1): Dot | null {
  let [left, tip]: [number, Dot | null] = [part * strokes.reduce((sum, { path }) => sum + path.length, 0), null];
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const { path, color, wide } of strokes) {
    if (left < 1) break;
    c.beginPath();
    path.slice(0, Math.ceil(left)).forEach(([x, y]) => c.lineTo(x, y));
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.stroke();
    tip = path[Math.min(path.length, Math.ceil(left)) - 1] ?? tip;
    left -= path.length;
  }
  return tip;
}
let tooth: HTMLCanvasElement | null = null;
/** Le grain du papier mange un peu de chaque trait. Un seul carré de bruit, fait une fois, répété partout. */
function grain(c: CanvasRenderingContext2D, width: number, height: number) {
  if (!tooth) {
    tooth = Object.assign(document.createElement("canvas"), { width: 160, height: 160 });
    const t = tooth.getContext("2d");
    for (let i = 0; t && i < 9000; i++) {
      t.fillStyle = `rgb(0 0 0 / ${dice(i + 70000) * 0.55})`;
      t.fillRect(dice(i) * 160, dice(i + 30000) * 160, 1.6, 1.6);
    }
  }
  const pattern = c.createPattern(tooth, "repeat");
  if (!pattern) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = pattern;
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = "source-over";
}

function Sheet({ seed, own, onSeed }: { seed: number; own: boolean; onSeed: (seed: number) => void }) {
  const host = useRef<HTMLElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const live = useRef<Mark | null>(null);
  const hand = useRef<{ x: number; y: number; on: boolean; seen: boolean }>({ x: 0, y: 0, on: false, seen: false });
  const [{ past, at }, setBook] = useState<{ past: readonly (readonly Mark[])[]; at: number; gesture: number }>({ past: [COTTAGE], at: 0, gesture: 0 });
  const wipes = useRef(0);
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState<string>(INK);
  const [hatched, setHatched] = useState(false);
  const [shake, setShake] = useState(45);
  const marks = past[at] ?? COTTAGE;
  const turn = (to: number) => setBook({ past, at: to, gesture: 0 });
  /** Chaque geste part de la dernière feuille, même quand deux arrivent avant que la page se redessine. `gesture` : un coup de gomme qui efface trois traits s'annule d'un coup. */
  const push = (change: (now: readonly Mark[]) => readonly Mark[], gesture = 0) => setBook((book) => {
    const now = book.past[book.at] ?? COTTAGE;
    const next = change(now);
    if (next.length === now.length) return book;
    const same = gesture > 0 && book.gesture === gesture;
    return { past: [...book.past.slice(0, book.at + (same ? 0 : 1)), next].slice(-60), at: same ? book.at : Math.min(book.at + 1, 59), gesture };
  });
  /** Le dessin de départ se pose à droite sur un grand écran, juste au-dessus de la barre d'outils ; au milieu sur un petit. */
  const spread = () => {
    const [w, h] = [zone.current?.clientWidth ?? 1440, zone.current?.clientHeight ?? 800];
    if (w < 1024) return [Math.min(w / 860, h / 640), w / 2, h * 0.48] as const;
    const k = Math.min(w / 1560, (h - 310) / 560);
    return [k, w * 0.7, h - 264 - 290 * k] as const;
  };
  const pose = (mark: Mark): Mark => {
    const [k, x, y] = spread();
    return { ...mark, seed: mark.seed + seed * 1000, ...(mark.art && { dots: mark.dots.map(([a, b]) => [x + a * k, y + b * k] as Dot) }) };
  };
  const redraw = useDrawing(zone, (c, { width, height, dpr, time, still }) => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    let [clock, busy]: [number, Dot | null] = [still ? 1e9 : (time - 0.15) * 11, null];
    for (const mark of [...marks, ...(live.current ? [live.current] : [])]) {
      const posed = pose(mark);
      const part = mark.art ? Math.min(1, Math.max(0, clock)) : 1;
      clock -= 1;
      if (part <= 0) continue;
      if (mark.tool === "word") {
        c.save();
        c.translate(...(posed.dots[0] ?? [0, 0]));
        c.rotate((dice(posed.seed) - 0.5) * 0.09);
        c.font = `600 ${Math.max(13, 25 * spread()[0])}px 'Bricolage Grotesque Variable', sans-serif`;
        c.textAlign = "center";
        c.fillStyle = mark.color;
        c.globalAlpha = part;
        c.fillText(mark.word ?? "", 0, 0);
        c.restore();
        continue;
      }
      const tip = lay(c, strokesOf(posed, shake / 45), part);
      if (part < 1) busy = tip;
    }
    grain(c, width, height);
    // Dès que la personne a la main, c'est son crayon que l'on voit ; le dessin de départ finit tout seul.
    const held = hand.current.seen;
    const spot: Dot | null = held ? [hand.current.x, hand.current.y] : busy;
    if (spot && tool !== "eraser") {
      c.setTransform(dpr, 0, 0, dpr, spot[0] * dpr, (spot[1] - (held && !hand.current.on ? 6 : 0)) * dpr);
      c.rotate(0.6);
      const lead = held ? color : INK;
      for (const [d, paint] of [[BODY, lead], [WOOD, "#ecc894"], [LEAD, lead]] as const) {
        c.fillStyle = paint;
        c.fill(new Path2D(d));
      }
      c.fillStyle = "rgb(255 255 255 / 0.3)";
      c.fillRect(-4, -250, 9, 207);
      c.fillStyle = "rgb(0 0 0 / 0.22)";
      c.fillRect(-14, -250, 10, 209);
    }
    if (held && tool === "eraser") {
      // La gomme, à sa taille : au clavier, rien d'autre ne dit où elle est.
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.beginPath();
      c.arc(hand.current.x, hand.current.y, 12, 0, 7);
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.stroke();
    }
    return busy !== null || clock <= 0;
  });
  const spotOf = (event: PointerEvent<HTMLElement>): Dot => {
    const box = event.currentTarget.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const rub = ([x, y]: Dot) => {
    const size = Math.max(13, 25 * spread()[0]);
    push((now) => now.filter((mark) => {
      const posed = pose(mark);
      const [wx, wy] = posed.dots[0] ?? [0, 0];
      // Un mot s'efface d'un bout à l'autre, pas seulement en son milieu.
      if (mark.tool === "word") return Math.abs(wx - x) > (mark.word?.length ?? 0) * size * 0.264 + 12 || Math.abs(wy - size * 0.3 - y) > size;
      return !strokesOf(posed, shake / 45).some(({ path }) => path.some((dot) => Math.hypot(dot[0] - x, dot[1] - y) < 12));
    }), wipes.current);
  };
  const start = (spot: Dot) => {
    hand.current = { x: spot[0], y: spot[1], on: true, seen: hand.current.seen };
    if (tool === "eraser") {
      wipes.current++;
      return rub(spot);
    }
    live.current = { tool, color, seed: past.length * 17 + at, dots: [spot, spot], ...(hatched && (tool === "box" || tool === "round") && { fill: color }) };
    redraw();
  };
  const move = (spot: Dot) => {
    Object.assign(hand.current, { x: spot[0], y: spot[1] });
    const now = live.current;
    if (hand.current.on && tool === "eraser") rub(spot);
    else if (now) live.current = { ...now, dots: now.tool === "pencil" ? [...now.dots, spot] : [now.dots[0] ?? spot, spot] };
    redraw();
  };
  const stop = () => {
    hand.current.on = false;
    const done = live.current;
    live.current = null;
    if (done && (done.tool === "pencil" || Math.hypot((done.dots[1]?.[0] ?? 0) - (done.dots[0]?.[0] ?? 0), (done.dots[1]?.[1] ?? 0) - (done.dots[0]?.[1] ?? 0)) > 6)) push((now) => [...now, done]);
    redraw();
  };
  const drop = () => {
    live.current = null;
    stop();
  };
  /** Au clavier : les flèches portent le crayon, Espace le pose et le lève. */
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.shiftKey ? 40 : 10;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    const [w, h, me] = [event.currentTarget.clientWidth, event.currentTarget.clientHeight, hand.current];
    if (!me.seen) Object.assign(me, { x: w / 2, y: h / 2, seen: true });
    if (by) move([Math.max(0, Math.min(w, me.x + (by[0] ?? 0))), Math.max(0, Math.min(h, me.y + (by[1] ?? 0)))]);
    else if (event.key === " " && me.on) stop();
    else if (event.key === " ") start([me.x, me.y]);
    else if (event.key === "z" && (event.ctrlKey || event.metaKey)) turn(Math.max(0, at - 1));
    else return;
    event.preventDefault();
  };
  const carry = () => {
    const [w, h] = [zone.current?.clientWidth ?? 1440, zone.current?.clientHeight ?? 800];
    const lines = marks.flatMap((mark) => {
      const posed = pose(mark);
      if (mark.tool === "word") return [`<text x="${posed.dots[0]?.[0].toFixed(1)}" y="${posed.dots[0]?.[1].toFixed(1)}" text-anchor="middle" font-family="sans-serif" font-weight="600" font-size="${(25 * spread()[0]).toFixed(1)}" fill="${mark.color}">${mark.word}</text>`];
      return strokesOf(posed, shake / 45).map(({ path, color: ink, wide }) => `<path d="M${path.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}" stroke="${ink}" stroke-width="${wide}"/>`);
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">${lines.join("")}</svg>`], { type: "image/svg+xml" }));
    link.download = "crayonne.svg";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  useTour(host, own ? [] : [[5200, () => setShake(100)], [1300, () => setShake(8)], [1300, () => setShake(45)], [700, () => onSeed(seed + 1)], [450, () => onSeed(seed + 1)], [450, () => onSeed(seed + 1)]], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate flex flex-col overflow-hidden px-5 pt-10 sm:px-8 lg:-mt-17 lg:min-h-[max(46rem,100svh)] lg:px-12 lg:pt-28">
      <div className="relative max-w-[41rem]">
        <h1 className="font-(family-name:--display) text-[clamp(3.25rem,6.9vw,6.75rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em]">Dessinez d’abord, expliquez après</h1>
        <Lead className="mt-6 max-w-[27em]!"><span className="max-lg:hidden">Cette page est une vraie feuille. Prenez un crayon et dessinez où vous voulez, même sur le titre.</span><span className="lg:hidden">Le cadre ci-dessous est une vraie feuille. Prenez un crayon et dessinez.</span></Lead>
        <p className="relative z-20 mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><Go href="#debut">Ouvrir une feuille à vous</Go><Go kind="bare" href="#fonctions">Ce que fait le crayon</Go></p>
      </div>
      <div
        ref={zone}
        data-part="demo"
        id="demo"
        tabIndex={0}
        role="application"
        aria-label="La feuille. Les flèches portent le crayon, Espace le pose et le lève."
        onKeyDown={keys}
        onPointerDown={(e) => {
          if (e.button) return;
          // Un second doigt fait défiler la page : le trait commencé avec le premier n'était pas un dessin.
          if (!e.isPrimary) return drop();
          e.currentTarget.setPointerCapture(e.pointerId);
          start(spotOf(e));
        }}
        onPointerMove={(e) => { if (!e.isPrimary) return; hand.current.seen = e.pointerType !== "touch"; move(spotOf(e)); }}
        onPointerUp={stop}
        onPointerCancel={drop}
        onPointerLeave={() => { if (!hand.current.on) { hand.current.seen = false; redraw(); } }}
        className={join(RING, "relative z-10 mt-8 h-[23rem] touch-pinch-zoom rounded-(--round) border-2 border-(--ink) focus-visible:outline-offset-[-5px]! lg:absolute lg:inset-0 lg:mt-0 lg:h-auto lg:rounded-none lg:border-0", tool === "eraser" ? "cursor-cell" : "cursor-none")}
      />
      <div className="pointer-events-none relative z-20 mt-6 flex flex-col-reverse items-center gap-x-10 gap-y-6 lg:mt-auto lg:flex-row lg:items-end lg:justify-between">
        <div role="group" aria-label="Les crayons" className="flex items-end">
          {PENCILS.map(([name, ink]) => {
            const taken = color === ink && tool !== "eraser";
            return (
              <button key={name} type="button" aria-pressed={taken} aria-label={`Crayon ${name}`} onClick={() => { setColor(ink); if (tool === "eraser") setTool("pencil"); }} className={join(RING, "pointer-events-auto h-32 w-11 cursor-pointer overflow-hidden rounded-t-[14px] sm:h-40 sm:w-15")}>
                <svg viewBox="-16 -4 32 124" aria-hidden className={join("mx-auto w-9 transition-[translate] duration-200 ease-[cubic-bezier(.2,.9,.3,1.3)] motion-reduce:transition-none sm:w-12", taken ? "translate-y-0" : "translate-y-12 hover:translate-y-8")}>
                  <g transform="scale(1 -1)"><path d={BODY} fill={ink} /><path d="M-14 -41H-4V-250H-14Z" fill="#000" fillOpacity="0.22" /><path d="M-4 -42H5V-250H-4Z" fill="#fff" fillOpacity="0.3" /><path d={WOOD} fill="#ecc894" /><path d={LEAD} fill={ink} /></g>
                </svg>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-auto w-full rounded-(--round) border-2 border-(--ink) bg-(--paper) p-4 sm:p-5 lg:mb-8 lg:w-[39rem]">
          <Choice label="L’outil" options={[["pencil", "Crayon"], ["line", "Trait"], ["arrow", "Flèche"], ["box", "Boîte"], ["round", "Rond"], ["eraser", "Gomme"]]} value={tool} onChange={setTool} item="grow" />
          <div className="mt-3 grid items-center gap-x-8 sm:grid-cols-2">
            <Dial label="Tremblé" shown={shake < 12 ? "Main sûre" : shake < 70 ? "Main levée" : "Quatre cafés"} value={shake} min={0} max={100} onChange={setShake} />
            <Flip label="Hachurer les formes" on={hatched} onChange={setHatched} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Act kind="line" className="grow" disabled={at === 0} onClick={() => turn(at - 1)}>Annuler</Act>
            <Act kind="line" className="grow" disabled={at >= past.length - 1} onClick={() => turn(at + 1)}>Refaire</Act>
            <Act kind="line" className="grow" onClick={() => push(() => [])}>Page blanche</Act>
            <Act className="grow" onClick={carry}>Emporter en SVG</Act>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Vingt-quatre graines, vingt-quatre mains. Celle que l'on choisit redessine la feuille du haut. */
function Street({ seed, onSeed }: { seed: number; onSeed: (seed: number) => void }) {
  const wall = useRef<HTMLDivElement>(null);
  const [shake, setShake] = useState(70);
  useDrawing(wall, (c, { width, height }) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    const across = width / height > 1.4 ? 8 : 4;
    const [w, h] = [width / across, height / (24 / across)];
    const k = Math.min(w / 138, h / 128);
    for (let i = 0; i < 24; i++) {
      c.setTransform(k, 0, 0, k, ((i % across) + 0.5) * w, (Math.floor(i / across) + 0.5) * h);
      const tints = [YELLOW, "#ffb3c7", "#bfe0ff", "#c7ecc9", ORANGE];
      const roofs = [RED, BLUE, GREEN, PLUM, INK];
      HUT.forEach((mark, m) => lay(c, strokesOf({ ...mark, seed: mark.seed + i * 1000, ...(mark.fill && { fill: [tints, roofs, roofs][m]?.[(i * 3 + m * 2) % 5] }) }, shake / 45)));
    }
    grain(c, width, height);
    return false;
  });
  return (
    <Part name="extra" tone="card">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Title>Vingt-quatre fois la même maison</Title>
          <Lead className="mt-5">Le tremblé n’est pas tiré au sort&nbsp;: il sort d’un nombre, la graine. Même graine, même main, sur tous les écrans. Choisissez-en une pour la feuille du haut.</Lead>
        </div>
        <Dial label="Tremblé de la rue" shown={`${shake}\u00a0%`} value={shake} min={0} max={160} onChange={setShake} />
      </div>
      <div ref={wall} className="relative mt-10 grid aspect-[4/6] grid-cols-4 sm:aspect-[8/3.1] sm:grid-cols-8 [&>canvas]:pointer-events-none">
        {Array.from({ length: 24 }, (_, i) => <button key={i} type="button" aria-pressed={seed === i} aria-label={`Graine ${i + 1}`} onClick={() => onSeed(i)} className={join(RING, "cursor-pointer rounded-[16px] border-2 transition-colors duration-150", seed === i ? "border-(--ink)" : "border-transparent hover:border-(--line)")} />)}
      </div>
    </Part>
  );
}

export function CrayonnePage() {
  const [seed, setSeed] = useState(0);
  /** Une graine choisie à la main reste : la démonstration ne la change plus. */
  const [own, setOwn] = useState(false);
  const mark = <svg viewBox="-16 -52 32 56" aria-hidden className="h-7 rotate-[28deg]"><path d={BODY} fill={RED} /><path d={WOOD} fill="#ecc894" /><path d={LEAD} fill={INK} /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Crayonne" mark={mark} links={[["La feuille", "#demo"], ["Le crayon", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une feuille", "#debut"]} />
      <main>
        <Sheet seed={seed} own={own} onSeed={setSeed} />
        <Street seed={seed} onSeed={(next) => { setOwn(true); setSeed(next); }} />
        <Spec
          title="Ce que fait le crayon"
          lead="Et ce qu’il refuse de faire à votre place."
          items={[
            { title: "Il ne redresse rien", text: "Un trait penché reste penché. Ceux qui regardent comprennent que c’est une idée, pas une commande." },
            { title: "Il hachure", text: "Boîte, rond, triangle\u00a0: les hachures s’arrêtent au contour, avec le même tremblé que le reste." },
            { title: "Il s’efface d’un coup", text: "La gomme retire le trait entier. Un trait à moitié gommé n’a jamais aidé personne." },
            { title: "Il se laisse porter au clavier", text: "", figure: <>Les flèches le déplacent, <Key>Espace</Key> le pose et le lève, <Key>Ctrl</Key> <Key>Z</Key> le contredit.</> },
            { title: "Il part en SVG", text: "Le fichier garde chaque trait. On l’ouvre, on le retaille, on le colle dans un rapport sérieux." },
            { title: "Il dessine à plusieurs", text: "Chacun son crayon, la même feuille. On voit la main des autres hésiter, et c’est rassurant." },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "Avec un beau schéma, on me demandait pourquoi le carré était bleu. Avec un gribouillis, on me demande enfin si ça va tenir.", who: "Capucine Ferré", role: "ingénieure structure" }}
          note="Témoignage d’exemple&nbsp;: Capucine n’existe pas. Le pont non plus, heureusement."
        />
        <FaqOpen
          title="Avant de tailler la mine"
          items={[
            ["Il faut savoir dessiner\u00a0?", "Non, et c’est tout l’intérêt. Une boîte, une flèche, trois mots\u00a0: la plupart des idées tiennent là-dedans."],
            ["Mes dessins restent où\u00a0?", "Dans votre navigateur, tant que vous ne partagez pas la feuille. Partagée, elle est chiffrée avec une clé que nous n’avons pas."],
            ["Le stylet marche\u00a0?", "Oui, comme la souris et le doigt. Un doigt dessine, deux doigts font défiler la page."],
            ["Et si je veux des traits droits\u00a0?", "Mettez le tremblé à zéro. Nous ne vous jugerons pas, enfin presque pas."],
          ]}
        />
        <PlanSingle tone="card" title="Le prix d’une boîte de crayons" price="24&nbsp;€" per="une fois, pour toujours" lead="La feuille est gratuite. La boîte ajoute les feuilles partagées, et paie nos mines." points={["Feuilles partagées sans limite", "Toutes les mises à jour, sans abonnement", "Remboursée si elle prend la poussière"]} act="Prendre la boîte" />
        <EndPoster tone="tint" title="Allez, un trait" act={["Revenir à la feuille", "#haut"]} />
      </main>
      <FootLine name="Crayonne" mark={mark} links={[["La feuille", "#demo"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Crayonne, Capucine et la boîte à 24&nbsp;€ sont imaginaires. La feuille, la gomme, le tremblé et le fichier SVG marchent pour de vrai, et votre dessin ne quitte pas cette page." />
    </div>
  );
}
