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

/** Quatre sources, chacune sa pâte. Une question se paie, que la source sache ou non. */
const PASTES = [
  { name: "Registre", cost: 1, paint: "#2b63d9" },
  { name: "Annuaire", cost: 2, paint: "#f4c22b" },
  { name: "Leur site", cost: 3, paint: "#35a06a" },
  { name: "Un appel", cost: 12, paint: "#ee6547" },
] as const;
/** Qui connaît l'adresse de qui : une ligne par nom, une case par source. */
const LEADS = [
  { who: "Odile Ferrand", house: "Moulins Ferrand", known: [1, 0, 0, 1] },
  { who: "Karim Saïdi", house: "Verrerie Saïdi", known: [0, 1, 1, 0] },
  { who: "Greta Lindqvist", house: "Scierie du Lac", known: [1, 1, 0, 0] },
  { who: "Théo Nakache", house: "Radio Nakache", known: [0, 0, 0, 1] },
  { who: "Maëlle Corre", house: "Chantiers Corre", known: [0, 0, 1, 1] },
  { who: "Ignacio Vidal", house: "Huiles Vidal", known: [0, 0, 0, 0] },
] as const;
/** La cascade d'un nom : les sources interrogées, et celle qui a su. */
function pour(known: readonly number[], order: readonly number[]) {
  const stop = order.findIndex((source) => known[source]);
  const asked = stop < 0 ? order : order.slice(0, stop + 1);
  return { asked, by: stop < 0 ? -1 : (order[stop] ?? -1), cost: asked.reduce((sum, source) => sum + (PASTES[source]?.cost ?? 0), 0) };
}
/** Ce que coûte la liste entière dans cet ordre, source par source. */
const bill = (order: readonly number[]) => PASTES.map(({ cost }, source) => LEADS.filter(({ known }) => pour(known, order).asked.includes(source)).length * cost);
const total = (order: readonly number[]) => bill(order).reduce((sum, part) => sum + part, 0);
const shuffles = (rest: readonly number[]): number[][] => (rest.length ? rest.flatMap((one) => shuffles(rest.filter((other) => other !== one)).map((tail) => [one, ...tail])) : [[]]);
/** Les vingt-quatre ordres possibles, du moins cher au plus cher. */
const ORDERS = shuffles([0, 1, 2, 3]).sort((a, b) => total(a) - total(b));
const BEST = ORDERS[0] ?? [0, 1, 2, 3];

const DOUGH = `#version 300 es
precision highp float;
uniform vec2 uRes, uTurn;
uniform vec4 uBall;      // centre et rayon en pixels, puis la secousse d'un morceau qui arrive
uniform float uReach;
uniform vec4 uBits[5];   // pâte, puis avancée : 0 au loin, 1 fondu dans la boule
uniform vec4 uThumbs[6]; // où le doigt appuie, et de combien
out vec4 color;
const vec3 SEATS[5] = vec3[5](vec3(-.6, .4, .69), vec3(.32, .74, .6), vec3(.84, -.02, .54), vec3(-.2, -.42, .89), vec3(.5, -.66, .56));
float hash(vec3 p) { p = fract(p * .3183099 + .1) * 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f *= f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
             mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}
/* La boule, roulée à la main, et ses morceaux : ils s'aplatissent en touchant. */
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
/* Le grain de la pâte, et les sillons du doigt au fond de chaque creux. */
float full(vec3 q) {
  vec3 n = normalize(q), skin;
  float d = shape(q, skin) + .014 * noise(q * 6.) + .004 * noise(q * 24.);
  for (int i = 0; i < 6; i++) {
    vec3 way = uThumbs[i].xyz;
    float far = distance(n, way);
    if (far > .36) continue;
    vec3 side = normalize(cross(way, vec3(.35, 1., .1)));
    vec2 u = vec2(dot(n, side), dot(n, cross(way, side)));
    // Une boucle : les sillons montent, tournent, redescendent, et le grain les interrompt.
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
  // La table : une ombre large du côté opposé à la lampe, une ombre serrée sous la boule.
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
  // Le bord s'estompe sur un pixel : un shader n'a pas d'autre anticrénelage.
  float cover = clamp(1.5 - best * uBall.z, 0., 1.);
  if (cover <= 0.) return;
  vec2 e = vec2(1., -1.) * .004;
  vec3 m = normalize(e.xyy * full(at + e.xyy) + e.yyx * full(at + e.yyx) + e.yxy * full(at + e.yxy) + e.xxx * full(at + e.xxx));
  vec3 n = m * turn, w = at * turn, other, sun = normalize(vec3(-.52, .72, .62));
  float open = clamp(.3 + .7 * shape(at + m * .17, other) / .17, 0., 1.);
  // Le bord d'un morceau n'est jamais droit : on lit la couleur un peu à côté.
  shape(at + .045 * vec3(noise(at * 8.) - .5, noise(at * 8. + 7.) - .5, 0.), skin);
  skin *= .88 + .24 * noise(at * 4.);
  float wrap = clamp((dot(n, sun) + .2) / 1.2, 0., 1.);
  vec3 lit = skin * (wrap * open * vec3(1.25, 1.14, 1.) + (.5 + .5 * n.y) * open * vec3(.3, .39, .48) + (.5 - .5 * n.y) * smoothstep(-1.3, .3, w.y) * vec3(.2, .22, .23));
  lit += .09 * pow(max(dot(n, normalize(sun + eye)), 0.), 24.) + skin * .22 * pow(1. - max(dot(n, eye), 0.), 3.);
  color = mix(color, vec4(pow(lit, vec3(.4545)), 1.), cover);
}`;

type Triple = readonly [number, number, number];
/** Une couleur en lumière, comme le shader la mélange. */
const light = (hex: string) => [1, 3, 5].map((at) => (Number.parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2);
/** Trois empreintes laissées avant votre arrivée. */
const MARKS: readonly Triple[] = [[-0.16, 0.08, 0.98], [0.5, 0.36, 0.79], [0.16, -0.6, 0.78]];
const settle = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** La boule : un morceau par nom trouvé, de la pâte de la source qui a répondu. Le pointeur l'enfonce, un clic y laisse son empreinte. */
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
  /** L'endroit de la boule sous le doigt, dans le repère de la boule. */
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
        <h2 className="text-[1.375rem] font-semibold">Qui a leur adresse&nbsp;?</h2>
        <p aria-live="polite" className="text-[1.0625rem]"><b className="text-[1.75rem] font-bold tabular-nums">{sum}</b> crédits, <span className="text-(--soft)">{sum === total(BEST) ? "on ne fera pas moins" : `${sum - total(BEST)} de trop`}</span></p>
        <Act kind="line" disabled={sum === total(BEST)} onClick={() => onOrder(BEST)} className="disabled:cursor-default disabled:opacity-50">Trouver l’ordre le moins cher</Act>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1 sm:grid-cols-[1.4fr_repeat(4,1fr)] sm:gap-2">
        <p className="col-span-full self-center px-1 text-[0.9375rem] text-(--soft) sm:col-span-1">Touchez une source&nbsp;: elle passe devant.</p>
        {order.map((source, i) => (
          <button key={source} type="button" onClick={() => onOrder([source, ...order.filter((one) => one !== source)])} className={join(RING, "flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-[18px] border border-(--line) bg-(--paper) px-1.5 py-2 text-start leading-tight transition-colors duration-150 motion-reduce:transition-none hover:border-(--ink) sm:flex-row sm:items-center sm:justify-start sm:gap-2.5 sm:px-3")}>
            <Dab source={source} className="size-5 max-sm:mb-1" />
            <span className="min-w-0"><span className="block text-[0.8125rem] font-semibold min-[23rem]:text-[0.875rem] sm:text-[0.9375rem]">{PASTES[source]?.name}</span><span className="text-[0.875rem] text-(--soft)">{PASTES[source]?.cost} <span className="max-sm:hidden">par question</span><span className="sr-only">{i === 0 ? ", interrogée en premier" : ", la mettre en premier"}</span></span></span>
          </button>
        ))}
      </div>
      <ul key={order.join("")} className="mt-2">
        {LEADS.map(({ who, house, known }, row) => {
          const { asked, by } = pour(known, order);
          return (
            <li key={who} className="grid min-h-12 grid-cols-4 items-center gap-x-1 border-t border-(--line) py-1.5 sm:grid-cols-[1.4fr_repeat(4,1fr)] sm:gap-x-2">
              <span className="col-span-full px-1 leading-tight sm:col-span-1"><b className="font-semibold">{who}</b> <span className="text-(--soft)">{house}</span></span>
              {by < 0 && <span className="sr-only">Personne ne sait.</span>}
              {order.map((source, i) => (
                <span key={source} className="flex min-h-9 items-center px-1.5 text-[0.9375rem] transition-[opacity,scale] duration-300 motion-reduce:transition-none starting:scale-50 starting:opacity-0 sm:px-3" style={{ transitionDelay: `${row * 130 + i * 90}ms` }}>
                  {source === by ? <><Dab source={source} className="me-1.5 size-5 sm:me-2 sm:size-7" /><b className="font-semibold">oui</b></> : asked.includes(source) ? <span className="text-(--soft)">non</span> : <span className="sr-only">pas interrogée</span>}
                </span>
              ))}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Vingt-quatre colombins : un par ordre possible, un tronçon par source, à la hauteur de ce qu'elle coûte. */
function Coils({ order, onOrder }: { order: readonly number[]; onOrder: (order: readonly number[]) => void }) {
  const at = ORDERS.findIndex((one) => one.join() === order.join());
  const most = total(ORDERS.at(-1) ?? order);
  const said = order.map((source) => PASTES[source]?.name.toLowerCase()).join(", puis ");
  return (
    <Part name="extra" tone="card">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.3fr_1fr]">
        <Title>Quatre sources, <span className="whitespace-nowrap">vingt-quatre</span> ordres, du simple au double</Title>
        <Lead>Commencer par la source la moins chère semble aller de soi. Sur ces six noms, c’est trois crédits de trop&nbsp;: une source qui ne sait rien coûte, même quand elle coûte peu.</Lead>
      </div>
      <div aria-hidden className="mt-12 flex h-72 items-end gap-[0.4%] sm:gap-2">
        {ORDERS.map((one, i) => (
          <div key={one.join()} className={join("flex h-full flex-1 flex-col justify-end gap-0.5 transition-opacity duration-200 motion-reduce:transition-none", i === at ? "" : "opacity-45")}>
            {i === at && <b className="mb-1 text-center text-[1.125rem] font-bold tabular-nums">{total(one)}</b>}
            {bill(one).map((part, source) => part > 0 && <span key={source} className="w-full rounded-[10px] shadow-[inset_-2px_-3px_5px_rgb(0_0_0/0.2),inset_2px_3px_5px_rgb(255_255_255/0.5)]" style={{ height: `${(part / most) * 86}%`, background: PASTES[source]?.paint }} />)}
          </div>
        ))}
      </div>
      <Dial className="mt-5" label="Du moins cher au plus cher" shown={`${total(order)} crédits`} value={at} min={0} max={23} onChange={(value) => onOrder(ORDERS[value] ?? BEST)} />
      <p aria-live="polite" className="mt-2 text-[1.125rem]"><span className="first-letter:uppercase inline-block">{said}.</span></p>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">{PASTES.map(({ name }, source) => <li key={name} className="flex items-center gap-2"><Dab source={source} className="size-4.5" />{name}, <span className="tabular-nums">{bill(order)[source]} {bill(order)[source] === 1 ? "crédit" : "crédits"}</span></li>)}</ul>
    </Part>
  );
}

/** Un petit objet en pâte : le filtre gonfle les bords, les éclaire sans les noircir, et leur laisse un peu de tremblé. */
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
  const euros = (names: number) => Math.round(names * each * 0.02).toLocaleString("fr-FR");
  const mark = <span aria-hidden className={join(DAB, "size-6 bg-(--tint)")} />;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <Kiln />
      <NavPill name="Glaise" mark={mark} links={[["La cascade", "#demo"], ["La pâte", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Pétrir une liste", "#debut"]} />
      <main>
        <Lump found={found}>
          {(seat) => (
            <>
              <div className="grid items-center gap-x-8 lg:grid-cols-[1.08fr_1fr]">
                <div className="max-lg:text-center">
                  <h1 className="text-[clamp(3rem,7.2vw,6.25rem)] leading-[0.9] font-(--title-weight) tracking-[-0.05em]">Un nom au départ, un portrait à l’arrivée</h1>
                  <Lead className="mt-6 max-lg:mx-auto">Glaise complète vos fiches en interrogeant vos sources l’une après l’autre. Dès que l’une sait, on s’arrête&nbsp;: les suivantes ne coûtent rien.</Lead>
                  <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 max-lg:justify-center"><Go href="#debut">Pétrir une liste</Go><Go kind="bare" href="#demo">Voir la cascade</Go></p>
                </div>
                {seat}
              </div>
              <Cascade order={order} onOrder={change} />
            </>
          )}
        </Lump>
        <Coils order={order} onOrder={change} />
        <Strip
          title="Une fiche se modèle, elle ne s’achète pas toute faite"
          items={[
            { title: "Un petit drapeau par réponse", text: "Chaque information garde le nom de la source et la date. Si elle est fausse, vous savez à qui le dire.", figure: <Toy ground="#d5e6d9"><path d="M46 128c0-18 34-28 76-28s74 10 74 28-32 16-74 16-76 2-76-16z" fill="#35a06a" /><rect x="112" y="22" width="13" height="96" rx="6.5" fill={RAW} /><path d="M124 26c22-10 42 10 70 0v44c-28 10-48-10-70 0z" fill="#ee6547" /></Toy> },
            { title: "Un trou reste un trou", text: "Personne ne sait\u00a0? La case reste vide, et cela se voit. Glaise ne devine pas une adresse à partir d’un prénom.", figure: <Toy ground="#d3dff6"><path fillRule="evenodd" d="M104 24a56 56 0 100 112 56 56 0 000-112zm0 34a22 22 0 110 44 22 22 0 010-44z" fill="#2b63d9" /><circle cx="186" cy="118" r="20" fill={RAW} /></Toy> },
            { title: "Ce qui a séché se repétrit", text: "Une adresse vieillit. Passé six mois, la fiche redemande, en commençant par la source qui avait répondu.", figure: <Toy ground="#f7ebc4"><circle cx="120" cy="82" r="58" fill="#f4c22b" /><rect x="113" y="42" width="14" height="48" rx="7" fill="#17262e" /><rect x="114" y="76" width="42" height="14" rx="7" fill="#17262e" /></Toy> },
            { title: "Jamais payé deux fois", text: "Une question posée depuis moins de six mois revient de votre réserve. Elle est gratuite, et c’est écrit dessus.", figure: <Toy ground="#f8dcd4">{[["#ee6547", 118], ["#f4c22b", 90], ["#2b63d9", 62], [RAW, 36]].map(([paint, y]) => <rect key={paint} x={66 + (Number(y) % 5) * 5} y={y} width="104" height="24" rx="12" fill={String(paint)} />)}</Toy> },
          ]}
        />
        <ProofWall
          tone="ink"
          title="Des listes courtes, des fiches pleines"
          voices={[
            { text: "On téléphonait d’abord, par habitude. On téléphone maintenant en dernier, et les gens décrochent parce qu’on sait à qui on parle.", who: "Lucie Abadie", role: "ventes chez Tuilerie Abadie" },
            { text: "Le trou est la meilleure idée. Avant, le logiciel inventait.", who: "Moussa Diarra", role: "commercial, Papiers du Nil" },
            { text: "J’ai déplacé une source, la facture a baissé d’un tiers. J’ai refait le calcul à la main, il était juste.", who: "Hanne Vogel", role: "gérante de l’Atelier Vogel" },
            { text: "Trois cents artisans à inviter, une matinée, onze adresses introuvables. On les a cherchées nous-mêmes, à onze c’est agréable.", who: "Renaud Pic", role: "salon des Métiers du Rhin" },
          ]}
          note="Paroles d’exemple&nbsp;: ces personnes et ces maisons sont imaginaires."
        />
        <PlanMeter
          title="Le prix suit votre ordre"
          lead="Pas d’abonnement. Un crédit vaut deux centimes, et le nombre de crédits par nom est celui de la cascade, dans l’ordre que vous avez laissé plus haut."
          dial={{ label: "Noms à compléter chaque mois", min: 100, max: 10000, step: 100, from: 1500, show: (value) => value.toLocaleString("fr-FR") }}
          price={(value) => `${euros(value)}\u00a0€`}
          lines={(value) => [["Crédits par nom, dans votre ordre", each.toLocaleString("fr-FR", { maximumFractionDigits: 1 })], ["Dans le meilleur ordre", (total(BEST) / LEADS.length).toLocaleString("fr-FR", { maximumFractionDigits: 1 })], ["Crédits du mois", Math.round(value * each).toLocaleString("fr-FR")]]}
          act="Pétrir une liste"
          note="Les six noms servent d’échantillon. Sur votre liste, Glaise refait le calcul avec cent noms tirés au sort, avant de facturer quoi que ce soit."
        />
        <FaqTalk
          tone="card"
          title="Avant d’y mettre les mains"
          items={[
            ["D’où viennent les adresses\u00a0?", "De registres ouverts, d’annuaires auxquels vous êtes abonné et des sites eux-mêmes. Jamais d’une liste achetée\u00a0: si une source ne dit pas d’où elle tient l’information, nous ne la branchons pas."],
            ["Les gens peuvent-ils s’opposer\u00a0?", "Oui, d’un mot. La fiche est effacée chez vous et chez nous, et le nom reste sur une liste rouge pour ne pas revenir par une autre source."],
            ["Une source peut-elle se tromper\u00a0?", "Bien sûr. Vous le signalez, elle passe derrière les autres pour ce genre de question, et vous récupérez vos crédits."],
            ["Et mes propres fichiers\u00a0?", "Ce sont les meilleures sources, et elles sont gratuites. Mettez-les devant."],
          ]}
        />
        <EndCard title="Donnez-nous six noms" lead="Vous verrez l’ordre qui vous convient, et ce qu’il coûte, avant de confier le reste." act={["Pétrir une liste", "#haut"]} art={<div className="mx-auto mb-7 w-64"><Toy ground="transparent"><circle cx="104" cy="88" r="46" fill="#2b63d9" /><circle cx="146" cy="72" r="34" fill="#f4c22b" /><circle cx="128" cy="112" r="30" fill="#ee6547" /><circle cx="96" cy="58" r="24" fill="#35a06a" /></Toy></div>} />
      </main>
      <FootGiant name="Glaise" links={[["La cascade", "#demo"], ["La pâte", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Glaise, ses sources, ses six noms, ses clients et ses prix sont imaginaires. La cascade, les vingt-quatre ordres et le prix sont calculés dans la page, à partir de ce petit tableau." />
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
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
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

/** Un cadre centré, qui reprend un dessin du haut de la page. */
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

/** On choisit la question, la réponse arrive comme dans une conversation. */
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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
