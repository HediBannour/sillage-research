"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndBand, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Act, Dial, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useSeen, useShader, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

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

// --- Huit bouées autour du navire, une par service ---------------------------
/** Le gisement en degrés, compté depuis l'avant et vers tribord, puis la distance en mètres. */
const BUOYS = [
  { name: "Site", turn: -13, far: 88, usual: 128 },
  { name: "Connexion", turn: 15, far: 122, usual: 74 },
  { name: "Paiement", turn: 62, far: 56, usual: 210 },
  { name: "Recherche", turn: 108, far: 104, usual: 61 },
  { name: "Courrier", turn: 154, far: 78, usual: 340 },
  { name: "Galerie", turn: -156, far: 128, usual: 39 },
  { name: "Sauvegarde", turn: -98, far: 92, usual: 880 },
  { name: "Agenda", turn: -39, far: 66, usual: 95 },
] as const;
const side = (turn: number) => (Math.abs(turn) < 30 ? "devant" : Math.abs(turn) > 150 ? "derrière" : turn > 0 ? "à tribord" : "à bâbord");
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
// Le ciel d'avant l'aube : encore la nuit en haut, une braise à l'horizon, du côté de bâbord avant.
vec3 sky(float turn, float up) {
  vec3 c = mix(vec3(.42, .61, .66), vec3(.105, .265, .395), smoothstep(0., .15, up));
  c = mix(c, vec3(.043, .133, .224), smoothstep(.07, .42, up));
  float dawn = exp(-pow(apart(turn, -.55) / .85, 2.));
  return mix(c, vec3(1., .715, .5), dawn * exp(-up * 11.) * .85);
}
// La houle : deux trains de vagues et leur clapot.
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

    // Les feux des bouées tremblent sur l'eau.
    for (int i = 0; i < 8; i++) {
      vec4 m = uMark[i]; if (m.z <= 0.) continue;
      float below = px.y - m.y; if (below < -2.) continue;
      float wave = noise(vec2(px.x * .05, px.y * .22 - uTime * 2.2)) - .5;
      float streak = exp(-pow((px.x - m.x + wave * m.z * .9) / (m.z * .20), 2.)) * exp(-below / (m.z * 1.5));
      vec3 lamp = mix(vec3(.21, .82, .50), vec3(1., .22, .16) * (1.1 + .9 * sin(uTime * 7.)), m.w);
      c += lamp * streak * (.25 + .75 * smoothstep(-.1, .35, wave)) * .85;
    }
    // Le navire, vu d'en haut : la coque, le pont, son bastingage. Il tourne avec le regard.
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
  // La fusée de détresse : elle rougit le ciel et l'eau autour d'elle.
  float near = length(px - uFlare.xy);
  c += uFlare.z * (vec3(1., .86, .74) * exp(-near / 7.) * 1.6 + vec3(1., .20, .13) * (exp(-near / 60.) * .9 + exp(-near / 420.) * .42));
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) * .012, 1.);
}`.replaceAll("EYE", `${EYE}.`);

// --- La panne, minute par minute ----------------------------------------------
interface Moment {
  at: number;
  text: string;
  /** Qui est au téléphone à partir de là. */
  who?: string;
}
/** Une vérification toutes les trente secondes ; il en faut deux de suite pour croire à une panne. */
const story = (name: string, answers: boolean): readonly Moment[] => [
  { at: 0, text: `${name} cesse de répondre.` },
  { at: 20, text: "Une vérification manque, depuis Paris." },
  { at: 50, text: "Même silence à Francfort et à Montréal. C’est une panne." },
  { at: 52, text: "On appelle Nour.", who: "Nour" },
  ...(answers
    ? [{ at: 75, text: "Nour décroche et prend la barre.", who: "Nour" }, { at: 315, text: `Nour relance ${name}. Tout répond.` }]
    : [{ at: 172, text: "Deux minutes sans réponse. On appelle Léo.", who: "Léo" }, { at: 192, text: "Léo décroche et prend la barre.", who: "Léo" }, { at: 492, text: `Léo relance ${name}. Tout répond.` }]),
];
const DAWN = 6 * 3600 + 12 * 60;
const clock = (seconds: number) => [Math.floor((DAWN + seconds) / 3600), Math.floor((DAWN + seconds) / 60) % 60, Math.floor(seconds) % 60].map((part, i) => (i ? String(part).padStart(2, "0") : part)).join(":");
const spell = (seconds: number) => {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.round(seconds) % 60];
  return [h && `${h}\u00a0h`, (m || h) && `${m}\u00a0min`, s && !h && `${s}\u00a0s`].filter(Boolean).join(" ").replaceAll(" ", "\u00a0") || "0\u00a0s";
};
/** Quatre-vingt-dix jours d'exemple : deux petites pannes, en secondes, avant celle que vous provoquez. */
const PAST = Array.from({ length: 90 }, (_, day) => (day === 21 ? 380 : day === 63 ? 145 : 0));

/** Une bouée à fanal : la coque, le treillis, la lampe. */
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
  const taken = said.some(({ text }) => text.includes("prend la barre"));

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
  // Une minute dure une seconde : on pousse l'horloge de six secondes, dix fois par seconde.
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
  const news = sure ? `${hurt.name} est en panne depuis ${clock(0).slice(0, 4)}. ${taken ? `${holder} s’en occupe.` : "Nous cherchons."}` : over ? `Tout est rétabli. La panne a duré ${spell(end)}.` : "Tout fonctionne.";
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
            <span className={join("absolute bottom-[calc(var(--size)+0.5rem)] start-0 -translate-x-1/2 rounded-[6px] px-2.5 py-1 text-[0.9375rem] leading-tight font-semibold whitespace-nowrap", i === down ? "bg-[#ff5a4d] text-[#2a0503]" : "bg-[#0b2239d9]")}>{name}{i === down ? " ne répond plus" : ""}</span>
          </button>
        ))}
      </div>
      {/* Le bord du nid-de-pie : on est dedans. */}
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
                <span className="mt-1 text-[0.9375rem] text-(--soft)">{i === down ? "panne" : `${usual}\u00a0ms`}, {side(turn)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="grid gap-x-10 gap-y-9 p-5 sm:p-8 lg:grid-cols-[17rem_1fr_19rem]">
          <div className="flex flex-col gap-4">
            <p className="font-(family-name:--display) text-[3.25rem] leading-none font-semibold tracking-[-0.05em] tabular-nums">{clock(over ? end : elapsed)}</p>
            <p className="text-(--soft)">Une minute dure ici une seconde.</p>
            {running ? <Act kind="line" onClick={() => { setLost(lost + elapsed); setRunning(false); setElapsed(0); }} className="min-h-13!">Rétablir {hurt.name}</Act> : <Act onClick={() => cut(facing)} className="min-h-13! text-[1.0625rem]!">Couper {target.name}</Act>}
            <Flip label="Nour décroche" on={answers} onChange={(on) => { setAnswers(on); if (!running) setElapsed(0); }} className="rounded-none! border-t border-(--line) pt-2" />
          </div>
          <ol aria-live="polite" aria-label="Le journal de bord" className="min-h-72 border-s-2 border-(--line) ps-6">
            {said.length ? said.map(({ at, text }) => <li key={text} className="relative grid grid-cols-[auto_1fr] gap-x-4 pb-4 text-[1.0625rem] leading-snug transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"><span aria-hidden className={join("absolute -start-[1.9375rem] top-1.5 size-3 rounded-full border-2 border-(--card)", at === end ? "bg-(--tint)" : at >= 50 ? "bg-[#ff7a6e]" : "bg-(--soft)")} /><span className="text-(--soft) tabular-nums">{clock(at)}</span>{text}</li>) : <li className="max-w-[22em] text-[1.0625rem] leading-relaxed text-(--soft)">Mer calme. Coupez un service&nbsp;: vous verrez qui l’apprend, quand, et ce que lisent vos clients pendant ce temps.</li>}
          </ol>
          <div className="rounded-[10px] bg-[#eaf3f6] p-5 text-[#0b2239]">
            <p className="text-[0.9375rem] text-[#3f5b70]">Ce que voient vos clients</p>
            <p aria-live="polite" className="mt-2 min-h-20 text-[1.1875rem] leading-snug font-semibold">{news}</p>
            <svg viewBox="0 0 90 20" preserveAspectRatio="none" aria-hidden className="mt-3 h-10 w-full rounded-[4px]"><path d="M0 0h90v20H0z" fill="#1d9a5b" />{all.map((bad, day) => bad > 0 && <path key={day} d={`M${Math.min(day, 88)} 0h2v20h-2z`} fill="#d93a2f" stroke="#eaf3f6" strokeWidth=".4" />)}</svg>
            <p className="mt-1.5 flex justify-between text-[0.9375rem] text-[#3f5b70]"><span>il y a 90 jours</span><span>aujourd’hui</span></p>
            <p className="mt-3 border-t border-[#b9cdd8] pt-3 leading-snug"><b className="text-[1.5rem] font-semibold tracking-[-0.02em] tabular-nums">{(rate * 100).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}&nbsp;%</b> du temps en service, soit {spell(all.reduce((sum, day) => sum + day, 0))} de panne.</p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

// --- La longue-vue : ce que permet un engagement -------------------------------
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
  // Le filin fait trente jours de long. Dans la lunette, la marge permise occupe toujours la même largeur.
  const [allowed, rope] = [(lens * 2) / 1.7, 720];
  const zoom = (allowed / rope) * (MOON / spare);
  const hair = Math.max(2, (rope * spare) / MOON);
  return (
    <Part name="extra" className="overflow-hidden">
      <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <Title>{pledge.toLocaleString("fr-FR")}&nbsp;%, c’est {spell(spare)} par mois</Title>
          <Lead className="mt-5">On promet des neuf, on vit des minutes. Voici la même promesse, en temps de panne permis sur trente jours.</Lead>
          <Dial className="mt-9" label="Vous promettez" shown={`${pledge.toLocaleString("fr-FR")}\u00a0%`} value={step} min={0} max={5} onChange={setStep} />
          <Dial className="mt-3" label="Vos pannes du mois" shown={spell(spent * 60)} value={spent} min={0} max={120} onChange={setSpent} />
          <p aria-live="polite" className="mt-6 text-[1.375rem] leading-snug tracking-[-0.015em]">{over ? <>Promesse rompue&nbsp;: il manque {spell(spent * 60 - spare)}.</> : <>Il vous reste {spell(spare - spent * 60)}, {Math.round((1 - part) * 100)}&nbsp;% de la marge.</>} <span className="text-(--soft)">{over ? "C’est le moment de prévenir vos clients." : spare < 60 ? "À ce niveau, un humain n’a pas le temps de décrocher." : spare < 600 ? "Le temps d’un appel et d’un café, sans le café." : "Assez pour réparer, pas pour s’y habituer."}</span></p>
        </div>
        <figure>
        <svg viewBox="0 0 760 690" role="img" aria-label={`Un filin de trente jours, à l’échelle. La marge permise, ${spell(spare)}, y est vue ${Math.round(zoom)} fois plus grande, et vos pannes en couvrent ${Math.round(part * 100)}\u00a0%.`} className="w-full overflow-visible">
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
            {/* Le toron du filin, vu de près. */}
            <rect x="60" y="272" width="680" height="116" fill="#d8c39c" />
            {Array.from({ length: 20 }, (_, i) => <path key={i} d={`M${40 + i * 40} 388c18-34 26-70 30-116`} fill="none" stroke="#8c7550" strokeWidth="7" />)}
            <rect x={400 - allowed / 2} y="272" width={allowed} height="116" fill="#35d07f" opacity=".82" />
            <rect x={400 - allowed / 2} y="272" width={allowed * part} height="116" fill="#ff6a5c" className="transition-[width] duration-300 motion-reduce:transition-none" />
            <path d={`M${400 - allowed / 2} 246v168M${400 + allowed / 2} 246v168`} stroke="#eaf3f6" strokeWidth="4" />
            <path d="M60 272h680M60 388h680" stroke="#0b2239" strokeWidth="3" opacity=".5" />
            <text x="400" y="228" textAnchor="middle" fill="#eaf3f6" fontSize="48" fontWeight="700">{spell(spare)}</text>
            <text x="400" y="468" textAnchor="middle" fill="#cfe0ea" fontSize="31">grossi {Math.round(zoom).toLocaleString("fr-FR")} fois</text>
            <path d="M190 160c40-60 100-96 170-104" fill="none" stroke="#fff" strokeWidth="20" strokeLinecap="round" opacity=".16" />
          </g>
          <circle cx="400" cy="330" r={lens + 12} fill="none" stroke="#6d4f1f" strokeWidth="34" /><circle cx="400" cy="330" r={lens + 14} fill="none" stroke="#d9a94e" strokeWidth="22" /><circle cx="400" cy="330" r={lens + 21} fill="none" stroke="#ffe2a0" strokeWidth="4" />
        </svg>
          <figcaption className="mt-3 text-center text-[1rem] text-(--soft)">En bas, trente jours à l’échelle. La marge est au milieu&nbsp;: il faut bien une lunette pour la voir.</figcaption>
        </figure>
      </div>
    </Part>
  );
}

/** Les pavillons du code international des signaux : V, I, G, I, E. */
const FLAGS: readonly ReactNode[] = [
  <><path d="M0 0h60v48H0z" fill="#fff" /><path d="M0 0l60 48M60 0L0 48" stroke="#d1242f" strokeWidth="11" /></>,
  <><path d="M0 0h60v48H0z" fill="#ffd23f" /><circle cx="30" cy="24" r="12" fill="#111" /></>,
  <><path d="M0 0h60v48H0z" fill="#ffd23f" /><path d="M10 0h10v48H10zM30 0h10v48H30zM50 0h10v48H50z" fill="#1d4fa3" /></>,
  <><path d="M0 0h60v48H0z" fill="#ffd23f" /><circle cx="30" cy="24" r="12" fill="#111" /></>,
  <><path d="M0 0h60v24H0z" fill="#1d4fa3" /><path d="M0 24h60v24H0z" fill="#d1242f" /></>,
];
const WATCH = [["Lundi", "Nour"], ["Mardi", "Nour"], ["Mercredi", "Léo"], ["Jeudi", "Léo"], ["Vendredi", "Ilse"], ["Samedi", "Ilse"], ["Dimanche", "Ilse"]] as const;

export function VigiePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-8"><path d="M12 1.5v6M12 21v2" stroke="#eaf3f6" strokeWidth="2" strokeLinecap="round" /><path d="M12 2l7 2.5-7 2.5z" fill="#35d07f" /><path d="M4 10h16l-2.3 9.5a2 2 0 01-2 1.5H8.3a2 2 0 01-2-1.5z" fill="#c99a6c" /><path d="M3 10h18M5.2 15h13.6" stroke="#0b2239" strokeWidth="1.6" /><path d="M2.5 9.5h19" stroke="#eaf3f6" strokeWidth="2.4" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Vigie" mark={mark} links={[["La panne", "#demo"], ["Le quart", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Monter une vigie", "#debut"]} />
      <main>
        <Lookout>
          <h1 className="text-[clamp(2.9rem,10.4vw,9.25rem)] leading-[0.86] font-(--title-weight) tracking-[-0.06em]">Panne à tribord</h1>
          <p className="mx-auto mt-5 max-w-[31em] text-[1.125rem] leading-snug sm:text-[1.3125rem]">Vigie regarde vos services toutes les trente secondes. Quand l’un se tait, elle appelle la bonne personne, puis la suivante, jusqu’à ce que quelqu’un décroche.</p>
          <p className="mt-6"><Go href="#debut">Monter une vigie</Go></p>
        </Lookout>
        <Bento
          tone="ink"
          title="Le quart, comme en mer"
          spans={["md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Chacun son tour de veille", text: "Le calendrier dit qui dort et qui répond. On échange une nuit en deux gestes, sans prévenir tout l’équipage.", figure: <ol className="grid grid-cols-4 gap-1.5 text-center text-[0.9375rem] sm:grid-cols-7">{WATCH.map(([day, who]) => <li key={day} className={join("min-w-0 rounded-[8px] py-3", { Nour: "bg-(--tint) text-(--on-tint)", Léo: "border-2 border-(--ink)", Ilse: "bg-(--ink) text-(--paper)" }[who])}><span className="block">{day.slice(0, 2)}</span><b className="block truncate font-semibold">{who}</b></li>)}</ol> },
            { title: "Une page pour vos clients", text: "Elle s’écrit seule quand la panne est sûre, et se corrige à la main. Vos clients lisent la page au lieu de vous écrire.", figure: <div className="rounded-[10px] border border-(--line) bg-(--paper) p-4"><p className="font-semibold">6:12, Paiement est en panne.</p><p className="mt-1 text-(--soft)">Léo s’en occupe. Vos commandes sont gardées, rien n’est débité deux fois.</p></div> },
            { title: "Pas de fausse alerte", text: "Un silence se vérifie depuis trois villes. Une seule qui se plaint, c’est sa météo, pas la vôtre." },
            { title: "Le récit, déjà écrit", text: "Au matin, la panne est racontée minute par minute\u00a0: qui a su, qui a fait quoi, combien de temps. Il reste à écrire pourquoi.", figure: <ul className="grid gap-2 text-[1rem] sm:grid-cols-3">{[["50\u00a0s", "pour en être sûr"], ["2\u00a0min 22", "pour trouver quelqu’un"], ["5\u00a0min", "pour réparer"]].map(([much, what]) => <li key={what} className="rounded-[8px] bg-(--paper) p-3.5"><b className="block text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">{much}</b>{what}</li>)}</ul> },
          ]}
        />
        <Spyglass />
        <ProofNames tone="card" say="Dorment mieux depuis&nbsp;:" names={["Ferries Kerdal", "Banque Lisière", "Radio Balise", "Crèches Ricochet", "Moulins Aubin", "Théâtre du Large"]} note="Exemples&nbsp;: ces maisons sont imaginaires, comme les huit bouées et leurs pannes." />
        <PlanLines
          title="Au nombre de veilleurs"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Barque", text: "Dix services surveillés, une page publique, des messages. Pour un seul veilleur.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Goélette", text: "Cent services, les appels et le tour de veille. Vérification toutes les trente secondes.", prices: ["19\u00a0€ par veilleur", "190\u00a0€ par veilleur"] },
            { name: "Paquebot", text: "Sans limite, depuis vingt villes, avec la connexion de l’entreprise et un an de journaux.", prices: ["39\u00a0€ par veilleur", "390\u00a0€ par veilleur"] },
          ]}
          act="Monter une vigie"
          note="Un appel est un appel&nbsp;: nous ne le facturons pas en plus. Ce serait mal choisir son moment."
        />
        <FaqSplit
          title="Avant de monter"
          items={[
            ["Et si c’est Vigie qui tombe\u00a0?", "Deux vigies se surveillent, dans deux régions, chez deux hébergeurs. Si l’une se tait, l’autre vous le dit."],
            ["Que surveillez-vous, au juste\u00a0?", "Une adresse, un port, un certificat qui expire, une tâche de nuit qui devait finir. Et le contenu\u00a0: une page blanche répond aussi «\u00a0tout va bien\u00a0»."],
            ["Peut-on ne pas être réveillé\u00a0?", "Oui. Chaque service a son rang. Le paiement appelle à trois heures du matin, le blog attend le café."],
            ["Tribord, c’est à droite\u00a0?", "Oui, en regardant vers l’avant. Et si personne n’est sûr, la page le montre."],
          ]}
        />
        <EndBand
          title="Dormez, quelqu’un regarde"
          lead="La première bouée se pose en collant une adresse. Elle répond dans la minute."
          act={["Monter une vigie", "#haut"]}
          second={["Revoir la panne", "#demo"]}
          art={<svg viewBox="0 0 520 240" aria-hidden className="pointer-events-none absolute -top-10 -right-4 w-[31rem] overflow-visible max-lg:hidden"><path d="M-10 34C150 96 360 104 560-20" fill="none" stroke="#04210f" strokeWidth="3" />{FLAGS.map((flag, i) => { const t = 0.1 + i * 0.19; const [x, y, a] = [-10 + 570 * t, 34 + 190 * t - 244 * t * t, [16, 9, 1, -8, -17][i]]; return <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(1.35)`}>{flag}<path d="M0 0h60v48H0z" fill="none" stroke="#04210f" strokeWidth="1.5" /></g>; })}</svg>}
        />
      </main>
      <FootColumns name="Vigie" mark={mark} line="Elle regarde la mer, vous regardez ailleurs." links={[["La panne", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Vigie, ses clients, ses tarifs et ses pannes sont imaginaires&nbsp;; les durées de réparation sont des hypothèses. Le déroulé, la disponibilité et la marge sont calculés. Les pavillons épellent son nom dans le code international des signaux." />
    </div>
  );
}
