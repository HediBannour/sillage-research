"use client";

import "@fontsource-variable/jost/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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
