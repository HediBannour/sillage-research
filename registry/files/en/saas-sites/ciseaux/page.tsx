"use client";

import "@fontsource-variable/newsreader/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fdeaf3",
  ink: "#1c0d16",
  soft: "#6a4a5c",
  line: "#ecc9da",
  tint: "#d6006e",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 4,
  press: 4,
  weight: 460,
  track: -0.035,
  lead: 1,
  size: 4.25,
};

/** What was said, and how it is pronounced. `_`: a silence, in tenths of a second. */
const SCRIPT =
  "Um,/xxxxmmm_ the/dx first/fxrst time/taim that/dat I,/aii__ that/dat I/ai saw/sOO the/dx sea,/sii__ I\u00a0was,/aiwOOz__ um,/xxxxxmmm_ eleven/ilEvxn years/jirz old./oold___ _/13 We/wii got/gOt there/dEr at/at night./naait___ _/9 So/soo yeah,/jEE__ I/ai heard/fxrd it/et first./fxrst___ _/7 I/ai thought/fOOt it/et was,/wOOz_ um,/xxxxmmm_ a/x road./rood___ _/12 A/x very/vEri big/beg road./rood___ _/16 And/and in/en the/dx morning,/mOrnen__ well,/wEEl__ there/dEr was/wOz no/noo road./rood__";
/** Three resonances of the mouth in hertz, the strength of the voice, that of the breath, the length in thousandths. */
const SOUNDS: Record<string, readonly [number, number, number, number, number, number]> = {
  a: [700, 1300, 2500, 1, 0, 95], A: [620, 980, 2500, 0.9, 0, 85], e: [380, 2050, 2650, 0.9, 0, 85], E: [540, 1800, 2550, 1, 0, 90], i: [280, 2250, 2950, 0.7, 0, 80], I: [560, 1500, 2550, 0.9, 0, 85],
  o: [420, 820, 2450, 0.9, 0, 110], O: [560, 1050, 2450, 1, 0, 95], N: [440, 820, 2450, 0.85, 0, 140], u: [300, 780, 2300, 0.75, 0, 80], y: [290, 1850, 2250, 0.7, 0, 80], x: [410, 1420, 2350, 0.85, 0, 75],
  l: [340, 1250, 2600, 0.5, 0, 55], m: [250, 1050, 2200, 0.42, 0, 65], n: [250, 1500, 2400, 0.42, 0, 60], r: [480, 1180, 2300, 0.3, 0.2, 60], j: [280, 2150, 2900, 0.5, 0, 45], w: [300, 750, 2300, 0.5, 0, 45],
  v: [260, 1200, 2600, 0.3, 0.16, 60], z: [270, 1700, 4200, 0.24, 0.3, 70], Z: [270, 1800, 2500, 0.26, 0.34, 70], s: [300, 1700, 4300, 0, 0.5, 95], f: [300, 1500, 3600, 0, 0.24, 85],
  b: [220, 900, 2300, 0.16, 0, 55], d: [220, 1700, 2500, 0.16, 0, 50], g: [220, 1300, 2300, 0.16, 0, 50], _: [450, 1400, 2400, 0, 0, 50], "!": [450, 1600, 2700, 0, 0.7, 16],
};
const RATE = 11025;
interface Slice {
  id: number;
  word: string;
  key: string;
  /** Start and length in the recording, in samples. */
  from: number;
  long: number;
  wave: string;
}
const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}’'-]/gu, "");
/** The recording: a drone and some breath go through three resonances, which slide from one sound to the next. */
function record() {
  const [tape, slices, mouth, past]: [number[], Slice[], number[], number[]] = [[], [], [450, 1400, 2400, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
  let [turn, pitch, seed] = [0, 140, 7];
  const ring = (k: number, hertz: number, wide: number, x: number) => {
    const [b, c] = [2 * wide * Math.cos((2 * Math.PI * hertz) / RATE), -wide * wide];
    const y = (k < 6 ? 1 - b - c : 0.3) * x + b * (past[k] ?? 0) + c * (past[k + 1] ?? 0);
    [past[k + 1], past[k]] = [past[k] ?? 0, y];
    return y;
  };
  SCRIPT.split(" ").forEach((part, id) => {
    const [word = "", said = ""] = part.split("/");
    const [from, blank] = [tape.length, word === "_"];
    if (blank) pitch = 146;
    for (const sound of blank ? "_".repeat(Number(said) * 2) : said.replace(/[ptk]/g, "_!")) {
      const goal = SOUNDS[sound] ?? [450, 1400, 2400, 0, 0, 50];
      for (let n = (goal[5] * RATE) / 1000; n > 0; n--) {
        for (let i = 0; i < 5; i++) mouth[i] = (mouth[i] ?? 0) + ((goal[i] ?? 0) - (mouth[i] ?? 0)) * (i < 3 ? 0.006 : 0.014);
        const [a = 0, b = 0, c = 0, voice = 0, breath = 0] = mouth;
        pitch += ((word.endsWith(",") ? 128 : 92) - pitch) * 0.00012;
        turn = (turn + pitch / RATE) % 1;
        seed = (seed * 16807) % 2147483647;
        tape.push(ring(4, c, 0.955, ring(2, b, 0.969, ring(0, a, 0.977, (0.5 - turn) * voice))) + ring(6, c, 0.9, (seed / 2147483647 - 0.5) * breath));
      }
    }
    slices.push({ id, word: blank ? "" : word, key: bare(word), from, long: tape.length - from, wave: "" });
  });
  const loud = tape.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  for (const one of slices) {
    const many = Math.max(12, Math.round((one.long / RATE) * 90));
    const crest = Array.from({ length: many }, (_, i) => tape.slice(one.from + Math.floor((i * one.long) / many), one.from + Math.floor(((i + 1) * one.long) / many)).reduce((most, v) => Math.max(most, Math.abs(v)), 0) / loud);
    const side = (way: number) => crest.map((v, i) => `${((i + 0.5) / many * 100).toFixed(1)} ${(50 + way * (1.5 + v ** 0.8 * 46)).toFixed(1)}`);
    one.wave = `M0 50L${side(-1).join("L")}L100 50L${side(1).reverse().join("L")}Z`;
  }
  return { tape: tape.map((v) => (v / loud) * 0.7), slices };
}

const CRUTCHES = ["honestly", "oh", "well", "so yeah", "actually", "literally", "basically", "huh", "anyway"];
const isEuh = (key: string) => /^(e+u+h+|h+e+u+|h*u+[hm]+|e+r+m+|h+m+)$/.test(key);
/** Filler words, alone or in pairs: where each one sits in the sentence. */
const crutches = (keys: readonly string[]) => keys.flatMap((key, i) => (CRUTCHES.includes(key) ? [[i]] : CRUTCHES.includes(`${key} ${keys[i + 1]}`) ? [[i, i + 1]] : []));
/** Repeats: the same run of one to three words, twice in a row. The second one is kept. */
const echoes = (keys: readonly string[]) => [3, 2, 1].flatMap((n) => keys.flatMap((_, i) => {
  const run = keys.slice(i, i + n);
  // “I had had enough” is not a repeat.
  const paired = n === 1 && /^(nous|vous|had|that)$/.test(run[0] ?? "");
  return run.length === n && !paired && run.every((key, k) => key && key === keys[i + n + k]) ? run.map((_, k) => i + k) : [];
}));
const capital = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
/** These are ordinary words too: “it went well”, “anyway you like”. They are only cut between two pauses. */
const DOUBLE = ["well", "literally", "basically", "anyway"];
/** After these words, a crutch sounds as it does at the start of a sentence. */
const LINKS = ["and", "but", "so", "then", "also"];
/** The same notebook, for the sentence typed at the bottom of the page. */
function tidy(text: string) {
  const words = text.trim().split(/\s+/);
  const keys = words.map(bare);
  const ends = (i: number) => i === words.length - 1 || /[,.!?…]$/.test(words[i] ?? "");
  const starts = (i: number) => !i || ends(i - 1) || LINKS.includes(keys[i - 1] ?? "") || isEuh(keys[i - 1] ?? "");
  const props = crutches(keys).filter(([i = 0]) => starts(i) && (!DOUBLE.includes(keys[i] ?? "") || ends(i))).flat();
  let kept = words.filter((_, i) => !isEuh(keys[i] ?? "") && !props.includes(i));
  const twice = echoes(kept.map(bare));
  kept = kept.filter((_, i) => !twice.includes(i));
  const gone = words.length - kept.length;
  if (!gone) return "Nothing to cut. You talk like a book.";
  if (!kept.length) return "Nothing is left. It was a lovely hesitation.";
  const clean = capital(kept.join(" ")).replace(/[,\s]+$/, "").replace(/([^.!?…])$/, "$1.");
  return `What’s left: “${clean}” ${gone > 1 ? `${gone} words dropped` : "One word dropped"}.`;
}
const seconds = (samples: number) => (samples / RATE).toFixed(2);
const lean = (id: number) => ((id * 47) % 23) - 11;

/** A piece of tape, with the word it carries. */
const Scrap = ({ wave, word, className }: { wave: string; word?: string; className?: string }) => (
  <span aria-hidden className={join("relative inline-block h-17 min-w-24 bg-[#1c0d16] px-3 pt-1.5 font-(family-name:--display) text-[1.5rem] leading-none text-[#fff]", className)}>
    {word}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-8 w-full fill-current"><path d={wave} /></svg>
  </span>
);
/** Tailor's scissors: the screw is at the drawing's origin, the blades turn around it. */
const Shears = ({ open = 17, className }: { open?: number; className?: string }) => (
  <svg viewBox="-128 -268 256 500" aria-hidden className={join("overflow-visible", className)}>
    {[1, -1].map((way) => (
      <g key={way} data-blade={way} style={{ rotate: `${way * open}deg` }}>
        <g transform={`scale(${way} 1)`}>
          <path d="M6 -34L5 60L1 230C-10 186 -30 96 -30 2C-30 -20 -22 -34 -8 -40Z" fill="#a797a3" />
          <path d="M5 14L1 230C-6 176 -13 92 -13 14Z" fill="#efe8ed" />
          <path d="M-30 6C-32 -40 2 -58 16 -98L56 -92C46 -52 14 -30 7 16Z" fill="#a90057" />
          <path d="M-26 -2C-26 -40 6 -60 19 -98L50 -94C40 -56 8 -40 2 4Z" fill="#d6006e" />
          <ellipse cx="60" cy={way > 0 ? -172 : -152} rx={way > 0 ? 40 : 36} ry={way > 0 ? 74 : 52} transform="rotate(11 60 -160)" fill="none" stroke="#a90057" strokeWidth="25" />
          <ellipse cx="58" cy={way > 0 ? -174 : -154} rx={way > 0 ? 40 : 36} ry={way > 0 ? 74 : 52} transform="rotate(11 60 -160)" fill="none" stroke="#d6006e" strokeWidth="18" />
          <path d={way > 0 ? "M24 -150C22 -196 40 -236 66 -244" : "M28 -140C27 -172 40 -200 64 -203"} fill="none" stroke="#ff8cc2" strokeWidth="5" strokeLinecap="round" />
        </g>
      </g>
    ))}
    <circle r="12" fill="#1c0d16" />
    <path d="M-7 -4L7 4" stroke="#efe8ed" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

/** What is struck out: the word's place, and the time the scissors take to get there. */
type Cuts = Readonly<Record<number, number>>;
interface TableProps {
  tape: readonly number[];
  slices: readonly Slice[];
  cuts: Cuts;
  onCuts: (cuts: Cuts) => void;
}
function Bench({ tape, slices, cuts, onCuts }: TableProps) {
  const host = useRef<HTMLDivElement>(null);
  const shears = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const ear = useRef<AudioContext | null>(null);
  const reduced = useReducedMotion();
  const [at, setAt] = useState(1);
  const [now, setNow] = useState(-1);
  const [drag, setDrag] = useState<readonly [number, number] | null>(null);
  const kept = slices.filter(({ id }) => cuts[id] === undefined);
  const [full, left] = [slices, kept].map((some) => some.reduce((sum, { long }) => sum + long, 0)) as [number, number];
  const shown = useGlide(left, 700);
  const keys = slices.map(({ key }) => key);
  const rules: readonly (readonly [string, readonly number[]])[] = [
    ["The “ums”", slices.filter(({ key }) => isEuh(key)).map(({ id }) => id)],
    ["The repeats", echoes(keys)],
    ["The crutches", crutches(keys).flat()],
    ["The silences", slices.filter(({ word }) => !word).map(({ id }) => id)],
  ];
  const hush = () => {
    void ear.current?.close();
    ear.current = null;
    setNow(-1);
  };
  useEffect(() => () => {
    void ear.current?.close();
    ear.current = null;
  }, []);
  /** The scissors pass over each word, then go home. The pieces fall the instant the blades close. */
  const snip = (ids: readonly number[]) => {
    hush();
    const [fresh, me] = [ids.filter((id) => cuts[id] === undefined), shears.current];
    if (!fresh.length) return onCuts(Object.fromEntries(Object.entries(cuts).filter(([id]) => !ids.includes(Number(id)))));
    const [first, step] = [260, fresh.length > 6 ? 130 : 230];
    onCuts({ ...cuts, ...Object.fromEntries(fresh.map((id, i) => [id, reduced ? 0 : first + i * step])) });
    if (reduced || !me) return;
    const [home, all] = [me.getBoundingClientRect(), first + (fresh.length - 1) * step + 620];
    const trip = fresh.flatMap((id, i) => {
      const box = host.current?.querySelector(`[data-word="${id}"]`)?.getBoundingClientRect() ?? home;
      const pose = { translate: `${box.left + box.width / 2 - home.left}px ${box.bottom + 8 - home.top}px`, rotate: `${10 + lean(id)}deg`, easing: "cubic-bezier(.45,0,.15,1)" };
      return [{ ...pose, offset: (first + i * step) / all }, { ...pose, offset: (first + i * step + 60) / all }];
    });
    me.animate([{}, ...trip, {}], { duration: all, easing: "cubic-bezier(.45,0,.15,1)" });
    me.querySelectorAll("[data-blade]").forEach((blade) => blade.animate(fresh.flatMap((_, i) => [{ offset: (first + i * step - 60) / all }, { rotate: "0deg", offset: (first + i * step) / all }, { offset: (first + i * step + 60) / all }]), { duration: all }));
  };
  /** You listen to what is left, end to end. A fade of a few thousandths at each splice avoids the click. */
  const listen = () => {
    if (ear.current) return hush();
    const sound = (ear.current = new AudioContext());
    const [buffer, voice] = [sound.createBuffer(1, Math.max(1, left), RATE), sound.createBufferSource()];
    const [data, marks]: [Float32Array, number[]] = [buffer.getChannelData(0), []];
    let end = 0;
    for (const { from, long } of kept) {
      for (let n = 0; n < long; n++) data[end + n] = (tape[from + n] ?? 0) * Math.min(1, n / 45, (long - n) / 45);
      marks.push((end += long));
    }
    voice.buffer = buffer;
    voice.connect(sound.destination);
    voice.onended = () => ear.current === sound && hush();
    voice.start();
    requestAnimationFrame(function follow() {
      if (ear.current !== sound) return;
      const spot = sound.currentTime * RATE;
      setNow(kept[marks.findIndex((mark) => mark > spot)]?.id ?? -1);
      if (head.current) head.current.style.left = `calc((100% - var(--spare)) * ${Math.min(left, spot) / full})`;
      requestAnimationFrame(follow);
    });
  };
  const wordAt = (event: PointerEvent) => Number(document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-word]")?.dataset.word ?? -1);
  const range = drag ? slices.slice(Math.min(...drag), Math.max(...drag) + 1).map(({ id }) => id) : [];
  const walk = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    host.current?.querySelector<HTMLElement>(`[data-word="${(at + step + slices.length) % slices.length}"]`)?.focus();
  };
  useTour(host, [[1700, () => snip(rules[0]?.[1] ?? [])], [2600, () => snip(rules[1]?.[1] ?? [])], [2000, () => snip(rules[2]?.[1] ?? [])], [2200, () => snip(rules[3]?.[1] ?? [])]], 0.3);
  return (
    <section data-part="hero" className="relative overflow-hidden pb-10">
      <div className="px-5 pt-4 sm:px-8 lg:px-12">
        <h1 className="max-w-[8em] font-(family-name:--display) text-[clamp(3.25rem,7.4vw,7rem)] leading-[0.92] font-(--title-weight) tracking-[-0.045em]">Strike the word, the sound goes with it</h1>
        <div className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-5">
          <Lead className="max-w-[30em]! max-sm:max-w-[15em]! lg:max-w-[24em]! xl:max-w-[30em]!">Ciseaux writes down what you recorded. Correct the page with a pen: whatever is struck out is no longer heard.</Lead>
          <Go href="#debut">Try it on a sentence</Go>
        </div>
      </div>
      <div ref={host} data-part="demo" id="demo" className="relative mt-9">
        <div ref={shears} aria-hidden className="pointer-events-none absolute end-[21%] -top-5 z-20 size-0 rotate-[10deg] min-[360px]:end-[22%] sm:end-[35%] sm:rotate-[68deg] lg:end-[29%] xl:end-[35%]">
          <Shears className="absolute bottom-0 left-0 w-16 min-[360px]:w-21 sm:w-[clamp(6.5rem,23vw-5rem,16.5rem)] max-w-none -translate-x-1/2" />
        </div>
        <div
          role="group"
          aria-label="The transcript. Each word is a button: the arrow keys move from one to the next."
          onKeyDown={walk}
          onPointerDown={(e) => { const id = wordAt(e); if (id >= 0) setDrag([id, id]); }}
          onPointerMove={(e) => { if (!drag) return; if (!e.buttons) return setDrag(null); const id = wordAt(e); if (id >= 0 && id !== drag[1]) setDrag([drag[0], id]); }}
          onPointerUp={() => { setDrag(null); if (range.length > 1) snip(range); }}
          onPointerCancel={() => setDrag(null)}
          className="flex touch-pan-y flex-wrap gap-x-px gap-y-2 select-none"
        >
          {slices.map(({ id, word, long, wave }) => {
            const [off, marked] = [cuts[id] !== undefined, range.length > 1 && range.includes(id)];
            const wait = { transitionDelay: `${cuts[id] ?? 0}ms` };
            return (
              <button key={id} type="button" data-word={id} aria-pressed={off} aria-label={`${word || `${seconds(long)}\u00a0s of silence`}${off ? ", cut" : ""}`} tabIndex={id === at ? 0 : -1} onFocus={() => setAt(id)} onClick={() => snip([id])} className={join(RING, "group relative flex h-19 grow cursor-pointer items-start px-1.5 pt-1.5 text-start whitespace-nowrap focus-visible:z-10 sm:h-25 sm:px-2.5", !word && "min-w-10 sm:min-w-16")}>
                <span aria-hidden style={wait} className={join("absolute inset-0 transition-[translate,rotate,opacity,background-color] duration-500 ease-in motion-reduce:transition-none", id === now ? "bg-(--tint)" : "bg-(--ink) group-hover:bg-[#4a2239]", off && "pointer-events-none translate-y-28 opacity-0")} ref={(el) => { if (el) el.style.rotate = off ? `${lean(id)}deg` : "0deg"; }}>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-9 w-full fill-[#fff] sm:bottom-1.5 sm:h-13"><path d={wave} /></svg>
                </span>
                {off && <span aria-hidden className="absolute inset-0 border-y border-dashed border-(--line)" />}
                <span style={wait} className={join("relative font-(family-name:--display) text-[1.5rem] leading-none tracking-[-0.02em] transition-colors duration-200 sm:text-[2.125rem]", off ? "text-(--soft)" : "text-[#fff]")}>
                  {word || <span className="font-(family-name:--text) text-[0.875rem] tracking-normal">{seconds(long)}&nbsp;s</span>}
                  <span className={join("absolute inset-x-[-3px] top-[58%] h-[3px] origin-left bg-(--tint) transition-[scale] duration-150 motion-reduce:transition-none sm:h-1", off || marked ? "scale-x-100" : "scale-x-0")} />
                </span>
              </button>
            );
          })}
          <span aria-hidden className="h-19 grow-[60] bg-(--card) sm:h-25" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 px-5 sm:px-8 lg:px-12">
          <Act onClick={listen} className="min-w-36"><Glyph name={now < 0 ? "play" : "pause"} />{now < 0 ? "Listen" : "Stop"}</Act>
          {rules.map(([label, ids]) => {
            const gone = ids.every((id) => cuts[id] !== undefined);
            return <Act key={label} kind="line" aria-pressed={gone} onClick={() => snip(ids)} className={gone ? "line-through decoration-(--tint) decoration-3" : undefined}>{label}</Act>;
          })}
          <Act kind="bare" onClick={() => { hush(); onCuts({}); }} className="ms-2">Put it all back</Act>
        </div>
        <div className="mt-4 [--spare:0rem] sm:[--spare:15rem]">
          <div className="relative flex items-center gap-5 max-sm:flex-col max-sm:items-start max-sm:gap-2">
            <div aria-hidden style={{ width: `calc((100% - var(--spare)) * ${left / full})` }} className="flex h-16 bg-(--tint) transition-[width] duration-700 ease-[cubic-bezier(.3,.8,.2,1)] motion-reduce:transition-none sm:h-20">
              {slices.map(({ id, long, wave }) => (
                <span key={id} style={{ flexGrow: cuts[id] === undefined ? long : 0, transitionDelay: `${cuts[id] ?? 0}ms` }} className="min-w-0 basis-0 transition-[flex-grow] duration-400 motion-reduce:transition-none"><svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full fill-(--on-tint)"><path d={wave} /></svg></span>
              ))}
            </div>
            {now >= 0 && <span ref={head} aria-hidden className="absolute top-0 left-0 h-16 w-1 bg-(--ink) max-sm:top-auto sm:-top-2 sm:h-24" />}
            <p role="status" className="px-5 leading-tight sm:px-0"><span aria-hidden className="font-(family-name:--display) text-[2.5rem] tracking-[-0.03em] tabular-nums">{seconds(shown)}&nbsp;s</span><span className="sr-only">{seconds(left)}&nbsp;s.</span><br /><span className="text-(--soft)">{left < full ? `${seconds(full - left)}\u00a0s on the floor` : "The full take"}</span></p>
          </div>
          <div aria-hidden style={{ backgroundImage: "linear-gradient(90deg, var(--ink) 1px, transparent 1px)", backgroundSize: `calc((100% - var(--spare)) / ${full / RATE}) 100%` }} className="mt-2 h-2.5 max-sm:hidden" />
        </div>
      </div>
    </section>
  );
}

/** The subtitles of the edit: one line per comma or period, timed to exactly what is left. */
function subtitles({ slices, cuts }: Pick<TableProps, "slices" | "cuts">) {
  const lines: { text: string; from: number; to: number }[] = [];
  let [clock, open] = [0, true];
  slices.forEach(({ id, word, long }, i) => {
    if (cuts[id] !== undefined) return;
    const [start, next] = [clock, slices[i + 1]];
    clock += long;
    if (!word) return;
    // A dropped “um” takes the comma before it along.
    const text = next && isEuh(next.key) && cuts[next.id] !== undefined ? word.replace(",", "") : word;
    const last = lines.at(-1);
    if (open || !last) lines.push({ text: !last || last.text.endsWith(".") ? capital(text) : text, from: start, to: clock });
    else Object.assign(last, { text: `${last.text} ${text}`, to: clock });
    open = /[.,]$/.test(text) && (text.endsWith(".") || (lines.at(-1)?.text.length ?? 0) > 22);
  });
  return lines;
}
const stamp = (samples: number) => {
  const ms = Math.round((samples / RATE) * 1000);
  return `00:00:${String(Math.floor(ms / 1000)).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};
function Floor({ slices, cuts, onCuts }: TableProps) {
  const [lines, scraps] = [subtitles({ slices, cuts }), slices.filter(({ id }) => cuts[id] !== undefined)];
  const carry = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.map(({ text, from, to }, i) => `${i + 1}\n${stamp(from)} --> ${stamp(to)}\n${text}\n`).join("\n")], { type: "application/x-subrip" }));
    link.download = "montage.srt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  /** The piece picked up leaves the list: the keyboard moves to its neighbor, instead of starting again from the top of the page. */
  const glue = (id: number, from: HTMLElement) => {
    const [place, list] = [from.closest("li"), from.closest("ul")];
    ((place?.nextElementSibling ?? place?.previousElementSibling)?.querySelector("button") ?? list)?.focus();
    onCuts(Object.fromEntries(Object.entries(cuts).filter(([one]) => Number(one) !== id)));
  };
  return (
    <Part name="extra" tone="card" className="overflow-hidden" inner="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
      <div>
        <Title>Offcuts stay on the floor</Title>
        <Lead className="mt-5">Nothing is thrown away. Pick up a piece: it goes back to its place in the tape, and the subtitles reset their clocks.</Lead>
        <ul tabIndex={-1} className="mt-10 flex min-h-44 flex-wrap items-start gap-x-1 gap-y-3 outline-none">
          {scraps.length ? scraps.map(({ id, word, long, wave }) => (
            <li key={id} style={{ rotate: `${lean(id)}deg` }}><button type="button" aria-label={`Put back ${word || `the ${seconds(long)}\u00a0s of silence`}`} onClick={(e) => glue(id, e.currentTarget)} className={join(RING, "block cursor-pointer transition-[translate] duration-150 hover:-translate-y-2 motion-reduce:transition-none")}><Scrap wave={wave} word={word} className={word ? "" : "min-w-16"} /></button></li>
          )) : <li className="text-(--soft)">The floor is clean. Go back up and strike something.</li>}
        </ul>
      </div>
      <div className="self-start bg-(--paper) p-6 sm:p-9">
        <ol aria-label="The subtitles of the edit" className="grid gap-4">
          {lines.map(({ text, from, to }) => (
            <li key={from} className="grid gap-x-6 sm:grid-cols-[8.5rem_1fr]">
              <span className="pt-1 text-[0.9375rem] text-(--soft) tabular-nums">{seconds(from)} to {seconds(to)}</span>
              <span className="font-(family-name:--display) text-[1.5rem] leading-tight">{text}</span>
            </li>
          ))}
        </ol>
        <Act onClick={carry} className="mt-8">Take the .srt file</Act>
      </div>
    </Part>
  );
}

export function CiseauxPage() {
  const [{ tape, slices }] = useState(record);
  const [cuts, setCuts] = useState<Cuts>({ 0: 0 });
  const wave = (id: number) => slices[id]?.wave ?? "";
  const euh = wave(12);
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Ciseaux" mark={<Shears open={24} className="h-9 rotate-[24deg]" />} links={[["The editing table", "#demo"], ["How it works", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Try it", "#debut"]} />
      <main>
        <Bench tape={tape} slices={slices} cuts={cuts} onCuts={setCuts} />
        <Floor tape={tape} slices={slices} cuts={cuts} onCuts={setCuts} />
        <Steps
          title="The pen does all the work"
          items={[
            { title: "Drop in the sound", text: "An interview, an hour-long lecture, a voice memo on your phone. The original will never be touched again.", figure: <Scrap wave={euh} className="w-40" /> },
            { title: "Read it", text: "Each word arrives with its piece of tape and the name of the person who said it.", figure: <Scrap wave={euh} word="um," className="w-40" /> },
            { title: "Strike", text: "A word, a whole sentence in one stroke, every “um” at once. You hear the splice before you decide.", figure: <Scrap wave={euh} word="um," className="w-40 rotate-6 line-through decoration-(--tint) decoration-3" /> },
            { title: "Take it away", text: "The sound, the text and the subtitles, already in agreement.", figure: <span className="flex gap-px"><Scrap wave={wave(11)} word="I was" /><Scrap wave={wave(13)} word="eleven" /></span> },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "I cut fourteen minutes of “basically” out of a one-hour interview. My guest thanked me for keeping all of his ideas.", who: "Maud Kerbrat", role: "radio documentary maker" }}
          note="Sample testimonial: Maud does not exist, and neither does a single “basically.”"
          side={<div aria-hidden className="relative h-80 max-lg:hidden">{Array.from({ length: 14 }, (_, i) => <Scrap key={i} wave={wave(i + 2)} word="basically" className="absolute! bg-[#d6006e]!" />).map((scrap, i) => <span key={i} className="absolute" style={{ left: `${(i * 37) % 71}%`, bottom: `${Math.floor(i / 3) * 15}%`, rotate: `${lean(i * 5 + 3) * 2.4}deg` }}>{scrap}</span>)}</div>}
        />
        <PlanMeter
          title="You pay for hours, not for cuts"
          lead="An uploaded hour counts once, even if you re-edit it twelve times. Two hours a month are free."
          dial={{ label: "Hours uploaded per month", min: 1, max: 60, from: 8, show: (hours) => `${hours}\u00a0h` }}
          price={(hours) => `€${(Math.max(0, Math.min(hours, 20) - 2) * 1.8 + Math.max(0, hours - 20) * 0.9).toFixed(2)}`}
          lines={(hours) => [["The first two", "€0"], [`From the 3rd to the 20th, at €1.80`, `€${(Math.max(0, Math.min(hours, 20) - 2) * 1.8).toFixed(2)}`], ["Every hour after that, at €0.90", `€${(Math.max(0, hours - 20) * 0.9).toFixed(2)}`]]}
          act="Upload an hour"
          note="No subscription. A month with nothing uploaded costs nothing."
        />
        <FaqSplit
          tone="card"
          title="Before you take out the scissors"
          items={[
            ["Can you hear the cut?", "Rarely. The two edges melt into each other over a few thousandths of a second. If you do hear the splice, you shift it by a hair."],
            ["What if I cut too much?", "The piece stays on the floor, under the table. It goes back exactly where it was, even six months later."],
            ["What if two people talk at once?", "Each voice has its own tape. Striking one does no harm to the other, as long as each had its own microphone."],
            ["Which languages do you read?", "English, French, Spanish, Italian and Portuguese. Each has its own hesitations, and we keep the notebook."],
            ["Who can listen to my recordings?", "You, and the people you invite. Nothing is used to train anything."],
          ]}
        />
        <EndField title="A sentence of your own, hesitations included" lead="Write it the way you would say it. The notebook of “ums” does the sorting here, in the page." label="Your sentence" hint="Um, I, I meant to say yes" act="Give it a snip" done={tidy} />
      </main>
      <FootLine name="Ciseaux" mark={<Shears open={24} className="h-8 rotate-[24deg]" />} links={[["The table", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Ciseaux, Maud and the prices are imaginary. The voice is made by the page, from a drone and three resonances: it mumbles, that’s normal. The durations, the cuts and the subtitles are computed from it." />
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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
