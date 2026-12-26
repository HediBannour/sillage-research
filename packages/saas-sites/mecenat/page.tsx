"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndCard, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Tabs } from "../kit/features";
import { TONES, dressed, join, type Look } from "../kit/look";
import { NavRail, RAILED } from "../kit/nav";
import { Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const { sin, cos, PI, abs, exp, floor, max, min, hypot } = Math;

// --- Les dessins : soixante-quatre fils, cinq façons de les ranger -----------
const THREADS = 64;
const DOTS = 96;
/** Où passe le fil `i`, à la part `u` de sa longueur, à l'instant `t`. Le dessin tient dans un carré de -1 à 1. */
type Pen = (i: number, u: number, t: number) => readonly [number, number];
const soft = (a: number, b: number, x: number) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const some = (n: number) => (((sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
/** Un vase sur le tour : un fil par anneau, du pied au col. */
const vase: Pen = (i, u, t) => {
  const [h, a] = [i / (THREADS - 1), u * 2 * PI];
  const r = 0.27 + 0.36 * max(0, sin(PI * (h * 0.84 + 0.05))) ** 1.25 - 0.2 * soft(0.62, 0.88, h) + 0.13 * soft(0.9, 1, h) + 0.03 * sin(h * 7 - t * 0.9) + 0.007 * sin(a * 4 + h * 34 + t * 3);
  return [r * cos(a), 0.8 - 1.5 * h + r * 0.24 * sin(a)];
};
/** Une île en courbes de niveau. La mer monte : chaque courbe prend lentement la place de la suivante. */
const island: Pen = (i, u, t) => {
  const [l, a] = [(i + ((t * 0.35) % 1)) / THREADS, u * 2 * PI];
  const shore = 0.21 * sin(2 * a + 1.3 + l * 1.6) + 0.15 * sin(3 * a - l * 2.4 + 0.8) + 0.09 * sin(5 * a + l * 4) + 0.05 * sin(9 * a - l * 7) + 0.03 * sin(16 * a + l * 11);
  const r = 0.66 * (1 - l) ** 0.85 * (1 + shore * (1 - 0.6 * l));
  return [r * cos(a) * 1.08 + l * 0.2 - 0.08, r * sin(a) * 0.94 - l * 0.16 + 0.03];
};
/** Une pose longue : chaque étoile laisse un arc autour du pôle. */
const stars: Pen = (i, u, t) => {
  const r = 0.03 + 0.86 * (i / THREADS) ** 0.75;
  const a = some(i + 1) * 2 * PI + t * 0.07 + u * (0.5 + some(i + 40) * 1.1);
  return [0.06 + r * cos(a), 0.1 + r * sin(a)];
};
/** Une bande son, tranche après tranche, la plus ancienne au fond. */
const sound: Pen = (i, u, t) => {
  const x = (u - 0.5) * 1.9;
  const wave = sin(x * 9 + i * 0.7 + t * 1.3) + 0.6 * sin(x * 17 - i * 1.1 - t * 1.9) + 0.4 * sin(x * 33 + i * 2.3 + t * 2.7);
  return [x, -0.62 + (1.44 * i) / THREADS - exp(-((x * 2) ** 2)) * 0.2 * abs(wave) - 0.004 * sin(x * 60 + i * 5)];
};
/** Une fronde de fougère : le premier fil est la tige, les autres les folioles, une à gauche, une à droite. */
const fern: Pen = (i, u, t) => {
  const [v, q, back] = [i / (THREADS - 1), u < 0.5 ? u * 2 : 2 - u * 2, u < 0.5 ? -1 : 1];
  const stem = (w: number) => [-0.16 + (0.42 + 0.05 * sin(t * 0.8)) * w * w, 0.92 - 1.72 * w + 0.1 * w * w] as const;
  if (i === 0) return [stem(q)[0] + back * 0.008, stem(q)[1]];
  const side = floor(i) % 2 ? 1 : -1;
  const long = 0.66 * max(0, sin(PI * (0.1 + 0.9 * v))) ** 0.75 * (1 - 0.28 * v) + 0.015;
  const turn = 1.28 - 0.75 * v;
  const wide = 0.051 * sin(PI * q ** 0.7) * (0.75 + 0.25 * cos(q * 58)) * (0.4 + long) * back;
  return [stem(v)[0] + sin(turn) * side * q * long - cos(turn) * wide * 0.6 * side, stem(v)[1] - cos(turn) * q * long + 0.26 * long * q * q + wide];
};

// --- Les auteurs -------------------------------------------------------------
interface Author {
  name: string;
  craft: string;
  line: string;
  pen: Pen;
  /** Un fil peut cacher ceux de derrière. Les étoiles, non. */
  solid: number;
  tones: readonly [paper: string, card: string, ink: string, soft: string, line: string, tint: string, onTint: string];
  /** Ce que coûte une heure de son travail, et de quoi elle est faite. */
  hour: number;
  stuff: string;
  gifts: readonly [string, string, string];
}
const AUTHORS: readonly Author[] = [
  { name: "Maud Serres", craft: "potière", line: "Elle tourne des vases trop grands pour sa cuisine.", pen: vase, solid: 1, tones: ["#f3c9b1", "#f9dece", "#3a1408", "#6a3a28", "#d9a487", "#a63c1c", "#fff6ef"], hour: 18, stuff: "d’atelier", gifts: ["Une photo du four, chaque mois, à l’ouverture", "Les essais d’émail, ratés compris", "Un bol par an, avec le défaut de votre choix"] },
  { name: "Ilyes Haddad", craft: "cartographe", line: "Il relève les côtes d’îles qui n’existent pas.", pen: island, solid: 1, tones: ["#bfe3e0", "#d9f0ee", "#0b3a3d", "#2f5e60", "#8fc4c0", "#0f6a6d", "#ffffff"], hour: 22, stuff: "de plume", gifts: ["La carte du mois, à regarder de près", "La même à imprimer, avec ses légendes", "Une crique à votre nom"] },
  { name: "Tove Lind", craft: "photographe", line: "Elle ouvre l’obturateur, et laisse la Terre tourner.", pen: stars, solid: 0, tones: ["#1d1a45", "#292561", "#f1eaff", "#b9b2e0", "#4a4488", "#c3b2ff", "#1d1a45"], hour: 20, stuff: "de nuit claire", gifts: ["Le ciel du mois, commenté", "Les poses longues, en grand format", "Une nuit dehors avec elle, si le temps le veut"] },
  { name: "Noé Kaplan", craft: "preneur de sons", line: "Il enregistre ce que l’on n’entend plus.", pen: sound, solid: 1, tones: ["#f7e04b", "#fbeb85", "#1c1a05", "#565012", "#cfb51c", "#1c1a05", "#f7e04b"], hour: 16, stuff: "de silence", gifts: ["Un son par semaine, à deviner", "La bande entière, sans coupe", "Le matin de votre rue, enregistré pour vous"] },
  { name: "Inès Vauclair", craft: "dessinatrice", line: "Elle dessine les fougères, une foliole après l’autre.", pen: fern, solid: 1, tones: ["#cfe8a9", "#e0f2c5", "#16320c", "#41592f", "#a3c574", "#2c6a18", "#ffffff"], hour: 19, stuff: "de sous-bois", gifts: ["Une planche par mois", "Ses croquis de terrain, avec la boue", "Une planche originale par an"] },
];
const MAUD = AUTHORS[0] as Author;
/** La tenue de la page à l'arrivée. Chaque auteur y met ensuite ses couleurs. */
const LOOK: Look = {
  paper: "#f3c9b1", card: "#f9dece", ink: "#3a1408", soft: "#6a3a28", line: "#d9a487", tint: "#a63c1c", onTint: "#fff6ef",
  display: "'Syne Variable', Syne, sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 20, press: 24, weight: 800, track: -0.045, lead: 1, size: 3.5, wide: 74,
};
const dress = ({ tones: [paper, card, ink, soft, line, tint, onTint] }: Author): Look => ({ ...LOOK, paper, card, ink, soft, line, tint, onTint, dark: paper === "#1d1a45" });
const NAMES = ["--paper", "--card", "--ink", "--soft", "--line", "--tint", "--on-tint"];
/** Déclarées comme des couleurs, les variables savent passer de l'une à l'autre : toute la page vire d'un seul mouvement. */
const FADE = `${NAMES.map((name) => `@property ${name}{syntax:"<color>";inherits:true;initial-value:#fff}`).join("")}.mecenat{transition:${[...NAMES, "background-color", "color"].map((name) => `${name} .8s`).join()}}@media (prefers-reduced-motion:reduce){.mecenat{transition:none}}`;
const first = ({ name }: Author) => name.split(" ")[0] ?? name;
/** « de Maud », mais « d’Ilyes ». */
const whose = (author: Author) => (/^[AEIOUY]/.test(author.name) ? "d’" : "de ") + first(author);

const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const mix = (from: number[], to: number[], part: number) => from.map((value, i) => value + ((to[i] ?? value) - value) * part);
/** Le grand dessin. Changer d'auteur ne l'efface pas : chaque fil quitte sa place et va prendre la suivante. */
function Loom({ author }: { author: Author }) {
  const host = useRef<HTMLDivElement>(null);
  const hand = useRef({ x: 9, y: 9 });
  const size = THREADS * (DOTS + 1) * 2;
  const held = useRef({ author, at: 1, now: new Float32Array(size), from: new Float32Array(size), paper: rgb(author.tones[0]), tint: rgb(author.tones[5]), solid: author.solid });
  useDrawing(host, (c, { width, height, dpr, time, delta, still }) => {
    const h = held.current;
    if (h.author !== author) {
      h.from.set(h.now);
      [h.author, h.at] = [author, 0];
    }
    const ease = still ? 1 : 1 - exp(-delta * 5);
    h.at = still ? 1 : min(1, h.at + delta / 1.5);
    h.paper = mix(h.paper, rgb(author.tones[0]), ease);
    h.tint = mix(h.tint, rgb(author.tones[5]), ease);
    h.solid += (author.solid - h.solid) * ease;
    const unit = min(width, height) * 0.49;
    c.translate(width / 2, height / 2);
    c.lineJoin = "round";
    c.strokeStyle = `rgb(${h.tint.join(" ")})`;
    c.fillStyle = `rgb(${h.paper.join(" ")} / ${h.solid})`;
    for (let i = 0; i < THREADS; i++) {
      const t = max(0, min(1, h.at * 1.5 - (i / THREADS) * 0.5));
      const part = t * t * t * (t * (6 * t - 15) + 10);
      c.beginPath();
      for (let j = 0; j <= DOTS; j++) {
        const at = (i * (DOTS + 1) + j) * 2;
        const goal = author.pen(i, j / DOTS, time + 2.4);
        let x = (h.from[at] ?? 0) + (goal[0] - (h.from[at] ?? 0)) * part;
        let y = (h.from[at + 1] ?? 0) + (goal[1] - (h.from[at + 1] ?? 0)) * part;
        h.now[at] = x;
        h.now[at + 1] = y;
        // Le pointeur écarte les fils, comme une main dans une chaîne de métier.
        const [dx, dy] = [x - hand.current.x, y - hand.current.y];
        const push = 0.055 * exp(-(dx * dx + dy * dy) / 0.03);
        const far = hypot(dx, dy) || 1;
        x += (dx / far) * push;
        y += (dy / far) * push;
        c.lineTo(x * unit, y * unit);
      }
      if (h.solid > 0.01) c.fill();
      c.lineWidth = (i % 8 ? 1.15 : 2.1) * dpr;
      c.stroke();
    }
    return true;
  });
  return (
    <div
      ref={host}
      aria-hidden
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const unit = min(box.width, box.height) * 0.49;
        hand.current = { x: (event.clientX - box.left - box.width / 2) / unit, y: (event.clientY - box.top - box.height / 2) / unit };
      }}
      onPointerLeave={() => {
        hand.current = { x: 9, y: 9 };
      }}
      className="relative h-[24rem] sm:h-[32rem] lg:h-[min(38rem,56vh)]"
    />
  );
}
/** Le même dessin, arrêté et en peu de traits : une vignette, ou le fond d'un cadre. */
function Etching({ author: { pen, solid, tones }, rows, className }: { author: Author; rows: number; className?: string }) {
  return (
    <svg viewBox="-1.05 -1.05 2.1 2.1" aria-hidden className={className} style={{ background: tones[0], fill: solid ? tones[0] : "none", stroke: tones[5] }}>
      {Array.from({ length: rows }, (_, row) => (
        <path key={row} vectorEffect="non-scaling-stroke" strokeWidth="1.1" d={`M${Array.from({ length: 49 }, (_, j) => pen(floor((row * THREADS) / rows) + (row % 2), j / 48, 2.4).map((n) => n.toFixed(3)).join(" ")).join("L")}`} />
      ))}
    </svg>
  );
}

// --- Les paliers -------------------------------------------------------------
const TIERS = [3, 8, 20] as const;
const euros = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
/** Au centime : cinq pour cent pour la maison, puis la banque. */
const ours = (price: number) => Math.round(price * 5) / 100;
const bank = (price: number) => Math.round(price * 1.5 + 25) / 100;
const net = (price: number) => price - ours(price) - bank(price);
const minutes = (price: number, { hour }: Author) => (net(price) / hour) * 60;
/** Les minutes, au trait : un trait en vaut une, comme sur le tour d'une montre. */
const Strokes = ({ many, lit }: { many: number; lit: boolean }) => (
  <span className="mt-auto block pt-5 text-[0.9375rem]">
    <span aria-hidden className="flex flex-wrap items-end gap-x-[3px] gap-y-1.5">{Array.from({ length: many }, (_, i) => <span key={i} className={join("w-0.5 rounded-full", i % 5 ? "h-2.5" : "h-4", lit ? "bg-(--tint)" : "bg-(--line)")} />)}</span>
    <span className={join("mt-2 block tabular-nums", !lit && "text-(--soft)")}>{many} minutes</span>
  </span>
);
interface Choosing {
  author: Author;
  tier: number;
}
function Stage({ author, tier, pick, climb }: Choosing & { pick: (author: Author) => void; climb: (tier: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const price = TIERS[tier] ?? 8;
  const given = useGlide(minutes(price, author));
  const go = (i: number) => () => pick(AUTHORS[i] ?? MAUD);
  useTour(host, [[2200, go(1)], [2900, () => climb(2)], [1500, go(2)], [3100, go(3)], [2900, () => climb(1)], [1200, go(4)], [3300, go(0)]], 0.35);
  return (
    <section ref={host} data-part="hero" className="px-5 pt-6 pb-10 sm:px-8 lg:min-h-svh lg:px-10 lg:pt-10">
      <div id="demo" data-part="demo" className="mx-auto flex h-full max-w-(--wide) scroll-mt-20 flex-col">
        <div className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <h1 className="font-(family-name:--display) text-[clamp(2.4rem,12.2vw,4.5rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em] lg:text-[clamp(2.8rem,calc(6.5vw-1.25rem),5rem)]">{["Offrez ", "du temps ", "à ceux ", "qui font"].map((line) => <span key={line} className="block whitespace-nowrap">{line}</span>)}</h1>
            <Lead className="mt-6 max-w-[30em]!">Quelques euros par mois n’achètent pas une œuvre. Ils achètent des minutes de travail, et c’est ce qui manque le plus.</Lead>
            <fieldset className="mt-7 grid max-w-xl grid-cols-5 gap-2 sm:gap-3">
              <legend className="sr-only">Choisir un auteur</legend>
              {AUTHORS.map((one) => (
                <label key={one.name} className="group relative cursor-pointer rounded-[14px] text-center outline-offset-8 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ink)">
                  <Etching author={one} rows={16} className={join("aspect-square w-full rounded-[14px] outline-offset-3 transition-[outline-color,translate] duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none", one === author ? "outline-3 outline-(--ink)" : "outline-1 outline-(--line)")} />
                  <span className={join("mt-2.5 block text-[0.9375rem]", one === author && "font-bold")}>{first(one)}</span>
                  <input type="radio" name="mecenat-auteur" checked={one === author} onChange={() => pick(one)} aria-label={`${one.name}, ${one.craft}`} className="absolute inset-0 cursor-pointer appearance-none rounded-[14px] outline-none" />
                </label>
              ))}
            </fieldset>
          </div>
          <div>
            <Loom author={author} />
            <p aria-live="polite" className="mt-1 min-h-13 text-center text-[1.0625rem]"><b className="font-bold">{author.name}</b>, {author.craft}. <span className="text-(--soft)">{author.line}</span></p>
          </div>
        </div>
        <fieldset className="mt-7 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1.35fr]">
          <legend className="sr-only">Choisir un palier</legend>
          {TIERS.map((cost, i) => (
            <label key={cost} className={join("relative flex cursor-pointer flex-col rounded-(--round) border-2 p-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)", i === tier ? "border-(--tint) bg-(--card)" : "border-(--line)")}>
              <span className="flex items-baseline gap-2"><span className="font-(family-name:--display) text-[1.875rem] leading-none font-(--title-weight) tabular-nums">{cost}&nbsp;€</span>par mois</span>
              <span className={join("mt-3 flex gap-2 leading-snug", i > tier && "text-(--soft)")}><Glyph name={i > tier ? "plus" : "check"} className="mt-0.5" />{author.gifts[i]}</span>
              <Strokes many={Math.round(minutes(cost, author))} lit={i <= tier} />
              <input type="radio" name="mecenat-palier" checked={i === tier} onChange={() => climb(i)} aria-label={`${cost}\u00a0€ par mois\u00a0: ${author.gifts.slice(0, i + 1).join("\u00a0; ")}`} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
            </label>
          ))}
          <div style={TONES.tint} className="flex flex-col justify-between gap-4 rounded-(--round) p-5 sm:col-span-3 xl:col-span-1">
            <p role="status" className="sr-only">Vous offrez à {first(author)} {Math.round(minutes(price, author))} minutes {author.stuff}, chaque mois.</p>
            <p aria-hidden className="text-[1.0625rem] leading-tight">Vous offrez à {first(author)}<b className="mt-1 mb-1.5 flex items-baseline gap-2.5 font-(family-name:--display) text-[clamp(1.2rem,6vw,1.5rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums"><span className="text-[clamp(3rem,15vw,3.5rem)] leading-[0.92] lg:text-[clamp(3.5rem,4.6vw,4.25rem)]">{Math.round(given)}</span>minutes</b>{author.stuff}, chaque mois</p>
            <p className="grid grid-cols-[auto_1fr] items-center gap-4 text-[0.9375rem] leading-snug tabular-nums"><Go href="#debut">Soutenir {first(author)}</Go><span>{euros(net(price))} lui reviennent, et son heure en vaut {author.hour}.</span></p>
          </div>
        </fieldset>
      </div>
    </section>
  );
}

/** Un mois de travail, heure par heure : vingt-deux jours de sept heures, que les mécènes remplissent. */
const DAYS = 22;
const HOURS = 7;
function Month({ author, tier }: Choosing) {
  const [many, setMany] = useState(60);
  const price = TIERS[tier] ?? 8;
  const each = minutes(price, author) / 60;
  const funded = many * each;
  const whole = min(DAYS * HOURS, floor(funded));
  const needed = Math.ceil((DAYS * HOURS) / each);
  const days = floor(whole / HOURS);
  return (
    <Part name="extra" id="mois" tone="tint">
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-14">
        <Title>Un mois entier, combien de mécènes&nbsp;?</Title>
        <Lead>Un carré, une heure {whose(author)}. Une colonne, un jour. Le reste du mois se passe à faire autre chose pour gagner sa vie.</Lead>
      </div>
      <div aria-hidden className="mt-10 grid grid-flow-col grid-rows-7 gap-[3px] sm:gap-1.5">
        {Array.from({ length: DAYS * HOURS }, (_, i) => <span key={i} style={{ transitionDelay: `${floor(i / HOURS) * 12}ms` }} className={join("aspect-square rounded-[3px] border border-(--ink) transition-colors duration-200 motion-reduce:transition-none sm:rounded-[6px]", i < whole ? "bg-(--ink)" : "opacity-40")} />)}
      </div>
      <div className="mt-8 grid gap-x-14 gap-y-6 lg:grid-cols-[1fr_1.25fr] lg:items-center">
        <Dial label={`Mécènes à ${price}\u00a0€ par mois`} shown={many.toLocaleString("fr-FR")} value={many} min={1} max={1400} onChange={setMany} />
        <p aria-live="polite" className="text-[1.25rem] leading-snug">
          {whole >= DAYS * HOURS ? <b className="font-bold">Le mois est plein. {first(author)} ne fait plus que cela.</b> : <><b className="font-bold">{whole} {whole > 1 ? "heures" : "heure"}{days > 0 && `, soit ${days} ${days > 1 ? "jours" : "jour"}${whole % HOURS ? ` et ${whole % HOURS}\u00a0h` : ""}`}.</b> Il en faudrait {needed.toLocaleString("fr-FR")} pour le mois entier.</>}
        </p>
      </div>
    </Part>
  );
}

/** Un morceau de l'atelier, tel que les mécènes le voient. */
const Scrap = ({ top, children }: { top: string; children: ReactNode }) => (
  <div className="flex min-h-72 flex-col justify-end rounded-(--round) bg-(--card) p-6 sm:p-9">
    <p className="text-(--soft)">{top}</p>
    <div className="mt-3 text-[clamp(1.375rem,2.6vw,1.875rem)] leading-snug font-semibold">{children}</div>
  </div>
);
const LINKS = [["Les auteurs", "#demo"], ["Un mois entier", "#mois"], ["L’atelier", "#fonctions"], ["Notre part", "#tarifs"], ["Questions", "#questions"]] as const;

export function MecenatPage() {
  const [author, setAuthor] = useState(MAUD);
  const [tier, setTier] = useState(1);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[1.8]"><path d="M12 3a9 9 0 110 18 9 9 0 010-18zm0 3.2a5.8 5.8 0 110 11.6 5.8 5.8 0 010-11.6zm0 3.2a2.6 2.6 0 110 5.2 2.6 2.6 0 010-5.2z" /></svg>;
  return (
    <div id="haut" style={dressed(dress(author)) as CSSProperties} className="mecenat min-h-svh text-balance">
      <style href="mecenat" precedence="low">{FADE}</style>
      <NavRail name="Mécénat" mark={mark} links={LINKS} act={["Ouvrir un atelier", "#debut"]} />
      <div className={RAILED}>
        <main>
          <Stage author={author} tier={tier} pick={setAuthor} climb={setTier} />
          <Month author={author} tier={tier} />
          <Tabs
            title="Un atelier, pas une vitrine"
            items={[
              { title: "Un journal pour ceux qui soutiennent", text: "Une photo, trois lignes, un son. Vos mécènes suivent le travail, pas la publicité du travail.", figure: <Scrap top="Mardi, 18&nbsp;h&nbsp;40, pour les mécènes">Le grand vase a fendu au séchage. Je recommence demain, avec moins d’eau et plus de patience.</Scrap> },
              { title: "Un objectif en heures", text: "Vous dites combien vaut votre heure. La page compte en journées, et chacun comprend ce qu’il donne.", figure: <Scrap top={`Avec 120 mécènes à 8\u00a0€, pour ${first(author)}`}>{floor(120 * minutes(8, author) / 60)} heures par mois, libres de tout le reste.</Scrap> },
              { title: "Des paliers à votre mesure", text: "Trois, pas davantage. Vous promettez ce que vous savez tenir, même en février.", figure: <Scrap top={`Le palier à 20\u00a0€ ${whose(author)}`}>{author.gifts[2]}.</Scrap> },
              { title: "Des départs sans rancune", text: "On arrête d’un geste, on garde ce qu’on a reçu, et personne ne demande pourquoi.", figure: <Scrap top="Un mécène s’en va">«&nbsp;Je change de travail, je reviendrai.&nbsp;» Ses deux ans de journal restent à lui.</Scrap> },
            ]}
          />
          <ProofWall
            tone="card"
            title="Ce qu’ils ont fait de ces heures"
            voices={[
              { text: "J’ai arrêté les cours du jeudi. Le jeudi, maintenant, je tourne.", who: "Maud Serres", role: "potière" },
              { text: "Je donne trois euros à un homme qui dessine des îles. Un jour il m’a demandé si la mienne avait un port. J’y pense encore.", who: "Colette Aubry", role: "mécène depuis deux hivers" },
              { text: "Personne ne m’avait jamais payé pour me taire.", who: "Noé Kaplan", role: "preneur de sons" },
              { text: "Ma fille a choisi la photographe parce que la page est devenue bleu nuit. Il y a de plus mauvaises raisons.", who: "Karim Belhadj", role: "mécène" },
              { text: "Trente planches de fougères par an, au lieu de neuf. Les fougères n’ont pas l’air surprises.", who: "Inès Vauclair", role: "dessinatrice" },
            ]}
            note="Auteurs et mécènes inventés. Les dessins de la page aussi sont faits pour elle, par le calcul."
          />
          <PlanCards
            title="Notre part, écrite en grand"
            lead="La banque prend la sienne à part&nbsp;: 1,5&nbsp;% et 25 centimes par paiement."
            best={1}
            plans={[
              { name: "Établi", price: "5\u00a0%", per: "de ce que vous recevez", text: "Pour commencer sans rien avancer.", points: ["Une page à votre couleur", "Trois paliers", "Un virement par mois"], act: "Ouvrir mon établi" },
              { name: "Atelier", price: "12\u00a0€", per: "par mois", text: "Sans pourcentage\u00a0: moins cher que l’Établi au-delà de 240\u00a0€ reçus par mois.", points: ["Tout l’Établi", "Le journal en son et en images", "Votre nom de domaine"], act: "Ouvrir mon atelier" },
              { name: "Troupe", price: "30\u00a0€", per: "par mois", text: "À cinq, avec une caisse commune et une règle de partage que chacun peut lire.", points: ["Tout l’Atelier", "Cinq auteurs", "Le partage, au centime"], act: "Réunir la troupe" },
            ]}
            note="Tarifs imaginaires. Le calcul des minutes, en haut de la page, applique ceux de l’Établi."
          />
          <FaqTalk
            title="On peut demander"
            items={[
              ["Et si je ne tiens pas mes promesses\u00a0?", "Vous le dites, c’est tout. Un mois difficile se met en pause d’un geste\u00a0: vos mécènes ne sont pas débités, et le mois suivant reprend."],
              ["À qui appartient ce que je publie\u00a0?", "À vous. Nous l’affichons à vos mécènes, nous ne le revendons pas, et tout s’en va avec vous."],
              ["Pourquoi compter en minutes\u00a0?", "Parce que «\u00a0huit euros\u00a0» ne dit rien d’un métier. «\u00a0Vingt-quatre minutes de tour\u00a0», si."],
              ["Un mécène peut-il rester discret\u00a0?", "Oui. L’auteur voit alors une somme et un pays, jamais un nom."],
            ]}
          />
          <EndCard
            title="Votre prochain vase est attendu"
            lead="Dites ce que vous faites, et ce que vaut votre heure."
            act={["Ouvrir mon atelier", "#haut"]}
            art={<Etching author={author} rows={32} className="absolute top-1/2 end-[-14rem] w-[30rem] -translate-y-1/2 bg-transparent! opacity-45 max-md:hidden" />}
          />
        </main>
        <FootColumns name="Mécénat" mark={mark} links={LINKS} line="Des minutes de travail, offertes par ceux qui aiment le résultat." note="Mécénat est imaginaire, comme ses cinq auteurs et leurs tarifs. Les cinq dessins sont faits des mêmes soixante-quatre fils, rangés autrement&nbsp;; les minutes sont calculées, frais déduits." />
      </div>
    </div>
  );
}
