"use client";

import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f0f1f4",
  ink: "#08090c",
  soft: "#565b66",
  line: "#d8dbe1",
  tint: "#0047ff",
  onTint: "#ffffff",
  display: "'Unbounded Variable', Unbounded, sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 28,
  press: 12,
  weight: 600,
  track: -0.045,
  lead: 1.08,
  size: 3.25,
};

interface Money {
  /** Nine letters at most: that is all the room on the board. */
  name: string;
  said: string;
  sign: string;
  /** What one euro is worth. */
  rate: number;
  /** One step of the slider: a hundred yen weigh less than one euro. */
  unit: number;
  /** The bills and coins in circulation, then the smallest one made of paper. */
  cash: readonly number[];
  paper: number;
}
const CENTS = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
const MONEY = {
  EUR: { name: "EURO", said: "to euros", sign: "€", rate: 1, unit: 1, cash: [200, 100, 50, 20, 10, 5, 2, 1, ...CENTS], paper: 5 },
  USD: { name: "US DOLLAR", said: "to dollars", sign: "$", rate: 1.12, unit: 1, cash: [100, 50, 20, 10, 5, 1, 0.25, 0.1, 0.05, 0.01], paper: 1 },
  GBP: { name: "POUND", said: "to pounds", sign: "£", rate: 0.86, unit: 1, cash: [50, 20, 10, 5, 2, 1, ...CENTS], paper: 5 },
  CHF: { name: "FRANC", said: "to Swiss francs", sign: "CHF", rate: 0.94, unit: 1, cash: [1000, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05], paper: 10 },
  JPY: { name: "YEN", said: "to yen", sign: "¥", rate: 165, unit: 100, cash: [10_000, 5_000, 1_000, 500, 100, 50, 10, 5, 1], paper: 1_000 },
  CAD: { name: "CA DOLLAR", said: "to Canadian dollars", sign: "CA$", rate: 1.55, unit: 1, cash: [100, 50, 20, 10, 5, 2, 1, 0.25, 0.1, 0.05], paper: 5 },
  MAD: { name: "DIRHAM", said: "to dirhams", sign: "DH", rate: 10.7, unit: 10, cash: [200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1], paper: 20 },
} satisfies Record<string, Money>;
type Code = keyof typeof MONEY;
const CODES = Object.keys(MONEY) as Code[];
/** The commission: three per thousand, counted apart from the rate. */
const CUT = 0.003;
const cross = (from: Code, to: Code) => MONEY[to].rate / MONEY[from].rate;
const quote = (value: number) => value.toLocaleString("en-US", { minimumSignificantDigits: 4, maximumSignificantDigits: 4 });
const cash = (value: number, code: Code) => `${MONEY[code].sign}${/[A-Z]$/.test(MONEY[code].sign) ? "\u00a0" : ""}${value.toLocaleString("en-US", { minimumFractionDigits: code === "JPY" ? 0 : 2, maximumFractionDigits: code === "JPY" ? 0 : 2 })}`;

// --- The split-flap board ----------------------------------------------------
/** The order of the flaps on their drum: to get from B to A, you have to go all the way around. */
const ROLL = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.";
const LINES = CODES.length + 1;
const rough = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
const lines = (base: Code, narrow: boolean) => [
  `${narrow ? "1" : "FOR 1"} ${MONEY[base].name}`.padEnd(narrow ? 12 : 22),
  ...CODES.map((code) => `${code} ${narrow ? "" : MONEY[code].name.padEnd(10)}${quote(cross(base, code)).padStart(8)}`),
];
/** All the flaps, drawn once in black then in blue: after that, we only cut pieces out of them. */
function engrave(w: number, h: number): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [w * ROLL.length, h * 2];
  const c = sheet.getContext("2d");
  if (!c) return sheet;
  c.font = `600 ${h * 0.78}px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif`;
  c.textAlign = "center";
  [["#30343d", "#22252c", "#15171c", "#1e2127"], ["#2f69ff", "#0f50fb", "#0038c9", "#0043ec"]].forEach((tone, mode) => {
    [...ROLL].forEach((letter, i) => {
      const [x, y, gap] = [i * w, mode * h, w * 0.045];
      const shade = c.createLinearGradient(0, y, 0, y + h);
      tone.forEach((color, at) => shade.addColorStop([0, 0.5, 0.501, 1][at] ?? 0, color));
      c.fillStyle = shade;
      c.beginPath();
      c.roundRect(x + gap, y + gap, w - gap * 2, h - gap * 2, w * 0.1);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillText(letter, x + w / 2, y + h * 0.77, w * 0.86);
      c.fillStyle = "#050608";
      c.fillRect(x, y + h / 2 - h * 0.012, w, h * 0.024);
      c.fillRect(x, y + h * 0.42, w * 0.075, h * 0.16);
      c.fillRect(x + w * 0.925, y + h * 0.42, w * 0.075, h * 0.16);
    });
  });
  return sheet;
}
/** The clack: fourteen milliseconds of fading noise. */
function clacker() {
  const audio = new AudioContext();
  const clack = audio.createBuffer(1, Math.round(audio.sampleRate * 0.014), audio.sampleRate);
  clack.getChannelData(0).forEach((_, i, wave) => { wave[i] = (rough(i + 1) * 2 - 1) * Math.exp((-6 * i) / wave.length); });
  const out = audio.createGain();
  out.gain.value = 0.09;
  out.connect(audio.destination);
  return {
    play(n: number) {
      const one = audio.createBufferSource();
      one.buffer = clack;
      one.playbackRate.value = 0.6 + rough(n) * 0.7;
      one.connect(out);
      one.start();
    },
    stop: () => void audio.close(),
  };
}

function Board({ base, onBase, loud }: { base: Code; onBase: (code: Code) => void; loud: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const cells = useRef<{ at: number; turn: number }[]>([]);
  const sheet = useRef<{ key: string; drawn: HTMLCanvasElement } | null>(null);
  const clack = useRef<ReturnType<typeof clacker> | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // A canvas doesn't wait for its font: we ask for it, then engrave the flaps again.
    let here = true;
    document.fonts.load("600 32px 'Barlow Semi Condensed'").finally(() => here && setReady(true));
    return () => void (here = false);
  }, []);
  useEffect(() => {
    if (!loud) return;
    const sound = clacker();
    clack.current = sound;
    return () => {
      clack.current = null;
      sound.stop();
    };
  }, [loud]);
  useDrawing(host, (c, { width, height, time, delta, still }) => {
    const narrow = width / height < 1.5;
    const cols = narrow ? 12 : 22;
    const [w, h] = [width / cols, height / LINES];
    const [sw, sh] = [Math.ceil(w), Math.ceil(h / 2) * 2];
    const key = `${sw}x${sh}${ready}`;
    if (sheet.current?.key !== key) sheet.current = { key, drawn: engrave(sw, sh) };
    const { drawn } = sheet.current;
    if (cells.current.length !== cols * LINES) cells.current = Array.from({ length: cols * LINES }, () => ({ at: 0, turn: 0 }));
    let falls = 0;
    let busy = false;
    lines(base, narrow).forEach((text, row) => [...text].forEach((letter, col) => {
      const cell = cells.current[row * cols + col];
      if (!cell) return;
      const goal = Math.max(0, ROLL.indexOf(letter));
      if (still) [cell.at, cell.turn] = [goal, 0];
      // A flap already leaning finishes its fall, even if the letter wanted is the one it is leaving.
      else if (cell.at !== goal || cell.turn) {
        cell.turn += delta * (23 + 5 * rough(col * 7 + row));
        if (cell.turn >= 1) {
          cell.at = (cell.at + 1) % ROLL.length;
          cell.turn = cell.at === goal ? 0 : cell.turn % 1;
          falls++;
        }
        busy = true;
      }
      const [x, y, mode] = [col * w, row * h, CODES[row - 1] === base ? sh : 0];
      const half = (sign: number, low: boolean, tall: number) => c.drawImage(drawn, sign * sw, mode + (low ? sh / 2 : 0), sw, sh / 2, x, low ? y + h / 2 : y + h / 2 - tall, w, tall);
      const next = (cell.at + 1) % ROLL.length;
      const lean = Math.cos(cell.turn * Math.PI);
      half(cell.turn ? next : cell.at, false, h / 2);
      half(cell.at, true, h / 2);
      if (cell.turn) half(lean > 0 ? cell.at : next, lean < 0, (Math.abs(lean) * h) / 2);
    }));
    for (let i = 0; i < Math.min(falls, 3); i++) clack.current?.play(time * 60 + i);
    return busy;
  });
  return (
    <fieldset className="relative aspect-[0.98] min-h-[22rem] w-full min-w-0 sm:aspect-[1.96] lg:aspect-auto lg:self-stretch">
      <legend className="sr-only">The currency you give, and what it is worth</legend>
      <div ref={host} aria-hidden className="absolute inset-0" />
      <div className="absolute inset-0 grid" style={{ gridTemplateRows: `repeat(${LINES}, 1fr)` }}>
        <span />
        {CODES.map((code) => (
          <label key={code} className="relative cursor-pointer rounded-[6px] transition-colors duration-150 hover:bg-[#fff]/12 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#fff]">
            <input type="radio" name="comptoir-base" checked={code === base} onChange={() => onBase(code)} className="absolute inset-0 cursor-pointer appearance-none outline-none" />
            <span className="sr-only">Switch {MONEY[code].said}: {quote(cross(base, code))}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A word in flaps, standing still. */
const Flaps = ({ word, className }: { word: string; className?: string }) => (
  <span aria-hidden className={join("flex gap-[0.08em] font-['Barlow_Semi_Condensed','Arial_Narrow',sans-serif] leading-none font-semibold text-[#fff]", className)}>
    {[...word].map((letter, i) => <span key={i} className="flex h-[1.42em] w-[0.98em] items-center justify-center rounded-[0.1em] bg-[linear-gradient(#30343d,#22252c_49%,#000_49%_51%,#15171c_51%,#1e2127)]">{letter}</span>)}
  </span>
);

/** The count in bills and coins: always the largest one first. */
function counted(value: number, code: Code) {
  let rest = Math.round(value * 100);
  return MONEY[code].cash.flatMap((worth) => {
    const many = Math.floor(rest / Math.round(worth * 100));
    rest -= many * Math.round(worth * 100);
    return many ? [{ worth, many }] : [];
  });
}

function Counter() {
  const host = useRef<HTMLElement>(null);
  const [base, setBase] = useState<Code>("EUR");
  const [want, setWant] = useState<Code>("USD");
  const [step, setStep] = useState(250);
  const [loud, setLoud] = useState(false);
  const to = want === base ? (base === "EUR" ? "USD" : "EUR") : want;
  const given = step * MONEY[base].unit;
  // The receipt counts in cents, or in whole yen: redone by hand, it has to add up.
  const unit = to === "JPY" ? 1 : 0.01;
  const worth = Math.round((given * cross(base, to)) / unit);
  const fee = Math.round(worth * CUT);
  // We never hand back less than the smallest coin in circulation.
  const least = Math.round((MONEY[to].cash.at(-1) ?? unit) / unit);
  const paid = Math.floor((worth - fee) / least) * least;
  const back = paid * unit;
  const till = counted(back, to);
  const pieces = till.reduce((sum, { many }) => sum + many, 0);
  useTour(host, [[2800, () => setBase("JPY")], [3400, () => setWant("CHF")], [1500, () => setStep(640)], [2600, () => setBase("GBP")]], 0.3);
  return (
    <section ref={host} data-part="hero" className="px-3 pt-3 pb-10 sm:px-5 sm:pt-5">
      <div id="demo" data-part="demo" className="mx-auto grid max-w-[92rem] grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
        <div className="relative isolate flex flex-col overflow-hidden rounded-(--round) bg-(--tint) p-6 text-(--on-tint) sm:p-9 lg:col-span-5">
          <span key={base} aria-hidden className="absolute -end-[0.08em] -bottom-[0.32em] -z-10 font-(family-name:--display) text-[17rem] leading-none font-black text-[#0039d1] transition-[translate] duration-500 motion-reduce:transition-none sm:text-[24rem] starting:translate-y-full">{MONEY[base].sign.slice(0, 1)}</span>
          <h1 className="font-(family-name:--display) text-[clamp(2.25rem,4.3vw,4rem)] leading-[1.02] font-(--title-weight) tracking-[-0.055em]">Exact change,<br />in any currency</h1>
          <p className="mt-5 max-w-[27em] text-[1.125rem] leading-relaxed">One account, seven currencies. You get paid in yen, you pay in francs, and the exchange happens the moment you say so. Never before.</p>
          <p className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-7"><Go href="#debut" className="bg-[#fff]! text-[#0047ff]!">Open an account</Go><a href="#tour" className={join(RING, "inline-flex min-h-11 items-center rounded-(--press) font-semibold underline decoration-2 underline-offset-6")}>Go around the board</a></p>
        </div>
        <div className="flex items-center rounded-(--round) bg-(--ink) p-3 sm:p-5 lg:col-span-7"><Board base={base} onBase={setBase} loud={loud} /></div>
        <div className="grid content-between gap-4 rounded-(--round) bg-(--card) p-6 sm:p-7 lg:col-span-4">
          <Dial label="You give" shown={cash(given, base)} value={step} min={10} max={1_000} step={10} onChange={setStep} />
          <Choice label="You want" options={CODES.filter((code) => code !== base).map((code) => [code, code] as const)} value={to} onChange={setWant} item="px-3!" />
          <Flip label="Hear the flaps clack" on={loud} onChange={setLoud} />
        </div>
        <div className="flex flex-col rounded-(--round) border border-(--line) p-6 sm:p-7 lg:col-span-5">
          <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.75rem,2.9vw,2.5rem)] leading-tight font-(--title-weight) tracking-[-0.05em] tabular-nums">Here’s {cash(back, to)}</p>
          <ul className="my-auto flex flex-wrap items-end gap-x-6 gap-y-4 pt-6 pb-3">
            {till.map(({ worth, many }) => (
              <li key={worth} aria-label={`${many} times ${worth.toLocaleString("en-US")}`} className={join("flex items-center justify-center font-semibold tabular-nums", worth >= MONEY[to].paper ? "h-11 w-21 rounded-[5px] border-2 border-(--ink) bg-[radial-gradient(circle_at_50%_50%,#dfe7ff_0_34%,#fff_35%)]" : worth >= MONEY[to].paper / 25 ? "size-11 rounded-full border-2 border-(--ink) bg-(--tint) text-[0.9375rem] text-[#fff]" : "size-9.5 rounded-full border-2 border-(--ink) bg-(--ink) text-[0.8125rem] text-[#fff]", many > 5 && "text-[0.8125rem]")} style={{ boxShadow: Array.from({ length: Math.min(many, 5) - 1 }, (_, i) => `${i * 4 + 4}px ${-4 - i * 4}px 0 -2px #fff, ${i * 4 + 4}px ${-4 - i * 4}px 0 0 #08090c`).join() || undefined }}>{many > 5 && `${many}\u00a0×\u00a0`}{worth.toLocaleString("en-US", { minimumFractionDigits: worth % 1 ? 2 : 0 })}</li>
            ))}
          </ul>
          <p className="text-(--soft)">{pieces > 1 ? `${pieces}\u00a0bills and coins: it can’t be done with fewer.` : "One is all it takes."}</p>
        </div>
        <div className="overflow-hidden rounded-(--round) bg-(--ink) px-5 lg:col-span-3">
          <dl className="mx-auto max-w-xs bg-[#fff] px-5 pt-6 pb-8 text-[1rem] [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_bottom/14px_51%_repeat-x,linear-gradient(#000_0_0)_top/100%_calc(100%-7px)_no-repeat]">
            {[["Given", cash(given, base)], ["At the rate of", quote(cross(base, to))], ["Worth", cash(worth * unit, to)], ["Commission, 0.3%", cash(fee * unit, to)], ["Rounding to the coin", cash((worth - fee - paid) * unit, to)]].map(([what, much]) => <div key={what} className="flex justify-between gap-3 border-b border-dashed border-(--line) py-2"><dt className="text-(--soft)">{what}</dt><dd className="text-end tabular-nums">{much}</dd></div>)}
            <div className="flex flex-wrap justify-between gap-x-3 pt-3 font-semibold"><dt>Change due</dt><dd className="text-[1.25rem] tabular-nums">{cash(back, to)}</dd></div>
          </dl>
        </div>
      </div>
      <p className="mx-auto mt-4 max-w-[92rem] text-[0.9375rem] text-(--soft)">Sample rates, frozen for this page. Pick a line on the board to change currency.</p>
    </section>
  );
}

/** Exchanges in a row: each stop takes its commission, and nothing else gets lost. */
function Round() {
  const host = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<readonly Code[]>(["EUR", "GBP", "MAD"]);
  const last = path.at(-1) ?? "EUR";
  const left = 1_000 * (1 - CUT) ** (path.length - 1);
  const spot = (code: Code) => {
    const turn = (CODES.indexOf(code) / CODES.length) * 2 * Math.PI;
    return [50 + 41 * Math.sin(turn), 50 - 41 * Math.cos(turn)] as const;
  };
  const visit = (code: Code) => setPath((old) => (old.at(-1) === code ? old : [...old, code]));
  useTour(host, (["USD", "CHF", "JPY", "CAD", "EUR"] as const).map((code, i) => [i ? 1100 : 900, () => visit(code)] as const));
  return (
    <div ref={host} className="mx-auto w-full max-w-[36rem]">
      <div className="relative aspect-square">
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0">
          <circle cx="50" cy="50" r="41" fill="none" className="stroke-(--line)" strokeWidth=".4" />
          {path.slice(1).map((code, i) => {
            const [[x, y], [u, v]] = [spot(path[i] ?? "EUR"), spot(code)];
            return <path key={i} d={`M${x} ${y}L${u} ${v}`} pathLength="1" fill="none" className="stroke-(--tint) [stroke-dasharray:1] transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none starting:[stroke-dashoffset:1]" strokeWidth=".9" strokeLinecap="round" />;
          })}
        </svg>
        <p aria-live="polite" className="absolute inset-0 m-auto flex h-fit w-[52%] flex-col items-center rounded-(--round) bg-(--paper) px-2 py-4 text-center"><b className="font-(family-name:--display) text-[clamp(1.125rem,5.6vw,1.375rem)] leading-tight sm:text-[clamp(1.375rem,3.2vw,2.25rem)] font-(--title-weight) tracking-[-0.05em] tabular-nums">{cash(left * MONEY[last].rate, last)}</b><span className="mt-1 leading-snug text-(--soft)">{path.length < 2 ? "Pick a currency." : `or ${cash(left, "EUR")}, after ${path.length - 1}\u00a0exchange${path.length > 2 ? "s" : ""}`}</span></p>
        {CODES.map((code) => {
          const [x, y] = spot(code);
          return <button key={code} type="button" aria-label={`${code}, change ${MONEY[code].said}`} aria-current={code === last || undefined} onClick={() => visit(code)} className={join(RING, "absolute flex size-14 -translate-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-(--ink) font-semibold transition-colors duration-200 sm:size-18 sm:text-[1.125rem]", code === last ? "bg-(--tint) text-(--on-tint)" : "bg-(--paper) hover:bg-(--card)")} style={{ left: `${x}%`, top: `${y}%` }}>{code}</button>;
        })}
      </div>
      <p className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1"><Act kind="line" onClick={() => visit("EUR")}>Go home in euros</Act><Act kind="bare" onClick={() => setPath(["EUR"])}>Start over</Act></p>
    </div>
  );
}

export function ComptoirPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><rect x="2" y="1.5" width="20" height="21" rx="4" className="fill-(--ink)" /><path d="M2 12h20" stroke="#fff" strokeWidth="1.5" /><path d="M16 7.5a5.5 5.5 0 100 9" fill="none" stroke="#fff" strokeWidth="2.6" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Comptoir" mark={mark} links={[["The board", "#demo"], ["The loop", "#tour"], ["The account", "#fonctions"], ["Pricing", "#tarifs"]]} act={["Open an account", "#debut"]} />
      <main>
        <Counter />
        <ProofNames say="They pay on one side, get paid on the other" names={["Scottish Wool", "Nori & Sons", "Zellige & Co.", "The Blue Canoe", "Favre Clocks"]} note="Sample customers: these companies do not exist." />
        <Part name="extra" id="tour" tone="card" inner="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <Title>Go all the way around, then count</Title>
            <Lead className="mt-6">Leave with a thousand euros and hop from currency to currency. An honest board doesn’t leak: when you get back, our 0.3% is missing at each stop, and not a cent more.</Lead>
            <Lead className="mt-4">That is how you unmask a counter that rounds its rates in its own favor.</Lead>
          </div>
          <Round />
        </Part>
        <Columns
          title="Behind the counter"
          items={[
            { title: "One address per currency", text: "Your customers pay the way they would pay a neighbor. Nobody says “international transfer.”", figure: <Flaps word="IBAN" className="text-[2.25rem]" /> },
            { title: "A card that chooses", text: "It draws on the local currency. If there isn’t enough, it exchanges just the difference.", figure: <Flaps word="CARD" className="text-[2.25rem]" /> },
            { title: "A price that holds for a month", text: "The rate in your quote is frozen for thirty days. Your customer thinks it over, you sleep.", figure: <Flaps word="QUOTE" className="text-[2.25rem]" /> },
            { title: "A rate that calls you", text: "Name your number. If it comes up, you are told, and nothing is done without you.", figure: <Flaps word="ALERT" className="text-[2.25rem]" /> },
            { title: "Wages without borders", text: "A single list, everyone paid in their own currency, on the same morning.", figure: <Flaps word="WAGES" className="text-[2.25rem]" /> },
            { title: "Books in one language", text: "Every entry keeps the rate of its day. Your accountant reads it all in euros.", figure: <Flaps word="BOOKS" className="text-[2.25rem]" /> },
          ]}
        />
        <PlanLines
          tone="ink"
          title="Three counters"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Walk-in", text: "Two currencies, one card, just to see.", prices: ["€0", "€0"] },
            { name: "House", text: "All seven currencies, ten cards, quotes at a frozen rate.", prices: ["€19", "€190"] },
            { name: "Group", text: "Several companies, payroll, access for your tools.", prices: ["€79", "€790"] },
          ]}
          act="Open an account"
          note="Plus 0.3% per exchange, in all three. A year for the price of ten months."
        />
        <FaqSplit
          title="Before you change money"
          lead="Everything you don’t dare ask when there is a line behind you."
          items={[
            ["Where do the rates come from?", "From the market, at the second of the exchange. Our commission is separate, on the receipt: it is never baked into the rate."],
            ["Should I wait for a better rate?", "We have no idea, and we don’t give advice. We post the rates, you decide."],
            ["What about weekends?", "The currency market is closed. We show Friday’s last rate, with its time."],
            ["Do you really hand out bills?", "No, it is a drawing. But the count is right, with the most common bills and coins and as few of them as possible."],
          ]}
        />
        <EndBand title="The counter is open" lead="An account in ten minutes, the first exchange right after." act={["Open an account", "#haut"]} second={["Back to the board", "#demo"]} art={<Flaps word="WELCOME" className="mt-12 text-[clamp(1.875rem,9.4vw,7.25rem)]" />} />
      </main>
      <FootGiant name="Comptoir" letter={0.8} links={[["The board", "#demo"], ["The loop", "#tour"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Comptoir, its customers and its prices are imaginary, no money is exchanged, and the rates are frozen examples. The cross rates, the commission and the change are really calculated, with the common bills and coins of each country." />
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

/** Folder tabs: the action's one sticks out. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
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
