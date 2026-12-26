"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Dial, Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useGlide, useShader, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#cfe8f7",
  card: "#ebf6fc",
  ink: "#3a2212",
  soft: "#6a4a35",
  line: "#9fc9e0",
  tint: "#3a2212",
  onTint: "#ffffff",
  display: "'Gabarito Variable', Gabarito, sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 26,
  press: 14,
  weight: 780,
  track: -0.035,
  lead: 0.98,
  size: 3.75,
};
const euros = (value: number) => `${value.toLocaleString("fr-FR")}\u00a0€`;

// --- La phrase ---------------------------------------------------------------
const EVENTS = [
  { say: "une commande arrive", who: "Lina Osei", what: "Lampe d’atelier" },
  { say: "un devis est accepté", who: "Marc Tissot", what: "Portail en fer" },
  { say: "un acompte est versé", who: "Awa Delmas", what: "Table de noyer" },
] as const;
const LIMITS = [[0, "quel que soit son montant"], [500, "si son montant dépasse 500\u00a0€"], [1000, "si son montant dépasse 1\u00a0000\u00a0€"]] as const;
/** Un rebond : ce que l'on demande, puis ce qu'il a fait, avec les vraies valeurs de l'évènement. */
const HOPS: readonly { say: string; done: (event: (typeof EVENTS)[number], much: number) => string }[] = [
  { say: "prévenez l’équipe", done: ({ who, what }, much) => `«\u00a0${what}, ${euros(much)}, ${who}\u00a0», écrit à l’équipe` },
  { say: "préparez la facture", done: (_, much) => `Facture de ${euros(much)}, dont ${euros(Math.round((much - much / 1.2) * 100) / 100)} de TVA` },
  { say: "remerciez par courriel", done: ({ who }) => `«\u00a0Merci ${who.split(" ")[0]}, c’est noté\u00a0», envoyé` },
  { say: "ajoutez une ligne au tableau", done: ({ who }, much) => `Ligne ajoutée\u00a0: ${who.split(" ")[1]}, ${euros(much)}` },
  { say: "créez la tâche", done: ({ what }) => `À faire\u00a0: ${what}` },
];
const TIMES = ["", "un coup", "deux coups", "trois coups", "quatre coups"];

// --- La trajectoire ----------------------------------------------------------
/** Un point de l'eau, vu à l'écran : une unité vaut la hauteur de la scène, l'origine est en bas au milieu. */
interface Spot {
  x: number;
  y: number;
}
const SKYLINE = 0.74;
const HAND: Spot = { x: -0.7, y: -0.12 };
const SPOTS: readonly Spot[] = [{ x: -0.26, y: 0.14 }, { x: -0.05, y: 0.325 }, { x: 0.115, y: 0.455 }, { x: 0.245, y: 0.55 }];
const LONG = [0.95, 0.82, 0.72, 0.62];
const LIFT = [0.42, 0.42, 0.46, 0.5];
const far = (spot: Spot) => 1 / (SKYLINE - spot.y);
/** Les contacts, dans l'ordre. Après le dernier vrai rebond, une pierre frétille deux fois, puis coule. */
function route(hops: number) {
  const spots = SPOTS.slice(0, Math.max(1, hops));
  const [last, before] = [spots.at(-1) ?? HAND, spots.at(-2) ?? HAND];
  const near = (part: number): Spot => ({ x: last.x + (last.x - before.x) * part, y: last.y + (last.y - before.y) * part });
  const tail = hops ? [near(0.3), near(0.46)] : [];
  const stops = [...spots, ...tail];
  let at = 0;
  return stops.map((spot, i) => ({ spot, from: stops[i - 1] ?? HAND, long: LONG[i] && i < spots.length ? LONG[i] : 0.2, lift: i < spots.length ? (LIFT[i] ?? 0.4) : 0.05, at: (at += LONG[i] && i < spots.length ? LONG[i] : 0.2) }));
}
type Flight = ReturnType<typeof route>[number];
/** Où est la pierre à la part `u` d'un vol. On calcule sur l'eau, puis on projette : les rebonds se resserrent d'eux-mêmes. */
function along({ spot, from, lift }: Flight, u: number) {
  const z = far(from) + (far(spot) - far(from)) * u;
  const x = from.x * far(from) + (spot.x * far(spot) - from.x * far(from)) * u;
  const high = 4 * lift * u * (1 - u);
  return { x: x / z, y: SKYLINE - (1 - high) / z, low: SKYLINE - (1 + high) / z, size: 0.06 * (1.7 / z) ** 0.5 };
}

/** L'eau, imprimée en six encres à plat. Chaque contact y fait un train d'ondes, et les ondes se croisent. */
const LAKE = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uDrop[6];
out vec4 color;
const float HY = ${SKYLINE};
const vec3 INK[6] = vec3[6](vec3(1., .976, .925), vec3(.847, .933, .98), vec3(.647, .835, .929), vec3(.384, .686, .843), vec3(.173, .494, .682), vec3(.082, .341, .51));
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cut(float v) { float w = max(fwidth(v), 1e-4); return smoothstep(-w, w, v); }
vec3 print(float t) {
  t = clamp(t, 0., 4.99);
  float i = floor(t), w = clamp(fwidth(t), .004, .5);
  return mix(INK[int(i)], INK[int(i) + 1], smoothstep(.5 - w, .5 + w, t - i));
}
float ridge(float x, float n) { return (n < .5 ? .034 : .012) + (n < .5 ? .075 : .055) * noise(vec2(x * (n < .5 ? 2.3 : 3.4) + n * 9., n)) + .012 * noise(vec2(x * 21. + n, 3.)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x - uRes.x * .5, gl_FragCoord.y) / uRes.y;
  float sun = .19;
  vec3 c;
  if (p.y > HY) {
    float a = p.y - HY;
    c = mix(vec3(.812, .91, .969), vec3(.925, .965, .985), cut(noise(vec2(p.x * 1.5 + uTime * .012, a * 13.)) - .56));
    c = mix(c, INK[0], cut(.078 - length(p - vec2(sun, HY + .1))));
    c = mix(c, vec3(.52, .72, .83), cut(ridge(p.x, 0.) - a));
    c = mix(c, vec3(.29, .18, .11), cut(ridge(p.x, 1.) * smoothstep(.02, -.3, p.x) + .004 - a));
  } else {
    float d = HY - p.y, z = 1. / d, x = p.x * z, slope = 0., drops = 0., rings = 0.;
    for (int i = 0; i < 6; i++) {
      vec4 q = uDrop[i];
      if (q.w <= 0.) continue;
      vec2 v = vec2(x, z) - q.xy;
      float r = length(v) + 1e-3, behind = .1 + q.z * .62 - r;
      float wave = cos(behind * 17.), env = smoothstep(0., .14, behind) * exp(-r * 1.15) * mix(.62, 1.25, exp(-q.z * .8)) * q.w;
      slope += wave * env * (.75 + .5 * v.y / r);
      // Près du contact, la crête est nette : c'est elle que l'œil appelle un rond.
      rings = max(rings, cut(wave - .8 - .5 * smoothstep(.3, .16, env)));
      // La couronne de gouttes, le temps d'un clin d'œil.
      if (q.z < .9) for (int k = 0; k < 9; k++) {
        float n = float(k), side = (n - 4.) * .2;
        vec2 fly = vec2(side * q.z, q.z * (1.7 + .7 * sin(n * 5.)) - 3.6 * q.z * q.z) / q.y;
        drops = max(drops, cut((.021 - .015 * q.z) / q.y - length(p - vec2(q.x / q.y, HY - 1. / q.y) - fly)));
      }
    }
    float calm = noise(vec2(x * .5, z * 1.7 - uTime * .16)) - .5, fade = smoothstep(16., 5., z);
    float t = mix(1.2, 3.95, pow(d / HY, .72)) + calm * 1.35 * fade + slope * 2.5;
    float push = slope * .02 + calm * .012;
    t = mix(t, 3.3 + calm, cut(ridge(p.x + push, 0.) * .85 - d + push * .4) * .75);
    float path = smoothstep(.055 + d * .13, 0., abs(p.x - sun + push * 3.));
    t = mix(t, .1, cut(path * noise(vec2(x * 1.3, z * 5.2 - uTime * .55)) * (.6 + .5 * fade) - mix(.24, .4, smoothstep(.1, .6, d)) + slope * .12));
    c = mix(print(t), INK[1], rings * .92);
    c = mix(c, vec3(.29, .18, .11), cut(ridge(p.x + push, 1.) * smoothstep(.02, -.3, p.x) * .7 - d + push) * .82);
    c = mix(c, INK[0], drops);
  }
  color = vec4(c, 1.);
}`;

interface Throw {
  n: number;
  at: number;
  hops: number;
}

/** Le lac, la pierre et ce que chaque rebond a fait. */
function Lake({ run, notes }: { run: Throw; notes: readonly string[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const stone = useRef<SVGGElement>(null);
  const twin = useRef<SVGEllipseElement>(null);
  const vein = useRef<SVGPathElement>(null);
  const flights = route(run.hops);
  useShader(scene, LAKE, ({ gl, uniform }) => {
    const since = run.n ? (performance.now() - run.at) / 1000 : 9;
    const drops = new Float32Array(24);
    flights.forEach(({ spot, at }, i) => drops.set([spot.x * far(spot), far(spot), since - at, since < at ? 0 : i < Math.max(1, run.hops) ? (run.hops ? 1 : 1.5) : 0.35], i * 4));
    gl.uniform4fv(uniform("uDrop"), drops);
    const flight = flights.find(({ at }) => since < at);
    const last = flights.at(-1);
    if (!last || !stone.current || !twin.current || !vein.current) return;
    const { x, y, low, size } = flight ? along(flight, 1 - (flight.at - since) / flight.long) : along(last, 1);
    const sunk = flight ? 0 : Math.min(1, (since - last.at) * 2.4);
    stone.current.setAttribute("transform", `translate(${x} ${-y + sunk * 0.02}) scale(${size}) rotate(${-14 + sunk * 30})`);
    stone.current.style.opacity = twin.current.style.opacity = String(1 - sunk);
    twin.current.setAttribute("transform", `translate(${x} ${-low}) scale(${size} ${size * 0.3})`);
    vein.current.setAttribute("transform", `translate(${Math.sin(since * 17) * 0.75} 0)`);
  }, 1.5);
  const landed = flights.slice(0, notes.length);
  return (
    <div className="relative h-[23rem] overflow-hidden bg-[#62afd7] [container-type:size] lg:h-full lg:rounded-s-[3rem]">
      <div ref={scene} aria-hidden className="absolute inset-0" />
      {/* Une unité du dessin vaut la hauteur de la scène, comme dans le shader. */}
      <svg viewBox="-1 -1 2 1" aria-hidden className="absolute top-0 left-1/2 h-full w-[200cqh] -translate-x-1/2 overflow-visible">
        {flights.slice(0, landed.length ? flights.length : 0).map((flight, i) => (i < landed.length || landed.length === Math.max(1, run.hops)) && (
          <path key={i} d={Array.from({ length: 17 }, (_, k) => { const { x, y } = along(flight, k / 16); return `${k ? "L" : "M"}${x.toFixed(4)} ${(-y).toFixed(4)}`; }).join("")} fill="none" stroke="#fffaf0" strokeWidth="0.0045" strokeLinecap="round" strokeDasharray="0.0001 0.0145" />
        ))}
        <ellipse ref={twin} rx="1" ry="1" fill="#0d3a57" fillOpacity="0.55" />
        <g ref={stone}>
          <path d="M-1 .03C-.97-.2-.52-.36.04-.35S.97-.17 1 .03.6.36-.02.36-1.03.26-1 .03Z" fill="#3a2212" />
          <path d="M-.88-.05C-.72-.23-.3-.31.08-.3S.8-.18.89-.03.42.12-.08.12-.97.08-.88-.05Z" fill="#7a5034" />
          <path ref={vein} d="M-.1-.31C.02-.14-.06.1.04.34" fill="none" stroke="#f6dfc3" strokeWidth="0.08" />
        </g>
      </svg>
      <ol aria-hidden className="absolute inset-0 max-lg:hidden">
        {landed.map(({ spot }, i) => (
          <li key={`${run.n}-${i}`} className="absolute w-54 rounded-[14px] bg-[#fffaf0] px-3.5 py-2.5 text-[0.9375rem] leading-snug font-semibold transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0" style={{ bottom: `calc(${spot.y * 100}cqh - 1.4rem)`, ...(i < 3 ? { left: `min(50cqw + ${spot.x * 100}cqh + ${4.4 - i * 1.4}rem, 100cqw - 14.25rem)` } : { right: `min(50cqw - ${spot.x * 100}cqh + 2rem, 100cqw - 14.25rem)` }) }}>{notes[i]}</li>
        ))}
      </ol>
    </div>
  );
}

/** Un mot de la phrase, qui cache un vrai menu. */
function Slot({ label, value, options, onChange, after }: { label: string; value: number; options: readonly string[]; onChange: (value: number) => void; after: string }) {
  return (
    <span className="inline-flex max-w-full items-center"><span className="relative inline-flex min-w-0">
      <select aria-label={label} value={value} onChange={(event) => onChange(Number(event.currentTarget.value))} className={join(RING, "min-h-11 max-w-full cursor-pointer appearance-none truncate rounded-[10px_10px_3px_3px] border-b-[3px] border-(--ink) bg-(--card) ps-3 pe-9 font-[inherit] text-[1.0625rem] font-bold text-(--ink) transition-[background-color] duration-150 [field-sizing:content] hover:bg-[#fffaf0] sm:text-[1.25rem]")}>
        {options.map((text, i) => <option key={text} value={i}>{text}</option>)}
      </select>
      <Glyph name="down" className="pointer-events-none absolute end-2.5 top-1/2 size-5! -translate-y-1/2" />
    </span>{after}</span>
  );
}

function Shore() {
  const host = useRef<HTMLElement>(null);
  const [event, setEvent] = useState(0);
  const [limit, setLimit] = useState(0);
  const [hops, setHops] = useState<readonly number[]>([0, 1, 2]);
  const [much, setMuch] = useState(240);
  const [run, setRun] = useState<Throw>({ n: 0, at: 0, hops: 3 });
  const [landed, setLanded] = useState(4);
  const passes = much > (LIMITS[limit]?.[0] ?? 0);
  const [notes, setNotes] = useState<readonly string[]>(() => [0, 1, 2].map((hop) => HOPS[hop]?.done(EVENTS[0], 240) ?? ""));
  const launch = () => {
    const facts = EVENTS[event] ?? EVENTS[0];
    setNotes(passes ? hops.map((hop) => HOPS[hop]?.done(facts, much) ?? "") : [`Plouf\u00a0: ${euros(much)}, ce n’est pas assez. Rien ne part.`]);
    setLanded(0);
    setRun((last) => ({ n: last.n + 1, at: performance.now(), hops: passes ? hops.length : 0 }));
  };
  useEffect(() => {
    if (!run.n) return;
    const timers = route(run.hops).map(({ at }, i) => window.setTimeout(() => setLanded(i + 1), at * 1000));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [run]);
  useTour(host, [
    [1100, launch],
    [6200, () => { setLimit(1); }],
    [900, launch],
    [3400, () => { setMuch(860); setHops([0, 1, 2, 4]); }],
    [900, launch],
  ], 0.3);
  const says = HOPS.map(({ say }) => say);
  const shown = notes.slice(0, landed);
  return (
    <section ref={host} data-part="hero" className="relative -mt-14 grid pt-24 lg:min-h-[max(100svh,52rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:grid-rows-[1fr_auto] lg:gap-x-10 lg:pt-0">
      <div className="px-5 sm:px-8 lg:self-end lg:ps-[max(3rem,calc(50vw-38rem))] lg:pt-24 lg:pe-0">
        <h1 aria-live="polite" className="text-[clamp(3.5rem,7.3vw,6.75rem)] leading-[0.86] font-[860] tracking-[-0.055em]">D’une pierre, {TIMES[hops.length]}</h1>
        <Lead className="mt-6 max-w-[30em]!">Ricochet relie les logiciels que vous avez déjà. Vous écrivez une phrase, il la lance, et chaque rebond fait sa part du travail.</Lead>
      </div>
      <div className="mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0"><Lake run={run} notes={shown} /></div>
      <div data-part="demo" id="demo" className="scroll-mt-20 px-5 pt-7 pb-(--air) sm:px-8 lg:ps-[max(3rem,calc(50vw-38rem))] lg:pe-0 lg:pb-12">
        <div className="max-w-[36rem] text-[1.1875rem] leading-[3.45rem] font-semibold sm:text-[1.375rem]">
          Quand <Slot label="Ce qui arrive" value={event} options={EVENTS.map(({ say }) => say)} onChange={setEvent} after="," />{" "}
          <Slot label="À quelle condition" value={limit} options={LIMITS.map(([, say]) => say)} onChange={setLimit} after="," /> alors{" "}
          {hops.map((hop, i) => (
            <Fragment key={i}>{i > 0 && " et "}<Slot label={`Rebond ${i + 1}`} value={hop} options={says} onChange={(now) => setHops(hops.map((one, k) => (k === i ? now : one)))} after={i < hops.length - 1 ? "," : "."} /></Fragment>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
          <Act onClick={launch} className="min-h-12!">Lancer la pierre</Act>
          <Act kind="bare" disabled={hops.length === 4} className="disabled:cursor-default disabled:opacity-45" onClick={() => setHops([...hops, HOPS.findIndex((_, i) => !hops.includes(i))])}>Un rebond de plus</Act>
          <Act kind="bare" disabled={hops.length === 1} className="disabled:cursor-default disabled:opacity-45" onClick={() => setHops(hops.slice(0, -1))}>Un de moins</Act>
        </div>
        <Dial className="mt-3 max-w-[26rem]" label="Montant de l’essai" shown={euros(much)} value={much} min={40} max={2000} step={20} onChange={setMuch} />
        <ol aria-live="polite" className="mt-3 grid gap-2 lg:sr-only">{shown.map((note, i) => <li key={`${run.n}-${i}`} className="rounded-[12px] bg-(--card) px-4 py-2.5 leading-snug font-semibold">{note}</li>)}</ol>
      </div>
    </section>
  );
}

// --- Trois précisions ----------------------------------------------------------
const Sheet = ({ rows }: { rows: readonly (readonly [string, string, boolean])[] }) => (
  <dl className="overflow-hidden rounded-(--round) bg-(--paper)">
    {rows.map(([what, how, fine]) => (
      <div key={what} className={join("flex items-center justify-between gap-5 border-b-2 border-(--card) px-6 py-4.5 last:border-b-0", !fine && "bg-(--ink) text-[#fffaf0]")}><dt className="font-semibold">{what}</dt><dd className="text-end">{how}</dd></div>
    ))}
  </dl>
);
/** Un galet par heure de la journée ; la pierre ne part que dans la fenêtre choisie. */
function Hours() {
  const [from, setFrom] = useState(8);
  return (
    <div className="rounded-(--round) bg-(--paper) p-6 sm:p-7">
      <ul aria-hidden className="grid grid-cols-12 items-end gap-1.5">
        {Array.from({ length: 24 }, (_, hour) => <li key={hour} className={join("aspect-[1/0.62] rounded-[50%] transition-[background-color,scale] duration-300 motion-reduce:transition-none", hour >= from && hour < from + 10 ? "bg-(--ink)" : "scale-75 bg-[#fffaf0]")} />)}
      </ul>
      <Dial className="mt-6" label="Pas avant" shown={`${from}\u00a0h, ni après ${from + 10}\u00a0h`} value={from} min={5} max={12} onChange={setFrom} />
    </div>
  );
}

/** Des ronds de plus en plus serrés, jusqu'au record. */
function Skips() {
  const [many, setMany] = useState(4);
  const shown = Math.round(useGlide(many, 500));
  const say = many <= 5 ? "Une phrase. Tout le monde la comprend." : many <= 12 ? "Un paragraphe. Donnez-lui un nom clair." : many <= 20 ? "Un chapitre. C’est notre limite, et elle est volontaire." : many < 88 ? "Plus personne ne sait où la pierre est tombée." : "Le compte de Pennsylvanie. Chapeau bas, mais pas chez nous.";
  return (
    <div className="mt-12">
      <svg viewBox="-100 0 1310 270" aria-hidden className="h-auto w-full fill-none">
        {Array.from({ length: 88 }, (_, i) => {
          const x = 1200 * (1 - 0.956 ** (i + 1)) * 1.02 - 6;
          const r = 104 * 0.957 ** i + 2;
          return <g key={i} className={join("transition-[stroke] duration-200", i < shown ? "stroke-[#8ed0f3]" : "stroke-(--line)")}>{[1, 0.62, 0.28].map((part) => <ellipse key={part} cx={x} cy={236 - 225 * (1 - 0.956 ** i)} rx={r * part} ry={r * part * 0.27} strokeWidth={i < shown ? 3.2 : 1.4} />)}</g>;
        })}
      </svg>
      <div className="mt-8 grid items-end gap-x-14 gap-y-5 md:grid-cols-2">
        <Dial label="Rebonds" shown={String(many)} value={many} min={1} max={88} onChange={setMany} />
        <p aria-live="polite" className="pb-2 text-[1.375rem] leading-snug font-semibold">{say}</p>
      </div>
    </div>
  );
}

export function RicochetPage() {
  const mark = <svg viewBox="0 0 32 24" aria-hidden className="h-6 fill-none stroke-(--ink) stroke-[2.6] [stroke-linecap:round]"><path d="M2 8.5C6 1 11 1 14 13c2-7 6-7 8 0 1.5-4 4-4 5 0" /><path d="M8 20h12M24 20h5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Ricochet" mark={mark} links={[["Lancer", "#demo"], ["La surface", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Écrire ma phrase", "#debut"]} />
      <main>
        <Shore />
        <ProofNames tone="card" say="Ils ont cessé de recopier." names={["Quincaillerie Brel", "Gîtes de la Combe-aux-Pies", "Studio Nakamura", "Reliure Osei", "Cycles Marbeuf"]} note="Clients d’exemple&nbsp;: ces maisons n’existent pas." />
        <Rows
          title="L’eau garde les ronds"
          lead="Un ricochet disparaît en quelques secondes. Ici, chaque lancer laisse sa trace, et l’on sait toujours où la pierre est passée."
          tone="card"
          items={[
            { title: "Chaque lancer se relit", text: "L’heure, l’évènement, ce que chaque rebond a reçu et rendu. Un collègue comprend sans vous appeler.", figure: <Sheet rows={[["Commande de Lina Osei", "3 rebonds", true], ["Commande de Paul Renard", "3 rebonds", true], ["Commande de Jeanne Abadie", "Sous 500\u00a0€, laissée", true]]} /> },
            { title: "Une pierre ratée se relance d’où elle est tombée", text: "Le logiciel de factures ne répond pas\u00a0? L’équipe est déjà prévenue, elle ne l’est pas deux fois. On reprend au deuxième rebond.", figure: <Sheet rows={[["L’équipe prévenue", "Fait à 9\u00a0h\u00a004", true], ["Facture", "Sans réponse, repris à 9\u00a0h\u00a009", false], ["Courriel de remerciement", "Fait à 9\u00a0h\u00a009", true]]} /> },
            { title: "Rien ne part à trois heures du matin", text: "Donnez des heures à une phrase. Ce qui arrive la nuit attend sur la rive, dans l’ordre, jusqu’au matin.", figure: <Hours /> },
          ]}
        />
        <Part name="extra" tone="ink">
          <Title className="max-w-[17em]">Quatre-vingt-huit rebonds, ce n’est plus une automatisation</Title>
          <Lead className="mt-6">En septembre 2013, en Pennsylvanie, un homme a lancé une pierre plate et compté quatre-vingt-huit rebonds. C’est admirable. C’est aussi impossible à relire. Une phrase de Ricochet s’arrête à vingt.</Lead>
          <Skips />
        </Part>
        <PlanMeter
          title="Vous payez les lancers, pas les rebonds"
          lead="Une phrase de quatre rebonds coûte le même prix qu’une phrase d’un seul. Une pierre qui tombe à l’eau ne compte pas."
          dial={{ label: "Lancers par mois", min: 100, max: 10_000, step: 100, from: 2_000, show: (value) => value.toLocaleString("fr-FR") }}
          price={(value) => {
            const sum = value <= 300 ? 0 : Math.round(900 + Math.max(0, value - 1000) * 0.6) / 100;
            return `${sum.toLocaleString("fr-FR", { minimumFractionDigits: sum % 1 ? 2 : 0 })}\u00a0€`;
          }}
          lines={(value) => [["Par mois", value <= 300 ? "Gratuit jusqu’à 300 lancers" : "9\u00a0€, mille lancers compris"], ["Au-delà", value > 1000 ? `${(value - 1000).toLocaleString("fr-FR")} lancers à 0,6 centime` : "Rien"], ["Rebonds possibles", `Jusqu’à ${(value * 20).toLocaleString("fr-FR")}`]]}
          act="Écrire ma phrase"
        />
        <FaqStack
          tone="card"
          title="Avant de vous baisser pour la pierre"
          items={[
            ["Faut-il savoir programmer\u00a0?", "Non. Si vous savez dire «\u00a0quand ceci, alors cela\u00a0», vous savez vous en servir. Les menus proposent la suite, vous relisez à voix haute."],
            ["Mes logiciels sont-ils compatibles\u00a0?", "Ceux qui ont une adresse où écrire le sont. Pour les autres, un courriel envoyé à l’adresse de votre phrase suffit à lancer une pierre."],
            ["Et si je me trompe de phrase\u00a0?", "Essayez-la sur une vraie commande de la veille\u00a0: Ricochet montre ce que chaque rebond aurait fait, sans rien envoyer."],
            ["Qui peut lire ce qui passe\u00a0?", "Les personnes que vous nommez. Les traces s’effacent au bout de trente jours, ou plus tôt si vous le demandez."],
          ]}
        />
        <EndPoster title="À vous de lancer" act={["Écrire ma phrase", "#haut"]} art={<svg viewBox="0 0 600 300" aria-hidden className="pointer-events-none absolute end-0 -bottom-24 w-[38%] overflow-visible fill-none stroke-(--ink) max-md:hidden">{[290, 225, 160, 95, 40].map((r, i) => <ellipse key={r} cx="330" cy="215" rx={r} ry={r * 0.27} strokeWidth={5 - i * 0.6} />)}<path d="M246 96c3-15 40-27 84-26s79 14 81 29-33 26-83 26-85-13-82-29z" className="fill-(--ink) stroke-none" /></svg>} />
      </main>
      <FootLine name="Ricochet" mark={mark} links={[["Lancer", "#demo"], ["La surface", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Ricochet, ses clients, ses commandes et ses tarifs sont imaginaires&nbsp;; rien n’est envoyé. La TVA est calculée à 20&nbsp;%, et les rebonds se resserrent par la perspective. Le compte de 2013, lui, est réel." />
    </div>
  );
}
