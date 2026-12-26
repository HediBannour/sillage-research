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

// --- The sound, made right here ----------------------------------------------
const [RATE, SPAN] = [8000, 6];
const LONG = RATE * SPAN;
const noiseOf = (seed: number) => {
  let now = seed * 7919 + 1;
  return () => (now = (now * 16807) % 2147483647) / 1073741823.5 - 1;
};
/** Three resonances of the mouth in hertz, the strength of the voice, that of the breath, the length in thousandths. */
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
/** The three neighbors. The same noise comes out of the same seed, on every machine. */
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

// --- The mute ----------------------------------------------------------------
const [SIZE, HOP, BINS] = [512, 256, 257];
const [COS, SIN] = [Math.cos, Math.sin].map((turn) => Float64Array.from({ length: SIZE / 2 }, (_, k) => turn((2 * Math.PI * k) / SIZE))) as [Float64Array, Float64Array];
/** The fast Fourier transform, in place. `way`: 1 to split into frequencies, -1 to go back to sound. */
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
/** A slice of 64 thousandths, spread over 257 frequencies. Two neighboring slices overlap by half. */
function slice(sound: Float64Array, f: number) {
  const [re, im] = [new Float64Array(SIZE), new Float64Array(SIZE)];
  for (let n = 0; n < SIZE; n++) re[n] = (sound[f * HOP + n] ?? 0) * fade(n);
  fourier(re, im, 1);
  return { re, im };
}
/** A few well-filled slices of a sound heard before the call: that's all the mute remembers of it. */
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
/** The strength of each neighbor, compared with that of the voice. */
const LOUD = [0.95, 0.75, 0.6];
const TAUGHT = [["lamEzNdxmanusalAverlxZardI_ilAnEmoOvi_", 126], ["sEsilyiSAtOrOvazemu_puraledynzafEr_", 118]] as const;
const [OF_VOICE, OF_NOISE] = [18, 10];
/** What is learned once: the voice from other sentences, the noises from other recordings. */
let school: { voice: Float64Array; din: readonly Float64Array[]; peaks: readonly Float64Array[]; known: Float64Array; many: number } | null = null;

type Track = "voice" | "noise" | "kept" | "rest";
const [GRAINS, TRACKS] = [480, ["voice", "noise", "kept", "rest"] as const];
interface Take {
  sound: Record<Track, Float64Array>;
  /** The same sound, reduced to its peaks for drawing. */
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
/** The peaks of a sound, one per line of the drawing. */
const peaksOf = (sound: Float64Array) => Float64Array.from({ length: GRAINS }, (_, g) => sound.subarray(Math.floor((g * LONG) / GRAINS), Math.ceil(((g + 1) * LONG) / GRAINS)).reduce((top, v) => Math.max(top, Math.abs(v)), 0));
/**
 * Each slice is explained by a mix of learned voice and noises; we keep, frequency by frequency, the voice's share.
 * The work is done in small bites: the page doesn't freeze, and you see the tape getting cleaner.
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

// --- The drawings ------------------------------------------------------------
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
const WHO = [["The dog", "barking", "asleep"], ["The drill", "drilling", "in the closet"], ["The café", "chatting", "closed"]] as const;

function Mute() {
  const host = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const crowd = useRef<HTMLUListElement>(null);
  /** Opened in the click, kept until you leave: a context opened later, without a gesture, stays mute in Safari. */
  const air = useRef<AudioContext | null>(null);
  const play = useRef<{ ear: AudioContext; raw: GainNode; clean: GainNode; from: number } | null>(null);
  const [on, setOn] = useState<readonly boolean[]>([true, true, false]);
  const [cut, setCut] = useState(0.52);
  const [heard, setHeard] = useState<"" | "raw" | "clean">("");
  const seen = useSeen(host, 0.15);
  /** The take being drawn, its calculation in progress and the last finished take, the one you can listen to. */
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
      // When leaving the page, the context is already closed: there is nothing left to suspend.
      ear.suspend().catch(() => {});
    };
  }, [sounding, treated]);
  /** Sound comes in on the left, goes through the mute and comes out on the right. */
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
    // A second is always the same width: a phone shows fewer of them, not tighter ones.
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
  const say = (n: number) => `${Math.abs(n).toFixed(1)}\u00a0dB`;
  const quiet = !on.some(Boolean);
  const waits = !treated || !Number.isFinite(treated.before);
  const hear = (what: "raw" | "clean") => {
    air.current ??= new AudioContext();
    void air.current.resume();
    setHeard(heard === what ? "" : what);
  };
  const listen = (what: "raw" | "clean", label: string) => <Act kind={what === "clean" ? "solid" : "line"} onClick={() => hear(what)} className="border-(--ink)!"><Glyph name={heard === what ? "pause" : "play"} />{heard === what ? "Stop" : label}</Act>;
  return (
    <section data-part="hero" className="overflow-hidden pt-4 pb-14">
      <div className="mx-auto max-w-[96rem] px-5 sm:px-8 lg:px-12">
        <h1 className="grid font-(family-name:--display) text-[clamp(3rem,7vw,7rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em] lg:grid-cols-2"><span>The dog barks,</span><span className="lg:text-end">the meeting goes on</span></h1>
        <div className="mt-6 grid items-center gap-x-14 gap-y-5 lg:grid-cols-2">
          <Lead>Sourdine separates your voice from everything around it, on your machine, while you speak. Others hear only you.</Lead>
          <p className="flex flex-wrap gap-3 lg:justify-end"><Go href="#debut">Put a mute on it</Go></p>
        </div>
      </div>
      <div ref={host} data-part="demo" id="demo" className="relative mt-8 scroll-mt-10">
        <ul ref={crowd} aria-label="The neighbors" className="relative z-10 mx-auto flex max-w-[96rem] gap-2 px-5 sm:gap-6 sm:px-8 lg:px-12">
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
            aria-label="Position of the mute. Before it, everything is heard; after it, the voice alone."
            aria-valuemin={10}
            aria-valuemax={90}
            aria-valuenow={Math.round(cut * 100)}
            aria-valuetext={`${Math.round(cut * 100)}%`}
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
            <h2 className="text-[1.5rem] leading-tight font-semibold">Before the mute</h2>
            <p aria-live="polite" className="mt-1 mb-4 text-[1.125rem] text-(--soft)">{quiet ? "The street is asleep. Wake up a neighbor." : waits ? "Listening to the street…" : treated.before < 0 ? `The noise is ${say(treated.before)} louder than your voice.` : `Your voice is only ${say(treated.before)} louder than the noise.`}</p>
            {listen("raw", "Listen to the street")}
          </div>
          <div className="md:text-end">
            <h2 className="text-[1.5rem] leading-tight font-semibold">After the mute</h2>
            <p aria-live="polite" className="mt-1 mb-4 text-[1.125rem] text-(--soft)">{quiet ? "Nothing to remove." : waits ? "The mute is sorting…" : `Your voice is ${say(treated.after)} louder than everything else.`}</p>
            {listen("clean", "Listen to the voice")}
          </div>
        </div>
      </div>
    </section>
  );
}

const COATS = [["#10241a", "#ffffff"], ["#8a5a2c", "#10241a"], ["#1c7a4a", "#f2f1ec"], ["#d9a866", "#1c7a4a"], ["#7c8a80", "#10241a"]] as const;
/** Decibels add up as logarithms: twice the dogs, three more decibels. */
function Pack() {
  const [many, setMany] = useState(2);
  const total = 80 + 10 * Math.log10(many);
  const [felt, wide] = [2 ** ((total - 80) / 10), 57 / Math.sqrt(many)];
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
      <div>
        <Title>Two dogs aren’t twice as loud</Title>
        <Lead className="mt-5">One dog at 80 decibels, plus another dog at 80 decibels: 83. It takes ten for the ear to hear roughly double.</Lead>
        <Dial className="mt-8" label="Dogs in the courtyard" shown={many > 1 ? `${many} dogs` : "1 dog"} value={many} min={1} max={40} onChange={setMany} />
        <p role="status" className="mt-4 text-[1.25rem] leading-snug"><span className="block font-(family-name:--display) text-[5rem] leading-none font-(--title-weight) tracking-[-0.05em] tabular-nums">{total.toFixed(1)}&nbsp;dB</span>{many > 1 ? `About ${felt.toFixed(1)} times as loud to the ear, for ${many} times as much kibble.` : "He’s bored."}</p>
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
      <NavSplit name="Sourdine" mark={mark} links={[["Before, after", "#demo"], ["How it works", "#fonctions"], ["The price", "#tarifs"], ["Questions", "#questions"]]} act={["Try it", "#debut"]} />
      <main>
        <Mute />
        <Pack />
        <Steps
          title="Sixty-four thousandths of a second to think"
          lead="This is what the demo above does, on this page, with a synthetic voice. Nothing was recorded beforehand."
          items={[
            { title: "Slice", text: "Sound arrives in slices of 64 thousandths of a second. Each one is spread over 257 frequencies." },
            { title: "Compare", text: "We look for the mix of voice and already-heard noises that best explains the slice." },
            { title: "Keep", text: "Frequency by frequency, only the share that belongs to the voice gets through." },
            { title: "Splice", text: "The slices melt into each other. The call doesn’t notice a thing, and neither does the dog." },
          ]}
        />
        <ProofStories
          tone="ink"
          title="They kept the dog"
          stories={[
            { who: "Ozanne Law Office", before: "A lawyer in an apartment above a school, with recess at ten o’clock sharp.", after: "Papers get signed at ten. Nobody has asked since whether it’s a holiday." },
            { who: "Dial-a-Tea", before: "Nine advisers in the same room, each one heard by the other eight’s customers.", after: "Each customer hears only their own. The partitions went back to the store." },
            { who: "Ravi Delcourt", before: "Guitar lessons online, and a boiler that plays in B-flat.", after: "The guitar gets through, the boiler stays behind. It had to be taught the difference." },
          ]}
          note="Sample stories: these customers do not exist. The boilers do."
        />
        <PlanVersus
          title="Close the window, or put a mute on it"
          sides={["Close the window", "Put a mute on it"]}
          rows={[
            ["The price", "Nothing, and a sauna in July", "€5 per person per month"],
            ["The drill on the third floor", "Goes right through the wall", "Stops at the mute"],
            ["Your voice", "A little weary", "Yours, with no gurgling"],
            ["The dog", "Offended", "Will never know"],
            ["To try it", "A window", "One hour a day, free, with no end date"],
          ]}
          foot={<Go href="#debut" className="mt-8">Try it one hour a day</Go>}
        />
        <FaqSplit
          tone="card"
          title="Go ahead, we can hear you"
          items={[
            ["Where does my voice go?", "Into your computer, and nowhere else. The sorting is done on the spot, even with no network."],
            ["Which calling apps does it work with?", "All of them. Sourdine shows up there as a microphone: you pick it from the list, once."],
            ["What if I want people to hear the noise?", "One button takes it off. Handy for a guitar, a brass band, or a dog that really has something to say."],
            ["What about noise at the other end?", "It works both ways. You can calm your colleague’s courtyard without bringing it up."],
          ]}
        />
        <EndField title="So who makes the noise at your place?" lead="Tell us what your coworkers would rather not hear anymore." label="The culprit" hint="A neighbor with a drum kit" act="Put a mute on it" done={(value) => `Noted: “${value}.” They can carry on, we won’t hear a thing.`} />
      </main>
      <FootColumns name="Sourdine" mark={mark} line="Your voice, and that’s it." links={[["Before, after", "#demo"], ["How it works", "#fonctions"], ["The price", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Sourdine, its customers and its price are imaginary. The voice, the noises, their separation and the decibels are computed in the page; no microphone is used. The dogs are drawings." />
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

/** What you do today, and what you would do tomorrow: two columns, the same question on each row. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* An empty corner is not a heading. */}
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
