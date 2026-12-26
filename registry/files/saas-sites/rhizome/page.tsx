"use client";

import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#16241a",
  card: "#203326",
  ink: "#eef6e6",
  soft: "#b3c4ab",
  line: "#3a5040",
  tint: "#b7e08a",
  onTint: "#14210f",
  display: "'Atkinson Hyperlegible Next Variable', Verdana, sans-serif",
  text: "'Atkinson Hyperlegible Next Variable', Verdana, sans-serif",
  dark: true,
  round: 22,
  press: 22,
  weight: 640,
  track: -0.035,
  lead: 1.02,
  size: 3.75,
};
const LINKS: readonly Way[] = [["Le sous-sol", "#demo"], ["Une tige, pas une racine", "#rhizome"], ["Les fichiers", "#fonctions"], ["Tarifs", "#tarifs"]];

// --- Les notes -------------------------------------------------------------
interface Scrap {
  name: string;
  /** Un lien s'écrit [[Nom]] : la carte entière se lit dans ces textes, rien d'autre ne la décrit. */
  text: string;
  x: number;
  y: number;
}
const NOTES: readonly Scrap[] = [
  { name: "Mousse", x: 0.17, y: 0.13, text: "Pas de racines, juste de quoi s’accrocher. Elle boit par les feuilles\u00a0: attendre la [[Pluie]]. Aime l’[[Ombre]]." },
  { name: "Vieux mur", x: 0.45, y: 0.23, text: "Côté nord. [[Mousse]] en bas, [[Lichen]] en haut. Ne pas le nettoyer, c’est lui qui décide." },
  { name: "Lichen", x: 0.76, y: 0.12, text: "Une algue et un champignon qui font maison commune. Les plus lents ne gagnent pas un millimètre par an. Belle leçon de [[Patience]]." },
  { name: "Ombre", x: 0.12, y: 0.45, text: "Le figuier en donne trop, la treille pas assez. À midi, plus personne au [[Jardin]]." },
  { name: "Jardin", x: 0.38, y: 0.58, text: "Garder un coin où ne rien faire, près du [[Vieux mur]]. Arroser le soir, sauf [[Pluie]]." },
  { name: "Patience", x: 0.87, y: 0.41, text: "Idée pour le [[Livre]]\u00a0: des chapitres qui poussent au lieu d’être bâtis. À relire dans un an." },
  { name: "Pluie", x: 0.15, y: 0.83, text: "L’odeur qui monte après l’averse a un nom, le pétrichor. À placer dans le [[Livre]]." },
  { name: "Livre", x: 0.68, y: 0.7, text: "Titre provisoire\u00a0: Ce qui pousse sans nous. On ouvre sur le [[Lichen]], on finit au [[Jardin]]." },
];
/** Où une note écrite par la personne trouve de la place. */
const FREE: readonly (readonly [number, number])[] = [[0.44, 0.88], [0.9, 0.9], [0.62, 0.42]];
const PHRASE = "Après la pluie, la mousse et le lichen se réveillent";

const cites = (text: string) => [...text.matchAll(/\[\[(.+?)\]\]/g)].map((found) => found[1] ?? "");
/** Le nom d'une note, cherché comme un mot entier. Une parenthèse dans un nom n'est qu'une parenthèse. */
const named = (name: string) => new RegExp(`(?<!\\p{L})${name.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?!\\p{L})`, "iu");
const spotted = (text: string, notes: readonly Scrap[]) => notes.filter(({ name }) => named(name).test(text));

// --- Le dessin -------------------------------------------------------------
type Dot = readonly [number, number];
/** Un hasard qui se répète : le même nom pousse toujours pareil. */
const dice = (word: string) => {
  let seed = [...word].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 2147483647, 7);
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};
interface Strand {
  trunk: Dot[];
  hairs: Dot[][];
}
/** Une racine : une courbe, trois tremblements, et des radicelles qui partent vers le bas. */
function strand(key: string, [ax, ay]: Dot, [bx, by]: Dot): Strand {
  const roll = dice(key);
  const [dx, dy] = [bx - ax, by - ay];
  const far = Math.hypot(dx, dy) || 1;
  const bow = (roll() - 0.5) * far * 0.42;
  const waves = [[1.2, 10], [2.7, 6], [6.1, 2.4]].map(([often = 1, much = 1]) => [often, roll() * 6.28, much * (0.6 + roll() * 0.6)] as const);
  const trunk = Array.from({ length: 61 }, (_, i): Dot => {
    const t = i / 60;
    const loose = Math.sin(Math.PI * t);
    const off = bow * loose + waves.reduce((sum, [often, phase, much]) => sum + Math.sin(t * often * 6.28 + phase) * much, 0) * Math.min(1, loose * 2);
    return [ax + dx * t - (dy / far) * off, ay + dy * t + (dx / far) * off];
  });
  const hairs = Array.from({ length: Math.round(far / 17) }, () => {
    let [x, y] = trunk[5 + Math.floor(roll() * 50)] ?? [ax, ay];
    let angle = Math.PI / 2 + (roll() - 0.5) * 2.6;
    return Array.from({ length: 5 + Math.floor(roll() * 9) }, (): Dot => {
      const here: Dot = [x, y];
      angle += (roll() - 0.5) * 0.9;
      x += Math.cos(angle) * 4.4;
      y += Math.sin(angle) * 4.4;
      return here;
    });
  });
  return { trunk, hairs };
}
function trace(pen: CanvasRenderingContext2D, { trunk, hairs }: Strand, grown: number, ink: string, thick: number) {
  pen.strokeStyle = ink;
  pen.lineCap = "round";
  pen.lineWidth = 0.9;
  pen.beginPath();
  hairs.forEach((hair, n) => {
    if (n / hairs.length > grown * 1.3 - 0.3) return;
    hair.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  });
  pen.stroke();
  // Épaisse au départ, fine à l'arrivée : le sens du lien se lit dans la forme.
  for (let i = 1; i < trunk.length * grown; i++) {
    const [from, to] = [trunk[i - 1], trunk[i]];
    if (!from || !to) break;
    pen.lineWidth = thick * (0.28 + 0.92 * (1 - i / trunk.length) ** 1.4);
    pen.beginPath();
    pen.moveTo(...from);
    pen.lineTo(...to);
    pen.stroke();
  }
}

const GREENS = [["#1d3019", "#22391f", "#2b4726"], ["#2b4726", "#36582c", "#3f642f"], ["#3f642f", "#4d7637", "#5d8a3f"], ["#5d8a3f", "#79a94f", "#b7e08a"]];
/** Le profil du sol, en coussins : la mousse pousse en bosses, jamais en gazon. */
const rise = (x: number) => Math.sin(x * 0.0061 + 1.1) * 13 - Math.abs(Math.sin(x * 0.0173 + 0.4)) * 17 - Math.abs(Math.sin(x * 0.043 + 1)) * 7 + 12;
/** La terre, les pierres et le tapis de mousse. Peints une fois par taille d'écran. */
function earth(pen: CanvasRenderingContext2D, wide: number, high: number, top: number) {
  const roll = dice("humus");
  const air = pen.createRadialGradient(wide * 0.78, top * 0.35, 0, wide * 0.78, top * 0.35, Math.max(wide * 0.6, 500));
  air.addColorStop(0, "#3b5c38");
  air.addColorStop(0.5, "#223a27");
  air.addColorStop(1, "#16241a");
  pen.fillStyle = air;
  pen.fillRect(0, 0, wide, high);
  const soil = pen.createLinearGradient(0, top, 0, high);
  soil.addColorStop(0, "#33291a");
  soil.addColorStop(0.28, "#201d13");
  soil.addColorStop(0.75, "#15190f");
  soil.addColorStop(1, "#16241a");
  pen.fillStyle = soil;
  pen.beginPath();
  pen.moveTo(0, high);
  for (let x = 0; x <= wide + 12; x += 12) pen.lineTo(x, top + rise(x));
  pen.lineTo(wide, high);
  pen.fill();
  for (let n = 0; n < wide * 1.6; n++) {
    const y = top + 14 + roll() ** 1.4 * (high - top) * 0.9;
    pen.fillStyle = roll() > 0.5 ? "rgb(214 196 150 / 0.13)" : "rgb(0 0 0 / 0.3)";
    pen.fillRect(roll() * wide, y, 1 + roll() * 2.4, 1 + roll() * 1.6);
  }
  for (let n = 0; n < wide / 46; n++) {
    const [x, y, r] = [roll() * wide, top + 60 + roll() * (high - top) * 0.75, 6 + roll() ** 3 * 30];
    pen.beginPath();
    for (let k = 0; k < 9; k++) pen.lineTo(x + Math.cos(k * 0.698) * r * (0.95 + roll() * 0.4), y + Math.sin(k * 0.698) * r * (0.55 + roll() * 0.25));
    pen.closePath();
    pen.fillStyle = "#2c2d20";
    pen.fill();
    pen.strokeStyle = "rgb(205 200 160 / 0.16)";
    pen.lineWidth = 1.2;
    pen.stroke();
  }
  GREENS.forEach((greens, layer) => {
    for (let n = 0; n < wide * 2.6; n++) {
      const x = roll() * wide;
      // Le dessus des coussins prend la lumière, les creux la perdent.
      const light = 0.5 + Math.sin(x * 0.0346 + 2.4) * 0.3 + Math.sin(x * 0.009) * 0.2;
      const y = top + rise(x) + 24 - layer * 6.5 + roll() * 9;
      const [tall, lean] = [5 + roll() * (5 + layer * 2), (roll() - 0.5) * 10];
      pen.strokeStyle = greens[Math.min(2, Math.floor((roll() * 0.7 + light * 0.45) * (layer === 3 ? 2.6 : 3)))] ?? "#36582c";
      pen.lineWidth = 0.9 + roll();
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + lean * 0.2, y - tall * 0.7, x + lean, y - tall);
      pen.stroke();
    }
  });
  // Quelques tiges nettes, feuille à feuille : l'œil y croit pour toutes les autres.
  for (let n = 0; n < wide / 11; n++) {
    const x = roll() * wide;
    const [y, tall, lean] = [top + rise(x) + 6, 16 + roll() * 17, (roll() - 0.5) * 10];
    pen.strokeStyle = roll() > 0.6 ? "#c4ea9a" : "#86b558";
    pen.lineWidth = 1.1;
    pen.beginPath();
    for (let k = 0; k <= 8; k++) {
      const [cx, cy, leaf] = [x + (lean * k) / 8, y - (tall * k) / 8, 7 * (1 - k / 10)];
      pen.moveTo(cx - leaf, cy - leaf * 0.9);
      pen.quadraticCurveTo(cx - 1, cy - 1, cx, cy + 1);
      pen.quadraticCurveTo(cx + 1, cy - 1, cx + leaf, cy - leaf * 0.9);
    }
    pen.stroke();
  }
}

function Underground() {
  const room = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const bed = useRef<HTMLDivElement>(null);
  const layer = useRef<{ key: string; sheet: HTMLCanvasElement } | null>(null);
  const roots = useRef(new Map<string, { size: string; strand: Strand; grown: number; lit: number }>());
  const [notes, setNotes] = useState(NOTES);
  const [open, setOpen] = useState("Mousse");
  const [draft, setDraft] = useState("");
  const here = notes.find((note) => note.name === open) ?? notes[0];
  const links = notes.flatMap((from) => cites(from.text).map((to) => ({ from: from.name, to, key: `${from.name}>${to}` })));
  const into = links.filter((link) => link.to === open).map((link) => link.from);
  const out = links.filter((link) => link.from === open).map((link) => link.to);
  const near = new Set([open, ...into, ...out]);
  const found = spotted(draft, notes);
  const full = notes.length >= NOTES.length + FREE.length;

  useDrawing(host, (pen, { width, height, dpr, time, delta, still }) => {
    const plot = bed.current;
    const frame = host.current;
    if (!plot || !frame) return false;
    const [wide, high] = [width / dpr, height / dpr];
    const [box, all] = [plot.getBoundingClientRect(), frame.getBoundingClientRect()];
    const [left, top] = [box.left - all.left, box.top - all.top];
    const size = `${width} ${height} ${Math.round(top)}`;
    if (layer.current?.key !== size) {
      const sheet = document.createElement("canvas");
      sheet.width = width;
      sheet.height = height;
      const brush = sheet.getContext("2d");
      if (!brush) return false;
      brush.scale(dpr, dpr);
      earth(brush, wide, high, top - 26);
      layer.current = { key: size, sheet };
    }
    pen.drawImage(layer.current.sheet, 0, 0);
    pen.save();
    pen.scale(dpr, dpr);
    const at = (name: string): Dot => {
      const note = notes.find((one) => one.name === name);
      return [left + (note?.x ?? 0) * box.width, top + (note?.y ?? 0) * box.height];
    };
    links.forEach(({ from, to, key }, n) => {
      if (!notes.some((note) => note.name === to)) return;
      let root = roots.current.get(key);
      // Au premier passage, les racines partent l'une après l'autre ; ensuite, dès qu'on les plante.
      if (root?.size !== size) {
        root = { size, strand: strand(key, at(from), at(to)), grown: root?.grown ?? (time < 0.5 ? -n * 0.12 : 0), lit: root?.lit ?? 0 };
        roots.current.set(key, root);
      }
      root.grown = still ? 1 : Math.min(1, root.grown + delta / 1.5);
      const active = from === open || to === open;
      root.lit = still ? Number(active) : root.lit + (Number(active) - root.lit) * (1 - Math.exp(-delta * 6));
      if (root.grown <= 0) return;
      const eased = 1 - (1 - root.grown) ** 3;
      pen.globalAlpha = 0.5;
      trace(pen, root.strand, eased, "#8d8662", 5.5);
      if (root.lit < 0.02) return;
      pen.globalAlpha = root.lit;
      trace(pen, root.strand, eased, from === open ? "#b7e08a" : "#f3ecd0", 7);
      // La sève va de la note qui cite à la note citée.
      if (root.grown < 1) return;
      pen.fillStyle = "#fffef2";
      for (let k = 0; k < 3; k++) {
        const spot = root.strand.trunk[Math.floor(((time * 0.24 + k / 3) % 1) * 60)];
        if (!spot) continue;
        pen.beginPath();
        pen.arc(...spot, 3.1, 0, 7);
        pen.fill();
      }
    });
    pen.globalAlpha = 1;
    // Les capsules de la mousse, au bout de leurs fils, bougent au moindre souffle.
    const roll = dice("capsules");
    for (let n = 0; n < wide / 24; n++) {
      const x = roll() * wide;
      const [y, tall, lean] = [top - 26 + rise(x), 26 + roll() * 34, (roll() - 0.4) * 12 + Math.sin(time * 0.9 + x * 0.012) * 4.5];
      pen.strokeStyle = "#b0673f";
      pen.lineWidth = 1.2;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x, y - tall * 0.8, x + lean, y - tall);
      pen.stroke();
      pen.fillStyle = "#e2a765";
      pen.beginPath();
      pen.ellipse(x + lean * 1.12, y - tall - 3, 2.3, 5, lean * 0.06 + 0.35, 0, 7);
      pen.fill();
    }
    pen.restore();
    return true;
  });

  const plant = (written: string) => {
    // Qui met déjà les crochets n'en aura pas deux fois.
    const text = written.replace(/\[\[|\]\]/g, "").trim();
    const spot = FREE[notes.length - NOTES.length];
    if (!text || !spot) return;
    // Le nom cité devient un lien, là où il est dans la phrase.
    const linked = spotted(text, notes).reduce((sum, { name }) => sum.replace(named(name), () => `[[${name}]]`), text);
    const name = `${text.split(/\s+/).slice(0, 2).join(" ").slice(0, 16)}…`;
    const fresh = notes.some((note) => note.name === name) ? `${name} ${notes.length}` : name;
    setNotes([...notes, { name: fresh, text: /[.!?…]$/.test(linked) ? linked : `${linked}.`, x: spot[0], y: spot[1] }]);
    setOpen(fresh);
    setDraft("");
  };
  const words = PHRASE.split(" ");
  useTour(room, [[2600, () => setOpen("Lichen")], [2000, () => setOpen("Livre")], [2000, () => setDraft(words[0] ?? "")], ...words.slice(1).map((_, i) => [150, () => setDraft(words.slice(0, i + 2).join(" "))] as const), [1100, () => plant(PHRASE)]], 0.25);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    // Rien d'écrit, rien à planter : le champ reprend la main, le bouton n'a pas l'air en panne.
    if (!draft.trim()) return field?.focus();
    plant(draft);
    // Au téléphone, la carte est au-dessus du champ : on y remonte, sinon les racines poussent sans témoin.
    if (!bed.current || bed.current.getBoundingClientRect().bottom > window.innerHeight * 0.3) return;
    field?.blur();
    bed.current.scrollIntoView({ block: "center" });
  };
  const names = (label: string, list: readonly string[], none: string) => (
    <div>
      <dt className="text-[0.9375rem] text-(--soft)">{label}</dt>
      <dd className="mt-0.5 flex flex-wrap gap-x-4">
        {list.length === 0 && <span className="py-2.5">{none}</span>}
        {list.map((name) => <button key={name} type="button" onClick={() => setOpen(name)} className={join(RING, "min-h-11 cursor-pointer rounded-[6px] text-start font-semibold underline decoration-(--line) decoration-2 underline-offset-4 hover:decoration-(--ink)")}>{name}</button>)}
      </dd>
    </div>
  );

  return (
    <section ref={room} data-part="hero" className="relative overflow-hidden px-5 sm:px-8 lg:px-12">
      <div ref={host} aria-hidden className="absolute inset-0" />
      <div className="relative mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-7 pt-32 pb-28 lg:grid-cols-[1.35fr_1fr] lg:pt-32 lg:pb-28">
          <h1 className="text-[clamp(3.25rem,7.4vw,6.75rem)] leading-[0.94] font-[640] tracking-[-0.05em]">Vos notes ont des racines</h1>
          <div>
            <p className="max-w-[27em] text-[1.1875rem] leading-relaxed">Citez une note dans une autre&nbsp;: un lien pousse entre les deux. Au bout d’un an, vous n’avez plus un tas de fichiers. Vous avez un sous-bois, et vous y retrouvez votre chemin.</p>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Planter la première</Go><Go kind="bare" href="#rhizome" className="decoration-(--soft)!">C’est quoi, un rhizome&nbsp;?</Go></p>
          </div>
        </div>
        <div id="demo" data-part="demo" className="grid scroll-mt-10 gap-x-12 gap-y-4 pb-16 lg:grid-cols-[1fr_22.5rem]">
          <div ref={bed} role="group" aria-label="Carte des notes" className="relative h-[27rem] lg:h-[31rem]">
            {notes.map(({ name, x, y }) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === open}
                onClick={() => setOpen(name)}
                style={{ left: `${x * 100}%`, top: `${y * 100}%` } as CSSProperties}
                className={join(
                  RING,
                  "absolute min-h-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-[48%_52%_50%_50%/60%_52%_48%_40%] border-2 px-4 text-[1rem] font-semibold whitespace-nowrap transition-[background-color,color,border-color,scale] duration-300 motion-reduce:transition-none sm:px-5 sm:text-[1.0625rem]",
                  name === open ? "scale-110 border-(--tint) bg-(--tint) text-(--on-tint)" : near.has(name) ? "border-[#f3ecd0] bg-[#f3ecd0] text-[#1d1c10] hover:scale-105" : "border-[#8d8662] bg-[#2a2819] text-[#efe8cc] hover:border-[#f3ecd0]",
                )}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="self-center rounded-(--round) border border-(--line) bg-(--card) p-6 sm:p-7">
            <div aria-live="polite">
              <h2 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em]">{here?.name}</h2>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-(--soft)">
                {here?.text.split(/\[\[(.+?)\]\]/).map((bit, i) => (i % 2 ? <span key={i} className="font-semibold text-(--tint)">{bit}</span> : bit))}
              </p>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-(--line) pt-4">
              {names("Y mènent", into, "Aucune")}
              {names("En partent", out, "Aucune")}
            </dl>
            <form onSubmit={submit} className="mt-4 border-t border-(--line) pt-5">
              <label className="block font-semibold">
                Écrivez-en une autre
                <input value={draft} disabled={full} maxLength={90} onChange={(e) => setDraft(e.currentTarget.value)} placeholder="Citez le jardin, le livre…" className={join(RING, "mt-2 block h-12 w-full rounded-[14px] border border-(--soft) bg-(--paper) px-4 text-[1rem] font-normal placeholder:text-(--soft)")} />
              </label>
              <div className="mt-3 flex min-h-11 items-center justify-between gap-4 text-[0.9375rem] text-(--soft)">
                <span aria-live="polite">{full ? "Le lopin est plein." : found.length ? `Elle cite\u00a0: ${found.map((note) => note.name).join(", ")}` : "Elle ne cite personne."}</span>
                <Act type="submit" disabled={full} kind="line" className="shrink-0 border-(--soft)! disabled:opacity-50">La planter</Act>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

const NODES = 7;
/** On coupe un rhizome entre deux nœuds : chaque morceau refait une plante. C'est ce qui arrive à des notes rangées en fichiers. */
function Cutting() {
  const [cuts, setCuts] = useState<readonly number[]>([]);
  const pieceOf = (node: number) => cuts.filter((cut) => cut < node).length;
  const shift = (node: number) => (pieceOf(node) - cuts.length / 2) * 26;
  const pieces = cuts.length + 1;
  return (
    <section id="rhizome" data-part="extra" className="scroll-mt-0 px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[1.2fr_1fr]">
          <Title>Coupez-le, vous en aurez deux</Title>
          <Lead>Un rhizome n’est pas une racine. C’est une tige qui vit sous terre, comme celle de l’iris ou du gingembre. Un morceau avec un bourgeon suffit à refaire la plante.</Lead>
        </div>
        <div className="relative mt-10">
          <svg viewBox="-60 0 1120 400" aria-hidden className="block w-full overflow-visible [stroke-linecap:round] [stroke-linejoin:round]">
            <path d="M-60 232c190-13 372 9 560 0s380-9 560 2" className="fill-none stroke-(--line) stroke-2 [stroke-dasharray:2_12]" />
            {Array.from({ length: NODES }, (_, node) => {
              const x = 72 + node * 143;
              const last = node === NODES - 1 || cuts.includes(node);
              const roll = dice(`noeud ${node}`);
              return (
                <g key={node} style={{ translate: `${shift(node)}px ${node % 2 ? 5 : -4}px` }} className="transition-[translate] duration-500 ease-[cubic-bezier(0.2,0.9,0.2,1)] motion-reduce:transition-none">
                  {Array.from({ length: 5 }, (_, i) => {
                    const [from, down, side] = [x - 48 + i * 24, 58 + roll() * 78, (roll() - 0.5) * 50];
                    return <path key={i} d={`M${from} 262c${side * 0.7} ${down * 0.3} ${-side} ${down * 0.6} ${side} ${down}`} className="fill-none stroke-[#8d8662] stroke-[2.5]" />;
                  })}
                  <g style={{ transformOrigin: `${x + 30}px 236px` }} className={join("fill-(--tint) stroke-(--paper) stroke-[2.5] transition-[scale] duration-700 ease-[cubic-bezier(0.2,1.2,0.3,1)] motion-reduce:transition-none", last ? "scale-100 delay-150" : "scale-0")}>
                    {[[-74, 96, 1], [74, 104, 1], [-40, 150, 0], [44, 158, 0], [2, 196, 0]].map(([lean = 0, tall = 0, back]) => (
                      <path key={lean} className={back ? "fill-[#6f9c4b]" : undefined} d={`M${x + 20} 238c${lean * 0.05} ${-tall * 0.5} ${lean * 0.4} ${-tall * 0.85} ${lean} ${-tall}c${-lean * 0.1 + 12} ${tall * 0.3} ${-lean * 0.55 + 14} ${tall * 0.7} ${-lean + 21} ${tall}z`} />
                    ))}
                  </g>
                  <path d={`M${x - 74} 250c4-26 34-31 70-30s72 2 77 27-30 35-74 34-76-8-73-31z`} className="fill-[#d8cfa6] stroke-(--paper) stroke-[3]" />
                  <path d={`M${x - 44} 226c-9 14-9 34 1 49M${x - 8} 222c-9 16-9 40 0 57M${x + 30} 223c-8 16-8 38 0 54`} className="fill-none stroke-[#a3986a] stroke-2" />
                  <path d={`M${x + 22} 224c1-13 9-20 17-21 1 9-1 17-6 22z`} className={join("fill-(--tint) stroke-(--paper) stroke-2 transition-opacity duration-300 motion-reduce:transition-none", last && "opacity-0")} />
                </g>
              );
            })}
          </svg>
          {Array.from({ length: NODES - 1 }, (_, cut) => (
            <button
              key={cut}
              type="button"
              aria-pressed={cuts.includes(cut)}
              aria-label={`Couper entre le nœud ${cut + 1} et le nœud ${cut + 2}`}
              onClick={() => setCuts(cuts.includes(cut) ? cuts.filter((one) => one !== cut) : [...cuts, cut].sort((a, b) => a - b))}
              style={{ left: `${((60 + 143 * (cut + 1) + (shift(cut) + shift(cut + 1)) / 2) / 1120) * 100}%` }}
              className={join(RING, "group absolute top-[44%] h-[36%] w-11 -translate-x-1/2 cursor-pointer rounded-[8px] transition-[left] duration-500 motion-reduce:transition-none")}
            >
              <span className={join("mx-auto block h-full w-0 border-s-[3px] border-dashed transition-[height,border-color] duration-200 motion-reduce:transition-none", cuts.includes(cut) ? "border-transparent" : "border-(--ink)/45 group-hover:border-(--ink)")} />
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-12 gap-y-3 border-t border-(--line) pt-6">
          <p aria-live="polite" className="text-[clamp(1.375rem,2.4vw,1.875rem)] leading-tight font-semibold tracking-[-0.02em]">{pieces === 1 ? "Un rhizome, une plante. À vous de couper." : `${pieces} morceaux, ${pieces} plantes.`}</p>
          <p className="max-w-[31em] leading-relaxed text-(--soft)">Vos notes se partagent pareil&nbsp;: chacune est un fichier. Donnez-en trois, elles repartent sans nous.</p>
        </div>
      </div>
    </section>
  );
}

const FILES = ["jardin.md", "lichen.md", "livre.md", "mousse.md", "ombre.md", "patience.md", "pluie.md", "vieux-mur.md"];
const Folder = () => (
  <div aria-hidden className="grid overflow-hidden rounded-(--round) border border-(--line) bg-(--card) text-[1rem] sm:grid-cols-[11rem_1fr]">
    <ul className="grid content-start gap-0.5 border-(--line) p-4 max-sm:hidden sm:border-e">
      {[...FILES].sort().map((file) => <li key={file} className={join("rounded-[8px] px-3 py-1.5", file === "mousse.md" ? "bg-(--tint) font-semibold text-(--on-tint)" : "text-(--soft)")}>{file}</li>)}
    </ul>
    <pre className="p-6 font-[inherit] leading-relaxed whitespace-pre-wrap">{`# Mousse\n\n${NOTES[0]?.text ?? ""}`}</pre>
  </div>
);
/** Un bourgeon au bout d'une racine : la note est citée, elle n'est pas écrite. */
const Bud = () => (
  <svg viewBox="0 0 480 260" aria-hidden className="w-full rounded-(--round) border border-(--line) bg-(--card) text-[17px] font-semibold">
    <path d="M100 86C160 170 214 96 268 142s60 40 104 34M176 128c-4 26 6 40-8 62M232 126c8 24-4 40 6 58M318 166c-2 20 8 26 2 44" className="fill-none stroke-(--tint) stroke-[5] [stroke-linecap:round]" />
    <ellipse cx="96" cy="80" rx="62" ry="27" className="fill-[#f3ecd0]" />
    <text x="96" y="86" textAnchor="middle" className="fill-[#1d1c10]">Pluie</text>
    <ellipse cx="388" cy="176" rx="66" ry="27" className="fill-(--card) stroke-(--tint) stroke-[2.5] [stroke-dasharray:5_7]" />
    <text x="388" y="182" textAnchor="middle" className="fill-(--ink)">Pétrichor</text>
    <path d="M388 149c-3-17 5-29 17-33 2 14-3 26-12 33z" className="fill-(--tint)" />
  </svg>
);

export function RhizomePage() {
  const sign = (
    <svg viewBox="0 0 32 32" aria-hidden className="size-8 fill-none stroke-(--tint) stroke-[2.6] [stroke-linecap:round]">
      <path d="M4 18c6-5 11 4 17-1 3-2 4-2 7-1M11 17c-1 5 1 6-1 11M19 18c2 4 0 6 2 9M16 16c-3-6-1-10-6-13M16 16c0-6 3-9 8-11" />
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Rhizome" mark={sign} links={LINKS} act={["Planter une note", "#debut"]} />
      <main>
        <Underground />
        <ProofStories
          title="Ce qui a poussé chez eux"
          stories={[
            { who: "Ilse Corbaz, herboriste", before: "Trente ans de fiches, rangées par plante. Impossible de retrouver celles qui calment la toux.", after: "Elle a cité la toux partout où elle en parlait. Onze plantes sont venues la voir." },
            { who: "Atelier Vasseur, luthiers", before: "Un carnet par violon, et le même défaut noté neuf fois sans que personne le sache.", after: "Les neuf carnets mènent à une seule note\u00a0: la colle d’hiver." },
            { who: "Tomé Quintin, thésard", before: "Quatre cents lectures, un plan qui changeait tous les lundis.", after: "Il a cessé de faire des plans. Il a regardé où les racines se croisaient." },
          ]}
          note="Personnes d’exemple. Leur violon, leur toux et leur thèse aussi."
        />
        <Cutting />
        <Rows
          tone="card"
          title="Le jardin est à vous, la terre aussi"
          items={[
            { title: "Un dossier, des fichiers", text: "Vos notes sont du Markdown, dans un dossier de votre ordinateur. Tout éditeur de texte les ouvre. Même le jour où nous ne serons plus là.", figure: <Folder /> },
            { title: "Ce qui manque se voit aussi", text: "Citez une note qui n’existe pas\u00a0: un bourgeon l’attend au bout de la racine. C’est votre liste de choses à penser, et vous ne l’avez pas écrite.", figure: <Bud /> },
          ]}
        />
        <PlanCards
          title="Le terrain est gratuit"
          best={1}
          plans={[
            { name: "Chez vous", price: "0\u00a0€", per: "pour toujours", text: "Toutes les notes, tous les liens, sur votre ordinateur. Aucun compte.", points: ["Notes et liens sans limite", "La carte, la recherche, les bourgeons", "Marche sans réseau"], act: "Commencer un jardin" },
            { name: "Partout", price: "4\u00a0€", per: "par mois", text: "Le même jardin sur le téléphone et sur l’autre ordinateur, chiffré avant de partir.", points: ["Tout ce qui est gratuit", "Cinq appareils", "Un an d’anciennes versions", "La clé reste chez vous"], act: "Le prendre partout" },
          ]}
        />
        <FaqOpen
          tone="card"
          title="Gratter un peu"
          items={[
            ["Faut-il apprendre une syntaxe\u00a0?", "Deux crochets avant, deux crochets après. C’est tout pour les liens. Le reste est du Markdown, et vous pouvez l’ignorer."],
            ["Et avec dix mille notes\u00a0?", "La carte ne montre que les voisines de celle que vous lisez. Personne n’a jamais retrouvé son chemin en regardant toute la forêt."],
            ["Que voyez-vous de mes notes\u00a0?", "Rien. Sans l’offre Partout, elles ne quittent pas votre machine. Avec, elles partent chiffrées, et nous n’avons pas la clé."],
            ["Et si je perds la clé\u00a0?", "Il vous reste le dossier, lisible, sur chaque appareil. La clé ne protège que la copie de passage."],
          ]}
        />
        <EndCard
          title="Une note suffit pour commencer un sous-bois"
          lead="La deuxième saura déjà où pousser."
          act={["Écrire la première", "#demo"]}
          art={["M-20 70c90 60 60 130 170 170s70 10 120 70M78 128c-30 20-20 50-50 70M150 240c-40 0-40 40-70 60", "M820 60c-70 40-50 130-160 160s-90 30-130 90M728 130c30 30 10 60 40 90M660 220c40 10 40 50 70 70"].map((root, i) => (
            <svg key={root} viewBox={i ? "520 0 280 300" : "0 0 280 300"} aria-hidden className={join("absolute bottom-0 h-2/5 fill-none stroke-(--line) stroke-[7] [stroke-linecap:round] sm:h-full lg:h-[150%]", i ? "right-0" : "left-0")}>
              <path d={root} />
            </svg>
          ))}
        />
      </main>
      <FootGiant name="Rhizome" letter={0.56} links={LINKS} note="Page de démonstration. Rhizome, ses jardiniers et ses tarifs sont imaginaires. La carte du haut se lit vraiment dans le texte des notes, la vôtre comprise, et ne quitte pas votre navigateur. Ce qui est dit de la mousse, du lichen et des rhizomes est vrai." />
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

/** Un cadre centré, qui reprend un dessin du haut de la page. */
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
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

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
