"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffd1e3",
  card: "#ffe6ef",
  ink: "#1a0a12",
  soft: "#6b3f52",
  line: "#f0aac6",
  tint: "#1a0a12",
  onTint: "#ffd1e3",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 22,
  press: 22,
  weight: 700,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
  wide: 84,
};

// --- What the lamp has read --------------------------------------------------
interface Sheet {
  name: string;
  text: string;
}
const SHELF: readonly Sheet[] = [
  { name: "Repairs", text: "Broken handle, bent rib, torn canopy: we repair all our umbrellas, for life. Allow ten days." },
  { name: "Delivery", text: "We deliver in France in two days, in Belgium and Switzerland in four. Shipping is free from €60." },
  { name: "Returns", text: "You have thirty days to return or exchange an umbrella, even if it has seen the rain. We refund you right away." },
  { name: "Payment", text: "You pay by card, by bank transfer or in three installments at no extra cost. The invoice arrives by email." },
  { name: "Hours", text: "The workshop is open Tuesday to Saturday. We open at 10\u00a0am, we close at 6:30\u00a0pm. Come without an appointment." },
];
const WEDDING = "Do you make parasols for a wedding?";
const LEARNT: Sheet = { name: "Weddings", text: "We make wedding parasols to order, from ten to two hundred, in white or in pink. Allow six weeks." };
const ASKS = ["The handle of my umbrella is broken", "Do you deliver to Switzerland?", "Can I return an umbrella that got wet?", WEDDING] as const;
/** Below this, the lamp keeps quiet. */
const ENOUGH = 0.15;

const HOLLOW = new Set("the and for with within without from into about our iou iour iours are was were has have had can could will would should does did doing make makes made get gets got that this these those what which who whose when where whi how all ani some more most than then there here too veri just also not but out please thanks thank hello want need".split(" "));
/** The first four letters are enough to match “deliver” with “delivery”. */
const roots = (text: string) => (text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/y/g, "i").match(/[a-z]{3,}/g) ?? []).filter((word) => !HOLLOW.has(word)).map((word) => word.slice(0, 4));

/** The page that looks most like the question: a word counts all the more when it is rare from one page to the next. */
function listen(ask: string, shelf: readonly Sheet[]) {
  const pages = shelf.map(({ name, text }) => roots(`${name} ${name} ${text}`));
  const weigh = (words: readonly string[]) => {
    const sum = new Map<string, number>();
    for (const word of words) sum.set(word, (sum.get(word) ?? 0) + 1 + Math.log((1 + pages.length) / (1 + pages.filter((page) => page.includes(word)).length)));
    return sum;
  };
  const asked = weigh(roots(ask));
  const scores = pages.map((page) => {
    const read = weigh(page);
    const dot = [...asked].reduce((sum, [word, much]) => sum + much * (read.get(word) ?? 0), 0);
    return dot / (Math.hypot(...asked.values()) * Math.hypot(...read.values()) || 1);
  });
  const score = Math.max(0, ...scores);
  return { score, asked, sheet: score >= ENOUGH ? shelf[scores.indexOf(score)] : undefined, near: score > 0 ? shelf[scores.indexOf(score)] : undefined };
}

// --- A figure, standing in the doorway and lying on the steps -----------------
/** Its outline: the distance from the axis, and the height, for a size of 1. */
const FIGURE: readonly (readonly [number, number])[] = [
  [-0.085, 0], [-0.1, 0.02], [-0.06, 0.045], [-0.055, 0.16], [-0.06, 0.3], [-0.14, 0.3], [-0.125, 0.42], [-0.1, 0.55], [-0.15, 0.43], [-0.19, 0.44], [-0.195, 0.56], [-0.185, 0.68], [-0.15, 0.79], [-0.07, 0.825], [-0.03, 0.835], [-0.032, 0.86],
  [-0.064, 0.885], [-0.07, 0.935], [-0.045, 0.972], [-0.026, 0.982], [-0.036, 1.01], [0, 1.036], [0.036, 1.01], [0.026, 0.982], [0.045, 0.972], [0.07, 0.935], [0.064, 0.885], [0.032, 0.86], [0.03, 0.835], [0.07, 0.825], [0.15, 0.8],
  [0.2, 0.775], [0.232, 0.86], [0.23, 0.94], [0.215, 0.99], [0.25, 1.03], [0.29, 0.99], [0.272, 0.93], [0.285, 0.8], [0.255, 0.7], [0.17, 0.685], [0.115, 0.65], [0.1, 0.55], [0.125, 0.42], [0.14, 0.3], [0.06, 0.3], [0.055, 0.16], [0.06, 0.045], [0.1, 0.02], [0.085, 0], [0.03, 0], [0.022, 0.1], [0.012, 0.28], [-0.012, 0.28], [-0.022, 0.1], [-0.03, 0],
];
const traced = (put: (x: number, h: number) => readonly [number, number]) => {
  const dots = FIGURE.map(([x, h]) => put(x, h));
  return `${dots.map(([x, y], i) => {
    const [nx, ny] = dots[(i + 1) % dots.length] ?? [x, y];
    const half = `${((x + nx) / 2).toFixed(2)} ${((y + ny) / 2).toFixed(2)}`;
    return i ? `Q${x.toFixed(2)} ${y.toFixed(2)} ${half}` : `M${half}`;
  }).join("")}Z`;
};
const STANDING = traced((x, h) => [x * 100, 104 - h * 100]);
/** Lying down, it widens as it moves away from the door. */
const LYING = traced((x, h) => [x * 74 * (1 + h * 1.5), h * 50]);
const TREADS = [64, 84, 106, 130, 160] as const;
type Host = "none" | "lamp" | "person";
const SLOW = "duration-900 ease-[cubic-bezier(0.3,0.05,0.15,1)] motion-reduce:transition-none";

/** The stoop: the light only touches the top of the steps, the shadow bends across them. One unit is a hundredth of the door. */
function Stairs({ who, id }: { who: Host; id: string }) {
  const lit = { none: 0, lamp: 0.44, person: 1 }[who];
  return (
    <svg viewBox="-300 0 600 48" aria-hidden className="pointer-events-none absolute top-full left-1/2 w-[calc(var(--door)*6)] max-w-none -translate-x-1/2">
      <defs>
        <clipPath id={`${id}-m`}>{TREADS.map((half, i) => <path key={half} d={`M${3 - half} ${i * 9.6}H${half - 3}L${half} ${i * 9.6 + 4.6}H${-half}z`} />)}</clipPath>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse"><stop stopColor={who === "person" ? "#ffe08a" : "#fff5f9"} /><stop offset="1" stopColor={who === "person" ? "#ffb85c" : "#ff9ec4"} /></linearGradient>
      </defs>
      {TREADS.map((half, i) => (
        <g key={half}>
          <path d={`M${3 - half} ${i * 9.6}H${half - 3}L${half} ${i * 9.6 + 4.6}H${-half}z`} fill="#452433" />
          <path d={`M${-half} ${i * 9.6 + 4.6}h${half * 2}v5h${-half * 2}z`} fill="#1a0a12" />
        </g>
      ))}
      <g clipPath={`url(#${id}-m)`}>
        <path d="M-50 0H50L112 48H-112z" fill={`url(#${id}-l)`} className={join("transition-[transform,opacity]", SLOW)} style={{ transform: `scaleX(${lit})`, opacity: lit ? 1 : 0 }} />
        <path d={LYING} fill="#1a0a12" className={join("transition-[transform,opacity]", SLOW)} style={{ transform: `scaleY(${who === "person" ? 1 : 0.1})`, opacity: who === "person" ? 1 : 0 }} />
      </g>
    </svg>
  );
}

/** The lamp: a wire, a shade and three circles of light. */
const Pendant = ({ on, shade, className }: { on: boolean; shade: string; className?: string }) => (
  <svg viewBox="-60 0 120 150" aria-hidden className={className}>
    {([[54, 0.4], [38, 0.6], [22, 1]] as const).map(([r, much]) => <circle key={r} cy="88" r={r} fill="#ffffff" className={join("transition-opacity", SLOW)} style={{ opacity: on ? much : 0 }} />)}
    <circle cy="85" r="11" fill={on ? "#fff3c4" : "#f9c3d8"} />
    <path d="M-1.5 0h3v44h5c17 2 27 15 27 32v7h-67v-7c0-17 10-30 27-32h5z" fill={shade} />
  </svg>
);

/** The door: an arch, two leaves and the light of whoever stands behind. */
function Door({ who, id, children }: { who: Host; id: string; children?: ReactNode }) {
  const turn = { none: 0, lamp: 68, person: 85 }[who];
  const fade = join("absolute inset-0 transition-opacity", SLOW);
  return (
    <div className="relative mx-auto h-(--tall) w-(--door) [perspective:1100px]">
      <span aria-hidden className="absolute -inset-x-3.5 -top-3.5 bottom-0 rounded-t-[999px] bg-[#fff5f9]" />
      <span aria-hidden className="absolute inset-0 overflow-hidden rounded-t-[999px] bg-[radial-gradient(circle_at_50%_18%,#ffeaf2,#ffd6e6_40%,#f294ba)]">
        <span className={fade} style={{ opacity: who === "person" ? 1 : 0, background: "radial-gradient(circle at 50% 26%, #fff9e0, #ffe08a 52%, #ffb04f)" }} />
        <Pendant on={who === "lamp"} shade="#1a0a12" className="absolute top-0 left-1/2 h-[33%] -translate-x-1/2" />
        <svg viewBox="-34 -2 68 106" className={join("absolute bottom-0 left-1/2 h-[79%] -translate-x-1/2 transition-[translate,opacity]", SLOW, who === "person" ? "opacity-100" : "translate-y-[12%] opacity-0")}><path d={STANDING} fill="#1a0a12" /></svg>
      </span>
      {([1, -1] as const).map((side) => (
        <span
          key={side}
          aria-hidden
          style={{ transform: `rotateY(${turn * side}deg)` }}
          className={join("absolute inset-y-0 w-1/2 bg-[#1a0a12] transition-transform", SLOW, side === 1 ? "left-0 origin-left rounded-tl-[calc(var(--door)/2)]" : "right-0 origin-right rounded-tr-[calc(var(--door)/2)]")}
        >
          <span className={join("absolute inset-x-[14%] top-[9%] bottom-[46%] border-2 border-[#5b3445]", side === 1 ? "rounded-tl-[calc(var(--door)*0.36)]" : "rounded-tr-[calc(var(--door)*0.36)]")} />
          <span className="absolute inset-x-[14%] top-[60%] bottom-[6%] border-2 border-[#5b3445]" />
          <span className={join("absolute top-[56%] size-4 rounded-full bg-[#ffd1e3]", side === 1 ? "right-[5%]" : "left-[5%]")} />
        </span>
      ))}
      <Stairs who={who} id={id} />
      <div className="absolute inset-x-2 bottom-4 grid gap-2.5 sm:inset-x-6">{children}</div>
    </div>
  );
}

const BUBBLE = "rounded-[20px] px-4 py-3 text-[1rem] leading-snug transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0";
const Said = ({ mine, className, children }: { mine?: boolean; className?: string; children: ReactNode }) => (
  <div className={join(BUBBLE, mine ? "ms-auto max-w-[88%] rounded-ee-[5px] border-2 border-[#ffd1e3] bg-[#1a0a12] text-[#ffd1e3]" : "me-auto max-w-[94%] rounded-es-[5px] bg-[#ffffff] text-[#1a0a12]", className)}>{children}</div>
);
/** The text of an article, with the words that made the match highlighted. */
const Read = ({ text, asked }: { text: string; asked: ReadonlyMap<string, number> }) => (
  <>{text.split(/([\p{L}]+)/u).map((bit, i) => (roots(bit).some((root) => asked.has(root)) ? <mark key={i} className="bg-[#ffe08a] text-inherit">{bit}</mark> : bit))}</>
);

/** On a phone, what comes after the steps sits on the black ground. */
const GROUND = "max-lg:before:absolute max-lg:before:inset-y-0 max-lg:before:left-1/2 max-lg:before:-z-1 max-lg:before:w-screen max-lg:before:-translate-x-1/2 max-lg:before:bg-[#1a0a12] max-lg:text-(--ink) max-lg:[--card:#2b1620] max-lg:[--ink:#ffd1e3] max-lg:[--line:#5b3445] max-lg:[--paper:#1a0a12] max-lg:[--soft:#dba3b9]";

/** You ring, the door opens. The lamp answers if it has read about it; if not, it goes and gets someone. */
function Stoop() {
  const host = useRef<HTMLDivElement>(null);
  const [shelf, setShelf] = useState<readonly Sheet[]>(SHELF);
  const [away, setAway] = useState<readonly string[]>([]);
  const [visit, setVisit] = useState<{ ask: string; step: number }>({ ask: ASKS[0], step: 1 });
  const { score, asked, sheet, near } = useMemo(() => listen(visit.ask, shelf.filter(({ name }) => !away.includes(name))), [visit.ask, shelf, away]);
  const known = sheet !== undefined;
  const who: Host = visit.step === 0 ? "none" : visit.step === 1 ? "lamp" : "person";
  // 0: the door closes behind the previous visitor. 1: the lamp. 2: a person.
  useEffect(() => {
    if (visit.step === 2 || (visit.step === 1 && known)) return;
    const timer = window.setTimeout(() => setVisit((last) => ({ ...last, step: last.step + 1 })), visit.step ? 2300 : 750);
    return () => window.clearTimeout(timer);
  }, [visit, known]);
  const ring = (ask: string) => setVisit({ ask, step: 0 });
  useTour(host, [[3200, () => ring(WEDDING)]]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ask = String(new FormData(event.currentTarget).get("ask") ?? "").trim();
    if (ask) ring(ask);
  };
  const share = (value: number) => `${Math.round(value * 100)}%`;
  return (
    <div ref={host} data-part="demo" id="demo" className="relative mx-auto max-w-(--wide) [--door:min(30rem,100vw-4rem)] [--tall:39rem] lg:[--door:min(30rem,36vw)]">
      <h1 className="relative z-10 text-[clamp(4rem,8.6vw,8rem)] leading-[0.84] font-bold tracking-[-0.06em] lg:absolute lg:inset-x-0 lg:top-0 lg:grid lg:grid-cols-[minmax(0,1fr)_var(--door)_minmax(0,1fr)] lg:gap-x-10">
        <span>You <br className="max-lg:hidden" />ring,</span> <span className="lg:col-start-3">we <br className="max-lg:hidden" />open</span>
      </h1>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 lg:grid-cols-[minmax(0,1fr)_var(--door)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="relative z-10 pt-6 lg:pt-[calc(clamp(4rem,8.6vw,8rem)*1.68+2rem)]">
          <p className="max-w-[24em] text-[1.1875rem] leading-snug">Perron answers your customers’ questions with what you have written. When it doesn’t know, it says so, and goes to get one of you.</p>
          <Go href="#debut" className="mt-5">Install a doorbell</Go>
        </div>
        <div className="pt-12 pb-[calc(var(--door)*0.48)] lg:row-span-2 lg:pt-3.5">
          <Door who={who} id="perron-a">
            {/* The announced area stays in place: only what it contains changes. */}
            <div aria-live="polite">{who !== "none" && (
              <div key={visit.ask} className="grid gap-2.5">
                <Said mine>{visit.ask}</Said>
                {who === "lamp" && sheet && <Said><Read text={sheet.text} asked={asked} /><small className="mt-2 block text-[0.875rem] text-[#6b3f52]">The lamp, going by “{sheet.name}”. Similarity {share(score)}, it needs {share(ENOUGH)}.</small></Said>}
                {who === "lamp" && !sheet && <Said>I don’t know. {near ? `The closest is “${near.name}”, at ${share(score)}: not close enough to answer.` : "Nothing I have read mentions it."} I’ll go and get someone.</Said>}
                {who === "person" && (
                  <Said>
                    {visit.ask === WEDDING ? "Yes, to order, from ten to two hundred, in white or in pink. Allow six weeks. When is it for?" : "Hello. I have your question in front of me, no need to repeat it. I’ll check with the workshop and get back to you here."}
                    <small className="mt-2 block text-[0.875rem] text-[#6b3f52]">Solène, in person.</small>
                    {visit.ask === WEDDING && !shelf.includes(LEARNT) && <button type="button" onClick={() => { setShelf([...shelf, LEARNT]); ring(WEDDING); }} className={join(RING, "mt-2 min-h-11 cursor-pointer rounded-(--press) bg-[#ffe08a] px-4 text-[0.9375rem] font-semibold")}>Turn it into an article, and ring again</button>}
                  </Said>
                )}
              </div>
            )}</div>
          </Door>
        </div>
        <div className={join("relative z-10 lg:row-span-2 lg:pt-[calc(clamp(4rem,8.6vw,8rem)*1.68+2.5rem)]", GROUND)}>
          <form onSubmit={submit} className="rounded-(--round) bg-[#1a0a12] p-3 text-[#ffd1e3] max-lg:border max-lg:border-[#5b3445]">
            {ASKS.map((ask) => (
              <button key={ask} type="button" onClick={() => ring(ask)} aria-pressed={visit.ask === ask} className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 rounded-[14px] px-3 py-2 text-start leading-tight hover:bg-[#3a1f2c] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ffd1e3]">
                {ask}
                <span aria-hidden className={join("size-5 shrink-0 rounded-full border-2 border-[#ffd1e3] transition-colors duration-300 motion-reduce:transition-none", visit.ask === ask && "bg-[#ffe08a]")} />
              </button>
            ))}
            <span className="mt-2 flex items-center gap-2 border-t border-[#5b3445] pt-3">
              <input name="ask" aria-label="Your question" placeholder="Or in your own words" autoComplete="off" maxLength={90} className="h-12 min-w-0 flex-1 placeholder-shown:text-ellipsis rounded-[14px] bg-[#3a1f2c] px-3 text-[1rem] placeholder:text-[#dba3b9] focus-visible:outline-2 focus-visible:outline-[#ffd1e3]" />
              <button type="submit" className="min-h-12 cursor-pointer rounded-full bg-[#ffd1e3] px-5 font-bold text-[#1a0a12] transition-[scale] duration-150 motion-reduce:transition-none hover:bg-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd1e3] active:scale-95">Ring</button>
            </span>
          </form>
        </div>
        <div className={join("relative z-10 pt-8 max-lg:pb-14", GROUND)}>
          <h2 className="text-[1.0625rem] font-bold">What the lamp has read</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {shelf.map(({ name }) => {
              const off = away.includes(name);
              return (
                <li key={name}>
                  <button type="button" aria-pressed={!off} onClick={() => { setAway(off ? away.filter((one) => one !== name) : [...away, name]); ring(visit.ask); }} className={join(RING, "min-h-11 cursor-pointer rounded-[8px] border-2 px-3.5 text-[1rem] font-semibold transition-colors duration-300 motion-reduce:transition-none", off ? "border-dashed border-(--soft) text-(--soft) line-through" : "border-(--ink)", !off && visit.step === 1 && sheet?.name === name && "bg-[#ffe08a] text-[#1a0a12]")}>{name}</button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-(--soft)">Remove an article, and it forgets it at once.</p>
        </div>
      </div>
    </div>
  );
}

/** The questions received each hour of one Thursday, at the sample company. */
const DAY: readonly number[] = [3, 2, 1, 1, 0, 1, 3, 6, 10, 14, 17, 16, 12, 11, 15, 16, 14, 13, 12, 14, 18, 16, 11, 6];
const TOTAL = DAY.reduce((sum, many) => sum + many, 0);
const hours = (value: number) => {
  const all = Math.round(value * 60);
  return `${Math.floor(all / 60)}\u00a0h${all % 60 ? ` ${all % 60}\u00a0min` : ""}`;
};

/** Twenty-four windows: who is up, and what waits until morning. */
function Night() {
  const [from, setFrom] = useState(9);
  const [long, setLong] = useState(8);
  const [known, setKnown] = useState(65);
  const here = (hour: number) => (hour - from + 24) % 24 < long;
  const lamp = Math.round((TOTAL * known) / 100);
  const left = 1 - known / 100;
  const person = Math.round(DAY.reduce((sum, many, hour) => sum + (here(hour) ? many * left : 0), 0));
  const waits = DAY.map((many, hour) => (here(hour) ? 0 : many * left * (((from - hour + 24) % 24) - 0.5)));
  const wait = TOTAL - lamp - person;
  const mean = waits.reduce((sum, one) => sum + one, 0) / (DAY.reduce((sum, many, hour) => sum + (here(hour) ? 0 : many * left), 0) || 1);
  return (
    <Part name="extra" tone="tint">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
        <Title>At night, we leave a lamp on</Title>
        <Lead>Here are {TOTAL} questions, one Thursday, hour by hour. Set your opening hours: the lamp settles what it has read about, at any time; the rest waits for someone.</Lead>
      </div>
      <ul className="mt-12 grid grid-cols-4 gap-x-3 gap-y-6 sm:grid-cols-6 lg:grid-cols-12 lg:gap-x-4">
        {DAY.map((many, hour) => (
          <li key={hour} className="text-center">
            <span className={join("relative block aspect-[3/4.4] overflow-hidden rounded-t-[999px] border-4 border-[#ffd1e3] transition-colors duration-500 motion-reduce:transition-none", here(hour) ? "bg-[#ffd15c]" : "bg-[#5b3445]")}>
              <span aria-hidden className="absolute inset-x-1/2 inset-y-0 w-1 -translate-x-1/2 bg-[#ffd1e3]" />
              <span aria-hidden className="absolute inset-x-0 top-1/2 h-1 bg-[#ffd1e3]" />
              {here(hour)
                ? <svg viewBox="-34 -2 68 70" aria-hidden className="absolute inset-x-0 bottom-0"><path d={STANDING} fill="#1a0a12" transform={hour % 2 ? "scale(-1 1)" : undefined} /></svg>
                : <Pendant on shade="#ffd1e3" className="absolute top-0 left-1/2 w-full -translate-x-1/2" />}
            </span>
            <span className="mt-2 block font-bold tabular-nums">{`${hour % 12 || 12}\u00a0${hour < 12 ? "am" : "pm"}`}</span>
            <span className="block text-[0.9375rem] text-(--soft) tabular-nums">{many}<span className="sr-only"> questions, {here(hour) ? "someone is there" : "the lamp alone"}</span></span>
          </li>
        ))}
      </ul>
      <div className="mt-10 grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.25fr]">
        <div className="grid content-start gap-2">
          <Dial label="You open at" shown={`${from % 12 || 12}\u00a0${from < 12 ? "am" : "pm"}`} value={from} min={0} max={23} onChange={setFrom} />
          <Dial label="And stay" shown={long === 1 ? "one hour" : `${long} hours`} value={long} min={1} max={24} onChange={setLong} />
          <Dial label="Questions that already have an article" shown={`${known}%`} value={known} min={0} max={100} step={5} onChange={setKnown} />
        </div>
        <dl aria-live="polite" className="grid content-start gap-5 sm:grid-cols-3">
          {([[lamp, "settled by the lamp, right away"], [person, "settled by one of you"], [wait, wait > 1 ? `waiting for opening time, ${hours(mean)} on average` : wait ? `waiting for opening time, ${hours(mean)} on average` : long === 24 ? "waiting. Nobody gets any sleep, either" : "waiting"]] as const).map(([much, what]) => (
            <div key={what} className="flex flex-col border-t-2 border-(--ink) pt-4">
              <dd className="font-(family-name:--display) text-[clamp(3.25rem,6vw,5rem)] leading-none font-bold tracking-[-0.05em] tabular-nums">{much}</dd>
              <dt className="order-last mt-2 leading-snug">{what}</dt>
            </div>
          ))}
        </dl>
      </div>
    </Part>
  );
}

/** A small door scene, for the features. */
const Scene = ({ who, id, children }: { who: Host; id: string; children?: ReactNode }) => (
  <div style={{ "--door": "min(19rem, 100vw - 7rem)", "--tall": "25rem" } as CSSProperties} className="relative overflow-hidden rounded-(--round) bg-(--card) px-4 pt-12 pb-32"><Door who={who} id={id}>{children}</Door></div>
);
const euro = (value: number) => `€${value.toLocaleString("en-US", { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export function PerronPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-current"><path d="M7 16V9a5 5 0 0110 0v7zM5 17h14v2H5zM2 20h20v2H2z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance [&_figcaption>:first-child]:shrink-0">
      <NavCorner name="Perron" mark={mark} links={[["The door", "#demo"], ["What it can do", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Install a doorbell", "#debut"]} />
      <main>
        <section data-part="hero" className="relative isolate overflow-hidden px-5 pt-22 sm:px-8 lg:px-12"><Stoop /></section>
        <Night />
        <ProofVoice
          tone="card"
          voice={{ text: "“It woke me up twice this winter. Both times, there was a wedding at the end of it.”", who: "Solène Varenne", role: "has been mending umbrellas for thirty-one years" }}
          note="Solène, her company and her umbrellas were made up for this page."
        />
        <Tabs
          title="A well-mannered door"
          items={[
            { title: "It shows you the page", text: "Every answer carries the name of the article it comes from. One click opens it, at the right line.", figure: <Scene who="lamp" id="perron-b"><Said mine>Are you open on Saturday?</Said><Said>Yes, from 10&nbsp;am to 6:30&nbsp;pm.<small className="mt-1.5 block text-[0.875rem] underline underline-offset-4">Hours, line 2</small></Said></Scene> },
            { title: "It would rather keep quiet", text: "Below the threshold you set, no clever phrasing. It says it doesn’t know, and it calls someone.", figure: <Scene who="lamp" id="perron-c"><Said mine>Will it rain tomorrow?</Said><Said>No idea. I sell umbrellas, I’m not objective.</Said></Scene> },
            { title: "Nobody repeats themselves", text: "Whoever comes to the door has already read the conversation. The visitor picks up where they left off, not at the beginning.", figure: <Scene who="person" id="perron-d"><Said>Good evening. About your grandfather’s wooden handle: I have the same one in cherry.</Said></Scene> },
            { title: "Closed, but not deaf", text: "When everyone is asleep, a note slips under the door. It’s there for you in the morning, with the address to reply to.", figure: <Scene who="none" id="perron-e"><span aria-hidden className="absolute bottom-[-2.25rem] left-1/2 block w-44 -translate-x-1/2 rotate-[-5deg] rounded-[3px] bg-[#ffffff] px-3 py-2 text-[0.9375rem] leading-tight text-[#1a0a12] shadow-[0_6px_0_-2px_#1a0a12]">I’ll come back. Élise, 11:40&nbsp;pm</span></Scene> },
          ]}
        />
        <PlanMeter
          tone="card"
          title="You pay when the question is settled"
          lead="One seat for each person who opens the door, then forty cents per question the lamp settles on its own. If it calls one of you, it charges nothing."
          dial={{ label: "Questions settled by the lamp, per month", min: 0, max: 1000, step: 10, from: 150, show: (value) => value.toLocaleString("en-US") }}
          price={(value) => euro(24 + value * 0.4)}
          lines={(value) => [["One seat", "€24"], [`${value.toLocaleString("en-US")} questions at €0.40`, euro(value * 0.4)], ["Questions handed to a person", "€0"]]}
          act="Install a doorbell"
          note="Sample pricing, per month and before tax. A question is settled when the person says so, or doesn’t come back within three days."
        />
        <FaqTalk
          title="Before you come in"
          items={[
            ["Does the lamp ever make things up?", "It doesn’t write, it quotes. If no article looks enough like the question, it stops. The threshold is yours: the higher it is, the more often it calls."],
            ["Do customers know who they’re talking to?", "Always. The lamp signs “the lamp”, a person signs with their first name. Nobody wears a disguise."],
            ["I don’t have a single article. What do I do?", "You do the answering yourself for a week. Each answer can become an article in one click, like the wedding one above."],
            ["And if nobody is there?", "The door says so, with the time you’ll be back. The note slipped under it lands in your email, and the rest happens in writing."],
            ["Where are conversations kept?", "In the European Union, for one year, then nowhere at all. Visitors can ask for theirs, or have it erased, right from the door."],
          ]}
        />
        <EndQuiet tone="card" title="Someone may already be waiting outside" act={["Install a doorbell", "#haut"]} />
      </main>
      <FootColumns name="Perron" mark={mark} line="The doorbell for small companies. A lamp, and someone behind it." links={[["The door", "#demo"], ["What it can do", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Perron, Varenne Umbrellas, their hours and their prices are imaginary, and nothing you type leaves the page. The similarity, though, is calculated right here: the cosine of words weighted by how rare they are." />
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

/** The name, a single word, and nothing else: everything fits behind “Menu”. */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Main" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          {/* The margin pushes the list to the bottom. “justify-end” would push its beginning out of view, with no way to scroll back to it, as soon as it is taller than the screen. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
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

/** Tabs: the name on the left, what it shows on the right. The arrow keys move from one to the next. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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

/** The price follows usage: you set what you consume, the total changes before your eyes. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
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
