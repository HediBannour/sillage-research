"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EndCard, FootLine } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Act, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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

// --- Le rapprochement des notes ----------------------------------------------
const IDEAS = ["Un banc devant l’école", "Plus d’arbres côté sud", "Un bus après 21\u00a0h", "Des arceaux pour les vélos", "Réparer la fontaine", "Un marché le mercredi", "Des bancs avec un dossier", "Le bus du dimanche", "Où garer son vélo\u00a0?", "Planter des arbres fruitiers", "Le marché couvert, il pleut", "Un banc au soleil, un sous un toit", "La fontaine éclairée le soir", "Un vrai abri de bus", "De l’ombre pour le marché", "Une piste pour vélos d’enfants"];
const SMALL = new Set("les des une pour avec sans qui que quand son ses mes nos plus près devant après côté dans sur est pas vrai où un".split(" "));
/** Un mot ramené à sa racine : ni accent, ni pluriel, ni e final. */
const stem = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").replace(/[sx]$/, "").replace(/e$/, "");
const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word.length > 2 && !SMALL.has(word));
interface Theme {
  label: string;
  ids: readonly number[];
}
/** Chaque note devient un poids par mot, d'autant plus lourd que le mot est rare ; deux notes sont proches quand leurs poids pointent dans le même sens. */
function likeness(texts: readonly string[]) {
  const bags = texts.map((text) => new Map(wordsOf(text).map((word) => [stem(word), word])));
  const many = (key: string) => bags.filter((bag) => bag.has(key)).length;
  const weights = bags.map((bag) => new Map([...bag.keys()].map((key) => [key, Math.log((texts.length + 1) / many(key))])));
  const size = weights.map((bag) => Math.hypot(...bag.values()) || 1);
  const near = weights.map((a, i) => weights.map((b, j) => [...a].reduce((sum, [key, v]) => sum + v * (b.get(key) ?? 0), 0) / ((size[i] ?? 1) * (size[j] ?? 1))));
  return { bags, near };
}
/** On réunit sans cesse les deux tas les plus proches, tant que quelque chose les rapproche. Le tas porte son mot le plus partagé. */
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
    // Du singulier et du pluriel, on affiche le plus long.
    const label = ids.map((id) => bags[id]?.get(key) ?? "").reduce((a, b) => (b.length > a.length ? b : a));
    return { label, ids };
  });
  // Le soleil porte huit tas : au-delà, les plus petits rejoignent les notes seules.
  named.sort((a, b) => b.ids.length - a.ids.length);
  const alone = [...heaps.flatMap((heap) => (heap.length > 1 ? [] : heap)), ...named.slice(7).flatMap(({ ids }) => ids)];
  return [...named.slice(0, 7), ...(alone.length ? [{ label: "à part", ids: alone }] : [])];
}

// --- La fresque : une rue, en notes collées ----------------------------------
const [ACROSS, DOWN] = [72, 40];
const SUN = { x: 55.5, y: 12.5, r: 11.6 };
/** On peint la rue tout petit, un point par note ; chaque point devient une note de sa couleur. */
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
  // Le marché, sous ses toiles rayées, et le grand arbre.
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
const SAID = ["pain", "ombre", "banc", "vélo", "lundi", "chat", "eau", "sud", "bus", "fête", "jeu", "tilleul", "café", "livre", "neige", "pont"];
/** Les notes de la rue, vues par une caméra : ce qui est hors champ n'est pas dessiné. */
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
/** La place d'un tas, sur deux rangs : trois de front, ou quatre plus serrés dès qu'il y en a sept. */
const heapAt = (g: number, many: number) => {
  const [across, pitch] = many > 6 ? [4, 5.7] : [3, 6.3];
  return { x: SUN.x + ((g % across) - (across - 1) / 2) * pitch, y: SUN.y + Math.floor(g / across) * 6.9, slip: many > 6 ? 0 : 1.1 };
};
/** Où va chaque note : en vrac dans le soleil, à la file, ou par tas. */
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
const TEAM = [["Zélie", "#d6336c"], ["Augustin", "#0b7a4b"], ["Mme Faye", "#a34700"]] as const;
const [FAR, NEAR] = [{ x: 36, y: 20, wide: 74 }, { x: SUN.x, y: SUN.y - 1.7, wide: 24 }];

function Wall() {
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const notes = useRef<readonly string[]>([]);
  const eye = useRef({ ...FAR });
  const goal = useRef({ ...FAR });
  /** La largeur visée, une fois le cadre pris en compte : c'est d'elle que partent la loupe et les doigts. */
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
  // Une note de plus peut rebaptiser un tas : ses points reviennent alors dans la main.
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
    // On cadre au plus juste : la hauteur compte autant que la largeur. Au téléphone, on s'approche assez pour lire, et l'on recule pour trier.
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
    c.fillText("Que change-t-on", 0, -9.1);
    c.fillText("dans la rue\u00a0?", 0, -7.95);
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
    // Les autres sont là aussi : leurs flèches gardent la même taille, de près comme de loin.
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
  /** Un doigt déplace, deux doigts agrandissent. La page garde le défilement vertical. */
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const [all, was] = [fingers.current, fingers.current.get(event.pointerId)];
    if (!was) return;
    const spread = () => { const [a, b] = [...all.values()]; return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
    const before = spread();
    all.set(event.pointerId, [event.clientX, event.clientY]);
    const [me, s] = [eye.current, event.currentTarget.clientWidth / eye.current.wide];
    const [dx, dy] = [(event.clientX - was[0]) / s / all.size, (event.clientY - was[1]) / s / all.size];
    const wide = before ? Math.min(96, Math.max(7, (reach.current * before) / spread())) : goal.current.wide;
    // Le mur suit le doigt tout de suite, sans attendre l'élan de la caméra.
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
  useTour(host, [[2600, () => go(NEAR)], [2600, () => setSorted(true)], [2400, () => vote("bancs")], [500, () => vote("bancs")], [500, () => vote("vélos")], [2600, () => go(FAR)]], 0.3);
  const tile = "rounded-(--round) border border-(--line) bg-(--card)";
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <section data-part="hero" className="px-4 pt-5 pb-14 sm:px-6" style={{ background: SQUARES }}>
      <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-[92rem] gap-4 lg:grid-cols-12">
        <div className={join(tile, "flex flex-col p-6 sm:p-8 lg:col-span-4")}>
          <h1 className="font-(family-name:--display) text-[clamp(2.875rem,4.9vw,5rem)] leading-[0.95] font-(--title-weight) tracking-(--title-track)">Reculez d’un pas, l’idée apparaît</h1>
          <Lead className="mt-6 lg:mt-auto lg:pt-8">Fresque est un mur sans bord. De près, chacun colle sa note. De loin, on voit enfin ce que tout le monde essayait de dire.</Lead>
          <Go href="#debut" className="mt-6 self-start">Ouvrir un mur</Go>
        </div>
        <div className={join(tile, "relative h-[23rem] overflow-hidden sm:h-[34rem] lg:col-span-8")}>
          <div
            ref={board}
            tabIndex={0}
            role="application"
            aria-label="Le mur. Les flèches le déplacent, plus et moins l’agrandissent. La liste des notes suit, par thème."
            onKeyDown={keys}
            onPointerDown={(e) => { fingers.current.set(e.pointerId, [e.clientX, e.clientY]); e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={drag}
            onPointerUp={(e) => fingers.current.delete(e.pointerId)}
            onPointerCancel={(e) => fingers.current.delete(e.pointerId)}
            className={join(RING, "absolute inset-0 cursor-grab touch-pan-y rounded-(--round) focus-visible:outline-offset-[-4px]! active:cursor-grabbing")}
          />
          <div className="absolute end-3 bottom-3 flex gap-1.5">
            <Act kind="line" className="bg-(--card) whitespace-nowrap max-[359px]:px-2.5!" onClick={() => go(NEAR)}>L’atelier</Act>
            <Act kind="line" className="bg-(--card) whitespace-nowrap max-[359px]:px-2.5!" onClick={() => go(FAR)}>Tout voir</Act>
            <Act kind="line" className="bg-(--card) px-3!" aria-label="Agrandir" onClick={() => zoom(0.72)}><Glyph name="plus" /></Act>
            <Act kind="line" className="bg-(--card) px-3!" aria-label="Réduire" onClick={() => zoom(1.4)}><Glyph name="minus" /></Act>
          </div>
          <ul className="sr-only">{groups.map(({ label, ids }) => <li key={label}>{label}&nbsp;: {ids.map((id) => ideas[id]).join("\u00a0; ")}</li>)}</ul>
        </div>
        <form onSubmit={add} className={join(tile, "p-6 lg:col-span-4")}>
          <label className="block text-[1.25rem] font-semibold">Qu’est-ce qui manque dans votre rue&nbsp;?<input name="idea" maxLength={44} autoComplete="off" placeholder="Un banc pour lire" className={join(RING, "mt-3 block h-12 w-full rounded-(--press) border border-(--soft) bg-transparent px-4 text-[1rem] font-normal placeholder:text-(--soft)")} /></label>
          <p className="mt-3 flex flex-wrap gap-2"><Act type="submit" kind="line">{full ? "Le mur est plein" : "Coller la note"}</Act><Act onClick={() => { setSorted(!sorted); go(NEAR); }}>{sorted ? "Tout mélanger" : "Trier par thème"}</Act></p>
        </form>
        <div className={join(tile, "p-6 lg:col-span-5")}>
          <div className="flex items-baseline justify-between gap-4"><h2 className="text-[1.25rem] font-semibold">Trois points à donner</h2><p aria-live="polite" className="text-(--soft)">{spent < 3 ? `Il en reste ${3 - spent}` : "Tout est donné"}</p></div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {groups.map(({ label, ids }) => (
              <li key={label}><button type="button" onClick={() => vote(label)} disabled={spent > 2} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-(--line) px-4 transition-colors duration-150 not-disabled:hover:border-(--ink) disabled:cursor-default", (votes[label] ?? 0) > 0 && "border-(--tint)! bg-[#dce9ff]")}>{label}<span className="text-(--soft)">{ids.length} {ids.length > 1 ? "notes" : "note"}</span><span className="flex gap-1">{Array.from({ length: votes[label] ?? 0 }, (_, i) => <span key={i} className="size-3 rounded-full bg-(--tint)" />)}{(votes[label] ?? 0) > 0 && <span className="sr-only">{votes[label]} {(votes[label] ?? 0) > 1 ? "points" : "point"}</span>}</span></button></li>
            ))}
          </ul>
          <Act kind="bare" className="mt-1" onClick={() => setVotes({})}>Reprendre mes points</Act>
        </div>
        <div className={join(tile, "flex flex-wrap items-center justify-between gap-3 p-6 lg:col-span-3")}>
          <p role="timer" className="font-(family-name:--display) text-[4rem] leading-none font-(--title-weight) tracking-[-0.04em] tabular-nums">{clock}</p>
          <p className="flex flex-wrap gap-2"><Act onClick={() => setUntil(until ? 0 : Date.now() + (left || 180) * 1000)}>{until ? "Pause" : "Lancer"}</Act><Act kind="line" onClick={() => { setLeft(left + 60); if (until) setUntil(until + 60000); }}>Plus une minute</Act></p>
        </div>
      </div>
    </section>
  );
}

/** Le même mur, en vrai papier : à l'échelle d'une personne d'un mètre soixante-dix. */
function Paper() {
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(76);
  const count = Array.from({ length: ACROSS * DOWN }, (_, i) => Math.hypot((i % ACROSS) + 0.5 - SUN.x, Math.floor(i / ACROSS) + 0.5 - SUN.y) >= SUN.r + 0.4).filter(Boolean).length;
  const [wide, tall] = [(ACROSS * size) / 1000, (DOWN * size) / 1000];
  const metre = 100 / 9.2;
  const say = (n: number, digits = 2) => n.toFixed(digits).replace(".", ",");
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
          <Title>En papier, il faudrait une échelle</Title>
          <Lead className="mt-5">La rue du haut de page compte {count.toLocaleString("fr-FR")} notes. Choisissez leur taille&nbsp;: voici le mur, à côté d’une personne d’un mètre soixante-dix.</Lead>
        </div>
        <div>
          <Dial label="Côté d’une note" shown={`${size}\u00a0mm`} value={size} min={38} max={102} onChange={setSize} />
          <p role="status" className="mt-2 text-[1.25rem] leading-snug font-semibold">{say(wide)}&nbsp;m sur {say(tall)}&nbsp;m, et {say((count * (size / 1000) ** 2 * 75) / 1000, 1)}&nbsp;kg de papier <span className="font-normal">(75&nbsp;g au mètre carré)</span></p>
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

/** Qui ressemble à qui : la vraie table des ressemblances, rangée par thème. */
const Matrix = () => {
  const order = themes(IDEAS).flatMap(({ ids }) => ids);
  const { near } = likeness(IDEAS);
  return (
    <svg viewBox="-0.6 -0.6 17.2 17.2" role="img" aria-label="Table des ressemblances entre les seize notes&nbsp;: les thèmes forment des carrés le long de la diagonale." className="w-full rounded-(--round) border border-(--line) bg-(--card)">
      {order.flatMap((a, y) => order.map((b, x) => <rect key={`${a}-${b}`} x={x + 0.06} y={y + 0.06} width="0.88" height="0.88" rx="0.16" fill={a === b ? "#0d1f3d" : "#1c5fd1"} fillOpacity={a === b ? 1 : 0.07 + (near[a]?.[b] ?? 0) * 1.6} />))}
    </svg>
  );
};
/** Quelques notes sur le mur, et les points qu'on leur a donnés. */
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
      <NavTabs name="Fresque" mark={mark} links={[["Le mur", "#demo"], ["À plusieurs", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un mur", "#debut"]} />
      <main>
        <Wall />
        <Rows
          tone="card"
          title="Tout le monde colle, personne ne range"
          items={[
            { title: "Le tri lit les notes", text: "Il pèse les mots, les rares plus que les courants, puis rapproche les notes qui en partagent. Voici la vraie table des seize notes d’en haut\u00a0: chaque carré sombre est un thème.", figure: <Matrix /> },
            { title: "On voit les mains des autres", text: "Chaque flèche porte un prénom. Si quelqu’un vous perd, il clique sur votre nom et regarde par-dessus votre épaule.", figure: <Pile notes={[["On garde les pavés", "#ffd23f", 8, 12, -5], ["Et la nuit\u00a0?", "#ff9fbe", 38, 22, 4], ["Demander à l’école", "#a8d5ff", 66, 9, -3], ["Oui\u00a0!", "#9fe3b6", 24, 58, 6], ["Avant l’été", "#ffd23f", 58, 54, -4]]}>{TEAM.map(([name, color], i) => <span key={name} className="absolute" style={{ left: `${[27, 60, 45][i]}%`, top: `${[40, 31, 74][i]}%` }}><svg viewBox="-1 -1 20 20" className="size-6"><path d="M0 0L5 17L9 10L17 8Z" fill={color} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg><span className="ms-3 -mt-1.5 block w-max rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold text-[#fff]" style={{ background: color }}>{name}</span></span>)}</Pile> },
            { title: "Le minuteur coupe la parole à tout le monde", text: "Même à vous. Trois minutes pour écrire, trois points pour choisir, et la réunion finit avant le café.", figure: <Pile notes={[["Bancs", "#9fe3b6", 9, 45, -3, 14], ["Vélos", "#a8d5ff", 38, 50, 2, 9], ["Le reste attendra", "#ff9fbe", 67, 44, 7]]}><span className="absolute start-[7%] top-[7%] text-[clamp(3rem,6vw,5rem)] leading-none font-(--title-weight) tracking-[-0.04em] tabular-nums">0:00</span></Pile> },
          ]}
        />
        <Paper />
        <ProofWall
          title="Des murs qui ont servi"
          voices={[
            { text: "On était douze autour d’une table à répéter la même chose avec douze mots différents. Le tri l’a dit à notre place.", who: "Rosalie Tchou", role: "anime un comité de quartier" },
            { text: "Mes élèves ont collé 340 notes en une heure. De loin, ça faisait un poisson.", who: "Bastien Orsoni", role: "professeur de sciences" },
            { text: "Le minuteur m’a interrompue. Mon équipe m’en parle encore, avec gratitude.", who: "Pénélope Ruiz", role: "dirige une agence" },
            { text: "J’ai retrouvé une note de 2019 qui avait raison.", who: "Ivo Marchetti", role: "conducteur de travaux" },
            { text: "Un seul mur pour le mariage, les recettes et la dispute sur le traiteur.", who: "Nour et Gaël", role: "fiancés" },
          ]}
          note="Témoignages d’exemple&nbsp;: personnes et réunions inventées."
        />
        <PlanMeter
          tone="card"
          title="On paie les mains, pas les murs"
          lead="Regarder est toujours gratuit. Seules comptent les personnes qui collent des notes dans le mois."
          dial={{ label: "Personnes qui collent", min: 1, max: 80, from: 12, show: (n) => `${n}` }}
          price={(n) => `${Math.max(0, n - 3) * 4}\u00a0€`}
          lines={(n) => [["Les trois premières", "0\u00a0€"], [n > 4 ? `Les ${n - 3} suivantes, à 4\u00a0€` : n === 4 ? "La suivante, à 4\u00a0€" : "Les suivantes, à 4\u00a0€", `${Math.max(0, n - 3) * 4}\u00a0€`], ["Murs, notes et curieux", "Sans limite"]]}
          act="Ouvrir un mur"
          note="Par mois. Une personne absente tout le mois ne compte pas."
        />
        <FaqStack
          title="Au pied du mur"
          items={[
            ["Le tri se trompe-t-il\u00a0?", "Oui, quand deux personnes disent la même chose sans un mot en commun. Vous déplacez la note, il s’en souvient."],
            ["Où vont nos notes\u00a0?", "Sur des serveurs en Europe, chiffrées. Elles ne servent à rien d’autre qu’à être relues par vous."],
            ["Et sans réseau\u00a0?", "Vous continuez à coller. Tout se recolle ensemble au retour, sans que personne perde sa note."],
            ["Peut-on imprimer un mur\u00a0?", "Oui, en une seule image ou en feuilles A4 à assembler. Prévoyez du ruban adhésif et un ami."],
          ]}
        />
        <EndCard title="Le mur est blanc, à vous" lead="Trois personnes, autant de murs que vous voulez, zéro euro." act={["Ouvrir un mur", "#haut"]} art={<div aria-hidden className="absolute inset-0" style={{ background: SQUARES }} />} />
      </main>
      <FootLine name="Fresque" mark={mark} links={[["Le mur", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Fresque, ses murs, ses clients et ses tarifs sont imaginaires. Le tri des notes, les points, le minuteur et les mètres carrés sont calculés pour de vrai, dans la page." />
    </div>
  );
}
