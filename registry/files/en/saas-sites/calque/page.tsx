"use client";

import "@fontsource-variable/gabarito/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eceef1",
  card: "#ffffff",
  ink: "#15181e",
  soft: "#4d5563",
  line: "#cdd2d9",
  tint: "#15181e",
  onTint: "#ffffff",
  display: "'Gabarito Variable', Gabarito, sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 20,
  press: 999,
  weight: 800,
  track: -0.035,
  lead: 0.98,
  size: 3.75,
};

/** Three inks, as at the print shop. Every other color on the page comes from crossing them. */
const INKS = { cyan: "#38c6f4", pink: "#ff69a8", yellow: "#ffd91f" } as const;
type Ink = keyof typeof INKS;
const NAMES: Record<Ink, string> = { cyan: "cyan", pink: "pink", yellow: "yellow" };
const ALL = Object.keys(INKS) as Ink[];
/** One sheet over another: each lets through only its share of the light. */
const through = (a: string, b: string) =>
  `#${[1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * parseInt(b.slice(i, i + 2), 16)) / 255).toString(16).padStart(2, "0")).join("")}`;

const FORMS = {
  disc: { borderRadius: "50%" },
  bowl: { borderRadius: "0 0 50% 50% / 0 0 100% 100%" },
  wing: { borderRadius: "100% 0 0 0" },
  tail: { borderRadius: "0 0 100% 0" },
  beak: { clipPath: "polygon(100% 0, 100% 100%, 0 50%)" },
  twig: { borderRadius: 99 },
} satisfies Record<string, CSSProperties>;
interface Sheet {
  id: string;
  name: string;
  ink: Ink;
  form: keyof typeof FORMS;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** The finished bird, on a canvas 1440 units wide. */
const BIRD: [Sheet, ...Sheet[]] = [
  { id: "sun", name: "Sun", ink: "yellow", form: "disc", x: 1060, y: 86, w: 340, h: 340 },
  { id: "branch", name: "Branch", ink: "cyan", form: "twig", x: 600, y: 648, w: 900, h: 30 },
  { id: "body", name: "Body", ink: "pink", form: "bowl", x: 760, y: 370, w: 560, h: 280 },
  { id: "head", name: "Head", ink: "cyan", form: "disc", x: 746, y: 206, w: 220, h: 220 },
  { id: "beak", name: "Beak", ink: "yellow", form: "beak", x: 634, y: 262, w: 140, h: 96 },
  { id: "wing", name: "Wing", ink: "cyan", form: "wing", x: 930, y: 210, w: 300, h: 300 },
  { id: "tail", name: "Tail", ink: "yellow", form: "tail", x: 1230, y: 370, w: 190, h: 190 },
];
const inked = (all: Sheet[], id: string, part: Partial<Sheet>) => all.map((one) => (one.id === id ? { ...one, ...part } : one));
/** At the start, the wing and the sun are not in place yet, and the tail has the wrong ink. */
const START = inked(inked(inked(BIRD, "wing", { x: 1000, y: 84 }), "sun", { x: 1010, y: 30 }), "tail", { ink: "pink" });

type Axis = "x" | "y";
/** The three lines of a sheet along an axis: one edge, the middle, the other edge. */
const edges = (s: Sheet, axis: Axis) => (axis === "x" ? [s.x, s.x + s.w / 2, s.x + s.w] : [s.y, s.y + s.h / 2, s.y + s.h]);
/** The line of another sheet closest to a line of this one. */
function nearest(held: Sheet, all: Sheet[], axis: Axis) {
  let best = { gap: Infinity, at: 0, to: held };
  for (const to of all) if (to.id !== held.id) for (const mine of edges(held, axis)) for (const at of edges(to, axis)) if (Math.abs(at - mine) < Math.abs(best.gap)) best = { gap: at - mine, at, to };
  return best;
}
/** `--u` is the canvas unit in pixels, `--dx` and `--dy` the framing: on a phone, we move in closer to the bird. */
const spot = (x: number, y: number) => `calc((${x} + var(--dx)) * var(--u)) calc((${y} + var(--dy)) * var(--u))`;
const placed = ({ x, y, w, h }: Sheet): CSSProperties => ({ translate: spot(x, y), width: `calc(${w} * var(--u))`, height: `calc(${h} * var(--u))` });
/** A sheet thinner than a finger can be grabbed a little above and a little below. */
const grip = ({ h }: Sheet): CSSProperties => { const more = `max(0px, (28px - ${h} * var(--u)) / 2)`; return { paddingBlock: more, marginBlock: `calc(-1 * ${more})` }; };
const GLIDE = "transition-[translate,background-color] duration-700 ease-[cubic-bezier(0.5,0,0.1,1)] motion-reduce:transition-none";

const Eye = () => <span className="absolute top-[34%] left-[27%] size-[13%] rounded-full bg-(--ink)" />;
/** The same bird, just to look at: the history and the end of the page use it. */
const Bird = ({ sheets, className }: { sheets: Sheet[]; className?: string }) => (
  <span aria-hidden className={join("@container relative isolate block aspect-[84/62] overflow-hidden", className)}>
    <span className="absolute inset-0 [--dx:-610] [--dy:-70] [--u:calc(100cqw/840)]">
      {sheets.map((s) => <span key={s.id} className="absolute top-0 left-0 mix-blend-multiply" style={{ ...placed(s), ...FORMS[s.form], background: INKS[s.ink] }}>{s.id === "head" && <Eye />}</span>)}
    </span>
  </span>
);

const MATES = { ines: ["Inès", INKS.pink], tom: ["Tom", INKS.yellow], oumar: ["Oumar", INKS.cyan] } as const;
type Mate = keyof typeof MATES;
type Pointers = Record<Mate, readonly [number, number]>;
/** Where the three pointers stand before their move, and after. */
const [BEFORE, AFTER]: readonly [Pointers, Pointers] = [
  { ines: [1080, 270], tom: [1250, 590], oumar: [1150, 134] },
  { ines: [1010, 396], tom: [1262, 480], oumar: [1200, 190] },
];

/** The canvas. You drag a sheet, it snaps to its neighbors; the others work alongside. */
function Table() {
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ px: number; py: number; x: number; y: number; unit: number } | null>(null);
  // Without motion, the demo does not play: the bird is shown finished.
  const calm = useReducedMotion(host);
  const [own, setOwn] = useState<Sheet[] | null>(null);
  const [gone, setGone] = useState<readonly Mate[]>([]);
  const first = calm ? BIRD : START;
  const sheets = own ?? first;
  const setSheets = (next: (all: Sheet[]) => Sheet[]) => setOwn((all) => next(all ?? first));
  const [picked, setPicked] = useState("wing");
  const [who, setWho] = useState<Mate | "you">("ines");
  const [busy, setBusy] = useState(false);
  const [clear, setClear] = useState(true);
  const sheet = sheets.find((one) => one.id === picked) ?? BIRD[0];
  const rules = (["x", "y"] as const).map((axis) => ({ axis, ...nearest(sheet, sheets, axis) })).filter(({ gap }) => busy && Math.abs(gap) < 0.6);
  const change = (id: string, part: Partial<Sheet>) => setSheets((all) => inked(all, id, part));
  /** Lays down a sheet; within `near` units of a neighbor, it snaps into line. */
  const place = (id: string, x: number, y: number, near = 0) =>
    setSheets((all) =>
      all.map((one) => {
        if (one.id !== id) return one;
        const next = { ...one, x: Math.max(-60, Math.min(1400, x)), y: Math.max(0, Math.min(740, y)) };
        for (const axis of ["x", "y"] as const) {
          const { gap } = nearest(next, all, axis);
          if (Math.abs(gap) <= near) next[axis] += gap;
        }
        return next;
      }),
    );
  const take = (id: string) => {
    setPicked(id);
    setWho("you");
    setBusy(true);
  };
  const grab = (s: Sheet) => (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { px: event.clientX, py: event.clientY, x: s.x, y: s.y, unit: event.currentTarget.getBoundingClientRect().width / s.w };
    take(s.id);
  };
  const drag = (s: Sheet) => (event: PointerEvent) => {
    const from = held.current;
    if (from) place(s.id, from.x + (event.clientX - from.px) / from.unit, from.y + (event.clientY - from.py) / from.unit, 10);
  };
  const drop = () => {
    held.current = null;
    setBusy(false);
  };
  const nudge = (s: Sheet) => (event: KeyboardEvent) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!way) return;
    event.preventDefault();
    const far = event.shiftKey ? 40 : 8;
    take(s.id);
    place(s.id, s.x + (way[0] ?? 0) * far, s.y + (way[1] ?? 0) * far, 3);
  };
  /** Someone else takes a sheet: their cursor and the sheet move off together. */
  const mate = (name: Mate, id: string) => {
    setWho(name);
    setPicked(id);
    setGone((all) => [...all, name]);
  };
  const moved = (name: Mate, id: string, x: number, y: number) => () => {
    mate(name, id);
    setBusy(true);
    place(id, x, y);
  };
  useTour(host, [
    [900, moved("ines", "wing", 930, 210)],
    [1500, () => { setBusy(false); mate("tom", "tail"); }],
    [800, () => change("tail", { ink: "yellow" })],
    [900, moved("oumar", "sun", 1060, 86)],
    [1700, () => setBusy(false)],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="lg:pointer-events-none lg:absolute lg:inset-0">
      <div className="relative h-[calc(640*var(--u))] max-lg:mt-7 lg:absolute lg:inset-0 lg:h-auto">
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-label={`${s.name}, ${NAMES[s.ink]} sheet. The arrow keys move it.`}
            aria-pressed={s.id === picked}
            onFocus={() => setPicked(s.id)}
            onPointerDown={grab(s)}
            onPointerMove={drag(s)}
            onPointerUp={drop}
            onPointerCancel={drop}
            onKeyDown={nudge(s)}
            onKeyUp={() => setBusy(false)}
            style={{ ...placed(s), ...FORMS[s.form], ...grip(s), backgroundColor: INKS[s.ink] }}
            className={join("pointer-events-auto absolute top-0 left-0 box-content cursor-grab touch-none bg-clip-content outline-offset-4 outline-(--ink) focus-visible:outline-3 active:cursor-grabbing", clear ? "mix-blend-multiply" : "mix-blend-normal", (who !== "you" || s.id !== picked) && GLIDE)}
          >
            {s.id === "head" && <Eye />}
          </button>
        ))}
        <div aria-hidden className="pointer-events-none">
          {rules.map(({ axis, at, to }) => {
            const [from, end] = axis === "x" ? [Math.min(sheet.y, to.y), Math.max(sheet.y + sheet.h, to.y + to.h)] : [Math.min(sheet.x, to.x), Math.max(sheet.x + sheet.w, to.x + to.w)];
            const long = `calc(${end - from + 60} * var(--u))`;
            return <span key={axis} className="absolute top-0 left-0 bg-[#e4003a]" style={axis === "x" ? { translate: spot(at, from - 30), width: 1.5, height: long } : { translate: spot(from - 30, at), width: long, height: 1.5 }} />;
          })}
          <span className={join("absolute top-0 left-0 border-2 border-(--ink)", who !== "you" && GLIDE)} style={placed(sheet)}>
            {["-top-1.5 -left-1.5", "-top-1.5 -right-1.5", "-bottom-1.5 -left-1.5", "-right-1.5 -bottom-1.5"].map((corner) => <span key={corner} className={join("absolute size-2.5 border-2 border-(--ink) bg-[#fff]", corner)} />)}
            <span className="absolute -bottom-9 left-1/2 -translate-x-1/2 rounded-full bg-(--ink) px-2.5 py-0.5 text-[0.875rem] whitespace-nowrap text-[#fff] tabular-nums">{Math.round(sheet.x)}, {Math.round(sheet.y)}</span>
          </span>
          {(Object.keys(MATES) as Mate[]).map((name) => (
            <span key={name} className={join("absolute top-0 left-0 z-10 flex items-start", GLIDE)} style={{ translate: spot(...(calm || gone.includes(name) ? AFTER : BEFORE)[name]) }}>
              <svg viewBox="0 0 24 24" className="size-6 fill-(--ink) stroke-[#fff] stroke-2 [stroke-linejoin:round]"><path d="M3 2l17 9.5-7.2 1.9L9.5 20z" /></svg>
              <span className="mt-4 -ms-1 rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold" style={{ background: MATES[name][1] }}>{MATES[name][0]}</span>
            </span>
          ))}
        </div>
      </div>
      <div onPointerDown={() => setBusy(false)} onKeyDown={() => setBusy(false)} className="pointer-events-auto relative z-10 mx-5 mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-[24px] bg-(--card) px-5 py-1.5 shadow-[0_16px_40px_-20px_rgb(21_24_30/0.55)] sm:mx-8 lg:absolute lg:end-12 lg:bottom-6 lg:mx-0 lg:rounded-full">
        <p className="min-w-18 font-semibold">{sheet.name}</p>
        <fieldset className="flex">
          <legend className="sr-only">Ink of the selected sheet</legend>
          {ALL.map((ink) => (
            <label key={ink} className="relative flex size-11 cursor-pointer items-center justify-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ink)">
              <input type="radio" name="calque-encre" checked={sheet.ink === ink} onChange={() => { change(picked, { ink }); setWho("you"); }} aria-label={NAMES[ink]} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" />
              <span className={join("size-6 rounded-full", sheet.ink === ink && "ring-2 ring-(--ink) ring-offset-3 ring-offset-(--card)")} style={{ background: INKS[ink] }} />
            </label>
          ))}
        </fieldset>
        <Flip label="See through" on={clear} onChange={setClear} className="w-44!" />
        <button type="button" onClick={() => { setOwn(BIRD); setBusy(false); }} className={join(RING, "min-h-11 cursor-pointer rounded-full text-[0.9375rem] underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)")}>Put it all back</button>
        <p aria-live="polite" className="sr-only">{rules[0] && `${sheet.name} sheet aligned with ${rules[0].to.name}`}</p>
      </div>
    </div>
  );
}

/** A checked cloth: the same inks in warp and weft, and one color per crossing. */
function Madras() {
  const [wide, setWide] = useState<Record<Ink, number>>({ cyan: 104, pink: 58, yellow: 26 });
  const stripes = (turn: string) => {
    let at = 0;
    const stops = ALL.flatMap((ink) => {
      const [from, to] = [at, at + wide[ink]];
      at = to + 34;
      return [`${INKS[ink]} ${from}px ${to}px`, `#fff ${to}px ${at}px`];
    });
    return `repeating-linear-gradient(${turn}, ${stops.join(", ")})`;
  };
  const crossings = [...ALL.map((a) => [NAMES[a], INKS[a]] as const), ...ALL.flatMap((a, i) => ALL.slice(i).map((b) => [a === b ? `${NAMES[a]} twice` : `${NAMES[a]} and ${NAMES[b]}`, through(INKS[a], INKS[b])] as const))];
  return (
    <section data-part="extra" className="px-5 py-(--air) sm:px-8 lg:px-12" style={{ background: `${stripes("90deg")}, ${stripes("0deg")}`, backgroundBlendMode: "multiply" }}>
      <div className="mx-auto max-w-(--wide)">
        <div className="max-w-xl rounded-(--round) bg-(--card) p-7 sm:p-10">
          <Title>Three threads, nine colors</Title>
          <Lead className="mt-5">Calque doesn’t mix pigments, it stacks sheets. Each one holds back its share of the light, and multiplication does the rest, as it does on real paper.</Lead>
          <div className="mt-6 grid gap-x-6 sm:grid-cols-3">{ALL.map((ink) => <Dial key={ink} label={`The ${NAMES[ink]} thread`} shown={`${wide[ink]}\u00a0px`} value={wide[ink]} min={8} max={160} step={2} onChange={(value) => setWide((all) => ({ ...all, [ink]: value }))} />)}</div>
          <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {crossings.map(([what, hex]) => <li key={what} className="flex items-center gap-3"><span aria-hidden className="size-7 rounded-[8px]" style={{ background: hex }} /><span className="first-letter:uppercase">{what}</span><span className="ms-auto text-(--soft) tabular-nums">{hex}</span></li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

const WEEK = [["Monday", 2], ["Tuesday", 3], ["Wednesday", 5], ["Thursday", 6], ["Friday", 7]] as const;
const History = () => (
  <ol className="grid grid-cols-3 gap-3 sm:grid-cols-5">
    {WEEK.map(([day, many]) => <li key={day} className={join("min-w-0", (many === 5 || many === 6) && "max-sm:hidden")}><Bird sheets={BIRD.slice(0, many)} className="rounded-[12px] bg-(--paper)" /><p className={join("mt-2 text-[0.9375rem]", day === "Tuesday" ? "font-semibold" : "text-(--soft)")}>{day}</p></li>)}
  </ol>
);
const Remark = () => (
  <div aria-hidden className="relative h-44 overflow-hidden rounded-[12px] bg-(--paper)">
    <span className="absolute -right-14 -bottom-16 size-52 rounded-full" style={{ background: INKS.cyan }} />
    <span className="absolute right-28 bottom-10 h-16 w-24 mix-blend-multiply" style={{ background: INKS.yellow, ...FORMS.beak }} />
    <p className="absolute top-4 left-4 max-w-44 rounded-[14px] rounded-br-[2px] bg-(--ink) px-3.5 py-2.5 text-[0.9375rem] leading-snug text-[#fff]">A bit shorter? That’s a toucan.</p>
  </div>
);
const Recipe = () => (
  <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr]">
    <span aria-hidden className="size-36 max-sm:hidden" style={{ background: INKS.cyan, ...FORMS.wing }} />
    <pre tabIndex={0} role="region" aria-label="The code for the wing" className={join(RING, "overflow-x-auto rounded-[12px] bg-(--ink) p-4 font-['Commit_Mono',ui-monospace,monospace] text-[0.875rem] leading-relaxed text-[#fff]")}>{`.wing {\n  background: ${INKS.cyan};\n  border-radius: ${FORMS.wing.borderRadius};\n  mix-blend-mode: multiply;\n}`}</pre>
  </div>
);

export function CalquePage() {
  const mark = (
    <svg viewBox="0 0 24 24" aria-hidden className="isolate size-7">
      <circle cx="9" cy="9" r="7" fill={INKS.cyan} />
      <circle cx="15" cy="9" r="7" fill={INKS.pink} className="mix-blend-multiply" />
      <circle cx="12" cy="15" r="7" fill={INKS.yellow} className="mix-blend-multiply" />
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Calque" mark={mark} links={[["The canvas", "#demo"], ["The workshop", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Open a canvas", "#debut"]} />
      <main>
        <section data-part="hero" className="@container relative isolate -mt-17 overflow-hidden bg-(--paper) bg-[radial-gradient(circle,#b4bcc8_1px,transparent_1.5px)] bg-size-[24px_24px] pt-17 max-lg:pb-8">
          <div className="relative [--dx:-616] [--dy:-70] [--u:calc(100cqw/828)] lg:h-[calc(790*var(--u))] lg:[--dx:0] lg:[--dy:-40] lg:[--u:calc(100cqw/1440)]">
            <div className="px-5 pt-8 sm:px-8 lg:absolute lg:start-[calc(64*var(--u))] lg:top-[calc(52*var(--u))] lg:p-0">
              <h1 className="text-[clamp(3.25rem,15cqw,7rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em] lg:text-[length:calc(120*var(--u))]">Draw<br />over each<br />other’s<br />shoulders</h1>
              <Lead className="mt-6 max-w-[27em]! text-(--ink)!">Calque is a canvas you share. Everyone lays down their own sheet, everyone sees through it, and nobody erases their neighbor.</Lead>
              <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Open a canvas</Go><Go kind="bare" href="#fonctions">See what it can do</Go></p>
            </div>
            <Table />
          </div>
        </section>
        <ProofNames tone="card" say="Already overlapping" names={["Vesta Press", "Tangerine Studio", "Washhouse Theater", "Maison Okoro", "Cliffside Radio"]} note="Sample teams: these companies do not exist." />
        <Bento
          title="What paper could do, and what it couldn’t"
          spans={["md:col-span-6", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Go back to Tuesday without losing Friday", text: "Every day keeps its whole canvas. Reopen the one you want, pick up a sheet there and lay it on today’s.", figure: <History /> },
            { title: "Comments stick to the shape", text: "The note follows the sheet when it moves. Once resolved, it disappears.", figure: <Remark /> },
            { title: "The sheet goes into the site as is", text: "What you draw is already CSS. Whoever codes it copies it, with no ruler held up to the screen.", figure: <Recipe /> },
          ]}
        />
        <Madras />
        <PlanTable
          title="You pay to draw, never to look"
          heads={[{ name: "Sheet", price: "€0" }, { name: "Pad", price: "€12" }, { name: "Studio", price: "€28" }]}
          rows={[
            { label: "Price terms", cells: ["Forever", "Per month, per person who draws", "Per month, per person who draws"] },
            { label: "Open canvases", cells: ["Three", "Unlimited", "Unlimited"] },
            { label: "Viewers and comments", cells: ["Yes", "Yes", "Yes"] },
            { label: "Canvas history", cells: ["Seven days", "One year", "Since day one"] },
            { label: "Shapes and inks shared by the team", cells: ["No", "Yes", "Yes"] },
            { label: "Company single sign-on", cells: ["No", "No", "Yes"] },
          ]}
          act="Open a canvas"
        />
        <FaqTalk
          tone="card"
          title="Across the table"
          items={[
            ["What if two people grab the same sheet?", "The first one holds it, name tag showing. The moment they let go, the sheet is free. Nobody draws behind anybody’s back."],
            ["Do I need to install anything?", "A browser will do. There is an app too, for people who already have forty tabs open."],
            ["Can we bring in our old files?", "An SVG or a PDF opens as is, layer by layer. For the rest, a converter does its best and tells you what it didn’t understand."],
            ["Who owns the drawings?", "You do. No model is trained on them, and a full export takes a single button, even after your subscription ends."],
          ]}
        />
        <EndCard title="Lay down the first sheet" lead="It’s transparent: you won’t be in anyone’s way." act={["Open a canvas", "#haut"]} art={<Bird sheets={BIRD} className="mx-auto mb-6 w-72" />} />
      </main>
      <FootLine name="Calque" mark={mark} links={[["The canvas", "#demo"], ["The workshop", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Calque, its customers and its prices are imaginary; Inès, Tom and Oumar follow a script. The snapping of the sheets and the nine colors, though, are computed in your browser." />
    </div>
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
    let finger: globalThis.PointerEvent | null = null;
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
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
    const hover = (event: globalThis.PointerEvent) => {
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
