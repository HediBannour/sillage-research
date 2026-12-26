"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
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

/** Du texte en colonnes, sans cadre ni image : pour dire peu de choses, bien. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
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

/** Une phrase, puis les noms sur une ligne. Chacun a son signe. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
