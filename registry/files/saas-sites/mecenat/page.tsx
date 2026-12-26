"use client";

import "@fontsource-variable/syne/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Un rail à gauche sur grand écran, une barre en haut ailleurs. La page se décale d'autant : `RAILED` sur son contenu. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Principale" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
        <Brand name={name} mark={mark} className="lg:mb-6" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(LINK, "max-lg:hidden")}>{label}</a>)}
        <Go href={act[1]} className="mt-auto max-lg:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="lg:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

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

/** Le nom, les liens, la note : trois colonnes. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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

/** Des billets de longueurs inégales, posés en colonnes. */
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
