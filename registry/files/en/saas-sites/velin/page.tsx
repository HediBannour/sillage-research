"use client";

import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/eb-garamond/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#efe7e6",
  card: "#f8f3f2",
  ink: "#3a1420",
  soft: "#6f4c55",
  line: "#d6c4c4",
  tint: "#7a2f45",
  onTint: "#fff6f4",
  display: "'EB Garamond Variable', Garamond, serif",
  text: "'EB Garamond Variable', Garamond, serif",
  round: 2,
  press: 2,
  weight: 500,
  track: -0.025,
  lead: 1,
  size: 4.25,
};

const LINKS: readonly Way[] = [["Outfits", "#demo"], ["Details", "#fonctions"], ["Sizes", "#formats"], ["Price", "#tarifs"]];

/** The sheet against the light: laid lines, chain lines, formation and a lamp behind. Everything is measured in CSS pixels. */
const PAPER = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uLamp;
uniform float uDpr;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; part *= .5; }
  return sum;
}
void main() {
  vec2 p = gl_FragCoord.xy / uDpr, size = uRes / uDpr;
  // The deckle edge: the pulp has spilled over the frame.
  float edge = 16. + 26. * cloud(vec2(p.x * .011, 3.)) + 5. * noise(vec2(p.x * .17, 9.));
  float sheet = smoothstep(edge - 1., edge + 2., p.y);
  float pulp = cloud(p * vec2(.019, .025)) - .48;
  float hair = noise(p * vec2(.42, .95)) - .5;
  float laid = sin((p.y + 2. * noise(p * vec2(.006, .05))) * 6.2832 / 5.);
  float gap = (abs(fract(p.x / 112.) - .5)) * 112.;
  float chain = exp(-gap * gap / 1.3) - .5 * exp(-gap * gap / 170.);
  vec2 far = p - uLamp * size;
  float reach = clamp(size.x, 520., 1300.);
  float glow = exp(-dot(far, far) / pow(reach * .25, 2.));
  float light = .16 + .5 * exp(-length(far) / (reach * .5)) + .5 * glow;
  light += (.05 * laid + .15 * chain + .5 * pulp + .09 * hair) * (.22 + .85 * light);
  vec3 c = mix(vec3(.82, .73, .73), vec3(.935, .875, .855), smoothstep(.05, .62, light));
  c = mix(c, vec3(.985, .945, .885), smoothstep(.5, 1.05, light));
  c *= 1. - .1 * (1. - smoothstep(edge, edge + 7., p.y));
  vec3 page = vec3(.937, .906, .902) * (1. - .13 * smoothstep(edge - 20., edge, p.y));
  color = vec4(mix(page, c, sheet), 1.);
}`;

type Wire = "jug" | "crown" | "shield" | "grape" | "cross";
const berries = [5, 4, 3, 2, 1].flatMap((many, row) => Array.from({ length: many }, (_, i) => `M${50 - (many - 1) * 6.3 + i * 12.6 - 6} ${43 + row * 10.9}a6 6 0 1012 0a6 6 0 10-12 0`)).join("");
/** The brass wires that used to be sewn onto the paper mold. */
const WIRES: Record<Wire, string> = {
  grape: `${berries}M50 36c0-8-1-13-3-19M33 14c11 5 23 6 36 1M47 25C41 13 27 10 17 19c5 2 6 5 4 10 5-2 9 0 10 6 3-6 9-7 16-10zM47 25c-9-3-17-3-25-1M52 24c8-6 20-5 21 3s-9 8-10 2 9-9 17-4`,
  cross: "M50 8a42 42 0 100 84 42 42 0 000-84zM50 13a37 37 0 100 74 37 37 0 000-74zM29 42v28M25 42h8M25 70h8M41 42v28M59 42v28M37 42h8M55 42h8M37 70h8M55 70h8M41 56h18M50 56V22M43 30h14M77 47c-1-5-11-7-12 0s12 7 12 15-12 9-13 2",
  crown: "M20 74l-8-38 20 15 18-30 18 30 20-15-8 38zM20 80h60M20 88h60M20 74v14M80 74v14M12 30a3 3 0 100 6 3 3 0 000-6zM50 14a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM88 30a3 3 0 100 6 3 3 0 000-6zM50 60l5 7-5 7-5-7zM32 64a3 3 0 100 6 3 3 0 000-6zM68 64a3 3 0 100 6 3 3 0 000-6z",
  shield: "M18 12h64v38c0 23-15 34-32 42-17-8-32-19-32-42zM23 17h54v33c0 19-12 29-27 36-15-7-27-17-27-36zM23 56l27-19 27 19M23 64l27-19 27 19M37 24a5 5 0 100 10 5 5 0 000-10zM63 24a5 5 0 100 10 5 5 0 000-10zM50 62a5 5 0 100 10 5 5 0 000-10z",
  jug: "M36 34h28v6H36zM39 40c-18 14-18 36-3 46h28c15-10 15-32-3-46M34 86h32v6H34zM66 48c16-6 22 20 4 28M36 34c2-6 6-8 14-8s12 2 14 8M50 26V12M44 17h12M33 60h34M33 66h34",
};
function Filigrane({ wire, className, children }: { wire: Wire; className?: string; children?: ReactNode }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={join("overflow-visible fill-none [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={WIRES[wire]} />
      {children}
    </svg>
  );
}

const START = `Supper under the lindens
Saturday, June 19, at eight in the evening
At Odile’s, at the end of Washhouse Lane
We will eat outside, whatever the sky has to say. Bring a chair, a sweater and someone we have not met yet.
8 pm We look for the matches
9 pm The big table, the small stories
11 pm Somebody sings, it can’t be helped`;
/** The plain text, sorted: a title, two short lines, times, the rest. */
function sorted(raw: string) {
  const [title = "Untitled", ...rest] = raw.split("\n").map((line) => line.trim()).filter(Boolean);
  const hours: (readonly [string, string])[] = [];
  const plain: string[] = [];
  for (const line of rest) {
    const found = /^(\d{1,2}(?:\s?h(?:\s?[0-5]\d)?|(?::[0-5]\d)?\s?[ap]m|:[0-5]\d))\s+(.+)$/i.exec(line);
    if (found) hours.push([(found[1] ?? "").trim(), found[2] ?? ""]);
    else plain.push(line);
  }
  const brief = plain.filter((line) => line.length < 48).slice(0, 2);
  return { title, hours, brief, body: plain.filter((line) => !brief.includes(line)).join(" ") };
}
type Words = ReturnType<typeof sorted>;

type Habit = "letter" | "poster" | "program" | "notebook";
interface Cut {
  name: string;
  /** Margins in ninths of the page: top, right, bottom, left. */
  edge: readonly [number, number, number, number];
  /** What sticks out of the block into the right margin, in ninths too. */
  out?: number;
  sheet: string;
  inner: string;
  /** Title, first line, second line, text, times. */
  parts: readonly [string, string, string, string, string];
}
const CUTS: Record<Habit, Cut> = {
  letter: {
    name: "Letter",
    edge: [1, 2, 2, 1],
    sheet: "bg-[#fcf9f5] text-[#3a1420]",
    inner: "content-start [grid-template-areas:'d'_'w'_'t'_'b'_'h']",
    parts: ["mt-[11cqw] text-[5cqw] leading-[1.15]", "text-end text-[3.3cqw] italic", "text-end text-[3.3cqw] italic", "mt-[3.4cqw] indent-[5cqw] text-[3.5cqw] leading-[1.45]", "mt-[3.4cqw] gap-[0.6cqw] text-[3.5cqw]"],
  },
  poster: {
    name: "Poster",
    edge: [0.5, 0.5, 0.5, 0.5],
    sheet: "bg-[#7a2f45] text-[#fff6f4]",
    inner: "grid-cols-[1.15fr_1fr] grid-rows-[1fr_auto_auto] gap-x-[4cqw] [grid-template-areas:'t_t'_'d_w'_'b_h']",
    parts: ["text-[length:var(--fit)] leading-[0.8] font-[800] tracking-[-0.045em]", "border-t-[0.7cqw] pt-[2cqw] text-[6.4cqw] leading-[0.95] font-[700] tracking-[-0.02em]", "border-t-[0.7cqw] pt-[2cqw] text-[4.4cqw] leading-[1.05]", "mt-[4cqw] text-[2.7cqw] leading-[1.3]", "mt-[4cqw] gap-[0.5cqw] text-[2.7cqw] leading-[1.3]"],
  },
  program: {
    name: "Program",
    edge: [1, 1, 1, 1],
    sheet: "bg-[#dce1c3] text-[#3a1420] before:absolute before:inset-[3.4cqw] before:border-[0.7cqw] before:border-current after:absolute after:inset-[5cqw] after:border-[0.25cqw] after:border-current",
    inner: "content-between text-center [grid-template-areas:'d'_'t'_'w'_'h'_'b']",
    parts: ["text-[11.4cqw] leading-[0.92] italic tracking-[-0.03em]", "text-[3.6cqw]", "text-[3.6cqw]", "px-[6cqw] text-[3cqw] leading-[1.35] italic", "gap-[1.8cqw] border-y-[0.25cqw] py-[3.6cqw] text-[3.6cqw] leading-[1.2] [&_b]:block [&_b]:text-[2.9cqw] [&_b]:font-normal [&_b]:italic"],
  },
  notebook: {
    name: "Notebook",
    edge: [1, 2, 2, 1],
    out: 1.7,
    sheet: "bg-[#f3e4df] text-[#3a1420]",
    inner: "grid-cols-[6fr_1.7fr] content-start gap-x-[2.4cqw] [grid-template-areas:'d_d'_'t_t'_'b_h'_'w_w']",
    parts: ["mt-[5cqw] text-[7.4cqw] leading-none tracking-[-0.02em]", "text-[2.9cqw] italic", "mt-[4cqw] text-[2.9cqw] italic", "mt-[5cqw] text-[4.05cqw] leading-[1.32] first-letter:float-start first-letter:pe-[1.2cqw] first-letter:pt-[1.1cqw] first-letter:text-[17cqw] first-letter:leading-[0.68] first-letter:text-[#7a2f45]", "mt-[5cqw] content-start gap-[1.8cqw] text-[2.45cqw] leading-[1.2] italic [&_b]:block"],
  },
};
const HABITS: readonly Habit[] = ["letter", "poster", "program", "notebook"];
const AREAS = ["[grid-area:t]", "[grid-area:d]", "[grid-area:w]", "[grid-area:b] hyphens-auto text-wrap", "[grid-area:h] grid"] as const;

/** A dressed page. Everything is counted as a share of its width: the big one and the small one are the same drawing. */
function Dressing({ habit, words, tall }: { habit: Habit; words: Words; tall: number }) {
  const { edge, out = 0, inner, parts } = CUTS[habit];
  const [top, right, bottom, left] = edge;
  // The size of the poster type: the longest word nearly touches both margins, then it comes down for as long as the title overflows.
  const long = words.title.split(/\s+/);
  let fit = Math.min(30, 88 / (Math.max(3, ...long.map((word) => word.length)) * 0.43));
  const lines = () => long.reduce(([row, used], word) => (used + word.length + 1 > 88 / (fit * 0.43) ? [row + 1, word.length] : [row, used + word.length + 1]) as [number, number], [1, 0] as [number, number])[0];
  while (fit > 6 && lines() * fit * 0.8 > tall * 88 - 40) fit -= 0.5;
  const line = (at: number, text: ReactNode) => text && <div data-m={at} className={join("min-w-0", AREAS[at], parts[at])}>{text}</div>;
  return (
    <div style={{ inset: `${top * 11.111}% ${(right - out) * 11.111}% ${bottom * 11.111}% ${left * 11.111}%`, "--fit": `${fit}cqw` } as CSSProperties} className={join("absolute grid", inner)}>
      {line(1, words.brief[0])}
      {line(0, words.title)}
      {line(2, words.brief[1])}
      {line(3, words.body)}
      {line(4, words.hours.length > 0 && words.hours.map(([hour, what], n) => <p key={n}><b className="font-[600]">{hour}</b> {what}</p>))}
    </div>
  );
}

type Size = "a4" | "grape" | "cross";
const SIZES: Record<Size, readonly [string, number, number]> = { a4: ["A4", 210, 297], grape: ["Raisin quarto", 250, 325], cross: ["Jésus octavo", 190, 280] };

function Fitting() {
  const host = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, readonly [number, number, number]> | null>(null);
  const [raw, setRaw] = useState(START);
  const [habit, setHabit] = useState<Habit>("letter");
  const [size, setSize] = useState<Size>("grape");
  const [traced, setTraced] = useState(false);
  const words = sorted(raw);
  const [, wide, high] = SIZES[size];
  const { edge, sheet: cloth } = CUTS[habit];
  const mm = edge.map((part, i) => Math.round(((i % 2 ? wide : high) / 9) * part));

  const measure = () => {
    const frame = sheet.current?.getBoundingClientRect();
    const all = [...(sheet.current?.querySelectorAll<HTMLElement>("[data-m]") ?? [])];
    return new Map(all.map((el) => {
      const box = el.getBoundingClientRect();
      return [el.dataset.m ?? "", [box.left - (frame?.left ?? 0), box.top - (frame?.top ?? 0), Number.parseFloat(getComputedStyle(el).fontSize)]] as const;
    }));
  };
  const dress = (next: Habit) => {
    before.current = measure();
    setHabit(next);
  };
  // The same words slide from one outfit to the next: each starts from where it was, at the size it had.
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A slide still under way would distort the measurement of where things land.
    sheet.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => el.getAnimations().forEach((one) => one.cancel()));
    const now = measure();
    sheet.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => {
      const from = old.get(el.dataset.m ?? "");
      const to = now.get(el.dataset.m ?? "");
      if (from && to) el.animate([{ transformOrigin: "0 0", transform: `translate(${from[0] - to[0]}px, ${from[1] - to[1]}px) scale(${from[2] / to[2]})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 700, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)" });
    });
  }, [habit]);
  useTour(host, [[1300, () => dress("poster")], [2000, () => dress("program")], [2000, () => dress("notebook")], [1700, () => setTraced(true)], [2400, () => { setTraced(false); dress("letter"); }]], 0.3);

  return (
    <section ref={host} id="demo" data-part="demo" className="scroll-mt-4 px-5 pt-16 pb-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-12 lg:grid-cols-[21rem_1fr] lg:gap-16">
        <div>
          <Title className="text-[3.25rem]!">One text,<br />four outfits</Title>
          <Lead className="mt-5">Write it as it comes, one idea per line. For the rest, pick from the rack.</Lead>
          <label className="mt-8 block text-[1.0625rem] font-semibold">
            Your text, undressed <textarea value={raw} onChange={(e) => setRaw(e.currentTarget.value)} rows={11} maxLength={480} spellCheck={false} className={join(RING, "mt-2 block w-full resize-none border border-(--soft) bg-(--card) p-4 text-[1.0625rem] leading-[1.45] font-normal text-wrap")} />
          </label>
          <Choice label="Page size" options={(["a4", "grape", "cross"] as const).map((key) => [key, SIZES[key][0]] as const)} value={size} onChange={setSize} className="mt-5" item="px-3!" />
          <Flip label="Show the margin lines" on={traced} onChange={setTraced} className="mt-3" />
        </div>
        <div className="grid min-w-0 content-start justify-center gap-6 sm:grid-cols-[minmax(0,36rem)_7rem] sm:gap-9">
          <div>
            <div ref={sheet} style={{ aspectRatio: `${wide} / ${high}` }} className={join("@container relative w-full overflow-hidden shadow-[0_2px_3px_rgb(58_20_32/0.12),0_40px_70px_-40px_rgb(58_20_32/0.6)] transition-[background-color,color] duration-700 motion-reduce:transition-none", cloth)}>
              <Dressing habit={habit} words={words} tall={high / wide} />
              <svg viewBox="0 0 90 90" preserveAspectRatio="none" aria-hidden className={join("absolute inset-0 size-full fill-none stroke-current stroke-1 transition-opacity duration-500 motion-reduce:transition-none", traced ? "opacity-100" : "opacity-0")}>
                <path vectorEffect="non-scaling-stroke" className="opacity-30" d={`${[10, 20, 30, 40, 50, 60, 70, 80].map((at) => `M${at} 0V90M0 ${at}H90`).join("")}M0 0L90 90${edge[1] === edge[3] ? "M90 0L0 90" : ""}`} />
                <rect vectorEffect="non-scaling-stroke" x={edge[3] * 10} y={edge[0] * 10} width={90 - (edge[1] + edge[3]) * 10} height={90 - (edge[0] + edge[2]) * 10} className="stroke-2" />
              </svg>
            </div>
            <p aria-live="polite" className="mt-5 text-[1.0625rem] text-(--soft)">{wide} × {high} mm. Margins: {mm[3]} left, {mm[0]} top, {mm[1]} right, {mm[2]} bottom.</p>
          </div>
          {/* The rack: four real pages, scaled down. */}
          <div role="group" aria-label="Page outfit" className="grid grid-cols-4 content-start gap-3 max-sm:order-first sm:grid-cols-1 sm:gap-4">
            {HABITS.map((key) => (
              <button key={key} type="button" aria-pressed={key === habit} onClick={() => dress(key)} className={join(RING, "group cursor-pointer text-center text-[1.0625rem] max-[24rem]:text-[0.875rem]")}>
                <span aria-hidden style={{ aspectRatio: `${wide} / ${high}` }} className={join("@container relative block w-full overflow-hidden transition-[translate,box-shadow] duration-300 motion-reduce:transition-none", CUTS[key].sheet, key === habit ? "shadow-[0_0_0_2px_var(--paper),0_0_0_4px_var(--ink)]" : "shadow-[0_8px_16px_-10px_rgb(58_20_32/0.6)] group-hover:-translate-y-1")}>
                  <Dressing habit={key} words={words} tall={high / wide} />
                </span>
                <span className={join("mt-2 block", key === habit ? "font-semibold underline underline-offset-4" : "text-(--soft)")}>{CUTS[key].name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const SHEETS: readonly (readonly [Wire, string, string, number, number])[] = [
  ["jug", "pot", "A Pot (jug)", 31, 40],
  ["crown", "couronne", "A Couronne (crown)", 36, 46],
  ["shield", "écu", "An Écu (shield)", 40, 52],
  ["grape", "raisin", "A Raisin (grapes)", 50, 65],
  ["cross", "jésus", "A Jésus (monogram)", 56, 76],
];
/** Number of folds, what the button says, how many times and the trade name. */
const FOLDS = [["0", "Flat", "", "a broadsheet"], ["1", "One fold", "once", "a folio"], ["2", "Two folds", "twice", "a quarto"], ["3", "Three folds", "three times", "an octavo"]] as const;

/** Five French paper sizes, to scale. Hold one up to the lamp, fold it, the page size works itself out. */
function Mill() {
  const [held, setHeld] = useState(3);
  const [folds, setFolds] = useState<(typeof FOLDS)[number][0]>("2");
  const many = Number(folds);
  // You always fold the long side: one more row, then a column, then a row.
  const rows = 2 ** Math.ceil(many / 2);
  const columns = 2 ** Math.floor(many / 2);
  const [, , named = "", wide = 1, high = 1] = SHEETS[held] ?? [];
  const page = [wide / columns, high / rows].sort((a, b) => a - b).map((side) => side.toLocaleString("en-US"));
  const [, , times, trade] = FOLDS[many] ?? FOLDS[0];
  const e = named.startsWith("The") ? "e" : "";
  return (
    <section id="formats" data-part="extra" style={TONES.ink} className="scroll-mt-0 overflow-hidden px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <Title className="max-w-[10.5em]">Paper used to be chosen at the window</Title>
          <Lead>Each mill sewed a brass design onto its paper mold. The design stayed in the sheet. In the end, it gave its name to the size.</Lead>
        </div>
        <div className="@container mt-14">
          <div style={{ "--u": "clamp(2.2px, 0.41cqw, 5px)" } as CSSProperties} className="flex flex-wrap items-end justify-center gap-[clamp(12px,2cqw,28px)]">
            {SHEETS.map(([wire, name, , w, h], i) => (
              <button key={wire} type="button" aria-pressed={i === held} onClick={() => setHeld(i)} className={join(RING, "group cursor-pointer text-[1.0625rem]")}>
                <span aria-hidden style={{ width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})` }} className={join("relative block bg-[#5b2a38] bg-[repeating-linear-gradient(0deg,rgb(255_255_255/0.035)_0_1px,transparent_1px_4px)] transition-[translate,box-shadow] duration-500 motion-reduce:transition-none", i === held ? "-translate-y-2 shadow-[0_0_90px_10px_rgb(255_214_180/0.34)]" : "group-hover:-translate-y-1")}>
                  <span className={join("absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(120_60_50/0.1)_0_1px,transparent_1px_4px),radial-gradient(circle_at_50%_45%,#fffaf0,#f8dfcd_48%,#d9a999)] transition-opacity duration-500 motion-reduce:transition-none", i !== held && "opacity-0")} />
                  <Filigrane wire={wire} className={join("absolute inset-x-[17%] top-1/2 w-[66%] -translate-y-1/2 transition-[stroke] duration-500 motion-reduce:transition-none", i === held ? "stroke-[#fff] stroke-[2] drop-shadow-[0_0_1px_rgb(110_40_30/0.9)]" : "stroke-[#97616f] stroke-[1.4]")} />
                  {i === held && (
                    <span className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
                      {Array.from({ length: rows * columns }, (_, n) => <span key={n} className={join("border-dashed border-[#7a2f45]", n % columns > 0 && "border-s", n >= columns && "border-t", many > 0 && n === 0 && "bg-[#7a2f45]/20")} />)}
                    </span>
                  )}
                </span>
                <span className={join("mt-4 block", i === held ? "font-semibold underline underline-offset-4" : "text-(--soft)")}>{name[0]?.toUpperCase()}{name.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-(--line) pt-7">
          <p aria-live="polite" className="max-w-[26em] text-[clamp(1.375rem,2.4vw,1.875rem)] leading-tight">{named} {many ? `folded${e} ${times}` : `left${e} flat`}: {trade} of {page.join(" × ")} cm, which makes {2 * rows * columns} pages.</p>
          <Choice label="Number of folds" options={FOLDS.map(([key, says]) => [key, says] as const)} value={folds} onChange={setFolds} />
        </div>
      </div>
    </section>
  );
}

const Pair = ({ typed, set }: { typed: ReactNode; set: ReactNode }) => (
  <p className="grid h-28 content-end border-b border-(--ink) pb-3">
    <span className="text-[1.25rem] text-(--soft)">{typed}</span>
    <span className="font-(family-name:--display) text-[3.5rem] leading-none tracking-[-0.02em]">{set}</span>
  </p>
);

export function VelinPage() {
  const host = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const goal = useRef<readonly [number, number] | null>(null);
  const lamp = useRef<[number, number] | null>(null);
  useShader(host, PAPER, ({ gl, uniform, dpr, time, delta }) => {
    const el = host.current;
    const at = mark.current;
    if (!el || !at) return;
    // With nobody to hold it, the lamp goes back behind the watermark and sways there a little.
    const [x, y] = goal.current ?? [(at.offsetLeft + at.offsetWidth * (0.5 + Math.sin(time * 0.4) * 0.1)) / el.offsetWidth, (at.offsetTop + at.offsetHeight * (0.42 + Math.cos(time * 0.3) * 0.06)) / el.offsetHeight];
    const now = (lamp.current ??= [x, y]);
    const ease = 1 - Math.exp(-delta * 5);
    now[0] += (x - now[0]) * ease;
    now[1] += (y - now[1]) * ease;
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform2f(uniform("uLamp"), now[0], 1 - now[1]);
    at.parentElement?.style.setProperty("--lx", `${(now[0] * 100).toFixed(2)}%`);
    at.parentElement?.style.setProperty("--ly", `${(now[1] * 100).toFixed(2)}%`);
  });
  const hold = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    goal.current = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
  };
  const sign = <Filigrane wire="grape" className="size-7 stroke-current stroke-[4.5]" />;

  return (
    <div id="haut" style={{ ...dressed(LOOK), fontSizeAdjust: "0.46" }} className="min-h-svh text-balance">
      {/* The menu is printed on the sheet: in the shade, the secondary color would no longer be readable. */}
      <div className="contents [&_nav>div>a]:text-(--ink)"><NavSplit name="Vélin" mark={sign} links={LINKS} act={["Write", "#debut"]} /></div>
      <main>
        <section data-part="hero" onPointerMove={hold} onPointerLeave={() => { goal.current = null; }} className="relative -mt-20 overflow-hidden bg-[#e6d8d5] px-5 pt-20 pb-24 sm:px-8 lg:px-12">
          <div ref={host} aria-hidden className="absolute inset-0" />
          <div aria-hidden style={{ maskImage: "radial-gradient(circle clamp(15rem, 34vw, 34rem) at var(--lx, 75%) var(--ly, 45%), #000 25%, rgb(0 0 0 / 0.1))" }} className="absolute inset-0">
            <div ref={mark} className="absolute top-[17.5rem] right-0 w-[15rem] sm:top-[5.5rem] sm:right-[4%] sm:w-[min(35vw,33rem)]">
              <Filigrane wire="grape" className="w-full stroke-[#9d7a74] stroke-[1.3] opacity-40 blur-[1.5px]" />
              <Filigrane wire="grape" className="absolute inset-0 w-full stroke-[#fff] stroke-[0.55]">
                <text x="51" y="113" textAnchor="middle" className="text-[10px] tracking-[0.34em] [stroke-width:0.4px]">VÉLIN</text>
              </Filigrane>
            </div>
          </div>
          <div className="pointer-events-none relative mx-auto flex min-h-[min(44rem,calc(100svh-9rem))] max-w-(--wide) flex-col justify-end [&_a]:pointer-events-auto">
            <h1 className="pt-10 text-[clamp(4rem,12vw,11rem)] leading-none font-[500] tracking-[-0.045em]">Pages<br />worth keeping</h1>
            <div className="mt-14 flex flex-wrap items-end justify-between gap-x-16 gap-y-8 max-sm:mt-60">
              <div>
                <p className="max-w-[27em] text-[1.25rem] leading-[1.45]">A letter, a program, a travel notebook. You write. Vélin holds the margins, breaks words in the right place and hands you the outfit that fits.</p>
                <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><Go href="#demo">Dress a text</Go><Go kind="bare" href="#formats" className="decoration-(--ink)/40!">Choose the paper</Go></p>
              </div>
              <p className="max-w-[15em] text-[1.0625rem] leading-snug italic">Move the light behind the sheet: there is a watermark in it.</p>
            </div>
          </div>
        </section>
        <Fitting />
        <ProofVoice tone="card" voice={{ text: "I sent out the minutes of the meeting. Three neighbors framed them. Nobody had ever read them to the end.", who: "Solène Abgrall", role: "volunteer president of the Vieux Séchoir condo board" }} note="Sample neighbor: neither she nor the building exists." />
        <Columns
          title="What takes care of itself"
          items={[
            { title: "Quotation marks curl up", text: "Each one turns to face the right way, all by itself. You type the way you always have.", figure: <Pair typed={<>&quot;Ah!&quot;</>} set="“Ah!”" /> },
            { title: "Figures sit down among the letters", text: "In a sentence, they rise and fall the way letters do. In a table, they snap back to attention.", figure: <Pair typed={<span className="lining-nums">born in 1937</span>} set={<span className="oldstyle-nums">born in 1937</span>} /> },
            { title: "No line ends up alone", text: "The last line of a paragraph never leaves for the next page without company.", figure: <svg viewBox="0 0 200 112" aria-hidden className="h-28 border-b border-(--ink) fill-(--card) stroke-(--ink) stroke-[1.5]"><path d="M8 116V14h62v102M92 116V14h62v102" /><path className="fill-none stroke-(--soft)" d="M18 30h42M18 40h42M18 50h42M18 60h42M18 70h42M18 80h42M102 30h42M102 40h26" /><path className="fill-none stroke-(--tint) stroke-[3]" d="M102 30h42M102 40h26" /></svg> },
          ]}
        />
        <Mill />
        <PlanSingle
          title="One price, no asterisk"
          price="€6"
          per="per month, for all your pages"
          points={["The four outfits, and the ones you tailor yourself", "A PDF the printer will accept: bleed and crop marks", "Three people on the same page", "Your texts leave in Markdown, whenever you like"]}
          act="Write the first page"
          note="Thirty days to try it, no card."
        />
        <FaqLines
          tone="card"
          title="Slipped under the door"
          items={[
            ["Isn’t vellum a kind of skin?", "To begin with, yes: a very fine calfskin, prepared for writing. In the eighteenth century, the French word moved on to a smooth, lineless paper. The sheet at the top of the page does have lines, so it is really a laid paper. We preferred the pretty name to the right word."],
            ["Can I keep my typeface?", "Yes. Vélin checks that it has all its accents, then uses it everywhere. If the œ is missing, it tells you before the wedding."],
            ["Will the printer grumble?", "Less than usual. The file leaves with its fonts, its bleed and its blacks."],
            ["Can several people write at once?", "Up to three. Beyond that, it is no longer a page, it is a meeting."],
          ]}
        />
        <EndQuiet title="The first page is blank. That’s normal." act={["Write something on it", "#demo"]} />
      </main>
      <FootColophon name="Vélin" mark={sign} links={[["Outfits", "#demo"], ["Sizes", "#formats"], ["Price", "#tarifs"]]} note="Demo page, set in EB Garamond. Vélin, its customer and its price are imaginary. The paper sizes and the origin of their names are real, the margins and the folded pages are calculated." />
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

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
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

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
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

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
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

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Creates the scene's own resources. Called again if the context comes back after a loss. The function returned frees them. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Sets the uniforms. Returns true to request the next frame. */
  draw: (frame: GlFrame) => boolean;
  /** `true` at the first frame drawn: the fallback can leave, the canvas has taken its place. `false` if the browser takes the context back, or refuses the shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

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

/** Starts the compilation, without asking whether it worked: the answer would mean waiting. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Mounts a full-frame fragment shader in `host`, which must be positioned.
 * Returns null if WebGL2 is unavailable: the caller keeps its static fallback.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Context lost on the way: `webglcontextrestored` will start everything over.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // An extension dies with its context: ask for it again at every build.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Without this, the browser never gives the context back.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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

/** The moment shown in reduced motion: the scene is already formed there. */
const FROZEN = 6.4;
/** A full-frame shader in `host`. It receives `uRes`, `uTime` and `uPointer`, from 0 to 1 starting at the bottom left corner; `pose` adds its own. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: globalThis.PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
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
