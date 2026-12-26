"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndCard, FootGiant } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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
