"use client";

import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#dfe9ee",
  card: "#f1f6f8",
  ink: "#17262e",
  soft: "#4a5d67",
  line: "#bccdd5",
  tint: "#1d57c4",
  onTint: "#ffffff",
  display: "'Gabarito Variable', Gabarito, sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 28,
  press: 999,
  weight: 700,
  track: -0.035,
  lead: 1,
  size: 3.75,
};

/** Four sources, each its own clay. A question costs, whether the source knows or not. */
const PASTES = [
  { name: "Registry", cost: 1, paint: "#2b63d9" },
  { name: "Directory", cost: 2, paint: "#f4c22b" },
  { name: "Their site", cost: 3, paint: "#35a06a" },
  { name: "A call", cost: 12, paint: "#ee6547" },
] as const;
/** Who knows whose address: one row per name, one cell per source. */
const LEADS = [
  { who: "Odile Ferrand", house: "Ferrand Mills", known: [1, 0, 0, 1] },
  { who: "Karim Saïdi", house: "Saïdi Glassworks", known: [0, 1, 1, 0] },
  { who: "Greta Lindqvist", house: "Lakeside Sawmill", known: [1, 1, 0, 0] },
  { who: "Théo Nakache", house: "Radio Nakache", known: [0, 0, 0, 1] },
  { who: "Maëlle Corre", house: "Corre Construction", known: [0, 0, 1, 1] },
  { who: "Ignacio Vidal", house: "Vidal Oils", known: [0, 0, 0, 0] },
] as const;
/** One name's cascade: the sources asked, and the one that knew. */
function pour(known: readonly number[], order: readonly number[]) {
  const stop = order.findIndex((source) => known[source]);
  const asked = stop < 0 ? order : order.slice(0, stop + 1);
  return { asked, by: stop < 0 ? -1 : (order[stop] ?? -1), cost: asked.reduce((sum, source) => sum + (PASTES[source]?.cost ?? 0), 0) };
}
/** What the whole list costs in this order, source by source. */
const bill = (order: readonly number[]) => PASTES.map(({ cost }, source) => LEADS.filter(({ known }) => pour(known, order).asked.includes(source)).length * cost);
const total = (order: readonly number[]) => bill(order).reduce((sum, part) => sum + part, 0);
const shuffles = (rest: readonly number[]): number[][] => (rest.length ? rest.flatMap((one) => shuffles(rest.filter((other) => other !== one)).map((tail) => [one, ...tail])) : [[]]);
/** The twenty-four possible orders, from cheapest to most expensive. */
const ORDERS = shuffles([0, 1, 2, 3]).sort((a, b) => total(a) - total(b));
const BEST = ORDERS[0] ?? [0, 1, 2, 3];

const DOUGH = `#version 300 es
precision highp float;
uniform vec2 uRes, uTurn;
uniform vec4 uBall;      // center and radius in pixels, then the jolt of a piece arriving
uniform float uReach;
uniform vec4 uBits[5];   // clay, then progress: 0 far away, 1 melted into the ball
uniform vec4 uThumbs[6]; // where the finger presses, and how hard
out vec4 color;
const vec3 SEATS[5] = vec3[5](vec3(-.6, .4, .69), vec3(.32, .74, .6), vec3(.84, -.02, .54), vec3(-.2, -.42, .89), vec3(.5, -.66, .56));
float hash(vec3 p) { p = fract(p * .3183099 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f *= f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
             mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}
/* The ball, rolled by hand, and its pieces: they flatten on contact. */
float shape(vec3 q, out vec3 skin) {
  float d = length(q) - 1. + .03 * sin(q.x * 2.3 + 1.) * sin(q.y * 2.7 + .4) * sin(q.z * 2.1 + 2.);
  skin = vec3(.56, .5, .42);
  for (int i = 0; i < 5; i++) {
    float near = uBits[i].w;
    if (near < .001) continue;
    float laid = smoothstep(.72, 1., near);
    vec3 way = normalize(SEATS[i]), r = q - way * mix(2.6, .8, near);
    r += way * dot(r, way) * laid * .9;
    float e = length(r) - mix(.26, .57 - .04 * float(i % 3), laid) - .035 * laid * sin(q.x * 6. + float(i)) * sin(q.y * 7.), k = mix(.01, .05, laid);
    float h = clamp(.5 + .5 * (d - e) / k, 0., 1.);
    skin = mix(skin, uBits[i].rgb, smoothstep(.44, .56, h));
    d = mix(d, e, h) - k * h * (1. - h);
  }
  vec3 n = normalize(q);
  for (int i = 0; i < 6; i++) {
    float far = distance(n, uThumbs[i].xyz);
    d += uThumbs[i].w * (exp(-far * far * 24.) - .32 * exp(-(far - .33) * (far - .33) * 80.));
  }
  return d;
}
/* The grain of the clay, and the finger's grooves at the bottom of each dent. */
float full(vec3 q) {
  vec3 n = normalize(q), skin;
  float d = shape(q, skin) + .014 * noise(q * 6.) + .004 * noise(q * 24.);
  for (int i = 0; i < 6; i++) {
    vec3 way = uThumbs[i].xyz;
    float far = distance(n, way);
    if (far > .36) continue;
    vec3 side = normalize(cross(way, vec3(.35, 1., .1)));
    vec2 u = vec2(dot(n, side), dot(n, cross(way, side)));
    // A loop: the grooves rise, turn, come back down, and the grain breaks them up.
    float loop = length(vec2(u.x + .05 * sin(u.y * 9.), u.y > 0. ? u.y * .8 : u.y * .22)) + .012 * noise(q * 9.);
    d += .0034 * sin(loop * 190.) * (1. - smoothstep(.72, 1., length(u / vec2(.19, .26)))) * smoothstep(.15, .4, noise(q * 17.)) * min(1., uThumbs[i].w * 12.);
  }
  return d;
}
void main() {
  vec2 p = (gl_FragCoord.xy - uBall.xy) / uBall.z;
  vec3 eye = vec3(0., .2182, .9759), up = vec3(0., .9759, -.2182);
  float a = cos(uTurn.x), b = sin(uTurn.x), c = cos(uTurn.y), s = sin(uTurn.y);
  mat3 turn = mat3(1., 0., 0., 0., c, s, 0., -s, c) * mat3(a, 0., -b, 0., 1., 0., b, 0., a);
  vec3 from = vec3(p.x, 0., 0.) + up * p.y + eye * 3.2;
  // The table: a wide shadow on the side away from the lamp, a tight shadow under the ball.
  vec2 g = (from - eye * ((from.y + 1.) / eye.y)).xz, far = g - vec2(.55, -.3);
  float shade = .3 * exp(-pow(dot(far, vec2(.89, -.45)), 2.) * .5 - pow(dot(far, vec2(.45, .89)), 2.) * 1.1) + .42 * exp(-dot(g, g) * 2.6);
  color = vec4(vec3(.05, .1, .15) * shade, shade);
  if (length(p) > uReach) return;
  vec3 squeeze = vec3(1. + uBall.w * .6, 1. - uBall.w, 1. + uBall.w * .6), at = vec3(0.), skin;
  float t = 3.2 - uReach, best = 9.;
  for (int i = 0; i < 60; i++) {
    vec3 q = turn * ((from - eye * t) * squeeze);
    float d = shape(q, skin);
    if (d < best) { best = d; at = q; }
    if (d < .4 / uBall.z || t > 3.2 + uReach) break;
    t += max(d * .8, .003);
  }
  // The edge fades over one pixel: a shader has no other antialiasing.
  float cover = clamp(1.5 - best * uBall.z, 0., 1.);
  if (cover <= 0.) return;
  vec2 e = vec2(1., -1.) * .004;
  vec3 m = normalize(e.xyy * full(at + e.xyy) + e.yyx * full(at + e.yyx) + e.yxy * full(at + e.yxy) + e.xxx * full(at + e.xxx));
  vec3 n = m * turn, w = at * turn, other, sun = normalize(vec3(-.52, .72, .62));
  float open = clamp(.3 + .7 * shape(at + m * .17, other) / .17, 0., 1.);
  // The edge of a piece is never straight: the color is read slightly off to the side.
  shape(at + .045 * vec3(noise(at * 8.) - .5, noise(at * 8. + 7.) - .5, 0.), skin);
  skin *= .88 + .24 * noise(at * 4.);
  float wrap = clamp((dot(n, sun) + .2) / 1.2, 0., 1.);
  vec3 lit = skin * (wrap * open * vec3(1.25, 1.14, 1.) + (.5 + .5 * n.y) * open * vec3(.3, .39, .48) + (.5 - .5 * n.y) * smoothstep(-1.3, .3, w.y) * vec3(.2, .22, .23));
  lit += .09 * pow(max(dot(n, normalize(sun + eye)), 0.), 24.) + skin * .22 * pow(1. - max(dot(n, eye), 0.), 3.);
  color = mix(color, vec4(pow(lit, vec3(.4545)), 1.), cover);
}`;

type Triple = readonly [number, number, number];
/** A color as light, the way the shader mixes it. */
const light = (hex: string) => [1, 3, 5].map((at) => (Number.parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2);
/** Three imprints left before you got here. */
const MARKS: readonly Triple[] = [[-0.16, 0.08, 0.98], [0.5, 0.36, 0.79], [0.16, -0.6, 0.78]];
const settle = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** The ball: one piece per name found, in the clay of the source that answered. The pointer dents it, a click leaves its imprint. */
function Lump({ found, children }: { found: readonly { by: number; wait: number }[]; children: (seat: ReactNode) => ReactNode }) {
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const seat = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const bits = useRef(found.map(({ by }, i) => ({ was: -1, by, at: 0.5 + i * 0.3 })));
  const hand = useRef({ x: 0, y: 0, on: false, deep: 0, way: [0, 0, 1] as Triple });
  const pressed = useRef<{ way: Triple; at: number }[]>([]);
  useEffect(() => {
    bits.current = bits.current.map((bit, i) => {
      const next = found[i];
      return !next || next.by === bit.by ? bit : { was: bit.by, by: next.by, at: clock.current + next.wait };
    });
  }, [found]);
  /** The spot on the ball under the finger, in the ball's own frame. */
  const touch = (x: number, y: number): Triple | null => {
    const box = seat.current?.getBoundingClientRect();
    if (!box) return null;
    const r = box.width * 0.4;
    const [px, py] = [(x - box.left - box.width / 2) / r, (box.top + box.height / 2 - y) / r];
    const z = 1 - px * px - py * py;
    if (z < 0.04) return null;
    const deep = Math.sqrt(z);
    const [yaw, pitch] = turnAt(clock.current);
    const [wx, wy, wz] = [px, py * 0.9759 + deep * 0.2182, deep * 0.9759 - py * 0.2182];
    const [ax, az] = [wx * Math.cos(yaw) + wz * Math.sin(yaw), wz * Math.cos(yaw) - wx * Math.sin(yaw)];
    return [ax, wy * Math.cos(pitch) - az * Math.sin(pitch), wy * Math.sin(pitch) + az * Math.cos(pitch)];
  };
  const turnAt = (time: number): [number, number] => (reduced ? [0.1, 0] : [0.34 * Math.sin(time * 0.35), 0.1 * Math.sin(time * 0.27 + 1)]);
  useShader(host, DOUGH, ({ gl, uniform, width, height, time, delta }) => {
    const box = host.current?.getBoundingClientRect();
    const spot = seat.current?.getBoundingClientRect();
    if (!box || !spot) return;
    clock.current = time;
    const scale = width / box.width;
    let [reach, jolt] = [1.32, 0];
    const paste = bits.current.flatMap(({ was, by, at }) => {
      const age = time - at;
      const leaving = was >= 0 && age < 0.4;
      const near = reduced ? 1 : leaving ? 1 - Math.max(0, age / 0.4) ** 2 : settle((age - (was >= 0 ? 0.4 : 0)) / 0.8);
      if (near < 0.99 && (near > 0 || age > 0)) reach = 3;
      const hit = age - (was >= 0 ? 0.95 : 0.55);
      if (!reduced && hit > 0 && hit < 1.2) jolt += 0.05 * Math.exp(-hit * 5) * Math.sin(hit * 20);
      return [...light(PASTES[leaving ? was : by]?.paint ?? "#cfc6b8"), near];
    });
    const over = hand.current.on ? touch(hand.current.x, hand.current.y) : null;
    if (over) hand.current.way = over;
    hand.current.deep += ((over ? 0.085 : 0) - hand.current.deep) * (1 - Math.exp(-delta * 9));
    const kept = [0, 1].map((i) => pressed.current[i] ?? { way: [0, 0, 1] as Triple, at: Infinity });
    const thumbs = [...MARKS.map((way) => [...way, 0.075]), ...kept.map(({ way, at }) => [...way, at === Infinity ? 0 : 0.13 * settle((time - at) / 0.35)]), [...hand.current.way, hand.current.deep]].flat();
    gl.uniform2fv(uniform("uTurn"), turnAt(time));
    gl.uniform4f(uniform("uBall"), (spot.left - box.left + spot.width / 2) * scale, height - (spot.top - box.top + spot.height / 2) * scale, spot.width * 0.4 * scale, jolt);
    gl.uniform1f(uniform("uReach"), reach);
    gl.uniform4fv(uniform("uBits"), paste);
    gl.uniform4fv(uniform("uThumbs"), thumbs);
  }, 1.25);
  const follow = (event: PointerEvent) => Object.assign(hand.current, { x: event.clientX, y: event.clientY, on: event.pointerType === "mouse" });
  const press = (event: PointerEvent) => {
    const way = touch(event.clientX, event.clientY);
    if (way && !(event.target as Element).closest("a, button")) pressed.current = [...pressed.current, { way, at: clock.current }].slice(-2);
  };
  return (
    <section data-part="hero" onPointerMove={follow} onPointerDown={press} onPointerLeave={() => (hand.current.on = false)} className="relative overflow-hidden px-5 pt-8 pb-(--air) sm:px-8 lg:px-12">
      <div ref={host} aria-hidden className="absolute inset-0" />
      <div className="relative mx-auto max-w-(--wide)">{children(<div ref={seat} aria-hidden className="mx-auto aspect-square w-full max-w-[24rem] lg:max-w-[38rem]" />)}</div>
    </section>
  );
}

const DAB = "rounded-[52%_48%_57%_43%/46%_55%_45%_54%] shadow-[inset_-3px_-5px_8px_rgb(0_0_0/0.22),inset_3px_4px_7px_rgb(255_255_255/0.5)]";
const Dab = ({ source, className }: { source: number; className?: string }) => <span aria-hidden className={join(DAB, "inline-block shrink-0", className)} style={{ background: PASTES[source]?.paint }} />;

function Cascade({ order, onOrder }: { order: readonly number[]; onOrder: (order: readonly number[]) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const sum = total(order);
  useTour(host, [
    [2600, () => onOrder([3, 0, 1, 2])],
    [3200, () => onOrder(BEST)],
  ], 0.5);
  return (
    <div ref={host} data-part="demo" id="demo" className="mt-10 scroll-mt-20 rounded-(--round) border border-(--line) bg-(--card) px-2.5 py-4 min-[23rem]:px-4 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1">
        <h2 className="text-[1.375rem] font-semibold">Who has their address?</h2>
        <p aria-live="polite" className="text-[1.0625rem]"><b className="text-[1.75rem] font-bold tabular-nums">{sum}</b> credits, <span className="text-(--soft)">{sum === total(BEST) ? "as low as it goes" : `${sum - total(BEST)} too many`}</span></p>
        <Act kind="line" disabled={sum === total(BEST)} onClick={() => onOrder(BEST)} className="disabled:cursor-default disabled:opacity-50">Find the cheapest order</Act>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1 sm:grid-cols-[1.4fr_repeat(4,1fr)] sm:gap-2">
        <p className="col-span-full self-center px-1 text-[0.9375rem] text-(--soft) sm:col-span-1">Tap a source: it moves to the front.</p>
        {order.map((source, i) => (
          <button key={source} type="button" onClick={() => onOrder([source, ...order.filter((one) => one !== source)])} className={join(RING, "flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-[18px] border border-(--line) bg-(--paper) px-1.5 py-2 text-start leading-tight transition-colors duration-150 motion-reduce:transition-none hover:border-(--ink) sm:flex-row sm:items-center sm:justify-start sm:gap-2.5 sm:px-3")}>
            <Dab source={source} className="size-5 max-sm:mb-1" />
            <span className="min-w-0"><span className="block text-[0.8125rem] font-semibold min-[23rem]:text-[0.875rem] sm:text-[0.9375rem]">{PASTES[source]?.name}</span><span className="text-[0.875rem] text-(--soft)">{PASTES[source]?.cost} <span className="max-sm:hidden">per question</span><span className="sr-only">{i === 0 ? ", asked first" : ", ask it first"}</span></span></span>
          </button>
        ))}
      </div>
      <ul key={order.join("")} className="mt-2">
        {LEADS.map(({ who, house, known }, row) => {
          const { asked, by } = pour(known, order);
          return (
            <li key={who} className="grid min-h-12 grid-cols-4 items-center gap-x-1 border-t border-(--line) py-1.5 sm:grid-cols-[1.4fr_repeat(4,1fr)] sm:gap-x-2">
              <span className="col-span-full px-1 leading-tight sm:col-span-1"><b className="font-semibold">{who}</b> <span className="text-(--soft)">{house}</span></span>
              {by < 0 && <span className="sr-only">Nobody knows.</span>}
              {order.map((source, i) => (
                <span key={source} className="flex min-h-9 items-center px-1.5 text-[0.9375rem] transition-[opacity,scale] duration-300 motion-reduce:transition-none starting:scale-50 starting:opacity-0 sm:px-3" style={{ transitionDelay: `${row * 130 + i * 90}ms` }}>
                  {source === by ? <><Dab source={source} className="me-1.5 size-5 sm:me-2 sm:size-7" /><b className="font-semibold">yes</b></> : asked.includes(source) ? <span className="text-(--soft)">no</span> : <span className="sr-only">not asked</span>}
                </span>
              ))}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Twenty-four coils of clay: one per possible order, one section per source, as tall as what it costs. */
function Coils({ order, onOrder }: { order: readonly number[]; onOrder: (order: readonly number[]) => void }) {
  const at = ORDERS.findIndex((one) => one.join() === order.join());
  const most = total(ORDERS.at(-1) ?? order);
  const said = order.map((source) => PASTES[source]?.name.toLowerCase()).join(", then ");
  return (
    <Part name="extra" tone="card">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.3fr_1fr]">
        <Title>Four sources, <span className="whitespace-nowrap">twenty-four</span> orders, and the price nearly doubles</Title>
        <Lead>Starting with the cheapest source seems like the obvious move. On these six names, that’s three credits too many: a source that knows nothing still costs, even when it costs little.</Lead>
      </div>
      <div aria-hidden className="mt-12 flex h-72 items-end gap-[0.4%] sm:gap-2">
        {ORDERS.map((one, i) => (
          <div key={one.join()} className={join("flex h-full flex-1 flex-col justify-end gap-0.5 transition-opacity duration-200 motion-reduce:transition-none", i === at ? "" : "opacity-45")}>
            {i === at && <b className="mb-1 text-center text-[1.125rem] font-bold tabular-nums">{total(one)}</b>}
            {bill(one).map((part, source) => part > 0 && <span key={source} className="w-full rounded-[10px] shadow-[inset_-2px_-3px_5px_rgb(0_0_0/0.2),inset_2px_3px_5px_rgb(255_255_255/0.5)]" style={{ height: `${(part / most) * 86}%`, background: PASTES[source]?.paint }} />)}
          </div>
        ))}
      </div>
      <Dial className="mt-5" label="Cheapest to most expensive" shown={`${total(order)} credits`} value={at} min={0} max={23} onChange={(value) => onOrder(ORDERS[value] ?? BEST)} />
      <p aria-live="polite" className="mt-2 text-[1.125rem]"><span className="first-letter:uppercase inline-block">{said}.</span></p>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">{PASTES.map(({ name }, source) => <li key={name} className="flex items-center gap-2"><Dab source={source} className="size-4.5" />{name}, <span className="tabular-nums">{bill(order)[source]} {bill(order)[source] === 1 ? "credit" : "credits"}</span></li>)}</ul>
    </Part>
  );
}

/** A small clay object: the filter puffs up the edges, lights them without blackening them and leaves them a slight wobble. */
const Toy = ({ ground, children }: { ground: string; children: ReactNode }) => (
  <svg viewBox="0 0 240 160" aria-hidden className="w-full rounded-[20px]" style={{ background: ground }}>
    <ellipse cx="124" cy="140" rx="84" ry="9" fill="#17262e" opacity="0.16" />
    <g filter="url(#glaise-pate)">{children}</g>
  </svg>
);
const Kiln = () => (
  <svg aria-hidden className="absolute size-0">
    <filter id="glaise-pate" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="8" result="grain" />
      <feDisplacementMap in="SourceGraphic" in2="grain" scale="7" xChannelSelector="R" yChannelSelector="G" result="cut" />
      <feGaussianBlur in="cut" stdDeviation="0.6" result="soft" />
      <feGaussianBlur in="cut" stdDeviation="5" result="puff" />
      <feDiffuseLighting in="puff" surfaceScale="7" diffuseConstant="1.25" lightingColor="#fff6ea"><feDistantLight azimuth="236" elevation="50" /></feDiffuseLighting>
      <feColorMatrix values="0.76 0 0 0 0.28  0 0.76 0 0 0.26  0 0 0.76 0 0.32  0 0 0 1 0" result="lamp" />
      <feBlend in="lamp" in2="soft" mode="multiply" result="paint" />
      <feSpecularLighting in="puff" surfaceScale="7" specularConstant="0.5" specularExponent="22" lightingColor="#ffffff" result="shine"><feDistantLight azimuth="236" elevation="42" /></feSpecularLighting>
      <feBlend in="shine" in2="paint" mode="screen" />
      <feComposite in2="soft" operator="in" />
    </filter>
  </svg>
);
const RAW = "#d3c8b8";

export function GlaisePage() {
  const [order, setOrder] = useState<readonly number[]>([0, 1, 2, 3]);
  const [found, setFound] = useState(() => LEADS.slice(0, 5).map(({ known }) => ({ by: pour(known, [0, 1, 2, 3]).by, wait: 0 })));
  const change = (next: readonly number[]) => {
    setOrder(next);
    setFound(LEADS.slice(0, 5).map(({ known }, row) => ({ by: pour(known, next).by, wait: row * 0.13 })));
  };
  const each = total(order) / LEADS.length;
  const euros = (names: number) => Math.round(names * each * 0.02).toLocaleString("en-US");
  const mark = <span aria-hidden className={join(DAB, "size-6 bg-(--tint)")} />;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <Kiln />
      <NavPill name="Glaise" mark={mark} links={[["The cascade", "#demo"], ["The clay", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Knead a list", "#debut"]} />
      <main>
        <Lump found={found}>
          {(seat) => (
            <>
              <div className="grid items-center gap-x-8 lg:grid-cols-[1.08fr_1fr]">
                <div className="max-lg:text-center">
                  <h1 className="text-[clamp(3rem,7.2vw,6.25rem)] leading-[0.9] font-(--title-weight) tracking-[-0.05em]">A name goes in, a portrait comes out</h1>
                  <Lead className="mt-6 max-lg:mx-auto">Glaise fills in your records by asking your sources one after the other. As soon as one knows, we stop: the next ones cost nothing.</Lead>
                  <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 max-lg:justify-center"><Go href="#debut">Knead a list</Go><Go kind="bare" href="#demo">See the cascade</Go></p>
                </div>
                {seat}
              </div>
              <Cascade order={order} onOrder={change} />
            </>
          )}
        </Lump>
        <Coils order={order} onOrder={change} />
        <Strip
          title="A record is shaped, not bought ready-made"
          items={[
            { title: "A little flag on every answer", text: "Every piece of information keeps its source’s name and its date. If it’s wrong, you know who to tell.", figure: <Toy ground="#d5e6d9"><path d="M46 128c0-18 34-28 76-28s74 10 74 28-32 16-74 16-76 2-76-16z" fill="#35a06a" /><rect x="112" y="22" width="13" height="96" rx="6.5" fill={RAW} /><path d="M124 26c22-10 42 10 70 0v44c-28 10-48-10-70 0z" fill="#ee6547" /></Toy> },
            { title: "A hole stays a hole", text: "Nobody knows? The cell stays empty, and it shows. Glaise doesn’t guess an address from a first name.", figure: <Toy ground="#d3dff6"><path fillRule="evenodd" d="M104 24a56 56 0 100 112 56 56 0 000-112zm0 34a22 22 0 110 44 22 22 0 010-44z" fill="#2b63d9" /><circle cx="186" cy="118" r="20" fill={RAW} /></Toy> },
            { title: "Dry clay gets kneaded again", text: "Addresses age. After six months, the record asks again, starting with the source that answered last time.", figure: <Toy ground="#f7ebc4"><circle cx="120" cy="82" r="58" fill="#f4c22b" /><rect x="113" y="42" width="14" height="48" rx="7" fill="#17262e" /><rect x="114" y="76" width="42" height="14" rx="7" fill="#17262e" /></Toy> },
            { title: "Never pay twice", text: "A question asked less than six months ago comes back from your own stock. It’s free, and it says so right on it.", figure: <Toy ground="#f8dcd4">{[["#ee6547", 118], ["#f4c22b", 90], ["#2b63d9", 62], [RAW, 36]].map(([paint, y]) => <rect key={paint} x={66 + (Number(y) % 5) * 5} y={y} width="104" height="24" rx="12" fill={String(paint)} />)}</Toy> },
          ]}
        />
        <ProofWall
          tone="ink"
          title="Short lists, full records"
          voices={[
            { text: "We used to phone first, out of habit. Now we phone last, and people pick up because we know who we’re talking to.", who: "Lucie Abadie", role: "sales at Abadie Tileworks" },
            { text: "The hole is the best idea. Before, the software made things up.", who: "Moussa Diarra", role: "sales rep, Nile Papers" },
            { text: "I moved one source, the bill dropped by a third. I redid the math by hand, and it was right.", who: "Hanne Vogel", role: "manager of Vogel Workshop" },
            { text: "Three hundred craftspeople to invite, one morning, eleven addresses nowhere to be found. We went looking for those ourselves: with eleven, it’s a pleasure.", who: "Renaud Pic", role: "Rhine Crafts Fair" },
          ]}
          note="Sample quotes: these people and these companies are imaginary."
        />
        <PlanMeter
          title="The price follows your order"
          lead="No subscription. A credit is worth two cents, and the number of credits per name is the cascade’s, in the order you left it in above."
          dial={{ label: "Names to fill in each month", min: 100, max: 10000, step: 100, from: 1500, show: (value) => value.toLocaleString("en-US") }}
          price={(value) => `€${euros(value)}`}
          lines={(value) => [["Credits per name, in your order", each.toLocaleString("en-US", { maximumFractionDigits: 1 })], ["In the best order", (total(BEST) / LEADS.length).toLocaleString("en-US", { maximumFractionDigits: 1 })], ["Credits this month", Math.round(value * each).toLocaleString("en-US")]]}
          act="Knead a list"
          note="The six names are a sample. On your own list, Glaise redoes the math with a hundred names drawn at random, before billing anything at all."
        />
        <FaqTalk
          tone="card"
          title="Before you get your hands dirty"
          items={[
            ["Where do the addresses come from?", "From open registries, from directories you subscribe to and from the sites themselves. Never from a purchased list: if a source won’t say where it got the information, we don’t plug it in."],
            ["Can people object?", "Yes, with one word. The record is erased on your side and on ours, and the name stays on a do-not-contact list so it doesn’t come back through another source."],
            ["Can a source be wrong?", "Of course. You report it, it moves behind the others for that kind of question, and you get your credits back."],
            ["What about my own files?", "They’re the best sources, and they’re free. Put them first."],
          ]}
        />
        <EndCard title="Give us six names" lead="You’ll see the order that suits you, and what it costs, before handing over the rest." act={["Knead a list", "#haut"]} art={<div className="mx-auto mb-7 w-64"><Toy ground="transparent"><circle cx="104" cy="88" r="46" fill="#2b63d9" /><circle cx="146" cy="72" r="34" fill="#f4c22b" /><circle cx="128" cy="112" r="30" fill="#ee6547" /><circle cx="96" cy="58" r="24" fill="#35a06a" /></Toy></div>} />
      </main>
      <FootGiant name="Glaise" links={[["The cascade", "#demo"], ["The clay", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Glaise, its sources, its six names, its customers and its prices are imaginary. The cascade, the twenty-four orders and the price are calculated in the page, from this one small table." />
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
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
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

/** A centered frame that brings back a drawing from the top of the page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

/** You pick the question, the answer arrives as in a conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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
    const point = (event: globalThis.PointerEvent) => {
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
