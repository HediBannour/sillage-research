"use client";

import "@fontsource-variable/jost/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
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

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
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
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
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

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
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
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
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
/** Un lien qui a l'air d'un bouton. */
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
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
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

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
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

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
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

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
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
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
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

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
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

/** Le nom au centre, comme sur une devanture : les liens se partagent les deux côtés. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Principale" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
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

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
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

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, les liens, la note : trois colonnes. */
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

/** Une question, et sa réponse. */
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

/** Le titre à gauche, les questions à droite, repliées. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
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

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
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
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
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
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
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
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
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
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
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

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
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
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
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

/** Monte une scène 2D dans `host`, qui doit être positionné. */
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

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Vrai tant qu'une part de l'élément est à l'écran. */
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

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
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
