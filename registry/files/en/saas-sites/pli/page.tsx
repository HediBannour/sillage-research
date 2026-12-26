"use client";

import "@fontsource-variable/jost/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f4f4f4",
  ink: "#000000",
  soft: "#4d4d4d",
  line: "#d4d4d4",
  tint: "#000000",
  onTint: "#ffffff",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  round: 2,
  press: 2,
  weight: 460,
  track: -0.045,
  lead: 1,
  size: 4,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
/** The edging of airmail letters: the only color on the page. */
const AIR = "repeating-linear-gradient(-45deg,#d7263d 0 14px,#fff 14px 28px,#1f4fbf 28px 42px,#fff 42px 56px)";

/** Where the letter is: open, folded, slipped in, closed, gone, arrived. */
const STAGES = ["flat", "folded", "slipped", "sealed", "gone", "back"] as const;
const PACE = [0, 60, 900, 1650, 2350, 3300];
const NEWS = [["Handed to the mail carrier", "right away"], ["Accepted by their inbox", "0.8\u00a0s"], ["Opened", "2\u00a0min"], ["Link followed", "2\u00a0min"]] as const;

function Letter({ to, about }: { to: string; about: string }) {
  return (
    <div className="flex h-full flex-col bg-[#fff] p-5 text-[0.875rem] leading-snug text-[#000]">
      <p className="text-(--soft)">To {to}</p>
      <p className="mt-1 text-[1.125rem] font-semibold">{about.trim() || "No subject"}</p>
    </div>
  );
}

function Post() {
  const host = useRef<HTMLDivElement>(null);
  const [to, setTo] = useState("nour@example.com");
  const [about, setAbout] = useState("Your order has shipped");
  const [stage, setStage] = useState(0);
  const [news, setNews] = useState(0);
  const runs = useRef<number[]>([]);
  const [stuck, setStuck] = useState(false);
  const send = () => {
    runs.current.forEach(window.clearTimeout);
    setNews(0);
    setStage(0);
    // Without an address, the letter does not leave: the mail carrier says so instead of pretending.
    const wrong = !/^\S+@\S+\.\S+$/.test(to.trim());
    setStuck(wrong);
    if (wrong) return;
    runs.current = [...PACE.map((at, i) => window.setTimeout(() => setStage(i), at)), ...NEWS.map((_, i) => window.setTimeout(() => setNews(i + 1), 2500 + i * 650)), window.setTimeout(() => setStage(0), 4000)];
  };
  useEffect(() => () => runs.current.forEach(window.clearTimeout), []);
  useTour(host, [
    [1100, send],
    [6200, () => setAbout("The parcel is waiting at the pickup point")],
    [900, send],
  ], 0.3);
  const now = STAGES[stage] ?? "flat";
  const after = (step: (typeof STAGES)[number]) => STAGES.indexOf(now) >= STAGES.indexOf(step);
  const field = "min-w-0 flex-1 border-b border-dashed border-[#8c8c8c] bg-transparent text-[1rem] text-[#fff] focus-visible:border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] lg:text-[1.0625rem]";
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-stretch gap-px bg-(--ink) lg:grid-cols-[1.1fr_1fr]">
      <div className={join(CODE, "flex min-w-0 flex-col justify-between gap-8 bg-[#000] p-6 text-[1rem] leading-9 text-[#fff] sm:p-9 lg:text-[1.0625rem] lg:leading-10")}>
        <div className="min-w-0">
          <p><span className="text-[#a6a6a6]">await</span> pli.send({"{"}</p>
          <p className="ps-5">from: <span className="text-[#ffb3bd]">&quot;The shop &lt;hello@example.com&gt;&quot;</span>,</p>
          <label className="flex gap-2 ps-5">to: <input value={to} onChange={(e) => (setTo(e.currentTarget.value), setStuck(false))} aria-label="Recipient’s address" spellCheck={false} className={field} />,</label>
          <label className="flex gap-2 ps-5">subject: <input value={about} onChange={(e) => setAbout(e.currentTarget.value)} aria-label="Subject of the message" className={field} />,</label>
          <p className="ps-5">body: <span className="text-[#b9cdfb]">&lt;Shipment parcel={"{"}4812{"}"} /&gt;</span>,</p>
          <p>{"}"});</p>
        </div>
        <div className="font-['Jost_Variable',Jost,sans-serif] leading-snug">
          <Act onClick={send} className="w-full bg-[#fff]! text-[#000]! text-[1.0625rem]!">Send</Act>
          <p role="status" className={join("text-[#ffb3bd]", stuck && "mt-3")}>{stuck && "That address isn’t complete, so the letter stays on the counter."}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-between overflow-hidden bg-(--card) p-6 sm:p-9">
        <div aria-hidden className={join("relative mx-auto mt-24 h-44 w-full max-w-[20rem] [perspective:900px] transition-[translate,rotate,opacity] motion-reduce:transition-none", now === "gone" ? "translate-x-[150%] -rotate-6 opacity-0 duration-800 ease-[cubic-bezier(0.6,0,0.9,0.5)]" : now === "back" ? "-translate-x-[60%] opacity-0 duration-0" : "duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)]")}>
          {/* From back to front: the back, the open flap, the letter, the pocket. Once closed, the flap moves to the front. */}
          <div className="absolute inset-0 border border-(--ink) bg-[#e9e9e9]" />
          <div className={join("absolute inset-x-4 top-0 z-10 [transform-style:preserve-3d] transition-[translate,scale] duration-700 ease-[cubic-bezier(0.5,0,0.2,1)]", after("slipped") && now !== "back" ? "translate-y-3 scale-[0.96]" : "-translate-y-20")}>
            <div className="h-20 border border-(--line) bg-[#fff] shadow-[0_8px_20px_-14px_#000]"><Letter to={to} about={about} /></div>
            <div className={join("h-14 origin-top border border-t-0 border-(--line) bg-[#fff] transition-transform duration-600 ease-[cubic-bezier(0.5,0,0.2,1)]", after("folded") && now !== "back" ? "[transform:rotateX(-176deg)]" : "")}><span className="mx-5 mt-3 block h-1.5 rounded-full bg-(--line)" /><span className="mx-5 mt-2.5 block h-1.5 w-1/2 rounded-full bg-(--line)" /></div>
          </div>
          <svg viewBox="0 0 320 176" preserveAspectRatio="none" className="absolute inset-0 z-10 size-full fill-[#fff] stroke-(--ink)" strokeWidth="1.2"><path d="M.6.6 160 104 319.4.6V175.4H.6z" /><path d="M.6 175.4 128 84M319.4 175.4 192 84" fill="none" /></svg>
          <svg viewBox="0 0 320 112" preserveAspectRatio="none" className={join("absolute inset-x-0 top-0 h-28 w-full origin-top fill-[#fff] stroke-(--ink) transition-transform duration-500 ease-[cubic-bezier(0.5,0,0.2,1)]", after("sealed") && now !== "back" ? "z-20" : "z-0 [transform:rotateX(178deg)]")} strokeWidth="1.2"><path d="M.6.6 160 110 319.4.6z" /></svg>
          <div className="absolute inset-x-0 bottom-0 z-10 h-3" style={{ background: AIR }} />
        </div>
        <ol aria-live="polite" className="mt-10 grid gap-1 text-[1.0625rem]">
          {NEWS.map(([what, when], i) => <li key={what} className={join("flex items-center justify-between gap-4 border-b border-(--line) py-2 transition-colors duration-300", news <= i && "text-(--soft)")}><span className="flex items-center gap-2.5">{news > i ? <Glyph name="check" /> : <span aria-hidden className="size-[1.25em]" />}{what}</span><span className="tabular-nums">{news > i ? when : "…"}</span></li>)}
        </ol>
      </div>
    </div>
  );
}

/** Three lines in the domain's zone, and what an inbox concludes from them. */
function Papers() {
  const [spf, setSpf] = useState(true);
  const [dkim, setDkim] = useState(false);
  const [dmarc, setDmarc] = useState(false);
  const proven = spf || dkim;
  const verdict = proven && dmarc ? ["Straight into the inbox", "The domain is proven, and you have said what to do with imitations."] : proven ? ["Received, no guarantees", "The inbox knows where it comes from. But nothing stops someone else from signing your name."] : ["Probably turned away", dmarc ? "You ask to refuse whatever is not proven, and you prove nothing." : "Nobody can tell who wrote this letter."];
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div className="divide-y divide-(--line) border-y border-(--line)">
        <Flip label={<><b className="font-semibold">SPF</b><br /><span className="text-(--soft)">Who is allowed to send</span></>} on={spf} onChange={setSpf} className="py-3" />
        <Flip label={<><b className="font-semibold">DKIM</b><br /><span className="text-(--soft)">A signature on the letter</span></>} on={dkim} onChange={setDkim} className="py-3" />
        <Flip label={<><b className="font-semibold">DMARC</b><br /><span className="text-(--soft)">What to do when in doubt</span></>} on={dmarc} onChange={setDmarc} className="py-3" />
      </div>
      <div aria-live="polite" className="flex min-h-52 flex-col justify-end border-8 border-transparent bg-(--card) p-5" style={{ borderImage: `${AIR} 8` }}>
        <p className="text-[1.625rem] leading-tight font-medium">{verdict[0]}</p>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{verdict[1]}</p>
      </div>
    </div>
  );
}

export function PliPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--ink) stroke-2"><path d="M2 5h20v14H2zM2 5l10 8L22 5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <div aria-hidden className="h-2" style={{ background: AIR }} />
      <NavPill name="Pli" mark={mark} links={[["Send", "#demo"], ["The papers", "#fonctions"], ["The price", "#tarifs"], ["Questions", "#questions"]]} act={["Get a key", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-14 pb-(--air) sm:px-8 sm:pt-20 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="grid items-end gap-8 lg:grid-cols-[1.7fr_1fr]">
              <h1 className="text-[clamp(3.25rem,10vw,8.5rem)] leading-[1.06] font-(--title-weight) tracking-[-0.06em]">Code that goes out in the mail</h1>
              <div className="pb-3"><Lead className="text-[1.25rem]!">Six lines, and the letter is in the inbox. Pli sends the messages your software owes its customers: a receipt, a link, bad news well put.</Lead></div>
            </div>
            <div className="mt-12"><Post /></div>
          </div>
        </section>
        <ProofNames say="They trust the mail carrier with their receipts" names={["Halo Shop", "Mimosa Taxi", "Ravel Tickets", "Goat & Cabbage", "North Depot"]} note="Sample senders: these companies do not exist." />
        <Part name="extra" tone="card" inner="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div>
            <Title>A letter without papers never arrives</Title>
            <Lead className="mt-5">An inbox checks three lines of your domain before reading anything at all. Try removing them.</Lead>
          </div>
          <Papers />
        </Part>
        <Spec
          title="In the mailbag"
          items={[
            { title: "Letters as components", text: "You write messages the way you write screens. Pli turns them into a rich version and a plain text version, always both." },
            { title: "A test that stays put", text: "A test key does everything except bother someone. You read the letter the way an inbox would show it." },
            { title: "News at your door", text: "Delivery, bounce, complaint: each event reaches your server signed, and is sent again if there is no answer." },
            { title: "Only once", text: "Give the letter a number. If your server sends it twice by mistake, Pli recognizes it and holds it back." },
            { title: "At the appointed time", text: "Tomorrow at nine, in the person’s time zone. A scheduled letter can be canceled until the last second." },
          ]}
        />
        <PlanSingle tone="ink" title="The stamp" price="0.04¢" per="per letter delivered, and nothing else" lead="No plans, no tiers. The first three thousand letters are free, every month." points={["40 cents per thousand letters", "A refused letter is not counted", "Log kept for thirty days"]} act="Get a key" />
        <FaqTalk
          title="Letters from readers"
          items={[
            ["Can I send a newsletter?", "Not here. Pli carries what someone is waiting for: a receipt, an alert, a link. Mixing the two hurts your domain’s reputation."],
            ["Is an “open” reliable?", "Roughly. Many inboxes load the images on the person’s behalf. We show it, with that caveat, and you can turn it off."],
            ["What happens to the content of my letters?", "It is erased after thirty days, or upon delivery if you ask for it. Addresses are used for nothing but delivering."],
            ["What if the address is wrong?", "The inbox refuses it, you know within the second, and Pli will not write to that address again until you correct it."],
          ]}
        />
        <EndQuiet title="The mail goes out in a minute" act={["Get a test key", "#haut"]} />
      </main>
      <FootColumns name="Pli" mark={mark} line="Mail for your software." links={[["Send", "#demo"], ["The papers", "#fonctions"], ["The price", "#tarifs"]]} note="Demo page. Pli, its customers, its prices and its delivery times are imaginary, and no letter really leaves. The three papers exist: they are the SPF, DKIM and DMARC standards, whose effects are simplified here." />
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

/** A floating pill in the middle: the page passes underneath. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Main" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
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

/** One sentence, one link, a lot of white space. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A single price, said big. Nothing to compare. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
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
