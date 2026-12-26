"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Act, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useDrawing, useSeen, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#f2f1ec",
  card: "#ffffff",
  ink: "#10241a",
  soft: "#4b5a51",
  line: "#d0d4c9",
  tint: "#1c7a4a",
  onTint: "#ffffff",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  round: 24,
  press: 999,
  weight: 600,
  track: -0.045,
  lead: 1.08,
  size: 4,
};

// --- Le son, fabriqué ici ----------------------------------------------------
const [RATE, SPAN] = [8000, 6];
const LONG = RATE * SPAN;
const noiseOf = (seed: number) => {
  let now = seed * 7919 + 1;
  return () => (now = (now * 16807) % 2147483647) / 1073741823.5 - 1;
};
/** Trois résonances de la bouche en hertz, la force de la voix, celle du souffle, la durée en millièmes. */
const SOUNDS: Record<string, readonly [number, number, number, number, number, number]> = {
  a: [700, 1300, 2500, 1, 0, 100], A: [620, 980, 2500, 0.9, 0, 140], e: [380, 2050, 2650, 0.9, 0, 95], E: [540, 1800, 2550, 1, 0, 105], i: [280, 2250, 2950, 0.75, 0, 95], I: [560, 1500, 2550, 0.9, 0, 135], o: [420, 820, 2450, 0.9, 0, 110], O: [560, 1050, 2450, 1, 0, 100], N: [440, 820, 2450, 0.9, 0, 140], u: [300, 780, 2300, 0.8, 0, 95], x: [410, 1420, 2350, 0.85, 0, 85],
  l: [340, 1250, 2600, 0.5, 0, 55], m: [250, 1050, 2200, 0.45, 0, 65], n: [250, 1500, 2400, 0.45, 0, 60], r: [480, 1180, 2300, 0.35, 0.15, 60], v: [260, 1200, 2600, 0.3, 0.1, 60], z: [270, 1700, 3400, 0.25, 0.2, 70], Z: [270, 1800, 2500, 0.28, 0.24, 70], s: [300, 1700, 3400, 0, 0.32, 90], d: [220, 1700, 2500, 0.18, 0, 50], b: [220, 900, 2300, 0.18, 0, 55], _: [450, 1400, 2400, 0, 0, 60],
};
function speak(text: string, pitch: number): Float64Array {
  const [out, mouth, past, hiss] = [new Float64Array(LONG), [450, 1400, 2400, 0, 0], new Float64Array(6), noiseOf(5)];
  let [at, turn] = [0, 0];
  for (const letter of text.replace(/[tk]/g, "_").repeat(3)) {
    const goal = SOUNDS[letter] ?? [450, 1400, 2400, 0, 0, 60];
    for (let n = (goal[5] * RATE) / 1000; n > 0 && at < LONG; n--, at++) {
      for (let i = 0; i < 5; i++) mouth[i] = (mouth[i] ?? 0) + ((goal[i] ?? 0) - (mouth[i] ?? 0)) * 0.012;
      turn = (turn + (pitch * (1 + 0.13 * Math.sin(at / 2600) + 0.06 * Math.sin(at / 910))) / RATE) % 1;
      let x = (0.5 - turn) * (mouth[3] ?? 0) + hiss() * 0.25 * (mouth[4] ?? 0);
      for (let k = 0; k < 3; k++) {
        const [b, c] = [2 * 0.965 * Math.cos((2 * Math.PI * (mouth[k] ?? 0)) / RATE), -0.965 * 0.965];
        const y = (1 - b - c) * x + b * (past[k * 2] ?? 0) + c * (past[k * 2 + 1] ?? 0);
        past[k * 2 + 1] = past[k * 2] ?? 0;
        past[k * 2] = y;
        x = y;
      }
      out[at] = x;
    }
  }
  return out;
}
const steady = (x: number) => Math.max(0, Math.min(1, x));
/** Les trois voisins. Le même bruit sort de la même graine, sur toutes les machines. */
const NEIGHBOURS: readonly ((seed: number) => Float64Array)[] = [
  (seed) => {
    const [hiss, out] = [noiseOf(seed), new Float64Array(LONG)];
    for (let bark = 0; bark < 9; bark++) {
      const start = Math.floor((0.15 + bark * 0.62 + ((bark * seed) % 3) * 0.11) * RATE);
      let turn = 0;
      for (let n = 0; n < RATE * 0.2 && start + n < LONG; n++) {
        const t = n / RATE;
        turn += (610 - 1250 * t + (bark % 2) * 70) / RATE;
        out[start + n] = steady(t * 90) * Math.exp(-t * 11) * (Math.sin(turn * 6.283) + 0.8 * Math.sin(turn * 12.566) + 0.6 * Math.sin(turn * 18.85) + 0.7 * hiss());
      }
    }
    return out;
  },
  (seed) => {
    const hiss = noiseOf(seed + 20);
    let turn = 0;
    return Float64Array.from({ length: LONG }, (_, i) => {
      const t = i / RATE + seed * 0.7;
      const run = steady(Math.sin(t * 2.1) * 4 + 1.2);
      turn += (300 + 60 * run) / RATE;
      return run * (0.62 + 0.38 * Math.sign(Math.sin(t * 150))) * (((turn * 3.1) % 1) - 0.5 + 0.9 * (((turn * 7.7) % 1) - 0.5) + 0.8 * hiss());
    });
  },
  (seed) => {
    const [hiss, out] = [noiseOf(seed + 40), new Float64Array(LONG)];
    let low = 0;
    for (let i = 0; i < LONG; i++) {
      low += (hiss() - low) * 0.25;
      out[i] = low * 0.55 * (0.7 + 0.3 * Math.sin(i / 1900 + seed));
    }
    for (let cup = 0; cup < 26; cup++) {
      const [start, tone] = [Math.floor((((cup * 0.618 + seed * 0.37) % 1) * 0.95 + 0.01) * LONG), 2100 + ((cup * 613) % 1500)];
      for (let n = 0; n < 900 && start + n < LONG; n++) out[start + n] = (out[start + n] ?? 0) + 0.8 * Math.exp(-n / 190) * Math.sin((n * tone * 6.283) / RATE);
    }
    return out;
  },
];

// --- La sourdine -------------------------------------------------------------
const [SIZE, HOP, BINS] = [512, 256, 257];
const [COS, SIN] = [Math.cos, Math.sin].map((turn) => Float64Array.from({ length: SIZE / 2 }, (_, k) => turn((2 * Math.PI * k) / SIZE))) as [Float64Array, Float64Array];
/** La transformée de Fourier rapide, sur place. `way` : 1 pour découper en fréquences, -1 pour revenir au son. */
function fourier(re: Float64Array, im: Float64Array, way: 1 | -1) {
  for (let i = 1, j = 0; i < SIZE; i++) {
    let bit = SIZE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) for (const part of [re, im]) [part[i], part[j]] = [part[j] ?? 0, part[i] ?? 0];
  }
  for (let half = 1; half < SIZE; half *= 2)
    for (let k = 0; k < half; k++) {
      const [cos, sin] = [COS[(k * SIZE) / 2 / half] ?? 0, -way * (SIN[(k * SIZE) / 2 / half] ?? 0)];
      for (let a = k; a < SIZE; a += half * 2) {
        const b = a + half;
        const u = (re[b] ?? 0) * cos - (im[b] ?? 0) * sin;
        const v = (re[b] ?? 0) * sin + (im[b] ?? 0) * cos;
        re[b] = (re[a] ?? 0) - u;
        im[b] = (im[a] ?? 0) - v;
        re[a] = (re[a] ?? 0) + u;
        im[a] = (im[a] ?? 0) + v;
      }
    }
}
const FRAMES = Math.floor((LONG - SIZE) / HOP) + 1;
const fade = (n: number) => Math.sin((Math.PI * (n + 0.5)) / SIZE);
/** Une tranche de 64 millièmes, étalée en 257 fréquences. Deux tranches voisines se chevauchent à moitié. */
function slice(sound: Float64Array, f: number) {
  const [re, im] = [new Float64Array(SIZE), new Float64Array(SIZE)];
  for (let n = 0; n < SIZE; n++) re[n] = (sound[f * HOP + n] ?? 0) * fade(n);
  fourier(re, im, 1);
  return { re, im };
}
/** Quelques tranches bien remplies d'un son entendu avant l'appel : c'est tout ce que la sourdine en retient. */
function lesson(sound: Float64Array, many: number): Float64Array[] {
  const all = Array.from({ length: FRAMES }, (_, f) => {
    const { re, im } = slice(sound, f);
    const bins = Float64Array.from({ length: BINS }, (_, k) => Math.hypot(re[k] ?? 0, im[k] ?? 0));
    return { bins, sum: bins.reduce((a, b) => a + b, 0) };
  });
  const loud = Math.max(...all.map(({ sum }) => sum)) * 0.12;
  const full = all.filter(({ sum }) => sum > loud);
  return Array.from({ length: many }, (_, i) => full[Math.floor((i * full.length) / many)]).flatMap((one) => (one ? [one.bins.map((v) => v / one.sum)] : []));
}
const level = (sound: Float64Array) => Math.sqrt(sound.reduce((sum, v) => sum + v * v, 0) / sound.length);
const decibels = (a: number, b: number) => 20 * Math.log10(a / b);
/** La force de chaque voisin, comparée à celle de la voix. */
const LOUD = [0.95, 0.75, 0.6];
const TAUGHT = [["lamEzNdxmanusalAverlxZardI_ilAnEmoOvi_", 126], ["sEsilyiSAtOrOvazemu_puraledynzafEr_", 118]] as const;
const [OF_VOICE, OF_NOISE] = [18, 10];
/** Ce qui s'apprend une fois : la voix sur d'autres phrases, les bruits sur d'autres enregistrements. */
let school: { voice: Float64Array; din: readonly Float64Array[]; peaks: readonly Float64Array[]; known: Float64Array; many: number } | null = null;

type Track = "voice" | "noise" | "kept" | "rest";
const [GRAINS, TRACKS] = [480, ["voice", "noise", "kept", "rest"] as const];
interface Take {
  sound: Record<Track, Float64Array>;
  /** Le même son, réduit à ses crêtes pour le dessin. */
  tops: Record<Track, Float64Array>;
  before: number;
  after: number;
}
const four = (long: number) => Object.fromEntries(TRACKS.map((name) => [name, new Float64Array(long)])) as Record<Track, Float64Array>;
const crest = ({ sound, tops }: Take, names: readonly Track[], from: number, to: number) => {
  for (const name of names)
    for (let i = Math.floor((from * GRAINS) / LONG); i < (to * GRAINS) / LONG && i < GRAINS; i++) {
      let top = 0;
      for (let n = Math.floor((i * LONG) / GRAINS); n < ((i + 1) * LONG) / GRAINS; n++) top = Math.max(top, Math.abs(sound[name][n] ?? 0));
      tops[name][i] = top;
    }
};
/** Les crêtes d'un son, une par trait du dessin. */
const peaksOf = (sound: Float64Array) => Float64Array.from({ length: GRAINS }, (_, g) => sound.subarray(Math.floor((g * LONG) / GRAINS), Math.ceil(((g + 1) * LONG) / GRAINS)).reduce((top, v) => Math.max(top, Math.abs(v)), 0));
/**
 * Chaque tranche est expliquée par un mélange de voix et de bruits appris ; on garde, fréquence par fréquence, la part de la voix.
 * Le travail se fait par bouchées : la page ne se fige pas, et l'on voit la bande se nettoyer.
 */
function* treat(take: Take, on: readonly boolean[]): Generator<undefined, void> {
  if (!school) {
    const [voice, atoms, din]: [Float64Array, Float64Array[], Float64Array[]] = [speak("bNZuratus__NkomAs____vuzAtAdelxSjI____sEmamA_", 122), [], []];
    yield;
    for (const [text, pitch] of TAUGHT) {
      atoms.push(...lesson(speak(text, pitch), OF_VOICE));
      yield;
    }
    for (const [i, make] of NEIGHBOURS.entries()) {
      const sound = make(1);
      const gain = (level(voice) * (LOUD[i] ?? 1)) / level(sound);
      din.push(sound.map((v) => v * gain));
      yield;
      atoms.push(...lesson(make(2), OF_NOISE));
      yield;
    }
    const known = new Float64Array(atoms.length * BINS);
    atoms.forEach((bins, a) => known.set(bins, a * BINS));
    school = { voice, din, peaks: din.map(peaksOf), known, many: atoms.length };
  }
  const { voice, din, known, many } = school;
  const { sound } = take;
  sound.voice.set(voice);
  din.forEach((one, i) => on[i] && one.forEach((v, n) => (sound.noise[n] = (sound.noise[n] ?? 0) + v)));
  crest(take, ["voice", "noise"], 0, LONG);
  take.before = decibels(level(sound.voice), level(sound.noise));
  yield;
  const [parts, mix, guess, talk, ratio] = [many, BINS, BINS, BINS, BINS].map((long) => new Float64Array(long)) as [Float64Array, Float64Array, Float64Array, Float64Array, Float64Array];
  const learnt = TAUGHT.length * OF_VOICE;
  for (let f = 0; f < FRAMES; f++) {
    const [v, n] = [slice(sound.voice, f), slice(sound.noise, f)];
    for (let k = 0; k < BINS; k++) mix[k] = Math.hypot((v.re[k] ?? 0) + (n.re[k] ?? 0), (v.im[k] ?? 0) + (n.im[k] ?? 0)) + 1e-9;
    parts.fill(1);
    for (let turn = 0; turn < 11; turn++) {
      guess.fill(1e-12);
      talk.fill(0);
      for (let a = 0, at = 0; a < many; a++) {
        const part = parts[a] ?? 0;
        for (let k = 0; k < BINS; k++, at++) {
          const add = (known[at] ?? 0) * part;
          guess[k] = (guess[k] ?? 0) + add;
          if (a < learnt) talk[k] = (talk[k] ?? 0) + add;
        }
      }
      if (turn === 10) break;
      for (let k = 0; k < BINS; k++) ratio[k] = (mix[k] ?? 0) / (guess[k] ?? 1);
      for (let a = 0, at = 0; a < many; a++) {
        let sum = 0;
        for (let k = 0; k < BINS; k++, at++) sum += (known[at] ?? 0) * (ratio[k] ?? 0);
        parts[a] = (parts[a] ?? 0) * sum;
      }
    }
    for (const [{ re, im }, out] of [[v, sound.kept], [n, sound.rest]] as const) {
      for (let k = 0; k < SIZE; k++) {
        const bin = k < BINS ? k : SIZE - k;
        const share = (talk[bin] ?? 0) / (guess[bin] ?? 1);
        const mask = share ** 2 / (share ** 2 + (1 - share) ** 2);
        re[k] = (re[k] ?? 0) * mask;
        im[k] = (im[k] ?? 0) * mask;
      }
      fourier(re, im, -1);
      for (let i = 0; i < SIZE; i++) out[f * HOP + i] = (out[f * HOP + i] ?? 0) + ((re[i] ?? 0) / SIZE) * fade(i);
    }
    crest(take, ["kept", "rest"], f * HOP, f * HOP + SIZE);
    yield;
  }
  take.after = decibels(level(sound.voice), level(sound.voice.map((v, i) => (sound.kept[i] ?? 0) + (sound.rest[i] ?? 0) - v)));
}

// --- Les dessins -------------------------------------------------------------
const Dog = ({ coat = "#10241a", collar = "#1c7a4a", className }: { coat?: string; collar?: string; className?: string }) => (
  <svg viewBox="0 0 124 108" aria-hidden className={className}>
    <path d="M17 50C5 42 3 28 9 16" fill="none" stroke={coat} strokeWidth="8" strokeLinecap="round" />
    <path d="M13 48C13 41 19 38 27 38H68C76 38 81 44 81 52V66C81 71 77 73 72 73H23C17 73 13 69 13 63Z" fill={coat} />
    {[17, 31, 58, 71].map((x) => <rect key={x} x={x} y="62" width="10" height="42" rx="5" fill={coat} />)}
    <g style={{ rotate: "calc(var(--din, 0) * -14deg)", transformOrigin: "74px 50px" }}>
      <path d="M60 46L73 16L97 26L82 62Z" fill={coat} />
      <circle cx="86" cy="24" r="15" fill={coat} />
      <path d="M86 28L111 31C115 32 114 38 110 38L84 38Z" fill={coat} style={{ rotate: "calc(var(--din, 0) * 30deg)", transformOrigin: "86px 30px" }} />
      <path d="M86 9L117 17C121 19 120 26 116 27L88 31Z" fill={coat} style={{ rotate: "calc(var(--din, 0) * -9deg)", transformOrigin: "86px 28px" }} />
      <circle cx="93" cy="18" r="2.4" fill="#f2f1ec" />
      <path d="M77 9C68 6 64 20 69 34C77 33 84 22 83 13Z" fill={coat} stroke="#f2f1ec" strokeWidth="2.5" />
      <path d="M66 37L85 47" stroke={collar} strokeWidth="6" strokeLinecap="round" />
    </g>
  </svg>
);
const Drill = () => (
  <svg viewBox="0 0 124 108" aria-hidden className="h-full">
    <g style={{ translate: "calc(var(--din, 0) * 5px) calc(var(--din, 0) * -2px)" }}>
      <path d="M22 26H74V54H22C13 54 10 48 10 40S13 26 22 26Z" fill="#1c7a4a" /><path d="M24 52H48L42 88H20Z" fill="#10241a" /><path d="M12 86H50V102H12Z" fill="#1c7a4a" /><path d="M50 56V68" stroke="#10241a" strokeWidth="6" strokeLinecap="round" /><path d="M74 31H90V49H74Z" fill="#10241a" /><path d="M90 37H114L121 40L114 43H90Z" fill="#7c8a80" /><path d="M95 37L99 43M103 37L107 43M111 37L114 42" stroke="#f2f1ec" strokeWidth="1.6" /><path d="M24 34H58" stroke="#f2f1ec" strokeWidth="4" strokeLinecap="round" />
    </g>
  </svg>
);
const Cups = () => (
  <svg viewBox="0 0 124 108" aria-hidden className="h-full">
    <g style={{ rotate: "calc(var(--din, 0) * 7deg)", transformOrigin: "60px 100px" }}>
      <path d="M20 58H88V74C88 88 78 96 54 96S20 88 20 74Z" fill="#10241a" /><path d="M88 64C106 64 106 86 84 86" fill="none" stroke="#10241a" strokeWidth="7" /><ellipse cx="54" cy="58" rx="34" ry="7" fill="#8a5a2c" /><path d="M10 98H98" stroke="#1c7a4a" strokeWidth="7" strokeLinecap="round" />
      <path d="M38 44C30 34 46 28 38 16M54 42C46 32 62 26 54 12M70 44C62 34 78 28 70 16" fill="none" stroke="#1c7a4a" strokeWidth="5" strokeLinecap="round" />
    </g>
  </svg>
);
const WHO = [["Le chien", "aboie", "dort"], ["La perceuse", "perce", "au placard"], ["Le café", "bavarde", "fermé"]] as const;

function Mute() {
  const host = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const crowd = useRef<HTMLUListElement>(null);
  /** Ouvert dans le clic, gardé jusqu'au départ : un contexte ouvert plus tard, sans un geste, reste muet dans Safari. */
  const air = useRef<AudioContext | null>(null);
  const play = useRef<{ ear: AudioContext; raw: GainNode; clean: GainNode; from: number } | null>(null);
  const [on, setOn] = useState<readonly boolean[]>([true, true, false]);
  const [cut, setCut] = useState(0.52);
  const [heard, setHeard] = useState<"" | "raw" | "clean">("");
  const seen = useSeen(host, 0.15);
  /** La prise que l'on dessine, son calcul en cours, et la dernière prise finie, que l'on peut écouter. */
  const work = useRef<{ on: readonly boolean[]; take: Take; steps: Generator<undefined, void> | null } | null>(null);
  const [treated, setTreated] = useState<Take | null>(null);
  const sounding = heard !== "" && seen;
  useEffect(() => () => {
    void air.current?.close();
    air.current = null;
  }, []);
  useEffect(() => {
    const ear = air.current;
    if (!sounding || !treated || !ear) return;
    void ear.resume();
    const reels: AudioBufferSourceNode[] = [];
    const tape = (a: Float64Array, b: Float64Array) => {
      const [buffer, source, gain] = [ear.createBuffer(1, LONG, RATE), ear.createBufferSource(), ear.createGain()];
      const data = buffer.getChannelData(0);
      const top = a.reduce((most, v, i) => Math.max(most, Math.abs(v + (b[i] ?? 0))), 0.001);
      for (let i = 0; i < LONG; i++) data[i] = (((a[i] ?? 0) + (b[i] ?? 0)) / top) * 0.55 * Math.min(1, i / 200, (LONG - i) / 200);
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(ear.destination);
      source.start();
      reels.push(source);
      return gain;
    };
    play.current = { ear, raw: tape(treated.sound.voice, treated.sound.noise), clean: tape(treated.sound.kept, treated.sound.rest), from: ear.currentTime };
    return () => {
      play.current = null;
      for (const reel of reels) reel.stop();
      // En quittant la page, le contexte est déjà fermé : il n'y a plus rien à suspendre.
      ear.suspend().catch(() => {});
    };
  }, [sounding, treated]);
  /** Le son entre à gauche, traverse la sourdine et ressort à droite. */
  useDrawing(flow, (c, { width, height, dpr, time, still }) => {
    c.clearRect(0, 0, width, height);
    if (work.current?.on !== on) {
      const take: Take = { sound: four(LONG), tops: four(GRAINS), before: 0, after: 0 };
      work.current = { on, take, steps: treat(take, on) };
    }
    const { take, steps } = work.current;
    const until = performance.now() + 9;
    while (work.current.steps && (still || performance.now() < until)) {
      if (!steps?.next().done) continue;
      work.current.steps = null;
      setTreated(take);
    }
    const crests = take.tops;
    const now = play.current;
    if (now) {
      now.raw.gain.setTargetAtTime(heard === "raw" ? 1 : 0, now.ear.currentTime, 0.03);
      now.clean.gain.setTargetAtTime(heard === "clean" ? 1 : 0, now.ear.currentTime, 0.03);
    }
    const [step, mid, clock] = [6 * dpr, height / 2, now ? now.ear.currentTime - now.from : time * 0.55 + 2.2];
    const top = height * 0.47;
    // Une seconde fait toujours la même largeur : le téléphone en montre moins, pas plus serré.
    const pace = GRAINS / SPAN;
    const head = clock * pace + (cut * width) / step;
    const wall = cut * width;
    const read = (from: Float64Array, at: number) => from[((Math.floor(at) % GRAINS) + GRAINS) % GRAINS] ?? 0;
    const loud = 3.1;
    for (let i = -1; i * step < width + step; i++) {
      const x = i * step - ((head % 1) * -step);
      const at = Math.floor(head) - i;
      const past = x > wall;
      const [voice, noise] = past ? [read(crests.kept, at), read(crests.rest, at)] : [read(crests.voice, at), read(crests.noise, at)];
      const [tall, rough] = [Math.min(1, voice / loud) ** 0.85 * top, Math.min(1.05, noise / loud) ** 0.8 * top];
      c.fillStyle = "#10241a";
      const [up, down] = [37, 53].map((k) => rough * (0.72 + ((at * k) % 11) * 0.028)) as [number, number];
      if (rough > dpr) c.fillRect(x, mid - up, step * 0.8, up + down);
      c.fillStyle = past ? "#1c7a4a" : "#7fd3a4";
      c.beginPath();
      c.roundRect(x + step * 0.08, mid - Math.max(tall, dpr * 1.5), step * 0.62, Math.max(tall, dpr * 1.5) * 2, step * 0.3);
      c.fill();
    }
    const start = Math.floor(head);
    NEIGHBOURS.forEach((_, i) => crowd.current?.children[i] instanceof HTMLElement && (crowd.current.children[i] as HTMLElement).style.setProperty("--din", on[i] ? String(Math.min(1, read(school?.peaks[i] ?? crests.noise, start) / loud) * (i ? 0.6 + 0.4 * Math.sin(time * 60) : 1)) : "0"));
    return true;
  });
  const slide = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const frame = flow.current?.getBoundingClientRect();
    if (frame) setCut(Math.max(0.1, Math.min(0.9, (event.clientX - frame.left) / frame.width)));
  };
  const nudge = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -0.04, ArrowRight: 0.04, Home: -1, End: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    setCut(Math.max(0.1, Math.min(0.9, cut + by)));
  };
  useTour(host, [[3200, () => setCut(0.24)], [2000, () => setCut(0.74)], [2000, () => setCut(0.52)], [1200, () => setOn([true, true, true])], [3000, () => setOn([true, false, false])], [3000, () => setOn([true, true, false])]], 0.3);
  const say = (n: number) => `${Math.abs(n).toFixed(1).replace(".", ",")}\u00a0dB`;
  const quiet = !on.some(Boolean);
  const waits = !treated || !Number.isFinite(treated.before);
  const hear = (what: "raw" | "clean") => {
    air.current ??= new AudioContext();
    void air.current.resume();
    setHeard(heard === what ? "" : what);
  };
  const listen = (what: "raw" | "clean", label: string) => <Act kind={what === "clean" ? "solid" : "line"} onClick={() => hear(what)} className="border-(--ink)!"><Glyph name={heard === what ? "pause" : "play"} />{heard === what ? "Couper" : label}</Act>;
  return (
    <section data-part="hero" className="overflow-hidden pt-4 pb-14">
      <div className="mx-auto max-w-[96rem] px-5 sm:px-8 lg:px-12">
        <h1 className="grid font-(family-name:--display) text-[clamp(3rem,7vw,7rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em] lg:grid-cols-2"><span>Le chien aboie,</span><span className="lg:text-end">la réunion passe</span></h1>
        <div className="mt-6 grid items-center gap-x-14 gap-y-5 lg:grid-cols-2">
          <Lead>Sourdine sépare votre voix de tout ce qui l’entoure, sur votre machine, pendant que vous parlez. Les autres n’entendent que vous.</Lead>
          <p className="flex flex-wrap gap-3 lg:justify-end"><Go href="#debut">Mettre une sourdine</Go></p>
        </div>
      </div>
      <div ref={host} data-part="demo" id="demo" className="relative mt-8 scroll-mt-10">
        <ul ref={crowd} aria-label="Les voisins" className="relative z-10 mx-auto flex max-w-[96rem] gap-2 px-5 sm:gap-6 sm:px-8 lg:px-12">
          {WHO.map(([name, busy, calm], i) => (
            <li key={name} className="max-sm:flex-1">
              <button type="button" aria-pressed={on[i]} onClick={() => setOn(on.map((was, j) => (i === j ? !was : was)))} className={join(RING, "group flex w-full cursor-pointer flex-col items-start rounded-[18px] sm:flex-row sm:items-end sm:gap-3")}>
                <span className={join("block h-20 transition-opacity duration-200 sm:h-28", !on[i] && "opacity-35 group-hover:opacity-70")}>{i === 0 ? <Dog className="h-full" /> : i === 1 ? <Drill /> : <Cups />}</span>
                <span className={join("pb-1 text-start leading-tight font-semibold", !on[i] && "text-(--soft)")}>{name}<br /><span className="font-normal">{on[i] ? busy : calm}</span></span>
              </button>
            </li>
          ))}
        </ul>
        <div className="relative mt-6 h-64 sm:mt-8 sm:h-80">
          <div aria-hidden className="absolute inset-y-0 end-0 ms-10 bg-(--card) transition-[left] duration-100 sm:ms-14" style={{ left: `${cut * 100}%` }} />
          <div ref={flow} aria-hidden className="absolute inset-0" />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Place de la sourdine. Avant elle, tout s’entend&nbsp;; après elle, la voix seule."
            aria-valuemin={10}
            aria-valuemax={90}
            aria-valuenow={Math.round(cut * 100)}
            aria-valuetext={`${Math.round(cut * 100)}\u00a0%`}
            onKeyDown={nudge}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={slide}
            className={join(RING, "absolute inset-y-[-6%] w-24 -translate-x-1/2 cursor-ew-resize touch-none rounded-[20px] transition-[left] duration-100 motion-reduce:transition-none sm:w-34")}
            style={{ left: `${cut * 100}%` }}
          >
            <svg viewBox="0 0 136 360" preserveAspectRatio="none" aria-hidden className="h-full w-full">
              <defs><linearGradient id="sourdine-metal" x1="0" x2="0" y1="0" y2="1">{[["0", "#22382c"], ["0.12", "#8fa598"], ["0.24", "#eef3ee"], ["0.36", "#a9bbb0"], ["0.62", "#587063"], ["0.84", "#8aa093"], ["1", "#1b2f24"]].map(([at, color]) => <stop key={at} offset={at} stopColor={color} />)}</linearGradient></defs>
              <path d="M24 6L112 84V276L24 354Z" fill="url(#sourdine-metal)" /><path d="M8 0H26V360H8C2 360 0 352 0 340V20C0 8 2 0 8 0Z" fill="url(#sourdine-metal)" /><path d="M26 0V360" stroke="#10241a" strokeOpacity="0.5" strokeWidth="3" /><path d="M112 82H128C133 82 136 88 136 94V266C136 272 133 278 128 278H112Z" fill="url(#sourdine-metal)" /><path d="M112 82V278" stroke="#10241a" strokeOpacity="0.5" strokeWidth="3" />
              {[["M64 52L104 88V118L64 92Z", "#d9a866"], ["M64 268L104 242V272L64 308Z", "#a87738"], ["M64 164H104V198H64Z", "#c69250"]].map(([d, color]) => <path key={d} d={d} fill={color} />)}
              <path d="M42 24V336M50 32V328" stroke="#10241a" strokeOpacity="0.22" strokeWidth="2" />
            </svg>
          </div>
        </div>
        <div className="mx-auto mt-7 grid max-w-[96rem] gap-x-14 gap-y-8 px-5 sm:px-8 md:grid-cols-2 lg:px-12">
          <div>
            <h2 className="text-[1.5rem] leading-tight font-semibold">Avant la sourdine</h2>
            <p aria-live="polite" className="mt-1 mb-4 text-[1.125rem] text-(--soft)">{quiet ? "La rue dort. Réveillez un voisin." : waits ? "On écoute la rue…" : treated.before < 0 ? `Le bruit dépasse votre voix de ${say(treated.before)}.` : `Votre voix ne dépasse le bruit que de ${say(treated.before)}.`}</p>
            {listen("raw", "Écouter la rue")}
          </div>
          <div className="md:text-end">
            <h2 className="text-[1.5rem] leading-tight font-semibold">Après la sourdine</h2>
            <p aria-live="polite" className="mt-1 mb-4 text-[1.125rem] text-(--soft)">{quiet ? "Rien à retirer." : waits ? "La sourdine trie…" : `Votre voix dépasse tout le reste de ${say(treated.after)}.`}</p>
            {listen("clean", "Écouter la voix")}
          </div>
        </div>
      </div>
    </section>
  );
}

const COATS = [["#10241a", "#ffffff"], ["#8a5a2c", "#10241a"], ["#1c7a4a", "#f2f1ec"], ["#d9a866", "#1c7a4a"], ["#7c8a80", "#10241a"]] as const;
/** Les décibels s'ajoutent en logarithme : doubler les chiens, c'est trois décibels de plus. */
function Pack() {
  const [many, setMany] = useState(2);
  const total = 80 + 10 * Math.log10(many);
  const [felt, wide] = [2 ** ((total - 80) / 10), 57 / Math.sqrt(many)];
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
      <div>
        <Title>Deux chiens ne font pas deux fois plus de bruit</Title>
        <Lead className="mt-5">Un chien à 80 décibels, plus un chien à 80 décibels&nbsp;: 83. Il en faut dix pour que l’oreille entende à peu près le double.</Lead>
        <Dial className="mt-8" label="Chiens dans la cour" shown={many > 1 ? `${many} chiens` : "1 chien"} value={many} min={1} max={40} onChange={setMany} />
        <p role="status" className="mt-4 text-[1.25rem] leading-snug"><span className="block font-(family-name:--display) text-[5rem] leading-none font-(--title-weight) tracking-[-0.05em] tabular-nums">{total.toFixed(1).replace(".", ",")}&nbsp;dB</span>{many > 1 ? `Environ ${felt.toFixed(1).replace(".", ",")} fois plus fort à l’oreille, pour ${many} fois plus de croquettes.` : "Il s’ennuie."}</p>
      </div>
      <div aria-hidden className="flex h-[17rem] flex-wrap content-end items-end justify-center gap-[1%] sm:h-[27rem]">
        {Array.from({ length: many }, (_, i) => <span key={i} style={{ width: `${wide * (0.86 + ((i * 7) % 5) * 0.07)}%`, scale: `${i % 3 === 1 ? -1 : 1} 1`, "--din": ((i * 3) % 4) / 3 } as CSSProperties} className="block transition-[width] duration-300 motion-reduce:transition-none starting:opacity-0"><Dog coat={COATS[(i * 3) % 5]?.[0]} collar={COATS[(i * 3) % 5]?.[1]} className="w-full" /></span>)}
      </div>
    </Part>
  );
}

export function SourdinePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M2 3H6L20 8.5V15.5L6 21H2Z" fill="#1c7a4a" /><path d="M10 6.5L16 8.8V11L10 9.5ZM10 14.5L16 13V15.2L10 17.5Z" fill="#d9a866" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Sourdine" mark={mark} links={[["Avant, après", "#demo"], ["Le procédé", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Essayer", "#debut"]} />
      <main>
        <Mute />
        <Pack />
        <Steps
          title="Soixante-quatre millièmes de seconde pour réfléchir"
          lead="Voilà ce que fait la démonstration du haut, dans cette page, avec une voix de synthèse. Rien n’est enregistré d’avance."
          items={[
            { title: "Découper", text: "Le son arrive en tranches de 64 millièmes de seconde. Chacune est étalée en 257 fréquences." },
            { title: "Comparer", text: "On cherche le mélange de voix et de bruits déjà entendus qui explique le mieux la tranche." },
            { title: "Garder", text: "Fréquence par fréquence, on ne laisse passer que la part qui revient à la voix." },
            { title: "Recoller", text: "Les tranches se fondent l’une dans l’autre. L’appel ne remarque rien, le chien non plus." },
          ]}
        />
        <ProofStories
          tone="ink"
          title="Ils ont gardé le chien"
          stories={[
            { who: "Cabinet Ozanne", before: "Un notaire, un appartement au-dessus d’une école, une récréation à dix heures pile.", after: "Les signatures se font à dix heures. Personne n’a plus demandé si c’était un jour férié." },
            { who: "Allô Tisane", before: "Neuf conseillères dans la même pièce, chacune entendue par les clients des huit autres.", after: "Chaque client n’entend que la sienne. Les cloisons ont été rendues." },
            { who: "Ravi Delcourt", before: "Des cours de guitare à distance, et une chaudière qui joue en si bémol.", after: "La guitare passe, la chaudière reste. Il a fallu lui apprendre la différence." },
          ]}
          note="Histoires d’exemple&nbsp;: ces clients n’existent pas. Les chaudières, si."
        />
        <PlanVersus
          title="Fermer la fenêtre, ou mettre une sourdine"
          sides={["Fermer la fenêtre", "Mettre une sourdine"]}
          rows={[
            ["Le prix", "Rien, et trente degrés en juillet", "5\u00a0€ par mois et par personne"],
            ["La perceuse du troisième", "Passe à travers le mur", "S’arrête à la sourdine"],
            ["Votre voix", "Un peu lasse", "La vôtre, sans effet de robinet"],
            ["Le chien", "Vexé", "N’en saura rien"],
            ["Pour essayer", "Une fenêtre", "Une heure par jour, gratuite, sans date de fin"],
          ]}
          foot={<Go href="#debut" className="mt-8">Essayer une heure par jour</Go>}
        />
        <FaqSplit
          tone="card"
          title="Parlez, on vous entend"
          items={[
            ["Où passe ma voix\u00a0?", "Dans votre ordinateur, et nulle part ailleurs. Le tri se fait sur place, même sans réseau."],
            ["Avec quel logiciel d’appel\u00a0?", "Tous. Sourdine se présente à eux comme un micro\u00a0: vous le choisissez dans la liste, une fois."],
            ["Et si je veux que l’on entende le bruit\u00a0?", "Un bouton la retire. Utile pour une guitare, une fanfare, ou un chien qui a vraiment quelque chose à dire."],
            ["Et le bruit chez les autres\u00a0?", "Elle marche dans les deux sens. Vous pouvez calmer la cour de votre collègue sans lui en parler."],
          ]}
        />
        <EndField title="Et chez vous, qui fait du bruit&nbsp;?" lead="Dites-nous ce que vos collègues n’ont plus envie d’entendre." label="Le coupable" hint="Un voisin et sa batterie" act="Lui mettre une sourdine" done={(value) => `C’est noté\u00a0: «\u00a0${value}\u00a0». Il peut continuer, on ne l’entendra plus.`} />
      </main>
      <FootColumns name="Sourdine" mark={mark} line="Votre voix, et c’est tout." links={[["Avant, après", "#demo"], ["Le procédé", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Sourdine, ses clients et son prix sont imaginaires. La voix, les bruits, leur séparation et les décibels sont calculés dans la page&nbsp;; aucun micro n’est utilisé. Les chiens sont dessinés." />
    </div>
  );
}
