"use client";

import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eaf2fb",
  card: "#ffffff",
  ink: "#0d1f3d",
  soft: "#465a7c",
  line: "#c3d5ec",
  tint: "#1c5fd1",
  onTint: "#ffffff",
  display: "'Gabarito Variable', Gabarito, sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 20,
  press: 12,
  weight: 700,
  track: -0.03,
  lead: 1,
  size: 4,
};
const SQUARES = "linear-gradient(#d3e2f5 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, #d3e2f5 1px, transparent 1px) 0 0 / 28px 28px";
const dice = (n: number) => {
  const s = Math.sin(n * 53.9 + 8.1) * 43758.5;
  return s - Math.floor(s);
};

// --- Bringing notes together --------------------------------------------------
const IDEAS = ["A bench outside the school", "More trees on the south side", "A bus after 9\u00a0pm", "Racks for the bikes", "Fix the fountain", "A market on Wednesdays", "Benches with backs", "The Sunday bus", "Where do I park my bike?", "Plant some fruit trees", "Cover the market, it rains", "One bench in the sun, one under a roof", "Light the fountain at night", "A real bus shelter", "Shade for the market", "A bike lane for kids"];
const SMALL = new Set("the and for with without who what that when where her his its our your more near next after before under over some one two side real outside from".split(" "));
/** A word brought back to its root: no accent, no plural, no final e. */
const stem = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").replace(/[sx]$/, "").replace(/e$/, "");
const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word.length > 2 && !SMALL.has(word));
interface Theme {
  label: string;
  ids: readonly number[];
}
/** Each note becomes one weight per word, heavier when the word is rare; two notes are close when their weights point the same way. */
function likeness(texts: readonly string[]) {
  const bags = texts.map((text) => new Map(wordsOf(text).map((word) => [stem(word), word])));
  const many = (key: string) => bags.filter((bag) => bag.has(key)).length;
  const weights = bags.map((bag) => new Map([...bag.keys()].map((key) => [key, Math.log((texts.length + 1) / many(key))])));
  const size = weights.map((bag) => Math.hypot(...bag.values()) || 1);
  const near = weights.map((a, i) => weights.map((b, j) => [...a].reduce((sum, [key, v]) => sum + v * (b.get(key) ?? 0), 0) / ((size[i] ?? 1) * (size[j] ?? 1))));
  return { bags, near };
}
/** The two closest heaps keep being merged, as long as something brings them together. The heap takes the word it shares most. */
function themes(texts: readonly string[]): readonly Theme[] {
  const { bags, near } = likeness(texts);
  const heaps = texts.map((_, id) => [id]);
  for (;;) {
    let best = { close: 0.1, a: -1, b: -1 };
    heaps.forEach((one, a) => heaps.forEach((two, b) => {
      if (b <= a) return;
      const close = one.reduce((sum, i) => sum + two.reduce((all, j) => all + (near[i]?.[j] ?? 0), 0), 0) / (one.length * two.length);
      if (close > best.close) best = { close, a, b };
    }));
    if (best.a < 0) break;
    heaps[best.a]?.push(...(heaps.splice(best.b, 1)[0] ?? []));
  }
  const named = heaps.filter((heap) => heap.length > 1).map((ids) => {
    const shared = new Map<string, number>();
    for (const id of ids) for (const key of bags[id]?.keys() ?? []) shared.set(key, (shared.get(key) ?? 0) + 1);
    const key = [...shared].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    // Between singular and plural, the longer one is shown.
    const label = ids.map((id) => bags[id]?.get(key) ?? "").reduce((a, b) => (b.length > a.length ? b : a));
    return { label, ids };
  });
  // The sun holds eight heaps: beyond that, the smallest ones join the lone notes.
  named.sort((a, b) => b.ids.length - a.ids.length);
  const alone = [...heaps.flatMap((heap) => (heap.length > 1 ? [] : heap)), ...named.slice(7).flatMap(({ ids }) => ids)];
  return [...named.slice(0, 7), ...(alone.length ? [{ label: "odd ones out", ids: alone }] : [])];
}

// --- The mural: a street, in sticky notes -------------------------------------
const [ACROSS, DOWN] = [72, 40];
const SUN = { x: 55.5, y: 12.5, r: 11.6 };
/** The street is painted very small, one dot per note; each dot becomes a note of its color. */
function street(): readonly string[] {
  const c = Object.assign(document.createElement("canvas"), { width: ACROSS, height: DOWN }).getContext("2d", { willReadFrequently: true });
  if (!c) return [];
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  box("#a8d5ff", 0, 0, ACROSS, DOWN);
  for (const [x, y, w] of [[4, 4, 9], [6, 3, 5], [25, 7, 10], [28, 6, 5], [36, 2, 6]] as const) box("#ffffff", x, y, w, 2);
  const houses = [["#ff7fa8", "#c72c62", 1, 15, 11], ["#ffd23f", "#e8890c", 12, 11, 9], ["#4f86f0", "#1b3f9c", 21, 17, 11], ["#ff9a4a", "#c9480f", 32, 13, 9]] as const;
  houses.forEach(([wall, roof, x, y, w], i) => {
    box(wall, x, y, w, 34 - y);
    for (let k = 0; k < 4; k++) box(roof, x + k, y - 1 - k, w - 2 * k, 1);
    for (let row = y + 2; row < 27; row += 4) for (let at = x + 1; at < x + w - 2; at += 3) box((row + at + i) % 5 ? "#fff6d6" : "#22315c", at, row, 2, 2);
    box("#22315c", x + Math.floor(w / 2) - 1, 29, 3, 5);
  });
  // The market, under its striped awnings, and the big tree.
  for (let x = 47; x < 71; x++) box(Math.floor(x / 2) % 2 ? "#ffffff" : "#ee3d4f", x, 25, 1, 3);
  box("#7b4a21", 48, 28, 1, 6);
  box("#7b4a21", 69, 28, 1, 6);
  for (let x = 50; x < 68; x += 2) box(["#ff9a4a", "#5fc46b", "#ffd23f", "#ee3d4f"][(x / 2) % 4] ?? "", x, 30, 2, 2);
  box("#c98a4b", 49, 32, 20, 2);
  box("#7b4a21", 43, 22, 2, 13);
  for (const [color, x, y, r] of [["#1f9d57", 44, 17, 6], ["#46c077", 42, 15, 3.6], ["#79d998", 41, 13.5, 1.8]] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  box("#ffe0b0", 0, 34, ACROSS, 2);
  box("#7d8bb8", 0, 36, ACROSS, 4);
  for (let x = 2; x < ACROSS; x += 7) box("#ffffff", x, 38, 3, 1);
  box("#1c5fd1", 8, 31, 17, 6);
  box("#d9ecff", 9, 32, 15, 2);
  box("#0d1f3d", 10, 37, 3, 1);
  box("#0d1f3d", 20, 37, 3, 1);
  const data = c.getImageData(0, 0, ACROSS, DOWN).data;
  return Array.from({ length: ACROSS * DOWN }, (_, i) => {
    const [x, y] = [i % ACROSS, Math.floor(i / ACROSS)];
    if (Math.hypot(x + 0.5 - SUN.x, y + 0.5 - SUN.y) < SUN.r + 0.4) return "";
    const shade = 0.93 + dice(i) * 0.12;
    return `rgb(${[0, 1, 2].map((k) => Math.min(255, Math.round((data[i * 4 + k] ?? 0) * shade))).join(" ")})`;
  });
}
const SAID = ["bread", "shade", "bench", "bike", "Monday", "cat", "water", "south", "bus", "party", "game", "linden", "coffee", "book", "snow", "bridge"];
/** The notes of the street, seen by a camera: what is out of frame is not drawn. */
function mosaic(c: CanvasRenderingContext2D, notes: readonly string[], s: number, ox: number, oy: number, width: number, height: number) {
  const [from, to] = [Math.max(0, Math.floor(-ox / s)), Math.min(ACROSS, Math.ceil((width - ox) / s))];
  c.textAlign = "center";
  for (let y = Math.max(0, Math.floor(-oy / s)); y < Math.min(DOWN, Math.ceil((height - oy) / s)); y++)
    for (let x = from; x < to; x++) {
      const i = y * ACROSS + x;
      const color = notes[i];
      if (!color) continue;
      const turn = (dice(i + 3000) - 0.5) * 0.17;
      c.setTransform(Math.cos(turn) * s, Math.sin(turn) * s, -Math.sin(turn) * s, Math.cos(turn) * s, ox + (x + 0.5) * s, oy + (y + 0.5) * s);
      c.fillStyle = color;
      c.fillRect(-0.48, -0.48, 0.96, 0.96);
      c.fillStyle = "rgb(13 31 61 / 0.13)";
      c.fillRect(-0.48, 0.4, 0.96, 0.08);
      if (s < 30) continue;
      c.fillStyle = "rgb(13 31 61 / 0.62)";
      c.font = "600 0.24px 'Gabarito Variable', sans-serif";
      c.fillText(SAID[(i * 7) % SAID.length] ?? "", 0, 0.06);
    }
  c.setTransform(1, 0, 0, 1, 0, 0);
}

const NOTE = 2.75;
interface Spot {
  x: number;
  y: number;
  turn: number;
}
/** A heap's place, on two rows: three abreast, or four, closer together, once there are seven. */
const heapAt = (g: number, many: number) => {
  const [across, pitch] = many > 6 ? [4, 5.7] : [3, 6.3];
  return { x: SUN.x + ((g % across) - (across - 1) / 2) * pitch, y: SUN.y + Math.floor(g / across) * 6.9, slip: many > 6 ? 0 : 1.1 };
};
/** Where each note goes: loose in the sun, in line, or in heaps. */
function places(count: number, groups: readonly Theme[] | null): readonly Spot[] {
  if (!groups) {
    const rows = [5, 6, 5, 5, 3];
    return rows.flatMap((many, row) => Array.from({ length: many }, (_, k) => {
      const i = rows.slice(0, row).reduce((sum, n) => sum + n, k);
      return { x: SUN.x + (k - (many - 1) / 2) * 3.35 + (dice(i + 7) - 0.5) * 0.5, y: SUN.y - 4.9 + row * 3.4 + (dice(i + 30) - 0.5) * 0.7, turn: (dice(i) - 0.5) * 0.24 };
    })).slice(0, count);
  }
  const spots: Spot[] = [];
  groups.forEach(({ ids }, g) => ids.forEach((id, k) => {
    const heap = heapAt(g, groups.length);
    spots[id] = { x: heap.x - 1.4 + (k % 2) * 2.85 + (Math.floor(k / 2) % 2) * heap.slip, y: heap.y - 4.9 + Math.floor(k / 2) * 2.5 + (k % 2) * 0.3, turn: (dice(id + 60) - 0.5) * 0.12 };
  }));
  return spots;
}
const TEAM = [["Zélie", "#d6336c"], ["Augustin", "#0b7a4b"], ["Ms. Faye", "#a34700"]] as const;
const [FAR, NEAR] = [{ x: 36, y: 20, wide: 74 }, { x: SUN.x, y: SUN.y - 1.7, wide: 24 }];

function Wall() {
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const notes = useRef<readonly string[]>([]);
  const eye = useRef({ ...FAR });
  const goal = useRef({ ...FAR });
  /** The width we aim for, once the frame is taken into account: the zoom and the fingers start from it. */
  const reach = useRef(FAR.wide);
  const spots = useRef<Spot[]>([]);
  const fingers = useRef(new Map<number, readonly [number, number]>());
  const [ideas, setIdeas] = useState<readonly string[]>(IDEAS);
  const [sorted, setSorted] = useState(false);
  const [votes, setVotes] = useState<Readonly<Record<string, number>>>({});
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(180);
  const full = ideas.length > 23;
  const groups = themes(ideas);
  const goals = places(ideas.length, sorted ? groups : null);
  // One more note can rename a heap: its points then come back to your hand.
  const spent = groups.reduce((sum, { label }) => sum + (votes[label] ?? 0), 0);
  const vote = (label: string) => spent < 3 && setVotes({ ...votes, [label]: (votes[label] ?? 0) + 1 });
  useEffect(() => {
    if (!until) return;
    const tick = window.setInterval(() => {
      const rest = Math.max(0, Math.round((until - Date.now()) / 1000));
      setLeft(rest);
      if (!rest) setUntil(0);
    }, 200);
    return () => window.clearInterval(tick);
  }, [until]);
  const redraw = useDrawing(board, (c, { width, height, dpr, time, delta, still }) => {
    if (!notes.current.length) notes.current = street();
    const [now, aim, ease] = [eye.current, goal.current, still ? 1 : 1 - Math.exp(-delta * 3.2)];
    // The framing is as tight as it can be: height counts as much as width. On a phone, we move in close enough to read, and step back to sort.
    const small = width / dpr < 560;
    const read = small && !sorted && aim.wide === NEAR.wide;
    const wide = aim.wide === FAR.wide ? Math.max(small ? 60 : FAR.wide, (42 * width) / height) : aim.wide === NEAR.wide ? (read ? 14 : Math.max(NEAR.wide, (17 * width) / height)) : aim.wide;
    reach.current = wide;
    now.wide *= (wide / now.wide) ** ease;
    now.x += (aim.x + (small && aim.wide === FAR.wide ? 6 : 0) - now.x) * ease;
    now.y += (aim.y - (read ? 1.3 : 0) - now.y) * ease;
    const s = width / now.wide;
    const [ox, oy] = [width / 2 - now.x * s, height / 2 - now.y * s];
    c.fillStyle = "#e6f1ff";
    c.fillRect(0, 0, width, height);
    mosaic(c, notes.current, s, ox, oy, width, height);
    const at = (x: number, y: number) => c.setTransform(s, 0, 0, s, ox + x * s, oy + y * s);
    at(SUN.x, SUN.y);
    c.fillStyle = "#ffc928";
    c.beginPath();
    c.arc(0, 0, SUN.r, 0, 7);
    c.fill();
    c.fillStyle = "#ffdb5c";
    c.beginPath();
    c.arc(0, 0, SUN.r - 0.7, 0, 7);
    c.fill();
    c.textAlign = "center";
    c.fillStyle = "#0d1f3d";
    c.font = "700 1.05px 'Gabarito Variable', sans-serif";
    c.fillText("What should change", 0, -9.1);
    c.fillText("on our street?", 0, -7.95);
    goals.forEach((to, id) => {
      const me = (spots.current[id] ??= still || time < 0.3 ? { ...to } : { x: SUN.x, y: SUN.y + 16, turn: 1 });
      const pull = still ? 1 : 1 - Math.exp(-delta * (4 + dice(id) * 3));
      me.x += (to.x - me.x) * pull;
      me.y += (to.y - me.y) * pull;
      me.turn += (to.turn - me.turn) * pull;
      const [cos, sin] = [Math.cos(me.turn) * s, Math.sin(me.turn) * s];
      c.setTransform(cos, sin, -sin, cos, ox + me.x * s, oy + me.y * s);
      c.fillStyle = "rgb(120 72 0 / 0.28)";
      c.fillRect(-NOTE / 2 + 0.1, -NOTE / 2 + 0.16, NOTE, NOTE);
      c.fillStyle = id >= IDEAS.length ? "#ffd0e0" : "#ffffff";
      c.fillRect(-NOTE / 2, -NOTE / 2, NOTE, NOTE);
      if (s < 14) return;
      c.fillStyle = "#0d1f3d";
      c.font = "500 0.45px 'Gabarito Variable', sans-serif";
      const lines = [""];
      for (const word of (ideas[id] ?? "").split(" ")) {
        const longer = `${lines.at(-1)} ${word}`.trim();
        if (c.measureText(longer).width > NOTE - 0.45) lines.push(word);
        else lines[lines.length - 1] = longer;
      }
      lines.slice(0, 4).forEach((line, k) => c.fillText(line, 0, (k - (Math.min(4, lines.length) - 1) / 2) * 0.56 + 0.15));
    });
    if (sorted && s > 10) groups.forEach(({ label }, g) => {
      const heap = heapAt(g, groups.length);
      at(heap.x + 0.15, heap.y - 6.65);
      c.font = "700 0.78px 'Gabarito Variable', sans-serif";
      const half = c.measureText(label).width / 2 + 0.4;
      c.fillStyle = "#1c5fd1";
      c.beginPath();
      c.roundRect(-half, -0.75, half * 2, 1.15, 0.57);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillText(label, 0, 0.08);
    });
    // The others are here too: their arrows keep the same size, up close or far away.
    TEAM.forEach(([name, color], i) => {
      const [x, y] = [now.x + (Math.sin(time * (0.23 + i * 0.06) + i * 2.1) * (small ? 0.24 : 0.36) - (small ? 0.1 : 0)) * now.wide, now.y + Math.cos(time * (0.31 - i * 0.05) + i * 1.7) * now.wide * 0.19];
      c.setTransform(dpr, 0, 0, dpr, ox + x * s, oy + y * s);
      c.fillStyle = color;
      c.strokeStyle = "#ffffff";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, 0);
      for (const [px, py] of [[5, 17], [9, 10], [17, 8]] as const) c.lineTo(px, py);
      c.closePath();
      c.fill();
      c.stroke();
      c.font = "600 14px 'Gabarito Variable', sans-serif";
      c.textAlign = "left";
      c.beginPath();
      c.roundRect(12, 14, c.measureText(name).width + 18, 25, 12);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillText(name, 21, 31);
    });
    c.setTransform(1, 0, 0, 1, 0, 0);
    return true;
  });
  const go = (to: typeof FAR) => {
    Object.assign(goal.current, to);
    redraw();
  };
  const zoom = (by: number) => go({ ...goal.current, wide: Math.min(96, Math.max(7, reach.current * by)) });
  /** One finger moves, two fingers zoom. The page keeps vertical scrolling. */
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const [all, was] = [fingers.current, fingers.current.get(event.pointerId)];
    if (!was) return;
    const spread = () => { const [a, b] = [...all.values()]; return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
    const before = spread();
    all.set(event.pointerId, [event.clientX, event.clientY]);
    const [me, s] = [eye.current, event.currentTarget.clientWidth / eye.current.wide];
    const [dx, dy] = [(event.clientX - was[0]) / s / all.size, (event.clientY - was[1]) / s / all.size];
    const wide = before ? Math.min(96, Math.max(7, (reach.current * before) / spread())) : goal.current.wide;
    // The wall follows the finger right away, without waiting for the camera to catch up.
    Object.assign(me, { x: me.x - dx, y: me.y - dy, ...(before && { wide }) });
    if (before) reach.current = wide;
    go({ x: goal.current.x - dx, y: goal.current.y - dy, wide });
  };
  const keys = (event: KeyboardEvent) => {
    const step = goal.current.wide * 0.12;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (move) go({ ...goal.current, x: goal.current.x + (move[0] ?? 0), y: goal.current.y + (move[1] ?? 0) });
    else if (event.key === "+" || event.key === "-") zoom(event.key === "+" ? 0.72 : 1.4);
    else return;
    event.preventDefault();
  };
  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("idea") ?? "").trim();
    if (!text || full) return;
    setIdeas([...ideas, text]);
    event.currentTarget.reset();
    go(NEAR);
  };
  useTour(host, [[2600, () => go(NEAR)], [2600, () => setSorted(true)], [2400, () => vote("benches")], [500, () => vote("benches")], [500, () => vote("bikes")], [2600, () => go(FAR)]], 0.3);
  const tile = "rounded-(--round) border border-(--line) bg-(--card)";
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <section data-part="hero" className="px-4 pt-5 pb-14 sm:px-6" style={{ background: SQUARES }}>
      <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-[92rem] gap-4 lg:grid-cols-12">
        <div className={join(tile, "flex flex-col p-6 sm:p-8 lg:col-span-4")}>
          <h1 className="font-(family-name:--display) text-[clamp(2.875rem,4.9vw,5rem)] leading-[0.95] font-(--title-weight) tracking-(--title-track)">Take a step back, the idea appears</h1>
          <Lead className="mt-6 lg:mt-auto lg:pt-8">Fresque is a wall with no edges. Up close, everyone sticks up their note. From afar, you finally see what everybody was trying to say.</Lead>
          <Go href="#debut" className="mt-6 self-start">Open a wall</Go>
        </div>
        <div className={join(tile, "relative h-[23rem] overflow-hidden sm:h-[34rem] lg:col-span-8")}>
          <div
            ref={board}
            tabIndex={0}
            role="application"
            aria-label="The wall. The arrow keys move it, plus and minus zoom. The list of notes follows, by theme."
            onKeyDown={keys}
            onPointerDown={(e) => { fingers.current.set(e.pointerId, [e.clientX, e.clientY]); e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={drag}
            onPointerUp={(e) => fingers.current.delete(e.pointerId)}
            onPointerCancel={(e) => fingers.current.delete(e.pointerId)}
            className={join(RING, "absolute inset-0 cursor-grab touch-pan-y rounded-(--round) focus-visible:outline-offset-[-4px]! active:cursor-grabbing")}
          />
          <div className="absolute end-3 bottom-3 flex gap-1.5">
            <Act kind="line" className="bg-(--card) whitespace-nowrap max-[359px]:px-2.5!" onClick={() => go(NEAR)}>Workshop</Act>
            <Act kind="line" className="bg-(--card) whitespace-nowrap max-[359px]:px-2.5!" onClick={() => go(FAR)}>See it all</Act>
            <Act kind="line" className="bg-(--card) px-3!" aria-label="Zoom in" onClick={() => zoom(0.72)}><Glyph name="plus" /></Act>
            <Act kind="line" className="bg-(--card) px-3!" aria-label="Zoom out" onClick={() => zoom(1.4)}><Glyph name="minus" /></Act>
          </div>
          <ul className="sr-only">{groups.map(({ label, ids }) => <li key={label}>{label}: {ids.map((id) => ideas[id]).join("; ")}</li>)}</ul>
        </div>
        <form onSubmit={add} className={join(tile, "p-6 lg:col-span-4")}>
          <label className="block text-[1.25rem] font-semibold">What is missing on your street?<input name="idea" maxLength={44} autoComplete="off" placeholder="A bench to read on" className={join(RING, "mt-3 block h-12 w-full rounded-(--press) border border-(--soft) bg-transparent px-4 text-[1rem] font-normal placeholder:text-(--soft)")} /></label>
          <p className="mt-3 flex flex-wrap gap-2"><Act type="submit" kind="line">{full ? "The wall is full" : "Stick it up"}</Act><Act onClick={() => { setSorted(!sorted); go(NEAR); }}>{sorted ? "Shuffle" : "Sort by theme"}</Act></p>
        </form>
        <div className={join(tile, "p-6 lg:col-span-5")}>
          <div className="flex items-baseline justify-between gap-4"><h2 className="text-[1.25rem] font-semibold">Three points to give</h2><p aria-live="polite" className="text-(--soft)">{spent < 3 ? `${3 - spent} left` : "All given"}</p></div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {groups.map(({ label, ids }) => (
              <li key={label}><button type="button" onClick={() => vote(label)} disabled={spent > 2} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-(--line) px-4 transition-colors duration-150 not-disabled:hover:border-(--ink) disabled:cursor-default", (votes[label] ?? 0) > 0 && "border-(--tint)! bg-[#dce9ff]")}>{label}<span className="text-(--soft)">{ids.length} {ids.length > 1 ? "notes" : "note"}</span><span className="flex gap-1">{Array.from({ length: votes[label] ?? 0 }, (_, i) => <span key={i} className="size-3 rounded-full bg-(--tint)" />)}{(votes[label] ?? 0) > 0 && <span className="sr-only">{votes[label]} {(votes[label] ?? 0) > 1 ? "points" : "point"}</span>}</span></button></li>
            ))}
          </ul>
          <Act kind="bare" className="mt-1" onClick={() => setVotes({})}>Take my points back</Act>
        </div>
        <div className={join(tile, "flex flex-wrap items-center justify-between gap-3 p-6 lg:col-span-3")}>
          <p role="timer" className="font-(family-name:--display) text-[4rem] leading-none font-(--title-weight) tracking-[-0.04em] tabular-nums">{clock}</p>
          <p className="flex flex-wrap gap-2"><Act onClick={() => setUntil(until ? 0 : Date.now() + (left || 180) * 1000)}>{until ? "Pause" : "Start"}</Act><Act kind="line" onClick={() => { setLeft(left + 60); if (until) setUntil(until + 60000); }}>One more minute</Act></p>
        </div>
      </div>
    </section>
  );
}

/** The same wall, in real paper: at the scale of a person 1.70 m tall. */
function Paper() {
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(76);
  const count = Array.from({ length: ACROSS * DOWN }, (_, i) => Math.hypot((i % ACROSS) + 0.5 - SUN.x, Math.floor(i / ACROSS) + 0.5 - SUN.y) >= SUN.r + 0.4).filter(Boolean).length;
  const [wide, tall] = [(ACROSS * size) / 1000, (DOWN * size) / 1000];
  const metre = 100 / 9.2;
  const say = (n: number, digits = 2) => n.toFixed(digits);
  useDrawing(frame, (c, { width, height }) => {
    c.clearRect(0, 0, width, height);
    const s = width / ACROSS;
    mosaic(c, street(), s, 0, 0, width, height);
    c.fillStyle = "#ffd23f";
    c.beginPath();
    c.arc(SUN.x * s, SUN.y * s, SUN.r * s, 0, 7);
    c.fill();
    return false;
  });
  return (
    <Part name="extra" tone="tint" className="overflow-hidden pb-0!">
      <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>In paper, you would need a ladder</Title>
          <Lead className="mt-5">The street at the top of the page has {count.toLocaleString("en-US")} notes. Choose their size: here is the wall, next to a person 1.70&nbsp;m tall.</Lead>
        </div>
        <div>
          <Dial label="Width of a note" shown={`${size}\u00a0mm`} value={size} min={38} max={102} onChange={setSize} />
          <p role="status" className="mt-2 text-[1.25rem] leading-snug font-semibold">{say(wide)} m by {say(tall)} m, and {say((count * (size / 1000) ** 2 * 75) / 1000, 1)} kg of paper <span className="font-normal">(75&nbsp;g per square meter)</span></p>
        </div>
      </div>
      <div aria-hidden className="relative mt-14 aspect-[9.2/4.2] w-full">
        <div ref={frame} style={{ width: `${wide * metre}%`, bottom: "1%" }} className="absolute start-[13%] aspect-[72/40] overflow-hidden bg-[#a8d5ff]" />
        <svg viewBox="0 0 60 170" style={{ height: `${(1.7 / 4.2) * 100}%` }} className="absolute bottom-[1%] start-[2%] fill-(--ink)"><circle cx="30" cy="16" r="15" /><path d="M8 62C8 40 18 34 30 34C44 34 50 42 52 58L58 98C58 104 50 104 48 98L44 74V170H33V112H28V170H16V80L10 104C6 108 0 104 1 98Z" /></svg>
        <svg viewBox="0 0 60 300" style={{ height: `${(Math.max(1.4, tall * 0.92) / 4.2) * 100}%`, left: `${13 + wide * metre * 0.86}%` }} preserveAspectRatio="none" className="absolute bottom-0 w-[4.5%] fill-none stroke-(--ink) stroke-[5] [stroke-linecap:round]"><path vectorEffect="non-scaling-stroke" d="M12 298L24 3M48 298L36 3M14 262H46M16 220H45M18 178H43M20 136H41M21 94H39M23 52H37" /></svg>
        <div className="absolute inset-x-[-50vw] bottom-0 h-1 bg-(--ink)" />
      </div>
    </Part>
  );
}

/** Who is like whom: the real similarity table, ordered by theme. */
const Matrix = () => {
  const order = themes(IDEAS).flatMap(({ ids }) => ids);
  const { near } = likeness(IDEAS);
  return (
    <svg viewBox="-0.6 -0.6 17.2 17.2" role="img" aria-label="Similarity table of the sixteen notes: the themes form squares along the diagonal." className="w-full rounded-(--round) border border-(--line) bg-(--card)">
      {order.flatMap((a, y) => order.map((b, x) => <rect key={`${a}-${b}`} x={x + 0.06} y={y + 0.06} width="0.88" height="0.88" rx="0.16" fill={a === b ? "#0d1f3d" : "#1c5fd1"} fillOpacity={a === b ? 1 : 0.07 + (near[a]?.[b] ?? 0) * 1.6} />))}
    </svg>
  );
};
/** A few notes on the wall, and the points they were given. */
const Pile = ({ notes, children }: { notes: readonly (readonly [string, string, number, number, number, number?])[]; children: ReactNode }) => (
  <div aria-hidden className="relative aspect-[4/3] overflow-hidden rounded-(--round) border border-(--line)" style={{ background: `${SQUARES}, #ffffff` }}>
    {notes.map(([text, color, x, y, turn, points = 0]) => (
      <span key={text} className="absolute flex aspect-square w-[27%] flex-col items-center justify-center gap-[8%] p-2 text-center text-[clamp(0.875rem,1.4vw,1.125rem)] leading-tight font-medium shadow-[0_10px_16px_-10px_rgb(13_31_61/0.6)]" style={{ background: color, left: `${x}%`, top: `${y}%`, rotate: `${turn}deg` }}>
        {text}
        {points > 0 && <span className="flex w-[84%] flex-wrap justify-center gap-[5%]">{Array.from({ length: points }, (_, i) => <span key={i} className="mb-[5%] aspect-square w-[15%] rounded-full bg-(--tint)" />)}</span>}
      </span>
    ))}
    {children}
  </div>
);

export function FresquePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M2 3h9v9H2z" fill="#ff7fa8" /><path d="M13 2h9v9h-9z" fill="#ffd23f" /><path d="M3 14h9v8H3z" fill="#1c5fd1" /><path d="M14 13h8v9h-8z" fill="#46c077" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Fresque" mark={mark} links={[["The wall", "#demo"], ["Together", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Open a wall", "#debut"]} />
      <main>
        <Wall />
        <Rows
          tone="card"
          title="Everyone sticks up notes, nobody tidies up"
          items={[
            { title: "Sorting reads the notes", text: "It weighs the words, rare ones more than common ones, then brings together the notes that share some. This is the real table of the sixteen notes above: each dark square is a theme.", figure: <Matrix /> },
            { title: "You see other people’s hands", text: "Each arrow carries a first name. If someone loses you, they click your name and look over your shoulder.", figure: <Pile notes={[["Keep the cobblestones", "#ffd23f", 8, 12, -5], ["What about at night?", "#ff9fbe", 38, 22, 4], ["Ask the school", "#a8d5ff", 66, 9, -3], ["Yes!", "#9fe3b6", 24, 58, 6], ["Before summer", "#ffd23f", 58, 54, -4]]}>{TEAM.map(([name, color], i) => <span key={name} className="absolute" style={{ left: `${[27, 60, 45][i]}%`, top: `${[40, 31, 74][i]}%` }}><svg viewBox="-1 -1 20 20" className="size-6"><path d="M0 0L5 17L9 10L17 8Z" fill={color} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg><span className="ms-3 -mt-1.5 block w-max rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold text-[#fff]" style={{ background: color }}>{name}</span></span>)}</Pile> },
            { title: "The timer interrupts everyone", text: "Even you. Three minutes to write, three points to choose, and the meeting ends before the coffee.", figure: <Pile notes={[["Benches", "#9fe3b6", 9, 45, -3, 14], ["Bikes", "#a8d5ff", 38, 50, 2, 9], ["The rest can wait", "#ff9fbe", 67, 44, 7]]}><span className="absolute start-[7%] top-[7%] text-[clamp(3rem,6vw,5rem)] leading-none font-(--title-weight) tracking-[-0.04em] tabular-nums">0:00</span></Pile> },
          ]}
        />
        <Paper />
        <ProofWall
          title="Walls that did their job"
          voices={[
            { text: "There were twelve of us around a table, saying the same thing in twelve different ways. Sorting said it for us.", who: "Rosalie Tchou", role: "runs a neighborhood committee" },
            { text: "My students stuck up 340 notes in an hour. From afar, it looked like a fish.", who: "Bastien Orsoni", role: "science teacher" },
            { text: "The timer cut me off. My team still brings it up, gratefully.", who: "Pénélope Ruiz", role: "runs an agency" },
            { text: "I found a note from 2019 that was right all along.", who: "Ivo Marchetti", role: "site manager" },
            { text: "One wall for the wedding, the recipes and the argument about the caterer.", who: "Nour and Gaël", role: "engaged" },
          ]}
          note="Sample testimonials: the people and the meetings are made up."
        />
        <PlanMeter
          tone="card"
          title="You pay for hands, not walls"
          lead="Watching is always free. Only the people who stick up notes during the month count."
          dial={{ label: "People sticking up notes", min: 1, max: 80, from: 12, show: (n) => `${n}` }}
          price={(n) => `€${Math.max(0, n - 3) * 4}`}
          lines={(n) => [["The first three", "€0"], [n > 4 ? `The next ${n - 3}, at €4` : n === 4 ? "The next one, at €4" : "The next ones, at €4", `€${Math.max(0, n - 3) * 4}`], ["Walls, notes and onlookers", "Unlimited"]]}
          act="Open a wall"
          note="Per month. Someone away all month doesn’t count."
        />
        <FaqStack
          title="At the foot of the wall"
          items={[
            ["Does the sorting ever get it wrong?", "Yes, when two people say the same thing without a word in common. You move the note, it remembers."],
            ["Where do our notes go?", "To servers in Europe, encrypted. They serve no other purpose than to be read again by you."],
            ["What about offline?", "You keep sticking up notes. Everything comes back together when you reconnect, and nobody loses theirs."],
            ["Can we print a wall?", "Yes, as a single image or as letter-size sheets to assemble. Have some tape and a friend ready."],
          ]}
        />
        <EndCard title="The wall is blank, and it’s yours" lead="Three people, as many walls as you like, zero euros." act={["Open a wall", "#haut"]} art={<div aria-hidden className="absolute inset-0" style={{ background: SQUARES }} />} />
      </main>
      <FootLine name="Fresque" mark={mark} links={[["The wall", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Fresque, its walls, its customers and its prices are imaginary. The sorting of the notes, the points, the timer and the square meters are computed for real, in the page." />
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

/** Folder tabs: the action's one sticks out. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** A centered frame that brings back a drawing from the top of the page. */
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** A narrow column in the middle: the page tightens before the end. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Large rows, the image on one side then the other. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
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

/** The price follows usage: you set what you consume, the total changes before your eyes. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Notes of unequal lengths, laid out in columns. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
