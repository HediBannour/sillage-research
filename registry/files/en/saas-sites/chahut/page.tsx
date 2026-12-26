"use client";

import "@fontsource/dela-gothic-one/index.css";
import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ff8a3d",
  card: "#ffb47f",
  ink: "#041d1d",
  soft: "#3a2413",
  line: "#d9671c",
  tint: "#06504f",
  onTint: "#fff3e2",
  display: "'Dela Gothic One', sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 26,
  press: 999,
  weight: 400,
  track: -0.02,
  lead: 1.07,
  size: 3.5,
};

/** The loudmouths. `kind` picks the head; the bigger the ball, the deeper the voice. */
const GANG = [
  { name: "You", skin: "#fff1dc", kind: 0, size: 0.95 },
  { name: "Momo", skin: "#17a897", kind: 1, size: 1.3 },
  { name: "Bérénice", skin: "#ff5a9d", kind: 4, size: 1.05 },
  { name: "Gus", skin: "#ffd02e", kind: 2, size: 0.85 },
  { name: "Tonton", skin: "#6f52e8", kind: 3, size: 1.45 },
  { name: "Pépin", skin: "#9bd64a", kind: 0, size: 0.66 },
  { name: "Lila", skin: "#f2402f", kind: 5, size: 1.1 },
  { name: "Ousmane", skin: "#2f7bf0", kind: 2, size: 1.2 },
  { name: "Zéphyr", skin: "#f6f0e4", kind: 4, size: 1.35 },
  { name: "Ninon", skin: "#ff9a2e", kind: 1, size: 0.8 },
  { name: "Boris", skin: "#3b8f4d", kind: 5, size: 1.4 },
  { name: "Aïcha", skin: "#c44fd0", kind: 3, size: 1 },
  { name: "Pic", skin: "#38c4e8", kind: 0, size: 0.74 },
] as const;
interface Room {
  name: string;
  who: readonly number[];
  /** The lamp: where it shines from, as a share of the room, and its color. */
  lamp: readonly [number, number];
  glow: string;
  look: Partial<Look>;
}
/** A room repaints the whole page: its walls are the background, its lamp lights everyone. */
const ROOMS: readonly [Room, ...Room[]] = [
  { name: "The kitchen", who: [1, 2, 3, 4, 5, 6, 7], lamp: [0.62, 1.05], glow: "#ffe9ad", look: {} },
  { name: "The basement", who: [4, 8, 9, 10], lamp: [0.2, 0.62], glow: "#ffb45e", look: { paper: "#0d4142", card: "#15585a", ink: "#ecfff8", soft: "#b2d8cf", line: "#2f7472", tint: "#ff9a4d", onTint: "#041d1d", dark: true } },
  { name: "The attic", who: [2, 5, 11, 12, 8], lamp: [0.9, 1.1], glow: "#fffbe6", look: { paper: "#ffcb47", card: "#ffe18f", ink: "#24102f", soft: "#543615", line: "#dba21c", tint: "#7a1f5c", onTint: "#ffffff" } },
  { name: "The balcony", who: [3, 7, 10, 12], lamp: [0.1, 1], glow: "#ffe0ea", look: { paper: "#8cc6ff", card: "#bfe0ff", ink: "#0f143c", soft: "#2c3768", line: "#5aa0e4", tint: "#c81e55", onTint: "#ffffff" } },
];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const dice = (n: number) => {
  const s = Math.sin(n * 78.2 + 1.7) * 43758.5;
  return s - Math.floor(s);
};
/** The level of a voice, from 0 to 1: sentences, syllables, silences. Everything is computed, nothing is recorded. */
const loudness = (id: number, t: number) => {
  const phrase = Math.sin(t * (0.55 + dice(id) * 0.5) + id * 2.4) + Math.sin(t * 1.13 + id * 5.1) * 0.8;
  const syllable = Math.abs(Math.sin(t * (6.4 + dice(id + 40) * 3) + Math.sin(t * 2.3 + id) * 1.7));
  return Math.min(1, Math.max(0, (phrase + 0.55) * 1.6)) * (0.18 + 0.82 * syllable ** 1.3);
};

/** Each character is a ball lit by the room's lamp. Its face is painted on the ball, and turns toward the pointer. */
const CROWD = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uFloor;
uniform vec4 uBall[10], uHead[10];
uniform vec3 uSkin[10], uWall, uGlow;
uniform vec2 uLamp;
uniform int uCount;
out vec4 color;
vec3 clay(vec3 skin, vec3 n, vec2 at) {
  vec3 l = normalize(vec3(uLamp - at, .62));
  float lit = max(dot(n, l) * .62 + .38, 0.);
  vec3 c = skin * (mix(uWall, vec3(1.), .4) * .46 + uGlow * lit * .8);
  c += uGlow * pow(max(reflect(-l, n).z, 0.), 26.) * .3;
  return c + mix(uWall, uGlow, .4) * pow(1. - n.z, 3.5) * .34;
}
void main() {
  float wide = uRes.x / uRes.y, px = 1.6 / uRes.y;
  vec2 p = gl_FragCoord.xy / uRes.y, eyes = uPointer * vec2(wide, 1.);
  float far = distance(p, uLamp);
  vec3 c = mix(uWall * .9, mix(uWall, uGlow, .5), exp(-far * far * 2.2));
  // Voices make rings on the wall, where they are loud.
  float waves = 0.;
  for (int i = 0; i < uCount; i++) {
    float d = distance(p, uBall[i].xy) / uBall[i].z;
    waves += uBall[i].w * exp(-d * .5) * smoothstep(-.2, .2, sin(d * 8. - uTime * 8.));
  }
  c = mix(c, uGlow, min(.42, waves * .3));
  c = mix(c, uWall * .72, smoothstep(px, -px, p.y - uFloor * 2.2));
  for (int i = 0; i < uCount; i++) {
    vec2 s = (p - vec2(uBall[i].x, uFloor)) / vec2(uBall[i].z, uBall[i].z * .3);
    c *= 1. - .5 * exp(-dot(s, s) * 1.3) * smoothstep(uBall[i].z * 2.4, uBall[i].z, uBall[i].y - uFloor);
  }
  for (int i = 0; i < uCount; i++) {
    vec4 b = uBall[i];
    vec2 q = (p - b.xy) / b.z;
    if (dot(q, q) > 3.4) continue;
    int kind = int(uHead[i].y);
    bool hush = uHead[i].x > .5;
    float a = px / b.z, l = b.w;
    vec3 skin = uSkin[i];
    c *= 1. - .3 * smoothstep(1.32, .8, length(q - vec2(.1, -.12)));
    q.y = (q.y + 1.) / (1. + l * .09) - 1.;
    vec2 look = clamp((eyes - b.xy) * .85, -.62, .62);
    // Round ears, or antennae.
    for (float s = -1.; s < 2.; s += 2.) {
      vec2 e = kind == 1 ? (q - vec2(s * .46 + look.x * .2, 1.26 + l * .05)) / .15 : (q - vec2(s * .68 + look.x * .14, .72)) / .33;
      if (kind == 1) c = mix(c, skin * .55, smoothstep(.05, .05 - a, abs(q.x - s * (.22 + q.y * .19) - look.x * .16 * q.y)) * step(.6, q.y) * step(q.y, 1.26));
      if (kind < 2 || kind == 5) c = mix(c, clay(kind == 1 ? uGlow : skin * .86, vec3(e, sqrt(max(0., 1. - dot(e, e)))), p), smoothstep(1., 1. - a * 4., length(e)));
    }
    float turn = atan(q.y, q.x), rim = 1.;
    if (kind == 3) rim = 1.1 - .13 * abs(sin(turn * 9.));
    if (kind == 4) rim += .3 * exp(-pow((turn - 1.5) * 2.4, 2.)) * (.45 + .55 * abs(sin(turn * 12. + l * .6)));
    float d = length(q) / rim;
    if (d > 1.) continue;
    // Spikes and tuft only bend the edge: in the middle, the face stays sharp.
    vec2 g = q / mix(1., rim, smoothstep(.6, 1.15, length(q)));
    vec3 n = vec3(g, sqrt(max(0., 1. - dot(g, g)))), f = n;
    f.xz = vec2(cos(look.x) * n.x - sin(look.x) * n.z, sin(look.x) * n.x + cos(look.x) * n.z);
    f.yz = vec2(cos(look.y) * f.y - sin(look.y) * f.z, sin(look.y) * f.y + cos(look.y) * f.z);
    if (kind == 4) skin *= 1. - .22 * smoothstep(-.06, .06, sin(f.y * 15.));
    if (kind == 5) skin *= 1. - .24 * smoothstep(.34, .28, length(fract(vec2(f.x * 3. + step(1., mod(floor(f.y * 3.), 2.)) * .5, f.y * 3.)) - .5));
    vec3 col = clay(skin, n, p);
    // The eyes: one, two or three. When muted, the eyelids drop.
    float nap = step(fract(uTime * .21 + float(i) * .37), .035);
    for (int k = 0; k < 3; k++) {
      float side = float(k) - 1., r = kind == 2 ? .36 : kind == 3 ? .19 : .25;
      if ((kind == 2 && k != 1) || (kind != 2 && kind != 3 && k == 1)) continue;
      vec2 e = (f.xy - vec2(side * (kind == 3 ? .43 : .31), kind == 2 ? .3 : kind == 3 ? .4 - abs(side) * .16 : .27)) / r;
      float edge = smoothstep(1., 1. - a * 2. / r, length(e)) * step(0., f.z);
      vec3 eye = clay(vec3(1., .985, .95), n, p);
      eye = mix(eye, vec3(.03, .06, .08), smoothstep(.54, .54 - a * 2. / r, length(e - look * .3)));
      eye = mix(eye, vec3(1.), smoothstep(.17, .11, length(e - look * .3 - vec2(-.18, .22))));
      eye = mix(eye, clay(skin * .74, n, p), smoothstep(-.04, .04, e.y - (hush ? -.05 : nap > .5 ? -1.2 : 1.2)));
      col = mix(col, eye, edge);
    }
    // The mouth opens as wide as the voice is loud.
    vec2 m = f.xy - vec2(0., -.3);
    float gape = .045 + .44 * l, open = length(vec2(m.x / (.44 - l * .05), (m.y > 0. ? m.y * 2.6 : m.y) / gape));
    vec3 maw = mix(vec3(.22, .02, .06), vec3(.96, .38, .42), smoothstep(1., .9, length(vec2(m.x / .27, (m.y + gape * .98) / (gape * .55)))));
    maw = mix(maw, vec3(1., .98, .93), smoothstep(-.01, .01, m.y - gape * .1) * step(.12, l));
    col = mix(col, maw, smoothstep(1., 1. - a * 5., open) * step(0., f.z));
    if (hush) {
      vec2 x = abs(vec2(m.x + m.y, m.x - m.y) * .707);
      float band = min(max(x.x / .34, x.y / .085), max(x.y / .34, x.x / .085));
      col = mix(col, clay(vec3(1., .97, .9) * (band > .8 ? .84 : 1.), n, p), smoothstep(1., 1. - a * 6., band) * step(0., f.z));
    }
    c = mix(c, col, smoothstep(1., 1. - a * 1.5, d));
  }
  color = vec4(c, 1.);
}`;

/** A ball in the room, in pixels, with the floor at the bottom. `ox`, `oy`: where it was the moment before. */
interface Lump {
  id: number;
  x: number;
  y: number;
  ox: number;
  oy: number;
  r: number;
  level: number;
  rest: number;
}
const FEET = 26;
/** A piece of furniture: where it starts, where it ends and the height of its underside. */
type Shelf = readonly [from: number, to: number, under: number];
/** One step of the pile: each one falls, bumps, shoves and jumps when shouting. The text and the doors are furniture: you fit underneath, or you stay beside it. */
function jostle(mob: readonly Lump[], wide: number, shelves: readonly Shelf[]) {
  // A shoving match must not send anyone into orbit: momentum has a limit.
  const calm = (v: number) => Math.max(-17, Math.min(17, v));
  for (const a of mob) {
    const [vx, vy] = [calm(a.x - a.ox) * (a.y < FEET + a.r + 1 ? 0.9 : 0.99), calm(a.y - a.oy) * 0.99];
    [a.ox, a.oy] = [a.x, a.y];
    a.rest -= 1;
    const hop = a.level > 0.8 && a.rest < 0 ? 3.4 : 0;
    if (hop) a.rest = 26;
    a.x += vx;
    a.y += vy - 0.62 + hop;
  }
  for (let turn = 0; turn < 6; turn++) {
    for (const a of mob)
      for (const b of mob) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const [gap, need] = [Math.hypot(dx, dy) || 1, (a.r + b.r) * 0.96];
        if (a.id >= b.id || gap >= need) continue;
        const [push, part] = [(need - gap) / gap, b.r ** 2 / (a.r ** 2 + b.r ** 2)];
        a.x -= dx * push * part;
        a.y -= dy * push * part;
        b.x += dx * push * (1 - part);
        b.y += dy * push * (1 - part);
      }
    for (const a of mob) {
      const tall = a.r * (GANG[a.id]?.kind === 1 ? 1.4 : 1);
      for (const [from, to, under] of shelves) {
        const [over, left, right] = [a.y + tall - under, a.x + a.r * 1.04 - from, to + a.r * 1.04 - a.x];
        if (Math.min(over, left, right) <= 0) continue;
        const aside = left < right ? -left : right;
        // The shortest way out: push it gently into the pile, or move it aside. Whoever falls from high up goes through.
        if (over < Math.min(Math.abs(aside), a.r * 2.2) && a.r + tall + FEET < under) [a.y, a.oy] = [a.y - Math.min(over, 5), a.oy - Math.min(over, 5)];
        else if (Math.abs(aside) < wide) [a.x, a.ox] = [a.x + aside, a.ox + aside];
      }
      a.x = Math.max(a.r * 0.86, Math.min(wide - a.r * 0.86, a.x));
      a.y = Math.max(FEET + a.r, a.y);
    }
  }
}
/** The choir, if asked for: one sawtooth per throat, two filters per mouth and a ceiling for your ears. */
function choir() {
  const sound = new AudioContext();
  const roof = sound.createDynamicsCompressor();
  const out = sound.createGain();
  out.gain.value = 0.45;
  roof.connect(out).connect(sound.destination);
  const throats = GANG.map(({ size }) => {
    const [cord, low, high, mouth] = [sound.createOscillator(), sound.createBiquadFilter(), sound.createBiquadFilter(), sound.createGain()];
    cord.type = "sawtooth";
    cord.frequency.value = 215 / size ** 1.7;
    mouth.gain.value = 0;
    for (const tube of [low, high]) {
      tube.type = "bandpass";
      tube.Q.value = 6;
      cord.connect(tube).connect(mouth);
    }
    mouth.connect(roof);
    cord.start();
    return { cord, low, high, mouth, size };
  });
  return {
    move(levels: readonly number[], t: number) {
      throats.forEach(({ cord, low, high, mouth, size }, id) => {
        const [now, level] = [sound.currentTime, levels[id] ?? 0];
        mouth.gain.setTargetAtTime(level * 0.5, now, 0.025);
        cord.frequency.setTargetAtTime((215 / size ** 1.7) * (0.92 + level * 0.25 + Math.sin(t * 1.7 + id) * 0.08), now, 0.05);
        low.frequency.setTargetAtTime((330 + 480 * level) / size ** 0.4, now, 0.03);
        high.frequency.setTargetAtTime((1350 + Math.sin(t * 5.2 + id * 3) * 650) / size ** 0.4, now, 0.05);
      });
    },
    wake: (up: boolean) => void (up ? sound.resume() : sound.suspend()),
    stop: () => void sound.close(),
  };
}

function Rowdy({ room, onRoom }: { room: number; onRoom: (room: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const doors = useRef<HTMLUListElement>(null);
  const mob = useRef<Lump[]>([]);
  const paint = useRef<number[]>([]);
  const chorus = useRef<ReturnType<typeof choir> | null>(null);
  const [muted, setMuted] = useState<readonly number[]>([]);
  const [heard, setHeard] = useState(false);
  const seen = useSeen(scene, 0.2);
  const here = ROOMS[room] ?? ROOMS[0];
  const inside = [0, ...here.who];
  const hush = (id: number) => setMuted((all) => (all.includes(id) ? all.filter((one) => one !== id) : [...all, id]));
  const on = heard && seen;
  const calm = useReducedMotion(scene);
  // Off screen or in a hidden tab, the choir falls silent without closing: reopened without a click, it would stay mute in Safari.
  useEffect(() => {
    const sync = () => chorus.current?.wake(on && !document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [on]);
  useEffect(() => () => {
    chorus.current?.stop();
    chorus.current = null;
  }, []);
  // With reduced motion, no frame follows another: the choir moves on its own beat.
  useEffect(() => {
    if (!on || !calm) return;
    const [from, who] = [performance.now(), [0, ...(ROOMS[room] ?? ROOMS[0]).who]];
    const beat = window.setInterval(() => {
      const t = 5 + (performance.now() - from) / 1000;
      chorus.current?.move(GANG.map((_, id) => (who.includes(id) && !muted.includes(id) ? loudness(id, t) : 0)), t);
    }, 60);
    return () => window.clearInterval(beat);
  }, [on, calm, room, muted]);
  useShader(scene, CROWD, ({ gl, uniform, time, delta }) => {
    const [w, h] = [scene.current?.clientWidth ?? 1, scene.current?.clientHeight ?? 1];
    const [home, lead, tail, list] = [scene.current, words.current?.children[1], words.current?.lastElementChild, doors.current].map((el) => el?.getBoundingClientRect());
    // On a small screen, the text and the doors take the full width: a single ceiling.
    const shelves: readonly Shelf[] = !home || !lead || !tail || !list ? [] : w < 1024 ? [[-1e6, 1e6, home.bottom - list.bottom - 8]] : [[lead.right - home.left, 1e6, home.bottom - list.bottom - 10], [-1e6, lead.right - home.left, home.bottom - tail.bottom - 14]];
    // Low window: everyone shrinks. The medium ones fit under the text, and two big ones stacked fit under the doors.
    const [doorway = h, table = h] = w < 1024 ? [] : shelves.map(([, , under]) => under);
    const [unit, t] = [Math.max(52, Math.min(124, w * 0.08, (table - 28) / 2.1, (doorway - 26) / 5.6)), time + 5];
    // The first frame, and every frame with reduced motion, shows the room already settled.
    const settled = calm || !mob.current.length;
    mob.current = inside.map((id, i) => {
      const r = (GANG[id]?.size ?? 1) * unit;
      const x = settled ? ((i + 0.5) / inside.length) * w : dice(id + time) * w;
      const y = settled ? FEET + r + (i % 2) * unit * 2 : h + r + i * unit;
      const one = mob.current.find((lump) => lump.id === id) ?? { id, x, y, ox: x, oy: y, r, level: 0, rest: 0 };
      one.r = r;
      one.level += ((muted.includes(id) ? 0 : loudness(id, t)) - one.level) * (settled ? 1 : 0.4);
      return one;
    });
    for (let n = settled ? 400 : Math.min(3, Math.round(delta * 60)); n > 0; n--) jostle(mob.current, w, shelves);
    const goal = [...rgb({ ...LOOK, ...here.look }.paper), ...rgb(here.glow), (here.lamp[0] * w) / h, here.lamp[1]];
    paint.current = goal.map((v, i) => (calm ? v : (paint.current[i] ?? v) + (v - (paint.current[i] ?? v)) * (1 - Math.exp(-delta * 5))));
    // The highest first: those in front pass in front.
    const order = [...mob.current].sort((a, b) => b.y - a.y);
    gl.uniform4fv(uniform("uBall"), order.flatMap((one) => [one.x / h, one.y / h, one.r / h, one.level]));
    gl.uniform4fv(uniform("uHead"), order.flatMap((one) => [muted.includes(one.id) ? 1 : 0, GANG[one.id]?.kind ?? 0, 0, 0]));
    gl.uniform3fv(uniform("uSkin"), order.flatMap((one) => rgb(GANG[one.id]?.skin ?? "#ffffff")));
    gl.uniform3fv(uniform("uWall"), paint.current.slice(0, 3));
    gl.uniform3fv(uniform("uGlow"), paint.current.slice(3, 6));
    gl.uniform2fv(uniform("uLamp"), paint.current.slice(6, 8));
    gl.uniform1f(uniform("uFloor"), FEET / h);
    gl.uniform1i(uniform("uCount"), order.length);
    for (const one of mob.current) {
      const button = layer.current?.querySelector<HTMLElement>(`[data-id="${one.id}"]`);
      if (button) Object.assign(button.style, { width: `${one.r * 2}px`, height: `${one.r * 2}px`, transform: `translate(${one.x - one.r}px, ${h - one.y - one.r}px)`, opacity: "1" });
    }
    ROOMS.forEach(({ who }, i) => (doors.current?.children[i] as HTMLElement | undefined)?.style.setProperty("--din", String(who.reduce((sum, id) => sum + (muted.includes(id) && i === room ? 0 : loudness(id, t)), 0) / who.length)));
    if (on && !calm) chorus.current?.move(GANG.map((_, id) => mob.current.find((one) => one.id === id)?.level ?? 0), t);
  }, 1.25);
  const listen = () => {
    chorus.current ??= choir();
    chorus.current.wake(!heard);
    setHeard(!heard);
  };
  useTour(host, [
    [2200, () => hush(4)],
    [1600, () => hush(1)],
    [1600, () => { hush(4); hush(1); }],
    [1200, () => onRoom(1)],
    [3600, () => onRoom(2)],
    [3600, () => onRoom(3)],
    [3600, () => onRoom(0)],
  ], 0.3);
  return (
    <section data-part="hero" className="relative isolate overflow-hidden">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-10 bg-(--paper)" />
      <div ref={host} data-part="demo" id="demo" className="relative min-h-[56rem] px-5 pt-24 pb-92 sm:px-8 lg:h-[max(50rem,min(100svh,60rem))] lg:min-h-0 lg:px-12 lg:pb-0">
        <div ref={layer} className="absolute inset-0">
          {inside.map((id) => {
            const [who, off] = [GANG[id] ?? GANG[0], muted.includes(id)];
            return (
              <button key={id} type="button" data-id={id} aria-label={off ? `${who.name}, muted. Unmute.` : id ? `Mute ${who.name}` : "You: mute yourself"} onClick={() => hush(id)} className={join(RING, "absolute start-0 top-0 flex cursor-pointer items-end justify-center rounded-full opacity-0")}>
                <span className={join("mb-[3%] rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold", off ? "bg-[#041d1d] text-[#fff3e2] line-through" : "bg-[#fff8ee] text-[#041d1d]")}>{who.name}</span>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none relative mx-auto grid max-w-(--wide) items-start gap-x-12 gap-y-7 *:pointer-events-auto lg:grid-cols-[1.6fr_1fr]">
          <div ref={words}>
            <h1 className="font-(family-name:--display) text-[clamp(2.75rem,7.2vw,6.75rem)] leading-[0.94] tracking-[-0.03em]">Everybody talk at once</h1>
            <Lead className="mt-5 max-w-[32em]! text-(--ink)!">Chahut keeps your voice rooms open. You walk in, you talk, you leave without saying goodbye. And when someone is eating chips, you tap them: they go quiet.</Lead>
            <p className="mt-6 flex flex-wrap items-center gap-3">
              <Go href="#debut">Open a house</Go>
              <button type="button" onClick={listen} className={join(RING, "min-h-11 cursor-pointer rounded-full border-2 border-(--ink) px-5 text-[0.9375rem] font-semibold", heard && "bg-(--ink) text-(--paper)")}>{heard ? "Turn the sound off" : "Hear the racket"}</button>
            </p>
          </div>
          <ul ref={doors} aria-label="The rooms" className="grid grid-cols-2 gap-2.5 lg:mt-2">
            {ROOMS.map(({ name, who }, i) => (
              <li key={name} className="min-w-0">
                <button type="button" aria-pressed={i === room} onClick={() => onRoom(i)} className={join(RING, "flex min-h-14 w-full cursor-pointer items-center justify-between gap-2 rounded-[20px] border-2 border-(--ink) px-4 text-start leading-tight font-semibold transition-colors duration-150", i === room ? "bg-(--ink) text-(--paper)" : "hover:bg-[color-mix(in_oklab,var(--ink)_10%,transparent)]")}>
                  <span>{name}<br /><span className="text-[0.9375rem] font-normal">{i === room ? "You’re in here" : `${who.length} inside`}</span></span>
                  <span aria-hidden className="flex h-7 items-center gap-1 max-[359px]:hidden">{[0.5, 1, 0.7, 0.35].map((tall) => <span key={tall} className="h-full w-1 origin-center rounded-full bg-current" style={{ scale: `1 calc(0.14 + var(--din, 0.4) * ${tall * 1.5})` }} />)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** The same head, in flat lines, for the rest of the page. */
const Mug = ({ skin, open = 0.5, eyes = 2, className }: { skin: string; open?: number; eyes?: number; className?: string }) => (
  <svg viewBox="0 0 100 100" aria-hidden className={className}>
    <circle cx="50" cy="50" r="47" fill={skin} />
    {(eyes === 1 ? [50] : [34, 66]).map((x) => <g key={x}><circle cx={x} cy="36" r={eyes === 1 ? 17 : 12} fill="#fff" /><circle cx={x + 2} cy="37" r={eyes === 1 ? 8.5 : 6} fill="#041d1d" /></g>)}
    {open ? <><ellipse cx="50" cy={66 + open * 5} rx="20" ry={3 + open * 16} fill="#3d0612" /><ellipse cx="50" cy={70 + open * 15} rx="12" ry={open * 7} fill="#f4626b" /></> : <path d="M38 60L62 78M62 60L38 78" stroke="#ffe0b5" strokeWidth="8" strokeLinecap="round" />}
  </svg>
);

/** A wave, its pitch at the start and at the end in hertz, its start, its length in seconds, its strength. */
type Toot = readonly [OscillatorType, number, number, number, number, number];
const PADS: readonly { name: string; skin: string; toots: readonly Toot[] }[] = [
  { name: "Trumpet", skin: "#ffd02e", toots: [["sawtooth", 392, 392, 0, 0.12, 0.2], ["sawtooth", 392, 392, 0.15, 0.12, 0.2], ["sawtooth", 523, 523, 0.3, 0.5, 0.24]] },
  { name: "Spring", skin: "#17a897", toots: [["triangle", 130, 640, 0, 0.22, 0.5], ["triangle", 640, 90, 0.2, 0.55, 0.45]] },
  { name: "Drip", skin: "#38c4e8", toots: [["sine", 380, 1500, 0, 0.09, 0.5], ["sine", 520, 1900, 0.2, 0.07, 0.35]] },
  { name: "Horn", skin: "#f2402f", toots: [["square", 415, 415, 0, 0.14, 0.12], ["square", 523, 523, 0, 0.14, 0.12], ["square", 415, 415, 0.22, 0.42, 0.12], ["square", 523, 523, 0.22, 0.42, 0.12]] },
  { name: "Bell", skin: "#6f52e8", toots: [["sine", 660, 660, 0, 1.7, 0.35], ["sine", 1584, 1584, 0, 1.1, 0.16], ["sine", 2490, 2490, 0, 0.7, 0.1]] },
  { name: "Duck", skin: "#9bd64a", toots: [["sawtooth", 560, 310, 0, 0.17, 0.3], ["sawtooth", 580, 300, 0.24, 0.2, 0.3]] },
];
function Racket() {
  const sound = useRef<AudioContext | null>(null);
  const [loud, setLoud] = useState("");
  const shut = useRef(0);
  useEffect(() => () => {
    window.clearTimeout(shut.current);
    void sound.current?.close();
  }, []);
  const toot = ({ name, toots }: (typeof PADS)[number]) => {
    const ear = (sound.current ??= new AudioContext());
    const roof = ear.createDynamicsCompressor();
    roof.connect(ear.destination);
    for (const [wave, from, to, at, long, much] of toots) {
      const [horn, bell, start] = [ear.createOscillator(), ear.createGain(), ear.currentTime + 0.02 + at];
      horn.type = wave;
      horn.frequency.setValueAtTime(from, start);
      horn.frequency.exponentialRampToValueAtTime(to, start + long);
      bell.gain.setValueAtTime(0.0001, start);
      bell.gain.exponentialRampToValueAtTime(much, start + 0.012);
      bell.gain.exponentialRampToValueAtTime(0.0001, start + long);
      horn.connect(bell).connect(roof);
      horn.start(start);
      horn.stop(start + long);
    }
    setLoud(name);
    // The last noise decides: two presses in a row, and the mouth stays open until the end of the second.
    window.clearTimeout(shut.current);
    shut.current = window.setTimeout(() => setLoud(""), Math.max(...toots.map(([, , , at, long]) => at + long)) * 1000);
  };
  return (
    <Part name="extra" tone="ink">
      <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[1.4fr_1fr]">
        <Title>The noise box</Title>
        <Lead>Six buttons, to press at the worst possible moment. A ceiling flattens whatever sticks out: nobody hits the ceiling, which is the whole point.</Lead>
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {PADS.map((pad) => (
          <li key={pad.name}>
            <button type="button" onClick={() => toot(pad)} className={join(RING, "group block w-full cursor-pointer rounded-[24px] text-center text-[1.125rem] font-semibold")}>
              <Mug skin={pad.skin} open={loud === pad.name ? 1 : 0.12} eyes={pad.name === "Bell" || pad.name === "Drip" ? 1 : 2} className="mx-auto w-full max-w-40 transition-[scale] duration-100 group-hover:scale-104 group-active:scale-92 motion-reduce:transition-none" />
              <span className="mt-3 block">{pad.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Part>
  );
}
const Trio = ({ heads, wall }: { heads: readonly (readonly [string, number, number?])[]; wall: string }) => <div aria-hidden className="flex h-40 items-end justify-center overflow-hidden rounded-[18px]" style={{ background: wall }}>{heads.map(([skin, open, eyes], i) => <Mug key={skin} skin={skin} open={open} eyes={eyes} className={join("-mx-1.5 -mb-5 shrink-0", i === 1 ? "z-1 size-34" : "size-26")} />)}</div>;

export function ChahutPage() {
  const [room, setRoom] = useState(0);
  const mark = <Mug skin="#17a897" open={0.9} className="size-9" />;
  return (
    <div id="haut" style={dressed({ ...LOOK, ...ROOMS[room]?.look })} className="min-h-svh text-balance">
      <NavCorner name="Chahut" mark={mark} links={[["The rooms", "#demo"], ["House rules", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Open a house", "#debut"]} />
      <main>
        <Rowdy room={room} onRoom={setRoom} />
        <Racket />
        <Strip
          title="You can shout and still be polite"
          items={[
            { title: "You see who’s talking", text: "The mouth follows the voice. No more “who was that?” eleven times a night.", figure: <Trio wall="#06504f" heads={[["#ff5a9d", 0.05], ["#ffd02e", 1, 1], ["#2f7bf0", 0.05]]} /> },
            { title: "Muting without offending", text: "You only mute someone on your side. They carry on, happily, for everyone else.", figure: <Trio wall="#ffd02e" heads={[["#17a897", 0.4], ["#6f52e8", 0], ["#f2402f", 0.5]]} /> },
            { title: "The door stays open", text: "No invitation, no doorbell. You see a light on, you walk in.", figure: <Trio wall="#ff5a9d" heads={[["#fff1dc", 0.2], ["#9bd64a", 0.8]]} /> },
            { title: "A volume for each", text: "The uncle too close to the mic goes down, the shy one comes up. The setting follows you from room to room.", figure: <Trio wall="#2f7bf0" heads={[["#38c4e8", 0.3], ["#ff9a2e", 0.7], ["#fff1dc", 0.2, 1]]} /> },
            { title: "Playing without lag", text: "A room can keep time: everyone waits for the slowest, with the same delay.", figure: <Trio wall="#fff1dc" heads={[["#c44fd0", 0.6], ["#17a897", 0.6], ["#f2402f", 0.6]]} /> },
          ]}
        />
        <ProofWall
          tone="card"
          title="Houses where you can’t hear yourself think"
          voices={[
            { text: "We leave the kitchen open all evening. Nobody says a word for twenty minutes, and that’s just fine.", who: "Solal Brunet", role: "plays chess, badly" },
            { text: "The choir rehearses in the basement on Tuesdays. The upstairs neighbor writes to ask for the program.", who: "Hortense Adjei", role: "alto" },
            { text: "I muted my brother for three days. He found out yesterday.", who: "Farah Lindqvist", role: "older sister" },
            { text: "Forty people, four rooms. Only one where people actually work, and we’re still looking for it.", who: "Dimitri Vasseur", role: "builds stage sets" },
          ]}
          note="Sample testimonials: these people do not exist."
        />
        <PlanCards
          title="Noise is free"
          best={1}
          plans={[
            { name: "Studio", price: "€0", per: "forever", text: "One house, ten rooms, fifty people at a time.", points: ["Clear voice on a weak network", "Six noise buttons", "No ads"], act: "Open a house" },
            { name: "Cottage", price: "€6", per: "per month, for everyone", text: "One person pays, the others bring the chips.", points: ["Unlimited rooms", "Your own noises, a hundred buttons", "Evenings recorded, if everyone agrees"], act: "Take the cottage" },
            { name: "High-rise", price: "€39", per: "per month", text: "For a nonprofit, a school, a club.", points: ["A thousand people at a time", "Caretakers and their permissions", "A real person who answers"], act: "Take the high-rise" },
          ]}
        />
        <FaqLines
          title="One question, and only one at a time"
          items={[
            ["Does my microphone stay open?", "No. It opens when you enter a room, closes when you leave, and a light says so the whole time."],
            ["Do you keep what is said?", "Nothing. Voices pass and vanish. An evening is only recorded if every person present presses yes."],
            ["What about unpleasant people?", "You mute them, you show them out, or you lock the door. Caretakers get a log of those gestures, not of the conversations."],
            ["Do I need a good headset?", "A phone is enough. The headset mostly keeps your neighbors from hearing the bell."],
          ]}
        />
        <EndPoster tone="tint" title="Come on, five more minutes" act={["Open a house", "#haut"]} />
      </main>
      <FootGiant name="Chahut" letter={0.74} links={[["The rooms", "#demo"], ["House rules", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Chahut, its residents, its customers and its prices are imaginary. No microphone is used: the mouths follow a level computed in the page, and the voices you can listen to are made of oscillators." />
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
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

/** The name, as wide as the page. `letter`: the average width of a letter, as a share of its size; a wide typeface needs 0.7 or more. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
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

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Creates the scene's own resources. Called again if the context comes back after a loss. The function returned frees them. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Sets the uniforms. Returns true to request the next frame. */
  draw: (frame: GlFrame) => boolean;
  /** `true` at the first frame drawn: the fallback can leave, the canvas has taken its place. `false` if the browser takes the context back, or refuses the shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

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

/** Starts the compilation, without asking whether it worked: the answer would mean waiting. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Mounts a full-frame fragment shader in `host`, which must be positioned.
 * Returns null if WebGL2 is unavailable: the caller keeps its static fallback.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Context lost on the way: `webglcontextrestored` will start everything over.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // An extension dies with its context: ask for it again at every build.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Without this, the browser never gives the context back.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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

/** The moment shown in reduced motion: the scene is already formed there. */
const FROZEN = 6.4;
/** A full-frame shader in `host`. It receives `uRes`, `uTime` and `uPointer`, from 0 to 1 starting at the bottom left corner; `pose` adds its own. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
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
