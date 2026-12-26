"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#211610",
  card: "#2c1f17",
  ink: "#f6ebdd",
  soft: "#c9b39d",
  line: "#49372b",
  tint: "#e9a36a",
  onTint: "#24140a",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  dark: true,
  round: 12,
  press: 8,
  weight: 600,
  track: -0.035,
  size: 3.75,
};

const STATES = ["Triage", "To do", "In progress", "In review"] as const;
const LEVELS = ["No rush", "Normal", "High", "Right now"] as const;
interface Task {
  id: number;
  title: string;
  state: number;
  level: number;
  who: string;
  body: string;
}
const TASKS: Task[] = [
  { id: 212, title: "Cart total leaves out the bottle deposit", state: 2, level: 3, who: "Inès", body: "Reproduced with two bottles and a discount code. The deposit is added after rounding." },
  { id: 208, title: "Open the details from the map with the keyboard", state: 2, level: 2, who: "Tom", body: "Enter should open the selected pin. Escape goes back to the same spot in the list." },
  { id: 205, title: "Keep the draft when the session expires", state: 1, level: 2, who: "Aya", body: "Save in the browser every five seconds, clear on submit." },
  { id: 201, title: "Rename “Customer” to “Member” everywhere", state: 1, level: 1, who: "Leo", body: "Interface, exports and emails. Page addresses stay the same." },
  { id: 197, title: "Shrink the photo before uploading it", state: 3, level: 1, who: "Inès", body: "Two thousand pixels are enough. Warn if the original file was smaller." },
  { id: 190, title: "A soft sound when the register opens", state: 0, level: 0, who: "Tom", body: "Requested by three shops. Can be turned off in settings." },
];

/** Three turns of a spiral, from the inside out. */
const SPIRAL = Array.from({ length: 73 }, (_, i) => {
  const [turn, far] = [(i / 72) * Math.PI * 6.2, 5 + i * 0.52];
  return `${i ? "L" : "M"}${(Math.cos(turn) * far).toFixed(1)} ${(Math.sin(turn) * far).toFixed(1)}`;
}).join("");
/** A shaving: the blade runs from right to left, the wood curls up in front of it, then drops off the bench. It says so once it is on the floor. */
function Shaving({ id, onFall }: { id: number; onFall: (id: number) => void }) {
  useEffect(() => {
    const down = window.setTimeout(() => onFall(id), 1200);
    return () => window.clearTimeout(down);
  }, [id, onFall]);
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10 motion-reduce:hidden">
      <span className="absolute inset-0 animate-[rabot-peel_640ms_cubic-bezier(0.6,0,0.35,1)_both] bg-[linear-gradient(180deg,#f3c093,#df9456)]" />
      <span className="absolute inset-0 animate-[rabot-run_640ms_cubic-bezier(0.6,0,0.35,1)_both]">
        <span className="absolute end-0 top-1/2 -mt-10 -me-10 size-20 animate-[rabot-fall_620ms_cubic-bezier(0.5,0,0.9,0.6)_600ms_both]">
          <svg viewBox="-46 -46 92 92" className="size-full animate-[rabot-roll_1220ms_linear_both] fill-none stroke-[#f0b27c]" strokeWidth="5.5" strokeLinecap="round"><path d={SPIRAL} /></svg>
        </span>
      </span>
    </span>
  );
}
const MOVES = `
@keyframes rabot-peel { from { clip-path: inset(0) } to { clip-path: inset(0 100% 0 0) } }
@keyframes rabot-run { from { translate: 0 } to { translate: -92% } }
@keyframes rabot-roll { from { rotate: 0deg; scale: 0.45 } 50% { scale: 1 } to { rotate: -1080deg; scale: 1 } }
@keyframes rabot-fall { to { translate: 3rem 24rem; opacity: 0 } }`;

/** A priority gauge: one to four blades. */
const Level = ({ value }: { value: number }) => (
  <span role="img" aria-label={`Priority: ${LEVELS[value]}`} className="flex h-4 items-end gap-0.5">
    {[0, 1, 2, 3].map((i) => <span key={i} className={join("w-1 rounded-full", i <= value ? (value === 3 ? "bg-(--tint)" : "bg-(--ink)") : "bg-(--line)")} style={{ height: `${40 + i * 20}%` }} />)}
  </span>
);

interface Pile {
  tasks: readonly Task[];
  /** The selected row. */
  at: number;
  /** The ones whose shaving has not fallen yet. */
  curling: readonly number[];
}
const START: Pile = { tasks: TASKS, at: 0, curling: [] };
/** The next row that way, without stopping on a finished task. */
const beyond = ({ tasks, at, curling }: Pile, step: 1 | -1) => {
  const open = (one: Task, i: number) => (i - at) * step > 0 && !curling.includes(one.id);
  const to = step > 0 ? tasks.findIndex(open) : tasks.findLastIndex(open);
  return to < 0 ? at : to;
};

/** The tracker as it is used: a list, one key per move. */
function Bench() {
  const host = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [pile, setPile] = useState(START);
  const [shaved, setShaved] = useState(31);
  const { tasks, at, curling } = pile;
  const task = tasks[at];
  const move = (step: 1 | -1) => setPile((now) => ({ ...now, at: beyond(now, step) }));
  const change = (key: "state" | "level", size: number) => setPile((now) => ({ ...now, tasks: now.tasks.map((one, i) => (i === now.at ? { ...one, [key]: (one[key] + 1) % size } : one)) }));
  // The selection moves to the next task right away; this one leaves the list once its shaving has fallen.
  const finish = () => {
    if (!task || curling.includes(task.id)) return;
    const next = { ...pile, curling: [...curling, task.id] };
    const below = beyond(next, 1);
    setPile({ ...next, at: below === at ? beyond(next, -1) : below });
  };
  const drop = useCallback((id: number) => {
    setShaved((n) => n + 1);
    setPile((now) => {
      const left = now.tasks.filter((one) => one.id !== id);
      const up = now.tasks.findIndex((one) => one.id === id) < now.at ? 1 : 0;
      return { tasks: left, at: Math.max(0, Math.min(now.at - up, left.length - 1)), curling: now.curling.filter((one) => one !== id) };
    });
  }, []);
  const reset = () => {
    setPile(START);
    list.current?.focus();
  };
  const press = (event: KeyboardEvent) => {
    // A key held down must not plane away the whole list.
    if (event.repeat && event.key.toLowerCase() === "x") return;
    const act = { j: () => move(1), ArrowDown: () => move(1), k: () => move(-1), ArrowUp: () => move(-1), s: () => change("state", STATES.length), p: () => change("level", LEVELS.length), x: finish }[event.key.length > 1 ? event.key : event.key.toLowerCase()];
    if (!act || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    act();
  };
  useTour(host, [
    [1100, () => move(1)],
    [500, () => move(1)],
    [650, () => change("state", STATES.length)],
    [700, () => change("level", LEVELS.length)],
    [600, () => move(-1)],
    [500, () => move(-1)],
    [500, finish],
  ], 0.25);
  const acts = [
    ["J", "Next", () => move(1)],
    ["K", "Previous", () => move(-1)],
    ["S", "Status", () => change("state", STATES.length)],
    ["P", "Priority", () => change("level", LEVELS.length)],
    ["X", "Finish", finish],
  ] as const;
  return (
    <div ref={host} data-part="demo" id="demo" onKeyDown={press} className="overflow-hidden rounded-(--round) border border-(--line) bg-(--card) shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)]">
      <style href="rabot" precedence="low">{MOVES}</style>
      <div className="grid lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 border-(--line) lg:border-e">
          <p className="flex items-center justify-between gap-4 border-b border-(--line) px-4 py-3 text-[0.9375rem] sm:px-5"><span className="font-semibold">Cycle 14, checkout and cart</span><span className="text-(--soft) tabular-nums" aria-live="polite">{shaved} done</span></p>
          <ul ref={list} role="listbox" aria-label="Tasks in the cycle" tabIndex={0} aria-activedescendant={task && `rabot-${task.id}`} className={join(RING, "-outline-offset-3! min-h-[20.5rem]")}>
            {tasks.map((one, i) => {
              const gone = curling.includes(one.id);
              return (
                <li key={one.id} id={`rabot-${one.id}`} role="option" aria-selected={i === at} onClick={() => !gone && setPile((now) => ({ ...now, at: i }))} className={join("relative grid cursor-pointer grid-cols-[1.25rem_1fr_auto] items-center gap-3 border-b border-(--line) px-4 py-3.5 transition-colors duration-100 sm:grid-cols-[1.25rem_3rem_1fr_auto_3.5rem] sm:px-5", i === at ? "bg-[color-mix(in_oklab,var(--tint)_16%,transparent)]" : "hover:bg-[color-mix(in_oklab,var(--ink)_5%,transparent)]")}>
                  <Level value={one.level} />
                  <span className="text-(--soft) tabular-nums max-sm:hidden">{one.id}</span>
                  <span className={join("min-w-0 truncate transition-opacity duration-200", gone && "opacity-0")}>{one.title}</span>
                  <span className="text-[0.9375rem] text-(--soft)">{STATES[one.state]}</span>
                  <span className="text-[0.9375rem] text-(--soft) max-sm:hidden">{one.who}</span>
                  {gone && <Shaving id={one.id} onFall={drop} />}
                </li>
              );
            })}
            {tasks.length === 0 && <li className="p-8 text-(--soft)">Nothing left to plane. <button type="button" onClick={reset} className={join(RING, "min-h-11 cursor-pointer font-semibold text-(--ink) underline underline-offset-4")}>Put the tasks back</button></li>}
          </ul>
        </div>
        <div className="flex flex-col p-5 sm:p-6">
          {task && (
            <div key={task.id} className="transition-opacity duration-200 starting:opacity-0">
              <p className="text-[0.9375rem] text-(--soft) tabular-nums">Task {task.id}</p>
              <p className="mt-1.5 text-[1.25rem] leading-snug font-semibold">{task.title}</p>
              <p className="mt-3 leading-relaxed text-(--soft)">{task.body}</p>
              <dl className="mt-5 grid grid-cols-[6rem_1fr] gap-y-2 text-[0.9375rem]">
                <dt className="text-(--soft)">Status</dt><dd>{STATES[task.state]}</dd>
                <dt className="text-(--soft)">Priority</dt><dd>{LEVELS[task.level]}</dd>
                <dt className="text-(--soft)">For</dt><dd>{task.who}</dd>
              </dl>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-t border-(--line) p-2">
        {acts.map(([key, label, act]) => (
          <button key={key} type="button" onClick={act} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2 rounded-(--press) px-3 text-[0.9375rem] transition-colors duration-100 hover:bg-[color-mix(in_oklab,var(--ink)_8%,transparent)]")}><Key>{key}</Key>{label}</button>
        ))}
        <p className="ms-auto self-center px-3 text-[0.9375rem] text-(--soft) max-lg:hidden">Click into the list, then leave the mouse alone.</p>
      </div>
    </div>
  );
}

/** The wood grain: nested curves around two knots. A still drawing, barely lighter than the background. */
const Grain = () => (
  <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full fill-none stroke-[#4b3626]">
    {Array.from({ length: 26 }, (_, i) => {
      const bend = 120 * Math.exp(-(((i - 9) / 5) ** 2));
      const dip = 90 * Math.exp(-(((i - 19) / 4) ** 2));
      const y = i * 38 - 20;
      return <path key={i} strokeWidth={i % 4 ? 1 : 2} d={`M-20 ${y} C 260 ${y + 12}, 330 ${y - bend}, 470 ${y - bend * 0.4} S 760 ${y + 26}, 940 ${y + dip} S 1240 ${y - 14}, 1470 ${y + 10}`} />;
    })}
    <ellipse cx="455" cy="330" rx="34" ry="15" strokeWidth="2" />
    <ellipse cx="455" cy="330" rx="14" ry="6" strokeWidth="2" />
  </svg>
);

export function RabotPage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Rabot" links={[["Bench", "#demo"], ["Method", "#fonctions"], ["Pricing", "#tarifs"]]} act={["Open a bench", "#debut"]} />
      <main>
        <section data-part="hero" className="relative -mt-17 px-5 pt-33 pb-(--air) sm:px-8 sm:pt-37 lg:px-12">
          <Grain />
          <div className="relative mx-auto max-w-(--wide)">
            <div className="grid items-end gap-8 lg:grid-cols-[1.5fr_1fr]">
              <h1 className="font-(--title-weight) tracking-[-0.045em] text-[clamp(3rem,8.4vw,6.75rem)] leading-[0.94]">Plane away what sticks out</h1>
              <div className="pb-2">
                <Lead>Rabot tracks the work of a team that ships. Every move is a single key, and a finished task is gone for good.</Lead>
                <p className="mt-6 flex flex-wrap gap-x-6 gap-y-3"><Go href="#debut">Open a bench</Go><Go kind="bare" href="#fonctions">See the method</Go></p>
              </div>
            </div>
            <div className="mt-12"><Bench /></div>
          </div>
        </section>
        <ProofVoice tone="tint" voice={{ text: "Our old list was there so we wouldn’t forget anything. It ran to four hundred lines. This one is there so we finish: it has twelve.", who: "Mahaut Lescure", role: "leads the product team at Tournebroche" }} note="Sample quote: this person and this company are imaginary." />
        <Steps
          title="Four passes, always in the same direction"
          lead="Wood is worked along the grain. So is a two-week cycle."
          items={[
            { title: "Triage", text: "Whatever comes in waits in one inbox. You keep it, merge it or turn it down, with a word of explanation." },
            { title: "Cut", text: "Any task longer than three days gets cut in two. Rabot flags it, you choose where." },
            { title: "Plane", text: "Everyone works through what they picked up. Their code branch updates the status for them." },
            { title: "Ship", text: "The cycle closes on its own. Whatever is left goes back to triage, never into the next cycle unless someone says so." },
          ]}
        />
        <Part name="extra" tone="card" inner="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Title>Your code speaks for you</Title>
            <Lead className="mt-5">Name the branch after the task number. Opening a pull request moves it to review, merging closes it. Nobody spends Friday evening updating the list.</Lead>
          </div>
          <ol className="grid gap-2 font-['Commit_Mono',ui-monospace,monospace] text-[0.9375rem]">
            {[["git switch -c 212-deposit", "In progress"], ["git push", "In progress"], ["Pull request opened", "In review"], ["Merged by Tom", "Done"]].map(([what, state], i) => (
              <li key={what} className="flex flex-wrap items-center justify-between gap-x-4 rounded-[8px] border border-(--line) bg-(--paper) px-4 py-3" style={{ marginInlineStart: `${i * 0.75}rem` }}><span>{what}</span><span className={i === 3 ? "text-(--tint)" : "text-(--soft)"}>{state}</span></li>
            ))}
          </ol>
        </Part>
        <PlanLines
          title="The price of a good tool"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Apprentice", text: "Up to five people and two hundred and fifty open tasks.", prices: ["€0", "€0"] },
            { name: "Workshop", text: "Unlimited tasks, cycles, a link to the code repository.", prices: ["€9 per person", "€90 per person"] },
            { name: "Factory", text: "Several teams, per-project permissions, company single sign-on.", prices: ["€15 per person", "€150 per person"] },
          ]}
          act="Open a bench"
          note="Anyone away for a whole month isn’t counted that month."
        />
        <FaqOpen
          tone="card"
          title="What people ask us"
          items={[
            ["Do you need to know the shortcuts?", "No. Every key has its button, with its name on it. You end up learning them just by seeing them."],
            ["Can we import our list?", "Yes, from a spreadsheet or another tool. Rabot suggests leaving anything nobody has touched in six months in triage."],
            ["What about people who don’t code?", "They have the same list, without the branches. Support and design work in it every day."],
            ["Does it work offline?", "Yes. Your changes are kept on the device and go out as soon as the network is back."],
          ]}
        />
        <EndPoster title="Get to work" act={["Open a bench", "#haut"]} />
      </main>
      <FootLine name="Rabot" links={[["Bench", "#demo"], ["Method", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Rabot, its customers and its prices are imaginary. So are the six tasks on the bench." />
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
