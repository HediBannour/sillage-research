"use client";

import "@fontsource-variable/unbounded/index.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { between, clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";

const PALETTE = { "--wine": "#4a1026", "--deep": "#24060f", "--pale": "#ffe3d3", "--peach": "#ff9d7a" } as CSSProperties;

/** Cinq résonances en hertz, puis leur force en décibels : c'est tout ce qui sépare un « a » d'un « i ». */
type Throat = readonly number[];
const VOWELS = "a é i o ou".split(" ");
const VOICES: readonly { name: string; low: number; vowels: readonly Throat[] }[] = [
  {
    name: "Basse",
    low: 98,
    vowels: [
      [600, 1040, 2250, 2450, 2750, 0, -7, -9, -9, -20],
      [400, 1620, 2400, 2800, 3100, 0, -12, -9, -12, -18],
      [250, 1750, 2600, 3050, 3340, 0, -30, -16, -22, -28],
      [400, 750, 2400, 2600, 2900, 0, -11, -21, -20, -40],
      [350, 600, 2400, 2675, 2950, 0, -20, -32, -28, -36],
    ],
  },
  {
    name: "Ténor",
    low: 165,
    vowels: [
      [650, 1080, 2650, 2900, 3250, 0, -6, -7, -8, -22],
      [400, 1700, 2600, 3200, 3580, 0, -14, -12, -14, -20],
      [290, 1870, 2800, 3250, 3540, 0, -15, -18, -20, -30],
      [400, 800, 2600, 2800, 3000, 0, -10, -12, -12, -26],
      [350, 600, 2700, 2900, 3300, 0, -20, -17, -14, -26],
    ],
  },
  {
    name: "Soprano",
    low: 330,
    vowels: [
      [800, 1150, 2900, 3900, 4950, 0, -6, -32, -20, -50],
      [350, 2000, 2800, 3600, 4950, 0, -20, -15, -40, -56],
      [270, 2140, 2950, 3900, 4950, 0, -12, -26, -26, -44],
      [450, 800, 2830, 3800, 4950, 0, -11, -22, -22, -50],
      [325, 700, 2700, 3800, 4950, 0, -16, -35, -40, -60],
    ],
  },
];
const TENOR = VOICES[1]?.vowels ?? [];

/** La mélodie : durée en secondes, demi-tons au-dessus de la note la plus basse, voyelle. Une voyelle à -1 est un silence. */
const SONG: readonly (readonly [number, number, number])[] = [
  [0.45, 0, -1], [0.9, 0, 0], [0.7, 3, 1], [1.4, 7, 2], [0.7, 5, 3], [0.7, 3, 4], [1.8, 0, 0], [0.9, 0, -1],
  [0.8, 7, 2], [0.6, 8, 1], [1.3, 12, 0], [0.8, 10, 3], [0.7, 7, 4], [1.9, 5, 0], [0.95, 5, -1],
];
const LENGTH = SONG.reduce((sum, [time]) => sum + time, 0);
/** La première phrase, celle que l'on entend. */
const PHRASE = 6.95;
const COUNT = 2048;
const RATE = COUNT / LENGTH;
/** Le relief en direct : une colonne par soixantième de seconde. */
const RING = 512;

/** Range un instant de voix dans une texture : hauteur, force, souffle et première résonance, puis les quatre autres, puis leur poids. */
function put(data: Float32Array, i: number, count: number, pitch: number, loud: number, air: number, throat: Throat) {
  const at = (j: number) => throat[j] ?? 0;
  data.set([pitch / 1000, loud, air, at(0) / 1000], i * 4);
  data.set([at(1) / 1000, at(2) / 1000, at(3) / 1000, at(4) / 1000], (count + i) * 4);
  data.set([6, 7, 8, 9].map((j) => 10 ** (at(j) / 20)), (count * 2 + i) * 4);
}

/** Trois moyennes glissantes de suite : une marche devient une courbe en S, comme une voix qui passe d'une note à l'autre. */
function glide(values: Float32Array, seconds: number) {
  const reach = Math.round((seconds * RATE) / 2);
  for (let pass = 0; pass < 3; pass++) {
    const from = values.slice();
    const read = (i: number) => from[clamp(i, 0, COUNT - 1)] ?? 0;
    let sum = 0;
    for (let i = -reach; i <= reach; i++) sum += read(i);
    for (let i = 0; i < COUNT; i++) {
      values[i] = sum / (reach * 2 + 1);
      sum += read(i + reach + 1) - read(i - reach);
    }
  }
  return values;
}

/** La phrase chantée, colonne par colonne. Le même tableau sert au relief et au son. */
const scores = new Map<number, Float32Array>();
function scoreOf(voice: number) {
  const known = scores.get(voice);
  if (known) return known;
  const { low, vowels } = VOICES[voice] ?? { low: 165, vowels: TENOR };
  // La note, la force et la durée depuis l'attaque, puis les dix nombres de la gorge.
  const tracks = Array.from({ length: 13 }, () => new Float32Array(COUNT));
  let [index, start, last] = [0, 0, 0];
  for (let i = 0; i < COUNT; i++) {
    const t = i / RATE;
    const spent = SONG[index]?.[0] ?? 1;
    if (t - start >= spent && index < SONG.length - 1) {
      start += spent;
      index += 1;
    }
    const [, note, vowel] = SONG[index] ?? [1, 0, -1];
    if (vowel >= 0) last = vowel;
    [note, vowel < 0 ? 0 : 1, ramp(0.1, 0.65, t - start), ...(vowels[last] ?? [])].forEach((value, j) => {
      const track = tracks[j];
      if (track) track[i] = value;
    });
  }
  tracks.forEach((track, j) => glide(track, j === 1 ? 0.11 : j === 2 ? 0.05 : 0.13));
  const data = new Float32Array(COUNT * 4 * 3);
  for (let i = 0; i < COUNT; i++) {
    const [note = 0, loud = 0, settled = 0, ...throat] = tracks.map((track) => track[i] ?? 0);
    put(data, i, COUNT, low * 2 ** ((note + 0.24 * settled * Math.sin((i / RATE) * 34)) / 12), loud, 0.1, throat);
  }
  scores.set(voice, data);
  return data;
}

/** Un point du triangle des voyelles : plus il est près d'un coin, plus la gorge prend cette forme. */
const CORNERS = [[0.54, 0.84], [0.21, 0.42], [0.1, 0.17], [0.8, 0.48], [0.89, 0.17]] as const;
function throatAt(x: number, y: number): Throat {
  const weights = CORNERS.map(([cx, cy]) => 1 / ((cx - x) ** 2 + (cy - y) ** 2 + 0.0008));
  const all = weights.reduce((sum, w) => sum + w, 0);
  return Array.from({ length: 10 }, (_, j) => weights.reduce((sum, w, i) => sum + w * (TENOR[i]?.[j] ?? 0), 0) / all);
}

interface Singer {
  context: AudioContext;
  level: GainNode;
  saw: OscillatorNode;
  air: GainNode;
  filters: BiquadFilterNode[];
  forces: GainNode[];
}
/** La même gorge, pour l'oreille : une corde qui vibre, un souffle, cinq résonances et l'écho d'une pièce. */
function wake(): Singer {
  const context = new AudioContext();
  const hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const echo = context.createBuffer(2, context.sampleRate * 1.8, context.sampleRate);
  for (const [buffer, fall] of [[hiss, 0], [echo, 4.5]] as const) {
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-fall * i) / data.length) * (fall ? 1 - i / data.length : 1);
    }
  }
  const limit = context.createDynamicsCompressor();
  const room = context.createConvolver();
  room.buffer = echo;
  const wet = context.createGain();
  wet.gain.value = 0.32;
  const level = context.createGain();
  level.gain.value = 0;
  level.connect(limit);
  level.connect(room).connect(wet).connect(limit);
  limit.connect(context.destination);
  // Les cordes vocales : soixante harmoniques qui faiblissent doucement.
  const saw = context.createOscillator();
  const wave = Float32Array.from({ length: 64 }, (_, n) => (n ? n ** -0.75 : 0));
  saw.setPeriodicWave(context.createPeriodicWave(new Float32Array(64), wave));
  const noise = context.createBufferSource();
  noise.buffer = hiss;
  noise.loop = true;
  const air = context.createGain();
  air.gain.value = 0.02;
  noise.connect(air);
  const forces: GainNode[] = [];
  const filters = [70, 85, 110, 125, 130].map(() => {
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    const force = context.createGain();
    saw.connect(filter);
    air.connect(filter);
    filter.connect(force).connect(level);
    forces.push(force);
    return filter;
  });
  saw.start();
  noise.start();
  return { context, level, saw, air, filters, forces };
}
const WIDTHS = [70, 85, 110, 125, 130];

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uRes;
uniform vec4 uBand;
uniform vec3 uSun;
uniform float uDpr, uLoud, uLive, uHead, uPlay, uCalm;
uniform sampler2D uSong, uNow;
out vec4 color;
const float TOP = 3.75;
vec4 tones, forces;
float first;

vec4 cell(float x, int line) {
  int i = int(floor(x));
  float f = x - float(i);
  if (uLive > 0.5) return mix(texelFetch(uNow, ivec2(i & 511, line), 0), texelFetch(uNow, ivec2((i + 1) & 511, line), 0), f);
  if (i < 0 || i > 2046) return line == 0 ? vec4(0.2, 0, 0, 0.6) : vec4(1);
  return mix(texelFetch(uSong, ivec2(i, line), 0), texelFetch(uSong, ivec2(i + 1, line), 0), f);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}

/* Le relief, en pixels : une corde par harmonique, d'autant plus haute que la gorge résonne là. */
float relief(vec2 at) {
  float f = (at.y - uBand.x) / uBand.y * TOP;
  if (f <= 0.0) return 0.0;
  vec4 v = cell(uBand.z + at.x * uBand.w, 0);
  if (v.y < 0.002) return 0.0;
  const float B = 0.021;
  vec4 d = f - tones;
  float ring = B / (B + (f - first) * (f - first)) + dot(forces, B / (B + d * d));
  float n = f / v.x, cord = 0.5 + 0.5 * cos(6.2831853 * n);
  float body = pow(min(ring, 1.0), 0.62);
  float h = mix(cord * cord, cord, 0.25) * smoothstep(0.35, 0.95, n) * (0.1 + 0.9 * body) * v.x / TOP * 0.66;
  /* Sous les cordes, la voyelle gonfle le mur ; et l'air laisse des traces de peigne. */
  h += body * smoothstep(0.0, 0.3, f) * 0.03;
  h += v.z * 0.011 * (noise(vec2((at.x * uBand.w + uBand.z) * 0.07, n * 11.0)) - 0.5) * (0.35 + body);
  return h * v.y * uLoud * uBand.y * (uCalm < 2.0 ? 1.0 : smoothstep(0.0, uCalm, uRes.y - at.y));
}

/* De l'ombre à la lumière : lie-de-vin, bordeaux, corail, pêche. Un mur plat donne 1. */
vec3 tint(float l) {
  const vec3 A = vec3(0.115, 0.02, 0.055), B = vec3(0.29, 0.063, 0.149), C = vec3(0.7, 0.21, 0.27), D = vec3(1.0, 0.616, 0.478), E = vec3(1.0, 0.89, 0.827);
  return l < 1.0 ? mix(A, B, l) : l < 2.0 ? mix(B, C, l - 1.0) : l < 3.0 ? mix(C, D, l - 2.0) : mix(D, E, min(l - 3.0, 1.0));
}

void main() {
  vec2 at = gl_FragCoord.xy;
  float grit = noise(at / uDpr * 0.9) - 0.5;
  if (at.y < uBand.x - uBand.y * 0.14) { color = vec4(tint(1.0 + grit * 0.05), 1.0); return; }
  float col = uBand.z + at.x * uBand.w;
  first = cell(col, 0).w;
  tones = cell(col, 1);
  forces = cell(col, 2);

  /* Pendant l'écoute, la lampe est au bout de la phrase et court avec elle. */
  float away = (at.x - uHead) / uRes.x;
  vec3 lamp = normalize(vec3(-clamp(away * 5.0, -1.0, 1.0), 0.62, 0.3));
  vec3 sun = normalize(mix(uSun, lamp, uPlay));
  float e = 1.1 * uDpr, here = relief(at);
  vec2 slope = vec2(relief(at + vec2(e, 0)) - here, relief(at + vec2(0, e)) - here) / e;
  float light = dot(normalize(vec3(-slope, 1.0)), sun) / sun.z;

  /* L'ombre portée : on avance vers la lampe, et l'on regarde si une corde dépasse. */
  vec2 way = normalize(sun.xy);
  float rise = sun.z / length(sun.xy), gap = uBand.y * 0.011, hidden = 0.0;
  for (int i = 1; i <= 9; i++) {
    float s = gap * float(i) * (0.55 + 0.09 * float(i));
    hidden = max(hidden, (relief(at + way * s) - here - s * rise) / (1.5 * uDpr + s * 0.16));
  }
  light = max(light, 0.0) * mix(1.0, 0.3, clamp(hidden, 0.0, 1.0));
  float reach = mix(1.0, 0.42 + 1.35 * exp(-abs(away) * 6.5), uPlay);
  light = light > 1.0 ? 1.0 + (light - 1.0) * reach : light;
  light *= 1.0 + grit * 0.09;
  vec3 c = tint(light);
  c = mix(c, vec3(1.0, 0.89, 0.827), uPlay * (1.0 - smoothstep(0.6, 1.6, abs(at.x - uHead) / uDpr)) * step(0.0, uHead));
  color = vec4(c, 1.0);
}`;

function sheet(gl: WebGL2RenderingContext, unit: number, width: number) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, 3, 0, gl.RGBA, gl.FLOAT, null);
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  return texture;
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--peach)";
const SOLID = `inline-flex min-h-13 shrink-0 items-center justify-center gap-3 rounded-full bg-(--peach) px-7 text-[1rem] font-medium text-(--deep) transition-colors duration-150 hover:bg-(--pale) ${FOCUS}`;
const TITLE = "max-w-[13em] [@media(max-height:30rem)]:landscape:max-w-none text-[clamp(1.625rem,min(7.4vw,4.6svh),2.125rem)] leading-[1.08] font-medium tracking-[-0.045em] lg:text-[clamp(2rem,3.5vw,3.5rem)]";
const TEXT = "max-w-[34rem] text-[clamp(0.9375rem,2.1svh,1.0625rem)] leading-[1.6] font-light [@media(max-height:30rem)]:landscape:leading-[1.45]";
const PLACE = "sticky top-0 flex h-svh flex-col justify-end px-5 pb-[clamp(1.25rem,4.5svh,3rem)] sm:px-10 lg:px-14";
const RANGE = `h-9 w-full accent-(--peach) ${FOCUS}`;

/** Le triangle d'un bouton de lecture, ou son carré d'arrêt. */
const Sign = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-current">{on ? <path d="M2 2h12v12H2z" /> : <path d="M3 1l12 7-12 7z" />}</svg>
);

/** La page d'un moteur de voix. Le mur est sculpté par la phrase que l'on peut entendre. */
export function NeuralAudio() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rooms = useRef<number[]>([]);
  const singer = useRef<Singer | null>(null);
  const started = useRef(0);
  const knob = useRef<HTMLSpanElement>(null);
  const work = useRef<{ gl: WebGL2RenderingContext | null; shown: Float32Array; clean: boolean; head: number; now: number[]; owed: number; play: number; filled: boolean }>({ gl: null, shown: new Float32Array(0), clean: false, head: 0, now: [], owed: 0, play: 0, filled: false });
  const [voice, setVoice] = useState(1);
  const [singing, setSinging] = useState(false);
  const [held, setHeld] = useState(false);
  const [touched, setTouched] = useState(false);
  const [pitch, setPitch] = useState(196);
  const [air, setAir] = useState(0.12);
  const [spot, setSpot] = useState({ x: 0.54, y: 0.84 });
  const { step, read } = useBeats(root);

  // Le relief occupe la place que chaque texte lui laisse, au-dessus de lui.
  useEffect(() => {
    const beats = [...(root.current?.querySelectorAll<HTMLElement>("[data-room]") ?? [])];
    const watch = new ResizeObserver(() => {
      rooms.current = beats.map((el) => el.offsetTop);
    });
    for (const el of [root.current, ...beats.flatMap((beat) => [...(beat.parentElement?.children ?? [])])]) if (el) watch.observe(el);
    return () => watch.disconnect();
  }, []);

  /** Coupe le son en fondu, et rend le contexte audio au navigateur. */
  const hush = useCallback(() => {
    const s = singer.current;
    singer.current = null;
    setSinging(false);
    setHeld(false);
    if (!s) return;
    s.level.gain.cancelScheduledValues(0);
    s.level.gain.setTargetAtTime(0, s.context.currentTime, 0.05);
    setTimeout(() => void s.context.close(), 1600);
  }, []);
  useEffect(() => {
    const hide = () => document.hidden && hush();
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      hush();
    };
  }, [hush]);
  // Le son s'arrête quand on quitte la section qui l'a lancé.
  const lost = (held && step !== 2) || (singing && step > 1);
  useEffect(() => {
    if (lost) queueMicrotask(hush);
  }, [lost, hush]);

  const sing = (which: number) => {
    hush();
    setVoice(which);
    const s = wake();
    singer.current = s;
    const score = scoreOf(which);
    const count = Math.round(PHRASE * RATE);
    const curve = (line: number, slot: number, scale: number) => Float32Array.from({ length: count }, (_, i) => (score[(line * COUNT + i) * 4 + slot] ?? 0) * scale);
    const start = s.context.currentTime + 0.08;
    s.saw.frequency.setValueCurveAtTime(curve(0, 0, 1000), start, PHRASE);
    s.level.gain.setValueCurveAtTime(curve(0, 1, 0.9), start, PHRASE);
    s.filters.forEach((filter, i) => {
      const tones = i === 0 ? curve(0, 3, 1000) : curve(1, i - 1, 1000);
      filter.Q.value = (tones[60] ?? 800) / (WIDTHS[i] ?? 100);
      filter.frequency.setValueCurveAtTime(tones, start, PHRASE);
      if (i > 0) s.forces[i]?.gain.setValueCurveAtTime(curve(2, i - 1, 1), start, PHRASE);
    });
    started.current = start;
    setSinging(true);
    setTimeout(() => singer.current === s && hush(), (PHRASE + 0.3) * 1000);
  };

  // La voix tenue suit chaque réglage, en glissant d'une forme à l'autre.
  const steer = useCallback((s: Singer, hertz: number, breath: number, throat: Throat) => {
    const now = s.context.currentTime;
    s.saw.frequency.setTargetAtTime(hertz, now, 0.04);
    s.air.gain.setTargetAtTime(breath * 0.5, now, 0.05);
    s.level.gain.setTargetAtTime(0.75, now, 0.05);
    s.filters.forEach((filter, i) => {
      const tone = throat[i] ?? 800;
      filter.frequency.setTargetAtTime(tone, now, 0.05);
      filter.Q.setTargetAtTime(tone / (WIDTHS[i] ?? 100), now, 0.05);
      s.forces[i]?.gain.setTargetAtTime(10 ** ((throat[i + 5] ?? 0) / 20), now, 0.05);
    });
  }, []);
  useEffect(() => {
    if (held && singer.current) steer(singer.current, pitch, air, throatAt(spot.x, spot.y));
  }, [held, pitch, air, spot, steer]);

  const hold = () => {
    if (held) return hush();
    hush();
    singer.current = wake();
    setTouched(true);
    setHeld(true);
  };
  const slide = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!held) hold();
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    setTouched(true);
    setSpot({ x: clamp((e.clientX - box.left) / box.width), y: clamp((e.clientY - box.top) / box.height) });
  };

  const setup = (gl: WebGL2RenderingContext) => {
    const [song, now] = [sheet(gl, 0, COUNT), sheet(gl, 1, RING)];
    Object.assign(work.current, { gl, clean: false, filled: false });
    return () => {
      gl.deleteTexture(song);
      gl.deleteTexture(now);
    };
  };
  const draw = ({ gl, uniform, width, height, dpr, time, delta, at, pointer, still }: Take) => {
    const w = width / dpr;
    const h = height / dpr;
    const wide = w > 900;
    const state = work.current;

    // D'une voix à l'autre, le mur se remodèle au lieu de sauter.
    const goal = scoreOf(voice);
    if (state.shown.length !== goal.length) state.shown = goal.slice();
    let moving = false;
    const ease = still ? 1 : 1 - Math.exp(-delta * 6);
    if (state.shown !== goal && Math.abs((state.shown[4000] ?? 0) - (goal[4000] ?? 0)) > 1e-5) {
      for (let i = 0; i < goal.length; i++) state.shown[i] = (state.shown[i] ?? 0) + ((goal[i] ?? 0) - (state.shown[i] ?? 0)) * ease;
      state.clean = false;
      moving = true;
    }
    gl.activeTexture(gl.TEXTURE0);
    if (!state.clean) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COUNT, 3, gl.RGBA, gl.FLOAT, state.shown);
    state.clean = true;

    // Le relief en direct : la voix d'aujourd'hui entre par la droite et s'éloigne vers la gauche.
    const drift = !touched && !still;
    const place = (t: number) => (drift ? [0.5 + 0.38 * Math.sin(t * 0.9), 0.5 + 0.36 * Math.cos(t * 0.63)] as const : [spot.x, spot.y] as const);
    const want = (t: number) => {
      const shake = still ? 0 : 0.2 * Math.sin(t * 34);
      return [(drift ? 175 + 45 * Math.sin(t * 0.5) : pitch) * 2 ** (shake / 12), held ? 1 : 0.72, air, ...throatAt(...place(t))];
    };
    const [x, y] = place(time);
    if (knob.current) knob.current.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
    const columns = Math.floor((state.owed += delta * 60));
    state.owed -= columns;
    gl.activeTexture(gl.TEXTURE1);
    if (still || !state.filled) {
      const all = new Float32Array(RING * 12);
      for (let i = 0; i < RING; i++) {
        const [hertz = 196, loud = 1, breath = 0, ...throat] = want(time - (RING - i) / 60);
        put(all, i, RING, hertz, loud, breath, throat);
      }
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RING, 3, gl.RGBA, gl.FLOAT, all);
      state.filled = true;
      state.head = RING - 1;
      state.now = want(time);
    } else {
      const [goals, line] = [want(time), new Float32Array(12)];
      for (let c = 0; c < Math.min(columns, 8); c++) {
        state.now = state.now.map((v, i) => v + ((goals[i] ?? v) - v) * (i === 0 ? 0.5 : 0.2));
        const [hertz = 196, loud = 1, breath = 0, ...throat] = state.now;
        put(line, 0, 1, hertz, loud, breath, throat);
        state.head += 1;
        gl.texSubImage2D(gl.TEXTURE_2D, 0, state.head % RING, 0, 1, 3, gl.RGBA, gl.FLOAT, line);
      }
    }

    const room = (i: number) => rooms.current[i] ?? h * 0.6;
    const free = between([0, 1, 2, 3, 4].map((i) => room(i) - (wide ? 34 : 18)), at);
    const live = ramp(1.35, 1.65, at) * (1 - ramp(2.35, 2.65, at));
    const span = wide ? 7.1 : 3.3;
    const clock = singing && singer.current ? singer.current.context.currentTime - started.current : 0;
    const listens = singing && clock > 0;
    state.play += ((listens ? 1 : 0) - state.play) * (1 - Math.exp(-delta * 5));
    const rest = between([wide ? 0 : 0.35, wide ? 0 : 0.35, 0.35, 7.4, 8.2], at);
    const from = listens ? clamp(clock - span / 2, 0, PHRASE - span + 0.2) : rest;
    gl.uniform4f(uniform("uBand"), (h - free) * dpr, free * dpr * 1.02, live > 0.5 ? state.head - (wide ? 420 : 210) - 1 : from * RATE, (live > 0.5 ? (wide ? 420 : 210) : span * RATE) / width);
    gl.uniform3f(uniform("uSun"), -0.42 - pointer.x * 0.5, 0.72 + pointer.y * 0.12, 0.27);
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform1f(uniform("uLoud"), Math.abs(1 - 2 * live) * (0.72 + 0.28 * ramp(0, 1.6, time)));
    gl.uniform1f(uniform("uLive"), live);
    gl.uniform1f(uniform("uHead"), ((clock - from) / span) * width);
    gl.uniform1f(uniform("uPlay"), still ? 0 : state.play * (1 - live));
    gl.uniform1f(uniform("uCalm"), (1 + 129 * (1 - ramp(0.1, 0.8, at))) * dpr);
    gl.uniform1i(uniform("uSong"), 0);
    gl.uniform1i(uniform("uNow"), 1);
    return moving || listens || state.play > 0.01 || live > 0 || time < 2;
  };
  const status = useFilm(stage, { fragment: FRAGMENT, setup, read, draw });

  const listen = (
    <button type="button" onClick={() => (singing ? hush() : sing(voice))} className={SOLID}>
      <Sign on={singing} />
      {singing ? "Arrêter" : "Écouter la phrase"}
    </button>
  );
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--wine) font-[Unbounded_Variable,Unbounded,sans-serif] text-(--pale) text-balance antialiased selection:bg-(--peach) selection:text-(--deep)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div aria-hidden="true" className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-10 lg:px-14">
            <a href="#vocalise" className={`text-[1.25rem] font-semibold tracking-[-0.05em] ${FOCUS}`}>Vocalise</a>
            <a href="#access" className={`inline-flex min-h-11 items-center rounded-full border border-(--pale) px-5 text-[0.9375rem] transition-colors duration-150 hover:bg-(--pale) hover:text-(--deep) ${FOCUS}`}>Essayer</a>
          </header>
          <section id="vocalise" data-beat className="flex min-h-svh flex-col justify-end px-5 pt-20 pb-[clamp(5rem,11svh,6.5rem)] sm:px-10 lg:px-14 [@media(max-height:30rem)]:landscape:pb-6">
            <h1 data-room className="text-[13.4vw] leading-[1.02] font-semibold tracking-[-0.05em] lg:text-[8.7vw] lg:whitespace-nowrap [@media(max-height:30rem)]:landscape:text-[8.7vw] [@media(max-height:30rem)]:landscape:whitespace-nowrap">Sculptez une voix</h1>
            <div className="mt-[clamp(1rem,3svh,1.75rem)] flex flex-col items-start gap-[clamp(1rem,3svh,1.75rem)] [@media(max-height:30rem)]:landscape:flex-row [@media(max-height:30rem)]:landscape:items-end [@media(max-height:30rem)]:landscape:justify-between lg:flex-row lg:items-end lg:justify-between">
              <p className={TEXT}>Vocalise fabrique la voix de votre application. Ce relief en est une&nbsp;: chaque sillon est un son que l’on entend, chaque bosse une voyelle.</p>
              {listen}
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>Une phrase, trois gorges</h2>
              <div className="mt-[clamp(0.75rem,2.6svh,1.5rem)] flex flex-col gap-[clamp(1rem,3svh,1.75rem)] [@media(max-height:30rem)]:landscape:flex-row [@media(max-height:30rem)]:landscape:items-end lg:flex-row lg:items-end lg:justify-between">
                <p className={TEXT}>La mélodie ne change pas. Une voix grave serre les sillons, une voix aiguë les écarte, et le mur se remodèle.</p>
                <div role="group" aria-label="Voix" className="grid grid-cols-3 gap-2 [@media(max-height:30rem)]:landscape:w-1/2 [@media(max-height:30rem)]:landscape:shrink-0 lg:w-[34rem]">
                  {VOICES.map(({ name }, i) => (
                    <button key={name} type="button" aria-pressed={voice === i} onClick={() => sing(i)} className={`min-h-13 rounded-full border border-(--pale) px-2 text-[clamp(0.8125rem,3.6vw,1rem)] [@media(max-height:30rem)]:landscape:text-[0.875rem] transition-colors duration-150 hover:bg-(--pale) hover:text-(--deep) aria-pressed:border-(--peach) aria-pressed:bg-(--peach) aria-pressed:text-(--deep) ${FOCUS}`}>{name}</button>
                  ))}
                </div>
              </div>
            </div>
          </section>
          <section data-beat className="min-h-[220svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>Prenez-la en main</h2>
              <div className="mt-[clamp(0.75rem,2.6svh,1.5rem)] grid gap-x-8 gap-y-4 [@media(max-height:30rem)]:landscape:grid-cols-2 [@media(max-height:30rem)]:landscape:gap-x-5 [@media(max-height:30rem)]:landscape:gap-y-2 lg:grid-cols-[17rem_minmax(0,1fr)_17rem] lg:items-end xl:grid-cols-[21rem_minmax(0,1fr)_22rem] xl:gap-x-12">
                <div onPointerDown={slide} onPointerMove={slide} className="relative h-[clamp(8.5rem,24svh,13rem)] [@media(max-height:30rem)]:landscape:row-span-2 [@media(max-height:30rem)]:landscape:h-auto cursor-grab touch-none rounded-[1.25rem] bg-(--deep) select-none active:cursor-grabbing">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full fill-(--wine)"><path d="M4 4 15 44 54 97 87 50 97 4Z" /></svg>
                  {VOWELS.map((name, i) => {
                    const [cx, cy] = CORNERS[i] ?? [0, 0];
                    return (
                      <button key={name} type="button" onClick={() => { setSpot({ x: cx, y: cy }); if (!held) hold(); }} style={{ left: `${cx * 100}%`, top: `${cy * 100}%` }} className={`absolute flex size-11 -translate-1/2 items-center justify-center rounded-full text-[1.0625rem] font-medium hover:text-(--peach) ${FOCUS}`}>{name}</button>
                    );
                  })}
                  <span ref={knob} aria-hidden="true" className="pointer-events-none absolute size-6 -translate-1/2 rounded-full border-2 border-(--peach) shadow-[0_0_0_2px_var(--deep)]" />
                </div>
                <div>
                  <p className={`${TEXT} max-lg:hidden`}>Cinq voyelles tiennent dans ce triangle. Glissez de l’une à l’autre&nbsp;: la bouche s’ouvre, se ferme, et le relief suit.</p>
                  <button type="button" aria-pressed={held} onClick={hold} className={`${SOLID} max-lg:w-full lg:mt-6`}>
                    <Sign on={held} />
                    {held ? "Couper le son" : "Tenir la note"}
                  </button>
                </div>
                <div className="grid gap-x-5 max-lg:grid-cols-2">
                  <label className="block text-[clamp(0.8125rem,3.8vw,0.9375rem)] [@media(max-height:30rem)]:landscape:text-[0.8125rem] whitespace-nowrap">
                    <span className="flex justify-between gap-2"><span>Hauteur</span><span className="tabular-nums">{pitch} Hz</span></span>
                    <input type="range" min={82} max={392} value={pitch} onChange={(e) => { setTouched(true); setPitch(e.target.valueAsNumber); }} className={RANGE} />
                  </label>
                  <label className="block text-[clamp(0.8125rem,3.8vw,0.9375rem)] [@media(max-height:30rem)]:landscape:text-[0.8125rem] whitespace-nowrap lg:mt-3">
                    <span className="flex justify-between gap-2"><span>Souffle</span><span className="tabular-nums">{Math.round(air * 100)} %</span></span>
                    <input type="range" min={0} max={100} value={air * 100} onChange={(e) => { setTouched(true); setAir(e.target.valueAsNumber / 100); }} className={RANGE} />
                  </label>
                </div>
              </div>
            </div>
          </section>
          <section data-beat className="min-h-[170svh]">
            <div className={PLACE}>
              <h2 data-room className={`${TITLE} max-w-[15em]!`}>Personne n’a été enregistré</h2>
              <p className={`${TEXT} mt-[clamp(0.75rem,2.6svh,1.5rem)]`}>Vocalise ne copie pas un timbre, il règle une gorge&nbsp;: sa hauteur, ses résonances, son souffle. La voix que vous sculptez n’était à personne avant vous.</p>
            </div>
          </section>
          <section id="access" data-beat className={`${PLACE} relative! min-h-svh`}>
            <h2 data-room className={`${TITLE} lg:text-[clamp(2.5rem,6vw,6rem)]! lg:leading-none`}>Donnez-lui vos mots</h2>
            <div className="mt-[clamp(1rem,3svh,2rem)] flex flex-col items-start gap-6 [@media(max-height:30rem)]:landscape:flex-row [@media(max-height:30rem)]:landscape:items-end [@media(max-height:30rem)]:landscape:justify-between lg:flex-row lg:items-end lg:justify-between">
              <p className={TEXT}>Envoyez un texte et une partition, recevez du son au fil de l’eau. Un essai suffit pour l’entendre dans votre produit.</p>
              <a href="mailto:bonjour@vocalise.example" className={SOLID}>Demander un accès</a>
            </div>
          </section>
        </main>
      </div>
      <footer className="relative bg-(--deep) px-5 py-8 text-[0.875rem] leading-relaxed font-light sm:px-10 lg:px-14">Page de démonstration. Le moteur et l’offre sont inventés. Les voix sont calculées dans votre navigateur, d’après des mesures publiées de voix chantées.</footer>
    </div>
  );
}
