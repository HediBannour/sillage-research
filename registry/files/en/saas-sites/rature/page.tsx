"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eae9e4",
  card: "#f7f6f3",
  ink: "#1d1c19",
  soft: "#5a574f",
  line: "#cbc8bf",
  tint: "#1d1c19",
  onTint: "#f7f6f3",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 10,
  press: 6,
  weight: 620,
  track: -0.045,
  lead: 1,
  size: 3.75,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
const [RED, GREEN] = ["#a82b19", "#19693a"];

/** A pen stroke, never quite straight: it draws itself from left to right when the line is struck out. */
const Strike = ({ on, seed = 0, color = RED }: { on: boolean; seed?: number; color?: string }) => (
  <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" style={{ clipPath: `inset(-60% ${on ? 0 : 100}% -60% 0)` }} className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.6em] w-full -translate-y-1/2 fill-none transition-[clip-path] duration-500 ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none">
    <path d={seed % 2 ? "M0 6C18 2 30 8 47 5S80 3 100 6" : "M0 4C22 8 41 2 60 5S86 7 100 4"} stroke={color} strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
  </svg>
);

/** A line of code, or a suggestion: what goes, what comes, and why. */
interface Hunk {
  out: string[];
  into: string[];
  why: string;
}
const FILE: readonly (string | Hunk)[] = [
  "export function total(cart: Item[]) {",
  { out: ["  let sum = 0;", "  for (const a of cart) sum += a.price;"], into: ["  const sum = cart.reduce(", "    (s, a) => s + a.price * a.quantity, 0);"], why: "The quantity was forgotten: two bottles counted as one." },
  "  const discount = sum > 100 ? 0.1 : 0;",
  { out: ["  return sum - sum * discount;"], into: ["  return Math.round(sum * (1 - discount) * 100) / 100;"], why: "Without rounding, the receipt showed 89.999999." },
  "}",
];
const HUNKS = FILE.filter((line): line is Hunk => typeof line !== "string");
type Choice3 = "open" | "kept" | "barred";
/** The key for each decision: the initial of the word written on its button. */
const [KEEP, STRIKE] = ["K", "S"];
const BASKET = [{ prix: 4.9, quantite: 3 }, { prix: 38.5, quantite: 2 }, { prix: 17.35, quantite: 1 }];
/** The file as it will be after your decisions, executed for real. */
function run(counted: boolean, rounded: boolean) {
  const somme = BASKET.reduce((s, a) => s + a.prix * (counted ? a.quantite : 1), 0);
  const remise = somme > 100 ? 0.1 : 0;
  return rounded ? Math.round(somme * (1 - remise) * 100) / 100 : somme - somme * remise;
}

function Desk() {
  const host = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Choice3[]>(HUNKS.map(() => "open"));
  const at = marks.indexOf("open");
  const decide = (choice: Choice3) => at >= 0 && setMarks((all) => all.map((one, i) => (i === at ? choice : one)));
  /** The bar swaps its buttons after the last decision: without this, the keyboard would lose its place. */
  const stay = () => host.current?.focus({ preventScroll: true });
  const answer = (choice: Choice3) => {
    decide(choice);
    if (at === HUNKS.length - 1) stay();
  };
  const press = (event: KeyboardEvent) => {
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    // On a button, Enter belongs to the button. The two letters work anywhere in the window.
    const own = event.target === event.currentTarget;
    const key = event.key.toUpperCase();
    if (key === KEEP || (own && event.key === "Enter")) answer("kept");
    else if (key === STRIKE || (own && event.key === "Backspace")) answer("barred");
    else return;
    event.preventDefault();
  };
  useTour(host, [[1700, () => decide("kept")], [2300, () => decide("barred")], [2600, () => setMarks(HUNKS.map(() => "kept"))]], 0.3);
  let n = -1;
  const says = `total(cart) is ${String(run(marks[0] === "kept", marks[1] === "kept"))}`;
  return (
    <div ref={host} data-part="demo" id="demo" tabIndex={0} onKeyDown={press} role="group" aria-label="The file and its suggestions" className={join(RING, "overflow-hidden rounded-(--round) border border-(--ink) bg-(--card) shadow-[8px_8px_0_#1d1c19]")}>
      <div className="flex items-center justify-between gap-4 border-b border-(--ink) px-5 py-3 text-[0.9375rem]"><span className={CODE}>cart.ts</span><span aria-live="polite">{at < 0 ? "Reviewed" : `Suggestion ${at + 1} of ${HUNKS.length}`}</span></div>
      <div tabIndex={0} role="group" aria-label="cart.ts" className={join(RING, CODE, "-outline-offset-2! overflow-x-auto py-4 text-[0.875rem] leading-7 [scrollbar-width:thin] sm:text-[0.9375rem]")}>
        {FILE.map((line, row) => {
          if (typeof line === "string") return <p key={row} className="px-5 whitespace-pre">{line}</p>;
          const i = ++n;
          const mark = marks[i] ?? "open";
          return (
            <div key={row} className={join("my-1.5 border-s-4 py-1 transition-colors duration-300", i === at ? "border-(--ink) bg-[#e3e0d6]" : "border-transparent")}>
              {line.out.map((words, k) => <p key={words} className="px-4 whitespace-pre" style={{ color: mark === "barred" ? undefined : RED }}><span className="relative">{words}<Strike on={mark === "kept"} seed={k} /></span></p>)}
              {line.into.map((words, k) => <p key={words} className="px-4 whitespace-pre" style={{ color: mark === "barred" ? "#5a574f" : GREEN }}><span className="relative">{words}<Strike on={mark === "barred"} seed={k + 1} color="#5a574f" /></span></p>)}
              {i === at && <p className="px-4 pt-1 font-['Familjen_Grotesk_Variable'] text-[1rem] leading-snug whitespace-normal">{line.why}</p>}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-(--ink) p-3">
        {at >= 0 ? (
          <>
            <button type="button" onClick={() => answer("kept")} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) bg-[#19693a] px-4 font-semibold text-[#fff]")}><Glyph name="check" />Keep</button>
            <button type="button" onClick={() => answer("barred")} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border border-(--ink) px-4 font-semibold")}><Glyph name="cross" />Strike</button>
            <span className="ms-auto hidden items-center gap-2 text-[0.9375rem] text-(--soft) sm:flex"><Key>{KEEP}</Key><Key>{STRIKE}</Key></span>
          </>
        ) : (
          <>
            <p className={join(CODE, "px-2 text-[0.9375rem]")}>{says}</p>
            <button type="button" onClick={() => (setMarks(HUNKS.map(() => "open")), stay())} className={join(RING, "ms-auto min-h-11 cursor-pointer px-3 font-semibold underline underline-offset-4")}>Review from the start</button>
          </>
        )}
      </div>
    </div>
  );
}

/** A sentence of the title, with a word struck out so that a better one can be written next to it. */
const Edited = () => (
  <h1 className="text-[clamp(3.25rem,7.4vw,6.25rem)] leading-[0.98] font-(--title-weight) tracking-[-0.06em]">
    <style href="rature" precedence="low">{"@keyframes rature-trait{from{clip-path:inset(-60% 100% -60% 0)}to{clip-path:inset(-60% 0 -60% 0)}}@keyframes rature-mot{from{opacity:0;translate:0 0.2em}}"}</style> It suggests, you{" "} <span aria-hidden className="relative inline-block text-(--soft)"> accept <svg aria-hidden viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute -inset-x-2 top-[32%] h-[0.42em] w-[calc(100%+1rem)] animate-[rature-trait_900ms_cubic-bezier(0.6,0,0.2,1)_500ms_both] fill-none stroke-[#a82b19] motion-reduce:animate-none"><path d="M1 13C20 5 34 15 52 9S80 5 99 10M99 10C78 14 60 8 40 13S16 17 5 14" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg> </span>{" "} <span className="inline-block animate-[rature-mot_400ms_cubic-bezier(0.2,0.8,0.2,1)_1300ms_both] motion-reduce:animate-none">decide</span>
  </h1>
);

function Rules() {
  const [on, setOn] = useState([true, true, false]);
  const all = ["Never touch the tests to make them pass", "One function, one reason to exist", "Write comments in English"];
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) px-5 py-2">
      {all.map((rule, i) => <Flip key={rule} label={rule} on={on[i] ?? false} onChange={(value) => setOn((now) => now.map((one, k) => (k === i ? value : one)))} className="border-b border-(--line) py-2 last:border-b-0" />)}
    </div>
  );
}
const Plan = () => (
  <ol className={join(CODE, "grid gap-3 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[0.9375rem] leading-snug")}>
    {[["Read cart.ts and its 4 callers", true], ["Write a failing test", true], ["Fix the sum", true], ["Run the 212 tests again", false], ["Change the printed invoice", null]].map(([what, state]) => (
      <li key={String(what)} className={join("flex items-start gap-3", state === null && "text-(--soft)")}>
        <Glyph name={state ? "check" : state === null ? "cross" : "play"} className={state ? "text-[#19693a]" : ""} />
        <span className="relative">{what}<Strike on={state === null} color="#5a574f" /></span>
      </li>
    ))}
  </ol>
);
const Blame = () => (
  <div className={join(CODE, "overflow-hidden rounded-(--round) border border-(--line) bg-(--card) text-[0.875rem]")}>
    {[["Mina", "const discount = sum > 100 ? 0.1 : 0;", "#1d1c19"], ["Rature", "const sum = cart.reduce(", "#19693a"], ["Mina", "(s, a) => s + a.price * a.quantity, 0);", "#1d1c19"]].map(([who, line, tone]) => <p key={line} className="flex gap-4 border-b border-(--line) px-5 py-3 last:border-b-0"><span className="w-16 shrink-0 font-['Familjen_Grotesk_Variable'] font-semibold" style={{ color: tone }}>{who}</span><span className="min-w-0 truncate">{line}</span></p>)}
  </div>
);

export function RaturePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-[2.6] [stroke-linecap:round]"><path d="M3 7h18M3 17h11" /><path d="M2 14C8 9 14 15 22 10" className="stroke-[#a82b19]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Rature" mark={mark} links={[["Review", "#demo"], ["Holding the pen", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Download", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-14 pb-(--air) sm:px-8 sm:pt-20 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) items-center gap-12 lg:grid-cols-[1fr_1.12fr] lg:gap-14">
            <div>
              <Edited />
              <Lead className="mt-7">Rature is a code editor that writes with you. It explains every change, and you keep it or strike it out. Nothing gets into the file until you have seen it.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Download</Go><Go kind="bare" href="#demo">Review a file</Go></p>
            </div>
            <Desk />
          </div>
        </section>
        <Rows
          tone="card"
          title="You always hold the pen"
          items={[
            { title: "A plan, before the first line", text: "Rature writes what it intends to do. Strike out a step and it won’t do it. That is faster than undoing.", figure: <Plan /> },
            { title: "Your rules, in plain English", text: "Three sentences in a file in your repository beat a hundred settings. The whole team shares them, and the editor follows them.", figure: <Rules /> },
            { title: "You know who wrote what", text: "Each line keeps its author’s name, yours or the editor’s. In six months, you will know who to ask.", figure: <Blame /> },
          ]}
        />
        <ProofVoice tone="ink" voice={{ text: "I strike out one suggestion in three. The other two have given me my Fridays back.", who: "Joachim Sorel", role: "developer at Caisse Claire" }} note="Sample quote: this person and this company are imaginary." />
        <Part name="extra" inner="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Title>What we have struck out ourselves</Title>
          <ul className="grid gap-5 font-(family-name:--display) text-[clamp(1.5rem,3.2vw,2.5rem)] leading-tight font-medium tracking-[-0.03em]">
            {["The “accept all” button", "A productivity score", "Automatic pushes", "Sunday messages"].map((what, i) => <li key={what}><span className="relative text-(--soft)">{what}<Strike on seed={i} /></span></li>)}
          </ul>
        </Part>
        <PlanTable
          tone="card"
          title="Three inkwells"
          heads={[{ name: "Notepad", price: "€0" }, { name: "Notebook", price: "€18" }, { name: "Ledger", price: "€34" }]}
          rows={[
            { label: "Suggestions per month", cells: ["200", "Unlimited", "Unlimited"] },
            { label: "Plans reviewed before writing", cells: [true, true, true] },
            { label: "Changes across several files", cells: [false, true, true] },
            { label: "Rules shared by the team", cells: [false, false, true] },
            { label: "Code kept on your machines", cells: [true, true, true] },
          ]}
          act="Download"
          note="Per person per month. Students get the Notebook for free, for as long as they study."
        />
        <FaqSplit
          title="In the margin"
          items={[
            ["Does my code leave my machine?", "Only the passages the question needs, and only while it answers. You can exclude a folder, and nothing is used to train a model."],
            ["Do I have to leave my editor?", "Rature opens your projects, your themes and your shortcuts. The old editor stays installed: many people go back to visit it in the first week."],
            ["What if the suggestion is wrong but pretty?", "That is the real danger. Rature runs the tests before showing you a suggestion, and says so when no test covers it."],
          ]}
        />
        <EndPoster tone="ink" title="The pen is yours" act={["Download", "#haut"]} />
      </main>
      <FootColumns name="Rature" mark={mark} line="The editor that takes no for an answer." links={[["Review", "#demo"], ["Holding the pen", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Rature, its customers and its prices are imaginary. The file reviewed at the top is written in advance, your decisions are real." />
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

/** Yes or no. The whole row responds. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
  );
}

/** A keyboard key. */
function Key({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-(--line) px-1.5 font-[inherit] text-[0.8125rem] text-(--soft)">{children}</kbd>;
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

/* The bars share the sections' margin: the name lines up with the titles, at any width. */

/** The best-known bar: the name, the links, the action. It stays at the top. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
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

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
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

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** A single quote, large. The portrait is a sign, not a face. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
