"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { EndQuiet, FootLine } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#fde8ea",
  card: "#fff6f6",
  ink: "#15204a",
  soft: "#525a7d",
  line: "#efc3cb",
  tint: "#26378f",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 14,
  press: 10,
  weight: 600,
  track: -0.04,
  lead: 1,
  size: 4,
};
type Dot = readonly [number, number];

// --- La plume ----------------------------------------------------------------
/** Une plume large, tenue de biais, balaie son chemin : trait mince quand elle glisse dans son sens, plein quand elle va en travers. */
function sweep(c: CanvasRenderingContext2D, path: readonly Dot[], nib: number, angle: number, part = 1): Dot {
  const [nx, ny] = [(Math.cos(angle) * nib) / 2, (-Math.sin(angle) * nib) / 2];
  const last = (path.length - 1) * part;
  let tip = path[0] ?? [0, 0];
  c.beginPath();
  for (let i = 0; i < last; i++) {
    const [a, b, k] = [path[i], path[i + 1], Math.min(1, last - i)];
    if (!a || !b) break;
    const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    // Le même sens de tour partout, sinon deux morceaux qui se couvrent s'effacent.
    const way = (x - a[0]) * ny - (y - a[1]) * nx > 0 ? 1 : -1;
    c.moveTo(a[0] - nx * way, a[1] - ny * way);
    c.lineTo(a[0] + nx * way, a[1] + ny * way);
    c.lineTo(x + nx * way, y + ny * way);
    c.lineTo(x - nx * way, y - ny * way);
    c.closePath();
    tip = [x, y];
  }
  c.fill();
  return tip;
}
const curve = (a: Dot, b: Dot, c: Dot, d: Dot, many = 26): Dot[] => Array.from({ length: many + 1 }, (_, i) => {
  const [t, u] = [i / many, 1 - i / many];
  const mix = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  return [mix(0), mix(1)];
});
/** Une courbe souple qui passe par tous les points. */
const through = (dots: readonly Dot[]): Dot[] => dots.slice(0, -1).flatMap((b, i) => {
  const [a, c] = [dots[i - 1] ?? b, dots[i + 1] ?? b];
  const d = dots[i + 2] ?? c;
  return curve(b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c, 14);
});
/** Un cadre tracé d'un seul geste : coins ronds, et la fin dépasse un peu le début. */
function cartouche(w: number, h: number, sharp: boolean): Dot[] {
  if (sharp) {
    const tips: readonly Dot[] = [[-w / 2, 2], [0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2 - 3, -2]];
    return tips.slice(1).flatMap(([x, y], i) => Array.from({ length: 10 }, (_, k) => [(tips[i]?.[0] ?? 0) + ((x - (tips[i]?.[0] ?? 0)) * k) / 9, (tips[i]?.[1] ?? 0) + ((y - (tips[i]?.[1] ?? 0)) * k) / 9] as Dot));
  }
  const r = 11;
  const corner = (x: number, y: number, from: number): Dot[] => Array.from({ length: 7 }, (_, i) => [x + Math.cos(from + (i * Math.PI) / 12) * r, y + Math.sin(from + (i * Math.PI) / 12) * r]);
  const [x, y] = [w / 2 - r, h / 2 - r];
  return [...corner(-x, -y, Math.PI), ...corner(x, -y, -Math.PI / 2), ...corner(x, y, 0), ...corner(-x, y, Math.PI / 2), [-w / 2 - 1, -y - 2], [-w / 2 + 5, -h / 2 - 5]];
}

// --- Du plan à l'arbre -------------------------------------------------------
const PLAN = `Ouvrir une librairie
  Le lieu
    Un coin de rue
    Repeindre en vert\u00a0!
  Les livres
    Romans
    Rayon jardin
  Le premier jour
    Du cidre
    Un chat\u00a0?`;
const HUES = ["#ffc4ce", "#c7d3ff", "#ffdf9b", "#bfe8d2", "#e3cbf5"];
interface Twig {
  key: string;
  text: string;
  depth: number;
  hue: string;
  /** La place du cadre, pointes comprises : un losange en prend plus qu'un rectangle. */
  wide: number;
  tall: number;
  kids: Twig[];
  up: Twig | null;
  x: number;
  y: number;
}
const [TALL, FONT] = [36, "600 17px 'Familjen Grotesk Variable', sans-serif"];
/** Deux espaces, une branche. La première ligne est le tronc ; une ligne trop décalée se raccroche à celle d'avant. Les puces d'une liste collée tombent. */
function read(plan: string, c: CanvasRenderingContext2D): Twig[] {
  const all: Twig[] = [];
  const used = new Map<string, number>();
  c.font = FONT;
  for (const line of plan.replace(/\t/g, "  ").split("\n")) {
    const whole = line.trim().replace(/^[-*•–]\s+/, "");
    if (!whole) continue;
    // Une ligne trop longue le dit, et garde le signe qui décide de sa forme.
    const text = whole.length > 40 ? `${whole.slice(0, 38).trimEnd()}…${/[?!]$/.exec(whole)?.[0] ?? ""}` : whole;
    const wish = Math.floor((line.length - line.trimStart().length) / 2);
    const before = all.at(-1);
    const depth = before ? Math.max(1, Math.min(wish, before.depth + 1)) : 0;
    let up = before ?? null;
    while (up && up.depth >= depth) up = up.up;
    const twin = used.get(text) ?? 0;
    used.set(text, twin + 1);
    const hue = depth === 0 ? "#ffffff" : depth === 1 ? HUES[(up?.kids.length ?? 0) % HUES.length] : up?.hue;
    const twig: Twig = { key: `${text}#${twin}`, text, depth, hue: hue ?? "#ffffff", wide: c.measureText(text).width + (text.endsWith("?") ? 62 : 30), tall: text.endsWith("?") ? 56 : TALL, kids: [], up, x: 0, y: 0 };
    up?.kids.push(twig);
    all.push(twig);
  }
  return all;
}
/** Reingold et Tilford, 1981 : chaque branche glisse contre la précédente jusqu'à la toucher, à tous les étages à la fois. */
function settle(twig: Twig, size: (one: Twig) => number, gap: number): readonly Dot[] {
  const edge: [number, number][] = [];
  const at = twig.kids.map((kid) => {
    const side = settle(kid, size, gap);
    const shift = Math.max(edge.length ? -1e9 : 0, ...side.map(([start], d) => (edge[d] ? edge[d][1] + gap - start : -1e9)));
    side.forEach(([start, end], d) => (edge[d] = [edge[d]?.[0] ?? start + shift, end + shift]));
    return shift;
  });
  const middle = ((at[0] ?? 0) + (at.at(-1) ?? 0)) / 2;
  twig.kids.forEach((kid, i) => (kid.x = (at[i] ?? 0) - middle));
  return [[-size(twig) / 2, size(twig) / 2], ...edge.map(([start, end]) => [start - middle, end - middle] as Dot)];
}
type Shape = "tree" | "across" | "sun" | "stairs";
const extent = (all: readonly Twig[], k: "x" | "y", size: "wide" | "tall"): Dot => [Math.min(...all.map((one) => one[k] - one[size] / 2)), Math.max(...all.map((one) => one[k] + one[size] / 2))];
/** Range tout le plan dans une feuille de cette proportion. Rend la pose du soleil, son ovale et son départ. */
function place(all: readonly Twig[], shape: Shape, ratio = 1.9, held: Dot = [1.9, 0]): Dot {
  const root = all[0];
  if (!root) return held;
  const across = shape === "across";
  const edge = settle(root, (one) => (across ? one.tall : one.wide), across ? 14 : 20);
  const [start, end] = [Math.min(...edge.map(([a]) => a)), Math.max(...edge.map(([, b]) => b))];
  for (const twig of all) twig.x += twig.up?.x ?? 0;
  if (shape === "tree") for (const twig of all) twig.y = twig.depth * 128;
  // Au téléphone, une ligne par étage : le texte garde sa taille.
  let low = 0;
  if (shape === "stairs") for (const twig of all) {
    Object.assign(twig, { x: twig.depth * 46 + twig.wide / 2, y: low + twig.tall / 2 });
    low += twig.tall + 15;
  }
  if (across) {
    const steps = edge.map((_, d) => Math.max(...all.filter(({ depth }) => depth === d).map(({ wide }) => wide)) + 64);
    for (const twig of all) [twig.x, twig.y] = [steps.slice(0, twig.depth).reduce((sum, w) => sum + w, 0) + twig.wide / 2, twig.x];
  }
  if (shape !== "sun") return held;
  const turns = all.map(({ x }) => ((x - start) / (end - start + 22)) * 2 * Math.PI);
  /** L'ovale s'ouvre jusqu'à ce que rien ne se touche et que chaque trait se voie. Rend la taille qu'aura le texte. */
  const open = ([oval, from]: Dot) => {
    for (let r = 60; r < 600; r += 6) {
      all.forEach((twig, i) => Object.assign(twig, { x: Math.cos(from + (turns[i] ?? 0)) * r * twig.depth * oval, y: Math.sin(from + (turns[i] ?? 0)) * r * twig.depth }));
      if (!all.some((a, i) => all.some((b, j) => j > i && Math.abs(a.x - b.x) < (a.wide + b.wide) / 2 + (b.up === a ? 28 : 10) && Math.abs(a.y - b.y) < (a.tall + b.tall) / 2 + 12))) break;
    }
    const [[l, r], [t, b]] = [extent(all, "x", "wide"), extent(all, "y", "tall")];
    return Math.min(ratio / (r - l), 1 / (b - t));
  };
  // Il tourne et s'étire pour écrire le plus gros possible. La pose d'avant garde l'avantage : pas de girouette à chaque lettre.
  let best = { size: open(held) * 1.12, pose: held };
  for (const oval of [0.5, 0.65, 0.8, 1.1, 1.5, 1.9, 2.3]) for (let k = -3; k < 3; k++) {
    const pose: Dot = [oval, (k * Math.PI) / 6];
    const size = open(pose);
    if (size > best.size) best = { size, pose };
  }
  open(best.pose);
  return best.pose;
}
/** Le chemin d'une branche à l'autre, avec l'élan que demande la disposition. */
function bough(a: Dot, b: Dot, from: Twig, to: Twig, shape: Shape): Dot[] {
  if (shape === "sun") return curve(a, [a[0] + (b[0] - a[0]) * 0.3 - (b[1] - a[1]) * 0.16, a[1] + (b[1] - a[1]) * 0.3 + (b[0] - a[0]) * 0.16], [a[0] + (b[0] - a[0]) * 0.7, a[1] + (b[1] - a[1]) * 0.7], b);
  if (shape === "stairs") {
    const [foot, door]: [Dot, Dot] = [[a[0] - from.wide / 2 + 20, a[1] + (from.tall > TALL ? (from.tall * 20) / from.wide : TALL / 2)], [b[0] - to.wide / 2, b[1]]];
    return curve(foot, [foot[0], door[1] - 6], [foot[0] + 2, door[1]], door);
  }
  const flat = shape === "across";
  const [p, q]: [Dot, Dot] = flat ? [[a[0] + from.wide / 2, a[1]], [b[0] - to.wide / 2, b[1]]] : [[a[0], a[1] + from.tall / 2], [b[0], b[1] - to.tall / 2]];
  const pull = flat ? (q[0] - p[0]) * 0.55 : (q[1] - p[1]) * 0.6;
  return curve(p, flat ? [p[0] + pull, p[1]] : [p[0], p[1] + pull], flat ? [q[0] - pull, q[1]] : [q[0], q[1] - pull], q);
}
/** Le porte-plume, sa pointe à l'origine. */
function holder(c: CanvasRenderingContext2D) {
  const fill = (color: string, d: string) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  fill("#15204a", "M0 0C10 -14 17 -34 15 -58L-3 -62C-9 -40 -7 -18 0 0Z");
  fill("#8f9cc9", "M0 0C6 -14 9 -34 7 -59L2 -60C1 -40 0 -18 0 0Z");
  fill("#e2ab3f", "M-6 -58L18 -53L21 -84L-5 -88Z");
  fill("#f7d684", "M2 -57L8 -56L10 -86L3 -87Z");
  fill("#c02746", "M-5 -86L22 -81C32 -140 32 -210 22 -284C20 -296 8 -296 6 -285C2 -210 -6 -150 -5 -86Z");
  fill("#ea6a80", "M2 -90L9 -89C15 -150 15 -214 13 -282C6 -200 0 -150 2 -90Z");
}
/** Dans la feuille, un retrait se voit : ses espaces sont montrées deux fois plus larges, une pour une. */
const roomy = (plan: string) => plan.replace(/^ +/gm, (gap) => "\u2002".repeat(gap.length));
const NARROW = "(max-width: 767px)";
const watchNarrow = (tell: () => void) => {
  const query = matchMedia(NARROW);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};

function Desk({ angle }: { angle: number }) {
  const host = useRef<HTMLElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [plan, setPlan] = useState(PLAN);
  const narrow = useSyncExternalStore(watchNarrow, () => matchMedia(NARROW).matches, () => false);
  const [picked, setPicked] = useState<Shape | null>(null);
  const [free, setFree] = useState(false);
  const shape = picked ?? (narrow ? "stairs" : "tree");
  /** Où en est chaque cadre : sa place, qui glisse, et la part de son trait déjà à l'encre. */
  const inked = useRef(new Map<string, { x: number; y: number; line: number; frame: number }>());
  const laid = useRef<{ key: string; all: Twig[]; pose: Dot }>({ key: "", all: [], pose: [1.9, 0] });
  const pen = useRef<Dot | null>(null);
  const view = useRef({ x: 0, y: 0, s: 1 });
  const redraw = useDrawing(host, (c, { width, height, dpr, time, delta, still }) => {
    const [box, home, head] = [sheet.current?.getBoundingClientRect(), host.current?.getBoundingClientRect(), title.current?.getBoundingClientRect()];
    if (!box || !home || !head) return false;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // On ne range qu'au changement : le plan, la forme, la feuille, ou la police qui vient d'arriver.
    c.font = FONT;
    const key = [shape, Math.round(box.width), Math.round(box.height), Math.round(c.measureText(PLAN).width), plan].join("|");
    if (laid.current.key !== key) {
      const fresh = read(plan, c);
      laid.current = { key, all: fresh, pose: place(fresh, shape, (box.width - 24) / (box.height - 30), laid.current.pose) };
    }
    const { all } = laid.current;
    const [[l, r], [t, b]]: readonly [Dot, Dot] = all.length ? [extent(all, "x", "wide"), extent(all, "y", "tall")] : [[-60, 60], [-18, 18]];
    const s = Math.min(1.12, (box.width - 24) / (r - l), (box.height - 30) / (b - t));
    const [aim, ease] = [{ x: box.left - home.left + box.width / 2 - ((l + r) / 2) * s, y: box.top - home.top + Math.min(26, (box.height - (b - t) * s) / 2) - t * s, s }, still || time < 0.2 ? 1 : 1 - Math.exp(-delta * 7)];
    const cam = view.current;
    cam.x += (aim.x - cam.x) * ease;
    cam.y += (aim.y - cam.y) * ease;
    cam.s += (aim.s - cam.s) * ease;
    // Des boucles d'écolier, d'un bord à l'autre, qui rapetissent en chemin.
    const top = head.bottom - home.top;
    const loops: Dot[] = Array.from({ length: 400 }, (_, i) => {
      const [u, turn] = [i / 399, ((i / 399) * Math.PI * (home.width + 60)) / 60];
      const big = 17 + 21 * (1 - u) ** 0.8;
      return [-30 + u * (home.width + 60) - Math.sin(turn) * big * 1.25, top + 50 - Math.cos(turn) * big];
    });
    c.fillStyle = "#15204a";
    const flourish = still ? 1 : Math.min(1, time / 1.1);
    sweep(c, loops, 5, angle, flourish);
    c.translate(cam.x, cam.y);
    c.scale(cam.s, cam.s);
    let ink = still ? 1e9 : delta * 1500;
    let tip: Dot | null = null;
    const now = all.map((twig) => {
      const me = inked.current.get(twig.key) ?? { x: twig.x, y: twig.y, line: twig.depth < 2 ? 1 : 0, frame: twig.depth < 2 ? 1 : 0 };
      me.x += (twig.x - me.x) * ease;
      me.y += (twig.y - me.y) * ease;
      return { twig, me };
    });
    inked.current = new Map(now.map(({ twig, me }) => [twig.key, me]));
    const draw = (path: readonly Dot[], me: { line: number; frame: number }, what: "line" | "frame", nib: number, long: number) => {
      const was = me[what];
      if (was < 1 && ink > 0) {
        me[what] = Math.min(1, was + ink / long);
        ink -= (me[what] - was) * long;
      }
      const end = sweep(c, path, nib, angle, me[what]);
      if (me[what] < 1 && was < me[what]) tip = end;
      else if (me[what] === 1 && was < 1) tip = end;
      return end;
    };
    for (const { twig, me } of now) {
      const up = twig.up && inked.current.get(twig.up.key);
      if (!twig.up || !up) continue;
      const path = bough([up.x, up.y], [me.x, me.y], twig.up, twig, shape);
      c.fillStyle = "#15204a";
      const seen: Dot | null = tip;
      draw(path, me, "line", 6.5, Math.hypot(me.x - up.x, me.y - up.y));
      if (seen) tip = seen;
    }
    for (const { twig, me } of now) {
      c.save();
      c.translate(me.x, me.y);
      const [ask, shout] = [twig.text.endsWith("?"), twig.text.endsWith("!")];
      const frame = cartouche(twig.wide, twig.tall, ask);
      c.globalAlpha = Math.min(1, me.frame * 1.4);
      c.fillStyle = shout ? "#26378f" : twig.hue;
      c.beginPath();
      // La couleur est posée un peu à côté du trait, comme une encre passée deux fois.
      frame.forEach(([x, y]) => c.lineTo(x + 4, y + 4));
      c.fill();
      c.fillStyle = shout ? "#ffffff" : "#15204a";
      c.font = FONT;
      c.textAlign = "center";
      c.fillText(twig.text, 0, 6);
      c.globalAlpha = 1;
      c.fillStyle = "#15204a";
      const before: Dot | null = tip;
      const end = draw(frame, me, "frame", twig.depth ? 4.4 : 6.5, (twig.wide + twig.tall) * 2);
      if (tip !== before) tip = [end[0] + me.x, end[1] + me.y];
      c.restore();
    }
    // La plume suit le trait qu'elle est en train de faire, puis se pose au bord de la feuille.
    const busy = tip as Dot | null;
    const spot: Dot = busy ? [cam.x + busy[0] * cam.s, cam.y + busy[1] * cam.s] : flourish < 1 ? (loops[Math.floor(flourish * 399)] ?? [0, 0]) : [home.width - (narrow ? 72 : 50), box.bottom - home.top - 8];
    const hand = (pen.current ??= spot);
    const quick = still ? 1 : 1 - Math.exp(-delta * (busy || flourish < 1 ? 30 : 4));
    pen.current = [hand[0] + (spot[0] - hand[0]) * quick, hand[1] + (spot[1] - hand[1]) * quick];
    c.setTransform(dpr, 0, 0, dpr, pen.current[0] * dpr, pen.current[1] * dpr);
    c.rotate(0.62);
    c.scale(narrow ? 0.6 : 0.92, narrow ? 0.6 : 0.92);
    holder(c);
    return busy !== null || flourish < 1 || time < 1 || Math.hypot(spot[0] - hand[0], spot[1] - hand[1]) > 0.4 || Math.abs(aim.x - cam.x) + Math.abs(aim.y - cam.y) > 0.3 || now.some(({ twig, me }) => Math.abs(twig.x - me.x) + Math.abs(twig.y - me.y) > 0.3);
  });
  /** Où remettre le curseur une fois le champ récrit. Sans attendre l'image suivante : une lettre tapée vite passerait devant. */
  const caret = useRef<readonly [number, number] | null>(null);
  useLayoutEffect(() => {
    if (caret.current) field.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [plan]);
  const write = (next: string, from?: number, to = from) => {
    if (next !== plan && from !== undefined && to !== undefined) caret.current = [from, to];
    setPlan(next);
    redraw();
  };
  /** Décale la ligne du curseur, ou toutes les lignes choisies, de deux espaces. Elles restent choisies : on peut recommencer. */
  const indent = (way: 1 | -1) => {
    const el = field.current;
    if (!el) return;
    const [from, last] = [el.selectionStart, el.selectionEnd];
    // Une sélection qui s'arrête au tout début d'une ligne ne la compte pas.
    const until = last > from && plan[last - 1] === "\n" ? last - 1 : last;
    const [start, stop] = [from ? plan.lastIndexOf("\n", from - 1) + 1 : 0, plan.indexOf("\n", until)];
    const before = plan.slice(start, stop < 0 ? plan.length : stop);
    const part = before.split("\n").map((line) => (way > 0 ? `  ${line}` : line.replace(/^(?:\t| {1,2})/, ""))).join("\n");
    const at = Math.max(start, until + part.length - before.length);
    write(plan.slice(0, start) + part + plan.slice(start + before.length), from === last ? at : start, at);
  };
  /** L'espace tapée en début de ligne s'affiche plus large : le champ est réécrit, et le curseur doit rester à sa place. */
  const type = (el: HTMLTextAreaElement) => {
    const [at, next] = [el.selectionStart, el.value.replace(/\u2002/g, " ")];
    if (roomy(next) === el.value) write(next);
    else write(next, at);
  };
  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = event.currentTarget;
    if (event.key === "Escape") return setFree(true);
    if (event.key === "Tab" && !free) {
      event.preventDefault();
      return indent(event.shiftKey ? -1 : 1);
    }
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    // La ligne suivante commence au même étage.
    event.preventDefault();
    const at = el.selectionStart;
    const lead = `\n${/^[ \t]*/.exec(plan.slice(plan.lastIndexOf("\n", at - 1) + 1, at))?.[0] ?? ""}`;
    write(plan.slice(0, at) + lead + plan.slice(el.selectionEnd), at + lead.length);
  };
  const carry = () => host.current?.querySelector("canvas")?.toBlob((blob) => {
    if (!blob) return;
    const go = document.createElement("a");
    go.href = URL.createObjectURL(blob);
    go.download = "esquisse.png";
    go.click();
    window.setTimeout(() => URL.revokeObjectURL(go.href), 1000);
  });
  const extra = [..."\n    Un discours\u00a0?"].map((letter, i) => [i ? 55 : 3600, () => setPlan(plan + letter)] as const);
  useTour(table, [...extra, [2200, () => setPicked("sun")], [3400, () => setPicked("across")], [3400, () => setPicked(null)]], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden [&>canvas]:-z-10">
      <div className="px-5 pt-10 pb-14 sm:px-8 lg:px-12">
      <div ref={title} className="mx-auto text-center">
        <h1 className="font-(family-name:--display) text-[clamp(3rem,6.7vw,7rem)] leading-[0.95] font-(--title-weight) tracking-[-0.055em] lg:whitespace-nowrap">Écrivez le plan, le dessin suit</h1>
        <Lead className="mx-auto mt-5 max-w-[46em]!">Une idée par ligne, deux espaces pour une branche. Esquisse range les cadres et tire les traits.</Lead>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2"><Go href="#debut">Commencer une feuille</Go><Go kind="bare" href="#fonctions">Lire les six règles</Go></p>
      </div>
      <div ref={table} data-part="demo" id="demo" className="mx-auto mt-26 grid max-w-[92rem] scroll-mt-10 gap-6 lg:grid-cols-[21rem_1fr] lg:gap-10">
        <div className="flex flex-col rounded-(--round) border-2 border-(--ink) bg-(--card)">
          <label className="flex flex-1 flex-col p-5 pb-2 font-semibold">Votre plan<textarea ref={field} value={roomy(plan)} spellCheck={false} rows={12} onKeyDown={keys} onFocus={() => setFree(false)} onChange={(e) => type(e.currentTarget)} className={join(RING, "mt-2 w-full flex-1 resize-none rounded-[6px] bg-transparent text-[1rem] leading-[1.6] font-normal")} /></label>
          <div className="flex flex-wrap gap-2 border-t border-(--line) p-3">
            <Act kind="line" className="grow" onClick={() => indent(-1)}>Vers la gauche</Act>
            <Act kind="line" className="grow" onClick={() => indent(1)}>Vers la droite</Act>
            <p className="w-full px-1 text-[0.9375rem] text-(--soft)">{free ? "La touche Tabulation passe au bouton suivant." : "Tabulation décale la ligne. Échap rend la touche."}</p>
          </div>
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Choice label="La disposition" options={[["tree", "En arbre"], ["across", "En travers"], ["sun", "En soleil"], ["stairs", "En escalier"]]} value={shape} onChange={(next) => { setPicked(next); redraw(); }} item="bg-(--card)" />
            <Act kind="line" className="bg-(--card)" onClick={carry}>Emporter l’image</Act>
          </div>
          <div ref={sheet} aria-hidden className="mt-4 h-[36rem] sm:h-[30rem] lg:h-[29rem]" />
        </div>
      </div>
      </div>
    </section>
  );
}

/** Une esperluette, faite d'un seul trait : on change la tenue de la plume, pas le chemin. */
const AMP: readonly Dot[] = [[104, 101], [84, 80], [58, 52], [40, 30], [37, 12], [50, 2], [64, 9], [62, 26], [40, 45], [18, 64], [10, 84], [22, 101], [46, 101], [70, 84], [84, 62], [98, 55]];
function Slant({ angle, onAngle }: { angle: number; onAngle: (angle: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [nib, setNib] = useState(13);
  useDrawing(host, (c, { width, height }) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    const s = Math.min(width / 300, height / 122);
    c.setTransform(s, 0, 0, s, width / 2 - 150 * s, height / 2 - 52 * s);
    c.fillStyle = "#ffffff";
    c.translate(96, 0);
    sweep(c, through(AMP), nib, angle);
    // Deux volutes l'encadrent, tracées par la même main.
    for (const way of [1, -1]) {
      c.setTransform(s * way, 0, 0, s, width / 2, height / 2 - 52 * s);
      sweep(c, Array.from({ length: 120 }, (_, i) => { const [u, a] = [i / 119, (i / 119) * 11]; return [66 + u * 58 + Math.cos(a) * 26 * (1 - u) * 0.9, 54 + Math.sin(a) * 34 * (1 - u) + u * 8] as Dot; }), nib * 0.5, way > 0 ? angle : Math.PI - angle);
    }
    return false;
  });
  return (
    <Part name="extra" tone="tint" className="overflow-hidden" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.7fr]">
      <div>
        <Title>Tout est dans le poignet</Title>
        <Lead className="mt-5">Nos traits ont des pleins et des déliés, comme à l’école. Penchez la plume&nbsp;: ce dessin change, et tous les cadres du haut de page avec lui.</Lead>
        <Dial className="mt-8" label="Angle de la plume" shown={`${Math.round((angle * 180) / Math.PI)}°`} value={Math.round((angle * 180) / Math.PI)} min={0} max={90} onChange={(v) => onAngle((v * Math.PI) / 180)} />
        <Dial label="Largeur du bec" shown={nib < 8 ? "Fin" : nib < 16 ? "Moyen" : "Large"} value={nib} min={3} max={24} onChange={setNib} />
      </div>
      <div ref={host} aria-hidden className="relative h-72 sm:h-[30rem]" />
    </Part>
  );
}

const Rule = ({ d, fill }: { d: string; fill?: string }) => <svg viewBox="0 0 96 56" aria-hidden className="h-16 fill-none stroke-(--ink) stroke-[4] [stroke-linecap:round] [stroke-linejoin:round]">{fill && <path d={fill} className="fill-(--line) stroke-none" />}<path d={d} /></svg>;

export function EsquissePage() {
  const [angle, setAngle] = useState((42 * Math.PI) / 180);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--ink)"><path d="M3 21C6 14 9 6 20 2C22 9 16 16 8 17L20 5L6 17.5Z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Esquisse" mark={mark} links={[["La table", "#demo"], ["Les règles", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} notes={["Un plan, un dessin", "Il y en a six", "Il n’y en a qu’un", "Six aussi"]} act={["Commencer une feuille", "#debut"]} />
      <main>
        <Desk angle={angle} />
        <Columns
          tone="card"
          title="Six règles, et vous savez dessiner"
          lead="Elles marchent déjà dans la feuille du haut. Essayez-les."
          items={[
            { title: "Une ligne, un cadre", text: "Il prend la largeur de vos mots. Vous n’étirez rien, vous n’alignez rien.", figure: <Rule fill="M12 16H88V46H12Z" d="M8 12H84V42H8Z" /> },
            { title: "Deux espaces, une branche", text: "La ligne se range sous celle d’avant. Retirez-les, elle remonte d’un étage.", figure: <Rule d="M12 6V44H40M12 24H40M52 24H88M52 44H78" /> },
            { title: "Une branche, une couleur", text: "Ses feuilles la prennent toutes. Changez-les de branche, elles changent de couleur.", figure: <Rule fill="M12 22H40V42H12ZM60 8H92V26H60ZM60 38H92V56H60Z" d="M8 18H36V38H8ZM56 4H88V22H56ZM56 34H88V52H56ZM36 28H46M56 13H46V43H56" /> },
            { title: "Un point d’interrogation, un losange", text: "Une question n’est pas une étape. Elle a donc une autre forme.", figure: <Rule fill="M48 8L88 32L48 56L8 32Z" d="M48 4L88 28L48 52L8 28Z" /> },
            { title: "Un point d’exclamation, un cadre plein", text: "Pour ce qui presse. Un par feuille suffit, deux si le bail est signé.", figure: <Rule fill="M8 12H88V44H8Z" d="M8 12H88V44H8ZM20 28H70" /> },
            { title: "Tout bouge, rien ne se perd", text: "Changez de disposition\u00a0: chaque cadre glisse à sa nouvelle place, avec le même voisin.", figure: <Rule d="M20 14A20 20 0 1 1 18 42M20 14V26M20 14H32M62 28H92M82 18L92 28L82 38" /> },
          ]}
        />
        <Slant angle={angle} onAngle={setAngle} />
        <ProofNames say="Des feuilles griffonnées chez" names={["Maison Quenotte", "Les Toits Bleus", "Lycée du Vallon", "Rémouleurs Associés", "Fanfare Sud"]} note="Noms d’exemple&nbsp;: aucun de ces clients n’existe." />
        <FaqLines
          tone="card"
          title="Six questions, dans l’ordre"
          items={[
            ["Puis-je déplacer un cadre à la main\u00a0?", "Oui. Il reste où vous l’avez posé, et les autres se rangent autour de lui."],
            ["Que devient un très gros plan\u00a0?", "Au-delà de deux cents lignes, les branches se replient. Vous ouvrez celle qui vous intéresse."],
            ["Et si je colle une liste d’ailleurs\u00a0?", "Tirets, puces, tabulations\u00a0: nous lisons les retraits, le reste est ignoré."],
            ["Travaille-t-on à plusieurs\u00a0?", "Oui, chacun son curseur, dans le même texte. Le dessin attend que tout le monde ait fini sa phrase."],
            ["Comment sort-on une feuille\u00a0?", "En image, en PDF, ou en texte. Le texte se relit dans vingt ans, même sans nous."],
            ["Un écran suffit-il\u00a0?", "Un téléphone aussi. L’arbre y descend en escalier, et les mots gardent leur taille."],
          ]}
        />
        <PlanSingle title="Le prix, au singulier" price="4&nbsp;€" per="par mois et par personne qui dessine" lead="Regarder, commenter et recopier est gratuit, pour tout le monde, sans compte." points={["Autant de feuilles que vous voulez", "Images et PDF, sans filigrane", "Les trente premiers jours offerts"]} act="Commencer une feuille" note="Une personne qui n’a rien dessiné du mois n’est pas comptée." />
        <EndQuiet title="Il suffit d’une première ligne" act={["L’écrire maintenant", "#demo"]} />
      </main>
      <FootLine name="Esquisse" mark={mark} links={[["La table", "#demo"], ["Les règles", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Esquisse, ses clients et son prix sont imaginaires. Le rangement des cadres et les pleins de la plume sont calculés dans la page&nbsp;; la méthode est celle que Reingold et Tilford ont publiée en 1981." />
    </div>
  );
}
