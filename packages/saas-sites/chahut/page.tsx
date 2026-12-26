"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndPoster, FootGiant } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useSeen, useShader, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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

/** Les grandes gueules. `kind` choisit la tête ; plus la boule est grosse, plus la voix est grave. */
const GANG = [
  { name: "Vous", skin: "#fff1dc", kind: 0, size: 0.95 },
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
  /** La lampe : d'où elle éclaire, en part de la pièce, et sa couleur. */
  lamp: readonly [number, number];
  glow: string;
  look: Partial<Look>;
}
/** Une pièce repeint toute la page : ses murs sont le fond, sa lampe éclaire tout le monde. */
const ROOMS: readonly [Room, ...Room[]] = [
  { name: "La cuisine", who: [1, 2, 3, 4, 5, 6, 7], lamp: [0.62, 1.05], glow: "#ffe9ad", look: {} },
  { name: "La cave", who: [4, 8, 9, 10], lamp: [0.2, 0.62], glow: "#ffb45e", look: { paper: "#0d4142", card: "#15585a", ink: "#ecfff8", soft: "#b2d8cf", line: "#2f7472", tint: "#ff9a4d", onTint: "#041d1d", dark: true } },
  { name: "Le grenier", who: [2, 5, 11, 12, 8], lamp: [0.9, 1.1], glow: "#fffbe6", look: { paper: "#ffcb47", card: "#ffe18f", ink: "#24102f", soft: "#543615", line: "#dba21c", tint: "#7a1f5c", onTint: "#ffffff" } },
  { name: "Le balcon", who: [3, 7, 10, 12], lamp: [0.1, 1], glow: "#ffe0ea", look: { paper: "#8cc6ff", card: "#bfe0ff", ink: "#0f143c", soft: "#2c3768", line: "#5aa0e4", tint: "#c81e55", onTint: "#ffffff" } },
];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const dice = (n: number) => {
  const s = Math.sin(n * 78.2 + 1.7) * 43758.5;
  return s - Math.floor(s);
};
/** Le niveau d'une voix, de 0 à 1 : des phrases, des syllabes, des silences. Tout est calculé, rien n'est enregistré. */
const loudness = (id: number, t: number) => {
  const phrase = Math.sin(t * (0.55 + dice(id) * 0.5) + id * 2.4) + Math.sin(t * 1.13 + id * 5.1) * 0.8;
  const syllable = Math.abs(Math.sin(t * (6.4 + dice(id + 40) * 3) + Math.sin(t * 2.3 + id) * 1.7));
  return Math.min(1, Math.max(0, (phrase + 0.55) * 1.6)) * (0.18 + 0.82 * syllable ** 1.3);
};

/** Chaque personnage est une boule éclairée par la lampe de la pièce. Son visage est peint sur la boule, et se tourne vers le pointeur. */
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
  // Les voix font des ronds sur le mur, là où elles sont fortes.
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
    // Oreilles rondes, ou antennes.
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
    // Les piquants et la houppe ne déforment que le bord : au milieu, le visage reste net.
    vec2 g = q / mix(1., rim, smoothstep(.6, 1.15, length(q)));
    vec3 n = vec3(g, sqrt(max(0., 1. - dot(g, g)))), f = n;
    f.xz = vec2(cos(look.x) * n.x - sin(look.x) * n.z, sin(look.x) * n.x + cos(look.x) * n.z);
    f.yz = vec2(cos(look.y) * f.y - sin(look.y) * f.z, sin(look.y) * f.y + cos(look.y) * f.z);
    if (kind == 4) skin *= 1. - .22 * smoothstep(-.06, .06, sin(f.y * 15.));
    if (kind == 5) skin *= 1. - .24 * smoothstep(.34, .28, length(fract(vec2(f.x * 3. + step(1., mod(floor(f.y * 3.), 2.)) * .5, f.y * 3.)) - .5));
    vec3 col = clay(skin, n, p);
    // Les yeux : un, deux ou trois. Coupé, on baisse les paupières.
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
    // La bouche s'ouvre autant que la voix est forte.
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

/** Une boule dans la pièce, en pixels, le sol en bas. `ox`, `oy` : où elle était l'instant d'avant. */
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
/** Un meuble : d'où à où il va, et la hauteur de son dessous. */
type Shelf = readonly [from: number, to: number, under: number];
/** Un pas du tas : chacun tombe, se cogne, se pousse, et saute quand il crie. Le texte et les portes sont des meubles : on tient dessous, ou l'on reste à côté. */
function jostle(mob: readonly Lump[], wide: number, shelves: readonly Shelf[]) {
  // Une bousculade ne doit envoyer personne en orbite : l'élan a une limite.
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
        // Au plus court : on l'enfonce doucement dans le tas, ou on le range à côté. Celui qui tombe de haut traverse.
        if (over < Math.min(Math.abs(aside), a.r * 2.2) && a.r + tall + FEET < under) [a.y, a.oy] = [a.y - Math.min(over, 5), a.oy - Math.min(over, 5)];
        else if (Math.abs(aside) < wide) [a.x, a.ox] = [a.x + aside, a.ox + aside];
      }
      a.x = Math.max(a.r * 0.86, Math.min(wide - a.r * 0.86, a.x));
      a.y = Math.max(FEET + a.r, a.y);
    }
  }
}
/** Le chœur, si on le demande : une scie par gorge, deux filtres par bouche, et un plafond pour les oreilles. */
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
  // Hors de l'écran ou dans un onglet caché, le chœur se tait sans se fermer : rouvert sans un clic, il resterait muet dans Safari.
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
  // En mouvement réduit, aucune image ne se suit : le chœur avance à son propre battement.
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
    // Sur un petit écran, le texte et les portes prennent toute la largeur : un seul plafond.
    const shelves: readonly Shelf[] = !home || !lead || !tail || !list ? [] : w < 1024 ? [[-1e6, 1e6, home.bottom - list.bottom - 8]] : [[lead.right - home.left, 1e6, home.bottom - list.bottom - 10], [-1e6, lead.right - home.left, home.bottom - tail.bottom - 14]];
    // Fenêtre basse : tout le monde rapetisse. Les moyens tiennent sous le texte, et deux gros l'un sur l'autre sous les portes.
    const [doorway = h, table = h] = w < 1024 ? [] : shelves.map(([, , under]) => under);
    const [unit, t] = [Math.max(52, Math.min(124, w * 0.08, (table - 28) / 2.1, (doorway - 26) / 5.6)), time + 5];
    // La première image, et toutes celles du mouvement réduit, montrent la salle déjà rangée.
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
    // Les plus hauts d'abord : ceux de devant passent devant.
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
              <button key={id} type="button" data-id={id} aria-label={off ? `${who.name}, micro coupé. Rouvrir.` : id ? `Couper ${who.name}` : "Vous couper"} onClick={() => hush(id)} className={join(RING, "absolute start-0 top-0 flex cursor-pointer items-end justify-center rounded-full opacity-0")}>
                <span className={join("mb-[3%] rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold", off ? "bg-[#041d1d] text-[#fff3e2] line-through" : "bg-[#fff8ee] text-[#041d1d]")}>{who.name}</span>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none relative mx-auto grid max-w-(--wide) items-start gap-x-12 gap-y-7 *:pointer-events-auto lg:grid-cols-[1.6fr_1fr]">
          <div ref={words}>
            <h1 className="font-(family-name:--display) text-[clamp(2.75rem,7.2vw,6.75rem)] leading-[0.94] tracking-[-0.03em]">Parlez tous en même temps</h1>
            <Lead className="mt-5 max-w-[32em]! text-(--ink)!">Chahut garde vos salons de voix ouverts. On entre, on parle, on repart sans dire au revoir. Et quand quelqu’un mange des chips, on le touche&nbsp;: il se tait.</Lead>
            <p className="mt-6 flex flex-wrap items-center gap-3">
              <Go href="#debut">Ouvrir une maison</Go>
              <button type="button" onClick={listen} className={join(RING, "min-h-11 cursor-pointer rounded-full border-2 border-(--ink) px-5 text-[0.9375rem] font-semibold", heard && "bg-(--ink) text-(--paper)")}>{heard ? "Couper le son" : "Entendre le bazar"}</button>
            </p>
          </div>
          <ul ref={doors} aria-label="Les salons" className="grid grid-cols-2 gap-2.5 lg:mt-2">
            {ROOMS.map(({ name, who }, i) => (
              <li key={name} className="min-w-0">
                <button type="button" aria-pressed={i === room} onClick={() => onRoom(i)} className={join(RING, "flex min-h-14 w-full cursor-pointer items-center justify-between gap-2 rounded-[20px] border-2 border-(--ink) px-4 text-start leading-tight font-semibold transition-colors duration-150", i === room ? "bg-(--ink) text-(--paper)" : "hover:bg-[color-mix(in_oklab,var(--ink)_10%,transparent)]")}>
                  <span>{name}<br /><span className="text-[0.9375rem] font-normal">{i === room ? "Vous y êtes" : `${who.length} dedans`}</span></span>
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

/** La même tête, au trait plat, pour le reste de la page. */
const Mug = ({ skin, open = 0.5, eyes = 2, className }: { skin: string; open?: number; eyes?: number; className?: string }) => (
  <svg viewBox="0 0 100 100" aria-hidden className={className}>
    <circle cx="50" cy="50" r="47" fill={skin} />
    {(eyes === 1 ? [50] : [34, 66]).map((x) => <g key={x}><circle cx={x} cy="36" r={eyes === 1 ? 17 : 12} fill="#fff" /><circle cx={x + 2} cy="37" r={eyes === 1 ? 8.5 : 6} fill="#041d1d" /></g>)}
    {open ? <><ellipse cx="50" cy={66 + open * 5} rx="20" ry={3 + open * 16} fill="#3d0612" /><ellipse cx="50" cy={70 + open * 15} rx="12" ry={open * 7} fill="#f4626b" /></> : <path d="M38 60L62 78M62 60L38 78" stroke="#ffe0b5" strokeWidth="8" strokeLinecap="round" />}
  </svg>
);

/** Une onde, sa hauteur au début et à la fin en hertz, son départ, sa durée en secondes, sa force. */
type Toot = readonly [OscillatorType, number, number, number, number, number];
const PADS: readonly { name: string; skin: string; toots: readonly Toot[] }[] = [
  { name: "Trompette", skin: "#ffd02e", toots: [["sawtooth", 392, 392, 0, 0.12, 0.2], ["sawtooth", 392, 392, 0.15, 0.12, 0.2], ["sawtooth", 523, 523, 0.3, 0.5, 0.24]] },
  { name: "Ressort", skin: "#17a897", toots: [["triangle", 130, 640, 0, 0.22, 0.5], ["triangle", 640, 90, 0.2, 0.55, 0.45]] },
  { name: "Goutte", skin: "#38c4e8", toots: [["sine", 380, 1500, 0, 0.09, 0.5], ["sine", 520, 1900, 0.2, 0.07, 0.35]] },
  { name: "Klaxon", skin: "#f2402f", toots: [["square", 415, 415, 0, 0.14, 0.12], ["square", 523, 523, 0, 0.14, 0.12], ["square", 415, 415, 0.22, 0.42, 0.12], ["square", 523, 523, 0.22, 0.42, 0.12]] },
  { name: "Cloche", skin: "#6f52e8", toots: [["sine", 660, 660, 0, 1.7, 0.35], ["sine", 1584, 1584, 0, 1.1, 0.16], ["sine", 2490, 2490, 0, 0.7, 0.1]] },
  { name: "Canard", skin: "#9bd64a", toots: [["sawtooth", 560, 310, 0, 0.17, 0.3], ["sawtooth", 580, 300, 0.24, 0.2, 0.3]] },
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
    // Le dernier bruit décide : deux appuis de suite, et la bouche reste ouverte jusqu'au bout du second.
    window.clearTimeout(shut.current);
    shut.current = window.setTimeout(() => setLoud(""), Math.max(...toots.map(([, , , at, long]) => at + long)) * 1000);
  };
  return (
    <Part name="extra" tone="ink">
      <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[1.4fr_1fr]">
        <Title>La boîte à bruits</Title>
        <Lead>Six boutons, à presser au plus mauvais moment. Un plafond écrase ce qui dépasse&nbsp;: personne ne finit au plafond, justement.</Lead>
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {PADS.map((pad) => (
          <li key={pad.name}>
            <button type="button" onClick={() => toot(pad)} className={join(RING, "group block w-full cursor-pointer rounded-[24px] text-center text-[1.125rem] font-semibold")}>
              <Mug skin={pad.skin} open={loud === pad.name ? 1 : 0.12} eyes={pad.name === "Cloche" || pad.name === "Goutte" ? 1 : 2} className="mx-auto w-full max-w-40 transition-[scale] duration-100 group-hover:scale-104 group-active:scale-92 motion-reduce:transition-none" />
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
      <NavCorner name="Chahut" mark={mark} links={[["Les salons", "#demo"], ["Les manières", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une maison", "#debut"]} />
      <main>
        <Rowdy room={room} onRoom={setRoom} />
        <Racket />
        <Strip
          title="On peut crier et rester poli"
          items={[
            { title: "On voit qui parle", text: "La bouche suit la voix. Fini le «\u00a0c’était qui, là\u00a0?\u00a0» répété onze fois par soir.", figure: <Trio wall="#06504f" heads={[["#ff5a9d", 0.05], ["#ffd02e", 1, 1], ["#2f7bf0", 0.05]]} /> },
            { title: "Couper sans vexer", text: "Vous coupez quelqu’un chez vous seulement. Lui continue, heureux, pour les autres.", figure: <Trio wall="#ffd02e" heads={[["#17a897", 0.4], ["#6f52e8", 0], ["#f2402f", 0.5]]} /> },
            { title: "La porte reste ouverte", text: "Pas d’invitation, pas de sonnerie. Vous voyez de la lumière, vous entrez.", figure: <Trio wall="#ff5a9d" heads={[["#fff1dc", 0.2], ["#9bd64a", 0.8]]} /> },
            { title: "Chacun son volume", text: "Le tonton trop près du micro descend, la timide monte. Le réglage vous suit de pièce en pièce.", figure: <Trio wall="#2f7bf0" heads={[["#38c4e8", 0.3], ["#ff9a2e", 0.7], ["#fff1dc", 0.2, 1]]} /> },
            { title: "On joue sans décalage", text: "Un salon peut battre la mesure\u00a0: tout le monde attend le plus lent, d’un même retard.", figure: <Trio wall="#fff1dc" heads={[["#c44fd0", 0.6], ["#17a897", 0.6], ["#f2402f", 0.6]]} /> },
          ]}
        />
        <ProofWall
          tone="card"
          title="Des maisons où l’on ne s’entend plus"
          voices={[
            { text: "On laisse la cuisine ouverte toute la soirée. Personne ne dit rien pendant vingt minutes, et c’est très bien.", who: "Solal Brunet", role: "joue aux échecs, mal" },
            { text: "La chorale répète dans la cave le mardi. Le voisin du dessus écrit pour demander le programme.", who: "Hortense Adjei", role: "alto" },
            { text: "J’ai coupé mon frère pendant trois jours. Il l’a appris hier.", who: "Farah Lindqvist", role: "sœur aînée" },
            { text: "Quarante personnes, quatre pièces. Une seule où l’on travaille vraiment, et nous la cherchons encore.", who: "Dimitri Vasseur", role: "monte des décors" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes n’existent pas."
        />
        <PlanCards
          title="Le bruit est gratuit"
          best={1}
          plans={[
            { name: "Studio", price: "0\u00a0€", per: "pour toujours", text: "Une maison, dix pièces, cinquante personnes à la fois.", points: ["Voix claire sur un petit réseau", "Six boutons à bruits", "Aucune publicité"], act: "Ouvrir une maison" },
            { name: "Pavillon", price: "6\u00a0€", per: "par mois, pour tous", text: "Un seul paie, les autres apportent les chips.", points: ["Pièces sans limite", "Vos propres bruits, cent boutons", "Soirées enregistrées, si tous acceptent"], act: "Prendre le pavillon" },
            { name: "Immeuble", price: "39\u00a0€", per: "par mois", text: "Pour une association, une école, un club.", points: ["Mille personnes à la fois", "Des gardiens et leurs droits", "Une personne qui vous répond"], act: "Prendre l’immeuble" },
          ]}
        />
        <FaqLines
          title="Une question, et une seule à la fois"
          items={[
            ["Mon micro reste-t-il ouvert\u00a0?", "Non. Il s’ouvre quand vous entrez dans une pièce, se ferme quand vous sortez, et un voyant le dit en permanence."],
            ["Gardez-vous ce qui est dit\u00a0?", "Rien. La voix passe et disparaît. Une soirée ne s’enregistre que si chaque personne présente appuie sur oui."],
            ["Et les gens pénibles\u00a0?", "Vous les coupez, vous les sortez, ou vous fermez la porte à clé. Les gardiens reçoivent un journal de ces gestes, pas des conversations."],
            ["Faut-il un bon casque\u00a0?", "Un téléphone suffit. Le casque évite surtout que vos voisins entendent la cloche."],
          ]}
        />
        <EndPoster tone="tint" title="Allez, encore cinq minutes" act={["Ouvrir une maison", "#haut"]} />
      </main>
      <FootGiant name="Chahut" letter={0.74} links={[["Les salons", "#demo"], ["Les manières", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Chahut, ses habitants, ses clients et ses tarifs sont imaginaires. Aucun micro n’est utilisé&nbsp;: les bouches suivent un niveau calculé dans la page, et les voix que l’on peut écouter sont faites d’oscillateurs." />
    </div>
  );
}
