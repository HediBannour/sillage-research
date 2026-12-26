"use client";

import "@fontsource/b612/index.css";
import "@fontsource/b612/700.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#12352b",
  card: "#1a4337",
  ink: "#f6f8ef",
  soft: "#c4d6cb",
  line: "#40685a",
  tint: "#ffd84d",
  onTint: "#12352b",
  display: "B612, sans-serif",
  text: "B612, sans-serif",
  dark: true,
  round: 10,
  press: 8,
  weight: 700,
  track: -0.035,
  lead: 1.12,
  size: 3.25,
};
const WRONG = "#ffa894";

const said = (n: number, digits = 1) => n.toLocaleString("en-US", { maximumFractionDigits: digits });
/** The question put to the agent, solved for real: four walls, minus the openings, two coats, ten square meters per liter. */
function paint(long: number, large: number, height: number) {
  const walls = Math.max(0, 2 * (long + large) * height - 3.4);
  const litres = (walls * 2) / 10;
  return { height, walls, litres, pots: Math.ceil(litres / 2.5) };
}
type Unit = "m" | "cm";
const ASK = "How many cans to repaint my bedroom? It is 4.20\u00a0m by 3.60\u00a0m, ceiling at 250. Two coats, one door and one window.";

/** A chalk link. Broken, it opens, and everything hanging below tilts. */
function Link({ broken, slack, side }: { broken: boolean; slack: number; side: boolean }) {
  return (
    <svg viewBox="0 0 40 92" aria-hidden className="absolute -top-2 left-0 h-[calc(100%+22px)] w-10 origin-top overflow-visible fill-none stroke-[5] transition-[rotate,translate] duration-700 ease-[cubic-bezier(0.3,1.5,0.5,1)] [stroke-linecap:round] motion-reduce:transition-none" preserveAspectRatio="none" style={{ rotate: `${slack * 5}deg`, translate: `${slack * -4}px ${slack * 3}px`, stroke: broken ? WRONG : "var(--ink)", filter: "url(#chainon-craie)" }}>
      {broken ? <path d="M28 40V22a8 8 0 00-16 0v48a8 8 0 0014 6" vectorEffect="non-scaling-stroke" /> : side ? <path d="M20 14v64" vectorEffect="non-scaling-stroke" /> : <path d="M12 22a8 8 0 0116 0v48a8 8 0 01-16 0z" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

function Traced() {
  const host = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState<Unit>("m");
  const [open, setOpen] = useState(1);
  const [tries, setTries] = useState(0);
  const now = paint(4.2, 3.6, unit === "m" ? 250 : 2.5);
  const bad = unit === "m";
  useTour(host, [[1600, () => setTries(1)], [1300, () => setTries(2)], [1800, () => setUnit("cm")], [900, () => setOpen(4)]], 0.35);
  const steps: readonly { name: string; out: string; more: ReactNode }[] = [
    { name: "Read the question", out: "A bedroom, four walls", more: "The model spots three numbers and two openings. Nothing wrong there." },
    {
      name: "Take the measurements",
      out: `4.20 m, 3.60 m, ${said(now.height)} m`,
      more: (
        <>
          <span className="block">{bad ? "The question says “250,” with no unit. The agent read 250 meters: taller than the Montparnasse Tower." : "250 centimeters is 2.50 meters. An ordinary ceiling."}</span>
          <Choice className="mt-3" label="Ceiling unit" options={[["m", "250 meters"], ["cm", "250 centimeters"]]} value={unit} onChange={setUnit} />
        </>
      ),
    },
    { name: "Measure the walls", out: `${said(now.walls)}\u00a0m²`, more: `2 × (4.20 + 3.60) × ${said(now.height)}, minus 3.4 m² of openings.${bad ? " The math is right; its starting point isn’t." : ""}` },
    { name: "Apply two coats", out: `${said(now.litres)} liters`, more: "Ten square meters per liter, twice." },
    { name: "Choose the cans", out: `${said(now.pots)} cans of 2.5 L`, more: `${said(now.litres)} ÷ 2.5, rounded up to the whole can.` },
  ];
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) gap-4 lg:grid-cols-[1fr_1.35fr]">
      <div className="flex flex-col rounded-(--round) border-2 border-dashed border-(--line) p-5 sm:p-7">
        <h2 className="text-[1.375rem] font-bold">Without the trace</h2>
        <p className="mt-5 ms-auto max-w-[92%] rounded-[16px] rounded-ee-[4px] bg-(--card) px-4 py-3 leading-relaxed">{ASK}</p>
        <div aria-live="polite" className="mt-4 grid gap-3">
          {Array.from({ length: Math.min(3, tries + 1) }, (_, i) => <p key={i} className="me-auto rounded-[16px] rounded-es-[4px] border border-(--line) px-4 py-3 transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">You need <b>{said(paint(4.2, 3.6, 250).pots)} cans</b> of paint.</p>)}
        </div>
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><Act kind="line" onClick={() => setTries((n) => n + 1)}>Run again</Act><span className="text-(--soft)">{tries ? `Rerun ${tries}×, same answer.` : "The answer is absurd. Where is the error?"}</span></p>
        <svg viewBox="0 0 300 120" aria-hidden className="mt-auto w-full max-w-sm fill-none pt-8 stroke-(--soft) stroke-3 [stroke-linecap:round]" style={{ filter: "url(#chainon-craie)" }}><path d="M20 100h260M44 100V52h40v48M44 52q20-9 40 0M96 100V52h40v48M96 52q20-9 40 0M148 100V52h40v48M148 52q20-9 40 0M70 50V14h40v36M70 14q20-9 40 0M122 50V14h40v36M122 14q20-9 40 0M212 92c0-26 34-24 34-46 0-20-32-20-34-2M212 108v1" /></svg>
      </div>
      <div className="rounded-(--round) bg-(--card) p-5 sm:p-7">
        <h2 className="text-[1.375rem] font-bold">With the trace</h2>
        <ol className="mt-5">
          {steps.map((step, i) => (
            <li key={step.name} className="relative min-h-18 pb-1 ps-14">
              <Link broken={bad && i === 1} slack={bad && i > 1 ? (i % 2 ? 1 : 1.6) : 0} side={i % 2 === 0} />
              <button type="button" aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)} className={join(RING, "flex min-h-12 w-full cursor-pointer flex-wrap items-baseline justify-between gap-x-4 rounded-(--press) text-start")}>
                <span className="font-bold">{step.name}</span>
                <span key={step.out} className="tabular-nums transition-[clip-path] duration-500 motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)] [clip-path:inset(0_-4px_0_0)]" style={bad && i > 0 ? { color: WRONG } : i === 4 ? { color: "var(--tint)", fontWeight: 700 } : undefined}>{step.out}{bad && i === 1 && ", to check"}</span>
              </button>
              <div className={join("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}><div inert={i !== open} className="overflow-hidden"><div className="pt-1 pb-5 leading-relaxed text-(--soft)">{step.more}</div></div></div>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="mt-3 rounded-(--press) border-2 border-(--tint) px-4 py-3 text-[1.125rem]">{bad ? "Correct the unit in the second step: everything after it is redone." : `You need ${now.pots} cans of paint. Steps three to five were replayed, nothing else.`}</p>
      </div>
    </div>
  );
}

const roll = (n: number) => {
  const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Sixty bedrooms drawn at random, once and for all, and the way each person writes the height of their ceiling. */
const ROOMS = Array.from({ length: 60 }, (_, i) => {
  const height = 2.3 + Math.round(roll(i + 300) * 14) * 0.05;
  const way = roll(i + 600);
  const cm = String(Math.round(height * 100));
  const m = height.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { long: 2.6 + Math.round(roll(i) * 30) / 10, large: 2.4 + Math.round(roll(i + 100) * 20) / 10, height, words: way < 0.3 ? cm : way < 0.5 ? `${cm}\u00a0cm` : way < 0.72 ? m : `${m}\u00a0m` };
});
const RULES = [["m", "No unit means meters"], ["cm", "No unit means centimeters"], ["size", "Above 10 means centimeters"]] as const;
type Rule = (typeof RULES)[number][0];
function readHeight(words: string, rule: Rule) {
  const value = Number.parseFloat(words.replace(",", "."));
  const cm = words.endsWith("cm") || (!words.endsWith("m") && (rule === "cm" || (rule === "size" && value > 10)));
  return cm ? value / 100 : value;
}
function Exam() {
  const [rule, setRule] = useState<Rule>("m");
  const [at, setAt] = useState(0);
  const marks = ROOMS.map((room) => {
    const found = paint(room.long, room.large, readHeight(room.words, rule)).pots;
    return { found, ok: found === paint(room.long, room.large, room.height).pots };
  });
  const good = marks.filter((mark) => mark.ok).length;
  const [room, mark] = [ROOMS[at], marks[at]];
  const walk = (event: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 12, ArrowUp: -12 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(59, at + step));
    setAt(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="extra" id="examen" tone="card" inner="grid items-start gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
      <div>
        <Title>One right answer proves nothing. Sixty say a little more</Title>
        <Lead className="mt-5">Sixty bedrooms, four ways to write a ceiling height. Change the reading rule and the whole exam is retaken.</Lead>
        <fieldset className="mt-7 grid gap-2">
          <legend className="sr-only">Reading rule</legend>
          {RULES.map(([key, name]) => <label key={key} className={join("flex min-h-12 cursor-pointer items-center gap-3 rounded-(--press) border-2 px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3", rule === key ? "border-(--tint)" : "border-(--line) hover:border-(--soft)")}><input type="radio" name="chainon-regle" checked={rule === key} onChange={() => setRule(key)} className="size-4 accent-(--tint)" />{name}</label>)}
        </fieldset>
      </div>
      <div>
        <p aria-live="polite" className="text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-bold tracking-[-0.04em] tabular-nums">{good} out of 60</p>
        <ul onKeyDown={walk} aria-label="The sixty trials, arrow keys to move from one to the next" className="mt-6 grid grid-cols-10 gap-1 sm:grid-cols-12">
          {marks.map(({ ok }, i) => (
            <li key={i}>
              <button type="button" tabIndex={i === at ? 0 : -1} aria-label={`Trial ${i + 1}, ${ok ? "right" : "wrong"}`} onClick={() => setAt(i)} onPointerEnter={() => setAt(i)} className={join(RING, "flex aspect-square w-full cursor-pointer items-center justify-center rounded-[4px]", i === at && "bg-(--paper)")}>
                <svg key={String(ok)} viewBox="0 0 24 24" aria-hidden className="size-[78%] fill-none stroke-[3] transition-[scale] duration-300 [stroke-linecap:round] motion-reduce:transition-none starting:scale-0" style={{ stroke: ok ? "var(--ink)" : WRONG, transitionDelay: `${i * 7}ms`, filter: "url(#chainon-craie)" }}><path d={ok ? "M4 13l5 6L20 5" : "M5 5l14 14M19 5L5 19"} /></svg>
              </button>
            </li>
          ))}
        </ul>
        {room && mark && <p className="mt-5 min-h-14 leading-relaxed text-(--soft)">Trial {at + 1}: {said(room.long)} m by {said(room.large)} m, ceiling at “{room.words}.” The agent says <b className="text-(--ink)">{mark.found ? `${said(mark.found)} cans` : "no cans at all"}</b>, {mark.ok ? "that’s right." : `it needed ${paint(room.long, room.large, room.height).pots}.`}</p>}
      </div>
    </Part>
  );
}

export function ChainonPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.4] [stroke-linecap:round]"><path d="M10 14a4.5 4.5 0 006.4.4l3-3a4.5 4.5 0 00-6.4-6.4L11.5 6.5M14 10a4.5 4.5 0 00-6.4-.4l-3 3a4.5 4.5 0 006.4 6.4L12.5 17.5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* The grain of the chalk: a fine noise that bites into the stroke. */}
      <svg aria-hidden className="absolute size-0"><filter id="chainon-craie" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" result="stroke" /><feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.5" result="holes" /><feComposite in="stroke" in2="holes" operator="in" /></filter></svg>
      <NavIndex name="Chaînon" mark={mark} links={[["The trace", "#demo"], ["The exam", "#examen"], ["The path", "#fonctions"], ["Pricing", "#tarifs"]]} notes={["Where the agent slipped", "Sixty trials at once", "From the idea to the alert", "Free up to 5,000"]} act={["Connect an agent", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto mb-10 grid max-w-(--wide) items-end gap-6 lg:grid-cols-[1.7fr_1fr]">
            <h1 className="text-[clamp(2.75rem,7vw,6rem)] leading-[1.04] font-bold tracking-[-0.055em]">Your agent got it wrong. Here’s where.</h1>
            <Lead className="lg:pb-2">Chaînon keeps every step of an agent: what it read, computed, called. Open the trace, fix one link, and the rest is redone.</Lead>
          </div>
          <Traced />
        </section>
        <Exam />
        <Steps
          title="From the first trial to the 3 a.m. alert"
          items={[
            { title: "Build", text: "The model, its tools and its memory fit together like links. Each can be replaced without undoing the others." },
            { title: "Test", text: "Your past mistakes become exams. A version that fails one doesn’t ship." },
            { title: "Ship", text: "A long task survives an outage: it resumes at the link where it stopped." },
            { title: "Monitor", text: "When a step starts to drag or to cost, someone knows before your customers do." },
          ]}
        />
        <ProofNames tone="tint" say="They would rather know why" names={["Warbler Insurance", "Northern Hardware", "Mistral Travel", "Songbird Clinic", "Bastide Property"]} note="Sample customers: these companies do not exist." />
        <PlanTable
          title="We count traces, not heads"
          heads={[{ name: "Solo", price: "€0" }, { name: "Team", price: "€35" }, { name: "House", price: "Custom quote" }]}
          rows={[
            { label: "Traces per month", cells: ["5,000", "50,000", "Unlimited"] },
            { label: "Kept", cells: ["14 days", "13 months", "As long as you like"] },
            { label: "Automatic exams", cells: [true, true, true] },
            { label: "Alerts", cells: [false, true, true] },
            { label: "Runs on your own servers", cells: [false, false, true] },
          ]}
          act="Connect an agent"
          note="Per month, for the whole team. Imaginary prices."
        />
        <FaqSplit
          tone="card"
          title="On the blackboard"
          items={[
            ["Do I have to rewrite my agent?", "No. Two lines wrap it, whatever the model or the language. Removing them leaves it intact."],
            ["How much of my data do you see?", "Only what you let through. A filter masks names, addresses and numbers before anything is sent, and you can check the result."],
            ["Does it slow down answers?", "Traces leave after the answer, in batches. If our servers go down, your agent doesn’t notice."],
            ["Can I replay an old error?", "Yes, with today’s model or the one from back then. It’s even the best way to know whether it is really fixed."],
          ]}
        />
        <EndBand title="Show us its latest blunder" lead="We’ll hand you back the link that gave way." act={["Connect an agent", "#haut"]} />
      </main>
      <FootColophon name="Chaînon" mark={mark} links={[["The trace", "#demo"], ["The exam", "#examen"], ["Pricing", "#tarifs"]]} note="Demo page. Chaînon, its customers and its prices are imaginary. The paint calculations and the sixty trials are done in the page, at ten square meters per liter. The Montparnasse Tower is 210 meters tall." />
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

/** One last sentence, one button. The banner carries the accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
      {art}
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

/** The colophon of a book: everything in one paragraph. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** The title on the left, the questions on the right, folded. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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

/** A sequence of steps, in the order they happen. The number means something: they cannot be swapped. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
/** A table row, in equal columns as long as the screen is narrow. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A table: one row per question you ask yourself before paying. On a phone, the question sits above its answers and the offers stay side by side. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* The roles are stated again: some screen readers forget a table once its layout changes. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Included</span></> : <span className="text-(--soft)">No</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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
