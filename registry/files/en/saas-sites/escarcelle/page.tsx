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
const NAMES: Record<Kind, string> = { meal: "Meals", trip: "Trips", app: "Software", fun: "Fun" };
/** The background and the ink of each card. */
const SKINS: Record<Kind, readonly [string, string]> = { meal: ["#f4bf5f", "#3a0a1b"], trip: ["#ffeef0", "#4a0d22"], app: ["#23050f", "#ffb3c1"], fun: ["#ef5a43", "#23050f"] };
const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
interface Rule {
  cap: number;
  kinds: readonly Kind[];
  weekend: boolean;
}
interface Buy {
  what: string;
  kind: Kind;
  /** 0 is Sunday. */
  day: number;
  price: number;
}
/** Everything is counted in cents: a purse never loses a penny to rounding. */
const MOST = 60_000;
const START: Rule = { cap: 30_000, kinds: ["meal", "trip", "app"], weekend: false };
const euros = (cents: number) => `€${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
/** The rule, in the order it reads. Empty: the purchase goes through. Otherwise, the reason for the refusal. */
function refusal({ cap, kinds, weekend }: Rule, spent: number, { kind, day, price }: Buy): string {
  const left = Math.max(0, cap - spent);
  if (!cap) return "The purse is closed: its cap is set to zero.";
  if (!kinds.includes(kind)) return `This card does not cover ${NAMES[kind].toLowerCase()}.`;
  if (!weekend && (day === 0 || day === 6)) return `This card does not work on ${WEEK[day]}s.`;
  return price > left ? `There is ${euros(left)} left, the purchase needs ${euros(price)}.` : "";
}
const TRIES: readonly Buy[] = [
  { what: "Lunch", kind: "meal", day: 2, price: 1_850 },
  { what: "Ticket to Brest", kind: "trip", day: 3, price: 12_900 },
  { what: "Drawing app", kind: "app", day: 4, price: 2_400 },
  { what: "Trampoline", kind: "fun", day: 5, price: 24_900 },
  { what: "Brunch", kind: "meal", day: 6, price: 4_600 },
  { what: "Late-night cab", kind: "trip", day: 0, price: 3_280 },
];

/** The purse. `uBack` draws the lining, behind the cards; otherwise the satin, its string and its tassels, in front. */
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
// The half-width at each height: the round bottom, the belly, the neck that the string pulls tight, the ruffle.
float wide(float y) {
  float neck = .04 + .2 * uOpen, belly = .285 + .085 * uFull;
  if (y > NECK) return neck + (.05 + .045 * uOpen) * sqrt((y - NECK) / .13);
  if (y > .26) { float t = (y - .26) / (NECK - .26); return mix(belly, neck, t * t * (3. - 2. * t)); }
  return belly * sqrt(max(1. - pow((.26 - y) / .215, 2.5), 0.));
}
// The folds start at the neck and fade into the belly, each at its own length.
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
// The distance to a curved rope, the position along it, and on which side.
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
// Three strands of gold: u goes from -1 to 1 across.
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
  // The string goes around the neck, then hangs on each side.
  float u = (p.y - NECK + .012 * z * uOpen) / .0115, on = smoothstep(1.1, .9, abs(u)) * smoothstep(px, -px, abs(p.x) - neck - .008);
  c = mix(c, gold(u, a * 5.), on);
  cover = max(cover, on);
  vec3 r = rope(p, from, over, to);
  u = r.x * r.z / .0095;
  on = smoothstep(1.1, .9, abs(u));
  c = mix(c, gold(u, r.y * 24.), on);
  cover = max(cover, on);
  // The tassel: a ball, then threads.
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
/** A card, standing up. Its number is nothing but zeros: nobody can use it. */
const Plastic = ({ kind, className, style }: { kind: Kind; className: string; style?: CSSProperties }) => (
  <span aria-hidden className={join("flex flex-col justify-between rounded-[14px] p-3.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_14px_24px_-14px_rgb(20_2_8/0.9)]", className)} style={{ background: SKINS[kind][0], color: SKINS[kind][1], ...style }}>
    <span className="flex items-start justify-between text-[1.0625rem] leading-none font-semibold">{NAMES[kind]}<svg viewBox="0 0 20 16" className="h-4 w-5"><rect width="20" height="16" rx="3" fill="#e8c77d" /><path d="M0 5h7v6H0M20 5h-7v6h7M7 0v16M13 0v16" stroke="#3a0a1b" strokeOpacity=".5" fill="none" /></svg></span>
    <span className="text-[0.9375rem] leading-tight tabular-nums">0000 0000<br />0000 0000</span>
  </span>
);

/** The settings of a card. The same at the top of the page and for replaying a month. */
function Seam({ rule, onChange }: { rule: Rule; onChange: (rule: Rule) => void }) {
  return (
    <div className="grid gap-3">
      <Dial label="Monthly cap" shown={euros(rule.cap)} value={rule.cap / 100} min={0} max={MOST / 100} step={20} onChange={(cap) => onChange({ ...rule, cap: cap * 100 })} />
      <div role="group" aria-label="Merchants allowed" className="flex flex-wrap gap-2">
        {KINDS.map((kind) => {
          const on = rule.kinds.includes(kind);
          return (
            <button key={kind} type="button" aria-pressed={on} onClick={() => onChange({ ...rule, kinds: on ? rule.kinds.filter((one) => one !== kind) : [...rule.kinds, kind] })} className={join(RING, "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border ps-3 pe-4 transition-colors duration-150", on ? "border-(--soft) bg-(--card)" : "border-(--line) text-(--soft) line-through")}>
              <span className={join("h-6 w-4 rounded-[4px] border", on ? "border-transparent" : "border-dashed border-(--soft)")} style={on ? { background: SKINS[kind][0] } : undefined} />{NAMES[kind]}
            </button>
          );
        })}
      </div>
      <Flip label="Allowed on weekends too" on={rule.weekend} onChange={(weekend) => onChange({ ...rule, weekend })} />
    </div>
  );
}

/** Rises then falls while the counter goes from one whole number to the next. */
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
  // The tassel follows the hand: five euros per pixel, the exact travel of the string.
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
          <h1 className="font-(family-name:--display) text-[clamp(3rem,17vw,4.75rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em] lg:text-[clamp(4.5rem,7.4vw,6.75rem)]">Hold<br />the purse<br />strings</h1>
          <Lead className="mt-6 max-w-[31em]">Escarcelle gives everyone a card with its rule sewn in: a cap, certain merchants, certain days. What breaks the rule stays in the purse.</Lead>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><Go href="#debut">Open a purse</Go><Go kind="bare" href="#mois">Replay a whole month</Go></p>
        </div>
        <div className="relative mx-auto mt-4 aspect-[0.94] w-full max-w-[38rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0" style={{ rotate: `${Math.sin(shake * Math.PI * 6) * (1 - shake) * 2.4}deg`, transformOrigin: "50% 60%" }}>
          <span aria-hidden className="absolute inset-x-[17%] bottom-[1.5%] h-[6%] rounded-[50%] bg-[#1d030b] opacity-70 blur-[16px]" />
          <div ref={lining} aria-hidden className="absolute inset-0" />
          {/* The cards go through the neck: they only show inside the ruffle, and above it. */}
          <div className="absolute inset-0" style={{ clipPath: `polygon(-20% -20%, 120% -20%, ${59.6 + open * 26}% 33%, ${54.3 + open * 21}% 45.5%, ${45.7 - open * 21}% 45.5%, ${40.4 - open * 26}% 33%)` }}>{KINDS.map((kind, i) => {
            const shown = rule.kinds.includes(kind) ? out : 0;
            const pop = last?.buy.kind === kind && !last.no ? rise * 24 : 0;
            return <Plastic key={kind} kind={kind} className="absolute bottom-[47%] left-1/2 h-[37%] w-[24.5%] origin-bottom transition-[translate,rotate] duration-500 motion-reduce:transition-none max-[22rem]:[&>span:first-child]:text-[0.8125rem] max-sm:[&>span:last-child]:hidden" style={{ translate: `calc(-50% + ${(i - 1.5) * 28 * open}%) ${(1 - shown) * 82 - pop}%`, rotate: `${(i - 1.5) * 17 * open * shown}deg` }} />;
          })}</div>
          <div ref={front} aria-hidden className="absolute inset-0" />
          <p aria-live="polite" className="absolute inset-x-0 bottom-[19%] text-center text-[#4a0d22] [text-shadow:0_1px_0_rgb(255_238_240/0.75)]"><b className="block text-[clamp(2.75rem,5.4vw,4.75rem)] max-[22rem]:text-[2.25rem] leading-none font-semibold tracking-[-0.05em] tabular-nums">{euros(left)}</b><span className="text-[1.0625rem] font-semibold">left this month</span></p>
          {["start-[8%]", "end-[8%]"].map((side) => <div key={side} aria-hidden onPointerDown={pull} onPointerMove={pull} className={join("absolute w-[16%] cursor-ns-resize touch-none", side)} style={{ bottom: `${3 + open * 19}%`, height: "26%" }} />)}
        </div>
        <div className="mt-4 lg:order-last lg:col-span-2">
          <p tabIndex={-1} aria-live="polite" className="flex min-h-14 items-center gap-3 text-[1.125rem] outline-none leading-snug sm:text-[1.25rem]">
            {last && <span className={join("flex size-9 shrink-0 items-center justify-center rounded-full", last.no ? "bg-[#ef5a43] text-[#23050f]" : "bg-(--tint) text-(--on-tint)")}><Glyph name={last.no ? "cross" : "check"} /></span>}
            <span>{last ? <><b className="font-semibold">{last.buy.what}, {last.no ? "declined" : "approved"}.</b> {last.no || `${euros(last.buy.price)} leaves the purse.`}</> : "Try a purchase: the rule answers before the register does."}</span>
            {spent > 0 && <Act kind="bare" className="ms-auto shrink-0" onClick={(event) => { event.currentTarget.parentElement?.focus(); setSpent(0); setLast(null); }}>New month</Act>}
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

/** October 2026, which starts on a Thursday: the day, the merchant, the amount in cents. */
const OCTOBER = ([[1, 0, 1650], [1, 1, 3240], [2, 0, 2280], [3, 3, 5900], [5, 1, 11800], [6, 0, 1420], [7, 2, 2400], [8, 0, 3160], [9, 1, 2750], [10, 0, 4600], [12, 0, 1890], [13, 2, 4900], [14, 0, 2140], [14, 1, 7600], [15, 3, 3500], [16, 0, 5830], [17, 1, 3280], [19, 0, 1560], [20, 1, 9400], [21, 0, 2490], [22, 2, 1200], [23, 0, 6480], [24, 3, 8200], [26, 0, 1730], [27, 1, 4150], [28, 0, 2620], [29, 2, 3600], [30, 0, 7150], [31, 0, 3900]] as const).map(([date, kind, price]) => ({ date, buy: { what: "", kind: KINDS[kind], day: (date + 3) % 7, price } }));
/** The past month under a rule: each purchase, what stops it if it does not go through, and the total spent. */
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
        <Title>Replay October before you decide</Title>
        <Lead className="mt-5 mb-8">Run your rule over a month that already happened. An empty coin is a purchase it would have stopped: better to find out here than at the register.</Lead>
        <Seam rule={rule} onChange={setRule} />
      </div>
      <div>
        <ol className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <li key={day} aria-hidden className="pb-1 text-center text-[0.9375rem] text-(--soft)">{day}</li>)}
          {Array.from({ length: 31 }, (_, i) => i + 1).map((date) => (
            <li key={date} style={date === 1 ? { gridColumnStart: 4 } : undefined} className={join("flex min-h-[4.25rem] flex-col items-center gap-1 rounded-[10px] py-1 sm:min-h-[5.5rem]", (date + 3) % 7 % 6 ? "bg-(--paper)/60" : "bg-(--paper)/25")}>
              <span className="text-[0.8125rem] text-(--soft)">{date}</span>
              {month.filter((one) => one.date === date).map(({ buy, no }) => {
                const size = 13 + Math.sqrt(buy.price / 100) * 2.5;
                return <span key={buy.price} title={`${NAMES[buy.kind]}, ${euros(buy.price)}`} className={join("flex shrink-0 items-center justify-center rounded-full border transition-colors duration-300", no ? "border-dashed border-(--soft) text-(--soft)" : "border-transparent shadow-[inset_-2px_-3px_5px_rgb(35_5_15/0.35),inset_2px_2px_3px_rgb(255_255_255/0.5)]")} style={{ width: size, height: size, background: no ? undefined : SKINS[buy.kind][0] }}>{no && <Glyph name="cross" className="size-3!" />}<span className="sr-only">{`${NAMES[buy.kind]}, ${euros(buy.price)}`} {no && "declined"}</span></span>;
              })}
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="mt-6 text-[1.375rem] leading-snug"><b className="font-semibold">{passed ? `${passed}\u00a0purchase${passed > 1 ? "s go" : " goes"} through, ${euros(spent)}.` : "No purchase goes through."}</b> {stopped.length ? `${stopped.length} would have needed ${stopped.length > 1 ? "a phone call each" : "a phone call"}.` : "None would have been stopped."}</p>
        <ul className="mt-3 text-(--soft)">{stopped.slice(0, 3).map(({ date, no }, i) => <li key={i} className="border-b border-(--line) py-2">October {date === 1 ? "1" : date}: {no[0]?.toLowerCase()}{no.slice(1)}</li>)}{stopped.length > 3 && <li className="py-2">And {stopped.length - 3} more.</li>}</ul>
      </div>
    </Part>
  );
}

/** A card, and what it has to say. */
const Pocket = ({ kind, rows }: { kind: Kind; rows: readonly (readonly [string, string])[] }) => (
  <div className="grid min-h-96 items-center gap-10 overflow-hidden rounded-(--round) bg-[linear-gradient(115deg,#ffb3c1,#f78fa3_38%,#ffd3da_46%,#e56f89_70%,#ffb3c1)] p-7 text-[#4a0d22] sm:grid-cols-[auto_1fr] sm:p-12">
    <Plastic kind={kind} className="h-64 w-40 -rotate-6" />
    <dl className="rounded-[16px] bg-[#fff6f7] px-5 py-2 text-[1.0625rem]">{rows.map(([what, much]) => <div key={what} className="flex justify-between gap-4 border-b border-[#f0c5cd] py-3 last:border-0"><dt>{what}</dt><dd className="text-end font-semibold tabular-nums">{much}</dd></div>)}</dl>
  </div>
);

export function EscarcellePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Escarcelle" mark={<Mark />} links={[["The purse", "#demo"], ["Replay a month", "#mois"], ["The cards", "#fonctions"], ["Pricing", "#tarifs"]]} act={["Open a purse", "#debut"]} />
      <main>
        <Purse />
        <ProofWall
          title="They pulled the strings"
          note="Sample testimonials: these people are imaginary."
          tone="tint"
          voices={[
            { text: "I cut off a lost card from the station platform. Whoever found it didn’t even get a sandwich out of it.", who: "Aurèle Tissot", role: "site manager" },
            { text: "The trampoline was declined. I was disappointed, then I reread my own rule.", who: "Paloma Riquet", role: "summer camp director" },
            { text: "Our volunteers paid for the groceries themselves and didn’t dare ask for the money back. Now the grocery card only knows the grocery store, and everyone sleeps at night.", who: "Maud Escoffier", role: "festival stage manager" },
            { text: "A forgotten subscription banged against the cap for three months. Nobody ever came to claim it.", who: "Idriss Vauquelin", role: "recording studio owner" },
            { text: "Nobody asks who is allowed to spend anymore. It is sewn in.", who: "Bastien Okoro", role: "construction foreman" },
          ]}
        />
        <Tabs
          title="One rule per pocket"
          items={[
            { title: "One card for each use", text: "One for trains, one for software, one for the intern. You create a card in ten seconds, and cut it off even faster.", figure: <Pocket kind="trip" rows={[["Carried by", "Nour, sales"], ["Allowed for", "Train, taxi, gas"], ["Cap", "€400 per month"], ["Left", "€88"]]} /> },
            { title: "A yes by phone", text: "Forty euros short for a ticket? The person asks, you answer, the purse opens for that one purchase and closes again.", figure: <Pocket kind="fun" rows={[["Request", "Paloma, €249"], ["For", "A trampoline"], ["With this note", "“It’s for the kids”"], ["Answer", "Yes, just this once"]]} /> },
            { title: "The receipt before you forget", text: "The photo is taken at the register. If one is missing, the card asks for it before it works again: its memory is better than ours.", figure: <Pocket kind="meal" rows={[["Lunch, Tuesday", "Receipt attached"], ["Coffee, Wednesday", "Receipt attached"], ["Dinner, Thursday", "Waiting for a photo"], ["Card", "On hold since 9\u00a0am"]]} /> },
            { title: "A notebook for accounting", text: "Every purchase arrives with its category, its tax and its proof. All that is left is to read it over.", figure: <Pocket kind="app" rows={[["Drawing app", "€24.00"], ["including 20% VAT", "€4.00"], ["Filed under", "Subscriptions"], ["Receipt", "Attached"]]} /> },
          ]}
        />
        <Replay />
        <PlanCards
          title="The price of the purse"
          lead="Cards are included. We take nothing on your purchases."
          best={1}
          plans={[
            { name: "Coin purse", price: "€0", per: "for good", text: "For lending a card without watching over it.", points: ["Two cards", "Cap and merchants", "One month replayed at a time"], act: "Open a purse" },
            { name: "Satchel", price: "€24", per: "per month", text: "For a team that travels and has lunch.", points: ["Twenty cards", "Days and hours", "A yes by phone", "Notebook for accounting"], act: "Take the satchel" },
            { name: "Trunk", price: "€90", per: "per month", text: "For several companies under one roof.", points: ["Unlimited cards", "One rule per job site", "Two signatures above a set amount"], act: "Take the trunk" },
          ]}
        />
        <FaqSplit
          title="Before you loosen the strings"
          lead="The questions people ask before trusting someone with a card."
          items={[
            ["Who makes the cards?", "A licensed institution, named on the back. Escarcelle writes the rule and enforces it."],
            ["What if a refusal leaves someone stranded?", "The reason shows right away, with a button to ask. You answer from your phone, before the line has time to sigh."],
            ["What about places with no network?", "Some terminals, on trains or planes, accept without asking anyone. Those purchases show up once the card is back online, and are flagged."],
            ["A card is lost, now what?", "Pull the string all the way. Cap at zero, nothing comes out."],
          ]}
        />
        <EndCard
          title="Pull the string, let go of the rest"
          lead="The first card takes two minutes to set up. The next ones copy the first."
          act={["Open a purse", "#haut"]}
          art={["top-0", "bottom-0 rotate-180"].map((edge) => <svg key={edge} viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden className={join("absolute inset-x-0 h-10 w-full overflow-visible fill-none sm:h-16 [&_path]:[vector-effect:non-scaling-stroke]", edge)}>{[["#7a4a14", 11], ["#f3c067", 8]].map(([gold, size]) => <path key={gold} d="M0 34C260 92 330 0 600 32s360 52 600 2" stroke={String(gold)} strokeWidth={size} strokeDasharray={size === 8 ? "9 3" : undefined} />)}</svg>)}
        />
      </main>
      <FootGiant name="Escarcelle" letter={0.5} links={[["The purse", "#demo"], ["Replay a month", "#mois"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Escarcelle, its customers, its prices and its cards are imaginary, and no purchase takes place. The rule really is applied, in order: the merchant, the day, then what is left. An escarcelle was a large purse worn on the belt." />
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

/** Yes or no. The whole row responds. */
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** The title on the left, the questions on the right, folded. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Tabs: the name on the left, what it shows on the right. The arrow keys move from one to the next. */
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
  /** What follows the price: “per month”, “forever”. */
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

/** The plans side by side. The recommended one sits on the accent. */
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
