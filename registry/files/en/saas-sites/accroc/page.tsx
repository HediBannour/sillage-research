"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#faf3f0",
  card: "#ffffff",
  ink: "#2a0d12",
  soft: "#6d484c",
  line: "#e6d2cd",
  tint: "#b5122f",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 14,
  press: 999,
  weight: 600,
  track: -0.04,
  lead: 1,
  size: 4,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

// --- Three hundred and thirty-two sample errors, and their three causes ---------
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(17);
const hex = (long: number) => Array.from({ length: long }, () => "0123456789abcdef"[Math.floor(roll() * 16)]).join("");
/** Forty-eight hours, from 10 am two days ago to 10 am this morning. */
const HOURS = 48;
const oclock = (hour: number) => `${hour < 14 ? "two days ago" : hour < 38 ? "yesterday" : "this morning"}, ${Math.floor(10 + hour) % 24}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
interface Tear {
  name: string;
  says: string;
  plain: string;
  from: number;
  spread: number;
  origin: string;
  line: number;
  code: readonly string[];
  steps: readonly string[];
  /** Where the cloth gave way, as a share of its surface, then the angle of the tear. */
  at: readonly [number, number, number];
  hue: string;
}
const TEARS: readonly Tear[] = [
  {
    name: "Payment failed", says: "TypeError: discount is null", plain: "The discount is empty, and the code reads it anyway.", from: 31, spread: 17, origin: "discount.ts", line: 42,
    code: ["function total(cart, discount) {", "  const base = sum(cart);", "  return base * (1 - discount.rate);", "}"],
    steps: ["Opens the cart", "Types a promo code", "Deletes it", "Taps “Pay”"], at: [0.36, 0.42, 0.1], hue: "#b5122f",
  },
  {
    name: "Unreadable photo", says: "RangeError: Invalid typed array length: -1", plain: "The photo arrives empty, its size becomes negative.", from: 7, spread: 41, origin: "thumbnail.ts", line: 17,
    code: ["async function thumbnail(photo) {", "  const size = photo.size - HEADER;", "  const pixels = new Uint8Array(size);", "  return shrink(pixels);"],
    steps: ["Opens an album", "Picks twelve photos", "Loses the network", "Taps “Try again”"], at: [0.74, 0.3, -0.35], hue: "#b87d00",
  },
  {
    name: "Silent reminder", says: "RangeError: invalid date", plain: "A reminder set for February 29, in a year that has none.", from: 14, spread: 34, origin: "reminder.ts", line: 8,
    code: ["function next(reminder, year) {", "  const day = `${year}-${reminder.day}`;", "  return new Date(day).toISOString();", "}"],
    steps: ["Opens the calendar", "Moves to the next year", "Waits"], at: [0.68, 0.7, 0.5], hue: "#1b7fae",
  },
];
const RELEASES = [
  { hour: 6.4, name: "release 41", text: "Lighter photos", who: "Idrissa Kone" },
  { hour: 24.2, name: "release 42", text: "New typeface for prices", who: "Selma Vautrin" },
  { hour: 30.7, name: "release 43", text: "Promo code made optional", who: "Selma Vautrin" },
] as const;
interface Fault {
  cause: number;
  hour: number;
  who: number;
  message: string;
  stack: readonly string[];
}
const FAULTS: readonly Fault[] = Array.from({ length: 332 }, () => {
  const luck = roll();
  const cause = luck < 0.645 ? 0 : luck < 0.907 ? 1 : 2;
  const { from, spread, origin } = TEARS[cause] ?? { from: 0, spread: 1, origin: "" };
  const message = [`discount is empty (cart ${10000 + Math.floor(roll() * 90000)})`, `image /photos/${hex(6)}.jpg unreadable`, `impossible date, file ${1000 + Math.floor(roll() * 9000)}`][cause] ?? "";
  const near = ["checkout.ts", "album.ts", "calendar.ts"][cause] ?? "";
  const library = `vendor.${["4f2a", "91bc", "c07e"][Math.floor(roll() * 3)]}.js`;
  // A browser extension, a library: the stack changes, the cause does not.
  const stack = [...(roll() < 0.3 ? [`extension/${hex(4)}.js`] : []), origin, near, library, ...(roll() < 0.5 ? [] : ["browser"])];
  return { cause, message, stack, hour: from + spread * roll() ** 0.9, who: Math.floor(roll() * 260) };
});
/** What we know about a tear: counted, not written. */
const KNOWN = TEARS.map(({ from }, cause) => {
  const mine = FAULTS.filter((fault) => fault.cause === cause);
  const first = Math.min(...mine.map(({ hour }) => hour));
  const bars = Array.from({ length: HOURS }, (_, hour) => mine.filter((fault) => Math.floor(fault.hour) === hour).length);
  // The suspect is the release that comes before the first error, if it is less than two hours old.
  return { many: mine.length, people: new Set(mine.map(({ who }) => who)).size, first, bars, from, suspect: RELEASES.find(({ hour }) => hour <= first && first - hour < 2) };
});

// --- The cloth -----------------------------------------------------------------
const CLOTH = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes, uState[3];
uniform float uTime, uDpr;
uniform vec4 uBox, uGrab, uTear[3];
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
// A tear seen up close: the corner at (0, 0), one arm going up, one arm going right.
vec2 local(vec2 q, vec4 t) { vec2 p = q - t.xy; float c = cos(t.w), s = sin(t.w); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) / t.z; return vec2(p.x, -p.y); }
// The relief of the folds. They start at the hooks, open on the way down, and tighten around the tears.
float fold(vec2 p) {
  float grow = .42 + .58 * clamp((p.y - uBox.y) / (uBox.w - uBox.y), 0., 1.), sway = uTime * .42;
  float x = p.x + 30. * sin(p.y * .0041 + 1.3);
  float h = sin(x * .0158 + .6 * sin(p.y * .0030 + sway * .6) + sway * .3);
  h += .58 * sin(x * .0291 + 1.7 + .8 * sin(p.y * .0044 - sway * .5));
  h += .24 * sin(x * .0630 + 4.1 + 1.2 * sin(p.y * .0068 + 2.));
  h += .9 * (fbm(vec2(x * .017, p.y * .0042 + sway * .04)) - .5);
  h *= grow;
  for (int i = 0; i < 3; i++) {
    vec2 l = local(p, uTear[i]); float r = length(l - vec2(.2, .2));
    h += uState[i].x * .34 * exp(-r * 1.5) * sin(atan(l.y - .2, l.x - .2) * 6. + r * 2.);
  }
  vec2 g = p - uGrab.xy; float pull = length(uGrab.zw) / 90.;
  h += pull * (.9 * exp(-dot(g, g) / 5200.) + .4 * exp(-length(g) / 130.) * sin(atan(g.y, g.x) * 9.));
  return h;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr, g = px - uGrab.xy;
  vec2 q = px - uGrab.zw * exp(-dot(g, g) / 30000.);
  vec3 wall = vec3(.9804, .9529, .9412) * (1. - .02 * noise(px * .8));
  float h = fold(q);
  float left = uBox.x + 13. * sin(q.y * .0085 + uTime * .5) + 6. * sin(q.y * .021 - uTime * .33);
  float hem = uBox.w + 17. * h, roof = uBox.y;
  float inside = min(q.x - left, min(hem - q.y, q.y - roof));
  // Its shadow on the wall: the light comes from the top right.
  float shade = min(px.x + 26. - left, min(uBox.w + 10. * h - px.y + 34., px.y - roof));
  wall *= 1. - .30 * smoothstep(-46., 34., shade);
  if (inside < -1.) { color = vec4(wall, 1.); return; }

  vec2 e = vec2(1.4, 0.);
  vec2 slope = vec2(fold(q + e.xy) - h, fold(q + e.yx) - h) / e.x;
  vec3 n = normalize(vec3(-slope * 40., 1.));
  float light = max(0., dot(n, normalize(vec3(.54, -.42, .73))));
  vec3 c = mix(vec3(.27, .012, .052), vec3(.7, .062, .176), smoothstep(.06, .74, light));
  c = mix(c, vec3(.93, .3, .35), smoothstep(.70, 1., light) * .62);
  c *= .70 + .30 * smoothstep(-1.4, 1.1, h);
  c += vec3(.55, .13, .17) * pow(1. - n.z, 2.6) * .5;
  // The weave: a twill, with threads that are not quite equal.
  c *= 1. + .05 * sin((q.x + q.y) * 1.55) + .075 * (noise(vec2(q.x * .9, q.y * .05)) - .5) + .075 * (noise(vec2(q.x * .05, q.y * .9)) - .5);
  float edge = hem - q.y, side = q.x - left;
  c = mix(c, c * 1.3 + .03, step(edge, 25.) * .35);
  c = mix(c, vec3(.98, .70, .68), smoothstep(1.6, .8, abs(edge - 25.)) * step(fract(q.x / 12.), .6) * .75);
  c *= 1. + .25 * smoothstep(9., 7., side) - .25 * smoothstep(1.6, .4, abs(side - 9.));

  for (int i = 0; i < 3; i++) {
    float size = uTear[i].z, wide = uState[i].x, sewn = uState[i].y;
    vec2 l = local(q, uTear[i]);
    if (l.x > -.3 && l.y > -.3 && l.x < 1.5 && l.y < 1.5) {
      vec2 a = max(l, vec2(.0008)); float k = mix(.13, .60, wide);
      vec2 powed = pow(a, vec2(k));
      float f = powed.x + powed.y - 1.;
      float away = f / length(k * powed / a) * size;            // toward the flap, in pixels
      float near = min(l.x, l.y) * size;                         // from the two straight edges
      bool tall = l.x < l.y;
      float along = (tall ? l.y : l.x) * size / 2.7, id = floor(along);
      float fringe = hash(vec2(id, float(i) + (tall ? 3. : 9.))) * 17. * wide * step(fract(along), .60);
      float turn = atan(l.y, l.x) * size * .42, mate = hash(vec2(floor(turn), float(i) + 21.)) * 13. * wide * step(fract(turn), .56);
      // The flap curls: we see its back, lighter, and the shadow it casts.
      float curl = step(0., near) * step(0., away);
      c = mix(c, vec3(.85, .43, .44) * (.62 + .5 * smoothstep(0., 13. * wide + 1., away)), curl * smoothstep(17. * wide + .5, 13. * wide, away) * wide);
      c *= 1. - .45 * curl * wide * smoothstep(34. * wide + 1., 17. * wide, away) * smoothstep(13. * wide, 17. * wide, away);
      c *= 1. - .30 * wide * smoothstep(-9., 0., near) * step(near, 0.) * step(f, .12);
      if (near > 0. && away < 0.) {
        float deep = smoothstep(4., 46. * wide + 5., -away);
        vec3 behind = vec3(.9804, .9529, .9412) * mix(.40, .80, deep);
        behind = mix(behind, vec3(.55, .32, .33), .22 * (1. - deep));
        c = mix(c, behind, smoothstep(0., 1.6, near) * smoothstep(0., 1.6, -away));
        // A few threads still hold, from one edge to the other.
        for (int j = 0; j < 4; j++) {
          float m = float(j), at = .16 + .17 * m + .05 * hash(vec2(m, float(i)));
          vec2 w = j < 2 ? l : l.yx; float line = abs(w.y - at - .06 * sin(w.x * (7. + m) + m * 2.) - .10 * w.x * w.x) * size;
          c = mix(c, vec3(.76, .11, .2), smoothstep(1.6, .7, line) * .95);
        }
        if (near < fringe || -away < mate) c = mix(vec3(.56, .04, .13), vec3(.88, .26, .31), hash(vec2(id + floor(turn), 4.)));
      }
      // The stitches, one after another.
      float across = (tall ? l.x : l.y) * size, run = (tall ? 1. - l.y : 1. + l.x) * size;
      if (sewn > 0. && run > -4. && run < min(2., sewn * 2.06) * size && abs(across) < 16.) {
        float stitch = abs((fract(run / 14.) - .5) * 14. + across * .42);
        c *= 1. - .5 * smoothstep(4.2, 2., abs((fract((run - 2.) / 14.) - .5) * 14. + (across + 2.) * .42)) * smoothstep(13., 11., abs(across + 2.));
        c = mix(c, vec3(1., .925, .86) * (.86 + .14 * cos(across * .5)), smoothstep(2.3, 1.4, stitch) * smoothstep(12., 10.5, abs(across)));
      }
    }
  }
  // The rail, when the cloth does not reach the top of the page.
  if (roof > 0.) c *= 1. - .55 * smoothstep(16., 0., q.y - roof);
  color = vec4(mix(wall, c, smoothstep(-1., .6, inside)), 1.);
}`;

/** The person's path, sewn with a single thread. It snaps where the error happened. */
function Trail({ steps, says }: { steps: readonly string[]; says: string }) {
  const [high, end] = [50, steps.length * 50];
  return (
    <div className="relative ps-10">
      <svg aria-hidden viewBox={`0 0 28 ${end + 44}`} style={{ height: end + 44 }} className="absolute start-0 top-0 w-7 fill-none stroke-(--tint) stroke-[2.6px]" strokeLinecap="round">
        <path d={`M14 0${steps.map((_, i) => `C${i % 2 ? 6 : 22} ${i * high + 6} ${i % 2 ? 22 : 6} ${i * high + 14} 14 ${i * high + 22}C${i % 2 ? 4 : 24} ${i * high + 32} ${i % 2 ? 20 : 8} ${i * high + 40} 14 ${(i + 1) * high}`).join("")}`} />
        <path d={`M14 ${end}l-5 9M14 ${end}l0 11M14 ${end}l6 8M14 ${end + 40}l-6-8M14 ${end + 40}l1-12M14 ${end + 40}l7-7`} strokeWidth="1.7" />
        {steps.map((step, i) => <circle key={step} cx="14" cy={i * high + 22} r="6.5" className="fill-(--card)" />)}
      </svg>
      <ol>
        {steps.map((step) => <li key={step} style={{ height: high }} className="flex items-center text-[1.0625rem] leading-tight">{step}</li>)}
        <li style={{ height: 52 }} className="flex items-center leading-tight font-semibold [overflow-wrap:anywhere] text-(--tint)">{says}</li>
      </ol>
    </div>
  );
}

function Fitting({ children }: { children: ReactNode }) {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const cloth = useRef<HTMLDivElement>(null);
  const bench = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const [chosen, setChosen] = useState(0);
  const [sewn, setSewn] = useState<readonly boolean[]>([false, false, false]);
  const [hour, setHour] = useState<number | null>(null);
  const grab = useRef({ x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0, held: false });
  const state = useRef({ open: [0.62, 0.55, 0.5], thread: [0, 0, 0] });
  useShader(scene, CLOTH, ({ gl, uniform, delta, dpr }) => {
    const [zone, g, s] = [cloth.current, grab.current, state.current];
    if (!zone) return;
    const [x, y, w, h] = [zone.offsetLeft, zone.offsetTop, zone.offsetWidth, zone.offsetHeight];
    const beside = x > 40;
    if (!g.held) {
      g.vx += (-g.dx * 120 - g.vx * 8) * delta;
      g.vy += (-g.dy * 120 - g.vy * 8) * delta;
      g.dx = calm ? 0 : g.dx + g.vx * delta;
      g.dy = calm ? 0 : g.dy + g.vy * delta;
    }
    const tears = TEARS.flatMap(({ at }, i) => {
      const size = 11.2 * Math.sqrt(KNOWN[i]?.many ?? 1) * (beside ? Math.min(1, w / 720) : 0.62);
      const [tx, ty] = [x + w * at[0], y + h * at[1]];
      const pull = Math.hypot(g.dx, g.dy) * Math.exp(-(((g.x - tx) ** 2 + (g.y - ty) ** 2) / 45000)) * 0.004;
      const goal = sewn[i] ? 0 : Math.min(1, 0.36 + (KNOWN[i]?.many ?? 0) / 640 + (i === chosen ? 0.16 : 0) + pull);
      s.open[i] = calm ? goal : (s.open[i] ?? 0) + (goal - (s.open[i] ?? 0)) * (1 - Math.exp(-delta * (sewn[i] ? 2.4 : 6)));
      const thread = sewn[i] ? 1 : 0;
      s.thread[i] = calm ? thread : Math.max(0, Math.min(1, (s.thread[i] ?? 0) + (thread ? 0.55 : -2.4) * delta));
      return [tx, ty, size, at[2]];
    });
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform4f(uniform("uBox"), beside ? x : -60, beside ? -80 : y, x + w + 80, y + h);
    gl.uniform4f(uniform("uGrab"), g.x, g.y, g.dx, g.dy);
    gl.uniform4fv(uniform("uTear[0]"), tears);
    gl.uniform2fv(uniform("uState[0]"), [0, 1, 2].flatMap((i) => [s.open[i] ?? 0, s.thread[i] ?? 0]));
  });
  useTour(host, [
    [2600, () => setChosen(1)],
    [2600, () => setChosen(2)],
    [2600, () => setChosen(0)],
    [1900, () => setSewn([true, false, false])],
  ], 0.2);

  const pull = (event: PointerEvent<HTMLDivElement>, held: boolean) => {
    const g = grab.current;
    const box = scene.current?.getBoundingClientRect();
    if (!box) return;
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    if (event.type === "pointerdown") Object.assign(g, { x, y, dx: 0, dy: 0, vx: 0, vy: 0 });
    g.held = held;
    if (!held) return;
    const [dx, dy] = [x - g.x, y - g.y];
    const long = Math.max(1, Math.hypot(dx, dy) / 95);
    [g.dx, g.dy] = [dx / long, dy / long];
  };
  const tear = TEARS[chosen] ?? TEARS[0];
  const known = KNOWN[chosen] ?? KNOWN[0];
  if (!tear || !known) return null;
  const top = Math.max(...known.bars);
  const left = sewn.filter((one) => !one).length;
  return (
    <section ref={host} data-part="hero" className="relative isolate -mt-17 px-5 pb-(--air) sm:px-8 lg:px-12">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-[linear-gradient(90deg,#faf3f0_46%,#8f0e26_46%)] max-lg:bg-[linear-gradient(#faf3f0_40%,#8f0e26_40%)]" />
      <div className="mx-auto grid max-w-(--wide) lg:min-h-[min(50rem,94svh)] lg:grid-cols-[1fr_1.12fr]">
        <div className="self-center pt-32 pb-10 lg:pe-10 lg:pb-16">{children}</div>
        {/* The place of the cloth: the shader reads this frame, the labels hang from it. */}
        <div ref={cloth} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pull(event, true); }} onPointerMove={(event) => grab.current.held && pull(event, true)} onPointerUp={(event) => pull(event, false)} onPointerCancel={(event) => pull(event, false)} className="h-[27rem] cursor-grab touch-pan-y active:cursor-grabbing max-lg:-mx-5 sm:max-lg:-mx-8 lg:-me-12 lg:h-auto xl:me-[calc(38rem-50vw)]">
          <div className="relative size-full">
            {TEARS.map(({ name, at }, i) => (
              <button key={name} type="button" aria-pressed={i === chosen} onPointerDown={(event) => event.stopPropagation()} onClick={() => setChosen(i)} style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }} className={join(RING, "absolute min-h-11 -translate-x-[55%] translate-y-4 cursor-pointer rounded-[8px] px-3.5 py-1.5 text-start text-[0.9375rem] leading-tight whitespace-nowrap shadow-[0_10px_20px_-8px_rgb(40_0_8/0.8)] outline-[#fff]! transition-[background-color,color] duration-200", i === chosen ? "bg-[#fff] text-(--ink)" : "bg-[#4d0613] text-[#ffe4e0] hover:bg-[#6b0a1d]")}>
                <b className="font-semibold">{name}</b><br /><span className={i === chosen ? "text-(--soft)" : "text-[#f0b9b4]"}>{sewn[i] ? "mended" : `${KNOWN[i]?.many} times`}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={bench} id="demo" data-part="demo" className="relative mx-auto max-w-(--wide) scroll-mt-24 rounded-(--round) bg-(--card) shadow-[0_40px_70px_-34px_rgb(60_4_16/0.6)] lg:-mt-14">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-(--line) p-5 sm:px-8 sm:py-6">
          <div><h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em]">{tear.name}</h2><p aria-live="polite" className="mt-1 text-[1.0625rem] text-(--soft)">{known.many} errors, {known.people} people, a single cause. {tear.plain}</p></div>
          <Act kind={sewn[chosen] ? "line" : "solid"} onClick={() => setSewn((all) => all.map((one, i) => (i === chosen ? !one : one)))} className="min-h-13! px-7! text-[1.0625rem]!">{sewn[chosen] ? "Unpick it, to see" : "Mend it"}</Act>
        </div>
        <div className="grid gap-x-10 gap-y-9 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr_1.15fr]">
          <div className="min-w-0">
            <h3 className="text-[1.125rem] font-semibold">Where it breaks</h3>
            <p className="mt-1 text-(--soft)">{tear.origin}, line {tear.line}</p>
            <pre tabIndex={0} role="group" aria-label="Where it breaks" className={join(RING, CODE, "mt-4 overflow-x-auto rounded-[10px] bg-(--paper) py-3 text-[0.9375rem] leading-[1.9] [scrollbar-width:thin]")}>{tear.code.map((line, i) => <span key={line} className={join("block w-max min-w-full pe-4 ps-3", i === 2 && "bg-[#b5122f1f] font-bold shadow-[inset_4px_0_0_#b5122f]")}><span className="inline-block w-9 text-(--soft)">{tear.line + i - 2}</span>{line}</span>)}</pre>
          </div>
          <div className="min-w-0">
            <h3 className="mb-3 text-[1.125rem] font-semibold">What they were doing just before</h3>
            <Trail key={chosen} steps={tear.steps} says={tear.says} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[1.125rem] font-semibold">Since when</h3>
            <p className="mt-1 min-h-6 text-(--soft)">{hour === null ? `First error ${oclock(known.first)}` : `${oclock(hour)}: ${known.bars[hour] ?? 0} error${(known.bars[hour] ?? 0) === 1 ? "" : "s"}`}</p>
            <div className="relative mt-4 h-28 border-b border-(--ink)">
              <svg viewBox="0 0 480 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">{known.bars.map((many, i) => many > 0 && <rect key={i} x={i * 10} width="8" y={100 - (many / top) * 96} height={(many / top) * 96} fill={i === hour ? "#2a0d12" : "#b5122f"} />)}</svg>
              {RELEASES.map(({ hour: at, name }) => <span key={name} aria-hidden style={{ left: `${(at / HOURS) * 100}%` }} className={join("absolute -top-1 -bottom-2 border-s-2", name === known.suspect?.name ? "border-(--ink)" : "border-dashed border-(--line)")} />)}
              <input type="range" min={0} max={HOURS - 1} value={hour ?? HOURS - 1} onChange={(event) => setHour(event.currentTarget.valueAsNumber)} onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); if (event.pointerType === "mouse") setHour(Math.max(0, Math.min(HOURS - 1, Math.floor(((event.clientX - box.left) / box.width) * HOURS)))); }} onPointerLeave={() => setHour(null)} aria-label="Hour of the errors" aria-valuetext={hour === null ? "no hour" : `${oclock(hour)}, ${known.bars[hour] ?? 0} error${(known.bars[hour] ?? 0) === 1 ? "" : "s"}`} className="peer absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0" />
              <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-[4px] peer-focus-visible:outline-2 peer-focus-visible:outline-(--ink)" />
            </div>
            <p aria-hidden className="mt-2 flex justify-between text-[0.9375rem] text-(--soft)"><span>two days ago, 10:00</span><span>this morning, 10:00</span></p>
            <p className="mt-4 rounded-[10px] bg-(--paper) p-4 leading-snug">{known.suspect ? <><b className="font-semibold">Suspect: {known.suspect.name}, “{known.suspect.text}”</b><br /><span className="text-(--soft)">Shipped {oclock(known.suspect.hour)}, {Math.round((known.first - known.suspect.hour) * 60)} minutes before the first error. Ask {known.suspect.who}.</span></> : <><b className="font-semibold">No release in the two hours before</b><br /><span className="text-(--soft)">It starts overnight, with the new date. It is not a person, it is the calendar.</span></>}</p>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-5 max-w-(--wide) text-(--soft)">{left ? "Pull on the cloth, pick a tear, mend it. The bigger it is, the more often it comes back." : "Everything is mended. Until the next release."}</p>
    </section>
  );
}

// --- The skein: three hundred errors, three balls of yarn ---------------------------
/** The fingerprint of an error: what is left once you remove what changes every time. */
function print({ message, stack }: Fault, numbers: boolean, codes: boolean, ours: boolean): string {
  let say = message;
  if (codes) say = say.replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{6}\b/g, "…");
  if (numbers) say = say.replace(/\d+/g, "#");
  let sum = 0x811c9dc5;
  for (const letter of [say, ...(ours ? stack.filter((file) => file.endsWith(".ts")) : stack)].join("|")) sum = Math.imul(sum ^ letter.charCodeAt(0), 0x01000193);
  return (sum >>> 0).toString(16).padStart(8, "0");
}
/** The balls settle in a spiral, from the largest to the smallest, without touching. */
function settle(radii: readonly number[], wide: number, tall: number) {
  const done: { x: number; y: number; r: number }[] = [];
  let from = 0;
  for (const r of radii) {
    for (let k = from; ; k++) {
      // The golden angle: the attempts cover the plane without leaving empty arms.
      const [turn, far] = [k * 2.39996, 2.6 * Math.sqrt(k)];
      const [x, y] = [wide / 2 + Math.cos(turn) * far * Math.sqrt(wide / tall), tall / 2 + Math.sin(turn) * far * Math.sqrt(tall / wide)];
      if (k > 9000 || done.every((one) => (one.x - x) ** 2 + (one.y - y) ** 2 > (one.r + r + 5) ** 2)) {
        done.push({ x, y, r });
        if (r < 9) from = Math.max(0, k - 60);
        break;
      }
    }
  }
  return done;
}

function Skein() {
  const host = useRef<HTMLDivElement>(null);
  const [numbers, setNumbers] = useState(false);
  const [codes, setCodes] = useState(false);
  const [ours, setOurs] = useState(false);
  const groups = useMemo(() => {
    const all = new Map<string, number[]>();
    FAULTS.forEach((fault, i) => {
      const key = print(fault, numbers, codes, ours);
      const group = all.get(key);
      if (group) group.push(i);
      else all.set(key, [i]);
    });
    return [...all].map(([key, members]) => ({ key, members })).sort((a, b) => b.members.length - a.members.length);
  }, [numbers, codes, ours]);
  const wool = useRef<{ of: unknown; at: { x: number; y: number; r: number }[] }>({ of: null, at: [] });
  const goals = useRef<{ x: number; y: number; r: number }[]>([]);
  useDrawing(host, (c, { width, height, dpr, delta, still }) => {
    c.scale(dpr, dpr);
    const [w, h, s] = [width / dpr, height / dpr, wool.current];
    const stamp = `${groups.length}${groups[0]?.key}${Math.round(w)}`;
    if (s.of !== stamp) {
      s.of = stamp;
      const unit = Math.min(8.4, w / 74, h / 52);
      settle(groups.map(({ members }) => unit * Math.sqrt(members.length)), w, h).forEach((spot, i) => groups[i]?.members.forEach((member) => (goals.current[member] = spot)));
    }
    let moving = false;
    const k = still ? 1 : 1 - Math.exp(-delta * 4.2);
    groups.forEach(({ members }) => {
      members.forEach((i, order) => {
        const goal = goals.current[i] ?? { x: w / 2, y: h / 2, r: 6 };
        const now = (s.at[i] ??= { ...goal });
        now.x += (goal.x - now.x) * k;
        now.y += (goal.y - now.y) * k;
        now.r += (goal.r - now.r) * k;
        moving ||= Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) + Math.abs(goal.r - now.r) > 0.4;
        const fault = FAULTS[i];
        const hue = TEARS[fault?.cause ?? 0]?.hue ?? "#b5122f";
        if (order === 0 && members.length > 4) {
          c.fillStyle = hue;
          c.beginPath();
          c.arc(now.x, now.y, now.r * 0.985, 0, 7);
          c.fill();
          c.fillStyle = "rgb(30 4 10 / 0.42)";
          c.fill();
        }
        // Each error is one turn of yarn: a great circle of the ball, seen from the front.
        const [tilt, turn, tone] = [((i * 61) % 97) / 97, ((i * 37) % 89) / 89, ((i * 23) % 31) / 31];
        c.strokeStyle = hue;
        c.lineWidth = Math.max(1.5, Math.min(3.4, now.r * 0.045 + 1.3));
        c.beginPath();
        c.ellipse(now.x, now.y, now.r, Math.max(0.5, now.r * Math.abs(Math.cos(tilt * Math.PI))), turn * Math.PI * 2, 0, members.length > 1 ? Math.PI : 4.4);
        c.stroke();
        c.strokeStyle = tone > 0.5 ? `rgb(255 255 255 / ${(tone - 0.5) * 0.75})` : `rgb(20 0 6 / ${(0.5 - tone) * 0.6})`;
        c.stroke();
      });
    });
    return moving;
  });
  return (
    <Part name="extra" tone="card">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.55fr]">
        <div>
          <Title>Three hundred alerts are often three balls of yarn</Title>
          <Lead className="mt-5">Each strand is an error. Their fingerprint tells which ones belong together, provided you ignore what changes every time.</Lead>
          <div className="mt-7 divide-y divide-(--line) border-y border-(--line)">
            <Flip label={<>Ignore the numbers <span className="text-(--soft)">cart 48213</span></>} on={numbers} onChange={setNumbers} className="min-h-14! rounded-none!" />
            <Flip label={<>Ignore the codes <span className="text-(--soft)">/photos/8f3ac2.jpg</span></>} on={codes} onChange={setCodes} className="min-h-14! rounded-none!" />
            <Flip label={<>Keep only our own files <span className="text-(--soft)">no extension, no library</span></>} on={ours} onChange={setOurs} className="min-h-14! rounded-none!" />
          </div>
          <p aria-live="polite" className="mt-6 text-[1.5rem] leading-snug tracking-[-0.02em]"><b className="font-semibold tabular-nums">{groups.length} {groups.length > 1 ? "balls" : "ball"}</b> for {FAULTS.length} errors. <span className="text-(--soft)">{groups.length === 3 ? "One per cause, exactly." : groups.length === FAULTS.length ? "In other words, none." : "Almost there."}</span></p>
        </div>
        <div>
          <div ref={host} aria-hidden className="relative h-[clamp(20rem,40vw,30rem)]" />
          <ul className="mt-4 grid gap-x-8 gap-y-2 text-[0.9375rem] sm:grid-cols-3">{groups.slice(0, 3).map(({ key, members }) => { const one = FAULTS[members[0] ?? 0]; return <li key={key} className="border-t border-(--line) pt-2 leading-snug"><b className="font-semibold tabular-nums">{members.length} error{members.length > 1 ? "s" : ""}</b> <span className={join(CODE, "text-(--soft)")}>{key}</span><br />{one && TEARS[one.cause]?.name}</li>; })}</ul>
        </div>
      </div>
    </Part>
  );
}

const scrap = "flex h-44 flex-col justify-center rounded-[10px] bg-(--paper) p-5 text-[1rem] leading-snug";
export function AccrocPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><rect x="1" y="1" width="22" height="22" rx="6" className="fill-(--tint)" /><path d="M7 5v9.5h10c-5.5-.5-8.5-3.5-10-9.5z" fill="#fff" /><path d="M4.5 8h5M4.5 11.5h5M10 12v5M14 12v5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Accroc" mark={mark} links={[["The tears", "#demo"], ["The kit", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Attach the thread", "#debut"]} />
      <main>
        <Fitting>
          <h1 className="text-[clamp(3rem,6.6vw,6.25rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em]">A thread came loose, we show you which one</h1>
          <Lead className="mt-6 max-w-[27em]!">Accroc catches your application’s errors, groups those that come from the same place, and traces them back to the line that gave way.</Lead>
          <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Attach the thread</Go><Go kind="bare" href="#demo">See the three tears</Go></p>
        </Fitting>
        <Skein />
        <Strip
          title="The sewing kit"
          items={[
            { title: "The code as you wrote it", text: "Even minified and scrambled for production. The real name, the real line number.", figure: <div className={join(scrap, CODE, "gap-3")}><span className="text-(--soft) line-through">n(e,t){"{"}return r(e)*(1-t.a){"}"}</span><span className="font-bold">total(cart, discount)</span></div> },
            { title: "One message, not two hundred", text: "The first tear warns you. The next ones add to the counter, silently.", figure: <div className={scrap}><span className="text-[2.5rem] leading-none font-semibold tabular-nums">{KNOWN[0]?.many} errors</span><span className="mt-2 text-(--soft)">one message, to one person</span></div> },
            { title: "The right person, right away", text: "The one who knows this file, according to your own rules. Not the whole team.", figure: <dl className={join(scrap, "gap-2")}>{[["discount.ts", "Selma"], ["thumbnail.ts", "Idrissa"], ["reminder.ts", "nobody, yet"]].map(([file, who]) => <div key={file} className="flex justify-between gap-4 border-b border-(--line) pb-2 last:border-0 last:pb-0"><dt className={CODE}>{file}</dt><dd className="text-(--soft)">{who}</dd></div>)}</dl> },
            { title: "A word for those who saw the hole", text: "Once it is mended, Accroc knows whom to tell. You review it, you send it.", figure: <div className={scrap}><p className="rounded-[14px] rounded-es-[4px] bg-(--card) p-4">“It was us, not you. Your cart is waiting for you, and so is your discount.”</p></div> },
            { title: "If it opens again, we tell you", text: "A mended tear that comes back is not a new tear. It keeps its history.", figure: <ol className={join(scrap, "gap-2")}>{["Mended on November 3", "Back on the 19th, with release 57", "Mended on the 19th, test added"].map((step) => <li key={step} className="border-s-3 border-(--tint) ps-3">{step}</li>)}</ol> },
          ]}
        />
        <ProofWall
          title="News from the workshop"
          voices={[
            { text: "Half of our alerts came from an extension that altered the page. We turned off one button, and the phone went quiet.", who: "Yann Le Goff", role: "developer at Marée Bleue" },
            { text: "I finally know what to answer to “it doesn’t work.”", who: "Fatou Ndiaye", role: "customer support at La Malle" },
            { text: "For three years we chased that February 29 bug. It was hiding in a birthday reminder. Mine.", who: "Colette Bruyère", role: "technical director, Agenda Pivoine" },
            { text: "The trail of actions taught us that our customers always delete their promo code. Now, we keep it for them.", who: "Selim Arslan", role: "product at Bazar du Port" },
            { text: "We thanked the person who had found the tear. They did not know they had found it.", who: "Hanne Vos", role: "Studio Brindille" },
          ]}
          note="Sample testimonials: these people and these companies are imaginary."
        />
        <PlanTable
          tone="card"
          title="By the number of errors, and may yours stay small"
          heads={[{ name: "Needle", price: "€0" }, { name: "Kit", price: "€26 per month" }, { name: "Workshop", price: "€80 per month" }]}
          rows={[
            { label: "Errors per month", cells: ["5,000", "50,000", "500,000"] },
            { label: "People on the team", cells: ["1", "unlimited", "unlimited"] },
            { label: "The trail of actions", cells: [true, true, true] },
            { label: "The suspect release", cells: [false, true, true] },
            { label: "Memory", cells: ["30 days", "90 days", "one year"] },
            { label: "Hosted on your side", cells: [false, false, true] },
          ]}
          act="Attach the thread"
          note="A bad day costs you nothing: beyond the quota, we keep one copy of each tear and stop counting."
        />
        <FaqLines
          title="Before you attach the thread"
          items={[
            ["How long does it take to install?", "Two lines in your application. The first error usually arrives before the coffee."],
            ["What do you see of our customers?", "Actions, never what they type. A filled-in field becomes “a filled-in field” before leaving their device."],
            ["What if your service goes down?", "Your application does not notice. The errors wait on the device and leave later."],
            ["Does everything have to be mended?", "No. A tear nobody touches can wait. You put it aside, and it comes back if it grows."],
          ]}
        />
        <EndCard
          title="A hole gets noticed. Better that you see it first."
          lead="Attach the thread today, and tomorrow you will know where the application is wearing thin."
          act={["Attach the thread", "#haut"]}
          art={<svg viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 top-4 h-12 w-full"><path d="M-10 48C160 20 320 70 520 44S900 18 1210 50" fill="none" stroke="#b5122f" strokeWidth="3" strokeDasharray="26 15" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
        />
      </main>
      <FootGiant name="Accroc" tone="tint" mark={mark} links={[["The tears", "#demo"], ["The kit", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Accroc, its customers, its prices and the 332 errors are imaginary. The counts, the suspect release and the fingerprints are computed in the page from these errors." />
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

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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
/** A table row, in equal columns as long as the screen is narrow. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A table: one row per question you ask yourself before paying. On a phone, the question sits above its answers and the offers stay side by side. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* The roles are stated again: some screen readers forget a table once its layout changes. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Included</span></> : <span className="text-(--soft)">No</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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

/** Mounts a 2D scene in `host`, which must be positioned. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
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
