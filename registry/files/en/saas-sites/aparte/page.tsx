"use client";

import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, memo, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffe3dc",
  card: "#fff6f3",
  ink: "#14224d",
  soft: "#4a5578",
  line: "#efbfb3",
  tint: "#c8371f",
  onTint: "#ffffff",
  display: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 22,
  press: 999,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 4,
};
const [CORAL, GLOW, SKIN, SHADE, NIGHT, RED, CLOTH] = ["#ff8468", "#ff9d84", "#ffd9c6", "#f2a288", "#14224d", "#c8371f", "#fff6f3"];

/** The message, word by word. A ~ in front of a word marks a hesitation: it can be taken out of the film. */
const SAID = "Paul, ~um, a quick aside before the meeting. The poster is lovely, really. But ~uh… look at the date: from ten meters away, you can’t read it. ~So, I doubled it and took the title down a notch. Tell me if that works for you, and we’ll call off the meeting.";
interface Word { text: string; sound: string; slip: boolean; from: number; to: number; next: number }
/** Each word lasts as long as its letters, then the punctuation catches its breath. */
const WORDS = SAID.split(" ").reduce<Word[]>((all, raw) => {
  const text = raw.replace("~", "");
  const sound = text.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
  const from = all.at(-1)?.next ?? 0.5;
  const to = from + 0.1 + sound.length * 0.062;
  return [...all, { text, sound, slip: raw.startsWith("~"), from, to, next: to + (/[.…]$/.test(text) ? 0.55 : /[,:]$/.test(text) ? 0.24 : 0.02) }];
}, []);
const LONG = (WORDS.at(-1)?.next ?? 0) + 0.5;
const wordAt = (t: number) => { const i = WORDS.findIndex((word) => t < word.next); return i < 0 ? WORDS.length - 1 : i; };
/** What the hesitations have taken up to this moment. */
const lostBy = (t: number) => WORDS.reduce((sum, { slip, from, next }) => (slip ? sum + Math.max(0, Math.min(t, next) - from) : sum), 0);
const when = (start: string) => WORDS.find(({ text }) => text.startsWith(start))?.from ?? 0;
const AT = { poster: when("But"), ring: when("date"), grown: when("doubled"), title: when("took"), face: when("Tell") };
const smooth = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** What the lips do for a letter: open, stretched, rounded. */
const LIPS = [["a", 1, 0.2, 0], ["e", 0.5, 0.5, 0], ["iy", 0.28, 1, 0], ["o", 0.66, 0, 0.8], ["u", 0.3, 0, 1], ["mbp", 0, 0.1, 0.1]] as const;
const shape = (t: number): readonly [number, number, number] => {
  const word = WORDS[wordAt(t)];
  if (!word || t < word.from || t > word.to) return [0, 0.35, 0];
  const letter = word.sound[Math.floor(((t - word.from) / (word.to - word.from)) * word.sound.length)] ?? "e";
  const [, open, wide, round] = LIPS.find(([keys]) => keys.includes(letter)) ?? ["", 0.3, 0.35, 0.1];
  return [open, wide, round];
};
/** A mouth doesn't jump from one letter to the next: the average of three neighboring moments. */
const mouth = (t: number) => { const near = [t - 0.05, t, t + 0.05].map(shape); return [0, 1, 2].map((k) => near.reduce((sum, one) => sum + (one[k] ?? 0), 0) / 3) as [number, number, number]; };

const BODY = "M34 800C48 668 118 624 222 594Q288 634 356 594C454 622 524 668 544 800Z";
const SLEEVE = "M-58 -4L60 -4L98 200L-76 200Z";
const BLINKS = [2.3, 5.6, 8.9, 12.4, 12.8, 15.9, 18.6];
/** Jeanne, in six flat colors. Her mouth follows the letters, her hand keeps the secret. */
function Bust({ t }: { t: number }) {
  const id = useId().replace(/\W/g, "");
  const [open, wide, round] = mouth(t);
  const [half, gap, corner] = [42 + 9 * wide - 16 * round, 3 + 28 * open, -6 * (1 - open)];
  const lid = Math.min(1, ...BLINKS.map((at) => Math.abs(t - at) / 0.1));
  const look = 6 * Math.sin(t * 0.7);
  const turn = `rotate(${(1.6 * Math.sin(t * 1.9) + 1.4 * Math.sin(t * 0.8) - 2.5).toFixed(2)} 288 570)`;
  const eye = (x: number) => `M${x - 30} 347Q${x - 4} ${347 - 30 * lid} ${x + 30} 342Q${x + 2} ${345 + 20 * lid} ${x - 30} 347Z`;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id={`${id}b`}><path d={BODY} /></clipPath>
        <clipPath id={`${id}s`}><path d={SLEEVE} /></clipPath>
        {[236, 340].map((x) => <clipPath key={x} id={`${id}${x}`}><path d={eye(x)} /></clipPath>)}
      </defs>
      <path transform={turn} d="M288 118C150 118 116 236 124 360C128 432 118 486 100 526C152 556 212 542 236 512H342C366 542 426 556 474 526C458 486 446 432 450 360C458 236 426 118 288 118Z" fill={NIGHT} />
      <path d="M236 460L224 598Q288 642 354 598L342 460Z" fill={SHADE} />
      <path d={BODY} fill={CLOTH} />
      <path clipPath={`url(#${id}b)`} d={[0, 1, 2, 3, 4].map((i) => `M10 ${676 + i * 38}Q289 ${628 + i * 38} 568 ${676 + i * 38}`).join("")} fill="none" stroke={NIGHT} strokeWidth="17" strokeLinecap="butt" />
      <g transform={turn}>
        <path d="M178 290C172 404 204 502 288 514C370 502 400 404 396 290C388 200 188 200 178 290Z" fill={SKIN} />
        <path d="M300 230L393 240L397 290C401 405 371 504 288 515C326 486 330 452 312 424L324 398Q320 386 308 372Z" fill={SHADE} />
        <circle cx="206" cy="404" r="22" fill="#ff9f8a" /><circle cx="368" cy="404" r="20" fill="#e98468" />
        {[236, 340].map((x) => (
          <g key={x}>
            <path d={eye(x)} fill="#fff" />
            <g clipPath={`url(#${id}${x})`}><circle cx={x + look} cy="345" r="14.5" fill={NIGHT} /><circle cx={x + look + 5} cy="340" r="4" fill="#fff" /></g>
            <path d={`M${x - 30} 347Q${x - 4} ${347 - 30 * lid} ${x + 30} 342${x > 288 ? "l12-9" : ""}${x < 288 ? `M${x - 30} 347l-12-7` : ""}`} fill="none" stroke={NIGHT} strokeWidth="7" />
          </g>
        ))}
        <path d="M274 408Q288 419 303 408" fill="none" stroke="#d9785c" strokeWidth="5" />
        <g transform="translate(288 456)">
          <path d={`M${-half} ${corner}C${-half * 0.6} ${-14 - gap * 0.35} -18 ${-20 - gap * 0.4} -8 ${-18 - gap * 0.4}Q0 ${-13 - gap * 0.4} 8 ${-18 - gap * 0.4}C18 ${-20 - gap * 0.4} ${half * 0.6} ${-14 - gap * 0.35} ${half} ${corner}C${half * 0.55} ${17 + gap} ${-half * 0.55} ${17 + gap} ${-half} ${corner}Z`} fill={RED} />
          <path d={`M${8 - half} ${corner}Q0 ${-gap * 0.75} ${half - 8} ${corner}Q0 ${gap * 1.15 + 4} ${8 - half} ${corner}Z`} fill="#5a1022" />
          {open > 0.2 && <path d={`M${18 - half} ${-gap * 0.12}Q0 ${-gap * 0.7} ${half - 18} ${-gap * 0.12}Q0 ${gap * 0.12} ${18 - half} ${-gap * 0.12}Z`} fill="#fff" />}
        </g>
        <path d="M150 424C136 226 188 134 288 134C388 134 440 226 426 424L400 440C400 372 396 326 388 292C340 307 234 307 188 292C180 326 176 372 176 440Z" fill={NIGHT} />
        <path d="M204 206C244 170 326 164 374 198C326 184 248 188 204 206Z" fill="#33488f" />
        <path d="M152 440v18" stroke="#ffd166" strokeWidth="4" /><circle cx="152" cy="480" r="22" fill="#ffd166" />
      </g>
      <g transform={`translate(${472 + 3 * Math.sin(t * 1.9)} 602) rotate(${(-13 + 1.6 * Math.sin(t * 1.9 + 0.6)).toFixed(2)})`}>
        <path d="M-46 -58L-104 -116" stroke={SHADE} strokeWidth="31" />
        <path d={SLEEVE} fill={CLOTH} stroke={CLOTH} strokeWidth="16" />
        <path clipPath={`url(#${id}s)`} d={[34, 72, 110, 148, 186].map((y) => `M-90 ${y}H120`).join("")} stroke={NIGHT} strokeWidth="17" strokeLinecap="butt" />
        <path d="M-46 0C-60 -48 -62 -88 -58 -122H60C64 -84 58 -44 46 0Z" fill={SKIN} />
        <path d="M46 0C58 -44 64 -84 60 -122H34C40 -80 32 -36 18 0Z" fill={SHADE} />
        {[212, 238, 230, 196].map((tall, i) => (
          <g key={tall}>
            <rect x={-59 + i * 30} y={-tall} width="29.5" height={tall - 90} rx="14.75" fill={i === 3 ? SHADE : SKIN} />
            <rect x={-52 + i * 30} y={6 - tall} width="15.5" height="21" rx="7.5" fill={RED} />
            {i > 0 && <path d={`M${-59 + i * 30} -104V${22 - Math.min(tall, [212, 238, 230, 196][i - 1] ?? tall)}`} stroke="#e08a6e" strokeWidth="3" />}
          </g>
        ))}
      </g>
    </g>
  );
}

/** The curtain she stepped out of. */
const FOLDS = Array.from({ length: 7 }, (_, i) => `M${456 + i * 36} -60C${428 + i * 37} 180 ${488 + i * 36} 430 ${428 + i * 42} 830H${452 + i * 42}C${504 + i * 36} 430 ${456 + i * 37} 180 ${474 + i * 36} -60Z`);
const Stage = () => (
  <>
    <path d="M-300 -300H920V1060H-300Z" fill={CORAL} />
    <circle cx="272" cy="330" r="286" fill={GLOW} />
    <path d="M438 -60C410 180 470 430 404 830H980V-60Z" fill={RED} />
    {FOLDS.map((d) => <path key={d} d={d} fill="#a12711" />)}
  </>
);
/** The poster she is talking about. The date doubles when she says so, not before. */
function Affiche({ t }: { t: number }) {
  const [ring, more, less] = [smooth((t - AT.ring) / 0.9), 1 + smooth((t - AT.grown) / 0.8), 1 - 0.13 * smooth((t - AT.title) / 0.8)];
  return (
    <g fontWeight="800" letterSpacing="-0.045em" fill={NIGHT}>
      <path d="M-300 -300H920V1060H-300Z" fill="#ffd166" />
      <path d="M-20 -8Q310 92 640 -14" fill="none" stroke={NIGHT} strokeWidth="4" />
      {[CORAL, CLOTH, RED, CORAL, CLOTH].map((tone, i) => {
        const u = 0.14 + i * 0.18;
        return (
          <g key={u} transform={`translate(${-20 + 660 * u} ${-8 * (1 - u) ** 2 + 184 * u * (1 - u) - 14 * u * u}) rotate(${(4 * Math.sin(t * 1.3 + i * 1.7)).toFixed(2)})`} stroke={NIGHT} strokeWidth="3">
            <ellipse cy="42" rx="33" ry="35" fill={tone} />
            <path d="M-28 24Q0 34 28 24M-33 42Q0 54 33 42M-28 60Q0 70 28 60M0 0V8M0 78V96" fill="none" />
            <path d="M-12 8H12M-12 77H12" strokeWidth="7" />
          </g>
        );
      })}
      <g transform={`translate(102 386) scale(${less})`} fontSize="104">{["The big", "block", "party"].map((line, i) => <text key={line} y={(i - 2) * 89}>{line}</text>)}</g>
      <g transform={`translate(304 546) scale(${more})`} fontSize="20" letterSpacing="-0.02em"><text y="-24">June 14, 8&nbsp;pm</text><text>Main Street</text></g>
      <ellipse cx={304 + 48 * more} cy={546 - 16 * more} rx={48 * more + 26} ry={22 * more + 14} pathLength="1" transform={`rotate(-4 ${304 + 48 * more} 520)`} fill="none" stroke={RED} strokeWidth="7" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - ring} opacity={ring > 0 ? 1 : 0} />
    </g>
  );
}

const MOODS = {
  love: ["Love it", RED, "M12 20C6 15.5 3.5 12.5 3.5 9A4.3 4.3 0 0112 7.5 4.3 4.3 0 0120.5 9C20.5 12.5 18 15.5 12 20z"],
  yes: ["Agreed", "#1f6f5c", "M5 12.5l4.5 4.5L19 7.5"],
  ask: ["A question", "#7a4a00", "M8.5 9.5a3.5 3.5 0 117 0c0 2.5-3.5 2.5-3.5 5M12 18.5v.01"],
  oh: ["Hang on", NIGHT, "M12 4.5v9.5M12 18.5v.01"],
} as const;
type Mood = keyof typeof MOODS;
interface Mark { at: number; mood: Mood; who: string }
const Pin = ({ mood, className }: { mood: Mood; className?: string }) => <svg viewBox="0 0 24 24" aria-hidden className={join("rounded-full stroke-[#fff] stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]", className)} style={{ background: MOODS[mood][1] }}><path transform="translate(12 12) scale(0.66) translate(-12 -12)" d={MOODS[mood][2]} fill={mood === "love" ? "#fff" : "none"} /></svg>;

/** The film: her face, then the poster with her face in a small circle. Everything depends on the moment, so it can be rewound. */
function Film({ t, marks }: { t: number; marks: readonly Mark[] }) {
  const id = useId().replace(/\W/g, "");
  const small = smooth((t - AT.poster) / 0.8) * (1 - smooth((t - AT.face) / 0.8));
  const [r, s] = [660 * (80 / 660) ** small, 1 - 0.63 * small];
  const [x, y] = [288 - 102 * small, 380 + 98 * small];
  return (
    <svg viewBox="0 0 620 760" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 size-full">
      <clipPath id={id}><circle cx={x} cy={y} r={r} /></clipPath>
      {small > 0 && <Affiche t={t} />}
      <g clipPath={`url(#${id})`}><g transform={`translate(${x - 288 * s} ${y - 380 * s}) scale(${s})`}><Stage /><Bust t={t} /></g></g>
      {small > 0 && <circle cx={x} cy={y} r={r} fill="none" stroke={CLOTH} strokeWidth={9 * small} />}
      {marks.map(({ at, mood }, i) => {
        const part = (t - at) / 1.8;
        return part >= 0 && part < 1 && <g key={i} transform={`translate(${520 + 14 * Math.sin(part * 7 + i)} ${470 - 250 * part}) scale(${(0.6 + 1.4 * smooth(part * 5)) * 1.2})`} opacity={1 - smooth((part - 0.6) / 0.4)}><circle r="16" fill={MOODS[mood][1]} /><path transform="scale(0.86) translate(-12 -12)" d={MOODS[mood][2]} fill={mood === "love" ? "#fff" : "none"} stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></g>;
      })}
    </svg>
  );
}

/** The voice, in bars: tall when the mouth opens. */
const BARS = Array.from({ length: 112 }, (_, i) => {
  const t = ((i + 0.5) / 112) * LONG;
  const word = WORDS[wordAt(t)];
  const tall = word && t >= word.from && t <= word.to ? 5 + 13 * mouth(t)[0] : 1.5;
  return { slip: !!word?.slip && t >= word.from, d: `M${2 + i * 4} ${20 - tall}V${20 + tall}` };
});
const Wave = ({ clean, className, part = 1 }: { clean: boolean; className: string; part?: number }) => (
  <svg viewBox="0 0 448 40" preserveAspectRatio="none" aria-hidden className={join("absolute inset-0 size-full fill-none stroke-[2.6] [stroke-linecap:round] *:[vector-effect:non-scaling-stroke]", className)} style={{ clipPath: `inset(0 ${(1 - part) * 100}% 0 0)` }}>
    <path d={BARS.filter(({ slip }) => !slip).map(({ d }) => d).join("")} />
    {!clean && <path d={BARS.filter(({ slip }) => slip).map(({ d }) => d).join("")} />}
  </svg>
);

/** The text of the message. Tapping a word leads to the moment it is said; on the keyboard, the arrow keys move from one word to the next. */
const Script = memo(function Script({ now, clean, marks, onSeek }: { now: number; clean: boolean; marks: readonly Mark[]; onSeek: (t: number) => void }) {
  const host = useRef<HTMLParagraphElement>(null);
  const step = (event: KeyboardEvent, i: number) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const next = way ? WORDS[i + way] : undefined;
    if (!way || !next) return;
    event.preventDefault();
    onSeek(next.from);
    host.current?.querySelectorAll("button")[i + way]?.focus();
  };
  const at = Math.max(0, now);
  return (
    <p ref={host} role="group" aria-label="Text of the message" className="text-[1.25rem] leading-[1.9] text-wrap">
      {WORDS.map(({ text, slip, from }, i) => (
        <span key={from} className="relative">
          <button type="button" tabIndex={i === at ? 0 : -1} aria-current={i === now} onClick={() => onSeek(from)} onKeyDown={(event) => step(event, i)} className={join(RING, "-mx-1 cursor-pointer rounded-[7px] px-1", i === now ? "bg-(--tint) text-(--on-tint)" : i < now ? "text-(--ink)" : "text-(--soft) hover:text-(--ink)", slip && clean && "line-through decoration-2")}>{text}</button>
          {marks.filter((mark) => wordAt(mark.at) === i).slice(-1).map(({ mood }) => <Pin key={mood} mood={mood} className="absolute -top-4 right-0 size-4.5" />)}{" "}
        </span>
      ))}
    </p>
  );
});

function Message({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [clean, setClean] = useState(false);
  const [marks, setMarks] = useState<readonly Mark[]>([{ at: when("lovely") + 0.3, mood: "love", who: "Paul" }, { at: when("meters") + 0.2, mood: "oh", who: "Salomé" }]);
  const seen = useSeen(host, 0.1);
  const running = playing && t < LONG;
  useEffect(() => {
    if (!running || !seen) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const by = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      setT((was) => {
        const word = WORDS[wordAt(was + by)];
        return Math.min(LONG, clean && word?.slip && was + by >= word.from ? word.next : was + by);
      });
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [running, seen, clean]);
  useTour(host, [[1100, () => setPlaying(true)]], 0.2);
  const seek = useCallback((to: number) => setT(to), []);
  const edited = (at: number) => at - (clean ? lostBy(at) : 0);
  const word = WORDS[wordAt(t)];
  const mine = marks.filter(({ who }) => who === "You").at(-1);
  return (
    <div ref={host} data-part="demo" id="demo" className="grid gap-x-10 lg:min-h-[max(46rem,100svh)] lg:grid-cols-[1fr_1.16fr] lg:grid-rows-[auto_1fr]">
      <div className="px-5 pt-10 sm:px-8 lg:ps-[max(3rem,calc((100vw-90rem)/2))] lg:pe-0 lg:pt-14">{children}</div>
      <div className="relative max-lg:mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="relative aspect-[4/5] max-h-[80svh] w-full bg-(--tint) [clip-path:ellipse(86%_100%_at_50%_100%)] lg:absolute lg:inset-0 lg:aspect-auto lg:max-h-none lg:[clip-path:ellipse(100%_84%_at_100%_50%)]">
          <div className="absolute inset-0 [clip-path:ellipse(93.4%_calc(100%_-_1.125rem)_at_50%_100%)] lg:[clip-path:ellipse(calc(100%_-_1.75rem)_92%_at_100%_50%)]"><Film t={t} marks={marks} /></div>
        </div>
        <div className="relative mx-3 -mt-6 rounded-(--round) bg-(--card) p-4 sm:mx-8 lg:absolute lg:start-[22%] lg:end-6 lg:bottom-6 lg:m-0">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <span className="flex items-center gap-3.5">
              <Act aria-label={running ? "Pause" : "Play Jeanne’s message"} onClick={() => { if (!running && t >= LONG) setT(0); setPlaying(!running); }} className="size-12 px-0!"><Glyph name={running ? "pause" : "play"} className="size-5 fill-current" /></Act>
              <span className="text-[0.9375rem] tabular-nums"><b className="text-[1.125rem]">{clock(edited(t))}</b> of {clock(edited(LONG))}</span>
            </span>
            <span role="group" aria-label="React to this second" className="flex gap-1.5">
              {(Object.keys(MOODS) as Mood[]).map((mood) => <button key={mood} type="button" aria-label={MOODS[mood][0]} title={MOODS[mood][0]} onClick={() => setMarks([...marks, { at: t, mood, who: "You" }])} className={join(RING, "size-11 cursor-pointer rounded-full transition-[scale] duration-150 hover:scale-110 active:scale-90 motion-reduce:transition-none")}><Pin mood={mood} className="size-full" /></button>)}
            </span>
          </div>
          <div className="relative mt-5 h-12 rounded-[8px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-(--ink)">
            <Wave clean={clean} className="stroke-(--line)" />
            <Wave clean={clean} className="stroke-(--tint)" part={t / LONG} />
            <input type="range" aria-label="Position in the message" aria-valuetext={`${clock(edited(t))}, ${word?.text ?? ""}`} min={0} max={LONG} step={0.05} value={t} onChange={(event) => { setT(event.currentTarget.valueAsNumber); setPlaying(false); }} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0" />
            {marks.map(({ at, mood }, i) => <span key={i} className="pointer-events-none absolute -top-3 -translate-x-1/2" style={{ left: `${(at / LONG) * 100}%` }}><Pin mood={mood} className="size-5" /></span>)}
          </div>
          <p aria-live="polite" className="mt-2 text-[0.9375rem] text-(--soft)">{mine ? `“${MOODS[mine.mood][0]}” at ${clock(edited(mine.at))}, on “${WORDS[wordAt(mine.at)]?.text.replace(/[\s.,:…]+$/, "") ?? ""}.”` : "This page has no sound: read her lips."}</p>
        </div>
      </div>
      <div className="self-end px-5 pt-10 pb-10 sm:px-8 lg:ps-[max(3rem,calc((100vw-90rem)/2))] lg:pe-0">
        <p className="mb-2 font-semibold">Jeanne, aside, to Paul</p>
        <Script now={t >= (WORDS[0]?.from ?? 0) ? wordAt(t) : -1} clean={clean} marks={marks} onSeek={seek} />
        <div className="mt-3 max-w-md border-t border-(--line) pt-1"><Flip label={<>Cut the ums and uhs<span className="text-(--soft)">, {lostBy(LONG).toFixed(1)} seconds shorter</span></>} on={clean} onChange={setClean} /></div>
      </div>
    </div>
  );
}

const spent = (min: number) => (min < 60 ? `${min}\u00a0min` : `${Math.floor(min / 60)}\u00a0hr${min % 60 ? ` ${min % 60}\u00a0min` : ""}`);
/** A slice of dial: `part` of an hour, starting from noon. */
const slice = (x: number, y: number, r: number, part: number) => {
  const a = Math.min(0.9999, part) * Math.PI * 2;
  return `M${x.toFixed(1)} ${y.toFixed(1)}v${-r}A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${(x + r * Math.sin(a)).toFixed(1)} ${(y - r * Math.cos(a)).toFixed(1)}Z`;
};
/** The meeting room seen from the ceiling, empty: in front of each chair, the plate of time it would have cost. */
function Room() {
  const [people, setPeople] = useState(8);
  const [minutes, setMinutes] = useState(30);
  const [message, setMessage] = useState(3);
  const [big, small] = [useGlide(minutes, 400), useGlide(message, 400)];
  return (
    <Part name="extra" tone="ink" className="overflow-hidden" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
      <svg viewBox="0 0 680 450" role="img" aria-label={`A table and ${people} empty chairs, seen from the ceiling`} className="w-full">
        <ellipse cx="340" cy="225" rx="226" ry="126" fill={CORAL} />
        <g transform="rotate(-9 340 225)"><path d="M308 184h64v82h-64z" fill="#ffd166" /><path d="M317 202h34M317 215h28M317 228h38" stroke={NIGHT} strokeWidth="7" /><path d="M340 252h22" stroke={RED} strokeWidth="5" /></g>
        {Array.from({ length: people }, (_, i) => {
          const a = -Math.PI / 2 + ((i + 0.5) / people) * Math.PI * 2;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          const [px, py] = [340 + 184 * c, 225 + 90 * s];
          return (
            <g key={i}>
              <g transform={`translate(${(340 + 276 * c).toFixed(1)} ${(225 + 176 * s).toFixed(1)}) rotate(${((Math.atan2(s / 176, c / 276) * 180) / Math.PI + 90).toFixed(1)})`}><rect x="-26" y="-22" width="52" height="46" rx="14" fill={CLOTH} /><path d="M-26 -20Q0 -36 26 -20" fill="none" stroke={RED} strokeWidth="11" strokeLinecap="round" /></g>
              <circle cx={px} cy={py} r="20" fill="#fff" /><path d={slice(px, py, 20, big / 60)} fill={NIGHT} /><path d={slice(px, py, 20, small / 60)} fill="#ffd166" />
            </g>
          );
        })}
      </svg>
      <div>
        <Title>The meeting that never happened</Title>
        <Lead className="mt-5">In front of each chair, the slice of an hour the meeting would have taken. In yellow, your message’s share.</Lead>
        <div className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-1">
          <Dial label="Around the table" shown={`${people} people`} value={people} min={3} max={14} onChange={setPeople} />
          <Dial label="Length of the meeting" shown={spent(minutes)} value={minutes} min={15} max={60} step={5} onChange={setMinutes} />
          <Dial label="Length of the message" shown={spent(message)} value={message} min={1} max={10} onChange={setMessage} />
        </div>
        <p aria-live="polite" className="mt-6"><b className="block font-(family-name:--display) text-[clamp(3.25rem,7vw,5.5rem)] leading-none tracking-[-0.05em]">{spent(people * (minutes - message))}</b><span className="mt-3 block text-(--soft)">given back to the team: {spent(people * minutes)} of meeting versus {spent(people * message)} of message, you included. Time spent looking for the room isn’t counted.</span></p>
      </div>
    </Part>
  );
}

const Panel = ({ children, className }: { children: ReactNode; className?: string }) => <div aria-hidden className={join("relative overflow-hidden rounded-(--round) bg-(--card)", className)}>{children}</div>;
const [LOVED, TAKES] = [when("lovely") + 0.33, [1, when("um") + 0.1, when("um") + 0.25, 2.6, 4.1]];
const Curtain = ({ className }: { className: string }) => <svg viewBox="410 -60 260 890" preserveAspectRatio="none" aria-hidden className={join("absolute inset-y-0 h-full w-[17%] max-md:hidden", className)}><path d="M438 -60C410 180 470 430 404 830H980V-60Z" fill={RED} />{FOLDS.map((d) => <path key={d} d={d} fill="#a12711" />)}</svg>;

export function ApartePage() {
  const mark = <svg viewBox="0 0 32 24" aria-hidden className="h-6 w-8 fill-none stroke-(--ink) stroke-[3.4] [stroke-linecap:round]"><path d="M9 2.5C3.5 8 3.5 16 9 21.5M23 2.5C28.5 8 28.5 16 23 21.5" /><circle cx="16" cy="12" r="4.4" className="fill-(--tint) stroke-none" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Aparté" mark={mark} links={[["The message", "#demo"], ["What you gain", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Record", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="overflow-hidden">
            <Message>
              <h1 className="text-[clamp(2.75rem,5.7vw,6rem)] leading-[0.95] font-extrabold tracking-[-0.055em]">Say it out loud, without calling a meeting</h1>
              <p className="mt-5 max-w-md text-[1.1875rem] leading-snug text-(--soft)">A message filmed in one take. Everyone watches it when it suits them and answers on the second that matters.</p>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Record a message</Go><Go kind="bare" href="#fonctions">What you gain</Go></p>
            </Message>
          </section>
          <Room />
          <Rows
            title="Keep the voice, toss the rest"
            items={[
              { title: "The text cuts the film", text: "Strike out a word, and the picture goes with it. No scissors, no layers, no forty-minute tutorial.", figure: <Panel className="p-6 sm:p-8"><p className="text-[1.375rem] leading-snug font-semibold">“Paul, <s className="text-(--soft) decoration-(--tint) decoration-3">um</s> a quick aside before the meeting.”</p><div className="mt-8 flex gap-1.5 pb-6">{TAKES.map((t, i) => <svg key={t} viewBox="110 100 380 520" className={join("min-w-0 flex-1 rounded-[8px]", (i === 1 || i === 2) && "origin-bottom translate-y-5 opacity-55")} style={{ rotate: i === 1 ? "-7deg" : i === 2 ? "5deg" : undefined }}><Stage /><Bust t={t} />{(i === 1 || i === 2) && <path d="M110 620L490 100" stroke={CLOTH} strokeWidth="14" />}</svg>)}</div></Panel> },
              { title: "Answers land on the exact second", text: "No more “at some point you said that thing.” The question hangs on the word, and so does the answer.", figure: <Panel className="@container bg-(--tint) p-6 text-(--ink) sm:p-8"><svg viewBox="130 150 320 320" className="size-36 rounded-full border-6 border-(--card) @min-[26rem]:size-44"><Stage /><Bust t={6.2} /></svg><div className="mt-5 grid gap-2.5 text-[1.0625rem] @min-[26rem]:absolute @min-[26rem]:inset-y-8 @min-[26rem]:end-8 @min-[26rem]:mt-0 @min-[26rem]:w-[52%] @min-[26rem]:content-center">{([["Salomé", clock(when("meters")), "What about all caps?"], ["Jeanne", clock(when("meters")), "Tried it: they shout."], ["Paul", clock(when("doubled")), "Perfect. Printing it now."]] as const).map(([who, at, text], i) => <p key={text} className={join("w-fit rounded-[18px] bg-(--card) px-4 py-2.5 leading-snug", i === 1 && "ms-6")}><b>{who}</b> <span className="text-[0.9375rem] text-(--soft) tabular-nums">at {at}</span><br />{text}</p>)}</div></Panel> },
              { title: "People can read you, even on mute", text: "The train, the library, a sleeping child: the subtitles are there before anyone thinks of them.", figure: <Panel className="aspect-[4/3]"><svg viewBox="196 392 184 138" className="absolute inset-0 size-full"><Stage /><Bust t={LOVED} /></svg><p className="absolute inset-x-0 bottom-6 text-center"><span className="rounded-[10px] bg-(--ink) box-decoration-clone px-3 py-1.5 text-[1.25rem] font-semibold text-(--paper)">The poster is lovely, really.</span></p></Panel> },
            ]}
          />
          <ProofStories
            tone="card"
            title="Three rooms returned to silence"
            stories={[
              { who: "Vasseur Printing", before: "Every Monday, forty minutes for seven people to choose a paper nobody had touched.", after: "Two minutes of film, the paper under the lamp. On Mondays, they print." },
              { who: "Canal Daycare", before: "The evening handover happened in the hallway, coat in hand.", after: "One message at six in the evening. The morning team plays it over coffee." },
              { who: "Okafor & Partners", before: "Three time zones, and always somebody in pajamas.", after: "Everyone answers in daylight. The pajamas no longer appear in the minutes." },
            ]}
            note="Sample teams and stories, made up for this page."
          />
          <PlanCards
            title="Speak softly, spend little"
            best={1}
            plans={[
              { name: "Whisper", price: "€0", per: "forever", text: "For trying it out, and for people of few words.", points: ["Twenty-five saved messages", "Five minutes each", "Subtitles in English"], act: "Record" },
              { name: "Dialogue", price: "€7", per: "per month", text: "Per person, for a team that talks back.", points: ["Unlimited messages", "Editing by text", "Reactions and replies, down to the second"], act: "Try it" },
              { name: "Monologue", price: "€13", per: "per month", text: "Per person, when you have a lot to say.", points: ["Everything in Dialogue", "Translated subtitles", "Links that expire on the date you choose"], act: "Try it" },
            ]}
            note="The first two weeks are on us. Watching a message is free, no account needed."
          />
          <FaqTalk
            tone="card"
            title="Between us"
            items={[
              ["What if I stumble over my words?", "So much the better, people will recognize you. And if you insist, the “ums” come out in one click, just like at the top of this page."],
              ["Do I have to show my face?", "No. The screen alone, the voice alone or your face in a small circle: you choose, and you can change your mind afterward."],
              ["Who can watch?", "The people you give the link to. You can cut it off at any time, even once it’s out there."],
              ["When should we still meet in person?", "For bad news, an argument or a birthday. On those days, book the big room."],
            ]}
          />
          {/* Two short lines: the title stays between the curtains, at every width. */}
          <div className="[&_h2]:max-w-[9em]">
            <EndCard title="Step aside for two minutes" lead="One take is enough. Botched it? Nobody will ever know." act={["Record a message", "#haut"]} art={<><Curtain className="left-0 -scale-x-100" /><Curtain className="right-0" /></>} />
          </div>
        </main>
        <FootLine name="Aparté" mark={mark} links={[["The message", "#demo"], ["What you gain", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Aparté, Jeanne, her message, the teams and the prices are imaginary. What’s true: every word lasts as long as its letters, and the mouth, the poster and the reactions all follow that same clock." />
      </div>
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

/** A rail on the left on large screens, a bar at the top elsewhere. The page shifts to match: `RAILED` on its content. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Main" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
        <Brand name={name} mark={mark} className="lg:mb-6" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(LINK, "max-lg:hidden")}>{label}</a>)}
        <Go href={act[1]} className="mt-auto max-lg:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="lg:hidden" />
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
