"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndField, FootLine } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Act, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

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

/** Ce qui a été dit, et comment ça se prononce. `_` : un blanc, en dixièmes de seconde. */
const SCRIPT =
  "Euh,/xxxxxx_ la/la première/prxmjEr fois/fwa que/kx j’ai,/Zee__ que/kx j’ai/Ze vu/vy la/la mer,/mEEr__ j’avais,/ZavEE_ euh,/xxxxxxx_ onze/Nz ans./AA___ _/13 On/N est/nE arrivés/tarive de/dx nuit./nyii___ _/9 Du/dy coup,/kuu__ je/Zx l’ai/le d’abord/dabOr entendue./AtAdyy___ _/7 Je/Zx croyais/krwajE que/kx c’était,/setEE_ euh,/xxxxx_ une/yn route./ruut___ _/12 Une/yn très/trEE grosse/gros route./ruut___ _/16 Et/e le/lx matin,/matII__ ben,/bII__ il/il n’y/ni avait/avE pas/pa de/dx route./ruut__";
/** Trois résonances de la bouche en hertz, la force de la voix, celle du souffle, la durée en millièmes. */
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
  /** Début et longueur dans l'enregistrement, en échantillons. */
  from: number;
  long: number;
  wave: string;
}
const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}’'-]/gu, "");
/** La prise de son : un bourdon et du souffle passent dans trois résonances, qui glissent d'un son au suivant. */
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

const CRUTCHES = ["ben", "bah", "bon", "du coup", "en fait", "genre", "voilà", "hein", "quoi"];
const isEuh = (key: string) => /^(e+u+h+|h+e+u+|h*u+[hm]+|e+r+m+|h+m+)$/.test(key);
/** Les mots d'appui, seuls ou par deux : la place de chacun dans la phrase. */
const crutches = (keys: readonly string[]) => keys.flatMap((key, i) => (CRUTCHES.includes(key) ? [[i]] : CRUTCHES.includes(`${key} ${keys[i + 1]}`) ? [[i, i + 1]] : []));
/** Les redites : la même suite de un à trois mots, deux fois de rang. On garde la seconde. */
const echoes = (keys: readonly string[]) => [3, 2, 1].flatMap((n) => keys.flatMap((_, i) => {
  const run = keys.slice(i, i + n);
  // « Vous vous trompez » n'est pas une redite.
  const paired = n === 1 && /^(nous|vous|had|that)$/.test(run[0] ?? "");
  return run.length === n && !paired && run.every((key, k) => key && key === keys[i + n + k]) ? run.map((_, k) => i + k) : [];
}));
const capital = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
/** Ceux-là sont aussi des mots ordinaires : « un bon café », « ce genre de choses ». On ne les coupe qu'entre deux pauses. */
const DOUBLE = ["bon", "genre", "voilà", "quoi"];
/** Après ces mots, une béquille s'entend comme en début de phrase. */
const LINKS = ["et", "mais", "donc", "alors", "puis"];
/** Le même carnet, pour la phrase que l'on tape en bas de page. */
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
  if (!gone) return "Rien à couper. Vous parlez comme un livre.";
  if (!kept.length) return "Il ne reste rien. C’était une belle hésitation.";
  const clean = capital(kept.join(" ")).replace(/[,\s]+$/, "").replace(/([^.!?…])$/, "$1.");
  return `Il reste\u00a0: «\u00a0${clean}\u00a0» ${gone > 1 ? `${gone} mots sont tombés` : "Un mot est tombé"}.`;
}
const seconds = (samples: number) => (samples / RATE).toFixed(2).replace(".", ",");
const lean = (id: number) => ((id * 47) % 23) - 11;

/** Un morceau de bande, avec le mot qu'il porte. */
const Scrap = ({ wave, word, className }: { wave: string; word?: string; className?: string }) => (
  <span aria-hidden className={join("relative inline-block h-17 min-w-24 bg-[#1c0d16] px-3 pt-1.5 font-(family-name:--display) text-[1.5rem] leading-none text-[#fff]", className)}>
    {word}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-1 h-8 w-full fill-current"><path d={wave} /></svg>
  </span>
);
/** Les ciseaux de tailleur : la vis est à l'origine du dessin, les lames tournent autour. */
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

/** Ce qui est barré : la place du mot, et le temps que les ciseaux mettent à y arriver. */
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
    ["Les «\u00a0euh\u00a0»", slices.filter(({ key }) => isEuh(key)).map(({ id }) => id)],
    ["Les redites", echoes(keys)],
    ["Les béquilles", crutches(keys).flat()],
    ["Les blancs", slices.filter(({ word }) => !word).map(({ id }) => id)],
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
  /** Les ciseaux passent sur chaque mot, puis rentrent. Les morceaux tombent à l'instant où les lames se ferment. */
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
  /** On écoute ce qui reste, bout à bout. Un fondu de quelques millièmes à chaque raccord évite le clic. */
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
        <h1 className="max-w-[8em] font-(family-name:--display) text-[clamp(3.25rem,7.4vw,7rem)] leading-[0.92] font-(--title-weight) tracking-[-0.045em]">Barrez le mot, le son part avec</h1>
        <div className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-5">
          <Lead className="max-w-[30em]! max-sm:max-w-[15em]! lg:max-w-[24em]! xl:max-w-[30em]!">Ciseaux écrit ce que vous avez enregistré. Corrigez la page au stylo&nbsp;: ce qui est barré ne s’entend plus.</Lead>
          <Go href="#debut">Essayer sur une phrase</Go>
        </div>
      </div>
      <div ref={host} data-part="demo" id="demo" className="relative mt-9">
        <div ref={shears} aria-hidden className="pointer-events-none absolute end-[21%] -top-5 z-20 size-0 rotate-[10deg] min-[360px]:end-[22%] sm:end-[35%] sm:rotate-[68deg] lg:end-[29%] xl:end-[35%]">
          <Shears className="absolute bottom-0 left-0 w-16 min-[360px]:w-21 sm:w-[clamp(6.5rem,23vw-5rem,16.5rem)] max-w-none -translate-x-1/2" />
        </div>
        <div
          role="group"
          aria-label="La transcription. Chaque mot est un bouton&nbsp;: les flèches passent de l’un à l’autre."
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
              <button key={id} type="button" data-word={id} aria-pressed={off} aria-label={`${word || `Blanc de ${seconds(long)}\u00a0s`}${off ? ", coupé" : ""}`} tabIndex={id === at ? 0 : -1} onFocus={() => setAt(id)} onClick={() => snip([id])} className={join(RING, "group relative flex h-19 grow cursor-pointer items-start px-1.5 pt-1.5 text-start whitespace-nowrap focus-visible:z-10 sm:h-25 sm:px-2.5", !word && "min-w-10 sm:min-w-16")}>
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
          <Act onClick={listen} className="min-w-36"><Glyph name={now < 0 ? "play" : "pause"} />{now < 0 ? "Écouter" : "Arrêter"}</Act>
          {rules.map(([label, ids]) => {
            const gone = ids.every((id) => cuts[id] !== undefined);
            return <Act key={label} kind="line" aria-pressed={gone} onClick={() => snip(ids)} className={gone ? "line-through decoration-(--tint) decoration-3" : undefined}>{label}</Act>;
          })}
          <Act kind="bare" onClick={() => { hush(); onCuts({}); }} className="ms-2">Tout recoller</Act>
        </div>
        <div className="mt-4 [--spare:0rem] sm:[--spare:15rem]">
          <div className="relative flex items-center gap-5 max-sm:flex-col max-sm:items-start max-sm:gap-2">
            <div aria-hidden style={{ width: `calc((100% - var(--spare)) * ${left / full})` }} className="flex h-16 bg-(--tint) transition-[width] duration-700 ease-[cubic-bezier(.3,.8,.2,1)] motion-reduce:transition-none sm:h-20">
              {slices.map(({ id, long, wave }) => (
                <span key={id} style={{ flexGrow: cuts[id] === undefined ? long : 0, transitionDelay: `${cuts[id] ?? 0}ms` }} className="min-w-0 basis-0 transition-[flex-grow] duration-400 motion-reduce:transition-none"><svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full fill-(--on-tint)"><path d={wave} /></svg></span>
              ))}
            </div>
            {now >= 0 && <span ref={head} aria-hidden className="absolute top-0 left-0 h-16 w-1 bg-(--ink) max-sm:top-auto sm:-top-2 sm:h-24" />}
            <p role="status" className="px-5 leading-tight sm:px-0"><span aria-hidden className="font-(family-name:--display) text-[2.5rem] tracking-[-0.03em] tabular-nums">{seconds(shown)}&nbsp;s</span><span className="sr-only">{seconds(left)}&nbsp;s.</span><br /><span className="text-(--soft)">{left < full ? `${seconds(full - left)}\u00a0s par terre` : "La prise entière"}</span></p>
          </div>
          <div aria-hidden style={{ backgroundImage: "linear-gradient(90deg, var(--ink) 1px, transparent 1px)", backgroundSize: `calc((100% - var(--spare)) / ${full / RATE}) 100%` }} className="mt-2 h-2.5 max-sm:hidden" />
        </div>
      </div>
    </section>
  );
}

/** Les sous-titres du montage : une ligne par virgule ou par point, à l'heure exacte de ce qui reste. */
function subtitles({ slices, cuts }: Pick<TableProps, "slices" | "cuts">) {
  const lines: { text: string; from: number; to: number }[] = [];
  let [clock, open] = [0, true];
  slices.forEach(({ id, word, long }, i) => {
    if (cuts[id] !== undefined) return;
    const [start, next] = [clock, slices[i + 1]];
    clock += long;
    if (!word) return;
    // Un « euh » qui tombe emporte la virgule qui l'annonçait.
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
  /** Le morceau ramassé quitte la liste : le clavier passe à son voisin, au lieu de repartir du haut de la page. */
  const glue = (id: number, from: HTMLElement) => {
    const [place, list] = [from.closest("li"), from.closest("ul")];
    ((place?.nextElementSibling ?? place?.previousElementSibling)?.querySelector("button") ?? list)?.focus();
    onCuts(Object.fromEntries(Object.entries(cuts).filter(([one]) => Number(one) !== id)));
  };
  return (
    <Part name="extra" tone="card" className="overflow-hidden" inner="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
      <div>
        <Title>Les chutes restent par terre</Title>
        <Lead className="mt-5">Rien n’est jeté. Ramassez un morceau&nbsp;: il reprend sa place dans la bande, et les sous-titres se remettent à l’heure.</Lead>
        <ul tabIndex={-1} className="mt-10 flex min-h-44 flex-wrap items-start gap-x-1 gap-y-3 outline-none">
          {scraps.length ? scraps.map(({ id, word, long, wave }) => (
            <li key={id} style={{ rotate: `${lean(id)}deg` }}><button type="button" aria-label={`Recoller ${word || `le blanc de ${seconds(long)}\u00a0s`}`} onClick={(e) => glue(id, e.currentTarget)} className={join(RING, "block cursor-pointer transition-[translate] duration-150 hover:-translate-y-2 motion-reduce:transition-none")}><Scrap wave={wave} word={word} className={word ? "" : "min-w-16"} /></button></li>
          )) : <li className="text-(--soft)">Le sol est propre. Remontez barrer quelque chose.</li>}
        </ul>
      </div>
      <div className="self-start bg-(--paper) p-6 sm:p-9">
        <ol aria-label="Les sous-titres du montage" className="grid gap-4">
          {lines.map(({ text, from, to }) => (
            <li key={from} className="grid gap-x-6 sm:grid-cols-[8.5rem_1fr]">
              <span className="pt-1 text-[0.9375rem] text-(--soft) tabular-nums">{seconds(from)} à {seconds(to)}</span>
              <span className="font-(family-name:--display) text-[1.5rem] leading-tight">{text}</span>
            </li>
          ))}
        </ol>
        <Act onClick={carry} className="mt-8">Emporter le fichier .srt</Act>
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
      <NavSplit name="Ciseaux" mark={<Shears open={24} className="h-9 rotate-[24deg]" />} links={[["La table de montage", "#demo"], ["La marche à suivre", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Essayer", "#debut"]} />
      <main>
        <Bench tape={tape} slices={slices} cuts={cuts} onCuts={setCuts} />
        <Floor tape={tape} slices={slices} cuts={cuts} onCuts={setCuts} />
        <Steps
          title="Le stylo fait tout le travail"
          items={[
            { title: "Déposez le son", text: "Une interview, un cours d’une heure, une voix posée sur le téléphone. L’original ne bougera plus jamais.", figure: <Scrap wave={euh} className="w-40" /> },
            { title: "Lisez-le", text: "Chaque mot arrive avec son morceau de bande et le nom de la personne qui l’a dit.", figure: <Scrap wave={euh} word="euh," className="w-40" /> },
            { title: "Barrez", text: "Un mot, une phrase d’un seul trait, tous les «\u00a0euh\u00a0» d’un coup. Vous entendez le raccord avant de décider.", figure: <Scrap wave={euh} word="euh," className="w-40 rotate-6 line-through decoration-(--tint) decoration-3" /> },
            { title: "Emportez", text: "Le son, le texte et les sous-titres, déjà d’accord entre eux.", figure: <span className="flex gap-px"><Scrap wave={wave(11)} word="j’avais" /><Scrap wave={wave(13)} word="onze" /></span> },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "J’ai enlevé quatorze minutes de «\u00a0voilà\u00a0» à une heure d’entretien. L’invité m’a remerciée d’avoir gardé toutes ses idées.", who: "Maud Kerbrat", role: "documentariste à la radio" }}
          note="Témoignage d’exemple&nbsp;: Maud n’existe pas, ses «&nbsp;voilà&nbsp;» non plus."
          side={<div aria-hidden className="relative h-80 max-lg:hidden">{Array.from({ length: 14 }, (_, i) => <Scrap key={i} wave={wave(i + 2)} word="voilà" className="absolute! bg-[#d6006e]!" />).map((scrap, i) => <span key={i} className="absolute" style={{ left: `${(i * 37) % 71}%`, bottom: `${Math.floor(i / 3) * 15}%`, rotate: `${lean(i * 5 + 3) * 2.4}deg` }}>{scrap}</span>)}</div>}
        />
        <PlanMeter
          title="Vous payez les heures, pas les coupes"
          lead="Une heure déposée compte une fois, même remontée douze fois. Deux heures par mois sont offertes."
          dial={{ label: "Heures déposées par mois", min: 1, max: 60, from: 8, show: (hours) => `${hours}\u00a0h` }}
          price={(hours) => `${(Math.max(0, Math.min(hours, 20) - 2) * 1.8 + Math.max(0, hours - 20) * 0.9).toFixed(2).replace(".", ",")}\u00a0€`}
          lines={(hours) => [["Les deux premières", "0\u00a0€"], [`De la 3e à la 20e, à 1,80\u00a0€`, `${(Math.max(0, Math.min(hours, 20) - 2) * 1.8).toFixed(2).replace(".", ",")}\u00a0€`], ["Les suivantes, à 0,90\u00a0€", `${(Math.max(0, hours - 20) * 0.9).toFixed(2).replace(".", ",")}\u00a0€`]]}
          act="Déposer une heure"
          note="Sans abonnement. Un mois sans rien déposer coûte zéro."
        />
        <FaqSplit
          tone="card"
          title="Avant de sortir les ciseaux"
          items={[
            ["Entend-on la coupure\u00a0?", "Rarement. Les deux bords se fondent l’un dans l’autre sur quelques millièmes de seconde. Si le raccord s’entend, vous le décalez d’un cheveu."],
            ["Et si je coupe trop\u00a0?", "Le morceau reste par terre, sous la table. Il se recolle à sa place exacte, même six mois plus tard."],
            ["Deux personnes parlent en même temps\u00a0?", "Chaque voix a sa bande. Barrer l’une n’abîme pas l’autre, à condition que chacune ait eu son micro."],
            ["Quelles langues lisez-vous\u00a0?", "Le français, l’anglais, l’espagnol, l’italien et le portugais. Chacune a ses hésitations, et nous en tenons le carnet."],
            ["Qui peut écouter mes enregistrements\u00a0?", "Vous, et les personnes que vous invitez. Rien ne sert à entraîner quoi que ce soit."],
          ]}
        />
        <EndField title="Une phrase à vous, hésitations comprises" lead="Écrivez-la comme vous la diriez. Le carnet des «&nbsp;euh&nbsp;» fait le tri ici, dans la page." label="Votre phrase" hint="Euh, je, je voulais dire oui" act="Donner un coup de ciseaux" done={tidy} />
      </main>
      <FootLine name="Ciseaux" mark={<Shears open={24} className="h-8 rotate-[24deg]" />} links={[["La table", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Ciseaux, Maud et les tarifs sont imaginaires. La voix est fabriquée par la page, avec un bourdon et trois résonances&nbsp;: elle marmonne, c’est normal. Les durées, les coupes et les sous-titres sont calculés à partir d’elle." />
    </div>
  );
}
