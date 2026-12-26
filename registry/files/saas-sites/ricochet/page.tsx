"use client";

import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, Fragment, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une pastille flottante, au milieu : la page passe dessous. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Principale" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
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

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
      </div>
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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

/** Une phrase, puis les noms sur une ligne. Chacun a son signe. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
