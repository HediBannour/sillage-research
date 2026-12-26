"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffe2a8",
  card: "#fff3d6",
  ink: "#083d42",
  soft: "#33605f",
  line: "#e8bf6d",
  tint: "#0b5c63",
  onTint: "#fff6e0",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 28,
  press: 999,
  weight: 720,
  track: -0.045,
  size: 3.75,
};

/** The docks, with the true latitude and longitude of each city. */
const QUAYS = [
  { name: "Lyon", lat: 45.76, lon: 4.84 },
  { name: "Dakar", lat: 14.69, lon: -17.45 },
  { name: "Montreal", lat: 45.5, lon: -73.57 },
  { name: "São Paulo", lat: -23.55, lon: -46.63 },
  { name: "Mumbai", lat: 19.08, lon: 72.88 },
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
] as const;
const rad = Math.PI / 180;
/** Kilometers between two cities, on the sphere. */
function apart(a: (typeof QUAYS)[number], b: (typeof QUAYS)[number]) {
  const s = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
/** Round trip in the glass of a fiber, where light covers 200 km per millisecond. */
const trip = (km: number) => (km * 2) / 200;

const Hull = ({ className, deck, at }: { className?: string; deck: string; at?: string }) => (
  <svg viewBox="0 0 120 56" aria-hidden className={className} style={{ insetInlineStart: at }}>
    <path d="M6 34h108l-12 16a10 10 0 01-8 4H26a10 10 0 01-8-4z" fill="#083d42" />
    <path d="M22 34V20a3 3 0 013-3h60a3 3 0 013 3v14z" fill={deck} />
    <path d="M52 17V6h12v11z" fill="#083d42" />
    <path d="M52 9h12v4H52z" fill="#e4572e" />
    {[30, 42, 54, 66, 78].map((x) => <circle key={x} cx={x} cy="26" r="2.6" fill={deck === "#fff3d6" ? "#083d42" : "#fff3d6"} />)}
  </svg>
);

/** The harbor. A chosen city is a dock: the ferry goes there, and each visitor's delay is recalculated. */
function Harbour() {
  const host = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState<number[]>([0]);
  const toggle = (i: number) => setDocked((all) => (all.includes(i) ? (all.length > 1 ? all.filter((one) => one !== i) : all) : [...all, i]));
  const waits = QUAYS.map((quay) => Math.min(...docked.map((i) => trip(apart(quay, QUAYS[i] ?? QUAYS[0])))));
  const worst = Math.max(...waits);
  useTour(host, [
    [1200, () => setDocked([0, 4])],
    [1200, () => setDocked([0, 4, 2])],
    [1200, () => setDocked([0, 4, 2, 5])],
    [1200, () => setDocked([0, 4, 2, 5, 3])],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="overflow-hidden rounded-(--round) border-2 border-(--ink) bg-[#8fd3d1]">
      <style href="embarcadere" precedence="low">{"@keyframes embarcadere-flotte{50%{translate:0 5px;rotate:-1.2deg}}@keyframes embarcadere-houle{to{translate:-80px 0}}"}</style>
      <div className="flex items-baseline justify-between gap-4 border-b-2 border-(--ink) bg-(--card) px-5 py-4">
        <h2 className="font-semibold">Where to dock?</h2>
        <p aria-live="polite" className="text-[0.9375rem]">{worst === 0 ? "A dock in every city" : <>At worst, a <b className="font-semibold tabular-nums">{Math.round(worst)} ms</b> wait</>}</p>
      </div>
      <ul>
        {QUAYS.map((quay, i) => {
          const here = docked.includes(i);
          const last = here && docked.length === 1;
          return (
            <li key={quay.name} className="relative h-[4.6rem] overflow-hidden border-b-2 border-(--ink) last:border-b-0" style={{ background: `hsl(${178 + i * 2} ${44 + i}% ${74 - i * 2}%)` }}>
              <svg aria-hidden className="absolute inset-x-0 bottom-0 h-7 w-[calc(100%+80px)] animate-[embarcadere-houle_linear_infinite] motion-reduce:animate-none" style={{ animationDuration: `${7 - i * 0.6}s` }}>
                <defs><pattern id={`houle-${i}`} width="80" height="28" patternUnits="userSpaceOnUse"><path d="M0 14q20-14 40 0t40 0v14H0z" fill="#083d42" opacity={0.1 + i * 0.025} /></pattern></defs>
                <rect width="100%" height="28" fill={`url(#houle-${i})`} />
              </svg>
              <Hull deck={i % 2 ? "#ffd166" : "#fff3d6"} at={here ? `min(${38 + ((i * 5) % 17)}%, calc(100% - 12.75rem))` : "-10rem"} className={join("absolute top-4.5 h-10 transition-[inset-inline-start] duration-1000 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none", "sm:top-1.5 sm:h-13", "animate-[embarcadere-flotte_4s_ease-in-out_infinite] motion-reduce:animate-none")} />
              <button type="button" aria-pressed={here} aria-disabled={last} onClick={() => toggle(i)} className={join(RING, "absolute inset-0 flex items-center justify-between px-5 text-start -outline-offset-4!", last ? "cursor-default" : "cursor-pointer")}>
                <span className="text-[1.25rem] font-semibold">{quay.name}</span>
                <span className="rounded-full bg-(--card) px-3 py-1 text-[0.9375rem] font-semibold tabular-nums">{last ? "Only dock" : here ? "Docked" : `${Math.round(waits[i] ?? 0)}\u00a0ms`}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const Ticket = ({ lines }: { lines: readonly (readonly [string, string])[] }) => (
  <dl className="relative rounded-[14px] bg-(--paper) p-5 text-[0.9375rem] [mask:radial-gradient(9px_at_0_50%,#0000_98%,#000)_0_0/51%_100%_no-repeat,radial-gradient(9px_at_100%_50%,#0000_98%,#000)_100%_0/51%_100%_no-repeat]">
    {lines.map(([what, much]) => <div key={what} className="flex justify-between gap-4 border-b border-dashed border-(--line) py-2 last:border-b-0"><dt className="text-(--soft)">{what}</dt><dd className="text-end font-semibold">{much}</dd></div>)}
  </dl>
);

export function EmbarcaderePage() {
  const mark = <Hull deck="#e4572e" className="h-6" />;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Embarcadère" mark={mark} links={[["The harbor", "#demo"], ["On board", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["All aboard", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-4 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div>
              <h1 className="text-[clamp(3rem,7.4vw,6rem)] leading-[0.93] font-(--title-weight) tracking-[-0.06em]">Your app docks close to people</h1>
              <Lead className="mt-6">One push, and it runs in the cities you tap. Distance can’t be compressed, so we shorten it.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">All aboard</Go><Go kind="bare" href="#fonctions">What’s on board</Go></p>
            </div>
            <Harbour />
          </div>
        </section>
        <ProofBand tone="tint" names={["Garonne Bikes", "Port Bookshop", "Studio Nakamura", "Dakar Weather", "Boreal Maps", "Hillside Tea"]} note="Sample passengers: these companies do not exist." />
        <Strip
          title="What’s on board"
          lead="A light machine that starts while you read this sentence and stops when nobody needs it anymore."
          items={[
            { title: "Immediate departure", text: "Send an image and it answers within a minute at every dock you picked.", figure: <Ticket lines={[["Image received", "0\u00a0s"], ["Docked in Lyon", "11\u00a0s"], ["Docked everywhere", "38\u00a0s"]]} /> },
            { title: "Watertight hold", text: "An encrypted disk follows the machine. It gets copied from one dock to another whenever you ask.", figure: <Ticket lines={[["Disk", "20\u00a0GB"], ["Copy", "Every night"], ["Key", "Yours"]]} /> },
            { title: "Private lines", text: "Your machines talk to each other across continents without touching the public internet.", figure: <Ticket lines={[["Lyon and Tokyo", "Connected"], ["Open port", "None"], ["Encryption", "Always"]]} /> },
            { title: "Night stopover", text: "With no passengers, the machine sleeps. The first visit wakes it up, and you don’t pay for the wait.", figure: <Ticket lines={[["Last visit", "10:40 pm"], ["Asleep", "10:45 pm"], ["Awake", "6:12 am"]]} /> },
          ]}
        />
        <Part name="extra" tone="ink" inner="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <Title>Light takes 99 milliseconds to get from Lyon to Tokyo and back</Title>
            <Lead className="mt-6">That is physics, not a sales argument: 9,900 kilometers, twice, in a fiber where light travels at 200,000 kilometers per second. A real network adds its detours. No code will do better than getting closer.</Lead>
          </div>
          <p aria-hidden className="font-(--title-weight) text-[clamp(6rem,20vw,15rem)] leading-[0.8] tracking-[-0.08em] text-[#ffd166]">99</p>
        </Part>
        <PlanCards
          title="The fare"
          best={0}
          plans={[
            { name: "Rowboat", price: "€4", per: "per month per dock", text: "For a site, a bot, a small API.", points: ["One shared core, 512\u00a0MB", "Automatic sleep", "Address and certificate"], act: "Take the rowboat" },
            { name: "Ferry", price: "€29", per: "per month per dock", text: "For an app people count on every morning.", points: ["Two cores, 4\u00a0GB", "Disk copied every night", "Extra hands at peak hours"], act: "Take the ferry" },
          ]}
          note={"Outbound traffic is included up to 100\u00a0GB per dock. Beyond that, two cents per gigabyte."}
        />
        <FaqStack
          tone="card"
          title="Before you board"
          items={[
            ["Do I have to rewrite my application?", "No, if it fits in an image. If it keeps files on its disk, we’ll help you stow them in the hold."],
            ["What about my database?", "It stays at one dock, and read copies follow your machines. Writes all go back to the main dock."],
            ["Can I change cities later?", "Whenever you like. A dock opens in less than a minute and closes without notice."],
          ]}
        />
        <EndPoster title="Cast off" act={["All aboard", "#haut"]} />
      </main>
      <FootColumns name="Embarcadère" mark={mark} line="Light machines, in the city next door." links={[["The harbor", "#demo"], ["On board", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Embarcadère, its customers, its prices and its start times are imaginary. The delays in the harbor are calculated: real distance between cities, at the speed of light in glass." />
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

/** A strip of large cards that you drag. The cut edge says there are more. */
function Strip({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} className="overflow-hidden">
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul tabIndex={0} aria-label={title} className={join(RING, "-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8")}>
        {items.map((item) => (
          <li key={item.title} className="flex w-[min(82vw,24rem)] shrink-0 snap-start flex-col rounded-(--round) border border-(--line) bg-(--card) p-6">
            <div className="mb-6 min-w-0">{item.figure}</div>
            <h3 className="mt-auto text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
          </li>
        ))}
      </ul>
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

/** A scrolling band. It stops under the pointer, or with a button for fingers and keyboards. With reduced motion, a still list. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // A row covers at least the screen: any shorter, it would leave a gap on the right at the end of each lap.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Resume scrolling" : "Stop scrolling"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
