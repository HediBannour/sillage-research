"use client";

import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { EndCard, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Rows } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavCorner, type Way } from "../kit/nav";
import { Act, Go, Lead, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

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
