"use client";

import "@fontsource-variable/public-sans/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#0b2239",
  card: "#13304c",
  ink: "#eaf3f6",
  soft: "#a5bfd0",
  line: "#2b4b68",
  tint: "#35d07f",
  onTint: "#04210f",
  display: "'Public Sans Variable', 'Public Sans', sans-serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  dark: true,
  round: 14,
  press: 8,
  weight: 760,
  track: -0.045,
  lead: 1,
  size: 3.75,
};

// --- Eight buoys around the ship, one per service ---------------------------
/** The bearing in degrees, counted from the bow and toward starboard, then the distance in meters. */
const BUOYS = [
  { name: "Website", turn: -13, far: 88, usual: 128 },
  { name: "Sign-in", turn: 15, far: 122, usual: 74 },
  { name: "Payment", turn: 62, far: 56, usual: 210 },
  { name: "Search", turn: 108, far: 104, usual: 61 },
  { name: "Email", turn: 154, far: 78, usual: 340 },
  { name: "Gallery", turn: -156, far: 128, usual: 39 },
  { name: "Backup", turn: -98, far: 92, usual: 880 },
  { name: "Calendar", turn: -39, far: 66, usual: 95 },
] as const;
const side = (turn: number) => (Math.abs(turn) < 30 ? "ahead" : Math.abs(turn) > 150 ? "astern" : turn > 0 ? "to starboard" : "to port");
const wrap = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;
const [EYE, TALL] = [14, 9];

const SEA = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes;
uniform float uTime, uDpr, uLine, uYaw, uFocal;
uniform vec3 uFlare;
uniform vec4 uMark[8];
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
float apart(float a, float b) { return mod(a - b + 3.14159, 6.28318) - 3.14159; }
// The sky before dawn: still night at the top, an ember on the horizon, off the port bow.
vec3 sky(float turn, float up) {
  vec3 c = mix(vec3(.42, .61, .66), vec3(.105, .265, .395), smoothstep(0., .15, up));
  c = mix(c, vec3(.043, .133, .224), smoothstep(.07, .42, up));
  float dawn = exp(-pow(apart(turn, -.55) / .85, 2.));
  return mix(c, vec3(1., .715, .5), dawn * exp(-up * 11.) * .85);
}
// The swell: two wave trains and their chop.
float swell(vec2 p) { return .55 * sin(p.y * .30 + p.x * .11 + uTime * .7) * .5 + fbm(p * .115 + vec2(uTime * .10, uTime * .21)) * 1.6 + .34 * fbm(p * .47 - vec2(uTime * .18, uTime * .11)); }
float beam(float z) { return 7.4 * sqrt(max(0., 1. - pow(clamp((z - 2.) / 54., 0., 1.), 2.5))) * step(z, 56.); }
float outside(vec2 w) { return w.y > 56. ? length(w - vec2(0., 56.)) : abs(w.x) - beam(w.y); }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 at = vec2(px.x - uRes.x / uDpr * .5, px.y - uLine - .000022 * pow(px.x - uRes.x / uDpr * .5, 2.)) / uFocal;
  float cy = cos(uYaw), sy = sin(uYaw);
  mat2 look = mat2(cy, -sy, sy, cy);
  float turn = uYaw + atan(at.x), up = -at.y / sqrt(1. + at.x * at.x);
  vec3 c;
  if (at.y < 0.) {
    c = sky(turn, up);
    float strip = smoothstep(.50, .74, fbm(vec2(turn * 3.4 + uTime * .004, up * 21.)));
    float dawn = exp(-pow(apart(turn, -.55) / .9, 2.));
    c = mix(c, mix(vec3(.15, .29, .4), vec3(1., .64, .5), dawn * exp(-up * 6.)), strip * .55 * smoothstep(0., .03, up) * smoothstep(.36, .10, up));
    vec2 grid = vec2(turn * 90., up * 90.), cell = floor(grid);
    float star = step(.975, hash(cell)) * smoothstep(.16, .02, length(fract(grid) - .5 - .3 * (vec2(hash(cell + 3.), hash(cell + 7.)) - .5)));
    c += star * smoothstep(.16, .40, up) * (.45 + .4 * sin(uTime * 1.6 + hash(cell + 1.) * 40.));
  } else {
    float far = EYE / max(at.y, .0012);
    vec2 p = look * vec2(at.x, 1.) * far;
    float e = .10 + far * .0035, h = swell(p), calm = 1. / (1. + far * .02);
    vec3 n = normalize(vec3(-(swell(p + vec2(e, 0.)) - h) / e * .62 * calm, 1., -(swell(p + vec2(0., e)) - h) / e * .62 * calm));
    vec3 v = normalize(vec3(look * vec2(at.x, 1.), -at.y).xzy);
    vec3 r = reflect(v, n);
    float glance = .03 + .97 * pow(1. - clamp(dot(-v, n), 0., 1.), 4.6);
    c = mix(mix(vec3(.012, .09, .14), vec3(.03, .24, .27), smoothstep(.5, 1.5, h)), sky(atan(r.x, r.z), abs(r.y)), clamp(glance * 1.15, 0., 1.));
    float cap = smoothstep(.60, .74, fbm(p * .33 + vec2(uTime * .12, 0.))) * smoothstep(1.0, 1.45, h);
    c = mix(c, vec3(.80, .91, .93), cap * .5 * smoothstep(150., 20., far));
    c = mix(c, sky(turn, .004), smoothstep(160., 1500., far) * .75);

    // The buoys' lights tremble on the water.
    for (int i = 0; i < 8; i++) {
      vec4 m = uMark[i]; if (m.z <= 0.) continue;
      float below = px.y - m.y; if (below < -2.) continue;
      float wave = noise(vec2(px.x * .05, px.y * .22 - uTime * 2.2)) - .5;
      float streak = exp(-pow((px.x - m.x + wave * m.z * .9) / (m.z * .20), 2.)) * exp(-below / (m.z * 1.5));
      vec3 lamp = mix(vec3(.21, .82, .50), vec3(1., .22, .16) * (1.1 + .9 * sin(uTime * 7.)), m.w);
      c += lamp * streak * (.25 + .75 * smoothstep(-.1, .35, wave)) * .85;
    }
    // The ship, seen from above: the hull, the deck, its railing. It turns with the gaze.
    float foam = 0.;
    for (int k = 0; k < 4; k++) {
      vec2 w = look * vec2(at.x, 1.) * (EYE - float(k)) / at.y;
      float gap = outside(w);
      if (k == 0) foam = smoothstep(2.6 + 1.6 * noise(w * .8 + uTime), 0., gap) * (.4 + .6 * noise(w * 2.2 - vec2(0., uTime * 1.6)));
      if (gap < 0.) { foam = 0.; c = mix(vec3(.03, .075, .115), vec3(.80, .86, .88), step(2.5, float(k))) * (.75 + .25 * float(k) / 3.); }
    }
    c = mix(c, vec3(.86, .94, .95), foam * .72);
    vec2 w = look * vec2(at.x, 1.) * (EYE - 3.4) / at.y;
    float gap = -outside(w);
    if (gap > 0.) {
      float plank = floor(w.x / .52), seam = abs(fract(w.x / .52) - .5);
      vec3 wood = vec3(.52, .39, .285) * (.72 + .36 * hash(vec2(plank, 2.))) * (.86 + .22 * noise(vec2(w.x * 7., w.y * .9)));
      wood *= 1. - .5 * smoothstep(.44, .49, seam);
      wood *= 1. - .35 * smoothstep(.03, .0, abs(fract(w.y / 6.4 + hash(vec2(plank, 5.))) - .5) - .001) ;
      vec2 hatch = abs(w - vec2(0., 41.)) - vec2(2.1, 2.7);
      float lid = max(hatch.x, hatch.y);
      wood = mix(wood, vec3(.105, .185, .255), step(lid, 0.)); wood = mix(wood, vec3(.70, .77, .80), step(abs(lid), .16));
      float coil = length(w - vec2(-1.7, 49.)); wood = mix(wood, vec3(.80, .70, .52) * (.7 + .3 * sin(coil * 26.)), step(coil, 1.1));
      wood = mix(wood, vec3(.82, .88, .90), step(gap, .42)); wood *= 1. - .45 * smoothstep(1.5, .42, gap) * step(.42, gap);
      c = wood * mix(vec3(.62, .74, .86), vec3(1.08, .92, .80), exp(-pow(apart(turn, -.55) / 1.2, 2.)) * .7);
    }
  }
  // The distress flare: it reddens the sky and the water around it.
  float near = length(px - uFlare.xy);
  c += uFlare.z * (vec3(1., .86, .74) * exp(-near / 7.) * 1.6 + vec3(1., .20, .13) * (exp(-near / 60.) * .9 + exp(-near / 420.) * .42));
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) * .012, 1.);
}`.replaceAll("EYE", `${EYE}.`);

// --- The outage, minute by minute ----------------------------------------------
interface Moment {
  at: number;
  text: string;
  /** Who is on the phone from then on. */
  who?: string;
}
/** One check every thirty seconds; it takes two in a row to believe in an outage. */
const story = (name: string, answers: boolean): readonly Moment[] => [
  { at: 0, text: `${name} stops responding.` },
  { at: 20, text: "One check fails, from Paris." },
  { at: 50, text: "Same silence in Frankfurt and Montreal. It is an outage." },
  { at: 52, text: "Calling Nour.", who: "Nour" },
  ...(answers
    ? [{ at: 75, text: "Nour picks up and takes the helm.", who: "Nour" }, { at: 315, text: `Nour restarts ${name}. Everything responds.` }]
    : [{ at: 172, text: "Two minutes without an answer. Calling Léo.", who: "Léo" }, { at: 192, text: "Léo picks up and takes the helm.", who: "Léo" }, { at: 492, text: `Léo restarts ${name}. Everything responds.` }]),
];
const DAWN = 6 * 3600 + 12 * 60;
const clock = (seconds: number) => [Math.floor((DAWN + seconds) / 3600), Math.floor((DAWN + seconds) / 60) % 60, Math.floor(seconds) % 60].map((part, i) => (i ? String(part).padStart(2, "0") : part)).join(":");
const spell = (seconds: number) => {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.round(seconds) % 60];
  return [h && `${h}\u00a0h`, (m || h) && `${m}\u00a0min`, s && !h && `${s}\u00a0s`].filter(Boolean).join(" ").replaceAll(" ", "\u00a0") || "0\u00a0s";
};
/** Ninety sample days: two small outages, in seconds, before the one you cause. */
const PAST = Array.from({ length: 90 }, (_, day) => (day === 21 ? 380 : day === 63 ? 145 : 0));

/** A lighted buoy: the hull, the lattice, the lamp. */
const Lantern = ({ down }: { down: boolean }) => (
  <svg viewBox="0 0 60 100" aria-hidden className="h-full w-auto overflow-visible">
    <path d="M12 82c3 11 33 11 36 0l-4-16H16z" fill={down ? "#5b1512" : "#0f5f3a"} stroke="#04131f" strokeWidth="2" />
    <path d="M16 66h28l1.5 6h-31z" fill="#eaf3f6" />
    <path d="M19 66l7-40h8l7 40M22 52l16-12M38 52L22 40M23 26h14" fill="none" stroke={down ? "#ff8a7d" : "#35d07f"} strokeWidth="3" strokeLinejoin="round" />
    <path d="M24 24h12v-9a6 6 0 00-12 0z" fill={down ? "#ff3b2f" : "#b9ffd9"} stroke="#04131f" strokeWidth="1.5" className={join(down && "animate-[vigie-feu_900ms_steps(2)_infinite] motion-reduce:animate-none")} />
  </svg>
);

function Lookout({ children }: { children: ReactNode }) {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLElement | null)[]>([]);
  const view = useRef({ yaw: -6, goal: -6, flare: 9, drag: null as number | null });
  const calm = useReducedMotion(host);
  const seen = useSeen(deck, 0.05);
  const [facing, setFacing] = useState(0);
  const [last, setLast] = useState(2);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [answers, setAnswers] = useState(false);
  const [lost, setLost] = useState(0);
  const target = BUOYS[facing] ?? BUOYS[0];
  const hurt = BUOYS[last] ?? BUOYS[2];
  const down = running ? last : null;
  const plan = story(hurt.name, answers);
  const end = plan.at(-1)?.at ?? 0;
  const over = !running && elapsed >= end;
  const said = running || over ? plan.filter(({ at }) => at <= elapsed) : [];
  const holder = said.findLast(({ who }) => who)?.who;
  const taken = said.some(({ text }) => text.includes("takes the helm"));

  const look = (to: number) => {
    setFacing(to);
    const v = view.current;
    v.goal = v.yaw + wrap((BUOYS[to]?.turn ?? 0) - v.yaw);
  };
  const cut = (which: number) => {
    look(which);
    setLast(which);
    setRunning(true);
    setElapsed(0);
  };
  // One minute lasts one second: the clock is pushed forward by six seconds, ten times per second.
  useEffect(() => {
    if (!running || !seen) return;
    const timer = window.setInterval(() => setElapsed((now) => now + 6), 100);
    return () => window.clearInterval(timer);
  }, [running, seen]);
  if (running && elapsed >= end) {
    setRunning(false);
    setLost(lost + end);
  }
  const sure = running && elapsed >= 50;
  useEffect(() => {
    if (sure) view.current.flare = 0;
  }, [sure]);
  const leave = useTour(deck, [[2200, () => cut(2)]], 0.05);

  useShader(scene, SEA, ({ gl, uniform, width, height, delta, dpr }) => {
    const v = view.current;
    const [w, h] = [width / dpr, height / dpr];
    v.yaw += (v.goal - v.yaw) * (calm ? 1 : 1 - Math.exp(-delta * (v.drag === null ? 2.1 : 14)));
    v.flare += delta;
    const horizon = line.current?.offsetTop ?? h * 0.5;
    const focal = Math.max(w * 0.6, 390);
    const project = (turn: number, far: number, high: number) => {
      const off = (wrap(turn - v.yaw) * Math.PI) / 180;
      const x = w / 2 + focal * Math.tan(off);
      return Math.abs(off) > 1.15 ? null : { x, y: horizon + 0.000022 * (x - w / 2) ** 2 + (focal * (EYE - high)) / far / Math.cos(off), size: (focal * TALL) / far / Math.cos(off) };
    };
    const lights = BUOYS.flatMap(({ turn, far }, i) => {
      const spot = project(turn, far, 0);
      const el = marks.current[i];
      if (el) {
        el.style.visibility = spot && spot.x > -80 && spot.x < w + 80 ? "visible" : "hidden";
        if (spot) {
          el.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px)`;
          el.style.setProperty("--size", `${spot.size.toFixed(1)}px`);
        }
      }
      return spot ? [spot.x, spot.y, spot.size, i === down ? 1 : 0] : [0, 0, 0, 0];
    });
    const rise = Math.min(1, v.flare / 1.1);
    const flare = down === null ? null : project(BUOYS[down]?.turn ?? 0, 40, 0);
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform1f(uniform("uLine"), horizon);
    gl.uniform1f(uniform("uYaw"), (v.yaw * Math.PI) / 180);
    gl.uniform1f(uniform("uFocal"), focal);
    gl.uniform3f(uniform("uFlare"), (flare?.x ?? 0) + Math.min(470, w * 0.37) * rise, horizon + 40 - Math.min(225, w * 0.42) * (1 - (1 - rise) ** 2) + Math.max(0, v.flare - 1.1) * 9, flare && !calm && v.flare < 7 ? Math.min(1, v.flare * 4) * Math.exp(-Math.max(0, v.flare - 1.3) * 0.55) : 0);
    gl.uniform4fv(uniform("uMark[0]"), lights);
  }, 1.25);

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const v = view.current;
    if (event.type === "pointerdown") {
      leave();
      v.drag = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
    } else if (event.type !== "pointermove") v.drag = null;
    else if (v.drag !== null) {
      v.goal -= (event.clientX - v.drag) * 0.075;
      v.drag = event.clientX;
    }
  };
  const all = [...PAST.slice(0, 89), lost + (running ? elapsed : 0)];
  const rate = 1 - all.reduce((sum, day) => sum + day, 0) / (90 * 86400);
  const news = sure ? `${hurt.name} has been down since ${clock(0).slice(0, 4)}. ${taken ? `${holder} is on it.` : "We are looking into it."}` : over ? `Everything is back. The outage lasted ${spell(end)}.` : "Everything is working.";
  return (
    <section ref={host} data-part="hero" className="-mt-20 pb-(--air)">
      <style href="vigie" precedence="low">{"@keyframes vigie-feu{0%{opacity:1}100%{opacity:.25}}@keyframes vigie-houle{0%{transform:rotate(-4deg) translateY(1px)}100%{transform:rotate(4deg) translateY(-2px)}}"}</style>
      <div className="relative isolate overflow-hidden bg-[linear-gradient(#0b2239_0,#1b4466_38%,#8fb7bf_50%,#0a3143_52%,#0b2239)] px-5">
      <div className="pointer-events-none relative z-10 mx-auto max-w-5xl pt-28 text-center [&_a]:pointer-events-auto">{children}</div>
      <div ref={line} aria-hidden className="mt-10 lg:mt-12" />
      <div onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} onPointerCancel={drag} className="absolute inset-0 cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing">
        <div ref={scene} aria-hidden className="absolute inset-0 -z-10" />
        {BUOYS.map(({ name, turn }, i) => (
          <button key={name} ref={(el) => { marks.current[i] = el; }} type="button" tabIndex={-1} aria-hidden onPointerDown={(event) => event.stopPropagation()} onClick={() => look(i)} style={{ visibility: "hidden" }} className="absolute start-0 top-0 cursor-pointer">
            <span className="absolute bottom-0 start-0 block h-(--size) origin-bottom -translate-x-1/2 animate-[vigie-houle_3.4s_ease-in-out_infinite_alternate] motion-reduce:animate-none" style={{ animationDelay: `${turn * -37}ms` }}><Lantern down={i === down} /></span>
            <span className={join("absolute bottom-[calc(var(--size)+0.5rem)] start-0 -translate-x-1/2 rounded-[6px] px-2.5 py-1 text-[0.9375rem] leading-tight font-semibold whitespace-nowrap", i === down ? "bg-[#ff5a4d] text-[#2a0503]" : "bg-[#0b2239d9]")}>{name}{i === down ? " is not responding" : ""}</span>
          </button>
        ))}
      </div>
      {/* The rim of the crow's nest: we are inside it. */}
      <div className="pointer-events-none relative z-10 h-[23rem] sm:h-[25rem]">
        <svg viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden className="absolute start-1/2 bottom-0 h-32 w-screen -translate-x-1/2">
          <path d="M-20 170V96C300 20 1140 20 1460 96v74z" fill="#4a3220" />
          {Array.from({ length: 25 }, (_, i) => <path key={i} d={`M${i * 60} 170V${(48 + ((i * 60 - 720) / 720) ** 2 * 46).toFixed(0)}`} stroke="#23160c" strokeWidth="4" />)}
          <path d="M-20 116C300 40 1140 40 1460 116" fill="none" stroke="#9aa7ad" strokeWidth="13" /><path d="M-20 112C300 36 1140 36 1460 112" fill="none" stroke="#d9e4e8" strokeWidth="3" />
          <path d="M-20 88C300 10 1140 10 1460 88" fill="none" stroke="#23160c" strokeWidth="30" /><path d="M-20 85C300 7 1140 7 1460 85" fill="none" stroke="#8a6241" strokeWidth="23" /><path d="M-20 77C300 -1 1140 -1 1460 77" fill="none" stroke="#c99a6c" strokeWidth="4" />
        </svg>
      </div>
      </div>

      <div className="px-5 sm:px-8 lg:px-12">
      <div ref={deck} id="demo" data-part="demo" className="relative z-10 mx-auto -mt-14 max-w-(--wide) scroll-mt-80 rounded-(--round) border border-(--line) bg-(--card) shadow-[0_30px_60px_-20px_rgb(2_10_20/0.9)]">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-t-(--round) bg-(--line) sm:grid-cols-4 lg:grid-cols-8">
          {BUOYS.map(({ name, turn, usual }, i) => (
            <li key={name}>
              <button type="button" aria-pressed={i === facing} onClick={() => look(i)} className={join(RING, "flex h-full min-h-18 w-full cursor-pointer flex-col justify-center px-3.5 py-2.5 text-start leading-tight outline-offset-[-3px]! transition-colors duration-150", i === facing ? "bg-[#1f4668]" : "bg-(--card) hover:bg-[#183a59]")}>
                <span className="flex items-center gap-2 font-semibold"><svg viewBox="0 0 12 12" aria-hidden className="size-3 shrink-0">{i === down ? <path d="M1 1l10 10M11 1L1 11" stroke="#ff7a6e" strokeWidth="3" /> : <circle cx="6" cy="6" r="5" fill="#35d07f" />}</svg>{name}</span>
                <span className="mt-1 text-[0.9375rem] text-(--soft)">{i === down ? "outage" : `${usual}\u00a0ms`}, {side(turn)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="grid gap-x-10 gap-y-9 p-5 sm:p-8 lg:grid-cols-[17rem_1fr_19rem]">
          <div className="flex flex-col gap-4">
            <p className="font-(family-name:--display) text-[3.25rem] leading-none font-semibold tracking-[-0.05em] tabular-nums">{clock(over ? end : elapsed)}</p>
            <p className="text-(--soft)">One minute lasts one second here.</p>
            {running ? <Act kind="line" onClick={() => { setLost(lost + elapsed); setRunning(false); setElapsed(0); }} className="min-h-13!">Restore {hurt.name}</Act> : <Act onClick={() => cut(facing)} className="min-h-13! text-[1.0625rem]!">Cut {target.name}</Act>}
            <Flip label="Nour picks up" on={answers} onChange={(on) => { setAnswers(on); if (!running) setElapsed(0); }} className="rounded-none! border-t border-(--line) pt-2" />
          </div>
          <ol aria-live="polite" aria-label="The logbook" className="min-h-72 border-s-2 border-(--line) ps-6">
            {said.length ? said.map(({ at, text }) => <li key={text} className="relative grid grid-cols-[auto_1fr] gap-x-4 pb-4 text-[1.0625rem] leading-snug transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"><span aria-hidden className={join("absolute -start-[1.9375rem] top-1.5 size-3 rounded-full border-2 border-(--card)", at === end ? "bg-(--tint)" : at >= 50 ? "bg-[#ff7a6e]" : "bg-(--soft)")} /><span className="text-(--soft) tabular-nums">{clock(at)}</span>{text}</li>) : <li className="max-w-[22em] text-[1.0625rem] leading-relaxed text-(--soft)">Calm sea. Cut a service: you will see who hears about it, when, and what your customers read in the meantime.</li>}
          </ol>
          <div className="rounded-[10px] bg-[#eaf3f6] p-5 text-[#0b2239]">
            <p className="text-[0.9375rem] text-[#3f5b70]">What your customers see</p>
            <p aria-live="polite" className="mt-2 min-h-20 text-[1.1875rem] leading-snug font-semibold">{news}</p>
            <svg viewBox="0 0 90 20" preserveAspectRatio="none" aria-hidden className="mt-3 h-10 w-full rounded-[4px]"><path d="M0 0h90v20H0z" fill="#1d9a5b" />{all.map((bad, day) => bad > 0 && <path key={day} d={`M${Math.min(day, 88)} 0h2v20h-2z`} fill="#d93a2f" stroke="#eaf3f6" strokeWidth=".4" />)}</svg>
            <p className="mt-1.5 flex justify-between text-[0.9375rem] text-[#3f5b70]"><span>90 days ago</span><span>today</span></p>
            <p className="mt-3 border-t border-[#b9cdd8] pt-3 leading-snug"><b className="text-[1.5rem] font-semibold tracking-[-0.02em] tabular-nums">{(rate * 100).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%</b> of the time in service, that is {spell(all.reduce((sum, day) => sum + day, 0))} of downtime.</p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

// --- The spyglass: what a commitment allows -------------------------------
const PLEDGES = [99, 99.5, 99.9, 99.95, 99.99, 99.999];
const MOON = 30 * 86400;

function Spyglass() {
  const [step, setStep] = useState(2);
  const [spent, setSpent] = useState(12);
  const pledge = PLEDGES[step] ?? 99.9;
  const spare = MOON * (1 - pledge / 100);
  const part = Math.min(1, (spent * 60) / spare);
  const over = spent * 60 > spare;
  const lens = 300;
  // The line is thirty days long. In the lens, the allowed margin always takes up the same width.
  const [allowed, rope] = [(lens * 2) / 1.7, 720];
  const zoom = (allowed / rope) * (MOON / spare);
  const hair = Math.max(2, (rope * spare) / MOON);
  return (
    <Part name="extra" className="overflow-hidden">
      <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <Title>{pledge.toLocaleString("en-US")}% means {spell(spare)} per month</Title>
          <Lead className="mt-5">People promise nines and live in minutes. Here is the same promise, as downtime allowed over thirty days.</Lead>
          <Dial className="mt-9" label="You promise" shown={`${pledge.toLocaleString("en-US")}%`} value={step} min={0} max={5} onChange={setStep} />
          <Dial className="mt-3" label="Your outages this month" shown={spell(spent * 60)} value={spent} min={0} max={120} onChange={setSpent} />
          <p aria-live="polite" className="mt-6 text-[1.375rem] leading-snug tracking-[-0.015em]">{over ? <>Promise broken: over by {spell(spent * 60 - spare)}.</> : <>You have {spell(spare - spent * 60)} left, {Math.round((1 - part) * 100)}% of the margin.</>} <span className="text-(--soft)">{over ? "Now is the time to tell your customers." : spare < 60 ? "At this level, a human has no time to pick up." : spare < 600 ? "Time for a call and a coffee, without the coffee." : "Enough to repair, not enough to get used to it."}</span></p>
        </div>
        <figure>
        <svg viewBox="0 0 760 690" role="img" aria-label={`A thirty-day line, to scale. The allowed margin, ${spell(spare)}, is shown ${Math.round(zoom)} times larger, and your outages cover ${Math.round(part * 100)}% of it.`} className="w-full overflow-visible">
          <defs>
            <clipPath id="vigie-lentille"><circle cx="400" cy="330" r={lens} /></clipPath>
            <radialGradient id="vigie-verre"><stop offset=".55" stopColor="#1f5a78" /><stop offset="1" stopColor="#0d3048" /></radialGradient>
          </defs>
          <path d={`M20 668h${rope}`} stroke="#d8c39c" strokeWidth="8" /><path d={`M20 668h${rope}`} stroke="#8c7550" strokeWidth="8" strokeDasharray="3 8" />
          {Array.from({ length: 31 }, (_, day) => <path key={day} d={`M${20 + (day * rope) / 30} 657v22`} stroke="#eaf3f6" strokeWidth={day % 10 ? 1.5 : 4} />)}
          <path d="M392 660L160 540M408 660l232-120" stroke="#a5bfd0" strokeWidth="1.8" strokeDasharray="2 8" strokeLinecap="round" />
          <path d={`M${400 - hair / 2} 668h${hair}`} stroke="#35d07f" strokeWidth="18" />
          <circle cx="400" cy="330" r={lens} fill="url(#vigie-verre)" />
          <g clipPath="url(#vigie-lentille)">
            {/* The strand of the line, seen up close. */}
            <rect x="60" y="272" width="680" height="116" fill="#d8c39c" />
            {Array.from({ length: 20 }, (_, i) => <path key={i} d={`M${40 + i * 40} 388c18-34 26-70 30-116`} fill="none" stroke="#8c7550" strokeWidth="7" />)}
            <rect x={400 - allowed / 2} y="272" width={allowed} height="116" fill="#35d07f" opacity=".82" />
            <rect x={400 - allowed / 2} y="272" width={allowed * part} height="116" fill="#ff6a5c" className="transition-[width] duration-300 motion-reduce:transition-none" />
            <path d={`M${400 - allowed / 2} 246v168M${400 + allowed / 2} 246v168`} stroke="#eaf3f6" strokeWidth="4" />
            <path d="M60 272h680M60 388h680" stroke="#0b2239" strokeWidth="3" opacity=".5" />
            <text x="400" y="228" textAnchor="middle" fill="#eaf3f6" fontSize="48" fontWeight="700">{spell(spare)}</text>
            <text x="400" y="468" textAnchor="middle" fill="#cfe0ea" fontSize="31">magnified {Math.round(zoom).toLocaleString("en-US")} times</text>
            <path d="M190 160c40-60 100-96 170-104" fill="none" stroke="#fff" strokeWidth="20" strokeLinecap="round" opacity=".16" />
          </g>
          <circle cx="400" cy="330" r={lens + 12} fill="none" stroke="#6d4f1f" strokeWidth="34" /><circle cx="400" cy="330" r={lens + 14} fill="none" stroke="#d9a94e" strokeWidth="22" /><circle cx="400" cy="330" r={lens + 21} fill="none" stroke="#ffe2a0" strokeWidth="4" />
        </svg>
          <figcaption className="mt-3 text-center text-[1rem] text-(--soft)">At the bottom, thirty days to scale. The margin is in the middle: it takes a spyglass to see it.</figcaption>
        </figure>
      </div>
    </Part>
  );
}

/** The flags of the international code of signals: V, I, G, I, E. */
const FLAGS: readonly ReactNode[] = [
  <><path d="M0 0h60v48H0z" fill="#fff" /><path d="M0 0l60 48M60 0L0 48" stroke="#d1242f" strokeWidth="11" /></>,
  <><path d="M0 0h60v48H0z" fill="#ffd23f" /><circle cx="30" cy="24" r="12" fill="#111" /></>,
  <><path d="M0 0h60v48H0z" fill="#ffd23f" /><path d="M10 0h10v48H10zM30 0h10v48H30zM50 0h10v48H50z" fill="#1d4fa3" /></>,
  <><path d="M0 0h60v48H0z" fill="#ffd23f" /><circle cx="30" cy="24" r="12" fill="#111" /></>,
  <><path d="M0 0h60v24H0z" fill="#1d4fa3" /><path d="M0 24h60v24H0z" fill="#d1242f" /></>,
];
const WATCH = [["Monday", "Nour"], ["Tuesday", "Nour"], ["Wednesday", "Léo"], ["Thursday", "Léo"], ["Friday", "Ilse"], ["Saturday", "Ilse"], ["Sunday", "Ilse"]] as const;

export function VigiePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-8"><path d="M12 1.5v6M12 21v2" stroke="#eaf3f6" strokeWidth="2" strokeLinecap="round" /><path d="M12 2l7 2.5-7 2.5z" fill="#35d07f" /><path d="M4 10h16l-2.3 9.5a2 2 0 01-2 1.5H8.3a2 2 0 01-2-1.5z" fill="#c99a6c" /><path d="M3 10h18M5.2 15h13.6" stroke="#0b2239" strokeWidth="1.6" /><path d="M2.5 9.5h19" stroke="#eaf3f6" strokeWidth="2.4" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Vigie" mark={mark} links={[["The outage", "#demo"], ["The watch", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Post a lookout", "#debut"]} />
      <main>
        <Lookout>
          <h1 className="text-[clamp(2.9rem,10.4vw,9.25rem)] leading-[0.86] font-(--title-weight) tracking-[-0.06em]">Outage to starboard</h1>
          <p className="mx-auto mt-5 max-w-[31em] text-[1.125rem] leading-snug sm:text-[1.3125rem]">Vigie checks your services every thirty seconds. When one goes silent, it calls the right person, then the next, until someone picks up.</p>
          <p className="mt-6"><Go href="#debut">Post a lookout</Go></p>
        </Lookout>
        <Bento
          tone="ink"
          title="The watch, as at sea"
          spans={["md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Everyone takes a turn on watch", text: "The calendar says who sleeps and who answers. You swap a night in two taps, without alerting the whole crew.", figure: <ol className="grid grid-cols-4 gap-1.5 text-center text-[0.9375rem] sm:grid-cols-7">{WATCH.map(([day, who]) => <li key={day} className={join("min-w-0 rounded-[8px] py-3", { Nour: "bg-(--tint) text-(--on-tint)", Léo: "border-2 border-(--ink)", Ilse: "bg-(--ink) text-(--paper)" }[who])}><span className="block">{day.slice(0, 2)}</span><b className="block truncate font-semibold">{who}</b></li>)}</ol> },
            { title: "A page for your customers", text: "It writes itself once the outage is confirmed, and can be corrected by hand. Your customers read the page instead of writing to you.", figure: <div className="rounded-[10px] border border-(--line) bg-(--paper) p-4"><p className="font-semibold">6:12, Payment is down.</p><p className="mt-1 text-(--soft)">Léo is on it. Your orders are safe, nothing is charged twice.</p></div> },
            { title: "No false alarms", text: "A silence is checked from three cities. If only one of them complains, that is its own weather, not yours." },
            { title: "The story, already written", text: "In the morning, the outage is told minute by minute: who knew, who did what, how long it took. All that is left to write is why.", figure: <ul className="grid gap-2 text-[1rem] sm:grid-cols-3">{[["50\u00a0s", "to be sure"], ["2\u00a0min 22", "to find someone"], ["5\u00a0min", "to repair"]].map(([much, what]) => <li key={what} className="rounded-[8px] bg-(--paper) p-3.5"><b className="block text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">{much}</b>{what}</li>)}</ul> },
          ]}
        />
        <Spyglass />
        <ProofNames tone="card" say="Sleeping better since:" names={["Kerdal Ferries", "Lisière Bank", "Beacon Radio", "Ricochet Childcare", "Aubin Mills", "Open Sea Theater"]} note="Examples: these organizations are imaginary, like the eight buoys and their outages." />
        <PlanLines
          title="By the number of watchkeepers"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Rowboat", text: "Ten monitored services, one public page, messages. For a single watchkeeper.", prices: ["€0", "€0"] },
            { name: "Schooner", text: "A hundred services, the calls and the watch schedule. A check every thirty seconds.", prices: ["€19 per watchkeeper", "€190 per watchkeeper"] },
            { name: "Ocean liner", text: "Unlimited, from twenty cities, with company single sign-on and one year of logs.", prices: ["€39 per watchkeeper", "€390 per watchkeeper"] },
          ]}
          act="Post a lookout"
          note="A call is a call: we do not bill it on top. It would be poor timing."
        />
        <FaqSplit
          title="Before you climb up"
          items={[
            ["What if Vigie is the one that goes down?", "Two lookouts watch each other, in two regions, with two hosting providers. If one goes silent, the other tells you."],
            ["What exactly do you monitor?", "An address, a port, a certificate about to expire, a nightly job that should have finished. And the content: a blank page also answers “all is well.”"],
            ["Can I choose not to be woken up?", "Yes. Every service has its rank. Payment calls at three in the morning, the blog waits for the coffee."],
            ["Starboard is on the right?", "Yes, when you look toward the bow. And if nobody is sure, the page shows it."],
          ]}
        />
        <EndBand
          title="Sleep, someone is watching"
          lead="You place the first buoy by pasting an address. It answers within a minute."
          act={["Post a lookout", "#haut"]}
          second={["See the outage again", "#demo"]}
          art={<svg viewBox="0 0 520 240" aria-hidden className="pointer-events-none absolute -top-10 -right-4 w-[31rem] overflow-visible max-lg:hidden"><path d="M-10 34C150 96 360 104 560-20" fill="none" stroke="#04210f" strokeWidth="3" />{FLAGS.map((flag, i) => { const t = 0.1 + i * 0.19; const [x, y, a] = [-10 + 570 * t, 34 + 190 * t - 244 * t * t, [16, 9, 1, -8, -17][i]]; return <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(1.35)`}>{flag}<path d="M0 0h60v48H0z" fill="none" stroke="#04210f" strokeWidth="1.5" /></g>; })}</svg>}
        />
      </main>
      <FootColumns name="Vigie" mark={mark} line="It watches the sea, you look elsewhere." links={[["The outage", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Vigie, its customers, its prices and its outages are imaginary; the repair times are assumptions. The sequence, the availability and the margin are computed. The flags spell its name in the international code of signals." />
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

/** The name in the center, as on a shopfront: the links share the two sides. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Main" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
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

/** One last sentence, one button. The banner carries the accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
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

/** The name, the links, the note: three columns. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Boxes of unequal sizes. `spans`: how many of the six columns each one takes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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

/** True as long as part of the element is on screen. */
function useSeen(host: RefObject<Element | null>, part = 0.35): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: enough(el, part) });
    watch.observe(el);
    return () => watch.disconnect();
  }, [host, part]);
  return seen;
}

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

/** One sentence, then the names on a line. Each has its sign. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
