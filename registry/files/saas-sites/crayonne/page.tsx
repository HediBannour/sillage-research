"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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

/** Une touche du clavier. */
function Key({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-(--line) px-1.5 font-[inherit] text-[0.8125rem] text-(--soft)">{children}</kbd>;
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
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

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

/** Une pastille flottante, au milieu : la page passe dessous. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Principale" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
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

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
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

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un seul prix, dit en grand. Rien à comparer. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
      </div>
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
