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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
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

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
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
  /** Ce qui suit le prix : « par mois », « pour toujours ». */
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

/** Les offres côte à côte. Celle que l'on conseille est posée sur l'accent. */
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

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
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

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Crée les ressources propres à la scène. Rappelée si le contexte revient après une perte. La fonction renvoyée les libère. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Pose les uniformes. Renvoie true pour demander l'image suivante. */
  draw: (frame: GlFrame) => boolean;
  /** `true` à la première image dessinée : le repli peut partir, le canvas a pris sa place. `false` si le navigateur reprend le contexte, ou refuse le shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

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

/** Lance la compilation, sans demander si elle a réussi : la réponse ferait attendre. */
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
    gl.deleteShader(shader); // libéré avec le programme
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Monte un fragment shader plein cadre dans `host`, qui doit être positionné.
 * Renvoie null si WebGL2 est indisponible : l'appelant garde son repli statique.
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
    // Contexte perdu en route : `webglcontextrestored` reprendra tout.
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
    // Une extension meurt avec son contexte : elle se redemande à chaque construction.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Sans cela, le navigateur ne rend jamais le contexte.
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;
/** Un shader plein cadre dans `host`. Il reçoit `uRes`, `uTime` et `uPointer`, de 0 à 1 depuis le coin bas gauche ; `pose` ajoute les siens. */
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Des billets de longueurs inégales, posés en colonnes. */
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
