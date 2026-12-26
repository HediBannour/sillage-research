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
const euros = (value: number) => `€${value.toLocaleString("en-US")}`;

// --- The sentence ------------------------------------------------------------
const EVENTS = [
  { say: "an order comes in", who: "Lina Osei", what: "Workshop lamp" },
  { say: "a quote is accepted", who: "Marc Tissot", what: "Iron gate" },
  { say: "a deposit is paid", who: "Awa Delmas", what: "Walnut table" },
] as const;
const LIMITS = [[0, "whatever the amount"], [500, "if it’s over €500"], [1000, "if it’s over €1,000"]] as const;
/** A hop: what you ask for, then what it did, with the event's real values. */
const HOPS: readonly { say: string; done: (event: (typeof EVENTS)[number], much: number) => string }[] = [
  { say: "tell the team", done: ({ who, what }, much) => `Sent to the team: “${what}, ${euros(much)}, ${who}”` },
  { say: "draft the invoice", done: (_, much) => `Invoice for ${euros(much)}, including ${euros(Math.round((much - much / 1.2) * 100) / 100)} VAT` },
  { say: "send a thank-you email", done: ({ who }) => `Sent: “Thanks ${who.split(" ")[0]}, we’re on it”` },
  { say: "add a row to the spreadsheet", done: ({ who }, much) => `Row added: ${who.split(" ")[1]}, ${euros(much)}` },
  { say: "create the task", done: ({ what }) => `To do: ${what}` },
];
const TIMES = ["", "one bird", "two birds", "three birds", "four birds"];

// --- The trajectory ----------------------------------------------------------
/** A point on the water, as seen on screen: one unit is the height of the scene, the origin is at the bottom center. */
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
/** The contacts, in order. After the last real hop, a stone flutters twice, then sinks. */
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
/** Where the stone is at fraction `u` of a flight. Compute on the water, then project: the hops tighten up on their own. */
function along({ spot, from, lift }: Flight, u: number) {
  const z = far(from) + (far(spot) - far(from)) * u;
  const x = from.x * far(from) + (spot.x * far(spot) - from.x * far(from)) * u;
  const high = 4 * lift * u * (1 - u);
  return { x: x / z, y: SKYLINE - (1 - high) / z, low: SKYLINE - (1 + high) / z, size: 0.06 * (1.7 / z) ** 0.5 };
}

/** The water, printed in six flat inks. Each contact makes a train of waves, and the waves cross. */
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
      // Near the contact, the crest is sharp: that's what the eye calls a ripple.
      rings = max(rings, cut(wave - .8 - .5 * smoothstep(.3, .16, env)));
      // The crown of droplets, for the blink of an eye.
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

/** The lake, the stone and what each hop did. */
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
      {/* One unit of the drawing is the height of the scene, as in the shader. */}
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

/** A word of the sentence, hiding a real menu. */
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
    setNotes(passes ? hops.map((hop) => HOPS[hop]?.done(facts, much) ?? "") : [`Kerplunk: ${euros(much)} isn’t enough. Nothing goes out.`]);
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
        <h1 aria-live="polite" className="text-[clamp(3.5rem,7.3vw,6.75rem)] leading-[0.86] font-[860] tracking-[-0.055em]">One stone, {TIMES[hops.length]}</h1>
        <Lead className="mt-6 max-w-[30em]!">Ricochet connects the software you already have. You write the sentence, Ricochet throws it, and every hop does its share of the work.</Lead>
      </div>
      <div className="mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0"><Lake run={run} notes={shown} /></div>
      <div data-part="demo" id="demo" className="scroll-mt-20 px-5 pt-7 pb-(--air) sm:px-8 lg:ps-[max(3rem,calc(50vw-38rem))] lg:pe-0 lg:pb-12">
        <div className="max-w-[36rem] text-[1.1875rem] leading-[3.45rem] font-semibold sm:text-[1.375rem]">
          When <Slot label="What happens" value={event} options={EVENTS.map(({ say }) => say)} onChange={setEvent} after="," />{" "} <Slot label="On what condition" value={limit} options={LIMITS.map(([, say]) => say)} onChange={setLimit} after="," /> then{" "} {hops.map((hop, i) => ( <Fragment key={i}>{i > 0 && " and "}<Slot label={`Hop ${i + 1}`} value={hop} options={says} onChange={(now) => setHops(hops.map((one, k) => (k === i ? now : one)))} after={i < hops.length - 1 ? "," : "."} /></Fragment> ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
          <Act onClick={launch} className="min-h-12!">Throw the stone</Act>
          <Act kind="bare" disabled={hops.length === 4} className="disabled:cursor-default disabled:opacity-45" onClick={() => setHops([...hops, HOPS.findIndex((_, i) => !hops.includes(i))])}>One more hop</Act>
          <Act kind="bare" disabled={hops.length === 1} className="disabled:cursor-default disabled:opacity-45" onClick={() => setHops(hops.slice(0, -1))}>One fewer</Act>
        </div>
        <Dial className="mt-3 max-w-[26rem]" label="Test amount" shown={euros(much)} value={much} min={40} max={2000} step={20} onChange={setMuch} />
        <ol aria-live="polite" className="mt-3 grid gap-2 lg:sr-only">{shown.map((note, i) => <li key={`${run.n}-${i}`} className="rounded-[12px] bg-(--card) px-4 py-2.5 leading-snug font-semibold">{note}</li>)}</ol>
      </div>
    </section>
  );
}

// --- Three details -----------------------------------------------------------
const Sheet = ({ rows }: { rows: readonly (readonly [string, string, boolean])[] }) => (
  <dl className="overflow-hidden rounded-(--round) bg-(--paper)">
    {rows.map(([what, how, fine]) => (
      <div key={what} className={join("flex items-center justify-between gap-5 border-b-2 border-(--card) px-6 py-4.5 last:border-b-0", !fine && "bg-(--ink) text-[#fffaf0]")}><dt className="font-semibold">{what}</dt><dd className="text-end">{how}</dd></div>
    ))}
  </dl>
);
/** One pebble per hour of the day; the stone only leaves inside the chosen window. */
function Hours() {
  const [from, setFrom] = useState(8);
  return (
    <div className="rounded-(--round) bg-(--paper) p-6 sm:p-7">
      <ul aria-hidden className="grid grid-cols-12 items-end gap-1.5">
        {Array.from({ length: 24 }, (_, hour) => <li key={hour} className={join("aspect-[1/0.62] rounded-[50%] transition-[background-color,scale] duration-300 motion-reduce:transition-none", hour >= from && hour < from + 10 ? "bg-(--ink)" : "scale-75 bg-[#fffaf0]")} />)}
      </ul>
      <Dial className="mt-6" label="Not before" shown={`${from}\u00a0${from > 11 ? "pm" : "am"}, or after ${from - 2}\u00a0pm`} value={from} min={5} max={12} onChange={setFrom} />
    </div>
  );
}

/** Ripples packed tighter and tighter, up to the record. */
function Skips() {
  const [many, setMany] = useState(4);
  const shown = Math.round(useGlide(many, 500));
  const say = many <= 5 ? "One sentence. Everyone gets it." : many <= 12 ? "A paragraph. Give it a clear name." : many <= 20 ? "A chapter. That’s our limit, and it’s on purpose." : many < 88 ? "Nobody knows where the stone landed anymore." : "The Pennsylvania count. Hats off, but not on our lake.";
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
        <Dial label="Hops" shown={String(many)} value={many} min={1} max={88} onChange={setMany} />
        <p aria-live="polite" className="pb-2 text-[1.375rem] leading-snug font-semibold">{say}</p>
      </div>
    </div>
  );
}

export function RicochetPage() {
  const mark = <svg viewBox="0 0 32 24" aria-hidden className="h-6 fill-none stroke-(--ink) stroke-[2.6] [stroke-linecap:round]"><path d="M2 8.5C6 1 11 1 14 13c2-7 6-7 8 0 1.5-4 4-4 5 0" /><path d="M8 20h12M24 20h5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Ricochet" mark={mark} links={[["Throw", "#demo"], ["The surface", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Write my sentence", "#debut"]} />
      <main>
        <Shore />
        <ProofNames tone="card" say="They’ve given up copy-paste." names={["Brel Hardware", "Magpie Hollow Cottages", "Studio Nakamura", "Osei Bookbinding", "Marbeuf Cycles"]} note="Sample customers: these companies do not exist." />
        <Rows
          title="The water keeps the ripples"
          lead="A skipped stone is gone in seconds. Here, every throw leaves its mark, and you always know where the stone has been."
          tone="card"
          items={[
            { title: "Every throw can be read back", text: "The time, the event, what each hop received and returned. A colleague gets it without calling you.", figure: <Sheet rows={[["Order from Lina Osei", "3 hops", true], ["Order from Paul Renard", "3 hops", true], ["Order from Jeanne Abadie", "Under €500, left alone", true]]} /> },
            { title: "A dropped stone picks up where it sank", text: "Your invoicing app isn’t answering? The team has already been told, and won’t be told twice. We pick up at the second hop.", figure: <Sheet rows={[["Team notified", "Done at 9:04\u00a0am", true], ["Invoice", "No answer, picked up at 9:09\u00a0am", false], ["Thank-you email", "Done at 9:09\u00a0am", true]]} /> },
            { title: "Nothing goes out at three in the morning", text: "Give a sentence its hours. Whatever comes in overnight waits on the shore, in order, until morning.", figure: <Hours /> },
          ]}
        />
        <Part name="extra" tone="ink">
          <Title className="max-w-[17em]">Eighty-eight hops is no longer an automation</Title>
          <Lead className="mt-6">In September 2013, in Pennsylvania, a man threw a flat stone and counted eighty-eight hops. It’s admirable. It’s also impossible to read back. A Ricochet sentence stops at twenty.</Lead>
          <Skips />
        </Part>
        <PlanMeter
          title="You pay for throws, not hops"
          lead="A sentence with four hops costs the same as a sentence with one. A stone that sinks doesn’t count."
          dial={{ label: "Throws per month", min: 100, max: 10_000, step: 100, from: 2_000, show: (value) => value.toLocaleString("en-US") }}
          price={(value) => {
            const sum = value <= 300 ? 0 : Math.round(900 + Math.max(0, value - 1000) * 0.6) / 100;
            return `€${sum.toLocaleString("en-US", { minimumFractionDigits: sum % 1 ? 2 : 0 })}`;
          }}
          lines={(value) => [["Per month", value <= 300 ? "Free up to 300 throws" : "€9, a thousand throws included"], ["Beyond that", value > 1000 ? `${(value - 1000).toLocaleString("en-US")} throws at 0.6 cents` : "Nothing"], ["Possible hops", `Up to ${(value * 20).toLocaleString("en-US")}`]]}
          act="Write my sentence"
        />
        <FaqStack
          tone="card"
          title="Before you bend down for the stone"
          items={[
            ["Do I need to know how to code?", "No. If you can say “when this, then that,” you can use it. The menus suggest what comes next, and you read it back out loud."],
            ["Is my software compatible?", "If it has an address to write to, yes. For the rest, an email sent to your sentence’s own address is enough to throw a stone."],
            ["What if I get the sentence wrong?", "Try it on a real order from the day before: Ricochet shows what each hop would have done, without sending anything."],
            ["Who can read what goes through?", "The people you name. Traces are erased after thirty days, or sooner if you ask."],
          ]}
        />
        <EndPoster title="Your throw" act={["Write my sentence", "#haut"]} art={<svg viewBox="0 0 600 300" aria-hidden className="pointer-events-none absolute end-0 -bottom-24 w-[38%] overflow-visible fill-none stroke-(--ink) max-md:hidden">{[290, 225, 160, 95, 40].map((r, i) => <ellipse key={r} cx="330" cy="215" rx={r} ry={r * 0.27} strokeWidth={5 - i * 0.6} />)}<path d="M246 96c3-15 40-27 84-26s79 14 81 29-33 26-83 26-85-13-82-29z" className="fill-(--ink) stroke-none" /></svg>} />
      </main>
      <FootLine name="Ricochet" mark={mark} links={[["Throw", "#demo"], ["The surface", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Ricochet, its customers, its orders and its prices are imaginary; nothing is sent. VAT is calculated at 20%, and the hops tighten through perspective. The 2013 count, though, is real." />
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

/** A floating pill in the middle: the page passes underneath. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Main" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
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

/** A single line. */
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

/** A narrow column in the middle: the page tightens before the end. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Large rows, the image on one side then the other. */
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

/** The price follows usage: you set what you consume, the total changes before your eyes. */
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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

/** One sentence, then the names on a line. Each has its sign. */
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
