"use client";

import { memo, useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { EndCard, FootLine } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavRail, RAILED } from "../kit/nav";
import { Act, Dial, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useGlide, useSeen, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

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

/** Le message, mot à mot. Un ~ devant un mot dit qu'il hésite : on pourra le retirer du film. */
const SAID = "Paul, ~euh, un aparté avant la réunion. L’affiche est belle, vraiment. Mais ~hum… regardez la date\u00a0: à dix mètres, on ne la lit plus. ~Bon, je l’ai doublée, et j’ai baissé le titre d’un cran. Dites-moi si cela vous va, et l’on annule la réunion.";
interface Word { text: string; sound: string; slip: boolean; from: number; to: number; next: number }
/** Chaque mot dure ce que durent ses lettres, puis la ponctuation reprend son souffle. */
const WORDS = SAID.split(" ").reduce<Word[]>((all, raw) => {
  const text = raw.replace("~", "");
  const sound = text.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
  const from = all.at(-1)?.next ?? 0.5;
  const to = from + 0.1 + sound.length * 0.062;
  return [...all, { text, sound, slip: raw.startsWith("~"), from, to, next: to + (/[.…]$/.test(text) ? 0.55 : /[,:]$/.test(text) ? 0.24 : 0.02) }];
}, []);
const LONG = (WORDS.at(-1)?.next ?? 0) + 0.5;
const wordAt = (t: number) => { const i = WORDS.findIndex((word) => t < word.next); return i < 0 ? WORDS.length - 1 : i; };
/** Ce que les hésitations ont pris jusqu'à cet instant. */
const lostBy = (t: number) => WORDS.reduce((sum, { slip, from, next }) => (slip ? sum + Math.max(0, Math.min(t, next) - from) : sum), 0);
const when = (start: string) => WORDS.find(({ text }) => text.startsWith(start))?.from ?? 0;
const AT = { poster: when("Mais"), ring: when("date"), grown: when("doublée"), title: when("baissé"), face: when("Dites") };
const smooth = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** Ce que font les lèvres pour une lettre : ouverture, étirement, arrondi. */
const LIPS = [["a", 1, 0.2, 0], ["e", 0.5, 0.5, 0], ["iy", 0.28, 1, 0], ["o", 0.66, 0, 0.8], ["u", 0.3, 0, 1], ["mbp", 0, 0.1, 0.1]] as const;
const shape = (t: number): readonly [number, number, number] => {
  const word = WORDS[wordAt(t)];
  if (!word || t < word.from || t > word.to) return [0, 0.35, 0];
  const letter = word.sound[Math.floor(((t - word.from) / (word.to - word.from)) * word.sound.length)] ?? "e";
  const [, open, wide, round] = LIPS.find(([keys]) => keys.includes(letter)) ?? ["", 0.3, 0.35, 0.1];
  return [open, wide, round];
};
/** Une bouche ne saute pas d'une lettre à l'autre : la moyenne de trois instants voisins. */
const mouth = (t: number) => { const near = [t - 0.05, t, t + 0.05].map(shape); return [0, 1, 2].map((k) => near.reduce((sum, one) => sum + (one[k] ?? 0), 0) / 3) as [number, number, number]; };

const BODY = "M34 800C48 668 118 624 222 594Q288 634 356 594C454 622 524 668 544 800Z";
const SLEEVE = "M-58 -4L60 -4L98 200L-76 200Z";
const BLINKS = [2.3, 5.6, 8.9, 12.4, 12.8, 15.9, 18.6];
/** Jeanne, en six aplats. Sa bouche suit les lettres, sa main garde le secret. */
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

/** Le rideau d'où elle est sortie. */
const FOLDS = Array.from({ length: 7 }, (_, i) => `M${456 + i * 36} -60C${428 + i * 37} 180 ${488 + i * 36} 430 ${428 + i * 42} 830H${452 + i * 42}C${504 + i * 36} 430 ${456 + i * 37} 180 ${474 + i * 36} -60Z`);
const Stage = () => (
  <>
    <path d="M-300 -300H920V1060H-300Z" fill={CORAL} />
    <circle cx="272" cy="330" r="286" fill={GLOW} />
    <path d="M438 -60C410 180 470 430 404 830H980V-60Z" fill={RED} />
    {FOLDS.map((d) => <path key={d} d={d} fill="#a12711" />)}
  </>
);
/** L'affiche dont elle parle. La date double quand elle le dit, pas avant. */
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
      <g transform={`translate(102 386) scale(${less})`} fontSize="104">{["Le grand", "bal des", "voisins"].map((line, i) => <text key={line} y={(i - 2) * 89}>{line}</text>)}</g>
      <g transform={`translate(304 546) scale(${more})`} fontSize="20" letterSpacing="-0.02em"><text y="-24">14 juin, 20&nbsp;h</text><text>place Verte</text></g>
      <ellipse cx={304 + 48 * more} cy={546 - 16 * more} rx={48 * more + 26} ry={22 * more + 14} pathLength="1" transform={`rotate(-4 ${304 + 48 * more} 520)`} fill="none" stroke={RED} strokeWidth="7" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - ring} opacity={ring > 0 ? 1 : 0} />
    </g>
  );
}

const MOODS = {
  love: ["J’aime", RED, "M12 20C6 15.5 3.5 12.5 3.5 9A4.3 4.3 0 0112 7.5 4.3 4.3 0 0120.5 9C20.5 12.5 18 15.5 12 20z"],
  yes: ["D’accord", "#1f6f5c", "M5 12.5l4.5 4.5L19 7.5"],
  ask: ["Une question", "#7a4a00", "M8.5 9.5a3.5 3.5 0 117 0c0 2.5-3.5 2.5-3.5 5M12 18.5v.01"],
  oh: ["Attendez", NIGHT, "M12 4.5v9.5M12 18.5v.01"],
} as const;
type Mood = keyof typeof MOODS;
interface Mark { at: number; mood: Mood; who: string }
const Pin = ({ mood, className }: { mood: Mood; className?: string }) => <svg viewBox="0 0 24 24" aria-hidden className={join("rounded-full stroke-[#fff] stroke-[2.6] [stroke-linecap:round] [stroke-linejoin:round]", className)} style={{ background: MOODS[mood][1] }}><path transform="translate(12 12) scale(0.66) translate(-12 -12)" d={MOODS[mood][2]} fill={mood === "love" ? "#fff" : "none"} /></svg>;

/** Le film : son visage, puis l'affiche avec son visage dans une pastille. Tout dépend de l'instant, on peut donc le rembobiner. */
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

/** La voix, en barres : hautes quand la bouche s'ouvre. */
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

/** Le texte du message. Un mot touché mène à l'instant où il est dit ; au clavier, les flèches passent d'un mot à l'autre. */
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
    <p ref={host} role="group" aria-label="Texte du message" className="text-[1.25rem] leading-[1.9] text-wrap">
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
  const [marks, setMarks] = useState<readonly Mark[]>([{ at: when("belle") + 0.3, mood: "love", who: "Paul" }, { at: when("mètres") + 0.2, mood: "oh", who: "Salomé" }]);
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
  const mine = marks.filter(({ who }) => who === "Vous").at(-1);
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
              <Act aria-label={running ? "Mettre en pause" : "Écouter Jeanne"} onClick={() => { if (!running && t >= LONG) setT(0); setPlaying(!running); }} className="size-12 px-0!"><Glyph name={running ? "pause" : "play"} className="size-5 fill-current" /></Act>
              <span className="text-[0.9375rem] tabular-nums"><b className="text-[1.125rem]">{clock(edited(t))}</b> sur {clock(edited(LONG))}</span>
            </span>
            <span role="group" aria-label="Réagir à cette seconde" className="flex gap-1.5">
              {(Object.keys(MOODS) as Mood[]).map((mood) => <button key={mood} type="button" aria-label={MOODS[mood][0]} title={MOODS[mood][0]} onClick={() => setMarks([...marks, { at: t, mood, who: "Vous" }])} className={join(RING, "size-11 cursor-pointer rounded-full transition-[scale] duration-150 hover:scale-110 active:scale-90 motion-reduce:transition-none")}><Pin mood={mood} className="size-full" /></button>)}
            </span>
          </div>
          <div className="relative mt-5 h-12 rounded-[8px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-(--ink)">
            <Wave clean={clean} className="stroke-(--line)" />
            <Wave clean={clean} className="stroke-(--tint)" part={t / LONG} />
            <input type="range" aria-label="Moment du message" aria-valuetext={`${clock(edited(t))}, ${word?.text ?? ""}`} min={0} max={LONG} step={0.05} value={t} onChange={(event) => { setT(event.currentTarget.valueAsNumber); setPlaying(false); }} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0" />
            {marks.map(({ at, mood }, i) => <span key={i} className="pointer-events-none absolute -top-3 -translate-x-1/2" style={{ left: `${(at / LONG) * 100}%` }}><Pin mood={mood} className="size-5" /></span>)}
          </div>
          <p aria-live="polite" className="mt-2 text-[0.9375rem] text-(--soft)">{mine ? `«\u00a0${MOODS[mine.mood][0]}\u00a0», posé à ${clock(edited(mine.at))} sur «\u00a0${WORDS[wordAt(mine.at)]?.text.replace(/[\s.,:…]+$/, "") ?? ""}\u00a0».` : "La page n’a pas de son\u00a0: lisez sur ses lèvres."}</p>
        </div>
      </div>
      <div className="self-end px-5 pt-10 pb-10 sm:px-8 lg:ps-[max(3rem,calc((100vw-90rem)/2))] lg:pe-0">
        <p className="mb-2 font-semibold">Jeanne, à part, à Paul</p>
        <Script now={t >= (WORDS[0]?.from ?? 0) ? wordAt(t) : -1} clean={clean} marks={marks} onSeek={seek} />
        <div className="mt-3 max-w-md border-t border-(--line) pt-1"><Flip label={<>Retirer les hésitations<span className="text-(--soft)">, {lostBy(LONG).toFixed(1).replace(".", ",")}&nbsp;s de moins</span></>} on={clean} onChange={setClean} /></div>
      </div>
    </div>
  );
}

const spent = (min: number) => (min < 60 ? `${min}\u00a0min` : `${Math.floor(min / 60)}\u00a0h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`);
/** Une part de cadran : `part` d'une heure, à partir de midi. */
const slice = (x: number, y: number, r: number, part: number) => {
  const a = Math.min(0.9999, part) * Math.PI * 2;
  return `M${x.toFixed(1)} ${y.toFixed(1)}v${-r}A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${(x + r * Math.sin(a)).toFixed(1)} ${(y - r * Math.cos(a)).toFixed(1)}Z`;
};
/** La salle de réunion vue du plafond, vide : devant chaque chaise, l'assiette de temps qu'elle aurait coûtée. */
function Room() {
  const [people, setPeople] = useState(8);
  const [minutes, setMinutes] = useState(30);
  const [message, setMessage] = useState(3);
  const [big, small] = [useGlide(minutes, 400), useGlide(message, 400)];
  return (
    <Part name="extra" tone="ink" className="overflow-hidden" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
      <svg viewBox="0 0 680 450" role="img" aria-label={`Une table et ${people} chaises vides, vues du plafond`} className="w-full">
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
        <Title>La réunion qui n’a pas eu lieu</Title>
        <Lead className="mt-5">Devant chaque chaise, la part d’heure que la réunion aurait prise. En jaune, celle de votre message.</Lead>
        <div className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-1">
          <Dial label="Autour de la table" shown={`${people} personnes`} value={people} min={3} max={14} onChange={setPeople} />
          <Dial label="Durée de la réunion" shown={spent(minutes)} value={minutes} min={15} max={60} step={5} onChange={setMinutes} />
          <Dial label="Durée du message" shown={spent(message)} value={message} min={1} max={10} onChange={setMessage} />
        </div>
        <p aria-live="polite" className="mt-6"><b className="block font-(family-name:--display) text-[clamp(3.25rem,7vw,5.5rem)] leading-none tracking-[-0.05em]">{spent(people * (minutes - message))}</b><span className="mt-3 block text-(--soft)">rendues à l’équipe&nbsp;: {spent(people * minutes)} de réunion, contre {spent(people * message)} de message, vous compris. Le temps de trouver la salle n’est pas compté.</span></p>
      </div>
    </Part>
  );
}

const Panel = ({ children, className }: { children: ReactNode; className?: string }) => <div aria-hidden className={join("relative overflow-hidden rounded-(--round) bg-(--card)", className)}>{children}</div>;
const [LOVED, TAKES] = [when("belle") + 0.33, [1, when("euh") + 0.1, when("euh") + 0.25, 2.6, 4.1]];
const Curtain = ({ className }: { className: string }) => <svg viewBox="410 -60 260 890" preserveAspectRatio="none" aria-hidden className={join("absolute inset-y-0 h-full w-[17%] max-md:hidden", className)}><path d="M438 -60C410 180 470 430 404 830H980V-60Z" fill={RED} />{FOLDS.map((d) => <path key={d} d={d} fill="#a12711" />)}</svg>;

export function ApartePage() {
  const mark = <svg viewBox="0 0 32 24" aria-hidden className="h-6 w-8 fill-none stroke-(--ink) stroke-[3.4] [stroke-linecap:round]"><path d="M9 2.5C3.5 8 3.5 16 9 21.5M23 2.5C28.5 8 28.5 16 23 21.5" /><circle cx="16" cy="12" r="4.4" className="fill-(--tint) stroke-none" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Aparté" mark={mark} links={[["Le message", "#demo"], ["Ce que l’on y gagne", "#fonctions"], ["Prix", "#tarifs"], ["Questions", "#questions"]]} act={["Enregistrer", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="overflow-hidden">
            <Message>
              <h1 className="text-[clamp(2.75rem,5.7vw,6rem)] leading-[0.95] font-extrabold tracking-[-0.055em]">Dites-le de vive voix, sans réunir personne</h1>
              <p className="mt-5 max-w-md text-[1.1875rem] leading-snug text-(--soft)">Un message filmé en une prise. Chacun le regarde à son heure et répond sur la seconde qui compte.</p>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Enregistrer un message</Go><Go kind="bare" href="#fonctions">Ce que l’on y gagne</Go></p>
            </Message>
          </section>
          <Room />
          <Rows
            title="On garde la voix, on jette le reste"
            items={[
              { title: "Le texte coupe le film", text: "Rayez un mot, l’image part avec. Pas de ciseaux, pas de calques, pas de tutoriel de quarante minutes.", figure: <Panel className="p-6 sm:p-8"><p className="text-[1.375rem] leading-snug font-semibold">«&nbsp;Paul, <s className="text-(--soft) decoration-(--tint) decoration-3">euh</s> un aparté avant la réunion.&nbsp;»</p><div className="mt-8 flex gap-1.5 pb-6">{TAKES.map((t, i) => <svg key={t} viewBox="110 100 380 520" className={join("min-w-0 flex-1 rounded-[8px]", (i === 1 || i === 2) && "origin-bottom translate-y-5 opacity-55")} style={{ rotate: i === 1 ? "-7deg" : i === 2 ? "5deg" : undefined }}><Stage /><Bust t={t} />{(i === 1 || i === 2) && <path d="M110 620L490 100" stroke={CLOTH} strokeWidth="14" />}</svg>)}</div></Panel> },
              { title: "La réponse se pose sur la seconde", text: "Plus de «\u00a0à un moment, vous dites que\u00a0». La question s’accroche au mot, et la réponse aussi.", figure: <Panel className="@container bg-(--tint) p-6 text-(--ink) sm:p-8"><svg viewBox="130 150 320 320" className="size-36 rounded-full border-6 border-(--card) @min-[26rem]:size-44"><Stage /><Bust t={6.2} /></svg><div className="mt-5 grid gap-2.5 text-[1.0625rem] @min-[26rem]:absolute @min-[26rem]:inset-y-8 @min-[26rem]:end-8 @min-[26rem]:mt-0 @min-[26rem]:w-[52%] @min-[26rem]:content-center">{([["Salomé", clock(when("mètres")), "Et en capitales\u00a0?"], ["Jeanne", clock(when("mètres")), "Essayé\u00a0: elles crient."], ["Paul", clock(when("doublée")), "Parfait. J’imprime."]] as const).map(([who, at, text], i) => <p key={text} className={join("w-fit rounded-[18px] bg-(--card) px-4 py-2.5 leading-snug", i === 1 && "ms-6")}><b>{who}</b> <span className="text-[0.9375rem] text-(--soft) tabular-nums">à {at}</span><br />{text}</p>)}</div></Panel> },
              { title: "On vous lit, même sans le son", text: "Le train, la bibliothèque, un enfant qui dort\u00a0: les sous-titres sont là avant que l’on y pense.", figure: <Panel className="aspect-[4/3]"><svg viewBox="196 392 184 138" className="absolute inset-0 size-full"><Stage /><Bust t={LOVED} /></svg><p className="absolute inset-x-0 bottom-6 text-center"><span className="rounded-[10px] bg-(--ink) box-decoration-clone px-3 py-1.5 text-[1.25rem] font-semibold text-(--paper)">L’affiche est belle, vraiment.</span></p></Panel> },
            ]}
          />
          <ProofStories
            tone="card"
            title="Trois salles rendues au silence"
            stories={[
              { who: "Imprimerie Vasseur", before: "Chaque lundi, quarante minutes à sept pour choisir un papier que personne ne touchait.", after: "Deux minutes de film, le papier sous la lampe. Le lundi, on imprime." },
              { who: "Crèche du Canal", before: "Les consignes du soir se donnaient dans le couloir, un manteau à la main.", after: "Un message à dix-huit heures. L’équipe du matin l’écoute avec son café." },
              { who: "Cabinet Okafor", before: "Trois fuseaux horaires, et toujours quelqu’un en pyjama.", after: "Chacun répond de jour. Les pyjamas ne figurent plus au compte rendu." },
            ]}
            note="Équipes et histoires inventées pour l’exemple."
          />
          <PlanCards
            title="Parlez bas, payez peu"
            best={1}
            plans={[
              { name: "Murmure", price: "0\u00a0€", per: "pour toujours", text: "Pour essayer, et pour les gens brefs.", points: ["Vingt-cinq messages gardés", "Cinq minutes chacun", "Sous-titres en français"], act: "Enregistrer" },
              { name: "Réplique", price: "7\u00a0€", per: "par mois", text: "Par personne, dans une équipe qui se répond.", points: ["Messages sans limite", "Coupe par le texte", "Réactions et réponses à la seconde"], act: "Essayer" },
              { name: "Tirade", price: "13\u00a0€", per: "par mois", text: "Par personne, quand on a beaucoup à dire.", points: ["Tout ce que contient Réplique", "Traduction des sous-titres", "Liens qui s’éteignent à la date choisie"], act: "Essayer" },
            ]}
            note="Les deux premières semaines sont offertes. Regarder un message est gratuit, et ne demande pas de compte."
          />
          <FaqTalk
            tone="card"
            title="Entre nous"
            items={[
              ["Et si je bafouille\u00a0?", "Tant mieux, on vous reconnaîtra. Et si vous y tenez, les «\u00a0euh\u00a0» se retirent d’un geste, comme en haut de cette page."],
              ["Faut-il montrer sa tête\u00a0?", "Non. L’écran seul, la voix seule, ou votre tête dans une pastille\u00a0: vous choisissez, et vous pouvez changer d’avis après coup."],
              ["Qui peut regarder\u00a0?", "Les personnes à qui vous donnez le lien. Vous pouvez le couper à tout moment, même s’il est déjà parti."],
              ["Quand faut-il se voir quand même\u00a0?", "Pour une mauvaise nouvelle, une dispute ou un anniversaire. Ces jours-là, prenez la grande salle."],
            ]}
          />
          {/* Deux lignes courtes : le titre reste entre les rideaux, à toutes les largeurs. */}
          <div className="[&_h2]:max-w-[9em]">
            <EndCard title="Venez par ici, deux minutes" lead="Une prise suffit. Ratée&nbsp;? Personne ne le saura." act={["Enregistrer un message", "#haut"]} art={<><Curtain className="left-0 -scale-x-100" /><Curtain className="right-0" /></>} />
          </div>
        </main>
        <FootLine name="Aparté" mark={mark} links={[["Le message", "#demo"], ["Ce que l’on y gagne", "#fonctions"], ["Prix", "#tarifs"]]} note="Page de démonstration. Aparté, Jeanne, son message, les équipes et les prix sont imaginaires. Ce qui est vrai&nbsp;: chaque mot dure ce que durent ses lettres, et la bouche, l’affiche et les réactions suivent cette même horloge." />
      </div>
    </div>
  );
}
