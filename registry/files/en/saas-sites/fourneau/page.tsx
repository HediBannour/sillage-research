"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/chivo-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#a13822",
  card: "#8a2d1a",
  ink: "#fff4e8",
  soft: "#ffdccb",
  line: "#c4644d",
  tint: "#ffd9a0",
  onTint: "#4a1509",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  dark: true,
  round: 10,
  press: 6,
  weight: 760,
  track: -0.04,
  lead: 0.98,
  size: 3.75,
};
const MONO = "font-['Chivo_Mono_Variable','Chivo_Mono',monospace]";

/** A seeded randomness: the same seed always gives the same piece, on every machine. */
function dice(seed: number) {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const GLAZES = [["#2f6f73", "#d9efe6"], ["#e8d9b8", "#7a3d1c"], ["#1f3f6e", "#e6edf5"], ["#7d8f5a", "#f3ecd2"], ["#d98b3a", "#4d1f12"], ["#efe9df", "#2d2b2a"], ["#8c2f4a", "#f6d3c8"], ["#4a5a52", "#e0b36a"]] as const;
const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
/** Seven ways to throw the clay: radii, from neck to foot. The seed picks one, then distorts it. */
const SHAPES = [
  [0.07, 0.055, 0.06, 0.15, 0.29, 0.28, 0.17],
  [0.35, 0.33, 0.3, 0.26, 0.2, 0.12, 0.15],
  [0.15, 0.09, 0.15, 0.32, 0.28, 0.14, 0.12],
  [0.2, 0.17, 0.28, 0.34, 0.33, 0.27, 0.2],
  [0.09, 0.13, 0.19, 0.11, 0.27, 0.3, 0.18],
  [0.23, 0.22, 0.22, 0.23, 0.23, 0.22, 0.2],
  [0.22, 0.13, 0.085, 0.12, 0.28, 0.32, 0.2],
] as const;
interface Vase { top: number; radius: (v: number) => number; body: readonly number[]; glaze: readonly number[]; drip: (angle: number) => number; bands: number }
function vase(seed: number): Vase {
  const roll = dice(seed);
  const kind = Math.floor(roll() * SHAPES.length);
  const points = (SHAPES[kind] ?? SHAPES[0]).map((r) => r * (0.86 + roll() * 0.22));
  const near = (k: number) => points[Math.max(0, Math.min(6, k))] ?? 0;
  const [body, glaze] = GLAZES[Math.floor(roll() * GLAZES.length)] ?? GLAZES[0];
  const [low, a, b] = [0.34 + roll() * 0.3, roll() * 9, 2 + Math.floor(roll() * 3)];
  return {
    // A bowl is low; the other pieces rise more or less high.
    top: kind === 1 ? 0.46 : 0.02 + roll() * 0.16,
    radius: (v) => {
      const t = Math.max(0, Math.min(0.9999, v)) * 6;
      const i = Math.floor(t);
      const f = t - i;
      const [p, q, r, s] = [near(i - 1), near(i), near(i + 1), near(i + 2)];
      return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
    },
    body: rgb(body),
    glaze: rgb(glaze),
    drip: (angle) => low + 0.06 * Math.sin(angle * b + a) + 0.035 * Math.sin(angle * (b + 4) + a * 2),
    bands: roll() > 0.45 ? 2 + Math.floor(roll() * 4) : 0,
  };
}
const edge = (n: number) => Math.max(0, Math.min(1, n));
/** The piece is seen from slightly above: its circles become ellipses, and the neck opens. */
const TILT = 0.2;
/** The piece, point by point. `heat` goes from 0, noise, to 1, a sharp image: the grain gets finer, then clears. */
function fire(pixels: Uint8ClampedArray, wide: number, tall: number, seed: number, heat: number, glow: boolean) {
  const made = vase(seed);
  const coarse = Math.max(1, Math.round((wide / 16) * (1 - heat) ** 1.6));
  const across = Math.ceil(wide / coarse);
  const grid = Float32Array.from({ length: across * Math.ceil(tall / coarse) * 3 }, dice(seed + 991));
  const rough = (1 - heat) ** 1.15;
  const high = 0.86 * (1 - made.top);
  const mouth = made.radius(0);
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
    const u = (x + 0.5 - wide / 2) / tall;
    const v = ((y + 0.5) / tall - 0.06 - 0.86 * made.top) / high;
    const ember = glow ? Math.max(0, 1 - Math.hypot(u * 1.5, (y / tall - 0.95) * 1.2)) ** 2 : 0;
    const shade = 1 - 0.85 * Math.max(0, 1 - Math.hypot(u / (made.radius(1) * 1.9), ((v - 1) * high) / 0.075));
    let [r, g, b] = [(34 + ember * 200) * shade, (9 + ember * 80) * shade, (5 + ember * 24) * shade];
    const far = made.radius(v);
    const s = v - (TILT * far * Math.sqrt(Math.max(0, 1 - (u / far) ** 2))) / high;
    // The edges are softened: part piece, part background.
    const cover = s < 0 ? 0 : edge((far - Math.abs(u)) * tall) * edge((1 - s) * high * tall);
    if (cover > 0) {
      const nx = Math.max(-0.999, Math.min(0.999, u / made.radius(s)));
      const nz = Math.sqrt(1 - nx * nx);
      // The slope of the profile says whether the clay faces the sky or the fire; the grooves are those of the wheel.
      const up = (made.radius(s + 0.01) - made.radius(s - 0.01)) / 0.02 / high + 0.045 * Math.sin(s * 170);
      const long = Math.hypot(1, up);
      const over = s - made.drip(Math.asin(nx));
      const skin = over < 0 ? made.glaze : made.body;
      const line = over > 0 && over < 0.014 ? 0.62 : made.bands && over > 0.05 && Math.abs(((s * made.bands * 3) % 1) - 0.5) < 0.09 ? 0.74 : 1;
      const light = (0.15 + 0.98 * Math.max(0, (nx * -0.52 + up * 0.5 + nz * 0.68) / long)) * line;
      const shine = Math.max(0, (nx * -0.3 + up * 0.38 + nz * 0.875) / long) ** 70 * (over < 0 ? 200 : 26);
      const warm = glow ? Math.max(0, (0.25 - up) / long) * 0.55 : 0;
      r += ((skin[0] ?? 0) * light + shine + warm * 120 - r) * cover;
      g += ((skin[1] ?? 0) * light + shine + warm * 40 - g) * cover;
      b += ((skin[2] ?? 0) * light + shine + warm * 12 - b) * cover;
    }
    const rim = Math.hypot(u / mouth, (v * high) / (TILT * mouth));
    if (rim < 1) {
      const hole = edge((1 - rim) * mouth * tall * TILT * 1.4);
      const lit = rim > 0.86 ? 0.8 - u / mouth * 0.25 : 0.12 + 0.2 * edge(v * high * 6 + u * 1.5);
      r += ((made.glaze[0] ?? 0) * lit - r) * hole;
      g += ((made.glaze[1] ?? 0) * lit - g) * hole;
      b += ((made.glaze[2] ?? 0) * lit - b) * hole;
    }
    const cell = (Math.floor(y / coarse) * across + Math.floor(x / coarse)) * 3;
    const at = (y * wide + x) * 4;
    pixels[at] = r + ((grid[cell] ?? 0) * 255 - r) * rough;
    pixels[at + 1] = g + ((grid[cell + 1] ?? 0) * 190 - g) * rough;
    pixels[at + 2] = b + ((grid[cell + 2] ?? 0) * 150 - b) * rough;
    pixels[at + 3] = 255;
  }
}
/** An image of the piece, off screen: it is then placed at the right size. */
function bake(off: HTMLCanvasElement, wide: number, seed: number, heat: number, glow: boolean) {
  const tall = wide * 1.2;
  if (off.width !== wide) [off.width, off.height] = [wide, tall];
  const ctx = off.getContext("2d");
  if (!ctx) return off;
  const image = ctx.createImageData(wide, tall);
  fire(image.data, wide, tall, seed, heat, glow);
  ctx.putImageData(image, 0, 0);
  return off;
}

function Kiln({ seed, steps, run }: { seed: number; steps: number; run: number }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef<{ run: number; at: number; off?: HTMLCanvasElement; shown: string }>({ run, at: 1e9, shown: "" });
  useDrawing(host, (c, { width: w, height: h, delta, still }) => {
    const s = now.current;
    if (s.run !== run) [s.run, s.at] = [run, 0];
    s.at = still ? steps : Math.min(steps, s.at + delta * Math.max(9, steps / 2.4));
    const step = Math.floor(s.at);
    const key = `${seed}-${step}-${steps}`;
    s.off ??= document.createElement("canvas");
    if (key !== s.shown) {
      s.shown = key;
      bake(s.off, 260, seed, step / steps, true);
    }
    // At first, bold squares; at the end, a smooth image.
    c.imageSmoothingEnabled = step / steps > 0.6;
    c.drawImage(s.off, 0, 0, w, h);
    return s.at < steps;
  });
  return <div ref={host} role="img" aria-label={`A glazed vase, drawn from seed ${seed} in ${steps} steps`} className="relative aspect-[5/6] w-full" />;
}

const SPEAK = [["shell", "Terminal"], ["js", "JavaScript"], ["python", "Python"]] as const;
type Speech = (typeof SPEAK)[number][0];
const spoken: Record<Speech, (seed: number, steps: number) => string> = {
  shell: (seed, steps) => `$ fourneau fire potter/vase \\\n    --seed ${seed} \\\n    --steps ${steps}`,
  js: (seed, steps) => `const vase = await fourneau.fire(\n  "potter/vase",\n  { seed: ${seed}, steps: ${steps} },\n);`,
  python: (seed, steps) => `vase = fourneau.fire(\n    "potter/vase",\n    seed=${seed}, steps=${steps},\n)`,
};
const cents = (n: number) => `${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 })}¢`;

function Bake({ seed, own, onSeed, run, onRun }: { seed: number; own: boolean; onSeed: (n: number) => void; run: number; onRun: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [speech, setSpeech] = useState<Speech>("shell");
  const [steps, setSteps] = useState(28);
  const again = (n: number) => {
    onSeed(n);
    onRun();
  };
  useTour(host, own ? [] : [[1000, onRun], [3600, () => again(212)], [3600, () => setSpeech("js")], [900, () => again(77)]], 0.25);
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-stretch gap-6 md:grid-cols-[1.25fr_1fr] lg:gap-10">
      <div className="flex min-w-0 flex-col rounded-(--round) bg-[#3b1109] p-5 sm:p-7">
        <Choice label="Language" options={SPEAK} value={speech} onChange={setSpeech} item="border-[#7c3a2a]!" />
        <pre tabIndex={0} role="region" aria-label="The command" className={join(MONO, RING, "my-6 min-h-32 overflow-x-auto text-[1rem] leading-8 text-[#ffe3c7] [scrollbar-width:thin] sm:text-[1.125rem]")}>{spoken[speech](seed, steps)}</pre>
        <div className="mt-auto grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <Dial label="Seed" shown={String(seed)} value={seed} min={1} max={999} onChange={again} />
          <Dial label="Steps" shown={String(steps)} value={steps} min={4} max={60} onChange={(n) => (setSteps(n), onRun())} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><Act onClick={onRun}>Fire</Act><p aria-live="polite" className="tabular-nums">{(steps * 0.075).toLocaleString("en-US", { maximumFractionDigits: 1 })} s of kiln time, {cents(steps * 0.0045)}</p></div>
      </div>
      {/* The mouth of the kiln: a brick vault, and the piece at the back. */}
      <div className="relative mx-auto w-full max-w-[25rem] self-end">
        <div className="overflow-hidden rounded-t-[50%_38%] border-[1.5rem] border-b-0 border-[#5f1c0e] bg-[#220905] [border-style:solid] sm:border-[2rem] sm:border-b-0"><Kiln seed={seed} steps={steps} run={run} /></div>
        <svg viewBox="0 0 400 480" aria-hidden preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full fill-none stroke-(--paper)" strokeWidth="3">{Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (1 + i / 16); return <path key={i} d={`M${200 + Math.cos(a) * 168} ${183 + Math.sin(a) * 151}L${200 + Math.cos(a) * 200} ${183 + Math.sin(a) * 183}`} />; })}{[260, 340, 420].map((y) => <path key={y} d={`M0 ${y}h32M368 ${y}h32`} />)}</svg>
        <div className="h-5 bg-[#5f1c0e]" />
      </div>
    </div>
  );
}

const SHELF = [17, 48, 104, 233, 290, 318, 402, 455, 519, 608, 731, 886];
/** The morning shelf: twelve seeds, twelve pieces. Touching one puts it back in the kiln, at the top. */
function Shelf({ onPick }: { onPick: (seed: number) => void }) {
  return (
    <ul className="mt-12 grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
      {SHELF.map((seed) => <li key={seed} className="border-b-8 border-[#5f1c0e]"><button type="button" onClick={() => onPick(seed)} aria-label={`Fire seed ${seed} again`} className={join(RING, "group block w-full cursor-pointer text-start")}><Piece seed={seed} /><span className={join(MONO, "mt-2 mb-1 block text-center text-[0.9375rem] group-hover:underline")}>{seed}</span></button></li>)}
    </ul>
  );
}
function Piece({ seed }: { seed: number }) {
  const host = useRef<HTMLSpanElement>(null);
  useDrawing(host, (c, { width: w, height: h }) => {
    c.imageSmoothingQuality = "high";
    c.drawImage(bake(document.createElement("canvas"), 150, seed, 1, false), 0, 0, w, h);
    return false;
  });
  return <span ref={host} aria-hidden className="relative block aspect-[5/6] w-full overflow-hidden rounded-t-[40%_24%] transition-[scale] duration-200 group-hover:scale-[1.03]" />;
}

export function FourneauPage() {
  const [seed, setSeed] = useState(481);
  const [run, setRun] = useState(0);
  // A piece taken from the shelf, further down: the kiln's own tour does not replace it.
  const [own, setOwn] = useState(false);
  const cook = () => setRun((n) => n + 1);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--ink)"><path d="M2 21V12a10 10 0 0120 0v9h-5v-8a5 5 0 00-10 0v8zM12 12c3 3 3 5 2 9h-4c-1-4-1-6 2-9z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Fourneau" mark={mark} links={[["Fire a piece", "#demo"], ["The shelf", "#etagere"], ["What’s in the kiln", "#fonctions"], ["The price", "#tarifs"]]} act={["Get a key", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-26 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="mb-10 grid items-end gap-6 lg:grid-cols-[1.8fr_1fr]">
              <h1 className="text-[clamp(3rem,8vw,7rem)] leading-[0.95] font-(--title-weight) tracking-[-0.05em]">A model lights up in one line</h1>
              <Lead className="lg:pb-2">Fourneau keeps models warm. You send a request, it hands back an image, a voice or a text, then goes cold.</Lead>
            </div>
            <Bake seed={seed} own={own} onSeed={setSeed} run={run} onRun={cook} />
          </div>
        </section>
        <Part name="extra" id="etagere" tone="card">
          <Title>Out of the kiln this morning</Title>
          <Lead className="mt-4">A seed is a number. It always gives the same piece: hand it to someone, they will have yours. Touch one to put it back in the fire.</Lead>
          <Shelf onPick={(n) => { setOwn(true); setSeed(n); cook(); document.getElementById("demo")?.scrollIntoView({ block: "center" }); }} />
        </Part>
        <Spec
          title="What’s in the kiln"
          lead="No machine to rent, no driver to install."
          items={[
            { title: "Models ready to go", text: "The ones other people have opened up, with their license, their author and a trial right on the page." },
            { title: "Yours", text: "A folder, a settings file: it becomes an address you call like the others." },
            { title: "A kiln that grows", text: "A thousand requests at once? A thousand kilns. None left? All cold, and nothing more to pay." },
            { title: "Fine-tune", text: "Thirty photos of your pieces are often enough for the model to pick up your touch." },
            { title: "The firing log", text: "Every trial keeps its seed, its settings and its price. A year later, you can remake the piece that worked." },
          ]}
        />
        <ProofNames tone="ink" say="They have no graphics card, and don’t complain about it" names={["Odile Ceramics", "Southern Wallpaper", "Studio Brasero", "Cabinet of Sounds", "Whirlwind Games"]} note="Sample customers: these workshops do not exist." />
        <PlanMeter
          title="You pay for the heat, by the second"
          lead="A cold kiln costs nothing. Neither does one warming up: startup is on us."
          dial={{ label: "Pieces fired per month", min: 100, max: 20000, step: 100, from: 3000, show: (n) => n.toLocaleString("en-US") }}
          price={(n) => `€${(n * 0.00126).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          lines={(n) => [["One piece, 28 steps", "0.126¢"], ["Kiln time", `${Math.round((n * 2.1) / 60).toLocaleString("en-US")}\u00a0min`], ["Cold starts", "€0"], ["Subscription", "None"]]}
          act="Get a key"
          note="Per month, at this page’s imaginary rate: 0.06 cents per second."
        />
        <FaqOpen
          tone="card"
          title="Before you light it"
          items={[
            ["How long does it take to start?", "A popular model answers right away. A cold one takes anywhere from a few seconds to a minute, depending on its size. You can keep one warm."],
            ["Am I allowed to sell what comes out?", "That depends on the model’s license. It is written in plain words, above the button, before your first trial."],
            ["Are my images used for training?", "No. They are erased after an hour, unless you ask to keep them."],
            ["What if a firing fails?", "An error on our side is not billed. An ugly piece is: the kiln was hot."],
          ]}
        />
        <EndCard title="The kiln is hot" lead="Ten firings for free, time enough to find your seed." act={["Get a key", "#haut"]} />
      </main>
      <FootGiant name="Fourneau" links={[["Fire a piece", "#demo"], ["The shelf", "#etagere"], ["The price", "#tarifs"]]} note="Demo page. Fourneau, its customers, its prices and its durations are imaginary. The vases are computed in your browser, point by point, from their seed; no artificial intelligence model runs here." />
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

/** The name, a single word, and nothing else: everything fits behind “Menu”. */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Main" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          {/* The margin pushes the list to the bottom. “justify-end” would push its beginning out of view, with no way to scroll back to it, as soon as it is taller than the screen. */}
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

/** The name, as wide as the page. `letter`: the average width of a letter, as a share of its size; a wide typeface needs 0.7 or more. */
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

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Everything is open: nothing to unfold, you skim. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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
