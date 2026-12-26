"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { EndCard, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Dial, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useGlide, useShader, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const LOOK: Look = {
  paper: "#4a0d22",
  card: "#5d1730",
  ink: "#ffeef0",
  soft: "#eab9c3",
  line: "#7f3149",
  tint: "#ffb3c1",
  onTint: "#4a0d22",
  display: "'Jost Variable', Jost, 'Century Gothic', sans-serif",
  text: "'Jost Variable', Jost, 'Century Gothic', sans-serif",
  dark: true,
  round: 24,
  press: 999,
  weight: 500,
  track: -0.035,
  lead: 1,
  size: 3.75,
};

const KINDS = ["meal", "trip", "app", "fun"] as const;
type Kind = (typeof KINDS)[number];
const NAMES: Record<Kind, string> = { meal: "Repas", trip: "Trajets", app: "Logiciels", fun: "Loisirs" };
/** Le fond et l'encre de chaque carte. */
const SKINS: Record<Kind, readonly [string, string]> = { meal: ["#f4bf5f", "#3a0a1b"], trip: ["#ffeef0", "#4a0d22"], app: ["#23050f", "#ffb3c1"], fun: ["#ef5a43", "#23050f"] };
const WEEK = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
interface Rule {
  cap: number;
  kinds: readonly Kind[];
  weekend: boolean;
}
interface Buy {
  what: string;
  kind: Kind;
  /** 0 pour dimanche. */
  day: number;
  price: number;
}
/** Tout est compté en centimes : une bourse ne perd pas un sou dans un arrondi. */
const MOST = 60_000;
const START: Rule = { cap: 30_000, kinds: ["meal", "trip", "app"], weekend: false };
const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}\u00a0€`;
/** La règle, dans l'ordre où elle se lit. Rien : l'achat passe. Sinon, la raison du refus. */
function refusal({ cap, kinds, weekend }: Rule, spent: number, { kind, day, price }: Buy): string {
  const left = Math.max(0, cap - spent);
  if (!cap) return "La bourse est fermée\u00a0: son plafond est à zéro.";
  if (!kinds.includes(kind)) return `Les ${NAMES[kind].toLowerCase()} ne sont pas permis à cette carte.`;
  if (!weekend && (day === 0 || day === 6)) return `Cette carte ne travaille pas le ${WEEK[day]}.`;
  return price > left ? `Il reste ${euros(left)}, l’achat en demande ${euros(price)}.` : "";
}
const TRIES: readonly Buy[] = [
  { what: "Déjeuner", kind: "meal", day: 2, price: 1_850 },
  { what: "Billet pour Brest", kind: "trip", day: 3, price: 12_900 },
  { what: "Logiciel de dessin", kind: "app", day: 4, price: 2_400 },
  { what: "Trampoline", kind: "fun", day: 5, price: 24_900 },
  { what: "Brunch", kind: "meal", day: 6, price: 4_600 },
  { what: "Taxi de nuit", kind: "trip", day: 0, price: 3_280 },
];

/** La bourse. `uBack` dessine la doublure, derrière les cartes ; sinon le satin, son cordon et ses glands, devant. */
const SATIN = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uOpen, uFull, uBack;
out vec4 color;
const float NECK = .545;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// La demi-largeur à chaque hauteur : le fond rond, le ventre, le col que serre le cordon, la collerette.
float wide(float y) {
  float neck = .04 + .2 * uOpen, belly = .285 + .085 * uFull;
  if (y > NECK) return neck + (.05 + .045 * uOpen) * sqrt((y - NECK) / .13);
  if (y > .26) { float t = (y - .26) / (NECK - .26); return mix(belly, neck, t * t * (3. - 2. * t)); }
  return belly * sqrt(max(1. - pow((.26 - y) / .215, 2.5), 0.));
}
// Les plis naissent au col et se perdent dans le ventre, chacun à sa longueur.
float folds(vec2 p) {
  float w = wide(p.y), a = asin(clamp(p.x / max(w, .001), -1., 1.)), d = NECK - p.y;
  float turn = a * 9. + (noise(vec2(a * 1.7 + 4., p.y * 2.5)) - .5) * 4.;
  float pleat = sin(turn) * .6 + sin(turn * 2.3 + 1.3) * .3 + sin(turn * 4.3) * .1;
  float reach = d > 0. ? exp(-d * mix(4., 12., noise(vec2(turn * .3, 2.)))) : 1.;
  float soft = noise(vec2(a * 2.4 + 1., p.y * 4.2 + a)) * .7 + noise(vec2(a * 5.5 - 3., p.y * 8.)) * .3;
  return pleat * .115 * w * reach + soft * .085 * smoothstep(-.02, .22, d) * (1.4 - uFull * .7);
}
vec3 satin(vec3 n) {
  vec3 key = normalize(vec3(-.55 + (uPointer.x - .5) * 1.5, .75 + (uPointer.y - .5) * .9, .85));
  float d = dot(n, key), h = max(dot(n, normalize(key + vec3(0, 0, 1))), 0.), side = max(dot(n, normalize(vec3(.95, -.1, .35))), 0.);
  vec3 c = mix(vec3(.33, .03, .12), vec3(.88, .35, .48), smoothstep(-.35, .55, d));
  c = mix(c, vec3(1., .67, .74), smoothstep(.35, 1., d));
  return c + vec3(1., .82, .84) * (pow(h, 10.) * .2 + pow(h, 46.) * .5) + vec3(.7, .12, .35) * pow(side, 2.5) * .45;
}
// La distance à une corde courbe, la place le long, et de quel côté.
vec3 rope(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec3 best = vec3(9, 0, 1);
  vec2 last = a;
  for (int i = 1; i <= 18; i++) {
    float t = float(i) / 18.;
    vec2 q = mix(mix(a, b, t), mix(b, c, t), t), d = q - last, v = p - last;
    float k = clamp(dot(v, d) / dot(d, d), 0., 1.), l = length(v - d * k);
    if (l < best.x) best = vec3(l, t - (1. - k) / 18., sign(d.x * v.y - d.y * v.x));
    last = q;
  }
  return best;
}
// Trois torons d'or : u va de -1 à 1 en travers.
vec3 gold(float u, float along) {
  float round = sqrt(max(1. - u * u, 0.)), strand = 1. - abs(fract(along + u * .34) - .5) * 2.;
  return mix(vec3(.36, .15, .05), vec3(.98, .77, .42), round * smoothstep(0., .5, strand)) + vec3(1., .9, .7) * pow(round * smoothstep(.2, 1., strand), 5.) * .35;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x - uRes.x * .5, gl_FragCoord.y) / uRes.y;
  float px = 1.8 / uRes.y, e = .0016, w = wide(p.y), s = clamp(p.x / max(w, .0001), -.998, .998), z = sqrt(1. - s * s), a = asin(s);
  float slope = clamp((wide(p.y + e) - wide(p.y - e)) / (2. * e), -2.4, 2.4), front = uBack > .5 ? -1. : 1.;
  float rim = NECK + .125 + sin(a * 9. + 1.) * .008 + sin(a * 21.) * .003 - front * .045 * uOpen * z;
  float inside = smoothstep(px, -px, (abs(p.x) - w) / sqrt(1. + slope * slope)) * smoothstep(px, -px, p.y - rim) * step(.046, p.y);
  vec2 g = vec2(folds(p + vec2(e, 0)) - folds(p - vec2(e, 0)), folds(p + vec2(0, e)) - folds(p - vec2(0, e))) / (2. * e);
  vec3 c = satin(normalize(vec3(s, -slope, z) * vec3(front, front, 1) - vec3(g * z, 0)));
  if (uBack > .5) {
    color = vec4(c * mix(.1, .72, smoothstep(-.17, -.01, p.y - rim)), 1) * inside;
    return;
  }
  c *= (1. - .55 * exp(-abs(p.y - NECK) * 30.)) * mix(.55, 1., smoothstep(.03, .34, z));
  c = mix(c, vec3(1., .88, .89), smoothstep(-.012, -.002, p.y - rim) * .5);
  c = mix(c, vec3(1., .74, .8), .4 * exp(-dot(p - vec2(0, .29), (p - vec2(0, .29)) * vec2(28., 90.))));
  float hand = p.x < 0. ? -1. : 1., neck = .04 + .2 * uOpen;
  vec2 from = vec2(hand * (neck + .002), NECK), over = vec2(hand * (neck + .2), NECK + .05), to = vec2(hand * .325 + sin(uTime * 1.2 + hand) * .006, mix(.17, .36, uOpen) - hand * .012);
  c *= 1. - .45 * smoothstep(.034, 0., rope(p + vec2(-.008, .014), from, over, to).x);
  float cover = inside;
  // Le cordon fait le tour du col, puis pend de chaque côté.
  float u = (p.y - NECK + .012 * z * uOpen) / .0115, on = smoothstep(1.1, .9, abs(u)) * smoothstep(px, -px, abs(p.x) - neck - .008);
  c = mix(c, gold(u, a * 5.), on);
  cover = max(cover, on);
  vec3 r = rope(p, from, over, to);
  u = r.x * r.z / .0095;
  on = smoothstep(1.1, .9, abs(u));
  c = mix(c, gold(u, r.y * 24.), on);
  cover = max(cover, on);
  // Le gland : une boule, puis des fils.
  vec2 q = p - to;
  float thread = noise(vec2(q.x * 420., q.y * 5.)), half_ = .013 + .019 * smoothstep(-.026, -.075, q.y);
  on = smoothstep(px, -px, abs(q.x) - half_) * smoothstep(px, -px, q.y + .024) * smoothstep(-px, px, q.y + .128 - thread * .008);
  c = mix(c, mix(vec3(.4, .17, .06), vec3(1., .8, .46), thread * .75 + .35 * (1. - abs(q.x) / half_)) * mix(.72, 1.05, smoothstep(-.13, -.05, q.y)), on);
  cover = max(cover, on);
  u = length(q + vec2(0, .012)) / .0195;
  on = smoothstep(1.06, .94, u);
  c = mix(c, gold(u * .8, q.x * 30. + q.y * 26.), on);
  color = vec4(c, 1) * max(cover, on);
}`;

const Mark = ({ className = "size-7" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}><path d="M9 8C5 11 2.5 14 2.5 17.5 2.5 21 6 23 12 23s9.5-2 9.5-5.5C21.5 14 19 11 15 8l2.5-5.5L14 4l-2-2.5L10 4 6.5 2.5z" className="fill-(--tint)" /><path d="M7.5 8h9" stroke="#e8a83f" strokeWidth="2.4" strokeLinecap="round" /></svg>
);
/** Une carte, debout. Son numéro n'est fait que de zéros : personne ne peut s'en servir. */
const Plastic = ({ kind, className, style }: { kind: Kind; className: string; style?: CSSProperties }) => (
  <span aria-hidden className={join("flex flex-col justify-between rounded-[14px] p-3.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_14px_24px_-14px_rgb(20_2_8/0.9)]", className)} style={{ background: SKINS[kind][0], color: SKINS[kind][1], ...style }}>
    <span className="flex items-start justify-between text-[1.0625rem] leading-none font-semibold">{NAMES[kind]}<svg viewBox="0 0 20 16" className="h-4 w-5"><rect width="20" height="16" rx="3" fill="#e8c77d" /><path d="M0 5h7v6H0M20 5h-7v6h7M7 0v16M13 0v16" stroke="#3a0a1b" strokeOpacity=".5" fill="none" /></svg></span>
    <span className="text-[0.9375rem] leading-tight tabular-nums">0000 0000<br />0000 0000</span>
  </span>
);

/** Les réglages d'une carte. Les mêmes en haut de page et pour rejouer un mois. */
function Seam({ rule, onChange }: { rule: Rule; onChange: (rule: Rule) => void }) {
  return (
    <div className="grid gap-3">
      <Dial label="Plafond du mois" shown={euros(rule.cap)} value={rule.cap / 100} min={0} max={MOST / 100} step={20} onChange={(cap) => onChange({ ...rule, cap: cap * 100 })} />
      <div role="group" aria-label="Commerces permis" className="flex flex-wrap gap-2">
        {KINDS.map((kind) => {
          const on = rule.kinds.includes(kind);
          return (
            <button key={kind} type="button" aria-pressed={on} onClick={() => onChange({ ...rule, kinds: on ? rule.kinds.filter((one) => one !== kind) : [...rule.kinds, kind] })} className={join(RING, "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border ps-3 pe-4 transition-colors duration-150", on ? "border-(--soft) bg-(--card)" : "border-(--line) text-(--soft) line-through")}>
              <span className={join("h-6 w-4 rounded-[4px] border", on ? "border-transparent" : "border-dashed border-(--soft)")} style={on ? { background: SKINS[kind][0] } : undefined} />{NAMES[kind]}
            </button>
          );
        })}
      </div>
      <Flip label="Permise aussi le week-end" on={rule.weekend} onChange={(weekend) => onChange({ ...rule, weekend })} />
    </div>
  );
}

/** Monte puis redescend pendant que le compteur passe d'un entier au suivant. */
const bump = (count: number) => Math.sin((count % 1) * Math.PI);
function Purse() {
  const host = useRef<HTMLElement>(null);
  const lining = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const grip = useRef(0);
  const [rule, setRule] = useState(START);
  const [spent, setSpent] = useState(0);
  const [last, setLast] = useState<{ buy: Buy; no: string } | null>(null);
  const [count, setCount] = useState({ yes: 0, no: 0 });
  const left = Math.max(0, rule.cap - spent);
  const [rise, shake] = [bump(useGlide(count.yes, 1200)), useGlide(count.no, 800) % 1];
  const open = Math.max(0, useGlide(rule.cap / MOST, 700) - bump(shake) * 0.28);
  const full = useGlide(left / MOST, 900);
  const pose = (gl: WebGL2RenderingContext, uniform: (name: string) => WebGLUniformLocation | null, back: number) => {
    gl.uniform1f(uniform("uOpen"), open);
    gl.uniform1f(uniform("uFull"), full);
    gl.uniform1f(uniform("uBack"), back);
  };
  useShader(lining, SATIN, ({ gl, uniform }) => pose(gl, uniform, 1));
  useShader(front, SATIN, ({ gl, uniform }) => pose(gl, uniform, 0), 2);
  const pay = (buy: Buy | undefined) => {
    if (!buy) return;
    const no = refusal(rule, spent, buy);
    setLast({ buy, no });
    setCount((old) => (no ? { ...old, no: old.no + 1 } : { ...old, yes: old.yes + 1 }));
    if (!no) setSpent(spent + buy.price);
  };
  useTour(host, [[1500, () => pay(TRIES[0])], [2400, () => pay(TRIES[3])], [2800, () => pay(TRIES[4])], [2800, () => pay(TRIES[1])], [2200, () => setRule({ ...rule, cap: 16_000 })], [1300, () => pay(TRIES[2])], [3000, () => setRule({ ...rule, cap: 42_000 })]], 0.3);
  // Le gland suit la main : cinq euros par pixel, la course exacte du cordon.
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === "pointerdown") {
      event.currentTarget.setPointerCapture(event.pointerId);
      grip.current = event.clientY + rule.cap / 500;
    } else if (event.buttons) setRule({ ...rule, cap: Math.round(Math.min(MOST, Math.max(0, (grip.current - event.clientY) * 500)) / 2_000) * 2_000 });
  };
  const out = Math.min(1, Math.max(0, (open - 0.12) / 0.2));
  return (
    <section ref={host} data-part="hero" className="relative -mt-14 overflow-hidden bg-[radial-gradient(52%_62%_at_74%_46%,#8a2749,transparent)] px-5 pt-14 sm:px-8 lg:px-12">
      <div id="demo" data-part="demo" className="mx-auto grid max-w-(--wide) gap-x-10 pt-8 pb-12 lg:grid-cols-[1.02fr_1fr] lg:grid-rows-[auto_1fr_auto]">
        <div className="lg:pt-6">
          <h1 className="font-(family-name:--display) text-[clamp(3rem,17vw,4.75rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em] lg:text-[clamp(4.5rem,7.4vw,6.75rem)]">Tenez<br />les cordons<br />de la bourse</h1>
          <Lead className="mt-6 max-w-[31em]">Escarcelle donne à chacun une carte avec sa règle cousue dedans&nbsp;: un plafond, des commerces, des jours. Ce qui sort de la règle ne sort pas de la bourse.</Lead>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><Go href="#debut">Ouvrir une bourse</Go><Go kind="bare" href="#mois">Rejouer un mois entier</Go></p>
        </div>
        <div className="relative mx-auto mt-4 aspect-[0.94] w-full max-w-[38rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0" style={{ rotate: `${Math.sin(shake * Math.PI * 6) * (1 - shake) * 2.4}deg`, transformOrigin: "50% 60%" }}>
          <span aria-hidden className="absolute inset-x-[17%] bottom-[1.5%] h-[6%] rounded-[50%] bg-[#1d030b] opacity-70 blur-[16px]" />
          <div ref={lining} aria-hidden className="absolute inset-0" />
          {/* Les cartes passent par le col : elles ne se voient que dans la collerette, et au-dessus. */}
          <div className="absolute inset-0" style={{ clipPath: `polygon(-20% -20%, 120% -20%, ${59.6 + open * 26}% 33%, ${54.3 + open * 21}% 45.5%, ${45.7 - open * 21}% 45.5%, ${40.4 - open * 26}% 33%)` }}>{KINDS.map((kind, i) => {
            const shown = rule.kinds.includes(kind) ? out : 0;
            const pop = last?.buy.kind === kind && !last.no ? rise * 24 : 0;
            return <Plastic key={kind} kind={kind} className="absolute bottom-[47%] left-1/2 h-[37%] w-[24.5%] origin-bottom transition-[translate,rotate] duration-500 motion-reduce:transition-none max-[22rem]:[&>span:first-child]:text-[0.8125rem] max-sm:[&>span:last-child]:hidden" style={{ translate: `calc(-50% + ${(i - 1.5) * 28 * open}%) ${(1 - shown) * 82 - pop}%`, rotate: `${(i - 1.5) * 17 * open * shown}deg` }} />;
          })}</div>
          <div ref={front} aria-hidden className="absolute inset-0" />
          <p aria-live="polite" className="absolute inset-x-0 bottom-[19%] text-center text-[#4a0d22] [text-shadow:0_1px_0_rgb(255_238_240/0.75)]"><b className="block text-[clamp(2.75rem,5.4vw,4.75rem)] max-[22rem]:text-[2.25rem] leading-none font-semibold tracking-[-0.05em] tabular-nums">{euros(left)}</b><span className="text-[1.0625rem] font-semibold">restent ce mois-ci</span></p>
          {["start-[8%]", "end-[8%]"].map((side) => <div key={side} aria-hidden onPointerDown={pull} onPointerMove={pull} className={join("absolute w-[16%] cursor-ns-resize touch-none", side)} style={{ bottom: `${3 + open * 19}%`, height: "26%" }} />)}
        </div>
        <div className="mt-4 lg:order-last lg:col-span-2">
          <p tabIndex={-1} aria-live="polite" className="flex min-h-14 items-center gap-3 text-[1.125rem] outline-none leading-snug sm:text-[1.25rem]">
            {last && <span className={join("flex size-9 shrink-0 items-center justify-center rounded-full", last.no ? "bg-[#ef5a43] text-[#23050f]" : "bg-(--tint) text-(--on-tint)")}><Glyph name={last.no ? "cross" : "check"} /></span>}
            <span>{last ? <><b className="font-semibold">{last.buy.what}, {last.no ? "refusé" : "accepté"}.</b> {last.no || `${euros(last.buy.price)} sortent de la bourse.`}</> : "Essayez un achat\u00a0: la règle répond avant la caisse."}</span>
            {spent > 0 && <Act kind="bare" className="ms-auto shrink-0" onClick={(event) => { event.currentTarget.parentElement?.focus(); setSpent(0); setLast(null); }}>Nouveau mois</Act>}
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {TRIES.map((buy) => (
              <li key={buy.what}>
                <button type="button" onClick={() => pay(buy)} className={join(RING, "flex h-full w-full cursor-pointer flex-col rounded-[14px] border border-(--line) bg-(--card) px-4 py-3 text-start leading-snug transition-colors duration-150 hover:border-(--soft)")}>
                  <span className="font-semibold">{buy.what}</span><span className="text-(--soft)">{NAMES[buy.kind]}, {WEEK[buy.day]}</span><span className="mt-1.5 text-[1.25rem] tabular-nums">{euros(buy.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-8 self-end lg:max-w-[29rem]"><Seam rule={rule} onChange={setRule} /></div>
      </div>
    </section>
  );
}

/** Octobre 2026, qui commence un jeudi : le jour, le commerce, la somme en centimes. */
const OCTOBER = ([[1, 0, 1650], [1, 1, 3240], [2, 0, 2280], [3, 3, 5900], [5, 1, 11800], [6, 0, 1420], [7, 2, 2400], [8, 0, 3160], [9, 1, 2750], [10, 0, 4600], [12, 0, 1890], [13, 2, 4900], [14, 0, 2140], [14, 1, 7600], [15, 3, 3500], [16, 0, 5830], [17, 1, 3280], [19, 0, 1560], [20, 1, 9400], [21, 0, 2490], [22, 2, 1200], [23, 0, 6480], [24, 3, 8200], [26, 0, 1730], [27, 1, 4150], [28, 0, 2620], [29, 2, 3600], [30, 0, 7150], [31, 0, 3900]] as const).map(([date, kind, price]) => ({ date, buy: { what: "", kind: KINDS[kind], day: (date + 3) % 7, price } }));
/** Le mois passé sous une règle : chaque achat, ce qui l’arrête s’il ne passe pas, et le total dépensé. */
function under(rule: Rule) {
  let spent = 0;
  const month = OCTOBER.map(({ date, buy }) => {
    const no = refusal(rule, spent, buy);
    if (!no) spent += buy.price;
    return { date, buy, no };
  });
  return { month, spent };
}
function Replay() {
  const [rule, setRule] = useState<Rule>({ ...START, cap: 48_000 });
  const { month, spent } = under(rule);
  const stopped = month.filter(({ no }) => no);
  const passed = month.length - stopped.length;
  return (
    <Part name="extra" id="mois" tone="card" inner="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
      <div>
        <Title>Rejouez octobre avant de décider</Title>
        <Lead className="mt-5 mb-8">Passez votre règle sur un mois déjà vécu. Une pièce vide, c’est un achat qu’elle aurait arrêté&nbsp;: mieux vaut l’apprendre ici qu’au comptoir.</Lead>
        <Seam rule={rule} onChange={setRule} />
      </div>
      <div>
        <ol className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((day) => <li key={day} aria-hidden className="pb-1 text-center text-[0.9375rem] text-(--soft)">{day}</li>)}
          {Array.from({ length: 31 }, (_, i) => i + 1).map((date) => (
            <li key={date} style={date === 1 ? { gridColumnStart: 4 } : undefined} className={join("flex min-h-[4.25rem] flex-col items-center gap-1 rounded-[10px] py-1 sm:min-h-[5.5rem]", (date + 3) % 7 % 6 ? "bg-(--paper)/60" : "bg-(--paper)/25")}>
              <span className="text-[0.8125rem] text-(--soft)">{date}</span>
              {month.filter((one) => one.date === date).map(({ buy, no }) => {
                const size = 13 + Math.sqrt(buy.price / 100) * 2.5;
                return <span key={buy.price} title={`${NAMES[buy.kind]}, ${euros(buy.price)}`} className={join("flex shrink-0 items-center justify-center rounded-full border transition-colors duration-300", no ? "border-dashed border-(--soft) text-(--soft)" : "border-transparent shadow-[inset_-2px_-3px_5px_rgb(35_5_15/0.35),inset_2px_2px_3px_rgb(255_255_255/0.5)]")} style={{ width: size, height: size, background: no ? undefined : SKINS[buy.kind][0] }}>{no && <Glyph name="cross" className="size-3!" />}<span className="sr-only">{`${NAMES[buy.kind]}, ${euros(buy.price)}`} {no && "refusé"}</span></span>;
              })}
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="mt-6 text-[1.375rem] leading-snug"><b className="font-semibold">{passed ? `${passed}\u00a0achat${passed > 1 ? "s passent" : " passe"}, ${euros(spent)}.` : "Aucun achat ne passe."}</b> {stopped.length ? `${stopped.length} ${stopped.length > 1 ? "auraient" : "aurait"} demandé un coup de fil.` : "Aucun n’aurait été arrêté."}</p>
        <ul className="mt-3 text-(--soft)">{stopped.slice(0, 3).map(({ date, no }, i) => <li key={i} className="border-b border-(--line) py-2">Le {date === 1 ? "1er" : date}&nbsp;: {no[0]?.toLowerCase()}{no.slice(1)}</li>)}{stopped.length > 3 && <li className="py-2">Et {stopped.length - 3} de plus.</li>}</ul>
      </div>
    </Part>
  );
}

/** Une carte, et ce qu'elle a à dire. */
const Pocket = ({ kind, rows }: { kind: Kind; rows: readonly (readonly [string, string])[] }) => (
  <div className="grid min-h-96 items-center gap-10 overflow-hidden rounded-(--round) bg-[linear-gradient(115deg,#ffb3c1,#f78fa3_38%,#ffd3da_46%,#e56f89_70%,#ffb3c1)] p-7 text-[#4a0d22] sm:grid-cols-[auto_1fr] sm:p-12">
    <Plastic kind={kind} className="h-64 w-40 -rotate-6" />
    <dl className="rounded-[16px] bg-[#fff6f7] px-5 py-2 text-[1.0625rem]">{rows.map(([what, much]) => <div key={what} className="flex justify-between gap-4 border-b border-[#f0c5cd] py-3 last:border-0"><dt>{what}</dt><dd className="text-end font-semibold tabular-nums">{much}</dd></div>)}</dl>
  </div>
);

export function EscarcellePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Escarcelle" mark={<Mark />} links={[["La bourse", "#demo"], ["Rejouer un mois", "#mois"], ["Les cartes", "#fonctions"], ["Tarifs", "#tarifs"]]} act={["Ouvrir une bourse", "#debut"]} />
      <main>
        <Purse />
        <ProofWall
          title="Ils ont tiré le cordon"
          note="Témoignages d’exemple&nbsp;: ces personnes sont imaginaires."
          tone="tint"
          voices={[
            { text: "J’ai coupé une carte perdue depuis le quai. Celui qui l’avait trouvée n’a même pas eu son sandwich.", who: "Aurèle Tissot", role: "conducteur de travaux" },
            { text: "Le trampoline a été refusé. J’ai été déçue, puis j’ai relu ma propre règle.", who: "Paloma Riquet", role: "directrice de colonie" },
            { text: "Nos bénévoles avançaient l’argent des courses et n’osaient pas le redemander. Aujourd’hui la carte des courses ne connaît que l’épicerie, et tout le monde dort.", who: "Maud Escoffier", role: "régisseuse d’un festival" },
            { text: "Un abonnement oublié a cogné contre le plafond pendant trois mois. Personne n’est venu le réclamer.", who: "Idriss Vauquelin", role: "gérant d’un studio de son" },
            { text: "On ne se demande plus qui a le droit. C’est cousu dedans.", who: "Bastien Okoro", role: "chef de chantier" },
          ]}
        />
        <Tabs
          title="Une règle par poche"
          items={[
            { title: "Une carte pour chaque usage", text: "Une pour le train, une pour les logiciels, une pour le stagiaire. On en crée une en dix secondes, on la coupe plus vite encore.", figure: <Pocket kind="trip" rows={[["Portée par", "Nour, commerciale"], ["Permise pour", "Train, taxi, essence"], ["Plafond", "400\u00a0€ par mois"], ["Reste", "88\u00a0€"]]} /> },
            { title: "Un oui par téléphone", text: "Il manque quarante euros pour un billet\u00a0? La personne demande, vous répondez, la bourse s’ouvre pour cet achat et se referme.", figure: <Pocket kind="fun" rows={[["Demande", "Paloma, 249\u00a0€"], ["Pour", "Un trampoline"], ["Avec ce mot", "«\u00a0C’est pour les enfants\u00a0»"], ["Réponse", "Oui, une seule fois"]]} /> },
            { title: "Le reçu avant l’oubli", text: "La photo se prend devant la caisse. S’il en manque une, la carte la réclame avant de resservir\u00a0: elle a meilleure mémoire que nous.", figure: <Pocket kind="meal" rows={[["Déjeuner, mardi", "Reçu joint"], ["Café, mercredi", "Reçu joint"], ["Dîner, jeudi", "Photo attendue"], ["Carte", "En pause depuis 9\u00a0h"]]} /> },
            { title: "Un carnet pour la compta", text: "Chaque achat arrive avec sa catégorie, sa taxe et sa preuve. Il n’y a plus qu’à relire.", figure: <Pocket kind="app" rows={[["Logiciel de dessin", "24,00\u00a0€"], ["dont TVA à 20\u00a0%", "4,00\u00a0€"], ["Rangé dans", "Abonnements"], ["Reçu", "Joint"]]} /> },
          ]}
        />
        <Replay />
        <PlanCards
          title="Le prix de la bourse"
          lead="Les cartes sont comprises. On ne prend rien sur vos achats."
          best={1}
          plans={[
            { name: "Porte-monnaie", price: "0\u00a0€", per: "pour de bon", text: "Pour prêter une carte sans la surveiller.", points: ["Deux cartes", "Plafond et commerces", "Un mois rejoué à la fois"], act: "Ouvrir une bourse" },
            { name: "Besace", price: "24\u00a0€", per: "par mois", text: "Pour une équipe qui se déplace et qui déjeune.", points: ["Vingt cartes", "Jours et horaires", "Un oui par téléphone", "Carnet pour la compta"], act: "Prendre la besace" },
            { name: "Malle", price: "90\u00a0€", per: "par mois", text: "Pour plusieurs maisons sous le même toit.", points: ["Cartes sans limite", "Une règle par chantier", "Deux signatures au-delà d’une somme"], act: "Prendre la malle" },
          ]}
        />
        <FaqSplit
          title="Avant de délier"
          lead="Les questions que l’on pose avant de confier une carte à quelqu’un."
          items={[
            ["Qui fabrique les cartes\u00a0?", "Un établissement agréé, dont le nom figure au dos. Escarcelle écrit la règle et la fait respecter."],
            ["Et si un refus laisse quelqu’un en plan\u00a0?", "La raison s’affiche aussitôt, avec un bouton pour demander. Vous répondez de votre téléphone, la file n’a pas le temps de soupirer."],
            ["Et là où il n’y a pas de réseau\u00a0?", "Certains terminaux, à bord des trains ou des avions, acceptent sans rien demander. Ces achats se voient au retour, et sont signalés."],
            ["Une carte est perdue, que faire\u00a0?", "Tirez le cordon jusqu’au bout. Plafond à zéro, plus rien ne sort."],
          ]}
        />
        <EndCard
          title="Serrez le cordon, lâchez le reste"
          lead="La première carte se règle en deux minutes. Les suivantes recopient la première."
          act={["Ouvrir une bourse", "#haut"]}
          art={["top-0", "bottom-0 rotate-180"].map((edge) => <svg key={edge} viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden className={join("absolute inset-x-0 h-10 w-full overflow-visible fill-none sm:h-16 [&_path]:[vector-effect:non-scaling-stroke]", edge)}>{[["#7a4a14", 11], ["#f3c067", 8]].map(([gold, size]) => <path key={gold} d="M0 34C260 92 330 0 600 32s360 52 600 2" stroke={String(gold)} strokeWidth={size} strokeDasharray={size === 8 ? "9 3" : undefined} />)}</svg>)}
        />
      </main>
      <FootGiant name="Escarcelle" letter={0.5} links={[["La bourse", "#demo"], ["Rejouer un mois", "#mois"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Escarcelle, ses clients, ses prix et ses cartes sont imaginaires, et aucun achat n’a lieu. La règle, elle, est vraiment appliquée, dans l’ordre&nbsp;: le commerce, le jour, puis ce qui reste. Une escarcelle était une grande bourse que l’on portait à la ceinture." />
    </div>
  );
}
