"use client";

import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndPoster, FootLine } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#2b060b",
  card: "#3b0c14",
  ink: "#fff0dc",
  soft: "#ecc3ad",
  line: "#74333a",
  tint: "#ffcf8a",
  onTint: "#2b060b",
  display: "'Big Shoulders Variable', 'Big Shoulders', sans-serif",
  text: "'Barlow Semi Condensed', sans-serif",
  dark: true,
  round: 4,
  press: 4,
  weight: 800,
  track: -0.01,
  lead: 1.05,
  size: 5,
};

/** Un lac au couchant, en plans posés à des distances vraies : bouger la caméra suffit à faire naître la profondeur. */
const LAKE = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform vec4 uCam;
uniform float uOpen;
out vec4 color;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float ridge(float x, float s) { return n1(x + s) * .56 + n1(x * 2.3 + s * 3.) * .28 + n1(x * 5.3 + s * 5.) * .11 + n1(x * 13. + s) * .05; }
const vec2 SUN = vec2(.2, .07);
vec3 sky(vec2 d) {
  float y = clamp(d.y, -.1, 1.);
  vec3 c = mix(vec3(1., .82, .52), vec3(.96, .47, .27), smoothstep(-.02, .15, y));
  c = mix(c, vec3(.58, .15, .21), smoothstep(.1, .33, y));
  c = mix(c, vec3(.17, .03, .1), smoothstep(.27, .68, y));
  float cloud = n2(vec2(d.x * 2.6 + uTime * .012, d.y * 24.)) * .6 + n2(vec2(d.x * 7. - uTime * .01, d.y * 58.)) * .4;
  c = mix(c, vec3(1., .66, .45), smoothstep(.5, .85, cloud) * .5 * smoothstep(.03, .16, y) * smoothstep(.5, .2, y));
  vec2 s = d - SUN;
  c += vec3(1., .5, .2) * .4 * exp(-dot(s, s) * 24.);
  return mix(c, vec3(1., .95, .78), smoothstep(.053, .05, length(s)));
}
float over(float top, float y, float px) { return smoothstep(-px, px, top - y); }
vec3 far(vec2 d) {
  vec3 c = sky(d);
  for (int i = 0; i < 3; i++) {
    float z = i == 0 ? 72. : i == 1 ? 46. : 31.;
    float t = z - uCam.z, x = uCam.x + d.x * t, y = uCam.y + d.y * t;
    float top = i == 0 ? 2. + 13. * ridge(x * .045, 3.) : i == 1 ? .6 + 6.6 * ridge(x * .085, 11.) : .2 + 2.4 * ridge(x * .2, 23.);
    vec3 tone = i == 0 ? vec3(.8, .33, .27) : i == 1 ? vec3(.53, .16, .2) : vec3(.31, .08, .13);
    c = mix(c, tone + vec3(.16, .07, .02) * exp(-abs(d.x - SUN.x) * 5.), over(top, y, t / uRes.y));
  }
  return c;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float wide = min(uRes.x / uRes.y, 2.5);
  vec2 d = vec2((uv.x - .5) * wide + uCam.w + (uPointer.x - .5) * .03, uv.y - .46);
  vec3 c = far(d);
  if (d.y < 0.) {
    // L'eau : un plan à hauteur zéro, qui renvoie le ciel et les montagnes en les froissant.
    float t = uCam.y / -d.y, x = uCam.x + d.x * t, z = uCam.z + t;
    if (z < 29. + n1(x * .3) * 1.6) {
      float swell = (n2(vec2(x * 1.1, z * 4. - uTime * .6)) - .5) * (.012 + .16 / t);
      vec3 w = far(vec2(d.x + swell * .7, -d.y + swell)) * vec3(.85, .7, .74);
      float path = exp(-pow((d.x - SUN.x) * 8., 2.)) * smoothstep(.52, .8, n2(vec2(x * 1.8, z * 6. - uTime)));
      c = w + vec3(1., .62, .32) * path * .75;
    }
  }
  float t, x, y, px;
  // Le village, sur la rive.
  t = 14. - uCam.z; x = uCam.x + d.x * t; y = uCam.y + d.y * t; px = t / uRes.y;
  float cell = floor(x / 2.4), q = (fract(x / 2.4) - .5) * 2.4;
  float top = .2 + .6 * ridge(x * .4, 41.), lamp = 0.;
  if (h1(cell + 7.) > .36) {
    float w = .52 + .4 * h1(cell + 3.), tall = .7 + 1. * h1(cell + 5.);
    if (abs(q) < w * 1.1) top = max(top, tall + .5 * (1. - abs(q) / (w * 1.1)) * step(.25, h1(cell + 9.)) + .02);
    vec2 g = vec2(abs(abs(q) - w * .45) - .07, abs(y - tall * .68) - .11);
    if (h1(cell + 2.) > .3) lamp = smoothstep(px, -px, max(g.x, g.y));
  }
  if (cell == 2.) top = max(top, abs(q) < .2 ? 2.5 + .9 * (1. - abs(q) / .2) : 0.);
  c = mix(c, vec3(.19, .045, .085), over(top, y, px));
  c += vec3(1., .74, .36) * lamp;
  // Les cyprès.
  t = 7.6 - uCam.z; x = uCam.x + d.x * t; y = uCam.y + d.y * t; px = t / uRes.y;
  cell = floor(x / 1.5); q = (fract(x / 1.5) - .5) * 1.5;
  top = .12 + .4 * ridge(x * .7, 61.);
  if (h1(cell + 17.) > .5) top = max(top, (1.9 + 1.5 * h1(cell + 4.)) * pow(max(0., 1. - abs(q + .03 * sin(y * 9.)) / .3), .4));
  c = mix(c, vec3(.105, .02, .052), over(top, y, px));
  // Devant l'objectif : l'herbe, les poteaux, et leurs fils qui montent et descendent quand on longe la voie.
  t = max(.35, 3.6 - uCam.z); x = uCam.x + d.x * t; y = uCam.y + d.y * t; px = t / uRes.y;
  cell = floor(x / 3.6); q = (fract(x / 3.6) - .5) * 3.6;
  float blade = floor(x * 34.);
  top = .42 + .3 * ridge(x * .9, 71.) + .24 * h1(blade) * (1. - abs(fract(x * 34.) - .5) * 1.4 + .1 * sin(uTime * 1.4 + blade));
  float near = over(top, y, px);
  near = max(near, smoothstep(px, -px, abs(q) - .032) * over(2.95, y, px));
  near = max(near, smoothstep(px, -px, max(abs(q) - .34, abs(y - 2.72) - .026)));
  float sag = 1. - pow(1. - abs(q) / 1.8, 2.);
  for (int i = 0; i < 2; i++) near = max(near, smoothstep(px * 1.2, 0., abs(y - (2.42 + float(i) * .34 + .3 * (1. - sag))) - .006));
  c = mix(c, vec3(.052, .008, .026), near * smoothstep(.35, .7, t));
  c *= 1. - .35 * dot(uv - .5, uv - .5) * 2.;
  c += (h2(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .045;
  // Le rideau : ses plis se serrent en s'ouvrant.
  float side = abs(uv.x - .5) * 2.;
  float edge = mix(-.06, .93, uOpen) + .012 * sin(uv.y * 5. + uTime * .7) * (1.2 - uOpen);
  c *= mix(.4, 1., smoothstep(edge + .01, edge - .1, side));
  float fold = (side - edge) / max(.05, 1.06 - edge);
  float ply = .5 + .5 * sin(fold * mix(46., 20., uOpen) + sin(uv.y * 3. + side * 4.) * .7);
  vec3 velvet = mix(vec3(.12, .004, .02), vec3(.66, .06, .11), pow(ply, 1.7)) * (.5 + .6 * uv.y);
  c = mix(c, velvet, smoothstep(edge - .003, edge + .003, side));
  color = vec4(c, 1.);
}`;

type Pose = readonly [number, number, number, number];
const soft = (t: number) => t * t * (3 - 2 * t);
const MOVES = [
  ["side", "Latéral", (t: number): Pose => [-3.4 + t * 6.8, 1.7, 0, 0]],
  ["dolly", "Avant", (t: number): Pose => [0.6, 1.7, t * 2.7, 0]],
  ["crane", "Grue", (t: number): Pose => [0.4, 0.8 + t * 3.6, 0, 0]],
  ["pan", "Panoramique", (t: number): Pose => [0, 1.7, 0, -0.34 + t * 0.68]],
] as const;
type Move = (typeof MOVES)[number][0];
const posed = (move: Move, t: number): Pose => (MOVES.find(([key]) => key === move)?.[2] ?? MOVES[0][2])(t);

/** L'écran. `aim` est relu à chaque image : la caméra bouge sans passer par React. */
function Screen({ aim, className, drape }: { aim: (delta: number) => Pose; className?: string; drape?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const still = useReducedMotion(host);
  const open = useRef(drape ? 0 : 1.1);
  useShader(host, LAKE, ({ gl, uniform, delta }) => {
    open.current = still ? Math.max(1, open.current) : drape ? Math.min(1, open.current + delta / 2.8) : 1.1;
    gl.uniform1f(uniform("uOpen"), drape ? soft(Math.min(1, open.current)) : 1.1);
    gl.uniform4f(uniform("uCam"), ...aim(still ? 0 : delta));
  });
  return <div ref={host} aria-hidden className={join("absolute inset-0", className)} />;
}

interface Shot { move: Move; long: number }
const price = (seconds: number) => `${(seconds * 0.12).toLocaleString("fr-FR", { minimumFractionDigits: 2 })}\u00a0€`;
/** Le banc de montage : quatre plans, chacun son mouvement et sa durée. La tête de lecture suit la vraie caméra. */
function Bench() {
  const host = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [shots, setShots] = useState<readonly Shot[]>([{ move: "side", long: 4 }, { move: "dolly", long: 3 }, { move: "crane", long: 5 }, { move: "pan", long: 3 }]);
  const [at, setAt] = useState(0);
  const reel = useRef({ at: 0, t: 0, through: false });
  const whole = shots.reduce((sum, shot) => sum + shot.long, 0);
  const cut = (i: number, through = false) => {
    reel.current = { at: i, t: 0, through };
    setAt(i);
  };
  const change = (next: Partial<Shot>) => {
    setShots((all) => all.map((shot, i) => (i === at ? { ...shot, ...next } : shot)));
    cut(at);
  };
  const aim = (delta: number): Pose => {
    const r = reel.current;
    const shot = shots[r.at] ?? { move: "side", long: 4 };
    r.t = reduced ? 0.5 : Math.min(1, r.t + delta / shot.long);
    const before = shots.slice(0, r.at).reduce((sum, one) => sum + one.long, 0);
    if (needle.current) needle.current.style.left = `${((before + r.t * shot.long) / whole) * 100}%`;
    if (r.t >= 1 && r.through && r.at < shots.length - 1) cut(r.at + 1, true);
    return posed(shot.move, soft(r.t));
  };
  useTour(host, [[500, () => cut(0, true)]], 0.35);
  const now = shots[at];
  return (
    <div ref={host} data-part="demo" id="demo">
      <div className="relative aspect-[2.39/1] overflow-hidden bg-[#000] max-sm:aspect-[4/3]"><Screen aim={aim} /></div>
      <div role="group" aria-label="Les plans du film" className="relative mt-4 flex h-22 gap-1">
        {shots.map((shot, i) => (
          <button key={i} type="button" aria-pressed={i === at} onClick={() => cut(i)} style={{ flexGrow: shot.long }} className={join(RING, "relative min-w-0 basis-0 cursor-pointer overflow-hidden rounded-(--press) border text-start transition-[flex-grow,background-color] duration-300 motion-reduce:transition-none", i === at ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) bg-(--card)")}>
            {/* La vitesse de la caméra pendant le plan : elle part doucement, elle arrive doucement. */}
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 bottom-0 h-12 w-full fill-current opacity-20"><path d="M0 40C22 40 30 4 50 4S78 40 100 40Z" /></svg>
            <span className="relative block truncate px-3 pt-2 font-semibold max-sm:px-2">{MOVES.find(([key]) => key === shot.move)?.[1]}</span>
            <span className="relative block px-3 tabular-nums max-sm:px-2">{shot.long}&nbsp;s</span>
          </button>
        ))}
        <span ref={needle} aria-hidden className="pointer-events-none absolute -inset-y-1.5 left-0 w-0.5 bg-(--ink)"><span className="absolute -top-1 -left-[5px] size-3 rotate-45 bg-(--ink)" /></span>
      </div>
      {now && (
        <div className="mt-5 grid items-center gap-x-10 gap-y-4 lg:grid-cols-[auto_1fr_auto]">
          <Choice label="Mouvement du plan choisi" options={MOVES.map(([key, name]) => [key, name] as const)} value={now.move} onChange={(move) => change({ move })} />
          <Dial label="Durée du plan" shown={`${now.long} secondes`} value={now.long} min={2} max={8} onChange={(long) => change({ long })} />
          <p className="flex items-center gap-5"><Act onClick={() => cut(0, true)}>Tout jouer</Act><span aria-live="polite" className="tabular-nums">{whole}&nbsp;s de film, {price(whole)}</span></p>
        </div>
      )}
    </div>
  );
}

/** Une femme attend sous un réverbère. L'objectif ne change qu'une chose : ce que le cadre laisse entrer. */
function Lens() {
  const [f, setF] = useState(35);
  const angle = (2 * Math.atan(36 / (2 * f)) * 180) / Math.PI;
  const wide = 640 * (18 / f);
  const half = Math.tan((angle * Math.PI) / 360);
  const [cx, cy] = [344, 262 - 74 * Math.min(1, Math.max(0, (f - 18) / 70))];
  const say = f < 28 ? "Tout le quai entre dans le cadre, et la femme y est petite." : f < 45 ? "À peu près ce que l’on voit en s’arrêtant un instant." : f < 80 ? "Le décor s’efface, on commence à lire un visage." : "Il ne reste qu’elle, et ce qu’elle attend.";
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-10 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
      <div className="overflow-hidden bg-[#160307]">
        <svg viewBox={`${(cx - wide / 2).toFixed(1)} ${(cy - wide / 3.4).toFixed(1)} ${wide.toFixed(1)} ${(wide / 1.7).toFixed(1)}`} role="img" aria-label={`Le cadre à ${f} millimètres`} className="block aspect-[1.7/1] w-full">
          <rect x="-200" y="-200" width="1100" height="900" fill="#451019" />
          <circle cx="196" cy="126" r="34" fill="#ffd9a3" />
          <path d="M-100 300V214h52v-30l38-26 38 26v56h40v-96h70v96h36v-64l44-30 44 30v64h40v-120h64v120h52v-70h90v70h60v60z" fill="#2a070e" />
          <path d="M0 226h12v16H0zM112 196h12v16h-12zM140 196h12v16h-12zM296 218h12v16h-12zM430 168h12v16h-12zM458 196h12v16h-12z" fill="#ffcf8a" />
          <path d="M-200 300H900V700H-200z" fill="#1c0409" />
          <path d="M392 300V120q0-22 22-22h10" fill="none" stroke="#0e0204" strokeWidth="6" />
          <path d="M412 98h28l-6 16h-16z" fill="#0e0204" />
          <path d="M418 114h16L520 330H326z" fill="#ffcf8a" opacity="0.16" />
          <ellipse cx="350" cy="332" rx="46" ry="7" fill="#0b0103" />
          <path d="M350 206c-18 0-26 14-29 40l-9 78h76l-9-78c-3-26-11-40-29-40z" fill="#8c1c28" />
          <path d="M338 214h24l-4 24h-16z" fill="#f2c39d" />
          <ellipse cx="350" cy="190" rx="15" ry="18" fill="#f2c39d" />
          <path d="M334 188c-2-22 34-24 33 0 5 16 2 26-3 30 3-18-2-28-8-33-8 5-16 5-20 4-2 10-1 20 1 29-6-6-7-18-3-30z" fill="#3a120c" />
          <path d="M318 178q32-14 64 0-6-3-14-4 0-20-18-20t-18 20q-8 1-14 4z" fill="#0e0204" />
          <path d="M343 192h5M354 192h5" stroke="#3a120c" strokeWidth="1.6" strokeLinecap="round" /><path d="M347 201q4 2 8 0" stroke="#a83232" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M324 322v10h14l4-10zM376 322v10h-14l-4-10z" fill="#0b0103" />
        </svg>
      </div>
      <div>
        <Title>Choisissez l’objectif, pas le zoom</Title>
        <Lead className="mt-5">{say}</Lead>
        <svg viewBox="0 0 220 110" aria-hidden className="mt-6 w-full max-w-72">
          <path d={`M110 100L${(110 - 92 * half).toFixed(1)} 8H${(110 + 92 * half).toFixed(1)}Z`} fill="var(--tint)" opacity="0.28" stroke="var(--tint)" />
          <path d="M98 98h24v10H98z" fill="var(--ink)" /><circle cx="110" cy="42" r="6" fill="var(--tint)" />
        </svg>
        <Dial className="mt-4" label="Longueur focale" shown={`${f}\u00a0mm, soit ${Math.round(angle)} degrés`} value={f} min={18} max={135} onChange={setF} />
        <p className="mt-2 text-(--soft)">L’angle est celui d’un capteur de 36&nbsp;mm de large&nbsp;: deux fois l’arc tangente de 36 sur deux fois la focale.</p>
      </div>
    </Part>
  );
}

const Board = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 320 180" aria-hidden className="w-full bg-[#1c0409] fill-none stroke-(--tint) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;

export function TravellingPage() {
  const drift: RefObject<number> = useRef(0);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-2"><path d="M2 20h20M4 16h16M7 16V8h7v8M14 10l5-2.5v7L14 12" strokeLinejoin="round" /><circle cx="7" cy="18" r="1" /><circle cx="17" cy="18" r="1" /></svg>;
  const glide = (delta: number): Pose => {
    drift.current += delta;
    return [Math.sin(drift.current * 0.11) * 3.2, 1.7 + Math.sin(drift.current * 0.07) * 0.25, 0, 0];
  };
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Travelling" mark={mark} links={[["Le banc de montage", "#demo"], ["Sur le plateau", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Écrire un plan", "#debut"]} />
      <main>
        <section data-part="hero" className="relative flex min-h-[min(100svh,60rem)] flex-col justify-end overflow-hidden px-5 pt-28 pb-10 sm:px-8 lg:px-12">
          <Screen aim={glide} drape />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(#0000,rgb(22_3_7/0.9))]" />
          <div className="relative mx-auto grid w-full max-w-(--wide) items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <h1 className="font-(family-name:--display) text-[clamp(3.75rem,9.4vw,9rem)] leading-[0.84] font-(--title-weight)">Dites le plan, la caméra part</h1>
            <div className="lg:pb-2"><p className="text-[1.25rem] leading-snug">«&nbsp;Un lac au couchant, vu d’un train qui longe la rive.&nbsp;» Travelling tourne ce que vous décrivez, et garde le même lieu d’un plan à l’autre.</p><p className="mt-5 flex flex-wrap gap-3"><Go href="#debut">Écrire un plan</Go><Go kind="line" href="#demo">Aller au montage</Go></p></div>
          </div>
        </section>
        <Part name="extra"><Title className="mb-8">Quatre mouvements, un seul lac</Title><Bench /></Part>
        <Lens />
        <Strip
          title="Sur le plateau"
          items={[
            { title: "Le même visage au plan suivant", text: "Montrez un personnage une fois. Il garde son nez, sa veste et son âge jusqu’au générique.", figure: <Board>{[60, 160, 260].map((x) => <g key={x}><circle cx={x} cy="74" r="22" /><path d={`M${x - 34} 140q0-38 34-38t34 38M${x - 22} 66q22-22 44 0`} /></g>)}</Board> },
            { title: "Le découpage avant l’image", text: "Un plan se lit d’abord en croquis. On jette dix idées au crayon avant d’en tourner une.", figure: <Board>{[[20, 20], [116, 20], [212, 20], [20, 98], [116, 98], [212, 98]].map(([x = 0, y = 0], i) => <g key={i}><path d={`M${x} ${y}h84v60h-84z`} />{i % 3 === 0 ? <path d={`M${x + 8} ${y + 46}l22-26 18 18 12-12 16 20`} /> : i % 3 === 1 ? <circle cx={x + 42} cy={y + 30} r="16" /> : <path d={`M${x + 14} ${y + 44}h56M${x + 30} ${y + 44}V${y + 18}h24v26`} />}</g>)}</Board> },
            { title: "Retoucher un seul détail", text: "Entourez la lampe, dites «\u00a0éteinte\u00a0». Le reste du plan ne tremble pas.", figure: <Board><path d="M70 150h180M96 150V96h128v54" /><path d="M150 96V60h20v36M142 60l8-28h20l8 28z" /><path d="M118 46c10-34 76-38 86-6s-20 62-50 58-46-20-36-52z" strokeDasharray="5 7" /></Board> },
            { title: "Le son tombe juste", text: "Une porte claque à l’image, elle claque à l’oreille. Trois ambiances proposées, aucune imposée.", figure: <Board><path d={Array.from({ length: 34 }, (_, i) => `M${16 + i * 8.8} ${(90 - 8 - 62 * Math.exp(-(((i - 20) / 3) ** 2)) - 8 * Math.abs(Math.sin(i * 1.7))).toFixed(1)}V${(90 + 8 + 62 * Math.exp(-(((i - 20) / 3) ** 2)) + 8 * Math.abs(Math.sin(i * 1.7))).toFixed(1)}`).join("")} /></Board> },
          ]}
        />
        <ProofBand tone="card" names={["Ciné-club du Port", "Studio Paravent", "Les Films Tardifs", "École Lumignon", "Théâtre Ambulant", "Agence Rideau"]} note="Équipes d’exemple&nbsp;: aucune n’existe." />
        <PlanCards
          title="Le prix d’une bobine"
          best={1}
          plans={[
            { name: "Bout d’essai", price: "0\u00a0€", per: "pour toujours", text: "Pour savoir si l’idée tient debout.", points: ["Trente secondes par mois", "Les quatre mouvements", "Une petite marque dans le coin"], act: "Faire un essai" },
            { name: "Court métrage", price: "24\u00a0€", per: "par mois", text: "Pour un film que l’on montre.", points: ["Quatre minutes par mois", "Personnages qui se ressemblent", "Image en 4K, sans marque"], act: "Tourner un court" },
            { name: "Long métrage", price: "0,12\u00a0€", per: "la seconde", text: "Pour un studio et ses journées pleines.", points: ["Aucune limite de durée", "Plusieurs montages de front", "Vos décors, gardés à part"], act: "Ouvrir un plateau" },
          ]}
        />
        <FaqSplit
          tone="card"
          title="Avant le premier clap"
          items={[
            ["Puis-je filmer quelqu’un qui existe\u00a0?", "Seulement vous, ou une personne qui a donné son accord dans l’application. Les visages connus sont refusés, même pour rire."],
            ["Saura-t-on que le film est généré\u00a0?", "Oui. Le fichier porte une mention lisible par les lecteurs vidéo, et elle résiste au montage."],
            ["À qui appartient le film\u00a0?", "À vous, dès l’export. Vous pouvez le projeter, le vendre ou le jeter."],
            ["Combien de temps pour un plan\u00a0?", "Une à deux minutes pour cinq secondes, dans ce scénario imaginaire. Le croquis, lui, arrive tout de suite."],
          ]}
        />
        <EndPoster title="Silence, on tourne" act={["Écrire un plan", "#haut"]} tone="tint" />
      </main>
      <FootLine name="Travelling" mark={mark} links={[["Le banc de montage", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Travelling, ses clients et ses prix sont imaginaires. Le lac n’est pas une vidéo&nbsp;: il est calculé en direct, et c’est la même caméra qui le parcourt dans les quatre plans." />
    </div>
  );
}
