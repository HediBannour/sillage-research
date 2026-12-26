"use client";

import "@fontsource-variable/syne/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LINKS: readonly Way[] = [["The view", "#demo"], ["What you see from it", "#fonctions"], ["Orientation table", "#horizon"], ["Pricing", "#tarifs"], ["Questions", "#questions"]];
/** The page opens at sunset. The three other times of day start from these settings and only change their colors. */
const LOOK: Look = {
  paper: "#2b1a33",
  card: "#3a2443",
  ink: "#ffe9d6",
  soft: "#d3b4bd",
  line: "#5a3f62",
  tint: "#ff9d6c",
  onTint: "#2b1320",
  display: "'Syne Variable', 'Trebuchet MS', sans-serif",
  text: "'Instrument Sans Variable', 'Segoe UI', sans-serif",
  dark: true,
  round: 16,
  press: 10,
  weight: 700,
  track: -0.035,
  lead: 1.02,
  size: 3.5,
};

// --- The spaces -------------------------------------------------------------
type Kind = "pie" | "bars" | "plan" | "road" | "curve" | "sky" | "lines";
interface Leaf {
  name: string;
  text: string;
  kind: Kind;
}
interface Space {
  name: string;
  hour: string;
  look: Look;
  tabs: readonly [Leaf, Leaf, Leaf];
  /** The sky overhead, at the horizon, the far ridges, the near ones, the sun or moon. Then its position, the stars, the mist. */
  sky: readonly [string, string, string, string, string];
  place: readonly [number, number, number, number];
}
const SPACES: readonly [Space, ...Space[]] = [
  {
    name: "Travel",
    hour: "at sunset",
    look: LOOK,
    sky: ["#2f1d45", "#e67f62", "#9a5272", "#1f1129", "#ffc08a"],
    place: [0.86, 0.65, 0.35, 0.55],
    tabs: [
      { name: "Night train to Vienna", text: "Departure at 7:12\u00a0pm. Top bunk, mountain side. The bar car closes when the bartender gets sleepy.", kind: "road" },
      { name: "Weather at the pass", text: "Dry until Thursday, then we’ll see. That is exactly what the forecast says.", kind: "curve" },
      { name: "Room on the square", text: "Two nights, one window, one fountain. The host points out that the fountain does not stop.", kind: "plan" },
    ],
  },
  {
    name: "Reading",
    hour: "at night",
    look: { ...LOOK, paper: "#0e1a2b", card: "#17263b", ink: "#e7effa", soft: "#a5b6cc", line: "#2c3f59", tint: "#f3d98b", onTint: "#14202f" },
    sky: ["#070e1d", "#28456f", "#263f64", "#070c17", "#f8efd4"],
    place: [0.115, 0.76, 1, 0.5],
    tabs: [
      { name: "Serial, chapter 12", text: "She opened the door, and it was not the right one. Behind it was a second hallway, longer than the house.", kind: "lines" },
      { name: "Dictionary: belvedere", text: "From the Italian bel vedere, beautiful view. A pavilion or terrace in a high place, from which you can see far.", kind: "lines" },
      { name: "The sky tonight", text: "The Big Dipper to the north, the bowl tipped over. Extend its edge five times: that is the North Star.", kind: "sky" },
    ],
  },
  {
    name: "Home",
    hour: "at dawn",
    look: { ...LOOK, paper: "#fdeee6", card: "#fff8f3", ink: "#3c1c2e", soft: "#76505c", line: "#efcfc2", tint: "#b0384f", onTint: "#ffffff", dark: false },
    sky: ["#f5cdc6", "#fff0dc", "#eebfb8", "#6a3c4e", "#fffaf0"],
    place: [0.18, 0.63, 0, 1],
    tabs: [
      { name: "Plum tart", text: "Shortcrust, eight hundred grams of plums, skin side down. Forty minutes, not one more.", kind: "pie" },
      { name: "Swimming pool hours", text: "Tuesday and Thursday until 9\u00a0pm. Closed on the day you remembered your swimsuit.", kind: "bars" },
      { name: "Replace a washer", text: "Turn off the water. No, the other valve. Unscrew the head, keep the old washer: you will need it to match the new one.", kind: "plan" },
    ],
  },
  {
    name: "Work",
    hour: "at high noon",
    look: { ...LOOK, paper: "#e9f3fb", card: "#ffffff", ink: "#0e2a47", soft: "#45617f", line: "#c4dbec", tint: "#1f5fa8", onTint: "#ffffff", dark: false },
    sky: ["#9fcdf0", "#eaf6fd", "#b1d2e6", "#1e4f58", "#ffffff"],
    place: [0.86, 0.955, 0, 0.35],
    tabs: [
      { name: "Quarterly budget", text: "Shipping has doubled. The other lines apologize. Total to be approved before Friday, 5\u00a0pm.", kind: "bars" },
      { name: "Booth layout", text: "Nine square meters, a corner, no floor outlet. Bring an extension cord and some optimism.", kind: "plan" },
      { name: "Call for bids, lot 4", text: "Forty pages, thirty-eight of them definitions. The useful question is on page 31.", kind: "lines" },
    ],
  },
];

// --- The landscape -----------------------------------------------------------
const VISTA = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime;
uniform vec3 uTop, uLow, uFar, uNear, uSun, uDisc, uStar;
uniform vec4 uPlace;
out vec4 color;
float hash(float n) { n = fract(n * .1031); n *= n + 33.33; n *= n + n; return fract(n); }
float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wave(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }
float haze(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
// Sharp ridges in the distance, hills up close.
float crest(float x, float seed, bool sharp) {
  float sum = 0., part = .52, keep = 1.;
  for (int i = 0; i < 6; i++) {
    float n = wave(x + seed);
    if (sharp) { n = 1. - abs(n * 2. - 1.); sum += part * n * keep; keep = mix(.55, 1., n); } else sum += part * n;
    x = x * 2.05 + 4.3; part *= .475;
  }
  return sum;
}
void main() {
  // On a phone, the page is much taller than the view: the landscape stays at the top, the sun comes down
  // below the text, into the space left for it, and the forest continues underneath.
  bool small = uRes.x < 768.;
  float unit = small ? clamp(uRes.x * 2.5, 940., 1080.) : uRes.y;
  vec2 star = small ? vec2(mix(.5, uStar.x, .8), .5 + .22 * uStar.y) : uStar.xy;
  // On a tablet, the moon moves away from the sentences.
  if (!small && star.x < .15) star.x = min(star.x, .5 - 352. / uRes.x);
  star.y -= uStar.z;
  vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1. - (uRes.y - gl_FragCoord.y) / unit);
  // The sun and the clouds keep their proportions; the ridges do squeeze together.
  vec2 q = vec2((uv.x - .5) * uRes.x / unit, uv.y);
  float zoom = max(uRes.x / unit, .62);
  vec2 p = vec2((uv.x - .5) * zoom, uv.y);
  float sun = (uPlace.x - .5) * zoom * (small ? .8 : 1.);
  float side = abs(p.x) / zoom * 2., left = 1.;
  vec3 sum = vec3(0);
  // Seven layers, from front to back: stop as soon as one layer hides everything behind it.
  for (int i = 6; i >= 0; i--) {
    float t = float(i) / 6., seed = float(i) * 17.3 + 4., wide = mix(1.7, 3.6, t);
    float x = p.x + (uPointer.x - .5) * .05 * t * t;
    float base = mix(.5, .085, pow(t, .78)) + side * side * mix(.17, .12, t), tall = mix(.3, .1, pow(t, .6));
    if (uv.y > base + tall * .55 + .045) continue;
    float top = base + tall * (crest(x * wide, seed, i < 4) - .5);
    if (i > 4) {
      float row = x * mix(52., 30., t - .66), tree = fract(row) - .5, grown = hash(floor(row) + float(i) * 7.);
      top += max(0., 1. - abs(tree) * 2.3) * (.012 + .03 * grown) * step(.16, grown);
    }
    float edge = smoothstep(-1.2, 1.2, (top - uv.y) * unit);
    if (edge <= 0.) continue;
    vec3 rock = mix(uFar, uNear, pow(t, 1.15));
    // The ridges run down at an angle: one face takes the color of the sun, the other keeps the shade.
    float turn = clamp((sun - p.x) * 7., -1., 1.), lean = x + (top - uv.y) * .5 * turn;
    float slope = crest((lean + .005) * wide, seed, i < 4) - crest((lean - .005) * wide, seed, i < 4);
    float lit = clamp(-slope * turn * 9., -1., 1.) * (1. - t) * smoothstep(top - .2, top - .005, uv.y);
    rock = mix(rock, lit > 0. ? uSun : uNear, abs(lit) * (lit > 0. ? .3 : .22));
    // The mist sleeps at the foot of each one.
    float fog = (1. - smoothstep(top - .2, top - .03, uv.y)) * uPlace.w * (1. - t * .75);
    rock = mix(rock, mix(uFar, uLow, .72), fog * (.62 + .25 * haze(vec2(x * 4. + uTime * .03, uv.y * 13. + float(i)))));
    sum += rock * edge * left;
    left *= 1. - edge;
    if (left < .01) break;
  }
  vec3 c = vec3(0);
  if (left > .01) {
    c = mix(uLow, uTop, smoothstep(.42, .92, uv.y));
    float far = length(vec2((uv.x - star.x) * uRes.x / unit, uv.y - star.y));
    float veil = haze(vec2(q.x * 2.2 + uTime * .012, uv.y * 17.)) * .6 + haze(vec2(q.x * 5. - uTime * .02, uv.y * 41.)) * .4;
    float band = smoothstep(.5, .85, veil) * smoothstep(.5, .7, uv.y) * (1. - smoothstep(.8, 1.04, uv.y));
    c = mix(c, mix(uLow, uSun, .45), band * .34);
    c = mix(c, uDisc, (.62 - uPlace.z * .28) * exp(-far * 5.) * (1. - band * .4));
    c = mix(c, uDisc, 1. - smoothstep(.0445, .0465, far));
    // The stars: one cell in twenty holds one, and it breathes.
    vec2 cell = q * 95.;
    float luck = hash2(floor(cell));
    float spark = step(.952, luck) * (1. - smoothstep(0., .34, length(fract(cell) - .5 - (vec2(hash(luck * 910.), hash(luck * 370.)) - .5) * .5)));
    c += spark * uPlace.z * (.55 + .45 * sin(uTime * (1. + luck * 2.) + luck * 60.)) * smoothstep(.55, .85, uv.y) * smoothstep(.05, .075, far);
  }
  color = vec4(sum + c * left + (hash2(gl_FragCoord.xy) - .5) / 110., 1.);
}`;
const light = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);
function Vista({ space }: { space: Space }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef<number[] | null>(null);
  const turn = useRef({ from: space, to: space, t: 1 });
  const reduced = useReducedMotion(host);
  useShader(host, VISTA, ({ gl, uniform, delta }) => {
    const goal = [...space.sky.flatMap(light), ...space.place];
    const old = (now.current ??= goal);
    // The day turns in a second and a half. In reduced motion, it has already turned.
    const ease = reduced ? 1 : 1 - Math.exp(-delta * 2.6);
    now.current = old.map((value, i) => value + ((goal[i] ?? 0) - value) * ease);
    ["uTop", "uLow", "uFar", "uNear", "uSun"].forEach((name, i) => gl.uniform3fv(uniform(name), (now.current ?? goal).slice(i * 3, i * 3 + 3)));
    gl.uniform4fv(uniform("uPlace"), now.current.slice(15, 19));
    // A sun does not slide across the sky: one sets behind the ridges, the other rises.
    let { from, to, t } = turn.current;
    if (to !== space) [from, to, t] = t < 0.5 ? [from, space, t] : [to, space, 1 - t];
    t = reduced ? 1 : Math.min(1, t + delta / 1.7);
    turn.current = { from, to, t };
    const { sky, place } = t < 0.5 ? from : to;
    gl.uniform3fv(uniform("uDisc"), light(sky[4]));
    gl.uniform3f(uniform("uStar"), place[0], place[1], 0.8 * (1 - Math.abs(2 * t - 1)) ** 2);
  }, 1);
  return <div ref={host} aria-hidden style={{ background: `linear-gradient(${space.sky[0]}, ${space.sky[1]} 55%, ${space.sky[3]})` }} className="absolute inset-0" />;
}

/** The railing and the spyglass: you are on the terrace, the landscape is on the other side. */
const Railing = ({ tone }: { tone: string }) => (
  <svg viewBox="0 0 1600 190" preserveAspectRatio="xMidYMax slice" aria-hidden style={{ color: tone }} className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full fill-none stroke-current">
    <path d="M0 74h1600M0 88h1600M0 168h1600" strokeWidth="6" />
    {Array.from({ length: 50 }, (_, i) => <path key={i} strokeWidth="4" d={`M${i * 32 + 8} 88v80M${i * 32 + 8} 112c-9 6-9 26 0 32c9-6 9-26 0-32`} />)}
    <g className="fill-current stroke-none max-md:translate-x-[-280px]">
      <path d="M1196 190l8-72h22l8 72zM1206 118V84h18v34z" />
      <path d="M1158 22l82-14 6 34-82 16c-10 0-16-32-6-36zM1240 4l22-4 10 48-22 4zM1190 56h50l-10 30h-30z" />
      <path d="M1148 20l12-2 6 40-12 2z" />
    </g>
  </svg>
);

/** What a tab shows: one drawing per kind of page, in the colors of the hour. */
function Picture({ kind }: { kind: Kind }) {
  const bars = [52, 88, 40, 116, 70, 96];
  return (
    <svg viewBox="0 0 360 150" aria-hidden className="w-full rounded-[10px] bg-(--paper) fill-none stroke-(--ink) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
      {kind === "pie" && <><circle cx="180" cy="75" r="62" className="fill-(--card)" />{[[0, 1], [22, 6], [44, 11]].flatMap(([r = 0, many = 1]) => Array.from({ length: many }, (_, i) => <ellipse key={`${r}-${i}`} cx={180 + r * Math.cos((i / many) * 6.283)} cy={75 + r * Math.sin((i / many) * 6.283)} rx="10" ry="6.5" transform={`rotate(${(i / many) * 360 + 90} ${180 + r * Math.cos((i / many) * 6.283)} ${75 + r * Math.sin((i / many) * 6.283)})`} className="fill-(--tint)" />))}</>}
      {kind === "bars" && <>{bars.map((h, i) => <rect key={i} x={40 + i * 48} y={134 - h} width="32" height={h} className={i === 3 ? "fill-(--tint)" : "fill-(--line)"} />)}<path d="M26 134h310" /></>}
      {kind === "plan" && <><path d="M60 24h240v102H60zM60 76h84M144 24v30M208 126V88h92" /><path d="M144 54a30 30 0 0130 30" className="stroke-(--tint)" /><rect x="228" y="38" width="52" height="28" className="fill-(--tint) stroke-(--tint)" /></>}
      {kind === "road" && <><path d="M30 118c40-60 80 6 120-40s60-60 100-30 40 20 80-20" className="stroke-(--tint) stroke-[4]" />{[[30, 118], [150, 78], [250, 48], [330, 28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" className="fill-(--paper)" />)}<path d="M20 138l34-22 26 14 40-30 34 24 50-34 44 30 40-18 50 26" className="stroke-(--line)" /></>}
      {kind === "curve" && <><path d="M26 128h310" className="stroke-(--line)" /><path d="M30 104c40-8 52-50 92-46s44 26 82 10 40-44 126-26" className="stroke-(--tint) stroke-[4]" /><path d="M262 78l-8 16M284 78l-8 16M306 78l-8 16M273 98l-8 16M295 98l-8 16" /></>}
      {/* The Big Dipper in its true shape, north to the right: from the edge of the bowl, five times its height leads to the North Star. */}
      {kind === "sky" && <><path d="M90 10l27 31 5 23 5 27-16 12 13 34 26 1-23-47" className="stroke-(--line)" /><path d="M150 138l138-6" className="[stroke-dasharray:2_9]" />{[[90, 10], [117, 41], [122, 64], [127, 91], [111, 103], [124, 137], [150, 138]].map(([x = 0, y = 0]) => <path key={x} d={`M${x} ${y - 6}v12M${x - 6} ${y}h12`} className="stroke-[3]" />)}<path d="M288 118v28M274 132h28" className="stroke-(--tint) stroke-[4]" /></>}
      {kind === "lines" && <><path d="M96 34h218M96 56h232M96 78h196M34 100h290M34 122h180" className="stroke-(--line) stroke-[7]" /><path d="M36 82V32h42M36 56h28" className="stroke-(--tint) stroke-[9]" /></>}
    </svg>
  );
}

const NUDGES: Record<string, number | undefined> = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 };
function Browser({ at, byHand, onSpace }: { at: number; byHand: boolean; onSpace: (at: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<readonly [number, number]>([0, 1]);
  const [pane, setPane] = useState(0);
  const [split, setSplit] = useState(false);
  const [cut, setCut] = useState(52);
  const space = SPACES[at] ?? SPACES[0];
  const show = (tab: number) => setOpen(!split || pane === 0 ? [tab, open[1] === tab ? open[0] : open[1]] : [open[0] === tab ? open[1] : open[0], tab]);
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = view.current?.getBoundingClientRect();
    if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const part = innerWidth < 768 ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width;
    setCut(Math.round(Math.min(75, Math.max(25, part * 100))));
  };
  const nudge = (event: KeyboardEvent) => {
    const step = NUDGES[event.key];
    if (!step) return;
    event.preventDefault();
    setCut(Math.min(75, Math.max(25, cut + step)));
  };
  // A space chosen above, outside this frame, also stops the demo.
  useTour(host, byHand ? [] : [[2600, () => onSpace(1)], [2600, () => onSpace(2)], [2400, () => onSpace(3)], [1600, () => setSplit(true)], [1200, () => setCut(64)], [1500, () => setCut(42)], [1800, () => onSpace(0)]], 0.4);

  return (
    <div ref={host} id="demo" data-part="demo" className="relative mx-auto grid max-w-[66rem] scroll-mt-20 gap-2.5 rounded-[20px] border border-(--ink)/20 bg-(--paper)/84 p-2.5 text-start shadow-[0_60px_90px_-40px_rgb(0_0_0/0.65)] md:grid-cols-[14.5rem_1fr]">
      <div className="flex min-w-0 flex-col gap-1.5 p-1.5">
        <p className="px-2 font-(family-name:--display) text-[1.375rem] font-[700] tracking-[-0.03em]">{space.name}</p>
        <ul className="grid gap-1" aria-label={`Tabs in ${space.name}`}>
          {space.tabs.map(({ name }, i) => {
            const on = open[0] === i || (split && open[1] === i);
            return <li key={name}><button type="button" aria-pressed={on} onClick={() => show(i)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-(--press) px-2.5 text-start text-[0.9375rem] leading-tight", on ? "bg-(--card) font-semibold" : "hover:bg-(--card)/55")}><span aria-hidden className={join("size-2.5 shrink-0 rounded-full border-2 border-(--tint)", on && "bg-(--tint)")} />{name}</button></li>;
          })}
        </ul>
        <button type="button" onClick={() => setSplit(!split)} className={join(RING, "mt-1 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border border-(--ink)/25 px-2.5 text-[0.9375rem] hover:border-(--ink) md:mt-auto")}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-2"><rect x="3" y="4" width="18" height="16" rx="3" /><path d={split ? "M12 4v16" : "M16 9l3 3-3 3M8 9l-3 3 3 3"} /></svg>
          {split ? "Put the view back together" : "Split the view in two"}
        </button>
      </div>
      <div ref={view} style={{ "--cut": split ? `${cut}%` : "100%" } as CSSProperties} className="relative flex h-[22rem] min-w-0 overflow-hidden rounded-[13px] max-md:flex-col md:h-[25rem]">
        {(split ? open : [open[0]]).map((tab, i) => {
          const leaf = space.tabs[tab] ?? space.tabs[0];
          return (
            <article key={i} onPointerDown={() => setPane(i)} className={join("@container min-h-0 min-w-0 shrink-0 overflow-hidden bg-(--card) p-5 md:p-7", i ? "flex-1" : "h-(--cut) md:h-full md:w-(--cut)")}>
              {/* When wide, the drawing and the text share the page; when narrow, one goes under the other. */}
              <div className={join("grid gap-x-8 gap-y-5 @[38rem]:h-full @[38rem]:grid-cols-[1.7fr_1fr] @[38rem]:items-center", split && "max-md:grid-cols-[7rem_1fr] max-md:gap-x-4")}>
                <Picture kind={leaf.kind} />
                <div>
                  <h2 className="font-(family-name:--display) text-[clamp(1.25rem,5.2cqw,1.875rem)] leading-[1.08] font-[700] tracking-[-0.03em]">{leaf.name}</h2>
                  <p className="mt-2.5 max-w-[34em] leading-relaxed text-(--soft)">{leaf.text}</p>
                </div>
              </div>
            </article>
          );
        })}
        {split && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="View divider"
            aria-valuenow={cut}
            aria-valuemin={25}
            aria-valuemax={75}
            onKeyDown={nudge}
            onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
            onPointerMove={drag}
            className={join(RING, "absolute z-10 grid touch-none place-items-center max-md:inset-x-0 max-md:top-(--cut) max-md:h-11 max-md:-translate-y-1/2 max-md:cursor-row-resize md:inset-y-0 md:left-(--cut) md:w-11 md:-translate-x-1/2 md:cursor-col-resize")}
          >
            <span aria-hidden className="absolute bg-(--paper) max-md:inset-x-0 max-md:h-2 md:inset-y-0 md:w-2" />
            <span aria-hidden className="relative rounded-full bg-(--tint) max-md:h-1.5 max-md:w-12 md:h-12 md:w-1.5" />
          </div>
        )}
      </div>
    </div>
  );
}

// --- The orientation table ---------------------------------------------------
/** Forty-six sample tabs: which space, and how many days they have been open. Many recent ones, a few fossils. */
const OPENED = Array.from({ length: 46 }, (_, i) => {
  const luck = Math.abs(Math.sin((i + 1) * 78.233) * 43758.5453) % 1;
  return { space: i % 4, turn: ((Math.floor(i / 4) + 0.5 + (luck - 0.5) * 0.5) / 12) * 0.9 + 0.05, days: Math.min(60, -Math.log(1 - luck * 0.985) * 14) };
});
const reach = (days: number) => 96 + Math.sqrt(days / 60) * 372;
const ray = (turn: number, r: number) => [500 - Math.cos(turn * Math.PI) * r, 500 - Math.sin(turn * Math.PI) * r] as const;
const arc = (r: number) => `M${500 - r} 500A${r} ${r} 0 01${500 + r} 500`;
function Orientation() {
  const [limit, setLimit] = useState(12);
  const kept = OPENED.filter(({ days }) => days <= limit);
  return (
    <section id="horizon" data-part="extra" className="scroll-mt-0 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[1.15fr_1fr]">
          <Title>What you stop opening drifts away</Title>
          <Lead>On the orientation table, you are at the center. Each line is a tab, and the longer you have forgotten it, the longer the line. Past the limit, it disappears behind the ridge.</Lead>
        </div>
        <svg viewBox="0 0 1000 544" role="img" aria-label={`${kept.length} ${kept.length === 1 ? "tab" : "tabs"} in view out of ${OPENED.length}.`} className="mx-auto mt-12 block w-full max-w-[62rem] max-sm:-mx-5 max-sm:w-[calc(100%+2.5rem)]">
          <path d={`${arc(494)}z`} className="fill-(--paper) stroke-(--ink) stroke-2" />
          <path d={`${arc(reach(limit))}z`} className="fill-(--tint)/16 stroke-(--tint) stroke-[3]" />
          {([[1, "yesterday", 1], [7, "a week", -1], [30, "a month", 1]] as const).map(([days, label, side]) => (
            <g key={label}><path d={arc(reach(days))} className="fill-none stroke-(--ink)/35 [stroke-dasharray:2_7]" /><text x={500 + side * reach(days)} y="532" textAnchor="middle" className="fill-(--soft) text-[18px] max-sm:text-[32px]">{label}</text></g>
          ))}
          {OPENED.map(({ space, turn, days }, i) => {
            const on = days <= limit;
            const angle = (space + turn) / 4;
            const [[ax, ay], [bx, by]] = [ray(angle, 64), ray(angle, reach(days))];
            return (
              <g key={i} className={join("transition-opacity duration-300 motion-reduce:transition-none", !on && "opacity-45")}>
                <path d={`M${ax} ${ay}L${bx} ${by}`} className={join("stroke-(--ink)", on ? "stroke-[1.6]" : "stroke-1 [stroke-dasharray:3_6]")} />
                <circle cx={bx} cy={by} r="6.5" className={join("stroke-(--ink) stroke-2", on ? "fill-(--tint)" : "fill-(--paper)")} />
              </g>
            );
          })}
          {[1, 2, 3].map((n) => { const [[ax, ay], [bx, by]] = [ray(n / 4, 40), ray(n / 4, 494)]; return <path key={n} d={`M${ax} ${ay}L${bx} ${by}`} className="stroke-(--ink) stroke-2" />; })}
          {SPACES.map(({ name }, n) => { const [x, y] = ray((n + 0.5) / 4, 420); return <text key={name} x={x} y={y + 6} textAnchor="middle" className="fill-(--ink) stroke-(--paper) stroke-[8] font-(family-name:--display) text-[24px] font-[700] [paint-order:stroke] max-sm:text-[32px]">{name}</text>; })}
          <circle cx="500" cy="500" r="42" className="fill-(--ink)" />
          <text x="500" y="500" textAnchor="middle" dominantBaseline="central" className="fill-(--paper) text-[18px] font-semibold max-sm:text-[28px]">You</text>
        </svg>
        <div className="mt-6 grid items-center gap-x-14 gap-y-4 lg:grid-cols-2">
          <Dial label="A forgotten tab fades after" shown={limit === 1 ? "1 day" : `${limit}\u00a0days`} value={limit} min={1} max={60} onChange={setLimit} />
          <p aria-live="polite" className="text-[clamp(1.25rem,2.1vw,1.5rem)] leading-snug font-semibold tracking-[-0.015em]">{kept.length} {kept.length === 1 ? "tab" : "tabs"} in view, {OPENED.length - kept.length} behind the ridge. <span className="font-normal text-(--soft)">One word in the search brings them back.</span></p>
        </div>
      </div>
    </section>
  );
}

/** A window set in front of the landscape of the hour, for the tabs in the features section. */
const Glass = ({ space: { sky, place }, d, note }: { space: Space; d: string; note: string }) => {
  const [top, low, far, near, sun] = sky;
  return (
    <svg viewBox="0 0 640 400" aria-hidden style={{ background: `linear-gradient(${top}, ${low} 58%)` }} className="w-full overflow-hidden rounded-(--round) fill-none stroke-(--ink) stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]">
      <circle cx={70 + place[0] * 500} cy={330 - place[1] * 300} r="24" fill={sun} className="stroke-none" />
      {["M0 250l70-58 52 34 78-76 66 58 50-30 92 70 70-88 74 62 88-44v222H0z", "M0 292l96-50 60 32 92-62 84 60 66-26 90 48 72-40 80 30v116H0z", "M0 340l80-36 96 30 110-46 104 44 92-30 158 40v58H0z"].map((ridge, i) => (
        <path key={ridge} d={ridge} style={{ fill: `color-mix(in oklab, ${near} ${[12, 48, 100][i]}%, ${far})` }} className="stroke-none" />
      ))}
      <path d={d} className="fill-(--paper)" fillOpacity="0.94" />
      <text x="320" y="381" textAnchor="middle" className="fill-[#ffffff] stroke-none text-[21px] font-semibold">{note}</text>
    </svg>
  );
};

export function BelvederePage() {
  const [at, setAt] = useState(0);
  const [byHand, setByHand] = useState(false);
  const [turning, setTurning] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const space = SPACES[at] ?? SPACES[0];
  // The whole page changes its time of day with the space. A fade, long enough for the sun to arrive.
  const go = (next: number) => {
    window.clearTimeout(timer.current);
    setTurning(true);
    setAt(next);
    timer.current = window.setTimeout(() => setTurning(false), 1000);
  };
  const sign = <svg viewBox="0 0 30 30" aria-hidden className="size-7.5 fill-none stroke-current stroke-[2.6] [stroke-linecap:round]"><path d="M3 26h24M5 26V16M25 26V16M3 16h24M11 26v-6M19 26v-6" /><circle cx="15" cy="8" r="4.5" className="fill-(--tint) stroke-(--tint)" /></svg>;
  return (
    <div id="haut" data-tourne={turning || undefined} style={dressed(space.look)} className="min-h-svh text-balance">
      <style href="belvedere" precedence="low">{"@media (prefers-reduced-motion:no-preference){[data-tourne],[data-tourne] *{transition:background-color 1s,color 1s,border-color 1s,fill 1s,stroke 1s!important}}"}</style>
      <NavRail name="Belvédère" mark={sign} links={LINKS} act={["Settle in", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="relative overflow-hidden px-4 pt-16 pb-52 text-center sm:px-8 lg:pt-20">
            <Vista space={space} />
            <div className="relative">
              <h1 className="font-(family-name:--display) text-[clamp(1.6rem,8.5vw,3.25rem)] leading-[0.94] font-[800] tracking-[-0.055em] md:text-[clamp(3.25rem,6.8vw,6.5rem)]">A browser with a view</h1>
              <p className="mx-auto mt-6 max-w-[31em] text-[1.1875rem] leading-relaxed [text-shadow:0_0_1.5rem_var(--paper),0_0_0.5rem_var(--paper)]">Your tabs live in four landscapes. Change spaces and the light changes too. So does your head, a little.</p>
              <fieldset className="mx-auto mt-[16rem] mb-9 grid w-fit grid-cols-2 gap-1.5 rounded-[18px] bg-(--paper)/70 p-1.5 backdrop-blur-lg md:mt-7 md:flex">
                <legend className="sr-only">Choose a space</legend>
                {SPACES.map(({ name, hour, sky }, i) => (
                  <label key={name} className={join("relative flex min-h-13 cursor-pointer items-center gap-3 rounded-[13px] py-1.5 ps-2 pe-4 text-start leading-tight has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--ink)", i === at ? "bg-(--card)" : "hover:bg-(--card)/50")}>
                    <input type="radio" name="belvedere-espace" checked={i === at} onChange={() => { setByHand(true); go(i); }} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
                    <span aria-hidden style={{ background: `radial-gradient(circle at 50% 62%, ${sky[4]} 0 22%, transparent 24%), linear-gradient(${sky[0]}, ${sky[1]} 62%, ${sky[3]} 63%)` }} className="size-9 rounded-full border border-(--ink)/30" />
                    <span><b className={join("block font-semibold", i === at && "underline decoration-(--tint) decoration-2 underline-offset-4")}>{name}</b><span className="text-[0.875rem] text-(--soft)">{hour}</span></span>
                  </label>
                ))}
              </fieldset>
              <Browser at={at} byHand={byHand} onSpace={go} />
            </div>
            <Railing tone={space.look.dark ? "#0b0613" : (space.look.ink ?? "")} />
          </section>
          <Tabs
            tone="card"
            title="What you see from up here"
            items={[
              { title: "A glance, without going there", text: "A link opens on top of the page, as if you were leaning over. One step back, and you are where you were.", figure: <Glass space={space} note="Lean over, lean back" d="M70 60h500v210H70zM170 96h300v150H170zM196 128h150M196 152h220M196 176h190" /> },
              { title: "Two pages, one window", text: "The contract on the left, its translation on the right. The bar in the middle pulls like a curtain.", figure: <Glass space={space} note="Pull the curtain" d="M70 60h500v210H70zM330 60v210M110 104h170M110 128h150M110 152h180M370 104h150M370 128h160M370 152h120M330 140v50" /> },
              { title: "Each space has its own keys", text: "The work account stays at work, the home account at home. Nobody gets the wrong mailbox.", figure: <Glass space={space} note="Four locks" d="M70 80h110v180H70zM200 80h110v180H200zM330 80h110v180H330zM460 80h110v180H460zM125 160a12 12 0 100 24 12 12 0 000-24M255 160a12 12 0 100 24 12 12 0 000-24M385 160a12 12 0 100 24 12 12 0 000-24M515 160a12 12 0 100 24 12 12 0 000-24" /> },
              { title: "Nobody behind you", text: "The trackers stay at the bottom of the trail. You can see the list of them, if you like round numbers.", figure: <Glass space={space} note="The gate is closed" d="M70 60h500v210H70zM110 230V130l210-40 210 40v100M320 90v140M110 170h420" /> },
            ]}
          />
          <ProofLedger
            title="What they see when they open it"
            heads={["Who", "Their spaces", "In view"]}
            rows={[
              ["Anselme Roubaud, translator", "One per language, and one for the swear words", "9 tabs, down from 71"],
              ["Écuelles Hut", "Bookings, weather, supplies", "6 tabs"],
              ["Woodpecker Studio", "One per client, erased once they have paid", "14 tabs"],
              ["Fanny and Joséphine Lam", "Hers, hers and theirs", "11 tabs between the two of them"],
            ]}
            note="Sample people and businesses: none of them exists."
          />
          <Orientation />
          <PlanTable
            title="The price of the view"
            heads={[{ name: "Hiker", price: "€0" }, { name: "Guide", price: "€6" }, { name: "Lodge", price: "€11" }]}
            rows={[
              { label: "Per person per month", cells: ["Forever", "No commitment", "No commitment"] },
              { label: "Spaces", cells: ["Four", "Unlimited", "Unlimited"] },
              { label: "Split view", cells: [true, true, true] },
              { label: "Your spaces on your phone", cells: [false, true, true] },
              { label: "Shared spaces", cells: [false, "With one person", "With the whole team"] },
              { label: "Searchable history", cells: ["Thirty days", "One year", "One year"] },
            ]}
            act="Settle in"
          />
          <FaqTalk
            tone="card"
            title="Leaning on the railing"
            items={[
              ["Do my bookmarks come with me?", "Yes. Belvédère reads the ones in your current browser, asks which space to put them in and leaves the originals alone."],
              ["Does the light have to change?", "No. A single time of day can serve all your spaces. But give it a week: you know where you are before reading a word."],
              ["What about my passwords?", "They are encrypted on your computer, in the space where you typed them. We cannot read them, not even standing on a chair."],
              ["What does Belvédère mean?", "Beautiful view, in Italian: bel vedere. It is a terrace built for nothing but looking."],
            ]}
          />
          <EndPoster tone="tint" title="Come and see, the sky is clear" act={["Open Belvédère", "#haut"]} />
        </main>
        <FootGiant name="Belvédère" letter={0.74} links={LINKS} note="Demo page. Belvédère, its customers and its prices are imaginary, and so are the pages shown in its tabs. The landscape is calculated in your browser, without an image. The origin of the word is true, and so is the method for finding the North Star." />
      </div>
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

/** A rail on the left on large screens, a bar at the top elsewhere. The page shifts to match: `RAILED` on its content. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Main" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
        <Brand name={name} mark={mark} className="lg:mb-6" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(LINK, "max-lg:hidden")}>{label}</a>)}
        <Go href={act[1]} className="mt-auto max-lg:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="lg:hidden" />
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

/** A register: who uses it, and for what. Proof by use rather than by logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
