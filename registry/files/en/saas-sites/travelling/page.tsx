"use client";

import "@fontsource-variable/big-shoulders/index.css";
import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#2b060b",
  card: "#3b0c14",
  ink: "#fff0dc",
  soft: "#ecc3ad",
  line: "#74333a",
  tint: "#ffcf8a",
  onTint: "#2b060b",
  display: "'Big Shoulders Variable', 'Big Shoulders', sans-serif",
  text: "'Barlow Semi Condensed', sans-serif",
  dark: true,
  round: 4,
  press: 4,
  weight: 800,
  track: -0.01,
  lead: 1.05,
  size: 5,
};

/** A lake at sunset, in planes set at true distances: moving the camera is enough to give birth to depth. */
const LAKE = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform vec4 uCam;
uniform float uOpen;
out vec4 color;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float ridge(float x, float s) { return n1(x + s) * .56 + n1(x * 2.3 + s * 3.) * .28 + n1(x * 5.3 + s * 5.) * .11 + n1(x * 13. + s) * .05; }
const vec2 SUN = vec2(.2, .07);
vec3 sky(vec2 d) {
  float y = clamp(d.y, -.1, 1.);
  vec3 c = mix(vec3(1., .82, .52), vec3(.96, .47, .27), smoothstep(-.02, .15, y));
  c = mix(c, vec3(.58, .15, .21), smoothstep(.1, .33, y));
  c = mix(c, vec3(.17, .03, .1), smoothstep(.27, .68, y));
  float cloud = n2(vec2(d.x * 2.6 + uTime * .012, d.y * 24.)) * .6 + n2(vec2(d.x * 7. - uTime * .01, d.y * 58.)) * .4;
  c = mix(c, vec3(1., .66, .45), smoothstep(.5, .85, cloud) * .5 * smoothstep(.03, .16, y) * smoothstep(.5, .2, y));
  vec2 s = d - SUN;
  c += vec3(1., .5, .2) * .4 * exp(-dot(s, s) * 24.);
  return mix(c, vec3(1., .95, .78), smoothstep(.053, .05, length(s)));
}
float over(float top, float y, float px) { return smoothstep(-px, px, top - y); }
vec3 far(vec2 d) {
  vec3 c = sky(d);
  for (int i = 0; i < 3; i++) {
    float z = i == 0 ? 72. : i == 1 ? 46. : 31.;
    float t = z - uCam.z, x = uCam.x + d.x * t, y = uCam.y + d.y * t;
    float top = i == 0 ? 2. + 13. * ridge(x * .045, 3.) : i == 1 ? .6 + 6.6 * ridge(x * .085, 11.) : .2 + 2.4 * ridge(x * .2, 23.);
    vec3 tone = i == 0 ? vec3(.8, .33, .27) : i == 1 ? vec3(.53, .16, .2) : vec3(.31, .08, .13);
    c = mix(c, tone + vec3(.16, .07, .02) * exp(-abs(d.x - SUN.x) * 5.), over(top, y, t / uRes.y));
  }
  return c;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float wide = min(uRes.x / uRes.y, 2.5);
  vec2 d = vec2((uv.x - .5) * wide + uCam.w + (uPointer.x - .5) * .03, uv.y - .46);
  vec3 c = far(d);
  if (d.y < 0.) {
    // The water: a plane at height zero, which sends back the sky and the mountains, crumpled.
    float t = uCam.y / -d.y, x = uCam.x + d.x * t, z = uCam.z + t;
    if (z < 29. + n1(x * .3) * 1.6) {
      float swell = (n2(vec2(x * 1.1, z * 4. - uTime * .6)) - .5) * (.012 + .16 / t);
      vec3 w = far(vec2(d.x + swell * .7, -d.y + swell)) * vec3(.85, .7, .74);
      float path = exp(-pow((d.x - SUN.x) * 8., 2.)) * smoothstep(.52, .8, n2(vec2(x * 1.8, z * 6. - uTime)));
      c = w + vec3(1., .62, .32) * path * .75;
    }
  }
  float t, x, y, px;
  // The village, on the shore.
  t = 14. - uCam.z; x = uCam.x + d.x * t; y = uCam.y + d.y * t; px = t / uRes.y;
  float cell = floor(x / 2.4), q = (fract(x / 2.4) - .5) * 2.4;
  float top = .2 + .6 * ridge(x * .4, 41.), lamp = 0.;
  if (h1(cell + 7.) > .36) {
    float w = .52 + .4 * h1(cell + 3.), tall = .7 + 1. * h1(cell + 5.);
    if (abs(q) < w * 1.1) top = max(top, tall + .5 * (1. - abs(q) / (w * 1.1)) * step(.25, h1(cell + 9.)) + .02);
    vec2 g = vec2(abs(abs(q) - w * .45) - .07, abs(y - tall * .68) - .11);
    if (h1(cell + 2.) > .3) lamp = smoothstep(px, -px, max(g.x, g.y));
  }
  if (cell == 2.) top = max(top, abs(q) < .2 ? 2.5 + .9 * (1. - abs(q) / .2) : 0.);
  c = mix(c, vec3(.19, .045, .085), over(top, y, px));
  c += vec3(1., .74, .36) * lamp;
  // The cypresses.
  t = 7.6 - uCam.z; x = uCam.x + d.x * t; y = uCam.y + d.y * t; px = t / uRes.y;
  cell = floor(x / 1.5); q = (fract(x / 1.5) - .5) * 1.5;
  top = .12 + .4 * ridge(x * .7, 61.);
  if (h1(cell + 17.) > .5) top = max(top, (1.9 + 1.5 * h1(cell + 4.)) * pow(max(0., 1. - abs(q + .03 * sin(y * 9.)) / .3), .4));
  c = mix(c, vec3(.105, .02, .052), over(top, y, px));
  // In front of the lens: the grass, the poles, and their wires that rise and fall as you travel along the track.
  t = max(.35, 3.6 - uCam.z); x = uCam.x + d.x * t; y = uCam.y + d.y * t; px = t / uRes.y;
  cell = floor(x / 3.6); q = (fract(x / 3.6) - .5) * 3.6;
  float blade = floor(x * 34.);
  top = .42 + .3 * ridge(x * .9, 71.) + .24 * h1(blade) * (1. - abs(fract(x * 34.) - .5) * 1.4 + .1 * sin(uTime * 1.4 + blade));
  float near = over(top, y, px);
  near = max(near, smoothstep(px, -px, abs(q) - .032) * over(2.95, y, px));
  near = max(near, smoothstep(px, -px, max(abs(q) - .34, abs(y - 2.72) - .026)));
  float sag = 1. - pow(1. - abs(q) / 1.8, 2.);
  for (int i = 0; i < 2; i++) near = max(near, smoothstep(px * 1.2, 0., abs(y - (2.42 + float(i) * .34 + .3 * (1. - sag))) - .006));
  c = mix(c, vec3(.052, .008, .026), near * smoothstep(.35, .7, t));
  c *= 1. - .35 * dot(uv - .5, uv - .5) * 2.;
  c += (h2(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .045;
  // The curtain: its folds tighten as it opens.
  float side = abs(uv.x - .5) * 2.;
  float edge = mix(-.06, .93, uOpen) + .012 * sin(uv.y * 5. + uTime * .7) * (1.2 - uOpen);
  c *= mix(.4, 1., smoothstep(edge + .01, edge - .1, side));
  float fold = (side - edge) / max(.05, 1.06 - edge);
  float ply = .5 + .5 * sin(fold * mix(46., 20., uOpen) + sin(uv.y * 3. + side * 4.) * .7);
  vec3 velvet = mix(vec3(.12, .004, .02), vec3(.66, .06, .11), pow(ply, 1.7)) * (.5 + .6 * uv.y);
  c = mix(c, velvet, smoothstep(edge - .003, edge + .003, side));
  color = vec4(c, 1.);
}`;

type Pose = readonly [number, number, number, number];
const soft = (t: number) => t * t * (3 - 2 * t);
const MOVES = [
  ["side", "Tracking", (t: number): Pose => [-3.4 + t * 6.8, 1.7, 0, 0]],
  ["dolly", "Dolly", (t: number): Pose => [0.6, 1.7, t * 2.7, 0]],
  ["crane", "Crane", (t: number): Pose => [0.4, 0.8 + t * 3.6, 0, 0]],
  ["pan", "Pan", (t: number): Pose => [0, 1.7, 0, -0.34 + t * 0.68]],
] as const;
type Move = (typeof MOVES)[number][0];
const posed = (move: Move, t: number): Pose => (MOVES.find(([key]) => key === move)?.[2] ?? MOVES[0][2])(t);

/** The screen. `aim` is read again on every frame: the camera moves without going through React. */
function Screen({ aim, className, drape }: { aim: (delta: number) => Pose; className?: string; drape?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const still = useReducedMotion(host);
  const open = useRef(drape ? 0 : 1.1);
  useShader(host, LAKE, ({ gl, uniform, delta }) => {
    open.current = still ? Math.max(1, open.current) : drape ? Math.min(1, open.current + delta / 2.8) : 1.1;
    gl.uniform1f(uniform("uOpen"), drape ? soft(Math.min(1, open.current)) : 1.1);
    gl.uniform4f(uniform("uCam"), ...aim(still ? 0 : delta));
  });
  return <div ref={host} aria-hidden className={join("absolute inset-0", className)} />;
}

interface Shot { move: Move; long: number }
const price = (seconds: number) => `€${(seconds * 0.12).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
/** The editing bench: four shots, each with its move and its duration. The playhead follows the real camera. */
function Bench() {
  const host = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [shots, setShots] = useState<readonly Shot[]>([{ move: "side", long: 4 }, { move: "dolly", long: 3 }, { move: "crane", long: 5 }, { move: "pan", long: 3 }]);
  const [at, setAt] = useState(0);
  const reel = useRef({ at: 0, t: 0, through: false });
  const whole = shots.reduce((sum, shot) => sum + shot.long, 0);
  const cut = (i: number, through = false) => {
    reel.current = { at: i, t: 0, through };
    setAt(i);
  };
  const change = (next: Partial<Shot>) => {
    setShots((all) => all.map((shot, i) => (i === at ? { ...shot, ...next } : shot)));
    cut(at);
  };
  const aim = (delta: number): Pose => {
    const r = reel.current;
    const shot = shots[r.at] ?? { move: "side", long: 4 };
    r.t = reduced ? 0.5 : Math.min(1, r.t + delta / shot.long);
    const before = shots.slice(0, r.at).reduce((sum, one) => sum + one.long, 0);
    if (needle.current) needle.current.style.left = `${((before + r.t * shot.long) / whole) * 100}%`;
    if (r.t >= 1 && r.through && r.at < shots.length - 1) cut(r.at + 1, true);
    return posed(shot.move, soft(r.t));
  };
  useTour(host, [[500, () => cut(0, true)]], 0.35);
  const now = shots[at];
  return (
    <div ref={host} data-part="demo" id="demo">
      <div className="relative aspect-[2.39/1] overflow-hidden bg-[#000] max-sm:aspect-[4/3]"><Screen aim={aim} /></div>
      <div role="group" aria-label="The shots of the film" className="relative mt-4 flex h-22 gap-1">
        {shots.map((shot, i) => (
          <button key={i} type="button" aria-pressed={i === at} onClick={() => cut(i)} style={{ flexGrow: shot.long }} className={join(RING, "relative min-w-0 basis-0 cursor-pointer overflow-hidden rounded-(--press) border text-start transition-[flex-grow,background-color] duration-300 motion-reduce:transition-none", i === at ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) bg-(--card)")}>
            {/* The camera’s speed during the shot: it leaves gently, it arrives gently. */}
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 bottom-0 h-12 w-full fill-current opacity-20"><path d="M0 40C22 40 30 4 50 4S78 40 100 40Z" /></svg>
            <span className="relative block truncate px-3 pt-2 font-semibold max-sm:px-2">{MOVES.find(([key]) => key === shot.move)?.[1]}</span>
            <span className="relative block px-3 tabular-nums max-sm:px-2">{shot.long}&nbsp;s</span>
          </button>
        ))}
        <span ref={needle} aria-hidden className="pointer-events-none absolute -inset-y-1.5 left-0 w-0.5 bg-(--ink)"><span className="absolute -top-1 -left-[5px] size-3 rotate-45 bg-(--ink)" /></span>
      </div>
      {now && (
        <div className="mt-5 grid items-center gap-x-10 gap-y-4 lg:grid-cols-[auto_1fr_auto]">
          <Choice label="Move for the selected shot" options={MOVES.map(([key, name]) => [key, name] as const)} value={now.move} onChange={(move) => change({ move })} />
          <Dial label="Shot length" shown={`${now.long} seconds`} value={now.long} min={2} max={8} onChange={(long) => change({ long })} />
          <p className="flex items-center gap-5"><Act onClick={() => cut(0, true)}>Play all</Act><span aria-live="polite" className="tabular-nums">{whole} s of film, {price(whole)}</span></p>
        </div>
      )}
    </div>
  );
}

/** A woman waits under a streetlamp. The lens changes only one thing: what the frame lets in. */
function Lens() {
  const [f, setF] = useState(35);
  const angle = (2 * Math.atan(36 / (2 * f)) * 180) / Math.PI;
  const wide = 640 * (18 / f);
  const half = Math.tan((angle * Math.PI) / 360);
  const [cx, cy] = [344, 262 - 74 * Math.min(1, Math.max(0, (f - 18) / 70))];
  const say = f < 28 ? "The whole platform fits in the frame, and the woman is small in it." : f < 45 ? "Roughly what you see when you stop for a moment." : f < 80 ? "The background fades, you start to read a face." : "Only she remains, and what she is waiting for.";
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-10 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
      <div className="overflow-hidden bg-[#160307]">
        <svg viewBox={`${(cx - wide / 2).toFixed(1)} ${(cy - wide / 3.4).toFixed(1)} ${wide.toFixed(1)} ${(wide / 1.7).toFixed(1)}`} role="img" aria-label={`The frame at ${f} millimeters`} className="block aspect-[1.7/1] w-full">
          <rect x="-200" y="-200" width="1100" height="900" fill="#451019" />
          <circle cx="196" cy="126" r="34" fill="#ffd9a3" />
          <path d="M-100 300V214h52v-30l38-26 38 26v56h40v-96h70v96h36v-64l44-30 44 30v64h40v-120h64v120h52v-70h90v70h60v60z" fill="#2a070e" />
          <path d="M0 226h12v16H0zM112 196h12v16h-12zM140 196h12v16h-12zM296 218h12v16h-12zM430 168h12v16h-12zM458 196h12v16h-12z" fill="#ffcf8a" />
          <path d="M-200 300H900V700H-200z" fill="#1c0409" />
          <path d="M392 300V120q0-22 22-22h10" fill="none" stroke="#0e0204" strokeWidth="6" />
          <path d="M412 98h28l-6 16h-16z" fill="#0e0204" />
          <path d="M418 114h16L520 330H326z" fill="#ffcf8a" opacity="0.16" />
          <ellipse cx="350" cy="332" rx="46" ry="7" fill="#0b0103" />
          <path d="M350 206c-18 0-26 14-29 40l-9 78h76l-9-78c-3-26-11-40-29-40z" fill="#8c1c28" />
          <path d="M338 214h24l-4 24h-16z" fill="#f2c39d" />
          <ellipse cx="350" cy="190" rx="15" ry="18" fill="#f2c39d" />
          <path d="M334 188c-2-22 34-24 33 0 5 16 2 26-3 30 3-18-2-28-8-33-8 5-16 5-20 4-2 10-1 20 1 29-6-6-7-18-3-30z" fill="#3a120c" />
          <path d="M318 178q32-14 64 0-6-3-14-4 0-20-18-20t-18 20q-8 1-14 4z" fill="#0e0204" />
          <path d="M343 192h5M354 192h5" stroke="#3a120c" strokeWidth="1.6" strokeLinecap="round" /><path d="M347 201q4 2 8 0" stroke="#a83232" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M324 322v10h14l4-10zM376 322v10h-14l-4-10z" fill="#0b0103" />
        </svg>
      </div>
      <div>
        <Title>Choose the lens, not the zoom</Title>
        <Lead className="mt-5">{say}</Lead>
        <svg viewBox="0 0 220 110" aria-hidden className="mt-6 w-full max-w-72">
          <path d={`M110 100L${(110 - 92 * half).toFixed(1)} 8H${(110 + 92 * half).toFixed(1)}Z`} fill="var(--tint)" opacity="0.28" stroke="var(--tint)" />
          <path d="M98 98h24v10H98z" fill="var(--ink)" /><circle cx="110" cy="42" r="6" fill="var(--tint)" />
        </svg>
        <Dial className="mt-4" label="Focal length" shown={`${f} mm, or ${Math.round(angle)} degrees`} value={f} min={18} max={135} onChange={setF} />
        <p className="mt-2 text-(--soft)">The angle is that of a sensor 36 mm wide: twice the arctangent of 36 over twice the focal length.</p>
      </div>
    </Part>
  );
}

const Board = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 320 180" aria-hidden className="w-full bg-[#1c0409] fill-none stroke-(--tint) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;

export function TravellingPage() {
  const drift: RefObject<number> = useRef(0);
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-2"><path d="M2 20h20M4 16h16M7 16V8h7v8M14 10l5-2.5v7L14 12" strokeLinejoin="round" /><circle cx="7" cy="18" r="1" /><circle cx="17" cy="18" r="1" /></svg>;
  const glide = (delta: number): Pose => {
    drift.current += delta;
    return [Math.sin(drift.current * 0.11) * 3.2, 1.7 + Math.sin(drift.current * 0.07) * 0.25, 0, 0];
  };
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Travelling" mark={mark} links={[["The editing bench", "#demo"], ["On set", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Write a shot", "#debut"]} />
      <main>
        <section data-part="hero" className="relative flex min-h-[min(100svh,60rem)] flex-col justify-end overflow-hidden px-5 pt-28 pb-10 sm:px-8 lg:px-12">
          <Screen aim={glide} drape />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-[linear-gradient(#0000,rgb(22_3_7/0.9))]" />
          <div className="relative mx-auto grid w-full max-w-(--wide) items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <h1 className="font-(family-name:--display) text-[clamp(3.75rem,9.4vw,9rem)] leading-[0.84] font-(--title-weight)">Call the shot, the camera rolls</h1>
            <div className="lg:pb-2"><p className="text-[1.25rem] leading-snug">“A lake at sunset, seen from a train running along the shore.” Travelling shoots what you describe, and keeps the same place from one shot to the next.</p><p className="mt-5 flex flex-wrap gap-3"><Go href="#debut">Write a shot</Go><Go kind="line" href="#demo">Go to the editing bench</Go></p></div>
          </div>
        </section>
        <Part name="extra"><Title className="mb-8">Four moves, one lake</Title><Bench /></Part>
        <Lens />
        <Strip
          title="On set"
          items={[
            { title: "The same face in the next shot", text: "Show a character once. They keep their nose, their jacket and their age until the credits.", figure: <Board>{[60, 160, 260].map((x) => <g key={x}><circle cx={x} cy="74" r="22" /><path d={`M${x - 34} 140q0-38 34-38t34 38M${x - 22} 66q22-22 44 0`} /></g>)}</Board> },
            { title: "Storyboard first, picture later", text: "You read a shot as a sketch first. Dash off ten ideas in pencil before you shoot one.", figure: <Board>{[[20, 20], [116, 20], [212, 20], [20, 98], [116, 98], [212, 98]].map(([x = 0, y = 0], i) => <g key={i}><path d={`M${x} ${y}h84v60h-84z`} />{i % 3 === 0 ? <path d={`M${x + 8} ${y + 46}l22-26 18 18 12-12 16 20`} /> : i % 3 === 1 ? <circle cx={x + 42} cy={y + 30} r="16" /> : <path d={`M${x + 14} ${y + 44}h56M${x + 30} ${y + 44}V${y + 18}h24v26`} />}</g>)}</Board> },
            { title: "Fixing just one detail", text: "Circle the lamp, say “off.” The rest of the shot doesn’t flicker.", figure: <Board><path d="M70 150h180M96 150V96h128v54" /><path d="M150 96V60h20v36M142 60l8-28h20l8 28z" /><path d="M118 46c10-34 76-38 86-6s-20 62-50 58-46-20-36-52z" strokeDasharray="5 7" /></Board> },
            { title: "Sound that lands right", text: "A door slams on screen, it slams in your ear. Three moods suggested, none imposed.", figure: <Board><path d={Array.from({ length: 34 }, (_, i) => `M${16 + i * 8.8} ${(90 - 8 - 62 * Math.exp(-(((i - 20) / 3) ** 2)) - 8 * Math.abs(Math.sin(i * 1.7))).toFixed(1)}V${(90 + 8 + 62 * Math.exp(-(((i - 20) / 3) ** 2)) + 8 * Math.abs(Math.sin(i * 1.7))).toFixed(1)}`).join("")} /></Board> },
          ]}
        />
        <ProofBand tone="card" names={["Harbor Film Club", "Studio Paravent", "Late Films", "Lumignon School", "Traveling Theater", "Rideau Agency"]} note="Sample teams: none of them exists." />
        <PlanCards
          title="The price of a reel"
          best={1}
          plans={[
            { name: "Screen test", price: "€0", per: "forever", text: "To find out whether the idea holds up.", points: ["Thirty seconds per month", "The four moves", "A small watermark in the corner"], act: "Do a test" },
            { name: "Short film", price: "€24", per: "per month", text: "For a film you show.", points: ["Four minutes per month", "Characters who stay themselves", "4K, no watermark"], act: "Shoot a short" },
            { name: "Feature film", price: "€0.12", per: "per second", text: "For a studio with full days.", points: ["No limit on duration", "Several edits at once", "Your sets, kept separate"], act: "Open a set" },
          ]}
        />
        <FaqSplit
          tone="card"
          title="Before the first take"
          items={[
            ["Can I film someone who exists?", "Only you, or someone who gave their consent in the app. Famous faces are refused, even as a joke."],
            ["Will people know the film is generated?", "Yes. The file carries a notice that video players can read, and it survives editing."],
            ["Who owns the film?", "You do, from the moment you export. You can screen it, sell it or throw it away."],
            ["How long does a shot take?", "One to two minutes for five seconds, in this imaginary scenario. The sketch arrives right away."],
          ]}
        />
        <EndPoster title="Quiet on set" act={["Write a shot", "#haut"]} tone="tint" />
      </main>
      <FootLine name="Travelling" mark={mark} links={[["The editing bench", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Travelling, its customers and its prices are imaginary. The lake is not a video: it is computed live, and the same camera travels through it in all four shots." />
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

/** The name, a single word, and nothing else: everything fits behind “Menu”. */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Main" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          {/* The margin pushes the list to the bottom. “justify-end” would push its beginning out of view, with no way to scroll back to it, as soon as it is taller than the screen. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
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

/** A scrolling band. It stops under the pointer, or with a button for fingers and keyboards. With reduced motion, a still list. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // A row covers at least the screen: any shorter, it would leave a gap on the right at the end of each lap.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Resume scrolling" : "Stop scrolling"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
