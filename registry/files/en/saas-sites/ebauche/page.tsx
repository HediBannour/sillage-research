"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f5fb",
  ink: "#0a0a0a",
  soft: "#50545f",
  line: "#d3d8e6",
  tint: "#0a0a0a",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 8,
  press: 8,
  weight: 660,
  track: -0.035,
  lead: 0.98,
  size: 4,
};
const NARROW = "[font-stretch:76%]";
const PENCIL = "#2456ff";

const shake = (seed: number) => {
  const x = Math.sin(seed * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};
interface Box { x: number; y: number; w: number; h: number; round: boolean }
/** A frame drawn freehand: the strokes overshoot at the corners, and none is quite straight. */
function traced({ x, y, w, h, round }: Box, seed: number) {
  const j = (n: number) => shake(seed * 13 + n) * 5;
  if (round) {
    const [cx, cy, rx, ry] = [x + w / 2, y + h / 2, w / 2 + 1, h / 2 + 1];
    return Array.from({ length: 27 }, (_, i) => {
      const a = -1.7 + (i / 24) * Math.PI * 2;
      return `${i ? "L" : "M"}${(cx + Math.cos(a) * (rx + j(i % 5) * 0.4)).toFixed(1)} ${(cy + Math.sin(a) * (ry + j((i + 2) % 5) * 0.4)).toFixed(1)}`;
    }).join("");
  }
  const over = 7;
  const side = (ax: number, ay: number, bx: number, by: number, n: number) => `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2 + j(n)).toFixed(1)} ${((ay + by) / 2 + j(n + 1)).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  return side(x - over, y + j(1) * 0.5, x + w + over, y + j(2) * 0.5, 3) + side(x + w + j(4) * 0.5, y - over, x + w + j(5) * 0.5, y + h + over, 6) + side(x + w + over, y + h + j(7) * 0.5, x - over, y + h + j(8) * 0.5, 9) + side(x + j(10) * 0.5, y + h + over, x + j(11) * 0.5, y - over, 12);
}

// --- Three interfaces, which work --------------------------------------------
const euro = (n: number) => `€${n.toLocaleString("en-US")}`;
const TAKEN = new Set([3, 4, 11, 12, 19, 26, 27, 33]);
function Theatre() {
  const [mine, setMine] = useState<number[]>([13, 14]);
  const [kept, setKept] = useState(false);
  const price = (seat: number) => (seat < 16 ? 22 : 16);
  return (
    <div className="grid h-full gap-6 sm:grid-cols-[1.5fr_1fr]">
      <div>
        <p data-trait className="mx-auto w-3/4 rounded-b-[40px] bg-[#0a0a0a] py-2 text-center text-[0.9375rem] font-semibold text-[#fff]">Stage</p>
        <div className="mt-5 grid grid-cols-8 gap-1.5">
          {Array.from({ length: 40 }, (_, i) => {
            const gone = TAKEN.has(i);
            const on = mine.includes(i);
            return <button key={i} type="button" data-trait disabled={gone} aria-pressed={on} aria-label={`Row ${Math.floor(i / 8) + 1}, seat ${(i % 8) + 1}${gone ? ", taken" : ""}`} onClick={() => { setKept(false); setMine((all) => (on ? all.filter((one) => one !== i) : [...all, i])); }} className={join(RING, "aspect-square rounded-t-[10px] rounded-b-[4px] border-2 transition-colors duration-150", gone ? "border-transparent bg-[#d9dce6]" : on ? "cursor-pointer border-[#d0202f] bg-[#d0202f]" : "cursor-pointer border-[#0a0a0a] hover:bg-[#f3d4d7]")} />;
          })}
        </div>
      </div>
      <div className="flex flex-col justify-between gap-4">
        <div data-trait className="rounded-[8px] border border-(--line) p-4"><p className="text-[1.25rem] font-semibold">The Miser, tonight</p><p aria-live="polite" className="mt-1 text-(--soft)">{mine.length > 1 ? `${mine.length} seats` : mine.length ? "1 seat" : "No seats"}, {euro(mine.reduce((sum, seat) => sum + price(seat), 0))}</p></div>
        <button type="button" data-trait disabled={!mine.length} onClick={() => setKept(!kept)} className={join(RING, "cursor-pointer rounded-[8px] py-3 text-center font-semibold text-[#fff] transition-colors duration-150 disabled:cursor-default disabled:opacity-50", kept ? "bg-[#0a0a0a]" : "bg-[#d0202f]")}>{kept ? "Seats held" : "Hold these seats"}</button>
      </div>
    </div>
  );
}
const TEAS = [["Green", 3], ["Black", 4], ["Herbal", 6]] as const;
function Tea() {
  const [tea, setTea] = useState(1);
  const minutes = TEAS[tea]?.[1] ?? 4;
  const [left, setLeft] = useState(minutes * 60);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const tick = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(tick);
  }, [on]);
  const pick = (i: number) => {
    setTea(i);
    setLeft((TEAS[i]?.[1] ?? 4) * 60);
    setOn(false);
  };
  const part = left / (minutes * 60);
  return (
    <div className="grid h-full items-center gap-6 sm:grid-cols-2">
      <div data-trait="round" className="relative mx-auto flex aspect-square w-full max-w-64 items-center justify-center rounded-full" style={{ background: `conic-gradient(#2f7d4f ${part * 360}deg,#dcebdf 0)` }}>
        <div className="flex size-[82%] flex-col items-center justify-center rounded-full bg-[#fff]"><span role="timer" className="text-[3rem] leading-none font-semibold tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span><span className="mt-1 text-(--soft)">{left === 0 ? "It’s ready" : TEAS[tea]?.[0]}</span></div>
      </div>
      <div className="grid gap-3">
        {TEAS.map(([name, long], i) => <button key={name} type="button" data-trait aria-pressed={i === tea} onClick={() => pick(i)} className={join(RING, "flex min-h-12 cursor-pointer items-center justify-between rounded-[8px] border-2 px-4 font-semibold", i === tea ? "border-[#2f7d4f] bg-[#eaf4ed]" : "border-(--line)")}><span>{name}</span><span>{long}&nbsp;min</span></button>)}
        <button type="button" data-trait onClick={() => (left ? setOn(!on) : pick(tea))} className={join(RING, "min-h-12 cursor-pointer rounded-[8px] bg-[#2f7d4f] font-semibold text-[#fff]")}>{left === 0 ? "Start over" : on ? "Pause" : "Add the water"}</button>
      </div>
    </div>
  );
}
function Cat() {
  const [done, setDone] = useState([true, true, false, false]);
  const shots = [["Distemper and cat flu", "March"], ["Leukemia", "March"], ["Rabies", "Before the trip"], ["Yearly visit", "September"]];
  const sum = done.filter(Boolean).length;
  return (
    <div className="grid h-full items-center gap-6 sm:grid-cols-[1fr_1.5fr]">
      <div data-trait className="flex flex-col items-center rounded-[16px] bg-[#ffe9c9] p-6">
        <svg viewBox="0 0 120 110" aria-hidden className="w-36"><path d="M22 52L16 10l28 16a48 48 0 0132 0l28-16-6 42c14 34-10 52-38 52S8 86 22 52z" fill="#0a0a0a" /><circle cx="42" cy="58" r="7" fill="#ffd34d" /><circle cx="78" cy="58" r="7" fill="#ffd34d" /><path d="M42 53v10M78 53v10" stroke="#0a0a0a" strokeWidth="3" /><path d="M56 74h8l-4 5z" fill="#ff9d9d" /></svg>
        <p className="mt-3 text-[1.25rem] font-semibold">Licorice</p><p aria-live="polite">{sum === 4 ? "Everything is up to date" : `${sum} of 4 up to date`}</p>
      </div>
      <ul className="grid gap-2.5">
        {shots.map(([what, when], i) => <li key={what}><button type="button" data-trait aria-pressed={done[i]} onClick={() => setDone((all) => all.map((one, k) => (k === i ? !one : one)))} className={join(RING, "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[10px] border-2 px-4 text-start", done[i] ? "border-[#c46a00] bg-[#fff6e8]" : "border-(--line)")}><span className={join("flex size-6 items-center justify-center rounded-full border-2 border-[#c46a00]", done[i] ? "bg-[#c46a00] text-[#fff]" : "")}>{done[i] && <Glyph name="check" className="size-4" />}</span><span className="font-semibold">{what}</span><span className="ms-auto text-(--soft)">{when}</span></button></li>)}
      </ul>
    </div>
  );
}

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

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
const WANTS: readonly { ask: string; made: ReactNode }[] = [
  { ask: "a seating plan for a forty-seat theater", made: <Theatre /> },
  { ask: "a timer so I stop ruining my tea", made: <Tea /> },
  { ask: "my cat’s health record", made: <Cat /> },
];

/** The board: the interface is there, invisible; its pieces are measured, the pencil traces them, then the ink goes over. */
function Board() {
  const host = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<"sketch" | "ink">("ink");
  const [boxes, setBoxes] = useState<Box[]>([]);
  const wait = useRef(0);
  const measure = () => {
    const from = sheet.current?.getBoundingClientRect();
    if (!from) return;
    setBoxes([...(sheet.current?.querySelectorAll<HTMLElement>("[data-trait]") ?? [])].map((el) => {
      const box = el.getBoundingClientRect();
      return { x: box.left - from.left, y: box.top - from.top, w: box.width, h: box.height, round: el.dataset.trait === "round" };
    }));
  };
  useLayoutEffect(() => {
    measure();
    const watch = new ResizeObserver(measure);
    if (sheet.current) watch.observe(sheet.current);
    return () => watch.disconnect();
  }, [at]);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const draw = (i: number) => {
    window.clearTimeout(wait.current);
    setAt(i);
    setStage("sketch");
    wait.current = window.setTimeout(() => setStage("ink"), 1900);
  };
  useTour(host, [[900, () => draw(1)], [4600, () => draw(2)], [4600, () => draw(0)]], 0.25);
  const { ask, made } = WANTS[at] ?? { ask: "", made: null };
  const pace = 1300 / Math.max(1, boxes.length);
  return (
    <div ref={host} data-part="demo" id="demo">
      <style href="ebauche" precedence="low">{"@keyframes ebauche-trait{from{stroke-dashoffset:1}}"}</style>
      <p className={join(NARROW, "mx-auto max-w-4xl text-center text-[clamp(1.375rem,3vw,2.25rem)] leading-[1.2] font-medium")}>I’d like <span key={at} className="underline decoration-[#2456ff] decoration-[3px] underline-offset-[0.2em] transition-opacity duration-500 starting:opacity-0">{ask}</span>.</p>
      <p className="mt-4 flex flex-wrap justify-center gap-2">
        {["The theater", "The tea", "The cat"].map((name, i) => <button key={name} type="button" aria-pressed={i === at} onClick={() => draw(i)} className={join(RING, "min-h-11 cursor-pointer rounded-full border px-5 font-semibold transition-colors duration-150", i === at ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) hover:border-(--ink)")}>{name}</button>)}
      </p>
      <div className="relative mt-7 border border-(--line) bg-[linear-gradient(#e6ebfa_1px,transparent_1px),linear-gradient(90deg,#e6ebfa_1px,transparent_1px)] bg-size-[24px_24px] p-5 sm:p-10">
        <div ref={sheet} className="relative mx-auto min-h-[23rem] max-w-3xl">
          <div key={at} inert={stage === "sketch"} className={join("transition-[clip-path] ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none", stage === "sketch" ? "duration-0" : "duration-900")} style={{ clipPath: stage === "sketch" ? "inset(-20px 100% -20px -20px)" : "inset(-20px -20px -20px -20px)" }}>{made}</div>
          <svg aria-hidden className={join("pointer-events-none absolute inset-0 size-full overflow-visible fill-none transition-opacity duration-700", stage === "sketch" ? "opacity-100" : "opacity-0 delay-500")} stroke={PENCIL} strokeWidth="2" strokeLinecap="round">
            {stage === "sketch" && boxes.map((box, i) => <path key={`${at}-${i}`} d={traced(box, i + 1)} pathLength="1" strokeDasharray="1" className="animate-[ebauche-trait_420ms_cubic-bezier(0.4,0,0.2,1)_both] motion-reduce:animate-none" style={{ animationDelay: `${i * pace}ms` }} />)}
          </svg>
        </div>
      </div>
    </div>
  );
}

// --- Changing a word -----------------------------------------------------------
const WORDS = [["round", "square", "slanted"], ["calm", "bright", "stern"], ["Send", "Thank you", "No way"]] as const;
function Reword() {
  const [at, setAt] = useState([0, 1, 0]);
  const [pressed, setPressed] = useState(false);
  const word = (slot: number) => WORDS[slot]?.[at[slot] ?? 0] ?? "";
  const turn = (slot: number) => <button type="button" aria-label={`${word(slot)}, change`} onClick={() => setAt((all) => all.map((one, i) => (i === slot ? (one + 1) % 3 : one)))} className={join(RING, "cursor-pointer rounded-[6px] text-[#2456ff] underline decoration-2 underline-offset-[0.18em] hover:bg-[#e9eeff]")}>{word(slot)}</button>;
  const style: CSSProperties = { borderRadius: [999, 0, 6][at[0] ?? 0], transform: at[0] === 2 ? "skewX(-12deg)" : undefined, ...[{ background: "#dfe7ff", color: "#0a0a0a" }, { background: "#ff5a1f", color: "#0a0a0a" }, { background: "#0a0a0a", color: "#fff" }][at[1] ?? 0] };
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
      <p className={join(NARROW, "text-[clamp(2rem,5vw,4rem)] leading-[1.08] font-semibold tracking-[-0.04em]")}>A <span className="whitespace-nowrap">{turn(0)},</span> {turn(1)} button that says <span className="whitespace-nowrap">“{turn(2)}.”</span></p>
      <div className="flex min-h-64 flex-col items-center justify-center gap-5 bg-[linear-gradient(#e6ebfa_1px,transparent_1px),linear-gradient(90deg,#e6ebfa_1px,transparent_1px)] bg-size-[24px_24px]"><span aria-live="polite"><button type="button" onClick={() => setPressed(true)} className={join(RING, "cursor-pointer px-9 py-5 text-[1.375rem] font-semibold transition-all duration-300 active:translate-y-1")} style={style}>{word(2)}</button></span><p aria-live="polite" className="min-h-7">{pressed && "See, it answers."}</p></div>
    </div>
  );
}

export function EbauchePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-[#2456ff] stroke-2 [stroke-linecap:round]"><path d="M3 5c6-1 12 1 18-1M20 3c1 6-1 12 0 18M21 20c-6 1-12-1-18 0M4 21c-1-6 1-12 0-18" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance [&_h2]:[font-stretch:76%]">
      <NavSplit name="Ébauche" mark={mark} links={[["The board", "#demo"], ["Change a word", "#mot"], ["After the sketch", "#fonctions"], ["Pricing", "#tarifs"]]} act={["Describe", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-6 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <h1 className={join(NARROW, "mb-9 text-center text-[clamp(3.25rem,11vw,10rem)] leading-[0.93] font-bold sm:leading-[0.84] tracking-[-0.045em] [word-spacing:0.05em]")}>One sentence, one sketch, then the thing</h1>
            <Board />
          </div>
        </section>
        <Part name="extra" id="mot" tone="card">
          <Title>Change a word, not the code</Title>
          <Lead className="mt-4 mb-10">Tap the blue words. The button you see is the real one, not its portrait.</Lead>
          <Reword />
        </Part>
        <Bento
          title="After the sketch"
          items={[
            { title: "Code you keep", text: "Readable components, in your repository, with your names. Ébauche can vanish tomorrow without breaking anything." },
            { title: "One idea, three boards", text: "Ask for three at once. Keep the head of one and the feet of another." },
            { title: "A finger rather than a sentence", text: "Touch a piece, say “smaller.” Only that piece moves." },
            { title: "Your colors from the first stroke", text: "Show your site: the hues, corners and typefaces are picked up, and the pencil follows them." },
          ]}
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
        />
        <ProofWall
          tone="card"
          title="People who didn’t call themselves designers"
          voices={[
            { text: "I described my mother’s cash sheet. She uses it, and she asks me who made it.", who: "Oumar Lefort", role: "grocer in Vaubrun" },
            { text: "The sketch arrives before I’ve finished doubting my idea.", who: "Capucine Noll", role: "project manager" },
            { text: "We open Ébauche in meetings. Whoever speaks loudest no longer wins: we look at the board.", who: "Hervé Diallo", role: "school principal" },
          ]}
          note="Sample testimonials: these people are imaginary."
        />
        <PlanLines
          title="The price of paper"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Draft", text: "Ten boards a month, and the code for each.", prices: ["€0", "€0"] },
            { name: "Notebook", text: "Unlimited boards, your colors, publishing in one click.", prices: ["€20", "€200"] },
            { name: "Studio", text: "One set of components for the whole team, reviewed before it goes in.", prices: ["€30 per person", "€300 per person"] },
          ]}
          act="Describe something"
        />
        <FaqStack
          title="On the fence?"
          items={[
            ["What happens if my sentence is vague?", "Ébauche asks a question, just one, then draws. A wrong sketch is corrected faster than a perfect sentence."],
            ["Does the result work from the keyboard?", "Yes, by default: names, order, contrast. If your request gets in the way, Ébauche tells you before it draws."],
            ["Who owns what leaves the board?", "You do. No credit line required, no license to buy."],
          ]}
        />
        <EndField title="Your turn to describe" label="I’d like" hint="a menu for my food truck" act="See the sketch" done={(want) => `“${want}”: the strokes are already showing. This is a demo, nothing is sent.`} />
      </main>
      <FootLine name="Ébauche" mark={mark} links={[["The board", "#demo"], ["Change a word", "#mot"], ["Pricing", "#tarifs"]]} note="Demo page. Ébauche, its customers and its prices are imaginary. The three interfaces are written in advance, but they work: pick your seats, start the timer." />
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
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

/** The name in the center, as on a shopfront: the links share the two sides. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Main" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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

/** Boxes of unequal sizes. `spans`: how many of the six columns each one takes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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

/** Monthly or yearly: two ways to pay for the same thing, in rows. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
      <Go href="#debut" className="mt-8">{act}</Go>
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
