"use client";

import "@fontsource-variable/syne/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const { sin, cos, PI, abs, exp, floor, max, min, hypot } = Math;

// --- The drawings: sixty-four threads, five ways to arrange them -------------
const THREADS = 64;
const DOTS = 96;
/** Where thread `i` passes, at share `u` of its length, at time `t`. The drawing fits in a square from -1 to 1. */
type Pen = (i: number, u: number, t: number) => readonly [number, number];
const soft = (a: number, b: number, x: number) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const some = (n: number) => (((sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
/** A vase on the wheel: one thread per ring, from foot to neck. */
const vase: Pen = (i, u, t) => {
  const [h, a] = [i / (THREADS - 1), u * 2 * PI];
  const r = 0.27 + 0.36 * max(0, sin(PI * (h * 0.84 + 0.05))) ** 1.25 - 0.2 * soft(0.62, 0.88, h) + 0.13 * soft(0.9, 1, h) + 0.03 * sin(h * 7 - t * 0.9) + 0.007 * sin(a * 4 + h * 34 + t * 3);
  return [r * cos(a), 0.8 - 1.5 * h + r * 0.24 * sin(a)];
};
/** An island in contour lines. The sea rises: each contour slowly takes the place of the next. */
const island: Pen = (i, u, t) => {
  const [l, a] = [(i + ((t * 0.35) % 1)) / THREADS, u * 2 * PI];
  const shore = 0.21 * sin(2 * a + 1.3 + l * 1.6) + 0.15 * sin(3 * a - l * 2.4 + 0.8) + 0.09 * sin(5 * a + l * 4) + 0.05 * sin(9 * a - l * 7) + 0.03 * sin(16 * a + l * 11);
  const r = 0.66 * (1 - l) ** 0.85 * (1 + shore * (1 - 0.6 * l));
  return [r * cos(a) * 1.08 + l * 0.2 - 0.08, r * sin(a) * 0.94 - l * 0.16 + 0.03];
};
/** A long exposure: each star leaves an arc around the pole. */
const stars: Pen = (i, u, t) => {
  const r = 0.03 + 0.86 * (i / THREADS) ** 0.75;
  const a = some(i + 1) * 2 * PI + t * 0.07 + u * (0.5 + some(i + 40) * 1.1);
  return [0.06 + r * cos(a), 0.1 + r * sin(a)];
};
/** A soundtrack, slice after slice, the oldest at the back. */
const sound: Pen = (i, u, t) => {
  const x = (u - 0.5) * 1.9;
  const wave = sin(x * 9 + i * 0.7 + t * 1.3) + 0.6 * sin(x * 17 - i * 1.1 - t * 1.9) + 0.4 * sin(x * 33 + i * 2.3 + t * 2.7);
  return [x, -0.62 + (1.44 * i) / THREADS - exp(-((x * 2) ** 2)) * 0.2 * abs(wave) - 0.004 * sin(x * 60 + i * 5)];
};
/** A fern frond: the first thread is the stem, the others are the leaflets, one left, one right. */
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

// --- The creators ------------------------------------------------------------
interface Author {
  name: string;
  craft: string;
  line: string;
  pen: Pen;
  /** A thread can hide the ones behind it. Stars cannot. */
  solid: number;
  tones: readonly [paper: string, card: string, ink: string, soft: string, line: string, tint: string, onTint: string];
  /** What an hour of their work costs, and what it is made of. */
  hour: number;
  stuff: string;
  gifts: readonly [string, string, string];
}
const AUTHORS: readonly Author[] = [
  { name: "Maud Serres", craft: "potter", line: "She throws vases too big for her kitchen.", pen: vase, solid: 1, tones: ["#f3c9b1", "#f9dece", "#3a1408", "#6a3a28", "#d9a487", "#a63c1c", "#fff6ef"], hour: 18, stuff: "at the wheel", gifts: ["A photo of the kiln every month, as it opens", "The glaze tests, failures included", "One bowl per year, with the flaw of your choice"] },
  { name: "Ilyes Haddad", craft: "mapmaker", line: "He charts the coasts of islands that don’t exist.", pen: island, solid: 1, tones: ["#bfe3e0", "#d9f0ee", "#0b3a3d", "#2f5e60", "#8fc4c0", "#0f6a6d", "#ffffff"], hour: 22, stuff: "with pen and ink", gifts: ["The map of the month, to look at closely", "The same one to print, with its legends", "A cove named after you"] },
  { name: "Tove Lind", craft: "photographer", line: "She opens the shutter and lets the Earth turn.", pen: stars, solid: 0, tones: ["#1d1a45", "#292561", "#f1eaff", "#b9b2e0", "#4a4488", "#c3b2ff", "#1d1a45"], hour: 20, stuff: "of clear night", gifts: ["The sky of the month, with commentary", "The long exposures, in large format", "A night outdoors with her, weather permitting"] },
  { name: "Noé Kaplan", craft: "sound recordist", line: "He records what we no longer hear.", pen: sound, solid: 1, tones: ["#f7e04b", "#fbeb85", "#1c1a05", "#565012", "#cfb51c", "#1c1a05", "#f7e04b"], hour: 16, stuff: "of silence", gifts: ["One sound a week, to guess", "The whole tape, uncut", "Morning on your street, recorded for you"] },
  { name: "Inès Vauclair", craft: "illustrator", line: "She draws ferns, one leaflet at a time.", pen: fern, solid: 1, tones: ["#cfe8a9", "#e0f2c5", "#16320c", "#41592f", "#a3c574", "#2c6a18", "#ffffff"], hour: 19, stuff: "in the undergrowth", gifts: ["One plate per month", "Her field sketches, mud included", "One original plate per year"] },
];
const MAUD = AUTHORS[0] as Author;
/** What the page wears on arrival. Each creator then brings their own colors. */
const LOOK: Look = {
  paper: "#f3c9b1", card: "#f9dece", ink: "#3a1408", soft: "#6a3a28", line: "#d9a487", tint: "#a63c1c", onTint: "#fff6ef",
  display: "'Syne Variable', Syne, sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 20, press: 24, weight: 800, track: -0.045, lead: 1, size: 3.5, wide: 74,
};
const dress = ({ tones: [paper, card, ink, soft, line, tint, onTint] }: Author): Look => ({ ...LOOK, paper, card, ink, soft, line, tint, onTint, dark: paper === "#1d1a45" });
const NAMES = ["--paper", "--card", "--ink", "--soft", "--line", "--tint", "--on-tint"];
/** Declared as colors, the variables know how to blend from one to another: the whole page turns in a single move. */
const FADE = `${NAMES.map((name) => `@property ${name}{syntax:"<color>";inherits:true;initial-value:#fff}`).join("")}.mecenat{transition:${[...NAMES, "background-color", "color"].map((name) => `${name} .8s`).join()}}@media (prefers-reduced-motion:reduce){.mecenat{transition:none}}`;
const first = ({ name }: Author) => name.split(" ")[0] ?? name;
/** French elides "de" before a vowel; English only needs the space. */
const whose = (author: Author) => (/^[AEIOUY]/.test(author.name) ? "\u00a0" : "\u00a0") + first(author);

const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const mix = (from: number[], to: number[], part: number) => from.map((value, i) => value + ((to[i] ?? value) - value) * part);
/** The large drawing. Changing creators does not erase it: each thread leaves its place and goes to take the next. */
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
        // The pointer parts the threads, like a hand in the warp of a loom.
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
/** The same drawing, still and in few strokes: a thumbnail, or the background of a frame. */
function Etching({ author: { pen, solid, tones }, rows, className }: { author: Author; rows: number; className?: string }) {
  return (
    <svg viewBox="-1.05 -1.05 2.1 2.1" aria-hidden className={className} style={{ background: tones[0], fill: solid ? tones[0] : "none", stroke: tones[5] }}>
      {Array.from({ length: rows }, (_, row) => (
        <path key={row} vectorEffect="non-scaling-stroke" strokeWidth="1.1" d={`M${Array.from({ length: 49 }, (_, j) => pen(floor((row * THREADS) / rows) + (row % 2), j / 48, 2.4).map((n) => n.toFixed(3)).join(" ")).join("L")}`} />
      ))}
    </svg>
  );
}

// --- The tiers ---------------------------------------------------------------
const TIERS = [3, 8, 20] as const;
const euros = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "EUR" });
/** To the cent: five percent for the house, then the bank. */
const ours = (price: number) => Math.round(price * 5) / 100;
const bank = (price: number) => Math.round(price * 1.5 + 25) / 100;
const net = (price: number) => price - ours(price) - bank(price);
const minutes = (price: number, { hour }: Author) => (net(price) / hour) * 60;
/** The minutes, as strokes: one stroke is one minute, as around a watch face. */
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
            <h1 className="font-(family-name:--display) text-[clamp(2.4rem,12.2vw,4.5rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em] lg:text-[clamp(2.8rem,calc(6.5vw-1.25rem),5rem)]">{["Give ", "makers ", "time ", "to make"].map((line) => <span key={line} className="block whitespace-nowrap">{line}</span>)}</h1>
            <Lead className="mt-6 max-w-[30em]!">A few euros a month won’t buy a work of art. They buy minutes of making, and that’s what’s in shortest supply.</Lead>
            <fieldset className="mt-7 grid max-w-xl grid-cols-5 gap-2 sm:gap-3">
              <legend className="sr-only">Choose a creator</legend>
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
          <legend className="sr-only">Choose a tier</legend>
          {TIERS.map((cost, i) => (
            <label key={cost} className={join("relative flex cursor-pointer flex-col rounded-(--round) border-2 p-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)", i === tier ? "border-(--tint) bg-(--card)" : "border-(--line)")}>
              <span className="flex items-baseline gap-2"><span className="font-(family-name:--display) text-[1.875rem] leading-none font-(--title-weight) tabular-nums">€{cost}</span>per month</span>
              <span className={join("mt-3 flex gap-2 leading-snug", i > tier && "text-(--soft)")}><Glyph name={i > tier ? "plus" : "check"} className="mt-0.5" />{author.gifts[i]}</span>
              <Strokes many={Math.round(minutes(cost, author))} lit={i <= tier} />
              <input type="radio" name="mecenat-palier" checked={i === tier} onChange={() => climb(i)} aria-label={`€${cost} per month: ${author.gifts.slice(0, i + 1).join("; ")}`} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
            </label>
          ))}
          <div style={TONES.tint} className="flex flex-col justify-between gap-4 rounded-(--round) p-5 sm:col-span-3 xl:col-span-1">
            <p role="status" className="sr-only">You give {first(author)} {Math.round(minutes(price, author))} minutes {author.stuff}, every month.</p>
            <p aria-hidden className="text-[1.0625rem] leading-tight">You give {first(author)}<b className="mt-1 mb-1.5 flex items-baseline gap-2.5 font-(family-name:--display) text-[clamp(1.2rem,6vw,1.5rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums"><span className="text-[clamp(3rem,15vw,3.5rem)] leading-[0.92] lg:text-[clamp(3.5rem,4.6vw,4.25rem)]">{Math.round(given)}</span>minutes</b>{author.stuff}, every month</p>
            <p className="grid grid-cols-[auto_1fr] items-center gap-4 text-[0.9375rem] leading-snug tabular-nums"><Go href="#debut">Support {first(author)}</Go><span>{euros(net(price))} goes to them, and an hour of their work is worth €{author.hour}.</span></p>
          </div>
        </fieldset>
      </div>
    </section>
  );
}

/** A month of work, hour by hour: twenty-two days of seven hours, filled by the patrons. */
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
        <Title>A whole month: how many patrons?</Title>
        <Lead>One square, one hour for{whose(author)}. One column, one day. The rest of the month goes to other work that pays the rent.</Lead>
      </div>
      <div aria-hidden className="mt-10 grid grid-flow-col grid-rows-7 gap-[3px] sm:gap-1.5">
        {Array.from({ length: DAYS * HOURS }, (_, i) => <span key={i} style={{ transitionDelay: `${floor(i / HOURS) * 12}ms` }} className={join("aspect-square rounded-[3px] border border-(--ink) transition-colors duration-200 motion-reduce:transition-none sm:rounded-[6px]", i < whole ? "bg-(--ink)" : "opacity-40")} />)}
      </div>
      <div className="mt-8 grid gap-x-14 gap-y-6 lg:grid-cols-[1fr_1.25fr] lg:items-center">
        <Dial label={`Patrons at €${price} per month`} shown={many.toLocaleString("en-US")} value={many} min={1} max={1400} onChange={setMany} />
        <p aria-live="polite" className="text-[1.25rem] leading-snug">
          {whole >= DAYS * HOURS ? <b className="font-bold">The month is full. {first(author)} does nothing else now.</b> : <><b className="font-bold">{whole} {whole === 1 ? "hour" : "hours"}{days > 0 && `, or ${days} ${days > 1 ? "days" : "day"}${whole % HOURS ? ` and ${whole % HOURS}\u00a0h` : ""}`}.</b> It would take {needed.toLocaleString("en-US")} patrons for the whole month.</>}
        </p>
      </div>
    </Part>
  );
}

/** A piece of the workshop, as the patrons see it. */
const Scrap = ({ top, children }: { top: string; children: ReactNode }) => (
  <div className="flex min-h-72 flex-col justify-end rounded-(--round) bg-(--card) p-6 sm:p-9">
    <p className="text-(--soft)">{top}</p>
    <div className="mt-3 text-[clamp(1.375rem,2.6vw,1.875rem)] leading-snug font-semibold">{children}</div>
  </div>
);
const LINKS = [["The creators", "#demo"], ["A whole month", "#mois"], ["The workshop", "#fonctions"], ["Our share", "#tarifs"], ["Questions", "#questions"]] as const;

export function MecenatPage() {
  const [author, setAuthor] = useState(MAUD);
  const [tier, setTier] = useState(1);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[1.8]"><path d="M12 3a9 9 0 110 18 9 9 0 010-18zm0 3.2a5.8 5.8 0 110 11.6 5.8 5.8 0 010-11.6zm0 3.2a2.6 2.6 0 110 5.2 2.6 2.6 0 010-5.2z" /></svg>;
  return (
    <div id="haut" style={dressed(dress(author)) as CSSProperties} className="mecenat min-h-svh text-balance">
      <style href="mecenat" precedence="low">{FADE}</style>
      <NavRail name="Mécénat" mark={mark} links={LINKS} act={["Open a workshop", "#debut"]} />
      <div className={RAILED}>
        <main>
          <Stage author={author} tier={tier} pick={setAuthor} climb={setTier} />
          <Month author={author} tier={tier} />
          <Tabs
            title="A workshop, not a shop window"
            items={[
              { title: "A journal for supporters", text: "A photo, three lines, a sound. Your patrons follow the work, not the advertising for it.", figure: <Scrap top="Tuesday, 6:40&nbsp;pm, for patrons">The big vase cracked while drying. I’m starting over tomorrow, with less water and more patience.</Scrap> },
              { title: "A goal in hours", text: "You say what your hour is worth. The page counts in days, and everyone understands what they give.", figure: <Scrap top={`With 120 patrons at €8, for ${first(author)}`}>{floor(120 * minutes(8, author) / 60)} hours per month, free from everything else.</Scrap> },
              { title: "Tiers that fit you", text: "Three, no more. You promise what you know you can deliver, even in February.", figure: <Scrap top={`The €20 tier, by${whose(author)}`}>{author.gifts[2]}.</Scrap> },
              { title: "No hard feelings", text: "People stop in one tap, keep what they received, and nobody asks why.", figure: <Scrap top="A patron leaves">“I’m changing jobs, I’ll be back.” Their two years of journal stay with them.</Scrap> },
            ]}
          />
          <ProofWall
            tone="card"
            title="What they did with those hours"
            voices={[
              { text: "I quit teaching on Thursdays. Thursdays, now, are for the wheel.", who: "Maud Serres", role: "potter" },
              { text: "I give three euros to a man who draws islands. One day he asked me whether mine had a harbor. I’m still thinking about it.", who: "Colette Aubry", role: "patron for two winters" },
              { text: "Nobody had ever paid me to keep quiet.", who: "Noé Kaplan", role: "sound recordist" },
              { text: "My daughter chose the photographer because the page turned midnight blue. There are worse reasons.", who: "Karim Belhadj", role: "patron" },
              { text: "Thirty fern plates a year instead of nine. The ferns don’t seem surprised.", who: "Inès Vauclair", role: "illustrator" },
            ]}
            note="Creators and patrons are invented. The drawings on this page were made for it too, by calculation."
          />
          <PlanCards
            title="Our share, in large print"
            lead="The bank takes its own separately: 1.5% and 25 cents per payment."
            best={1}
            plans={[
              { name: "Workbench", price: "5%", per: "of what you receive", text: "To start without paying anything up front.", points: ["A page in your color", "Three tiers", "One payout per month"], act: "Set up my workbench" },
              { name: "Workshop", price: "€12", per: "per month", text: "No percentage: cheaper than Workbench once you receive more than €240 per month.", points: ["Everything in Workbench", "The journal in sound and pictures", "Your domain name"], act: "Open my workshop" },
              { name: "Troupe", price: "€30", per: "per month", text: "Five of you, with a shared pot and a rule for splitting it that everyone can read.", points: ["Everything in Workshop", "Five creators", "The split, to the cent"], act: "Gather the troupe" },
            ]}
            note="Imaginary prices. The minutes at the top of the page are worked out at the Workbench rate."
          />
          <FaqTalk
            title="Fair questions"
            items={[
              ["What if I don’t keep my promises?", "You say so, that’s all. A hard month can be paused in one tap: your patrons aren’t charged, and things pick up again the next month."],
              ["Who owns what I publish?", "You do. We show it to your patrons, we don’t resell it, and it all leaves with you."],
              ["Why count in minutes?", "Because “eight euros” says nothing about a craft. “Twenty-four minutes at the wheel” does."],
              ["Can a patron stay anonymous?", "Yes. The creator then sees an amount and a country, never a name."],
            ]}
          />
          <EndCard
            title="Someone is waiting for your next vase"
            lead="Say what you make, and what your hour is worth."
            act={["Open my workshop", "#haut"]}
            art={<Etching author={author} rows={32} className="absolute top-1/2 end-[-14rem] w-[30rem] -translate-y-1/2 bg-transparent! opacity-45 max-md:hidden" />}
          />
        </main>
        <FootColumns name="Mécénat" mark={mark} links={LINKS} line="Minutes of making, given by those who love the result." note="Mécénat is imaginary, and so are its five creators and their prices. The five drawings are made of the same sixty-four threads, arranged differently; the minutes are calculated, after fees." />
      </div>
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
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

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

/** A rail on the left on large screens, a bar at the top elsewhere. The page shifts to match: `RAILED` on its content. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Main" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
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

/** The name, the links, the note: three columns. */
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

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** You pick the question, the answer arrives as in a conversation. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Tabs: the name on the left, what it shows on the right. The arrow keys move from one to the next. */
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
  /** What follows the price: “per month”, “forever”. */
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

/** The plans side by side. The recommended one sits on the accent. */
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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
