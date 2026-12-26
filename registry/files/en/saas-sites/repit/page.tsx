"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type MouseEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eeeaf7",
  card: "#f9f7fd",
  ink: "#241739",
  soft: "#5e5278",
  line: "#d3c9e8",
  tint: "#51358a",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, Georgia, serif",
  text: "'Newsreader Variable', Newsreader, Georgia, serif",
  round: 6,
  press: 999,
  weight: 400,
  track: -0.035,
  lead: 1,
  size: 4.25,
  wide: 80,
};

// --- The requests, and what to answer them with -------------------------------
type Gender = "ms" | "fs" | "fp";
const FORMS: Record<Gender, { it: string; one: string; have: string; went: string; first: string; box: string; blush: string }> = {
  ms: { it: "it", one: "will have it", have: "have it", went: "left", first: "the first one", box: "its box", blush: "is" },
  fs: { it: "it", one: "will have it", have: "have it", went: "left", first: "the first one", box: "its box", blush: "is" },
  fp: { it: "them", one: "will have them", have: "have them", went: "left", first: "the first ones", box: "their box", blush: "are" },
};
interface Demand {
  who: string;
  at: string;
  says: string;
  thing: string;
  form: Gender;
  num: number;
  price: number;
  /** Day it shipped, Monday is 0. */
  left: number;
}
const DEMANDS: readonly Demand[] = [
  { who: "Lucie Aubry", at: "8:12\u00a0am", says: "The teapot arrived with a chipped spout. It was a gift for Sunday.", thing: "your blue teapot", form: "fs", num: 4127, price: 46, left: 2 },
  { who: "Karim Haddad", at: "8:40\u00a0am", says: "Still nothing in sight. Where is my package?", thing: "your six plates", form: "fp", num: 4098, price: 84, left: 3 },
  { who: "Odile Perrin", at: "9:05\u00a0am", says: "Just a note to say thank you. The bowl is even lovelier in person.", thing: "your striped bowl", form: "ms", num: 4133, price: 19, left: 1 },
  { who: "Théo Lacroix", at: "9:31\u00a0am", says: "In the end it’s too big for my table. Can I get a refund?", thing: "your salad bowl", form: "ms", num: 4101, price: 52, left: 0 },
  { who: "Mina Oster", at: "10:02\u00a0am", says: "The handle broke on the second wash. I’m very disappointed.", thing: "your pitcher", form: "fs", num: 4119, price: 38, left: 1 },
  { who: "Samir Colin", at: "10:18\u00a0am", says: "Have you actually shipped the cups? I’m about to leave on a trip.", thing: "your two cups", form: "fp", num: 4140, price: 28, left: 2 },
  { who: "Anouk Weber", at: "10:44\u00a0am", says: "It came this morning, the pie is already in the oven. Kudos to the whole workshop!", thing: "your pie dish", form: "ms", num: 4090, price: 41, left: 0 },
  { who: "Paul Estève", at: "11:20\u00a0am", says: "The vase arrived in three pieces. It looks like a puzzle.", thing: "your vase", form: "ms", num: 4122, price: 63, left: 1 },
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
/** One business day, then the next: after Friday comes Monday. */
const workday = (day: number) => DAYS[day % 5] ?? "";
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type Reply = "sorry" | "where" | "back" | "thanks";
/** A filled-in field is kept in a pair of brackets: the page underlines it. */
type Bit = string | readonly [string];
const REPLIES: Record<Reply, (demand: Demand, first: string) => readonly Bit[]> = {
  sorry: ({ thing, form, num }, first) => ["Hello ", [first], ", I am so sorry about ", [thing], ". A replacement leaves tonight, under the same number, ", [`${num}`], ". Keep ", [FORMS[form].first], ", no need to send ", [FORMS[form].it], " back."],
  where: ({ thing, form, num, left }, first) => ["Hello ", [first], ", ", [thing], " ", [FORMS[form].went], " the workshop on ", [workday(left)], ". With two business days in transit, you ", [FORMS[form].one], " ", [workday(left + 2)], ". Your tracking number is ", [`${num}`], "."],
  back: ({ thing, form, price }, first) => ["Hello ", [first], ", no trouble at all. Put ", [thing], " back in ", [FORMS[form].box], ", a label is attached. As soon as I ", [FORMS[form].have], " in hand, ", [`€${price}`], " goes back to your card."],
  thanks: ({ thing, form }, first) => ["Hello ", [first], ", your note has been all around the workshop. ", [upper(thing)], " ", [FORMS[form].blush], " still blushing. See you soon."],
};
/** The first word recognized in the request suggests the reply. */
const HINTS: readonly (readonly [Reply, readonly string[]])[] = [["sorry", ["broke", "chipped", "pieces"]], ["back", ["refund", "too big"]], ["thanks", ["thank you", "kudos"]], ["where", ["where is", "shipped"]]];
const guess = (says: string): Reply => HINTS.find(([, clues]) => clues.some((clue) => says.toLowerCase().includes(clue)))?.[0] ?? "where";
const COUNT = ["Not one", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"] as const;

// --- The clothesline ----------------------------------------------------------
/** One piece of laundry per request: its place on the line, its width, its height, its pattern. The unit is the height of a large sheet. */
const LINEN: readonly (readonly [number, number, number, number])[] = [
  [0, 0.66, 0.84, 0], [0.8, 0.34, 0.68, 1], [1.27, 0.48, 0.64, 2], [1.88, 0.31, 0.33, 3], [2.32, 0.5, 0.6, 4], [2.95, 0.3, 0.42, 5], [3.38, 0.42, 0.5, 6], [3.93, 0.36, 0.72, 7],
];
const LONG = 4.29;
const pull = (x: number, at: number, span: number) => (x < at ? x * (span - at) : at * (span - x)) / span;
/** One rope, two pegs per piece: each weight pulls it down. The shader does the same math. */
const dip = (x: number, end: number, load: readonly number[]) => LINEN.reduce((sum, [at, w, h], i) => sum + 0.075 * (load[i] ?? 0) * w * h * (pull(x + end, at + end, LONG + end * 2) + pull(x + end, at + w + end, LONG + end * 2)), 0.03 * Math.max(0, x + end) * (1 - (x + end) / (LONG + end * 2)));

const CLOTHES = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uUnit, uTop, uShift, uEnd, uPhase, uDrift, uGust, uFly, uLoad[8], uGo[8];
out vec4 color;
const vec4 SET[8] = vec4[8](${LINEN.map((one) => `vec4(${one.map((n) => n.toFixed(3)).join(",")})`).join(",")});
const vec3 WHITE = vec3(.99, .985, 1.), PLUM = vec3(.318, .208, .541), LILAC = vec3(.77, .69, .94), DEEP = vec3(.2, .12, .34);
float pull(float x, float a, float l) { return (x < a ? x * (l - a) : a * (l - x)) / l; }
float rope(float x) {
  float l = ${LONG.toFixed(2)} + uEnd * 2.; x += uEnd;
  float y = uTop + .03 * max(0., x) * (1. - x / l);
  for (int i = 0; i < 8; i++) y += .075 * uLoad[i] * SET[i].y * SET[i].z * (pull(x, SET[i].x + uEnd, l) + pull(x, SET[i].x + SET[i].y + uEnd, l));
  return y;
}
/* We breathe in faster than we breathe out: four beats, then six. */
float breath(float at) { float f = fract(at); return f < .4 ? smoothstep(0., .4, f) : 1. - smoothstep(.4, 1., f); }
float folds(vec2 b, float s) {
  return (.5 * sin(b.x * 21. + s * 7. + b.y * 2.6 - uDrift * 1.2) + .32 * sin(b.x * 43. + s * 3. - b.y * 4. + uDrift * 1.7) + .16 * sin(b.x * 88. + s * 11. + b.y * 7.)) * (.3 + b.y * 1.3);
}
float band(float x, float at, float w) { return 1. - smoothstep(w, w + 1.4 / uUnit, abs(x - at)); }
/* Eight pieces, eight patterns, three purples. */
vec3 dye(int kind, vec2 b, vec2 s) {
  vec2 c = min(b, s - b);
  if (kind == 0) return mix(WHITE, LILAC, .8 * max(band(b.y, s.y - .075, .004), band(b.y, s.y - .095, .002)));
  if (kind == 1) return mix(WHITE, PLUM, max(max(band(c.x, .045, .011), band(c.x, .068, .003)), max(band(b.y, s.y - .09, .014), band(b.y, s.y - .125, .003))));
  if (kind == 2) return mix(mix(LILAC, PLUM, .5 * band(b.x, s.x * .5 + .012, .0015)), WHITE, 1. - smoothstep(.006, .009, length(vec2(b.x - s.x * .5, mod(b.y - .09, .1) - .05))));
  if (kind == 3) return mix(PLUM, WHITE, .85 * band(min(c.x, c.y), .03, .003));
  if (kind == 4) return mix(WHITE, mix(LILAC, PLUM, .45), smoothstep(-.12, .12, sin(b.y * 52.)));
  if (kind == 5) return mix(DEEP, LILAC, max(band(b.y, .035, .007), max(band(b.y, .062, .007), step(s.y - .035, b.y))));
  if (kind == 6) return mix(WHITE, PLUM, .36 * (smoothstep(-.15, .15, sin(b.x * 105.)) + smoothstep(-.15, .15, sin(b.y * 105.))));
  vec2 g = abs(mod(b + vec2(.0, .03 * mod(floor(b.x / .09), 2.)), .09) - .045);
  return mix(mix(LILAC, WHITE, .62), PLUM, max(.8 * band(min(c.x, c.y), .035, .002), .75 * step(max(min(g.x, g.y) - .0035, max(g.x, g.y) - .013), 0.) * step(.05, min(c.x, c.y))));
}
/* The distance to the edge, positive inside: a rectangle, a shirt, a pair of socks. */
float cut(int kind, vec2 b, vec2 s) {
  float hem = min(b.y, s.y - b.y);
  if (kind == 2) {
    float x = abs(b.x - s.x * .5);
    vec2 r = mat2(.82, -.57, .57, .82) * vec2(x - .165, b.y - .105);
    return min(max(min(.142 + .02 * b.y - x, hem), min(.1 - abs(r.x), .058 - abs(r.y))), length(vec2(x, b.y + .01)) - .06);
  }
  if (kind == 5) {
    float x = b.x < .165 ? b.x - .05 : b.x - .215, y = s.y - .045;
    return max(min(.043 - abs(x), min(b.y, y - b.y)), .045 - length(vec2(x - clamp(x, 0., .068), b.y - y)));
  }
  return min(min(b.x, s.x - b.x), hem);
}
vec4 linen(int i, vec2 p) {
  vec4 k = SET[i];
  float go = uGo[i], h = k.z * (go > 0. ? 1. : uLoad[i]), s = float(i) * 1.7 + .6;
  if (go >= 1. || h < .02) return vec4(0.);
  vec2 mid = vec2(k.x + k.y * .5, rope(k.x + k.y * .5) + h * .5);
  // Unpinned, it flies off: sideways at first, then higher and higher, turning a little.
  vec2 q = p - mid - vec2(.5 * go + 1.9 * go * go, .07 * sin(go * 8.) - .35 * go - 1.55 * go * go);
  float turn = go * (.75 + .5 * sin(s * 5.));
  q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q / (1. - .35 * go) + mid;
  if (abs(q.x - mid.x) > k.y * .5 + .34 || abs(q.y - mid.y) > h * .5 + .12) return vec4(0.);
  float gust = uGust * (breath(uPhase - k.x * .06) - .28) * (.55 + k.z * .6) + go * .5 * sin(go * 14. + s);
  float top = rope(clamp(q.x, k.x, k.x + k.y)), v = (q.y - top) / (h * (1. - .16 * gust * gust));
  vec2 size = k.yz, b = vec2(q.x - k.x - gust * v * abs(v) * h * .55, v * k.z);
  int kind = int(k.w);
  float z = folds(b, s);
  // Between two pegs, the top of the cloth sags a little; at the bottom, the hem follows the folds.
  vec2 worn = vec2(b.x, b.y - (kind == 2 || kind == 5 ? .008 : .05 * k.y * sin(3.1416 * clamp(b.x / k.y, 0., 1.))) + .014 * z * b.y / k.z);
  float edge = cut(kind, worn, size);
  if (edge < -1. / uUnit) return vec4(0.);
  vec2 e = vec2(.006, 0.);
  vec3 n = normalize(vec3((folds(b - e, s) - folds(b + e, s)) * 2.1 - gust * .45, (folds(b - e.yx, s) - folds(b + e.yx, s)) * 1.6 + .1, .32));
  float lit = dot(n, normalize(vec3(-.62, -.42, .8)));
  vec3 paint = dye(kind, worn, size) * mix(vec3(.6, .53, .82), vec3(1.03, 1.02, 1.04), smoothstep(-.25, .95, lit));
  // A hem, thicker and so darker.
  paint *= .9 + .1 * smoothstep(.012, .016, edge);
  return vec4(min(paint, 1.), clamp(edge * uUnit + .5, 0., 1.) * (1. - smoothstep(.72, 1., go)));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uUnit - vec2(uShift, 0.);
  color = vec4(0.);
  if (p.y < uTop - .1 && uFly < .5) return;
  float line = clamp(1.4 - abs(p.y - rope(p.x)) * uUnit / max(1., uUnit / 260.), 0., 1.);
  color = vec4(DEEP * line, line);
  for (int i = 0; i < 8; i++) {
    vec4 c = linen(i, p);
    color = vec4(c.rgb * c.a, c.a) + color * (1. - c.a);
  }
  // The pegs stay: you can see what has already been taken down.
  for (int i = 0; i < 16; i++) {
    vec4 k = SET[i / 2];
    float side = k.w == 2. ? .12 : k.w == 5. ? .05 : .025, x = i % 2 == 0 ? k.x + side : k.x + k.y - (k.w == 5. ? .085 : side);
    if (abs(p.x - x) > .03) continue;
    vec2 d = abs(vec2(p.x - x, p.y - rope(x) - .012)) - vec2(.0075, .04);
    float a = clamp(.5 - max(d.x, d.y) * uUnit, 0., 1.);
    color = vec4(PLUM * a, a) + color * (1. - a);
  }
}`;

/** The title, the line, the queue and the letter. Answering unpins a piece of laundry: the line rises, the wind dies down. */
function Line({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const air = useRef({ load: LINEN.map(() => 1), go: LINEN.map(() => 0), phase: 0.12, drift: 0, pan: 0, shift: 0 });
  const reduced = useReducedMotion();
  const [gone, setGone] = useState<readonly number[]>([]);
  const [pick, setPick] = useState(0);
  const [form, setForm] = useState<Reply | null>(null);
  const waiting = DEMANDS.map((_, i) => i).filter((i) => !gone.includes(i));
  const demand = waiting.includes(pick) ? DEMANDS[pick] : undefined;
  const reply = demand && (form ?? guess(demand.says));
  /** From fourteen breaths a minute to six: slow breathing. */
  const pace = 6 + waiting.length;
  useShader(sky, CLOTHES, ({ gl, uniform, width, height, delta, dpr }) => {
    const { current: a } = air;
    const unit = (rail.current?.clientHeight ?? 300) * dpr / 1.32;
    const wide = width / unit;
    const ease = reduced ? 1 : 1 - Math.exp(-delta * 2.4);
    a.phase += (delta * pace) / 60;
    a.drift += delta * (0.4 + waiting.length * 0.09);
    for (let i = 0; i < LINEN.length; i++) {
      const off = gone.includes(i);
      a.load[i] = (a.load[i] ?? 0) + ((off ? 0 : 1) - (a.load[i] ?? 0)) * ease;
      a.go[i] = off ? (reduced ? 1 : Math.min(1, (a.go[i] ?? 0) + delta / 2.8)) : 0;
    }
    const [at = 0, w = 0] = LINEN[pick] ?? [];
    const spare = LONG + 0.5 - wide;
    a.pan += (Math.max(0, Math.min(spare, at + w / 2 + 0.25 - wide / 2)) - a.pan) * ease;
    a.shift = spare > 0 ? 0.25 - a.pan : (wide - LONG) / 2;
    const end = Math.max(0.35, (wide - LONG) / 2 + 0.1);
    const top = height / unit - 1.32 + 0.12;
    gl.uniform1f(uniform("uUnit"), unit);
    gl.uniform1f(uniform("uTop"), top);
    gl.uniform1f(uniform("uShift"), a.shift);
    gl.uniform1f(uniform("uEnd"), end);
    gl.uniform1f(uniform("uPhase"), a.phase);
    gl.uniform1f(uniform("uDrift"), a.drift);
    gl.uniform1f(uniform("uGust"), 0.34 + waiting.length * 0.05);
    gl.uniform1f(uniform("uFly"), a.go.some((one) => one > 0 && one < 1) ? 1 : 0);
    gl.uniform1fv(uniform("uLoad"), a.load);
    gl.uniform1fv(uniform("uGo"), a.go);
    const x = at + w / 2;
    if (tag.current) tag.current.style.transform = `translate(calc(${(((x + a.shift) * unit) / dpr).toFixed(1)}px - 50%), ${(((0.12 + dip(x, end, a.load)) * unit) / dpr - 58).toFixed(1)}px)`;
  });
  const choose = (next: number) => {
    setPick(next);
    setForm(null);
  };
  const send = () => {
    const rest = waiting.filter((i) => i !== pick);
    setGone([...gone, pick]);
    choose(rest[0] ?? pick);
  };
  useTour(host, [[3600, send], [3800, send], [3800, send]], 0.3);
  const touch = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / (box.height / 1.32) - air.current.shift;
    const hit = waiting.find((i) => x >= (LINEN[i]?.[0] ?? 9) && x <= (LINEN[i]?.[0] ?? 0) + (LINEN[i]?.[1] ?? 0));
    if (hit !== undefined) choose(hit);
  };
  const first = demand?.who.split(" ")[0] ?? "";
  return (
    <div ref={host} data-part="demo" id="demo">
      <div className="relative">
        <div ref={sky} aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2" />
        {/* The text on top: laundry flying off must not cut into the reading. */}
        <div className="relative">{children}</div>
        <div ref={rail} onClick={touch} className="relative left-1/2 mt-5 h-[calc(clamp(13rem,21.5vw,22rem)*1.32)] w-screen -translate-x-1/2 cursor-pointer">
          <p ref={tag} aria-hidden className={join("absolute top-0 left-0 text-[1.0625rem] whitespace-nowrap text-(--tint) italic transition-opacity duration-300 motion-reduce:transition-none", !demand && "opacity-0")}>{demand?.who}</p>
        </div>
      </div>
      <p aria-live="polite" className="mt-6 text-[1.25rem]">{COUNT[waiting.length]} request{waiting.length > 1 ? "s" : ""} on the line. The wind blows {pace} times a minute{waiting.length ? "." : ". Try to breathe along."}</p>
      <div className="mt-8 grid gap-x-16 gap-y-10 lg:min-h-[36rem] lg:grid-cols-[1fr_1.15fr]">
        <div>
          <ul className="border-t border-(--ink)">
            {DEMANDS.map(({ who, at, says }, i) => (
              <li key={who} inert={gone.includes(i)} className={join("grid transition-[grid-template-rows,opacity] duration-700 ease-[cubic-bezier(0.3,0,0.2,1)] motion-reduce:transition-none", gone.includes(i) ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
                <div className="overflow-hidden">
                  <button type="button" aria-pressed={i === pick} onClick={() => choose(i)} className={join(RING, "-outline-offset-2! grid w-full cursor-pointer grid-cols-[1fr_auto] gap-x-4 border-b border-(--line) py-3 text-start transition-[padding] duration-300 motion-reduce:transition-none", i === pick ? "ps-4 shadow-[inset_3px_0_0_var(--tint)]" : "hover:ps-2")}>
                    <span className="text-[1.25rem] leading-tight">{who}</span>
                    <span className="text-(--soft) tabular-nums">{at}</span>
                    <span className="col-span-2 truncate text-[1.0625rem] text-(--soft)">{says}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {gone.length > 0 && <Act kind="bare" className="mt-3" onClick={() => { setGone([]); choose(0); }}>Hang out a fresh load</Act>}
        </div>
        {/* On a phone, the letter comes before the queue: you send it right under the laundry that flies off. */}
        {demand && reply ? (
          <article className="self-start max-lg:order-first rounded-(--round) bg-(--card) p-6 sm:p-10">
            <blockquote className="text-[1.125rem] leading-relaxed text-(--soft) italic">“{demand.says}”</blockquote>
            <Choice label="Template" className="mt-6" options={[["sorry", "Breakage"], ["where", "Package"], ["back", "Refund"], ["thanks", "Thanks"]]} value={reply} onChange={setForm} />
            <p key={`${pick}${reply}`} className="mt-7 min-h-[7.5em] text-[clamp(1.25rem,2vw,1.5625rem)] leading-[1.5] text-pretty transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0">
              {REPLIES[reply](demand, first).map((bit, i) => (typeof bit === "string" ? bit : <b key={i} className="font-[500] text-(--tint) underline decoration-(--line) decoration-2 underline-offset-[0.22em]">{bit[0]}</b>))}
            </p>
            <Act onClick={send} className="mt-7 text-[1.0625rem]!">Send to {first}</Act>
          </article>
        ) : (
          <p className="self-center text-center max-lg:order-first font-(family-name:--display) text-[clamp(2.25rem,5vw,4rem)] leading-[1.05] tracking-[-0.03em] text-(--tint) italic">Nothing left on the line. Go have lunch.</p>
        )}
      </div>
    </div>
  );
}

// --- The promise --------------------------------------------------------------
/** A day's business hours: the morning, then the afternoon. */
const SLOTS = [[9, 12], [14, 17.5]] as const;
/** Moves forward by `need` business hours from `from`, in hours since Monday midnight. */
function promise(from: number, need: number) {
  const used: (readonly [number, number])[] = [];
  let left = need;
  for (let day = Math.floor(from / 24); left > 0 && day < 14; day++) {
    if (day % 7 > 4) continue;
    for (const [open, shut] of SLOTS) {
      const start = Math.max(from, day * 24 + open);
      const much = Math.min(left, day * 24 + shut - start);
      if (much <= 0) continue;
      used.push([start, start + much]);
      left -= much;
      if (left <= 1e-9) return { used, at: start + much };
    }
  }
  return { used, at: from };
}
const clock = (hour: number) => {
  const minutes = Math.round((hour % 24) * 60);
  return `${Math.floor(minutes / 60) % 12 || 12}${minutes % 60 ? `:${String(minutes % 60).padStart(2, "0")}` : ""}\u00a0${minutes < 720 ? "am" : "pm"}`;
};
const when = (hour: number) => `${DAYS[Math.floor(hour / 24) % 7]} at ${clock(hour)}`;
/** Ten days on the same line. Night is folded up: it takes almost no room. */
const along = (hour: number) => Math.floor(hour / 24) * 100 + 6 + Math.max(0, Math.min(1, ((hour % 24) - 8) / 10.5)) * 88;

function Pledge() {
  const [from, setFrom] = useState(113.5);
  const [need, setNeed] = useState<"2" | "4" | "8" | "16">("4");
  const { used, at } = promise(from, Number(need));
  const cloth = (a: number, b: number, tall: number) => `M${along(a)} 40H${along(b)}V${tall}Q${(along(a) + along(b) * 3) / 4} ${tall + 7} ${(along(a) + along(b)) / 2} ${tall}T${along(a)} ${tall}z`;
  return (
    <Part name="extra" tone="card">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
        <Title>Promise a time you can keep</Title>
        <Lead>Nights, meals and weekends don’t count. Répit does the math, and gives the customer a time as soon as their message comes in.</Lead>
      </div>
      {/* On a phone, the line slides to the day you are writing on. */}
      <div className="@container mt-12 overflow-hidden">
        <svg viewBox="0 0 1000 190" role="img" aria-label={`Written ${when(from)}, answered no later than ${when(at)}`} style={{ translate: `max(${Math.min(0, 5 - Math.floor(from / 24) * 10)}%, 100cqw - 100%) 0` }} className="block w-full min-w-[46rem] transition-[translate] duration-500 motion-reduce:transition-none">
          {Array.from({ length: 10 }, (_, day) => (
            <g key={day}>
              <text x={day * 100 + 50} y="182" textAnchor="middle" fontSize="17" fill="var(--soft)">{DAYS[day % 7]}</text>
              {day % 7 < 5 && SLOTS.map(([open, shut]) => <path key={open} d={cloth(day * 24 + open, day * 24 + shut, 134)} fill="var(--paper)" stroke="var(--line)" />)}
            </g>
          ))}
          {used.map(([a, b]) => <path key={a} d={cloth(a, b, 134)} fill="var(--tint)" />)}
          <path d="M0 40H1000" stroke="var(--ink)" strokeWidth="1.5" />
          {[from, at].map((hour, i) => (
            <g key={i}>
              <path d={`M${along(hour)} 30v20`} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
              <text x={Math.max(34, Math.min(966, along(hour)))} y={i ? 160 : 18} textAnchor="middle" fontSize="17" fill="var(--ink)">{i ? "answered" : "written"}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="mt-8 grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.12] tracking-[-0.025em]">Written {when(from)}, answered no later than <span className="whitespace-nowrap">{when(at)}</span>.</p>
        <div className="grid gap-5">
          <Dial label="The message arrives" shown={when(from)} value={from} min={0} max={167.5} step={0.5} onChange={setFrom} />
          <div>
            <p aria-hidden className="mb-2 text-[0.9375rem]">You reply within</p>
            <Choice label="You reply within" options={[["2", "2\u00a0business hours"], ["4", "4 hours"], ["8", "8 hours"], ["16", "16 hours"]]} value={need} onChange={setNeed} />
          </div>
        </div>
      </div>
    </Part>
  );
}

export function RepitPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M1 6q11 3 22 0" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M6 7h12v12q-3 2-6 0t-6 0z" fill="#51358a" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance [&_figcaption>:first-child]:shrink-0 [&>header>nav>a]:whitespace-nowrap">
      <NavIndex name="Répit" mark={mark} links={[["The line", "#demo"], ["Peace and quiet", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} notes={["Eight requests to take down", "What we spare you", "Nine euros, or a little more", "And our answers"]} act={["Try it for a month", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-[clamp(2.5rem,5vw,4.5rem)] pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <Line>
              <h1 className="text-[clamp(3rem,9.3vw,8.75rem)] leading-[0.97] font-[400] tracking-[-0.05em]">One less request, a little more sky</h1>
              <div className="mt-7 flex flex-wrap items-center gap-x-10 gap-y-5">
                <p className="max-w-[30em] text-[1.25rem] leading-relaxed">Répit is a shared inbox for answering your customers, one person at a time. Every piece of laundry is someone waiting.</p>
                <Go href="#debut" className="text-[1.0625rem]!">Try it for a month</Go>
              </div>
            </Line>
          </div>
        </section>
        <Pledge />
        <Columns
          title="Everything that doesn’t flash"
          lead="A support tool often makes more noise than the customers do. This one keeps out of the way."
          items={[
            { title: "One at a time", text: "The oldest first. The others stay on the line, in view, with no red badge." },
            { title: "The grammar is taken care of", text: "“Your teapot is on its way, your plates are on their way.” A template that reads like a letter." },
            { title: "Never two hands on one peg", text: "When a colleague opens a request, its peg closes. Nobody replies twice." },
            { title: "Someone really covers for you", text: "You go on vacation, your requests move to someone else’s line, with everything that has been said." },
            { title: "In the evening, the line comes in", text: "After the time you set, nothing more shows up. Your customers already know when you’ll be back." },
            { title: "The last word", text: "On Fridays, one page: what people asked you most, and what you’d be better off fixing." },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "“I used to count the messages. Now I look out the window, and I answer the next one.”", who: "Claire Bastide", role: "potter, answers her customers on her own" }}
          note="Claire, her pottery and her eight customers were made up for this page."
        />
        <PlanLines
          title="The price of a lunch"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Solo", text: "One person, one address, one line. Templates and the promised time are included.", prices: ["€9", "€90"] },
            { name: "A few of you", text: "Up to five people on the same line, with coverage for days off.", prices: ["€29", "€290"] },
            { name: "The whole company", text: "As many people as it takes, several addresses and someone on our side you can call.", prices: ["€79", "€790"] },
          ]}
          act="Try it for a month"
          note="Sample pricing, before tax. Pay yearly and two months are free: ten times the monthly price."
        />
        <FaqSplit
          tone="card"
          title="You have requests too"
          items={[
            ["Do I have to change my address?", "No. You forward yours, the replies go out under your name, and your customers see no difference."],
            ["You can always tell a template, can’t you?", "When it says “dear customer”, yes. Ours pick up the first name, the item and the right grammar. And you always read it over before sending."],
            ["And the days when everything arrives at once?", "The line bends, it doesn’t break. Répit groups the requests that look alike, and offers to answer them together, one sentence at a time."],
            ["Can I leave with my conversations?", "Yes, with one button, in a format everyone can read. We erase them the next day."],
          ]}
        />
        <EndQuiet title="Tomorrow morning, start with the oldest" act={["Try it for a month, no card needed", "#haut"]} />
      </main>
      <FootColophon name="Répit" mark={mark} links={[["The line", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page, set in Newsreader. Répit, Claire and her customers are imaginary. The line, though, really bends under the weight of each piece, and the promised time is worked out before your eyes. No message leaves from here." />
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

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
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

/** A table of contents at the top of the page: each entry says what it holds. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** One sentence, one link, a lot of white space. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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

/** The colophon of a book: everything in one paragraph. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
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

/** Monthly or yearly: two ways to pay for the same thing, in rows. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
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

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** A single quote, large. The portrait is a sign, not a face. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
