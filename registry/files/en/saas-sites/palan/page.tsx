"use client";

import "@fontsource-variable/saira/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#1f262b",
  card: "#2a333a",
  ink: "#eef7fb",
  soft: "#b4c2ca",
  line: "#46545e",
  tint: "#a9e4ff",
  onTint: "#12181c",
  display: "'Saira Variable', Saira, sans-serif",
  text: "'Saira Variable', Saira, sans-serif",
  dark: true,
  round: 14,
  press: 9,
  weight: 660,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
};

/** What gets hooked on: a result, and where it comes from. */
interface Load {
  big: string;
  small: string;
  paint?: string;
}
/** Four decimals; a very small number keeps its first four digits instead, otherwise a millimeter would come out as zero kilometers. */
const show = (value: number) => new Intl.NumberFormat("en-US", Math.abs(value) > 1e-9 && Math.abs(value) < 0.01 ? { maximumSignificantDigits: 4 } : { maximumFractionDigits: 4 }).format(value);

/** The comma marks decimals in French, thousands in English. */
const COMMA = show(0.5).charAt(1) === "," ? "." : "";
/** A sum is read sign by sign: nothing you type is ever executed. */
function sum(text: string): number {
  const parts = text.replace(/,/g, COMMA).replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/\s/g, "").match(/\d+(?:\.\d+)?|./g) ?? [];
  let at = 0;
  const one = (): number => {
    const part = parts[at++] ?? "";
    if (part !== "(") return /\d/.test(part) ? Number(part) : NaN;
    const inside = add();
    return parts[at++] === ")" ? inside : NaN;
  };
  const power = (): number => {
    if (parts[at] === "-") { at++; return -power(); }
    const base = one();
    if (parts[at] !== "^") return base;
    at++;
    return base ** power();
  };
  const times = (): number => {
    let total = power();
    while (parts[at] === "*" || parts[at] === "/") total = parts[at++] === "*" ? total * power() : total / power();
    return total;
  };
  const add = (): number => {
    let total = times();
    while (parts[at] === "+" || parts[at] === "-") total = parts[at++] === "+" ? total + times() : total - times();
    return total;
  };
  const total = add();
  return at === parts.length ? total : NaN;
}
/** Each unit: its family, what it is worth in that family, and the words people use for it. */
const UNITS: readonly (readonly [string, "length" | "weight" | "volume" | "time", number, string])[] = [
  ["mm", "length", 0.001, "millimeter millimeters"], ["cm", "length", 0.01, "centimeter centimeters"], ["m", "length", 1, "meter meters"], ["km", "length", 1000, "kilometer kilometers kms"],
  ["in", "length", 0.0254, "inch inches"], ["ft", "length", 0.3048, "foot feet"], ["mi", "length", 1609.344, "mile miles"],
  ["g", "weight", 0.001, "gram grams"], ["kg", "weight", 1, "kilo kilos kilogram kilograms kgs"], ["oz", "weight", 0.028349523125, "ounce ounces"], ["lb", "weight", 0.45359237, "pound pounds lbs"],
  ["cl", "volume", 0.01, "centiliter centiliters"], ["l", "volume", 1, "liter liters"],
  ["min", "time", 1, "minute minutes mins"], ["h", "time", 60, "hour hours"], ["day", "time", 1440, "day days"], ["week", "time", 10080, "week weeks"],
];
const unit = (word: string) => UNITS.find(([id, , , names]) => id === word || names.split(" ").includes(word));
/** No capitals, no accents: people type fast, and any way they can. */
const plain = (text: string) => text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** What was typed, if there is something in it to calculate. */
function read(text: string): Load | null {
  const money = /^€\s*|\s*(?:€|euros?)$/;
  const [typed, coin] = [plain(text).replace(money, ""), money.test(plain(text))];
  const load = (value: number, after = ""): Load | null => (Number.isFinite(value) ? { big: coin && !after ? `€${show(value)}` : show(value) + after, small: text.trim() } : null);
  if (/^#(?:[0-9a-f]{3}){1,2}$/.test(typed)) {
    const paint = typed.length === 4 ? typed.replace(/[0-9a-f]/g, "$&$&") : typed;
    return { big: [1, 3, 5].map((i) => parseInt(paint.slice(i, i + 2), 16)).join(" "), small: `${typed} in red, green, blue`, paint };
  }
  // The rules read French and English: once translated, the page still understands its own examples.
  const clock = /^(\d{1,2})\s*[h:]\s*(\d{2})?\s*([+-])\s*(?:(\d+)\s*[h:])?\s*(?:(\d+)\s*(?:min)?)?$/.exec(typed);
  if (clock) {
    const [h, m, sign, dh, dm] = clock.slice(1).map((part, i) => (i === 2 ? (part === "-" ? -1 : 1) : Number(part ?? 0))) as [number, number, number, number, number];
    const total = (((h * 60 + m + sign * (dh * 60 + dm)) % 1440) + 1440) % 1440;
    return { big: `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`, small: text.trim() };
  }
  const share = /^(.+?)\s*%\s*(?:de|of)\s+(.+)$/.exec(typed);
  if (share) return load((sum(share[1] ?? "") * sum(share[2] ?? "")) / 100);
  const turn = /^(.+?)\s*(°?[a-z]+)\s+(?:en|in|to)\s+(°?[a-z]+)$/.exec(typed);
  if (turn) {
    const [much, a = "", b = ""] = [sum(turn[1] ?? ""), turn[2], turn[3]];
    if (a === "°f" && b === "°c") return load(((much - 32) * 5) / 9, " °C");
    if (a === "°c" && b === "°f") return load((much * 9) / 5 + 32, " °F");
    const [from, to] = [unit(a), unit(b)];
    return from && to && from[1] === to[1] ? load((much * from[2]) / to[2], ` ${text.trim().split(/\s+/).at(-1)}`) : null;
  }
  return /[-+*/^×÷x]/.test(typed) ? load(sum(typed)) : null;
}

/** A half-typed request is not a mistake: Palan asks for the rest. */
const NEXT: readonly (readonly [RegExp, string])[] = [[/\d\s*[h:]\s*\d*$/i, ", plus how much?"], [/%$/, " of how much?"], [/\s(?:en|in|to)$/i, " what?"], [/(?:\s(?:de|of)|[-+*/×÷^(])$/i, " how much?"], [/\d\s*°?\p{L}+$/iu, ", in what?"], [/\d\s*€?$/, ", and then?"]];
const missing = (text: string) => {
  if (/[/÷]\s*0$/.test(text)) return "Divide by zero? No rope is long enough.";
  const next = NEXT.find(([ends]) => ends.test(text));
  return next ? text + next[1] : "Palan does not know this load. Try a sum, or clear the line.";
};

/** The pulleys and their rope. It starts at the beam and makes one loop per strand; `gone` is the height already gained. */
function Tackle({ strands, r, top, low, foot, gone, right }: { strands: number; r: number; top: number; low: number; foot: number; gone: number; right: number }) {
  const x = (k: number) => right - 2 * r * k;
  const pairs = Array.from({ length: strands / 2 }, (_, j) => j);
  const rope = `M${right} 0V${low}${pairs.map((j) => `a${r} ${r} 0 0 1 ${-2 * r} 0V${top}a${r} ${r} 0 0 0 ${-2 * r} 0V${j === pairs.length - 1 ? foot : low}`).join("")}`;
  const [highs, lows] = [pairs.map((j) => x(2 * j + 1) - r), pairs.map((j) => x(2 * j) - r)];
  // The further a pulley is from the fixed point, the more rope runs through it: it turns that much faster.
  const wheel = (cx: number, cy: number, turns: number) => (
    <g key={`${cx}-${cy < low}`} transform={`translate(${cx} ${cy}) rotate(${((turns * gone) / r) * 57.3})`}>
      <circle r={r + 5} className="fill-(--ink)" />
      <circle r={r - 8} className="fill-(--paper)" />
      <path d={[0, 60, 120].map((a) => `M${Math.cos(a / 57.3) * (r - 6)} ${Math.sin(a / 57.3) * (r - 6)}L${-Math.cos(a / 57.3) * (r - 6)} ${-Math.sin(a / 57.3) * (r - 6)}`).join("")} className="stroke-(--ink)" strokeWidth="4" />
      <circle r="8" className="fill-(--ink)" />
      <circle r="3" className="fill-(--paper)" />
    </g>
  );
  const mid = (all: number[]) => ((all[0] ?? 0) + (all.at(-1) ?? 0)) / 2;
  return (
    <g className="fill-none [stroke-linecap:round] [stroke-linejoin:round]">
      <path d={`M${mid(highs)} 0L${highs[0]} ${top}H${highs.at(-1)}ZM${mid(lows)} ${low + 58}L${lows[0]} ${low}H${lows.at(-1)}Z`} className="stroke-(--ink)" strokeWidth="11" />
      {highs.map((cx, j) => wheel(cx, top, -(2 * j + 2)))}
      {lows.map((cx, j) => wheel(cx, low, 2 * j + 1))}
      <path d={rope} className="stroke-(--ink)" strokeWidth="9" strokeLinecap="butt" />
      <path d={rope} className="stroke-(--paper)" strokeWidth="4.5" strokeLinecap="butt" strokeDasharray="7 5" />
      <path d={`M${mid(lows)} ${low + 58}v10a15 15 0 11-15 15`} className="stroke-(--ink)" strokeWidth="9" />
    </g>
  );
}

/** The hoist at the top of the page: the crate carries the result, and rises when you confirm. */
function Hoist({ tall, foot, up, load, className }: { tall: number; foot: number; up: number; load: Load; className?: string }) {
  const [r, top, box] = [27, 66, 168];
  const rest = tall - box - 128;
  const gone = up * (rest - top - 104);
  const low = rest - gone;
  const y = low + 122;
  const light = load.paint && parseInt(load.paint.slice(1, 3), 16) * 0.3 + parseInt(load.paint.slice(3, 5), 16) * 0.6 + parseInt(load.paint.slice(5), 16) * 0.1 > 140;
  const write = load.paint ? (light ? "#12181c" : "#fff") : "var(--paper)";
  return (
    <svg viewBox={`0 0 360 ${tall}`} aria-hidden className={className}>
      <path d={`M219 ${low + 96}L118 ${y}M219 ${low + 96}L320 ${y}`} className="stroke-(--ink)" strokeWidth="4" />
      <rect x="105" y={y} width="228" height={box} rx="8" fill={load.paint ?? "var(--ink)"} className="stroke-(--ink)" strokeWidth="6" />
      <path d={`M118 ${y + 13}h16v3h-13v13h-3zM320 ${y + 13}h-16v3h13v13h3zM118 ${y + box - 13}h16v-3h-13v-13h-3zM320 ${y + box - 13}h-16v-3h13v-13h3z`} fill={write} />
      <text x="219" y={y + 92} textAnchor="middle" fill={write} style={{ fontSize: Math.min(76, 330 / Math.max(3, load.big.length)) }} className="font-bold tracking-[-0.04em]">{load.big}</text>
      <text x="219" y={y + 132} textAnchor="middle" fill={write} className="text-[15px]">{load.small.length > 28 ? `${load.small.slice(0, 27)}…` : load.small}</text>
      <Tackle strands={4} r={r} top={top} low={low} foot={foot} gone={gone} right={300} />
    </svg>
  );
}

const TRY = ["12% of 480", "3 feet in cm", "18:30 + 1:45", "(14 + 9) × 3", "72 °F in °C", "#ff8a5c"];
const ORDERS: readonly { name: string; hint: string; word: string }[] = [
  { name: "Window to the left", hint: "Half the screen, to the pixel", word: "Docked" },
  { name: "Paste without formatting", hint: "The words, not their costume", word: "Pasted" },
  { name: "Silence for an hour", hint: "Notifications wait downstairs", word: "Shh" },
  { name: "Find a file", hint: "By its name, or a word inside", word: "Found" },
];
function Launcher({ title }: { title: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(TRY[0] ?? "");
  const [row, setRow] = useState(0);
  const [held, setHeld] = useState<Load | null>(null);
  const [hung, setHung] = useState<Load[]>([]);
  /** The row the arrow keys have just lit: focus stays in the field, so it has to be spoken. */
  const [told, setTold] = useState("");
  const found = read(text);
  const orders = ORDERS.filter(({ name }) => found || plain(name).includes(plain(text))).slice(0, found ? 3 : 4);
  const rows: { name: string; hint: string; load: Load }[] = [
    ...(found ? [{ name: found.big, hint: found.small, load: found }] : []),
    ...orders.map(({ name, hint, word }) => ({ name, hint, load: { big: word, small: name } })),
  ];
  const picked = rows[row] ?? rows[0];
  const up = useGlide(held ? 1 : 0, 1100);
  const load = held ?? picked?.load ?? { big: "…", small: text || "nothing to lift" };
  const write = (next: string) => { setText(next); setRow(0); setHeld(null); setTold(""); };
  const raise = (one = picked?.load) => {
    if (!one) return;
    setHeld(one);
    setHung((all) => [one, ...all.filter(({ small }) => small !== one.small)].slice(0, 3));
  };
  const press = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && rows.length) {
      event.preventDefault();
      const next = (row + step + rows.length) % rows.length;
      setRow(next);
      setHeld(null);
      setTold(`${rows[next]?.name}, ${rows[next]?.hint}`);
    }
    if (event.key === "Enter") { event.preventDefault(); raise(); }
    if (event.key === "Escape") write("");
  };
  useTour(host, [
    [1600, () => raise()],
    [2300, () => write("3 feet")], [350, () => write("3 feet in cm")],
    [1300, () => raise()],
    [2300, () => write("18:30")], [350, () => write("18:30 + 1:45")],
    [1300, () => raise()],
    [2400, () => write("#ff8a5c")],
    [1300, () => raise()],
  ], 0.3);
  return (
    <div ref={host} className="relative mx-auto max-w-(--wide) lg:grid lg:min-h-[47rem] lg:grid-cols-[1fr_262px]">
      <ul aria-label="Already lifted" className="absolute top-0 left-0 z-10 flex gap-3">
        {hung.map((one) => (
          <li key={one.small} className="origin-top transition-[scale,opacity] duration-500 starting:scale-y-0 starting:opacity-0 motion-reduce:transition-none before:mx-auto before:block before:h-5 before:w-0.5 before:bg-(--ink)">
            <button type="button" onClick={() => write(one.small.split(" in red")[0] ?? "")} className={join(RING, "min-h-11 cursor-pointer rounded-[6px] border-2 border-(--ink) px-3 font-semibold tabular-nums")} style={{ background: one.paint ?? "var(--paper)" }}><span className="sr-only">Lift again </span>{one.big}</button>
          </li>
        ))}
      </ul>
      <Hoist tall={752} foot={600} up={up} load={load} className="absolute end-0 top-0 w-[360px] max-lg:hidden" />
      <div data-part="demo" id="demo" className="flex min-w-0 flex-col justify-between gap-6 pt-24">
        {title}
        <div>
          <Hoist tall={540} foot={540} up={up} load={load} className="mx-auto -mb-2 w-60 lg:hidden" />
          <div className="relative overflow-hidden rounded-(--round) bg-(--ink) text-(--paper)">
            <div className="flex items-center gap-3 border-b border-(--paper)/20 pe-3 ps-5 has-[input:focus-visible]:shadow-[inset_0_-3px_0_var(--paper)]">
              <input value={text} onChange={(e) => write(e.currentTarget.value)} onKeyDown={press} aria-label="What do you want to lift?" placeholder="A sum, a unit, a command" autoComplete="off" spellCheck={false} className="h-18 min-w-0 flex-1 bg-transparent text-[clamp(1.25rem,2.6vw,2rem)] font-medium tracking-[-0.02em] outline-none placeholder:text-(--paper)/60" />
              <button type="button" onClick={() => raise()} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) bg-(--paper) px-4 font-semibold text-(--ink) outline-offset-[-5px]!")}>Enter</button>
            </div>
            <ul className="min-h-52 p-2">
              {rows.map(({ name, hint, load: one }, i) => (
                <li key={name}>
                  <button type="button" onClick={() => { setRow(i); raise(one); }} onPointerMove={() => i !== row && !held && setRow(i)} aria-current={i === row} className={join("flex min-h-12 w-full cursor-pointer items-center gap-4 rounded-(--press) px-3 text-start focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-(--paper)", i === row && "bg-(--paper)/16")}>
                    <span className="font-semibold tabular-nums">{name}</span>
                    <span className="min-w-0 flex-1 truncate text-end text-(--paper)/75">{hint}</span>
                  </button>
                </li>
              ))}
              {!rows.length && <li className="px-3 py-4 font-medium">{missing(text.trim())}</li>}
            </ul>
            <p aria-live="polite" className="sr-only">{held ? `Lifted: ${held.big}, ${held.small}` : told}</p>
          </div>
          <p className="mt-3 flex flex-wrap gap-x-5">{TRY.map((one) => <button key={one} type="button" onClick={() => write(one)} className={join(RING, "min-h-11 cursor-pointer rounded-[4px] font-medium underline decoration-(--ink)/40 decoration-2 underline-offset-4 hover:decoration-(--ink)")}>{one}</button>)}</p>
        </div>
      </div>
    </div>
  );
}

/** The principle, to scale: the load is shared between the strands, the rope gets that much longer. */
function Share() {
  const [kilos, setKilos] = useState(240);
  const [strands, setStrands] = useState<"2" | "4" | "6">("4");
  const n = Number(strands);
  return (
    <Part name="extra" inner="grid items-center gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div>
        <Title>A hoist won’t make you stronger, it shares the load</Title>
        <Lead className="mt-6">Each strand of rope takes its share of the weight. You pull less hard, for longer. It is the same with your gestures: seven clicks become one key, the work stays the same.</Lead>
        <div className="mt-10 grid max-w-md gap-6">
          <Dial label="Load" shown={`${kilos}\u00a0kg`} value={kilos} min={20} max={400} step={10} onChange={setKilos} />
          <Choice label="Strands of rope" options={[["2", "2 strands"], ["4", "4 strands"], ["6", "6 strands"]]} value={strands} onChange={setStrands} />
        </div>
        <p aria-live="polite" className="mt-8 text-[clamp(1.5rem,3vw,2.25rem)] leading-tight font-semibold tracking-[-0.03em]">You pull {show(Math.round(kilos / n))} kg and {n} meters of rope to raise it by one meter.</p>
        <p className="mt-3 text-(--soft)">Not counting friction, which always takes its cut.</p>
      </div>
      <svg viewBox="0 0 360 500" aria-hidden className="mx-auto w-full max-w-sm">
        <path d="M0 5H360" className="stroke-(--ink)" strokeWidth="10" />
        <path d="M250 368h52l20 104H230z" className="fill-(--tint)" transform={`translate(${330 - 23 * (n - 1) - 276})`} />
        <text x={330 - 23 * (n - 1)} y="438" textAnchor="middle" className="fill-(--on-tint) text-[30px] font-bold tracking-[-0.03em]">{kilos}</text>
        <Tackle strands={n} r={23} top={74} low={262} foot={400} gone={0} right={330} />
        <path d={`M${330 - 46 * n} 400v26`} className="stroke-(--ink)" strokeWidth="9" />
        <circle cx={330 - 46 * n} cy="444" r="18" className="fill-none stroke-(--tint)" strokeWidth="8" />
        <text x={330 - 46 * n} y="492" textAnchor="middle" className="fill-(--ink) text-[20px] font-semibold">{show(Math.round(kilos / n))}&nbsp;kg</text>
      </svg>
    </Part>
  );
}

const Said = ({ children }: { children: ReactNode }) => <span className="mt-1.5 block font-semibold text-(--ink)">{children}</span>;

export function PalanPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--tint) stroke-[2.6]"><circle cx="12" cy="7.5" r="5" /><path d="M7 7.5V22M17 7.5v7a3.5 3.5 0 11-3.5 3.5" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Palan" mark={mark} links={[["Try it", "#demo"], ["What it lifts", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Install it", "#debut"]} />
      <main>
        <section data-part="hero" style={TONES.tint} className="-mt-17 overflow-hidden px-5 pt-22 pb-10 sm:px-8 lg:px-12">
          <div aria-hidden className="-mx-12 h-5 border-y-[7px] border-(--ink) bg-(--ink)/25" />
          <Launcher title={
            <div>
              <h1 className="text-[clamp(3.6rem,9.4vw,8.25rem)] leading-[0.84] font-bold tracking-[-0.07em]">You type,<br />it lifts</h1>
              <Lead className="mt-6 max-w-[30em]! text-(--ink)!">One key opens Palan, on top of everything else. It calculates, converts, tidies a window, finds a file. Press Enter and up it goes.</Lead>
            </div>
          } />
        </section>
        <Share />
        <Spec
          tone="card"
          title="What it lifts without straining"
          lead="A single line for everything. You write the way you talk, commas and typos included."
          items={[
            { title: "Sums", text: "Four operations, powers, percentages, parentheses.", figure: <Said>14 × 19.90 gives 278.6</Said> },
            { title: "Units", text: "Lengths, weights, volumes, durations, temperatures, currencies at today’s rate.", figure: <Said>26.2 miles in km gives 42.1648</Said> },
            { title: "The clipboard", text: "What you have copied over the past month, searchable. Passwords never stay in it.", figure: <span className="mt-2 flex gap-1.5"><Key>Alt</Key><Key>C</Key></span> },
            { title: "Ready-made phrases", text: "Your address, a polite closing, the number to call when the elevator is stuck.", figure: <Said>“;iban” types all twenty-seven characters</Said> },
            { title: "Your own gestures", text: "A small program becomes a command, with its name and its key. The team is using it by the next day." },
          ]}
        />
        <PlanLines
          title="The price of rope"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Solo", text: "The line, the sums, the windows, a month of clipboard. No account to create.", prices: ["€0", "€0"] },
            { name: "Workshop", text: "Unlimited clipboard, your settings on every machine.", prices: ["€7", "€70"] },
            { name: "Team", text: "Shared commands and phrases, one bill for everyone.", prices: ["€11 per person", "€110 per person"] },
          ]}
          act="Install it"
        />
        <ProofStories
          tone="tint"
          title="Three loads, three floors"
          stories={[
            { who: "Fauvel Architects", before: "Dimensions in feet on the client’s drawings, a calculator on the corner of the desk.", after: "The conversion gets typed in the margin of the drawing. The calculator is now a paperweight." },
            { who: "Radio Garrigue", before: "Eleven windows open at every live show, always the wrong one in front.", after: "One command puts the right four in place, ten seconds before going on air." },
            { who: "Rowan Clinic", before: "The same six sentences, typed forty times a day at the front desk.", after: "Three letters each. The rest of the time goes to the people waiting on their feet." },
          ]}
          note="Sample customers: these companies do not exist."
        />
        <FaqTalk
          tone="card"
          title="Before you pull"
          items={[
            ["Which key opens it?", "Whichever you like. To begin with, Alt and the space bar: they fall right under your thumbs, and hardly anybody uses them."],
            ["What leaves my machine?", "Nothing, except the currency rates, requested once a day. The clipboard history stays encrypted on your disk."],
            ["What does it replace?", "A calculator, a converter, a window manager and half of your bookmarks. Keep the other half, you never know."],
            ["What if I type any old thing?", "It tells you so, and does nothing. A badly hooked load does not go up."],
          ]}
        />
        <EndPoster tone="tint" title="Heave-ho!" act={["Install Palan", "#haut"]} art={<svg viewBox="-100 -100 200 200" aria-hidden className="pointer-events-none absolute -end-24 top-1/2 h-[135%] -translate-y-1/2 fill-none stroke-(--ink) opacity-10 max-md:hidden"><circle r="88" strokeWidth="16" /><path d="M-80 0H80M-40-69L40 69M-40 69L40-69" strokeWidth="12" /><circle r="17" className="fill-(--ink)" /></svg>} />
      </main>
      <FootColumns name="Palan" mark={mark} line="One line on top of everything, and pulleys behind it." links={[["Try it", "#demo"], ["What it lifts", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Palan, its customers and its prices are imaginary. The calculations, conversions and colors at the top are done for real, in your browser; the commands on windows and files are shown, not executed." />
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Three stories, side by side: a name, what was stuck, what changed. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
