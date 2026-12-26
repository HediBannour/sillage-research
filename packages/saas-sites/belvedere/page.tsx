"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndPoster, FootGiant } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Tabs } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavRail, RAILED, type Way } from "../kit/nav";
import { Dial, Lead, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LINKS: readonly Way[] = [["La vue", "#demo"], ["Ce qu’on y voit", "#fonctions"], ["Table d’orientation", "#horizon"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]];
/** La page s'ouvre au couchant. Les trois autres heures partent de ce réglage et n'en changent que les couleurs. */
const LOOK: Look = {
  paper: "#2b1a33",
  card: "#3a2443",
  ink: "#ffe9d6",
  soft: "#d3b4bd",
  line: "#5a3f62",
  tint: "#ff9d6c",
  onTint: "#2b1320",
  display: "'Syne Variable', 'Trebuchet MS', sans-serif",
  text: "'Instrument Sans Variable', 'Segoe UI', sans-serif",
  dark: true,
  round: 16,
  press: 10,
  weight: 700,
  track: -0.035,
  lead: 1.02,
  size: 3.5,
};

// --- Les espaces -----------------------------------------------------------
type Kind = "pie" | "bars" | "plan" | "road" | "curve" | "sky" | "lines";
interface Leaf {
  name: string;
  text: string;
  kind: Kind;
}
interface Space {
  name: string;
  hour: string;
  look: Look;
  tabs: readonly [Leaf, Leaf, Leaf];
  /** Le ciel en haut, à l'horizon, les crêtes au loin, au premier plan, l'astre. Puis sa place, les étoiles, la brume. */
  sky: readonly [string, string, string, string, string];
  place: readonly [number, number, number, number];
}
const SPACES: readonly [Space, ...Space[]] = [
  {
    name: "Voyage",
    hour: "au couchant",
    look: LOOK,
    sky: ["#2f1d45", "#e67f62", "#9a5272", "#1f1129", "#ffc08a"],
    place: [0.86, 0.65, 0.35, 0.55],
    tabs: [
      { name: "Train de nuit pour Vienne", text: "Départ à 19\u00a0h\u00a012. Couchette du haut, côté montagne. Le wagon-bar ferme quand le barman a sommeil.", kind: "road" },
      { name: "Météo du col", text: "Sec jusqu’à jeudi, puis on verra. C’est exactement ce que dit le bulletin.", kind: "curve" },
      { name: "Chambre sur la place", text: "Deux nuits, une fenêtre, une fontaine. L’hôte précise que la fontaine ne s’arrête pas.", kind: "plan" },
    ],
  },
  {
    name: "Lecture",
    hour: "la nuit",
    look: { ...LOOK, paper: "#0e1a2b", card: "#17263b", ink: "#e7effa", soft: "#a5b6cc", line: "#2c3f59", tint: "#f3d98b", onTint: "#14202f" },
    sky: ["#070e1d", "#28456f", "#263f64", "#070c17", "#f8efd4"],
    place: [0.115, 0.76, 1, 0.5],
    tabs: [
      { name: "Feuilleton, chapitre 12", text: "Elle ouvrit la porte, et ce n’était pas la bonne. Il y avait derrière un second couloir, plus long que la maison.", kind: "lines" },
      { name: "Dictionnaire\u00a0: belvédère", text: "De l’italien bel vedere, belle vue. Pavillon ou terrasse, en un lieu élevé, d’où l’on voit loin.", kind: "lines" },
      { name: "Le ciel ce soir", text: "La Grande Ourse au nord, la casserole penchée. Prolongez cinq fois son bord\u00a0: c’est l’étoile Polaire.", kind: "sky" },
    ],
  },
  {
    name: "Maison",
    hour: "à l’aube",
    look: { ...LOOK, paper: "#fdeee6", card: "#fff8f3", ink: "#3c1c2e", soft: "#76505c", line: "#efcfc2", tint: "#b0384f", onTint: "#ffffff", dark: false },
    sky: ["#f5cdc6", "#fff0dc", "#eebfb8", "#6a3c4e", "#fffaf0"],
    place: [0.18, 0.63, 0, 1],
    tabs: [
      { name: "Tarte aux quetsches", text: "Pâte sablée, huit cents grammes de quetsches, la peau vers le bas. Quarante minutes, pas une de plus.", kind: "pie" },
      { name: "Horaires de la piscine", text: "Mardi et jeudi jusqu’à 21\u00a0h. Fermée le jour où vous avez pensé au maillot.", kind: "bars" },
      { name: "Changer un joint", text: "Coupez l’eau. Non, l’autre vanne. Dévissez la tête, gardez l’ancien joint\u00a0: il servira de modèle.", kind: "plan" },
    ],
  },
  {
    name: "Travail",
    hour: "en plein midi",
    look: { ...LOOK, paper: "#e9f3fb", card: "#ffffff", ink: "#0e2a47", soft: "#45617f", line: "#c4dbec", tint: "#1f5fa8", onTint: "#ffffff", dark: false },
    sky: ["#9fcdf0", "#eaf6fd", "#b1d2e6", "#1e4f58", "#ffffff"],
    place: [0.86, 0.955, 0, 0.35],
    tabs: [
      { name: "Budget du trimestre", text: "Le port a doublé. Les autres lignes s’excusent. Total à valider avant vendredi, dix-sept heures.", kind: "bars" },
      { name: "Plan du stand", text: "Neuf mètres carrés, un angle, pas de prise au sol. Prévoir une rallonge et de l’optimisme.", kind: "plan" },
      { name: "Appel d’offres, lot 4", text: "Quarante pages, dont trente-huit de définitions. La question utile est page 31.", kind: "lines" },
    ],
  },
];

// --- Le paysage ------------------------------------------------------------
const VISTA = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime;
uniform vec3 uTop, uLow, uFar, uNear, uSun, uDisc, uStar;
uniform vec4 uPlace;
out vec4 color;
float hash(float n) { n = fract(n * .1031); n *= n + 33.33; n *= n + n; return fract(n); }
float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wave(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }
float haze(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
// Des arêtes vives au loin, des collines au premier plan.
float crest(float x, float seed, bool sharp) {
  float sum = 0., part = .52, keep = 1.;
  for (int i = 0; i < 6; i++) {
    float n = wave(x + seed);
    if (sharp) { n = 1. - abs(n * 2. - 1.); sum += part * n * keep; keep = mix(.55, 1., n); } else sum += part * n;
    x = x * 2.05 + 4.3; part *= .475;
  }
  return sum;
}
void main() {
  // Sur un téléphone, la page est bien plus haute que la vue : le paysage reste en haut, l'astre descend
  // sous le texte, dans l'espace laissé pour lui, et la forêt continue dessous.
  bool small = uRes.x < 768.;
  float unit = small ? clamp(uRes.x * 2.5, 940., 1080.) : uRes.y;
  vec2 star = small ? vec2(mix(.5, uStar.x, .8), .5 + .22 * uStar.y) : uStar.xy;
  // Sur une tablette, la lune s'écarte des phrases.
  if (!small && star.x < .15) star.x = min(star.x, .5 - 352. / uRes.x);
  star.y -= uStar.z;
  vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1. - (uRes.y - gl_FragCoord.y) / unit);
  // L'astre et les nuages gardent leurs proportions ; les crêtes, elles, se resserrent.
  vec2 q = vec2((uv.x - .5) * uRes.x / unit, uv.y);
  float zoom = max(uRes.x / unit, .62);
  vec2 p = vec2((uv.x - .5) * zoom, uv.y);
  float sun = (uPlace.x - .5) * zoom * (small ? .8 : 1.);
  float side = abs(p.x) / zoom * 2., left = 1.;
  vec3 sum = vec3(0);
  // Sept plans, du premier au dernier : on s'arrête dès qu'un plan cache tout ce qui est derrière lui.
  for (int i = 6; i >= 0; i--) {
    float t = float(i) / 6., seed = float(i) * 17.3 + 4., wide = mix(1.7, 3.6, t);
    float x = p.x + (uPointer.x - .5) * .05 * t * t;
    float base = mix(.5, .085, pow(t, .78)) + side * side * mix(.17, .12, t), tall = mix(.3, .1, pow(t, .6));
    if (uv.y > base + tall * .55 + .045) continue;
    float top = base + tall * (crest(x * wide, seed, i < 4) - .5);
    if (i > 4) {
      float row = x * mix(52., 30., t - .66), tree = fract(row) - .5, grown = hash(floor(row) + float(i) * 7.);
      top += max(0., 1. - abs(tree) * 2.3) * (.012 + .03 * grown) * step(.16, grown);
    }
    float edge = smoothstep(-1.2, 1.2, (top - uv.y) * unit);
    if (edge <= 0.) continue;
    vec3 rock = mix(uFar, uNear, pow(t, 1.15));
    // Les arêtes descendent de biais : une face prend la couleur de l'astre, l'autre garde l'ombre.
    float turn = clamp((sun - p.x) * 7., -1., 1.), lean = x + (top - uv.y) * .5 * turn;
    float slope = crest((lean + .005) * wide, seed, i < 4) - crest((lean - .005) * wide, seed, i < 4);
    float lit = clamp(-slope * turn * 9., -1., 1.) * (1. - t) * smoothstep(top - .2, top - .005, uv.y);
    rock = mix(rock, lit > 0. ? uSun : uNear, abs(lit) * (lit > 0. ? .3 : .22));
    // La brume dort au pied de chacun.
    float fog = (1. - smoothstep(top - .2, top - .03, uv.y)) * uPlace.w * (1. - t * .75);
    rock = mix(rock, mix(uFar, uLow, .72), fog * (.62 + .25 * haze(vec2(x * 4. + uTime * .03, uv.y * 13. + float(i)))));
    sum += rock * edge * left;
    left *= 1. - edge;
    if (left < .01) break;
  }
  vec3 c = vec3(0);
  if (left > .01) {
    c = mix(uLow, uTop, smoothstep(.42, .92, uv.y));
    float far = length(vec2((uv.x - star.x) * uRes.x / unit, uv.y - star.y));
    float veil = haze(vec2(q.x * 2.2 + uTime * .012, uv.y * 17.)) * .6 + haze(vec2(q.x * 5. - uTime * .02, uv.y * 41.)) * .4;
    float band = smoothstep(.5, .85, veil) * smoothstep(.5, .7, uv.y) * (1. - smoothstep(.8, 1.04, uv.y));
    c = mix(c, mix(uLow, uSun, .45), band * .34);
    c = mix(c, uDisc, (.62 - uPlace.z * .28) * exp(-far * 5.) * (1. - band * .4));
    c = mix(c, uDisc, 1. - smoothstep(.0445, .0465, far));
    // Les étoiles : une case sur vingt en porte une, et elle respire.
    vec2 cell = q * 95.;
    float luck = hash2(floor(cell));
    float spark = step(.952, luck) * (1. - smoothstep(0., .34, length(fract(cell) - .5 - (vec2(hash(luck * 910.), hash(luck * 370.)) - .5) * .5)));
    c += spark * uPlace.z * (.55 + .45 * sin(uTime * (1. + luck * 2.) + luck * 60.)) * smoothstep(.55, .85, uv.y) * smoothstep(.05, .075, far);
  }
  color = vec4(sum + c * left + (hash2(gl_FragCoord.xy) - .5) / 110., 1.);
}`;
const light = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);
function Vista({ space }: { space: Space }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef<number[] | null>(null);
  const turn = useRef({ from: space, to: space, t: 1 });
  const reduced = useReducedMotion(host);
  useShader(host, VISTA, ({ gl, uniform, delta }) => {
    const goal = [...space.sky.flatMap(light), ...space.place];
    const old = (now.current ??= goal);
    // Le jour tourne en une seconde et demie. En mouvement réduit, il est déjà tourné.
    const ease = reduced ? 1 : 1 - Math.exp(-delta * 2.6);
    now.current = old.map((value, i) => value + ((goal[i] ?? 0) - value) * ease);
    ["uTop", "uLow", "uFar", "uNear", "uSun"].forEach((name, i) => gl.uniform3fv(uniform(name), (now.current ?? goal).slice(i * 3, i * 3 + 3)));
    gl.uniform4fv(uniform("uPlace"), now.current.slice(15, 19));
    // Un astre ne glisse pas dans le ciel : l'un se couche derrière les crêtes, l'autre se lève.
    let { from, to, t } = turn.current;
    if (to !== space) [from, to, t] = t < 0.5 ? [from, space, t] : [to, space, 1 - t];
    t = reduced ? 1 : Math.min(1, t + delta / 1.7);
    turn.current = { from, to, t };
    const { sky, place } = t < 0.5 ? from : to;
    gl.uniform3fv(uniform("uDisc"), light(sky[4]));
    gl.uniform3f(uniform("uStar"), place[0], place[1], 0.8 * (1 - Math.abs(2 * t - 1)) ** 2);
  }, 1);
  return <div ref={host} aria-hidden style={{ background: `linear-gradient(${space.sky[0]}, ${space.sky[1]} 55%, ${space.sky[3]})` }} className="absolute inset-0" />;
}

/** La rambarde et la longue-vue : on est sur la terrasse, le paysage est de l'autre côté. */
const Railing = ({ tone }: { tone: string }) => (
  <svg viewBox="0 0 1600 190" preserveAspectRatio="xMidYMax slice" aria-hidden style={{ color: tone }} className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full fill-none stroke-current">
    <path d="M0 74h1600M0 88h1600M0 168h1600" strokeWidth="6" />
    {Array.from({ length: 50 }, (_, i) => <path key={i} strokeWidth="4" d={`M${i * 32 + 8} 88v80M${i * 32 + 8} 112c-9 6-9 26 0 32c9-6 9-26 0-32`} />)}
    <g className="fill-current stroke-none max-md:translate-x-[-280px]">
      <path d="M1196 190l8-72h22l8 72zM1206 118V84h18v34z" />
      <path d="M1158 22l82-14 6 34-82 16c-10 0-16-32-6-36zM1240 4l22-4 10 48-22 4zM1190 56h50l-10 30h-30z" />
      <path d="M1148 20l12-2 6 40-12 2z" />
    </g>
  </svg>
);

/** Ce que montre un onglet : un dessin par genre de page, dans les couleurs de l'heure. */
function Picture({ kind }: { kind: Kind }) {
  const bars = [52, 88, 40, 116, 70, 96];
  return (
    <svg viewBox="0 0 360 150" aria-hidden className="w-full rounded-[10px] bg-(--paper) fill-none stroke-(--ink) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
      {kind === "pie" && <><circle cx="180" cy="75" r="62" className="fill-(--card)" />{[[0, 1], [22, 6], [44, 11]].flatMap(([r = 0, many = 1]) => Array.from({ length: many }, (_, i) => <ellipse key={`${r}-${i}`} cx={180 + r * Math.cos((i / many) * 6.283)} cy={75 + r * Math.sin((i / many) * 6.283)} rx="10" ry="6.5" transform={`rotate(${(i / many) * 360 + 90} ${180 + r * Math.cos((i / many) * 6.283)} ${75 + r * Math.sin((i / many) * 6.283)})`} className="fill-(--tint)" />))}</>}
      {kind === "bars" && <>{bars.map((h, i) => <rect key={i} x={40 + i * 48} y={134 - h} width="32" height={h} className={i === 3 ? "fill-(--tint)" : "fill-(--line)"} />)}<path d="M26 134h310" /></>}
      {kind === "plan" && <><path d="M60 24h240v102H60zM60 76h84M144 24v30M208 126V88h92" /><path d="M144 54a30 30 0 0130 30" className="stroke-(--tint)" /><rect x="228" y="38" width="52" height="28" className="fill-(--tint) stroke-(--tint)" /></>}
      {kind === "road" && <><path d="M30 118c40-60 80 6 120-40s60-60 100-30 40 20 80-20" className="stroke-(--tint) stroke-[4]" />{[[30, 118], [150, 78], [250, 48], [330, 28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" className="fill-(--paper)" />)}<path d="M20 138l34-22 26 14 40-30 34 24 50-34 44 30 40-18 50 26" className="stroke-(--line)" /></>}
      {kind === "curve" && <><path d="M26 128h310" className="stroke-(--line)" /><path d="M30 104c40-8 52-50 92-46s44 26 82 10 40-44 126-26" className="stroke-(--tint) stroke-[4]" /><path d="M262 78l-8 16M284 78l-8 16M306 78l-8 16M273 98l-8 16M295 98l-8 16" /></>}
      {/* La Grande Ourse à sa vraie forme, le nord à droite : du bord de la casserole, cinq fois sa hauteur mènent à la Polaire. */}
      {kind === "sky" && <><path d="M90 10l27 31 5 23 5 27-16 12 13 34 26 1-23-47" className="stroke-(--line)" /><path d="M150 138l138-6" className="[stroke-dasharray:2_9]" />{[[90, 10], [117, 41], [122, 64], [127, 91], [111, 103], [124, 137], [150, 138]].map(([x = 0, y = 0]) => <path key={x} d={`M${x} ${y - 6}v12M${x - 6} ${y}h12`} className="stroke-[3]" />)}<path d="M288 118v28M274 132h28" className="stroke-(--tint) stroke-[4]" /></>}
      {kind === "lines" && <><path d="M96 34h218M96 56h232M96 78h196M34 100h290M34 122h180" className="stroke-(--line) stroke-[7]" /><path d="M36 82V32h42M36 56h28" className="stroke-(--tint) stroke-[9]" /></>}
    </svg>
  );
}

const NUDGES: Record<string, number | undefined> = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 };
function Browser({ at, byHand, onSpace }: { at: number; byHand: boolean; onSpace: (at: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<readonly [number, number]>([0, 1]);
  const [pane, setPane] = useState(0);
  const [split, setSplit] = useState(false);
  const [cut, setCut] = useState(52);
  const space = SPACES[at] ?? SPACES[0];
  const show = (tab: number) => setOpen(!split || pane === 0 ? [tab, open[1] === tab ? open[0] : open[1]] : [open[0] === tab ? open[1] : open[0], tab]);
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = view.current?.getBoundingClientRect();
    if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const part = innerWidth < 768 ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width;
    setCut(Math.round(Math.min(75, Math.max(25, part * 100))));
  };
  const nudge = (event: KeyboardEvent) => {
    const step = NUDGES[event.key];
    if (!step) return;
    event.preventDefault();
    setCut(Math.min(75, Math.max(25, cut + step)));
  };
  // Un espace choisi plus haut, hors de ce cadre, arrête aussi la démonstration.
  useTour(host, byHand ? [] : [[2600, () => onSpace(1)], [2600, () => onSpace(2)], [2400, () => onSpace(3)], [1600, () => setSplit(true)], [1200, () => setCut(64)], [1500, () => setCut(42)], [1800, () => onSpace(0)]], 0.4);

  return (
    <div ref={host} id="demo" data-part="demo" className="relative mx-auto grid max-w-[66rem] scroll-mt-20 gap-2.5 rounded-[20px] border border-(--ink)/20 bg-(--paper)/84 p-2.5 text-start shadow-[0_60px_90px_-40px_rgb(0_0_0/0.65)] md:grid-cols-[14.5rem_1fr]">
      <div className="flex min-w-0 flex-col gap-1.5 p-1.5">
        <p className="px-2 font-(family-name:--display) text-[1.375rem] font-[700] tracking-[-0.03em]">{space.name}</p>
        <ul className="grid gap-1" aria-label={`Onglets de ${space.name}`}>
          {space.tabs.map(({ name }, i) => {
            const on = open[0] === i || (split && open[1] === i);
            return <li key={name}><button type="button" aria-pressed={on} onClick={() => show(i)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-(--press) px-2.5 text-start text-[0.9375rem] leading-tight", on ? "bg-(--card) font-semibold" : "hover:bg-(--card)/55")}><span aria-hidden className={join("size-2.5 shrink-0 rounded-full border-2 border-(--tint)", on && "bg-(--tint)")} />{name}</button></li>;
          })}
        </ul>
        <button type="button" onClick={() => setSplit(!split)} className={join(RING, "mt-1 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border border-(--ink)/25 px-2.5 text-[0.9375rem] hover:border-(--ink) md:mt-auto")}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-2"><rect x="3" y="4" width="18" height="16" rx="3" /><path d={split ? "M12 4v16" : "M16 9l3 3-3 3M8 9l-3 3 3 3"} /></svg>
          {split ? "Rassembler la vue" : "Couper la vue en deux"}
        </button>
      </div>
      <div ref={view} style={{ "--cut": split ? `${cut}%` : "100%" } as CSSProperties} className="relative flex h-[22rem] min-w-0 overflow-hidden rounded-[13px] max-md:flex-col md:h-[25rem]">
        {(split ? open : [open[0]]).map((tab, i) => {
          const leaf = space.tabs[tab] ?? space.tabs[0];
          return (
            <article key={i} onPointerDown={() => setPane(i)} className={join("@container min-h-0 min-w-0 shrink-0 overflow-hidden bg-(--card) p-5 md:p-7", i ? "flex-1" : "h-(--cut) md:h-full md:w-(--cut)")}>
              {/* Large, le dessin et le texte se partagent la page ; étroite, l'un passe sous l'autre. */}
              <div className={join("grid gap-x-8 gap-y-5 @[38rem]:h-full @[38rem]:grid-cols-[1.7fr_1fr] @[38rem]:items-center", split && "max-md:grid-cols-[7rem_1fr] max-md:gap-x-4")}>
                <Picture kind={leaf.kind} />
                <div>
                  <h2 className="font-(family-name:--display) text-[clamp(1.25rem,5.2cqw,1.875rem)] leading-[1.08] font-[700] tracking-[-0.03em]">{leaf.name}</h2>
                  <p className="mt-2.5 max-w-[34em] leading-relaxed text-(--soft)">{leaf.text}</p>
                </div>
              </div>
            </article>
          );
        })}
        {split && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Partage de la vue"
            aria-valuenow={cut}
            aria-valuemin={25}
            aria-valuemax={75}
            onKeyDown={nudge}
            onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
            onPointerMove={drag}
            className={join(RING, "absolute z-10 grid touch-none place-items-center max-md:inset-x-0 max-md:top-(--cut) max-md:h-11 max-md:-translate-y-1/2 max-md:cursor-row-resize md:inset-y-0 md:left-(--cut) md:w-11 md:-translate-x-1/2 md:cursor-col-resize")}
          >
            <span aria-hidden className="absolute bg-(--paper) max-md:inset-x-0 max-md:h-2 md:inset-y-0 md:w-2" />
            <span aria-hidden className="relative rounded-full bg-(--tint) max-md:h-1.5 max-md:w-12 md:h-12 md:w-1.5" />
          </div>
        )}
      </div>
    </div>
  );
}

// --- La table d'orientation ------------------------------------------------
/** Quarante-six onglets d'exemple : à qui, et ouverts depuis combien de jours. Beaucoup de récents, quelques fossiles. */
const OPENED = Array.from({ length: 46 }, (_, i) => {
  const luck = Math.abs(Math.sin((i + 1) * 78.233) * 43758.5453) % 1;
  return { space: i % 4, turn: ((Math.floor(i / 4) + 0.5 + (luck - 0.5) * 0.5) / 12) * 0.9 + 0.05, days: Math.min(60, -Math.log(1 - luck * 0.985) * 14) };
});
const reach = (days: number) => 96 + Math.sqrt(days / 60) * 372;
const ray = (turn: number, r: number) => [500 - Math.cos(turn * Math.PI) * r, 500 - Math.sin(turn * Math.PI) * r] as const;
const arc = (r: number) => `M${500 - r} 500A${r} ${r} 0 01${500 + r} 500`;
function Orientation() {
  const [limit, setLimit] = useState(12);
  const kept = OPENED.filter(({ days }) => days <= limit);
  return (
    <section id="horizon" data-part="extra" className="scroll-mt-0 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[1.15fr_1fr]">
          <Title>Ce que vous n’ouvrez plus s’éloigne</Title>
          <Lead>Sur la table d’orientation, vous êtes au centre. Chaque trait est un onglet, d’autant plus long que vous l’avez oublié. Passé la limite, il disparaît derrière la crête.</Lead>
        </div>
        <svg viewBox="0 0 1000 544" role="img" aria-label={`${kept.length} ${kept.length > 1 ? "onglets" : "onglet"} en vue sur ${OPENED.length}.`} className="mx-auto mt-12 block w-full max-w-[62rem] max-sm:-mx-5 max-sm:w-[calc(100%+2.5rem)]">
          <path d={`${arc(494)}z`} className="fill-(--paper) stroke-(--ink) stroke-2" />
          <path d={`${arc(reach(limit))}z`} className="fill-(--tint)/16 stroke-(--tint) stroke-[3]" />
          {([[1, "hier", 1], [7, "une semaine", -1], [30, "un mois", 1]] as const).map(([days, label, side]) => (
            <g key={label}><path d={arc(reach(days))} className="fill-none stroke-(--ink)/35 [stroke-dasharray:2_7]" /><text x={500 + side * reach(days)} y="532" textAnchor="middle" className="fill-(--soft) text-[18px] max-sm:text-[32px]">{label}</text></g>
          ))}
          {OPENED.map(({ space, turn, days }, i) => {
            const on = days <= limit;
            const angle = (space + turn) / 4;
            const [[ax, ay], [bx, by]] = [ray(angle, 64), ray(angle, reach(days))];
            return (
              <g key={i} className={join("transition-opacity duration-300 motion-reduce:transition-none", !on && "opacity-45")}>
                <path d={`M${ax} ${ay}L${bx} ${by}`} className={join("stroke-(--ink)", on ? "stroke-[1.6]" : "stroke-1 [stroke-dasharray:3_6]")} />
                <circle cx={bx} cy={by} r="6.5" className={join("stroke-(--ink) stroke-2", on ? "fill-(--tint)" : "fill-(--paper)")} />
              </g>
            );
          })}
          {[1, 2, 3].map((n) => { const [[ax, ay], [bx, by]] = [ray(n / 4, 40), ray(n / 4, 494)]; return <path key={n} d={`M${ax} ${ay}L${bx} ${by}`} className="stroke-(--ink) stroke-2" />; })}
          {SPACES.map(({ name }, n) => { const [x, y] = ray((n + 0.5) / 4, 420); return <text key={name} x={x} y={y + 6} textAnchor="middle" className="fill-(--ink) stroke-(--paper) stroke-[8] font-(family-name:--display) text-[24px] font-[700] [paint-order:stroke] max-sm:text-[32px]">{name}</text>; })}
          <circle cx="500" cy="500" r="42" className="fill-(--ink)" />
          <text x="500" y="500" textAnchor="middle" dominantBaseline="central" className="fill-(--paper) text-[18px] font-semibold max-sm:text-[28px]">Vous</text>
        </svg>
        <div className="mt-6 grid items-center gap-x-14 gap-y-4 lg:grid-cols-2">
          <Dial label="Un onglet oublié s’efface après" shown={limit === 1 ? "1 jour" : `${limit}\u00a0jours`} value={limit} min={1} max={60} onChange={setLimit} />
          <p aria-live="polite" className="text-[clamp(1.25rem,2.1vw,1.5rem)] leading-snug font-semibold tracking-[-0.015em]">{kept.length} {kept.length > 1 ? "onglets" : "onglet"} en vue, {OPENED.length - kept.length} derrière la crête. <span className="font-normal text-(--soft)">Un mot dans la recherche les ramène.</span></p>
        </div>
      </div>
    </section>
  );
}

/** Une fenêtre posée devant le paysage de l'heure, pour les onglets de la section des fonctions. */
const Glass = ({ space: { sky, place }, d, note }: { space: Space; d: string; note: string }) => {
  const [top, low, far, near, sun] = sky;
  return (
    <svg viewBox="0 0 640 400" aria-hidden style={{ background: `linear-gradient(${top}, ${low} 58%)` }} className="w-full overflow-hidden rounded-(--round) fill-none stroke-(--ink) stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]">
      <circle cx={70 + place[0] * 500} cy={330 - place[1] * 300} r="24" fill={sun} className="stroke-none" />
      {["M0 250l70-58 52 34 78-76 66 58 50-30 92 70 70-88 74 62 88-44v222H0z", "M0 292l96-50 60 32 92-62 84 60 66-26 90 48 72-40 80 30v116H0z", "M0 340l80-36 96 30 110-46 104 44 92-30 158 40v58H0z"].map((ridge, i) => (
        <path key={ridge} d={ridge} style={{ fill: `color-mix(in oklab, ${near} ${[12, 48, 100][i]}%, ${far})` }} className="stroke-none" />
      ))}
      <path d={d} className="fill-(--paper)" fillOpacity="0.94" />
      <text x="320" y="381" textAnchor="middle" className="fill-[#ffffff] stroke-none text-[21px] font-semibold">{note}</text>
    </svg>
  );
};

export function BelvederePage() {
  const [at, setAt] = useState(0);
  const [byHand, setByHand] = useState(false);
  const [turning, setTurning] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const space = SPACES[at] ?? SPACES[0];
  // Toute la page change d'heure avec l'espace. Un fondu, le temps que le soleil arrive.
  const go = (next: number) => {
    window.clearTimeout(timer.current);
    setTurning(true);
    setAt(next);
    timer.current = window.setTimeout(() => setTurning(false), 1000);
  };
  const sign = <svg viewBox="0 0 30 30" aria-hidden className="size-7.5 fill-none stroke-current stroke-[2.6] [stroke-linecap:round]"><path d="M3 26h24M5 26V16M25 26V16M3 16h24M11 26v-6M19 26v-6" /><circle cx="15" cy="8" r="4.5" className="fill-(--tint) stroke-(--tint)" /></svg>;
  return (
    <div id="haut" data-tourne={turning || undefined} style={dressed(space.look)} className="min-h-svh text-balance">
      <style href="belvedere" precedence="low">{"@media (prefers-reduced-motion:no-preference){[data-tourne],[data-tourne] *{transition:background-color 1s,color 1s,border-color 1s,fill 1s,stroke 1s!important}}"}</style>
      <NavRail name="Belvédère" mark={sign} links={LINKS} act={["S’y installer", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="relative overflow-hidden px-4 pt-16 pb-52 text-center sm:px-8 lg:pt-20">
            <Vista space={space} />
            <div className="relative">
              <h1 className="font-(family-name:--display) text-[clamp(1.6rem,8.5vw,3.25rem)] leading-[0.94] font-[800] tracking-[-0.055em] md:text-[clamp(3.25rem,6.8vw,6.5rem)]">Un navigateur avec vue</h1>
              <p className="mx-auto mt-6 max-w-[31em] text-[1.1875rem] leading-relaxed [text-shadow:0_0_1.5rem_var(--paper),0_0_0.5rem_var(--paper)]">Vos onglets vivent dans quatre paysages. Vous changez d’espace, la lumière change avec. Votre tête aussi, un peu.</p>
              <fieldset className="mx-auto mt-[16rem] mb-9 grid w-fit grid-cols-2 gap-1.5 rounded-[18px] bg-(--paper)/70 p-1.5 backdrop-blur-lg md:mt-7 md:flex">
                <legend className="sr-only">Choisir un espace</legend>
                {SPACES.map(({ name, hour, sky }, i) => (
                  <label key={name} className={join("relative flex min-h-13 cursor-pointer items-center gap-3 rounded-[13px] py-1.5 ps-2 pe-4 text-start leading-tight has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--ink)", i === at ? "bg-(--card)" : "hover:bg-(--card)/50")}>
                    <input type="radio" name="belvedere-espace" checked={i === at} onChange={() => { setByHand(true); go(i); }} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
                    <span aria-hidden style={{ background: `radial-gradient(circle at 50% 62%, ${sky[4]} 0 22%, transparent 24%), linear-gradient(${sky[0]}, ${sky[1]} 62%, ${sky[3]} 63%)` }} className="size-9 rounded-full border border-(--ink)/30" />
                    <span><b className={join("block font-semibold", i === at && "underline decoration-(--tint) decoration-2 underline-offset-4")}>{name}</b><span className="text-[0.875rem] text-(--soft)">{hour}</span></span>
                  </label>
                ))}
              </fieldset>
              <Browser at={at} byHand={byHand} onSpace={go} />
            </div>
            <Railing tone={space.look.dark ? "#0b0613" : (space.look.ink ?? "")} />
          </section>
          <Tabs
            tone="card"
            title="Ce qu’on voit de là-haut"
            items={[
              { title: "Un coup d’œil, sans y aller", text: "Un lien s’ouvre en surimpression, comme on se penche. Un pas en arrière, et vous êtes où vous étiez.", figure: <Glass space={space} note="On se penche, on revient" d="M70 60h500v210H70zM170 96h300v150H170zM196 128h150M196 152h220M196 176h190" /> },
              { title: "Deux pages, une seule fenêtre", text: "Le contrat à gauche, sa traduction à droite. La barre du milieu se tire comme un rideau.", figure: <Glass space={space} note="Tirez le rideau" d="M70 60h500v210H70zM330 60v210M110 104h170M110 128h150M110 152h180M370 104h150M370 128h160M370 152h120M330 140v50" /> },
              { title: "Chaque espace a ses clés", text: "Le compte du travail reste au travail, celui de la maison à la maison. Personne ne se trompe de boîte aux lettres.", figure: <Glass space={space} note="Quatre serrures" d="M70 80h110v180H70zM200 80h110v180H200zM330 80h110v180H330zM460 80h110v180H460zM125 160a12 12 0 100 24 12 12 0 000-24M255 160a12 12 0 100 24 12 12 0 000-24M385 160a12 12 0 100 24 12 12 0 000-24M515 160a12 12 0 100 24 12 12 0 000-24" /> },
              { title: "Personne derrière vous", text: "Les pisteurs restent en bas du sentier. Vous pouvez en voir la liste, si vous aimez les chiffres ronds.", figure: <Glass space={space} note="La barrière est fermée" d="M70 60h500v210H70zM110 230V130l210-40 210 40v100M320 90v140M110 170h420" /> },
            ]}
          />
          <ProofLedger
            title="Ce qu’ils voient en ouvrant"
            heads={["Qui", "Leurs espaces", "En vue"]}
            rows={[
              ["Anselme Roubaud, traducteur", "Un par langue, et un pour les jurons", "9 onglets, contre 71"],
              ["Refuge des Écuelles", "Réservations, météo, ravitaillement", "6 onglets"],
              ["Studio Pic-Vert", "Un par client, effacé quand il a payé", "14 onglets"],
              ["Fanny et Joséphine Lam", "Le sien, celui de l’autre, le commun", "11 onglets à elles deux"],
            ]}
            note="Personnes et maisons d’exemple&nbsp;: aucune n’existe."
          />
          <Orientation />
          <PlanTable
            title="Le prix de la vue"
            heads={[{ name: "Promeneur", price: "0\u00a0€" }, { name: "Guide", price: "6\u00a0€" }, { name: "Refuge", price: "11\u00a0€" }]}
            rows={[
              { label: "Par personne et par mois", cells: ["Pour toujours", "Sans engagement", "Sans engagement"] },
              { label: "Espaces", cells: ["Quatre", "Sans limite", "Sans limite"] },
              { label: "Vue coupée en deux", cells: [true, true, true] },
              { label: "Vos espaces sur le téléphone", cells: [false, true, true] },
              { label: "Espaces partagés", cells: [false, "Avec une personne", "Avec toute l’équipe"] },
              { label: "Historique cherchable", cells: ["Trente jours", "Un an", "Un an"] },
            ]}
            act="S’y installer"
          />
          <FaqTalk
            tone="card"
            title="Accoudé à la rambarde"
            items={[
              ["Mes favoris me suivent\u00a0?", "Oui. Belvédère lit ceux de votre navigateur actuel, vous demande dans quel espace les ranger, et ne touche pas aux originaux."],
              ["Il faut changer la lumière\u00a0?", "Non. Une seule heure peut servir à tous vos espaces. Mais essayez une semaine\u00a0: on sait où l’on est avant d’avoir lu un mot."],
              ["Et mes mots de passe\u00a0?", "Ils sont chiffrés sur votre ordinateur, dans l’espace où vous les avez tapés. Nous ne pouvons pas les lire, même en montant sur une chaise."],
              ["Belvédère, ça veut dire quoi\u00a0?", "Belle vue, en italien\u00a0: bel vedere. C’est une terrasse construite pour rien d’autre que regarder."],
            ]}
          />
          <EndPoster tone="tint" title="Venez voir, c’est dégagé" act={["Ouvrir Belvédère", "#haut"]} />
        </main>
        <FootGiant name="Belvédère" letter={0.74} links={LINKS} note="Page de démonstration. Belvédère, ses clients et ses tarifs sont imaginaires, les pages affichées dans ses onglets aussi. Le paysage est calculé dans votre navigateur, sans image. L’origine du mot est vraie, et la méthode pour trouver l’étoile Polaire aussi." />
      </div>
    </div>
  );
}
