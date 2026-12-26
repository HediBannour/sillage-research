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

// --- The pen -----------------------------------------------------------------
/** A broad nib, held at an angle, sweeps along its path: a thin line when it slides its own way, a thick one when it goes across. */
function sweep(c: CanvasRenderingContext2D, path: readonly Dot[], nib: number, angle: number, part = 1): Dot {
  const [nx, ny] = [(Math.cos(angle) * nib) / 2, (-Math.sin(angle) * nib) / 2];
  const last = (path.length - 1) * part;
  let tip = path[0] ?? [0, 0];
  c.beginPath();
  for (let i = 0; i < last; i++) {
    const [a, b, k] = [path[i], path[i + 1], Math.min(1, last - i)];
    if (!a || !b) break;
    const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    // The same winding everywhere, otherwise two pieces that overlap cancel each other out.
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
/** A supple curve that goes through every point. */
const through = (dots: readonly Dot[]): Dot[] => dots.slice(0, -1).flatMap((b, i) => {
  const [a, c] = [dots[i - 1] ?? b, dots[i + 1] ?? b];
  const d = dots[i + 2] ?? c;
  return curve(b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c, 14);
});
/** A frame drawn in a single stroke: round corners, and the end slightly overshoots the start. */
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

// --- From outline to tree ----------------------------------------------------
const PLAN = `Open a bookstore
  The place
    A street corner
    Paint it green!
  The books
    Novels
    Gardening shelf
  Opening day
    Some cider
    A cat?`;
const HUES = ["#ffc4ce", "#c7d3ff", "#ffdf9b", "#bfe8d2", "#e3cbf5"];
interface Twig {
  key: string;
  text: string;
  depth: number;
  hue: string;
  /** The room a frame takes, tips included: a diamond takes more than a rectangle. */
  wide: number;
  tall: number;
  kids: Twig[];
  up: Twig | null;
  x: number;
  y: number;
}
const [TALL, FONT] = [36, "600 17px 'Familjen Grotesk Variable', sans-serif"];
/** Two spaces, one branch. The first line is the trunk; a line indented too far hooks onto the one before. The bullets of a pasted list are dropped. */
function read(plan: string, c: CanvasRenderingContext2D): Twig[] {
  const all: Twig[] = [];
  const used = new Map<string, number>();
  c.font = FONT;
  for (const line of plan.replace(/\t/g, "  ").split("\n")) {
    const whole = line.trim().replace(/^[-*•–]\s+/, "");
    if (!whole) continue;
    // A line that is too long says so, and keeps the mark that decides its shape.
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
/** Reingold and Tilford, 1981: each branch slides against the previous one until they touch, on every level at once. */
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
/** Fits the whole outline in a sheet of this proportion. Returns the sun's pose: its oval and where it starts. */
function place(all: readonly Twig[], shape: Shape, ratio = 1.9, held: Dot = [1.9, 0]): Dot {
  const root = all[0];
  if (!root) return held;
  const across = shape === "across";
  const edge = settle(root, (one) => (across ? one.tall : one.wide), across ? 14 : 20);
  const [start, end] = [Math.min(...edge.map(([a]) => a)), Math.max(...edge.map(([, b]) => b))];
  for (const twig of all) twig.x += twig.up?.x ?? 0;
  if (shape === "tree") for (const twig of all) twig.y = twig.depth * 128;
  // On a phone, one line per level: the text keeps its size.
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
  /** The oval opens until nothing touches and every line can be seen. Returns the size the text will have. */
  const open = ([oval, from]: Dot) => {
    for (let r = 60; r < 600; r += 6) {
      all.forEach((twig, i) => Object.assign(twig, { x: Math.cos(from + (turns[i] ?? 0)) * r * twig.depth * oval, y: Math.sin(from + (turns[i] ?? 0)) * r * twig.depth }));
      if (!all.some((a, i) => all.some((b, j) => j > i && Math.abs(a.x - b.x) < (a.wide + b.wide) / 2 + (b.up === a ? 28 : 10) && Math.abs(a.y - b.y) < (a.tall + b.tall) / 2 + 12))) break;
    }
    const [[l, r], [t, b]] = [extent(all, "x", "wide"), extent(all, "y", "tall")];
    return Math.min(ratio / (r - l), 1 / (b - t));
  };
  // It turns and stretches to write as large as possible. The previous pose keeps an edge: no weathervane at every letter.
  let best = { size: open(held) * 1.12, pose: held };
  for (const oval of [0.5, 0.65, 0.8, 1.1, 1.5, 1.9, 2.3]) for (let k = -3; k < 3; k++) {
    const pose: Dot = [oval, (k * Math.PI) / 6];
    const size = open(pose);
    if (size > best.size) best = { size, pose };
  }
  open(best.pose);
  return best.pose;
}
/** The path from one branch to the next, with the swing the layout calls for. */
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
/** The penholder, its tip at the origin. */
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
/** In the sheet, indentation shows: its spaces are displayed twice as wide, one for one. */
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
  /** Where each frame stands: its place, which slides, and the share of its line already inked. */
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
    // We only rearrange when something changes: the outline, the shape, the sheet, or the font that has just arrived.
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
    // Schoolbook loops, from one edge to the other, shrinking along the way.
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
      // The color is laid slightly off the line, like an ink printed in two passes.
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
    // The pen follows the line it is drawing, then rests at the edge of the sheet.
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
  /** Where to put the caret back once the field is rewritten. Without waiting for the next frame: a letter typed quickly would get ahead of it. */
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
  /** Shifts the cursor's line, or every selected line, by two spaces. They stay selected: you can do it again. */
  const indent = (way: 1 | -1) => {
    const el = field.current;
    if (!el) return;
    const [from, last] = [el.selectionStart, el.selectionEnd];
    // A selection that stops at the very start of a line does not count that line.
    const until = last > from && plan[last - 1] === "\n" ? last - 1 : last;
    const [start, stop] = [from ? plan.lastIndexOf("\n", from - 1) + 1 : 0, plan.indexOf("\n", until)];
    const before = plan.slice(start, stop < 0 ? plan.length : stop);
    const part = before.split("\n").map((line) => (way > 0 ? `  ${line}` : line.replace(/^(?:\t| {1,2})/, ""))).join("\n");
    const at = Math.max(start, until + part.length - before.length);
    write(plan.slice(0, start) + part + plan.slice(start + before.length), from === last ? at : start, at);
  };
  /** A space typed at the start of a line shows wider: the field is rewritten, and the cursor has to stay where it was. */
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
    // The next line starts on the same level.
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
  const extra = [..."\n    A speech?"].map((letter, i) => [i ? 55 : 3600, () => setPlan(plan + letter)] as const);
  useTour(table, [...extra, [2200, () => setPicked("sun")], [3400, () => setPicked("across")], [3400, () => setPicked(null)]], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden [&>canvas]:-z-10">
      <div className="px-5 pt-10 pb-14 sm:px-8 lg:px-12">
      <div ref={title} className="mx-auto text-center">
        <h1 className="font-(family-name:--display) text-[clamp(3rem,6.7vw,7rem)] leading-[0.95] font-(--title-weight) tracking-[-0.055em] lg:whitespace-nowrap">Write the outline, the drawing follows</h1>
        <Lead className="mx-auto mt-5 max-w-[46em]!">One idea per line, two spaces for a branch. Esquisse lays out the boxes and draws the lines.</Lead>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2"><Go href="#debut">Start a sheet</Go><Go kind="bare" href="#fonctions">Read the six rules</Go></p>
      </div>
      <div ref={table} data-part="demo" id="demo" className="mx-auto mt-26 grid max-w-[92rem] scroll-mt-10 gap-6 lg:grid-cols-[21rem_1fr] lg:gap-10">
        <div className="flex flex-col rounded-(--round) border-2 border-(--ink) bg-(--card)">
          <label className="flex flex-1 flex-col p-5 pb-2 font-semibold">Your outline<textarea ref={field} value={roomy(plan)} spellCheck={false} rows={12} onKeyDown={keys} onFocus={() => setFree(false)} onChange={(e) => type(e.currentTarget)} className={join(RING, "mt-2 w-full flex-1 resize-none rounded-[6px] bg-transparent text-[1rem] leading-[1.6] font-normal")} /></label>
          <div className="flex flex-wrap gap-2 border-t border-(--line) p-3">
            <Act kind="line" className="grow" onClick={() => indent(-1)}>Shift left</Act>
            <Act kind="line" className="grow" onClick={() => indent(1)}>Shift right</Act>
            <p className="w-full px-1 text-[0.9375rem] text-(--soft)">{free ? "The Tab key now moves to the next button." : "Tab shifts the line. Esc gives the key back."}</p>
          </div>
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Choice label="Layout" options={[["tree", "As a tree"], ["across", "Sideways"], ["sun", "As a sun"], ["stairs", "As a staircase"]]} value={shape} onChange={(next) => { setPicked(next); redraw(); }} item="bg-(--card)" />
            <Act kind="line" className="bg-(--card)" onClick={carry}>Take the image</Act>
          </div>
          <div ref={sheet} aria-hidden className="mt-4 h-[36rem] sm:h-[30rem] lg:h-[29rem]" />
        </div>
      </div>
      </div>
    </section>
  );
}

/** An ampersand, made of a single stroke: you change the way the pen is held, not the path. */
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
    // Two flourishes frame it, drawn by the same hand.
    for (const way of [1, -1]) {
      c.setTransform(s * way, 0, 0, s, width / 2, height / 2 - 52 * s);
      sweep(c, Array.from({ length: 120 }, (_, i) => { const [u, a] = [i / 119, (i / 119) * 11]; return [66 + u * 58 + Math.cos(a) * 26 * (1 - u) * 0.9, 54 + Math.sin(a) * 34 * (1 - u) + u * 8] as Dot; }), nib * 0.5, way > 0 ? angle : Math.PI - angle);
    }
    return false;
  });
  return (
    <Part name="extra" tone="tint" className="overflow-hidden" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.7fr]">
      <div>
        <Title>It’s all in the wrist</Title>
        <Lead className="mt-5">Our lines have thick strokes and thin ones, the way we learned in school. Tilt the pen: this drawing changes, and so does every box at the top of the page.</Lead>
        <Dial className="mt-8" label="Pen angle" shown={`${Math.round((angle * 180) / Math.PI)}°`} value={Math.round((angle * 180) / Math.PI)} min={0} max={90} onChange={(v) => onAngle((v * Math.PI) / 180)} />
        <Dial label="Nib width" shown={nib < 8 ? "Fine" : nib < 16 ? "Medium" : "Broad"} value={nib} min={3} max={24} onChange={setNib} />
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
      <NavIndex name="Esquisse" mark={mark} links={[["The desk", "#demo"], ["The rules", "#fonctions"], ["The price", "#tarifs"], ["Questions", "#questions"]]} notes={["One outline, one drawing", "There are six", "There’s only one", "Six as well"]} act={["Start a sheet", "#debut"]} />
      <main>
        <Desk angle={angle} />
        <Columns
          tone="card"
          title="Six rules, and you can draw"
          lead="They already work in the sheet at the top. Try them."
          items={[
            { title: "One line, one box", text: "It’s as wide as your words. You stretch nothing, you align nothing.", figure: <Rule fill="M12 16H88V46H12Z" d="M8 12H84V42H8Z" /> },
            { title: "Two spaces, one branch", text: "The line tucks under the one before. Take them out, it moves back up a level.", figure: <Rule d="M12 6V44H40M12 24H40M52 24H88M52 44H78" /> },
            { title: "One branch, one color", text: "Every leaf on it takes that color. Move them to another branch, and they change.", figure: <Rule fill="M12 22H40V42H12ZM60 8H92V26H60ZM60 38H92V56H60Z" d="M8 18H36V38H8ZM56 4H88V22H56ZM56 34H88V52H56ZM36 28H46M56 13H46V43H56" /> },
            { title: "A question mark, a diamond", text: "A question isn’t a step. So it gets a shape of its own.", figure: <Rule fill="M48 8L88 32L48 56L8 32Z" d="M48 4L88 28L48 52L8 28Z" /> },
            { title: "An exclamation point, a solid box", text: "For whatever is pressing. One per sheet is enough, two if the lease is signed.", figure: <Rule fill="M8 12H88V44H8Z" d="M8 12H88V44H8ZM20 28H70" /> },
            { title: "Everything moves, nothing gets lost", text: "Change the layout: each box slides to its new place, next to the same neighbor.", figure: <Rule d="M20 14A20 20 0 1 1 18 42M20 14V26M20 14H32M62 28H92M82 18L92 28L82 38" /> },
          ]}
        />
        <Slant angle={angle} onAngle={setAngle} />
        <ProofNames say="Sheets scribbled at" names={["Maison Quenotte", "Blue Roofs", "Vallon High School", "Knife Grinders & Partners", "South Brass Band"]} note="Sample names: none of these customers exist." />
        <FaqLines
          tone="card"
          title="Six questions, in order"
          items={[
            ["Can I move a box by hand?", "Yes. It stays where you put it, and the others arrange themselves around it."],
            ["What happens to a very large outline?", "Past two hundred lines, branches fold up. You open the one you care about."],
            ["What if I paste a list from somewhere else?", "Dashes, bullets, tabs: we read the indentation and ignore the rest."],
            ["Can several of us work on it?", "Yes, everyone with their own cursor, in the same text. The drawing waits until everyone has finished their sentence."],
            ["How do I get a sheet out?", "As an image, a PDF or text. The text will still be readable in twenty years, even without us."],
            ["Do I need a big screen?", "A phone will do. The tree turns into a staircase there, and the words keep their size."],
          ]}
        />
        <PlanSingle title="The price, in the singular" price="€4" per="per month, per person who draws" lead="Looking, commenting and copying are free, for everyone, no account needed." points={["As many sheets as you like", "Images and PDFs, no watermark", "The first thirty days free"]} act="Start a sheet" note="Someone who drew nothing all month doesn’t count." />
        <EndQuiet title="All it takes is a first line" act={["Write it now", "#demo"]} />
      </main>
      <FootLine name="Esquisse" mark={mark} links={[["The desk", "#demo"], ["The rules", "#fonctions"], ["The price", "#tarifs"]]} note="Demo page. Esquisse, its customers and its price are imaginary. The layout of the boxes and the thick strokes of the pen are computed in the page; the method is the one Reingold and Tilford published in 1981." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/** A table of contents at the top of the page: each entry says what it holds. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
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

/** One sentence, one link, a lot of white space. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
    </Part>
  );
}

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** A single line. */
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

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** One question per row, the answer beside it: the honesty table. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Text in columns, without a frame or an image: to say few things, well. */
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

/** A single price, said big. Nothing to compare. */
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Mounts a 2D scene in `host`, which must be positioned. */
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** One sentence, then the names on a line. Each has its sign. */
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
