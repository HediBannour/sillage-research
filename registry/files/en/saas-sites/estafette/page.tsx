"use client";

import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eef1fb",
  card: "#ffffff",
  ink: "#14206b",
  soft: "#4a5490",
  line: "#c5cdef",
  tint: "#cf4409",
  onTint: "#ffffff",
  display: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  text: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  round: 6,
  press: 5,
  weight: 600,
  track: -0.025,
  lead: 0.98,
  size: 4.25,
};
const LINKS: readonly Way[] = [["Sort", "#demo"], ["In the mailbag", "#fonctions"], ["The rounds", "#tournees"], ["Pricing", "#tarifs"]];

type Slot = "r" | "p" | "c";
interface Letter {
  who: string;
  about: string;
  /** The suggested reply, then when the letter would come back. */
  reply: string;
  back: string;
  /** What the demo does with it. */
  as: Slot;
}
const LETTERS: readonly Letter[] = [
  { who: "Léa Montbrun", about: "Push it to Thursday?", reply: "Yes, Thursday.", back: "Wednesday, 6\u00a0pm", as: "r" },
  { who: "Acacias Condo Board", about: "Minutes, 48 pages attached", reply: "Got it.", back: "Saturday", as: "c" },
  { who: "Noé", about: "What’s the gate code again", reply: "I’ll call you.", back: "at noon", as: "r" },
  { who: "Barbier Stationery", about: "Big week for paper clips", reply: "No thanks.", back: "never?", as: "c" },
  { who: "Thorel Workshop", about: "Quote to sign before Monday", reply: "I’ll read it.", back: "Friday, 9\u00a0am", as: "p" },
  { who: "Ines Kerbrat", about: "Two questions about page 3", reply: "Yes, and no.", back: "tomorrow, 9\u00a0am", as: "r" },
  { who: "Dr. Vasseur’s Office", about: "Reminder: Tuesday, 8:15\u00a0am", reply: "I’ll be there.", back: "Monday, 8\u00a0pm", as: "p" },
  { who: "The whole floor", about: "Re: Re: Re: the cake", reply: "Save me some.", back: "4\u00a0pm", as: "c" },
  { who: "Sauvagnat Town Hall", about: "One document is still missing", reply: "Here it is.", back: "tomorrow, 2\u00a0pm", as: "r" },
];
const SLOTS: readonly (readonly [Slot, string, string])[] = [["r", "Reply", "Replied"], ["p", "Put off", "Put off"], ["c", "Clear", "Cleared"]];
const PAPERS = ["#ffffff", "#f7e8c9", "#ffffff", "#dbe3ff"];
const STAMPS = ["#cf4409", "#14206b", "#2f7d5b", "#8a2f63"];
/** An offset that never changes for a given letter, between -1 and 1. */
const wobble = (n: number, salt: number) => Math.sin(n * 12.9898 + salt * 78.233);
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

const instant = () => performance.now();
function Envelope({ letter, n, mark }: { letter: Letter; n: number; mark?: { word: string; at: string } }) {
  return (
    <span style={{ background: PAPERS[n % 4] }} className="@container relative block aspect-[1.56] w-full overflow-hidden rounded-[5px] border-[1.5px] border-[#14206b] text-[#14206b] shadow-[0_18px_30px_-18px_rgb(10_16_60/0.55)]">
      <span className="absolute inset-[6.5cqw] flex flex-col justify-between">
        <span className="max-w-[72%] text-[5.6cqw] leading-tight">{letter.who}</span>
        <span className="max-w-[78%] text-[9.4cqw] leading-[0.98] font-semibold tracking-[-0.015em]">{letter.about}</span>
      </span>
      <svg viewBox="0 0 46 56" aria-hidden className="absolute top-[6cqw] right-[6cqw] w-[15cqw]">
        <rect x="3" y="3" width="40" height="50" fill={STAMPS[n % 4]} stroke={PAPERS[n % 4]} strokeWidth="4.4" strokeDasharray="0 6.43" strokeLinecap="round" />
      </svg>
      <Crest name={letter.who} className="absolute top-[11cqw] right-[8.8cqw] size-[9.4cqw]! text-[#ffffff]" />
      {mark && (
        <svg viewBox="0 0 150 80" aria-hidden className="absolute top-[1cqw] right-[2cqw] w-[56cqw] -rotate-6 fill-none stroke-[#cf4409] stroke-[2.6] transition-[scale,opacity] duration-150 ease-in motion-reduce:transition-none starting:scale-[1.9] starting:opacity-0">
          <path d="M4 22c8-7 14-7 22 0s14 7 22 0 14-7 22 0M4 34c8-7 14-7 22 0s14 7 22 0 14-7 22 0M4 46c8-7 14-7 22 0s14 7 22 0 14-7 22 0M4 58c8-7 14-7 22 0s14 7 22 0 14-7 22 0" />
          <circle cx="108" cy="40" r="37" />
          <circle cx="108" cy="40" r="31" strokeWidth="1.4" />
          <text x="108" y="38" textAnchor="middle" className="fill-[#cf4409] stroke-none text-[15px] font-semibold">{mark.word}</text>
          <text x="108" y="54" textAnchor="middle" className="fill-[#cf4409] stroke-none text-[14px]">{mark.at}</text>
        </svg>
      )}
    </span>
  );
}

function Sorting() {
  const host = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<readonly { as: Slot; at: number }[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const total = LETTERS.length;
  const at = done.length;
  const over = at === total;
  const last = done.at(-1)?.at ?? 0;
  const spent = over || start === null ? last : Math.max(last, now - start);
  // The stopwatch starts on the first letter: it only counts the ones that follow.
  const each = at > 1 ? last / (at - 1) : 0;
  const morning = Math.round((each * 60) / 1000);
  const left = Math.floor(60 - morning / 60);

  useEffect(() => {
    if (start === null || over) return;
    const timer = window.setInterval(() => setNow(instant()), 100);
    return () => window.clearInterval(timer);
  }, [start, over]);
  const treat = (as: Slot) => {
    if (over) return;
    const time = instant();
    if (start === null) setStart(time);
    setNow(time);
    setDone([...done, { as, at: time - (start ?? time) }]);
  };
  const undo = () => {
    setDone(done.slice(0, -1));
    if (done.length === 1) setStart(null);
  };
  const again = () => {
    setDone([]);
    setStart(null);
    // The button leaves with the panel: the keys still have to find the inbox.
    host.current?.focus({ preventScroll: true });
  };
  const leave = useTour(host, [1500, 950, 700, 1050, 640, 900, 760, 820, 600].map((wait, i) => [wait, () => treat(LETTERS[i]?.as ?? "c")] as const), 0.5);
  const type = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === "z") undo();
    else if (key === "r" || key === "p" || key === "c") treat(key);
    else return;
    leave();
  };
  // The keys are drawn, so people try them without selecting anything first: as long as the inbox is on screen, they go to it.
  const seen = useSeen(host, 0.5);
  const latest = useRef(type);
  useEffect(() => {
    latest.current = type;
  });
  useEffect(() => {
    if (!seen) return;
    const press = (event: globalThis.KeyboardEvent) => {
      if (event.target === document.body) latest.current(event);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [seen]);

  const current = LETTERS[at];
  const counts = { r: 0, p: 0, c: 0 };
  const placed = done.map(({ as }) => counts[as]++);
  /** The height of a letter in its slot: the pile packs down as it grows. */
  const lift = (as: Slot, k: number, step: number, room: number) => k * Math.min(step, room / Math.max(1, counts[as] - 1));
  const bold = "text-[clamp(2.25rem,4vw,3.5rem)] leading-none font-semibold tracking-[-0.03em]";

  return (
    <>
      <div style={TONES.ink} className="flex items-center gap-6 px-5 py-8 max-[22.4375rem]:flex-col max-[22.4375rem]:items-start max-md:order-last sm:px-8 md:bg-transparent! md:pt-7 md:pb-0 lg:ps-12 lg:pe-(--edge)">
        <svg viewBox="0 0 120 132" aria-hidden className="w-28 shrink-0 fill-none stroke-(--ink) stroke-[3] [stroke-linecap:round]">
          <path d="M52 4h16M60 4v12M100 22l7 7" strokeWidth="6" />
          <circle cx="60" cy="74" r="52" />
          {Array.from({ length: 60 }, (_, i) => <path key={i} transform={`rotate(${i * 6} 60 74)`} strokeWidth={i % 5 ? 1.2 : 3} d={`M60 28v${i % 5 ? 4 : 8}`} />)}
          <path d="M60 86V34" strokeWidth="4" className="stroke-(--tint)" transform={`rotate(${(spent / 1000) * 6} 60 74)`} />
          <circle cx="60" cy="74" r="5" className="fill-(--tint) stroke-(--tint)" />
        </svg>
        <div>
          <p className="text-[3rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">{clock(spent)}</p>
          <p className="mt-2 max-w-[24em] text-[1.125rem] leading-snug text-(--soft)">
            {at > 1 ? `At this pace, sixty letters take ${clock(morning * 1000)}. ${left > 0 ? `That leaves ${left} ${left > 1 ? "minutes" : "minute"} of your hour.` : "There goes your hour, but everything is sorted."}` : "The stopwatch starts on the first letter. It is real, and so are your fingers."}
          </p>
        </div>
      </div>
      <div
        ref={host}
        id="demo"
        data-part="demo"
        tabIndex={0}
        role="group"
        aria-label="Inbox. R replies, P puts off, C clears, Z takes back the last one."
        onKeyDown={type}
        className={join(RING, "relative col-span-full mt-6 h-[39rem] scroll-mt-16 md:mt-2 overflow-hidden outline-offset-[-6px]! max-md:bg-[linear-gradient(var(--paper)_34%,var(--ink)_34%)] md:h-[27rem]")}
        style={{ containerType: "size" }}
      >
        <p className="absolute top-4 right-5 text-end md:top-auto md:right-auto md:bottom-7 md:left-(--edge) md:text-start"><span className={join("block", bold)}>9:00&nbsp;am</span><span className="text-[1.125rem] text-(--soft)">{over ? "not one letter left" : `${total - at} to sort`}</span></p>
        <div style={{ ...TONES.ink, background: "none" }} className="absolute inset-x-5 bottom-4 h-[9.5rem] md:inset-x-auto md:right-(--edge) md:bottom-7 md:h-[17.5rem] md:w-[26cqw]">
          <p className="flex items-baseline gap-3 max-md:hidden"><span className={bold}>10:00&nbsp;am</span><span className="text-[1.125rem] text-(--soft)">{at === 0 ? "nothing has moved" : `${at} down`}</span></p>
          <div className="grid h-full grid-cols-3 gap-2.5 md:mt-5 md:h-[12.6rem]">
            {SLOTS.map(([slot, , word]) => (
              <div key={slot} className="flex flex-col justify-between rounded-[6px] border-2 border-(--line) bg-[#0c1450] shadow-[inset_0_14px_22px_-10px_rgb(0_0_0/0.65)]">
                <span />
                <span className="flex items-baseline justify-between gap-1 border-t-2 border-(--line) bg-(--paper) px-2.5 py-1.5 text-[1rem] whitespace-nowrap max-[24rem]:px-1.5 max-[24rem]:text-[0.9375rem] md:max-lg:flex-col md:max-lg:items-center md:max-lg:gap-0 md:max-lg:px-0.5 md:max-lg:text-[0.875rem] md:max-lg:leading-snug lg:text-[1.0625rem]">{word}<b className="font-semibold tabular-nums">{counts[slot]}</b></span>
              </div>
            ))}
          </div>
        </div>
        {/* Each letter stays the same element from start to finish: from the pile, to the hand, to the slot. */}
        {LETTERS.map((letter, i) => {
          const mark = done[i];
          const slot = SLOTS.findIndex(([key]) => key === mark?.as);
          const k = placed[i] ?? 0;
          const heap = { "--x": `${17 + wobble(i, 1) * 6.5}cqw`, "--y": `${37 + wobble(i, 2) * 12}cqh`, "--mx": `${30 + wobble(i, 1) * 8}cqw`, "--my": `${15 + wobble(i, 2) * 3.5}cqh`, "--r": `${wobble(i, 3) * 15}deg` };
          const hand = { "--x": "50cqw", "--y": "35cqh", "--mx": "50cqw", "--my": "36cqh", "--r": "-2deg", "--s": 1, "--ms": 1 };
          const shelf = { "--x": `calc(${78.2 + slot * 8.9 + wobble(i, 4) * 0.4}cqw - var(--edge))`, "--y": `${72.6 - lift(mark?.as ?? "c", k, 6.2, 18)}cqh`, "--mx": `${19.5 + slot * 30.5}cqw`, "--my": `${86.3 - lift(mark?.as ?? "c", k, 2.6, 9)}cqh`, "--r": `${wobble(i, 5) * 5}deg`, "--s": 0.315, "--ms": 0.33 };
          const place = "absolute top-0 left-0 w-[66cqw] md:w-[min(22rem,25cqw)] [translate:calc(var(--mx)-50%)_calc(var(--my)-50%)] [rotate:var(--r)] [scale:var(--ms)] md:[translate:calc(var(--x)-50%)_calc(var(--y)-50%)] md:[scale:var(--s)]";
          return (
            <div key={letter.who} aria-hidden={i !== at}>
              <span aria-hidden style={{ ...heap, "--s": 0.62, "--ms": 0.44 } as CSSProperties} className={join(place, "aspect-[1.56] rounded-[5px] border-[2.5px] border-dashed border-(--line)")} />
              <div style={{ ...(mark ? shelf : i === at ? hand : { ...heap, "--s": 0.62, "--ms": 0.44 }), zIndex: mark ? 10 + k : i === at ? 40 : 30 - i } as CSSProperties} className={join(place, "transition-[translate,rotate,scale] duration-500 ease-[cubic-bezier(0.3,0.9,0.25,1)] motion-reduce:transition-none", mark && "delay-200")}>
                <Envelope letter={letter} n={i} mark={mark && { word: SLOTS[slot]?.[2] ?? "", at: clock(mark.at) }} />
              </div>
            </div>
          );
        })}
        <div className="absolute inset-x-5 top-[52.5cqh] z-50 md:inset-x-auto md:top-auto md:bottom-6 md:left-1/2 md:-translate-x-1/2">
          {over ? (
            <div className="grid justify-items-center gap-3 rounded-[8px] border-[1.5px] border-(--ink) bg-(--card) p-5 text-center md:min-w-[22rem] md:-translate-y-16">
              <p className="text-[1.75rem] leading-tight font-semibold">Inbox empty in {clock(spent)}</p>
              <button type="button" onClick={again} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) bg-(--tint) px-6 text-[1.0625rem] font-semibold text-(--on-tint)")}>Your turn to beat that</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 rounded-[8px] border-[1.5px] border-(--ink) bg-(--card) p-1.5 md:grid-cols-[repeat(2,8.75rem)] lg:grid-cols-[repeat(2,9.75rem)]">
              {([...SLOTS.map(([key, act]) => [key, act, key === "r" ? `“${current?.reply}”` : key === "p" ? current?.back : "Case closed", () => treat(key)] as const), ["z", "Undo", at ? "The last one" : "Nothing to undo", undo] as const]).map(([key, act, more, run]) => (
                <button key={key} type="button" aria-disabled={key === "z" && at === 0} onClick={run} className={join(RING, "group flex min-h-13 cursor-pointer items-center gap-2.5 rounded-[5px] p-1.5 text-start leading-tight hover:bg-(--paper) aria-disabled:cursor-default aria-disabled:opacity-55")}>
                  <kbd className="grid size-9 shrink-0 place-items-center rounded-[6px] border-[1.5px] border-(--ink) font-[inherit] text-[1.125rem] font-semibold uppercase shadow-[0_3px_0_var(--ink)] transition-[translate,box-shadow] duration-75 motion-reduce:transition-none group-active:translate-y-[3px] group-active:shadow-none">{key}</kbd>
                  <span className="min-w-0"><b className="block text-[1rem] font-semibold">{act}</b><span className="block truncate text-[0.875rem] text-(--soft)">{more}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>
        <p aria-live="polite" className="sr-only">{over ? `Inbox empty in ${clock(spent)}.` : `Letter from ${current?.who}: “${current?.about}” ${total - at} left.`}</p>
      </div>
    </>
  );
}

/** A sample day of mail: a flurry at nine, another one after lunch. */
const ARRIVALS = Array.from({ length: 47 }, (_, i) => {
  const [a, b] = [Math.abs(wobble(i + 1, 7)), wobble(i + 1, 9)];
  return i % 5 < 2 ? 9.1 + b * 0.8 : i % 5 === 2 ? 14.3 + b * 0.7 : 8.1 + a * 10.4;
}).sort((a, b) => a - b);
/** A length of time, with spaces that do not break at the end of a line. */
const spell = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return minutes < 60 ? `${minutes}\u00a0min` : `${Math.floor(minutes / 60)}\u00a0h${minutes % 60 ? `\u00a0${minutes % 60}\u00a0min` : ""}`;
};
/** A time of day: in English, it is not said like a length of time. */
const oclock = (hours: number) => {
  const [h, m] = [Math.floor(Math.round(hours * 60) / 60), Math.round(hours * 60) % 60];
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}\u00a0${h < 12 ? "am" : "pm"}`;
};

interface Drop {
  hour: number;
  at: number;
  rank: number;
}

/** The day in profile. On a phone, the same letters at another scale. */
function Day({ drops, many, tight }: { drops: readonly Drop[]; many: number; tight?: boolean }) {
  const [width, base, size, edge] = tight ? [390, 164, 0.62, 16] : [1100, 240, 1, 30];
  const across = (hour: number) => edge + ((hour - 8) / 11) * (width - 2 * edge);
  const row = many > 4 ? 3 : 5;
  return (
    <svg viewBox={`0 0 ${width} ${base + (tight ? 28 : 42)}`} role="img" aria-label={`A day of 47 letters, delivered in ${many} ${many > 1 ? "rounds" : "round"}.`} className={join("mt-10 w-full overflow-visible", tight ? "text-[14px] sm:hidden" : "text-[17px] max-sm:hidden")}>
      <path d={`M${across(8)} ${base}H${across(19)}`} className="stroke-(--ink) stroke-2" />
      {drops.map(({ hour }, i) => <path key={i} d={`M${across(hour)} ${base}v${9 * size}`} className="stroke-(--ink) stroke-[1.5]" />)}
      {[8, 10, 12, 14, 16, 18].map((hour) => <text key={hour} x={across(hour)} y={base + (tight ? 25 : 36)} textAnchor="middle" className="fill-(--soft)">{oclock(hour)}</text>)}
      {Array.from({ length: many }, (_, i) => {
        const at = 8 + (11 / many) * (i + 1);
        return (
          <g key={`${many}-${i}`}>
            <path d={`M${across(at)} ${base}V${tight ? 24 : 30}`} className="stroke-(--tint) stroke-2 [stroke-dasharray:2_7] [stroke-linecap:round]" />
            <text x={across(at)} y={tight ? 13 : 17} textAnchor="middle" className="fill-(--ink) font-semibold">{oclock(at)}</text>
          </g>
        );
      })}
      {drops.map(({ at, rank }, i) => (
        <g key={i} style={{ translate: `${across(at) - (7 + (row - (rank % row)) * 26) * size}px ${base - (22 + Math.floor(rank / row) * 20) * size}px`, transitionDelay: `${i * 9}ms` }} className="transition-[translate] duration-500 ease-[cubic-bezier(0.3,0.9,0.25,1)] motion-reduce:transition-none">
          <path transform={`scale(${size})`} d="M1.5 0h20a1.5 1.5 0 011.5 1.5v13a1.5 1.5 0 01-1.5 1.5h-20a1.5 1.5 0 01-1.5-1.5v-13a1.5 1.5 0 011.5-1.5zM1 1.5l10.5 8 10.5-8" className="fill-(--card) stroke-(--ink) stroke-[1.4]" />
        </g>
      ))}
    </svg>
  );
}

/** Mail arrives whenever it likes, it is delivered at set times. The average wait is worked out letter by letter. */
function Rounds() {
  const [many, setMany] = useState(2);
  const gap = 11 / many;
  const seen = Array.from({ length: many }, () => 0);
  const drops: Drop[] = ARRIVALS.map((hour) => {
    const round = Math.min(many - 1, Math.ceil((hour - 8) / gap) - 1);
    const rank = seen[round] ?? 0;
    seen[round] = rank + 1;
    return { hour, at: 8 + gap * (round + 1), rank };
  });
  const wait = drops.reduce((sum, { hour, at }) => sum + at - hour, 0) / drops.length;
  return (
    <section id="tournees" data-part="extra" className="scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
          <Title>The postman does not ring for every letter</Title>
          <Lead>Estafette holds on to what comes in and stops by at the times you choose. Between two rounds, nothing blinks.</Lead>
        </div>
        <Day drops={drops} many={many} />
        <Day drops={drops} many={many} tight />
        <div className="mt-6 grid items-center gap-x-14 gap-y-4 border-t-2 border-(--ink) pt-6 lg:grid-cols-[1fr_1.25fr]">
          <Dial label="Rounds per day" shown={String(many)} value={many} min={1} max={6} onChange={setMany} />
          <p aria-live="polite" className="text-[clamp(1.375rem,2.4vw,1.875rem)] leading-tight font-semibold tracking-[-0.015em]">{many === 1 ? "One round" : `${many} rounds`} instead of 47 rings of the bell. {spell(gap)} of unbroken quiet, and a letter waits {spell(wait)} on average.</p>
        </div>
      </div>
    </section>
  );
}

const Sketched = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 280 150" aria-hidden className="w-full fill-none stroke-(--ink) stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;
const FEATURES = [
  { title: "It replies the way you do", text: "Estafette has read your old letters, on your computer. It knows you never write “best regards.”", figure: <Sketched><path d="M30 26h150v92H72l-22 20v-20H30z" fill="var(--paper)" /><path d="M50 52h96M50 72h110M50 92h52" /><path d="M250 30l-62 74-10 22 22-11 62-74zM238 44l12 11" fill="var(--card)" /><path d="M112 92h54" className="stroke-(--tint) stroke-[4]" /></Sketched> },
  { title: "You can pull back a sent letter", text: "For thirty seconds, it is still at the end of a string. Pull.", figure: <Sketched><path d="M156 38l100-14 12 66-102 18z" fill="var(--card)" /><path d="M158 40l60 26 38-40" /><path d="M160 74C110 60 120 118 80 104S50 60 20 96" className="stroke-(--tint)" /><path d="M20 96c-9 12 4 21 11 11" className="stroke-(--tint)" /><path d="M118 36h20M108 56h26M130 132h34" className="stroke-(--line)" /></Sketched> },
  { title: "It follows up for you", text: "No news since Tuesday? The letter climbs back onto the pile, with a polite note already written.", figure: <Sketched><path d="M40 60h110v72H40z" fill="var(--card)" /><path d="M40 60l55 42 55-42" /><path d="M176 96a44 44 0 1112 22" /><path d="M210 66v28l18 12" className="stroke-(--tint)" /><path d="M176 74v24h22" /></Sketched> },
  { title: "One no, once and for all", text: "You leave a mailing list, it does not come back under another name.", figure: <Sketched><path d="M54 24h88l-12 22 14 20-16 22 10 20-12 22H54z" fill="var(--card)" /><path d="M166 24h62v106h-78l12-22-10-20 16-22-14-20z" fill="var(--paper)" /><path d="M74 56h34M74 76h40M190 56h20M186 76h24" /><path d="M146 8v10M158 6v8M134 140v6" className="stroke-(--tint)" /></Sketched> },
  { title: "Written at night, sent in the morning", text: "You can reply at midnight and nobody has to know.", figure: <Sketched><path d="M20 126h240" /><path d="M84 126a38 38 0 0176 0z" fill="var(--tint)" className="stroke-(--tint)" /><path d="M122 62v10M72 82l8 8M172 82l-8 8M52 118h10M182 118h10" className="stroke-(--tint)" /><path d="M250 38a26 26 0 11-28-32 21 21 0 0028 32z" fill="var(--paper)" /></Sketched> },
] as const;

export function EstafettePage() {
  // The courier: a rider boiled down to three strokes and a mailbag.
  const sign = (
    <svg viewBox="0 0 32 32" aria-hidden className="size-8">
      <path d="M3 8.5h26v17H3z" className="fill-(--ink)" />
      <path d="M3 9l13 10L29 9" className="fill-none stroke-(--paper) stroke-[2.4]" />
      <path d="M1 29h14M5 5h16" className="stroke-(--tint) stroke-[2.4] [stroke-linecap:round]" />
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Estafette" mark={sign} links={LINKS} act={["Open my inbox", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden md:bg-[linear-gradient(90deg,var(--paper)_50%,var(--ink)_50%)]">
          {/* `--edge`: the edge of the site's column, measured from the edge of the screen. */}
          <div className="@container mx-auto max-w-[100rem] [--edge:max(2.6cqw,calc((100cqw-76rem)/2))]">
            <div className="grid md:grid-cols-2">
              <h1 className="col-span-full grid px-5 pt-10 text-[clamp(3.5rem,8.6vw,8.25rem)] leading-[0.86] font-semibold tracking-[-0.045em] sm:px-8 md:grid-cols-2 md:px-0 md:pt-9">
                <span className="md:ps-(--edge)">The same <br className="max-md:hidden" />inbox,</span> <span className="md:ps-8 md:text-(--paper) lg:ps-12">one hour <br className="max-md:hidden" />later</span>
              </h1>
              <div className="px-5 pt-7 sm:px-8 md:ps-(--edge)">
                <p className="max-w-[27em] text-[1.25rem] leading-snug">Estafette is email you sort from the keyboard. One letter, one key, and the next one is already there. The rest of the hour is yours.</p>
                <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Open my inbox</Go><Go kind="bare" href="#tournees" className="decoration-(--soft)!">Choose your rounds</Go></p>
              </div>
              <Sorting />
            </div>
          </div>
        </section>
        <Strip tone="card" title="In the mailbag" items={FEATURES} />
        <Rounds />
        {/* On the orange, the kit's secondary text lacks contrast: it takes the color of the text. */}
        <div className="contents [&_li[style]>p]:text-(--ink)">
        <PlanCards
          tone="card"
          title="Postage"
          best={1}
          plans={[
            { name: "Postcard", price: "€0", per: "forever", text: "One inbox, keyboard sorting, the three slots.", points: ["One address", "One round per day", "Thirty seconds of string"], act: "Get started" },
            { name: "Letter", price: "€9", per: "per month", text: "All your addresses in the same mailbag, and replies that sound like you.", points: ["Unlimited addresses", "As many rounds as you like", "Replies and follow-ups, already written", "Phone and computer"], act: "Open my inbox" },
            { name: "Post office", price: "€14", per: "per person per month", text: "A shared inbox, where two people no longer answer the same letter.", points: ["Everything in Letter", "Shared inboxes", "Who said what, and when"], act: "Bring your team" },
          ]}
        />
        </div>
        <ProofWall
          title="Received this morning, already cleared"
          voices={[
            { text: "My first coffee used to go cold. Now it is the inbox that is empty and the coffee that is hot.", who: "Basile Orsoni", role: "stationmaster" },
            { text: "Three keys. I spent more time choosing my profile picture.", who: "Mei Castaing", role: "interior designer" },
            { text: "I used to reply to everything, right away. I was very well liked and I got nothing else done. Two rounds a day, and nobody complained, except me, the first week.", who: "Clothilde Renard", role: "school principal" },
            { text: "I caught a letter at the twenty-ninth second. That is all I will say.", who: "Aymeric Faure", role: "country notary" },
            { text: "I sort mine in the elevator. It only goes up six floors.", who: "Rokia Dembélé", role: "construction manager" },
          ]}
          note="Sample correspondents. None of them exists, and neither do their letters."
        />
        <FaqSplit
          tone="card"
          title="General delivery"
          items={[
            ["Do I have to change my address?", "No. Estafette plugs into the one you have. If you leave, your letters are still with your email provider."],
            ["What if I hate the keyboard?", "Everything also works with a finger or a mouse. The stopwatch, though, does not lie."],
            ["Who reads my letters?", "You do. The suggested replies are prepared on your device, and nothing is sent until you press the key."],
            ["Where does the name come from?", "From the Italian staffetta, little stirrup. The estafette carried a dispatch on horseback from one relay to the next, without reading it, and without asking questions."],
          ]}
        />
        <EndBand tone="ink" title="It is 9:01&nbsp;am, and the coffee is still hot" lead="The first inbox is on us. So is the first hour, come to think of it." act={["Open my inbox", "#demo"]} />
      </main>
      <FootColumns name="Estafette" mark={sign} links={LINKS} line="One letter, one key, the next one." note="Demo page. Estafette, its customers and its prices are imaginary, and so is the mail shown here. The stopwatch, the pace and the average wait are measured and calculated right here. The origin of the name is true." />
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

/** True as long as part of the element is on screen. */
function useSeen(host: RefObject<Element | null>, part = 0.35): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: enough(el, part) });
    watch.observe(el);
    return () => watch.disconnect();
  }, [host, part]);
  return seen;
}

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

/** Notes of unequal lengths, laid out in columns. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
