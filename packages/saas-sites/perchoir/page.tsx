"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { EndField, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Strip } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useDrawing, useGlide, useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#fdf1e4",
  card: "#ffffff",
  ink: "#14213d",
  soft: "#4f5a72",
  line: "#e3d3c3",
  tint: "#14213d",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 22,
  press: 24,
  weight: 600,
  track: -0.05,
  lead: 1,
  size: 4,
  wide: 82,
};

// --- Le ciel -----------------------------------------------------------------
/** L'heure, puis le haut du ciel, son milieu et l'horizon. Entre deux heures, on mélange. */
const HOURS = [
  [5, "#1d2450", "#4a4480", "#cf8470"],
  [6, "#8ea2d6", "#f0c4b4", "#ffd69a"],
  [8, "#9cc3ea", "#f3dccb", "#fff0d8"],
  [12, "#5a9fe4", "#a9d2f3", "#e2f2fb"],
  [17, "#74a9e2", "#c9dcee", "#fbe6c4"],
  [20, "#a99bd0", "#f4b59b", "#ffc470"],
  [21, "#2c2f66", "#5a4680", "#d27a6a"],
  [23, "#080d24", "#131c44", "#2b3566"],
] as const;
const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
function tones(hour: number): number[][] {
  const i = Math.max(0, HOURS.findLastIndex(([from]) => from <= hour));
  const [a, b] = [HOURS[i] ?? HOURS[0], HOURS[Math.min(HOURS.length - 1, i + 1)] ?? HOURS[0]];
  const part = a === b ? 0 : (hour - a[0]) / (b[0] - a[0]);
  return ([1, 2, 3] as const).map((k) => rgb(a[k]).map((n, c) => Math.round(n + ((rgb(b[k])[c] ?? n) - n) * part)));
}
const isNight = (hour: number) => hour < 6 || hour > 20;
/** Le même ciel en CSS, pour le téléphone et les cartes postales. */
const wash = (hour: number) => {
  const [top, mid, low] = tones(hour).map((tone) => `rgb(${tone.join(" ")})`);
  return `linear-gradient(${top}, ${mid} 58%, ${low})`;
};
const SKY = `#version 300 es
precision highp float;
uniform vec2 uRes, uSun; uniform float uTime, uNight; uniform vec3 uTop, uMid, uLow;
out vec4 color;
float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }
float cloudy(vec2 p) { float s = 0., a = .533; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; float k = uRes.x / uRes.y, h = clamp((uv.y - .12) / .88, 0., 1.), day = step(uNight, 0.);
  vec3 c = mix(mix(uLow, uMid, smoothstep(0., .42, h)), uTop, smoothstep(.3, 1., h));
  vec2 s = vec2((uv.x - uSun.x) * k, uv.y - uSun.y); float far = length(s);
  vec3 gold = mix(vec3(1., .62, .32), vec3(1., .96, .86), smoothstep(.12, .6, uSun.y));
  // Au ras de l'horizon, le soleil s'ajoute au ciel. En plein midi il l'éclaircit : ajouté à du bleu, il le rendrait turquoise.
  float wide = exp(-far * 3.), core = exp(-far * 13.);
  c = mix(c + gold * day * (.26 * wide + .4 * core), 1. - (1. - c) * (1. - gold * day * (.4 * wide + .55 * core)), smoothstep(.2, .6, uSun.y));
  // Les nuages : une brume pliée sur elle-même, éclairée du côté du soleil.
  vec2 q = vec2(uv.x * k * 1.15 + uTime * .008, uv.y * 3.6);
  float fold = cloudy(q * 1.7 + vec2(3., uTime * .012)) * .8, body = cloudy(q + fold);
  float cloud = smoothstep(.5, .74, body) * smoothstep(.12, .34, uv.y) * (1. - .8 * smoothstep(.5, .95, uv.y));
  float lit = smoothstep(-.06, .14, body - cloudy(q + fold - s * vec2(.12, .5)));
  vec3 under = mix(uMid, uTop, .34) * .97, over = uNight > 0. ? mix(uMid, uLow, .8) : mix(mix(uLow, vec3(1.), .65), gold, .3);
  c = mix(c, mix(under, over, lit), cloud * mix(.8, .4, uNight));
  c = mix(c, vec3(1., .97, .9), smoothstep(.05, .046, far) * day * (1. - cloud * .6));
  vec2 g = vec2(uv.x * k, uv.y) * 90.; float star = rnd(floor(g));
  c += uNight * step(.985, star) * smoothstep(.35, 0., length(fract(g) - .5)) * h * (1. + .4 * sin(uTime * (1. + star * 40.) + star * 900.));
  // Trois lignes de collines, de la plus pâle à la plus proche.
  for (int i = 0; i < 3; i++) {
    float z = float(i), y = .19 - z * .055 + (cloudy(vec2(uv.x * k * (1.3 + z * .9) + z * 9., 2.)) - .5) * (.13 - z * .02);
    vec3 hill = mix(mix(uLow, vec3(.12, .13, .28), .26 + z * .23), uLow, .3 * smoothstep(y - .02, y - .12, uv.y));
    c = mix(c, hill, smoothstep(.0022, -.0022, uv.y - y));
  }
  color = vec4(c + (rnd(gl_FragCoord.xy) - .5) * .012, 1.);
}`;
function Sky({ hour }: { hour: number }) {
  const host = useRef<HTMLDivElement>(null);
  // L'heure glisse au lieu de sauter : de midi au soir, on voit passer l'après-midi.
  const now = useGlide(hour, 1500);
  useShader(host, SKY, ({ gl, uniform }) => {
    const course = (now - 6) / 14;
    gl.uniform2f(uniform("uSun"), 0.66 - 0.5 * course, 0.13 + Math.sin(Math.PI * Math.max(-0.2, Math.min(1.2, course))) * 0.72);
    gl.uniform1f(uniform("uNight"), Math.max(0, Math.min(1, now < 12 ? 6 - now : (now - 20) / 2.2)));
    for (const [i, [r = 0, g = 0, b = 0]] of tones(now).entries()) gl.uniform3f(uniform(["uTop", "uMid", "uLow"][i] ?? ""), r / 255, g / 255, b / 255);
  }, 1);
  return <div ref={host} aria-hidden style={{ background: wash(hour) }} className="absolute inset-0" />;
}

// --- Les oiseaux -------------------------------------------------------------
/** Moineau, hirondelle, mésange huppée, corneille, rouge-gorge : posés, dans une case de 100, les pattes en bas. */
const PERCHED = [
  "M20 63C17 40 33 27 50 26c3-13 23-15 28-1l10 3-9 5c4 25-8 42-28 45-7 1-13 0-18-3L7 90 5 83z",
  "M29 58C29 41 43 29 58 27c2-11 18-12 23-1l9 3-9 4c2 20-8 35-24 41-6 2-10 2-14 1L8 110l13-26L1 104l26-36z",
  "M22 62C20 42 34 30 51 28c1-7 5-11 9-14l2-13 6 11 7-7-1 12c4 3 5 6 6 10l9 3-9 5c2 24-9 38-28 42-7 1-13 0-18-3L9 91 6 85z",
  "M14 64C12 36 32 20 52 20c4-15 28-17 34 0l19 6-19 7c2 28-12 44-34 46-8 1-15-1-20-4L-4 94l-2-9z",
  "M26 64C21 44 34 32 49 31c2-13 22-15 27-1l13 2-13 5c3 22-6 38-25 41-8 1-13-1-17-4L18 96l-6-3z",
] as const;
const FEET = "M46 74v23M56 74v23";
const FLYING = "M-34 6C-16-8 10-10 24-5l11 4-10 4C8 12-14 13-34 6zM-30 5l4 7-26 8 6-8-8-6z";
interface Perched {
  id: number;
  name: string;
}
interface Bird {
  id: number;
  x: number;
  y: number;
  u: number;
  way: 1 | -1;
  /** Son poids sur le fil, de 0 à 1. */
  load: number;
  /** Le vol en cours : d'où il part, où il en est, combien il dure. */
  trip: { x: number; y: number; t: number; long: number } | null;
}
/** Le fil est une corde : cinq modes qui vibrent et s'amortissent. Un oiseau qui se pose les réveille. */
function Wire({ links, picked, hour }: { links: readonly Perched[]; picked: number; hour: number }) {
  const host = useRef<HTMLDivElement>(null);
  const birds = useRef<Bird[]>([]);
  const waves = useRef(Array.from({ length: 5 }, () => ({ a: 0, v: 0 })));
  const ink = useRef(isNight(hour) ? 1 : 0);
  useDrawing(host, (c, { width, height, dpr, time, delta, still }) => {
    const [w, h, dt] = [width / dpr, height / dpr, Math.min(delta, 0.034)];
    const large = w >= 1024;
    const size = large ? 0.86 : 0.58;
    const [from, to] = large ? [0.035, 0.66] : [0.03, 0.97];
    const strike = (u: number, force: number) => waves.current.forEach((wave, k) => (wave.v += (force * Math.sin((k + 1) * Math.PI * u)) / (k + 1)));
    waves.current.forEach((wave, k) => {
      wave.v += (-((9.5 * (k + 1)) ** 2) * wave.a - 3.4 * wave.v) * dt;
      wave.a = still ? 0 : wave.a + wave.v * dt;
    });
    const wire = (u: number) => {
      const swing = waves.current.reduce((sum, { a }, k) => sum + a * Math.sin((k + 1) * Math.PI * u), 0);
      const weight = birds.current.reduce((sum, bird) => sum + bird.load * 6 * (u < bird.u ? u / bird.u : (1 - u) / (1 - bird.u)), 0);
      return h * (large ? 0.655 : 0.8) + h * 0.16 * (u - 0.35) ** 2 * -1 + swing + weight;
    };
    const opening = birds.current.length === 0;
    links.forEach(({ id }, i) => {
      const u = from + ((to - from) * (i + 0.5)) / links.length;
      let bird = birds.current.find((one) => one.id === id);
      if (!bird) {
        const sits = opening || still;
        bird = { id, x: sits ? u * w : w + 60, y: sits ? 0 : h * 0.12, u: sits ? u : 2, way: i % 3 === 2 ? -1 : 1, load: sits ? 1 : 0, trip: null };
        birds.current.push(bird);
      }
      if (Math.abs(bird.u - u) < 0.001) return;
      if (still) bird.u = u;
      else {
        const far = Math.abs(u * w - bird.x);
        if (bird.load > 0.5) strike(bird.u, -70);
        bird.trip = { x: bird.x, y: bird.y, t: 0, long: 0.42 + Math.min(1.1, far / 760) };
        bird.way = u * w > bird.x ? 1 : -1;
        bird.u = u;
      }
    });
    ink.current += ((isNight(hour) ? 1 : 0) - ink.current) * (still ? 1 : 1 - Math.exp(-dt * 3));
    const tone = `rgb(${[20, 33, 61].map((n, i) => Math.round(n + (([226, 232, 255][i] ?? n) - n) * ink.current)).join(" ")})`;
    c.scale(dpr, dpr);
    birds.current = birds.current.filter((bird) => links.some(({ id }) => id === bird.id) || (!still && bird.x > -80));
    for (const bird of birds.current) {
      const place = links.findIndex(({ id }) => id === bird.id);
      if (place < 0) {
        // Celui que l'on retire s'en va vers la gauche, sans se presser.
        if (bird.load > 0.5) strike(bird.u, -90);
        bird.load = 0;
        bird.trip ??= { x: bird.x, y: bird.y, t: 0, long: 9 };
        bird.trip.t += dt / 9;
        bird.way = -1;
        bird.x -= 300 * dt;
        bird.y -= (150 + 50 * Math.sin(time * 5)) * dt;
      } else if (bird.trip) {
        const { trip } = bird;
        trip.t = Math.min(1, trip.t + dt / trip.long);
        bird.load = Math.max(0, bird.load - dt * 6);
        const ease = trip.t * trip.t * (3 - 2 * trip.t);
        bird.x = trip.x + (bird.u * w - trip.x) * ease;
        bird.y = trip.y + (wire(bird.u) - trip.y) * ease - Math.sin(Math.PI * trip.t) * (24 + trip.long * 70);
        if (trip.t === 1) {
          bird.trip = null;
          strike(bird.u, 150);
        }
      } else {
        bird.load = still ? 1 : Math.min(1, bird.load + dt * 5);
        bird.x = bird.u * w;
        bird.y = wire(bird.u);
      }
    }
    c.strokeStyle = c.fillStyle = tone;
    c.lineWidth = large ? 3.5 : 2.5;
    c.lineJoin = "round";
    c.beginPath();
    for (let i = 0; i <= 90; i++) c.lineTo((i / 90) * w, wire(i / 90));
    c.stroke();
    for (const bird of birds.current) {
      const place = links.findIndex(({ id }) => id === bird.id);
      c.save();
      if (bird.trip) {
        const beat = Math.cos(time * 21 + bird.id * 2) * 0.85 + 0.15;
        c.translate(bird.x, bird.y - 46 * size);
        c.scale(bird.way * size * 1.25, size * 1.25);
        c.fill(new Path2D(FLYING));
        c.fill(new Path2D(`M-14 0C-22 ${-20 * beat} -16 ${-42 * beat} 2 ${-52 * beat} 6 ${-32 * beat} 16 ${-14 * beat} 14 0z`));
      } else {
        // De temps en temps, l'un d'eux sautille.
        const hop = still ? 0 : Math.max(0, Math.sin(time * 1.7 + bird.id * 2.4) - 0.965) * 190;
        c.translate(bird.x, bird.y - hop);
        c.scale(bird.way * size, size);
        c.translate(-51, -97);
        c.lineWidth = 4.5;
        c.fill(new Path2D(PERCHED[bird.id % PERCHED.length]));
        c.stroke(new Path2D(FEET));
      }
      c.restore();
      const link = links[place];
      if (!large || !link || bird.trip) continue;
      // L'étiquette pend au fil, une fois court, une fois long, pour ne pas toucher sa voisine.
      const drop = place % 2 ? 62 : 20;
      const text = link.name.length > 19 ? `${link.name.slice(0, 18).trim()}…` : link.name;
      c.save();
      c.translate(bird.x, bird.y);
      c.rotate((waves.current[1]?.a ?? 0) * 0.012 + Math.sin(time * 0.9 + place) * 0.012);
      c.font = "600 16px 'Instrument Sans Variable', sans-serif";
      const wide = c.measureText(text).width + 28;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-9, 0);
      c.lineTo(-wide * 0.3, drop);
      c.moveTo(9, 0);
      c.lineTo(wide * 0.3, drop);
      c.stroke();
      c.fillStyle = bird.id === picked ? "#14213d" : "#ffffff";
      c.beginPath();
      c.roundRect(-wide / 2, drop, wide, 36, 8);
      c.fill();
      c.fillStyle = bird.id === picked ? "#ffffff" : "#14213d";
      c.textAlign = "center";
      c.fillText(text, 0, drop + 23.5);
      c.restore();
    }
    return true;
  });
  return <div ref={host} aria-hidden className="pointer-events-none absolute inset-0" />;
}
const Finch = ({ kind, className }: { kind: number; className?: string }) => <svg viewBox="-8 -4 118 116" aria-hidden className={className}><path d={PERCHED[kind % PERCHED.length]} fill="currentColor" /><path d={FEET} stroke="currentColor" strokeWidth="5" /></svg>;

/** La page que l'on partage, dans la main de quelqu'un. */
function Phone({ links, picked, hour }: { links: readonly Perched[]; picked: number; hour: number }) {
  const night = isNight(hour);
  return (
    <div className="relative mx-auto h-[36rem] w-72 rounded-[3rem] bg-[#0b1226] p-2.5 shadow-[0_40px_70px_-30px_rgb(20_33_61/0.75)]">
      <div style={{ background: wash(hour), color: night ? "#ffffff" : "#14213d" }} className="flex h-full flex-col overflow-hidden rounded-[2.4rem] px-5 pt-14 pb-5">
        <span aria-hidden className="absolute top-6 left-1/2 h-6 w-20 -translate-x-1/2 rounded-full bg-[#0b1226]" />
        <span className={join("mx-auto flex size-20 items-end justify-center rounded-full", night ? "bg-[#ffffff]/15" : "bg-[#ffffff]/60")}><Finch kind={1} className="mb-2.5 size-14" /></span>
        <h2 className="mt-3 text-center text-[1.375rem] leading-tight font-semibold tracking-[-0.03em]">Lou Kermadec</h2>
        <p className="text-center text-[0.9375rem]">Chansons de bord de mer</p>
        <ul aria-live="polite" aria-label="La page à partager" className="mt-5 grid gap-2">
          {links.map(({ id, name }) => (
            <li key={id} className={join("flex min-h-11 items-center gap-2 rounded-[14px] px-3 text-[0.9375rem] leading-tight font-semibold text-[#14213d] transition-[background-color,translate] duration-300 motion-reduce:transition-none starting:translate-y-3", id === picked ? "bg-[#ffffff]" : "bg-[#ffffff]/72")}>
              <Finch kind={id} className="size-6 shrink-0" />
              <span className="min-w-0 truncate">{name}</span>
            </li>
          ))}
        </ul>
        <p className="mt-auto text-center text-[0.8125rem]">perchoir.example/lou</p>
      </div>
    </div>
  );
}

const SPARE = ["La boutique", "Mon carnet de bord", "Soutenir le prochain", "Le clip"];
const MOST = 6;
function Morning({ hour, setHour }: { hour: number; setHour: (hour: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<readonly Perched[]>([{ id: 0, name: "Mon dernier disque" }, { id: 1, name: "Les concerts" }, { id: 2, name: "La lettre du mois" }, { id: 3, name: "Me faire signe" }]);
  const [picked, setPicked] = useState(1);
  const [next, setNext] = useState(4);
  const night = isNight(hour);
  const place = links.findIndex(({ id }) => id === picked);
  const add = (name: string) => {
    if (links.length >= MOST) return;
    setLinks([...links, { id: next, name }]);
    setPicked(next);
    setNext(next + 1);
  };
  const move = (way: 1 | -1) => {
    const [mine, other] = [links[place], links[place + way]];
    if (mine && other) setLinks(links.map((link, i) => (i === place ? other : i === place + way ? mine : link)));
  };
  const remove = () => {
    if (links.length < 2) return;
    setLinks(links.filter(({ id }) => id !== picked));
    setPicked((links[place + 1] ?? links[place - 1])?.id ?? 0);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("lien") ?? "").trim();
    add(typed || (SPARE[next % SPARE.length] ?? "Un lien"));
    event.currentTarget.reset();
  };
  useTour(host, [[1700, () => add("La boutique")], [2300, () => move(-1)], [1100, () => move(-1)], [1700, () => setHour(12)], [1900, () => setHour(20)], [2300, () => setHour(21)], [2600, () => setHour(7)]], 0.3);
  const shade = night ? ({ "--ink": "#ffffff", "--tint": "#ffffff", "--on-tint": "#14213d", "--line": "rgb(255 255 255 / 0.55)" } as CSSProperties) : undefined;
  return (
    <section data-part="hero" style={{ color: night ? "#ffffff" : "#14213d" }} className="transition-colors duration-700 motion-reduce:transition-none">
      <div ref={host} id="demo" data-part="demo" className="relative isolate overflow-hidden">
        <Sky hour={hour} />
        <div className="relative lg:min-h-[max(100svh,54rem)]">
          <div className="relative px-5 pt-28 pb-72 sm:px-8 lg:absolute lg:inset-0 lg:px-12 lg:pt-28 lg:pb-0">
            <Wire links={links} picked={picked} hour={hour} />
            <div style={shade} className="relative mx-auto max-w-(--wide)">
              <h1 className="max-w-[8.6em] text-[clamp(3.1rem,14vw,4.75rem)] leading-[0.92] font-semibold tracking-[-0.065em] lg:text-[clamp(4rem,7.2vw,6.75rem)]">Tous vos liens sur le même fil</h1>
              <Lead className="mt-5 max-w-[27em]! text-inherit!">Une seule adresse à donner, et vos liens s’y posent dans l’ordre que vous voulez. Posez un lien, poussez les autres, changez l’heure du ciel.</Lead>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Réserver mon fil</Go><Go kind="bare" href="#portee">Écouter une semaine</Go></p>
            </div>
          </div>
          <div className="relative px-5 pb-8 lg:absolute lg:end-[max(3rem,calc(50vw-39rem))] lg:top-24 lg:px-0 lg:pb-0"><Phone links={links} picked={picked} hour={hour} /></div>
          <div className="relative px-3 pb-3 text-[#14213d] sm:px-8 sm:pb-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:px-12 lg:pb-7">
            <div className="mx-auto grid max-w-(--wide) gap-x-10 gap-y-4 rounded-(--round) bg-(--card) p-4 shadow-[0_24px_50px_-30px_rgb(20_33_61/0.8)] sm:p-5 lg:grid-cols-[1.55fr_1fr] lg:items-end">
              <div>
                <Choice label="Choisir un lien" options={links.map(({ id, name }) => [String(id), name] as const)} value={String(picked)} onChange={(id) => setPicked(Number(id))} />
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                  <Act kind="bare" disabled={place <= 0} onClick={() => move(-1)} className="disabled:opacity-40">Vers la gauche</Act>
                  <Act kind="bare" disabled={place >= links.length - 1} onClick={() => move(1)} className="disabled:opacity-40">Vers la droite</Act>
                  <Act kind="bare" disabled={links.length < 2} onClick={remove} className="disabled:opacity-40">Laisser partir</Act>
                </div>
              </div>
              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-1">
                <form onSubmit={submit} className="flex gap-2">
                  <label className="min-w-0 flex-1"><span className="sr-only">Un lien de plus</span><input name="lien" maxLength={24} autoComplete="off" disabled={links.length >= MOST} placeholder={links.length >= MOST ? "Le fil est plein" : "Un lien de plus"} className={join(RING, "h-11 w-full rounded-(--press) border border-(--soft) bg-transparent px-4 text-[1rem] placeholder:text-(--soft)")} /></label>
                  <Act type="submit" disabled={links.length >= MOST} className="disabled:opacity-40"><Glyph name="plus" />Poser</Act>
                </form>
                <Dial label="L’heure du ciel" shown={`${hour}\u00a0h`} value={hour} min={5} max={23} onChange={setHour} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// --- La portée ---------------------------------------------------------------
/** Une semaine d'exemple, matin et soir : quel lien, et combien de fois on l'a touché. */
const NAMES = ["Me faire signe", "La lettre du mois", "La boutique", "Les concerts", "Mon dernier disque"] as const;
const WEEK: readonly (readonly (readonly [wire: number, taps: number])[])[] = [
  [[0, 14]], [[2, 22], [0, 9]], [[3, 31]], [[4, 48], [2, 12]], [[3, 26]], [[2, 19]], [[1, 16], [3, 11]],
  [[2, 24]], [[4, 37], [1, 8]], [[3, 42]], [[4, 71], [2, 20]], [[4, 88], [0, 13]], [[3, 45], [1, 18]], [[2, 29], [0, 21]],
];
const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
/** Do, mi, sol, la, do : cinq fils qui s'entendent toujours. */
const PITCH = [261.63, 329.63, 392, 440, 523.25];
const hang = (wire: number, x: number) => 392 - wire * 72 + ((x - 600) / 600) ** 2 * -26;
function Stave() {
  const [beat, setBeat] = useState(-1);
  const audio = useRef<AudioContext | null>(null);
  const band = useRef<HTMLDivElement>(null);
  const playing = beat >= 0;
  useEffect(() => {
    // Au téléphone, la semaine dépasse de l'écran : la portée avance avec la musique.
    const { current: strip } = band;
    if (strip && beat >= 0) strip.scrollTo({ left: ((74 + beat * 81) / 1200) * strip.scrollWidth - strip.clientWidth / 2 });
  }, [beat]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setBeat((now) => (now + 1 >= WEEK.length + 3 ? -1 : now + 1)), 340);
    return () => {
      window.clearInterval(timer);
      void audio.current?.close();
      audio.current = null;
    };
  }, [playing]);
  const play = () => {
    if (playing) return setBeat(-1);
    const room = new AudioContext();
    audio.current = room;
    WEEK.forEach((notes, slot) => notes.forEach(([wire, taps]) => {
      const [voice, volume] = [room.createOscillator(), room.createGain()];
      const at = room.currentTime + 0.03 + slot * 0.34;
      voice.type = "triangle";
      voice.frequency.value = PITCH[wire] ?? 440;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.linearRampToValueAtTime(0.05 + taps / 480, at + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0004, at + 0.9);
      voice.connect(volume).connect(room.destination);
      voice.start(at);
      voice.stop(at + 1);
    }));
    setBeat(0);
  };
  return (
    <Part name="extra" id="portee" tone="card">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
        <Title>Une semaine de clics, à l’oreille</Title>
        <Lead>Un fil par lien, deux colonnes par jour, le matin puis le soir. Plus l’oiseau est gros, plus on a touché ce lien. Il ne reste qu’à lire de gauche à droite.</Lead>
      </div>
      <div ref={band} className="mt-10 overflow-x-auto scroll-smooth [scrollbar-width:thin] max-sm:-mx-5 motion-reduce:scroll-auto" tabIndex={0} role="group" aria-label="La semaine sur cinq fils">
        <svg viewBox="0 0 1200 470" aria-hidden className="w-full min-w-[52rem] fill-(--ink) stroke-(--ink)">
          {NAMES.map((name, wire) => <path key={name} d={`M0 ${hang(wire, 0)}Q600 ${hang(wire, 0) + 52} 1200 ${hang(wire, 0)}`} fill="none" strokeWidth="2.5" />)}
          {WEEK.flatMap((notes, slot) => notes.map(([wire, taps]) => {
            const x = 74 + slot * 81;
            const size = 0.34 + Math.sqrt(taps) * 0.075;
            const now = beat === slot;
            return <g key={`${slot}-${wire}`} transform={`translate(${x} ${(hang(wire, x) + (now ? -12 : 0)).toFixed(1)}) scale(${size.toFixed(3)}) translate(-51 -97)`} className={now ? "fill-[#d9480f] stroke-[#d9480f]" : ""}><path d={PERCHED[wire]} stroke="none" /><path d={FEET} strokeWidth="5" /></g>;
          }))}
          {DAYS.map((day, i) => <text key={day} x={114 + i * 162} y="462" textAnchor="middle" stroke="none" fontSize="20">{day}</text>)}
        </svg>
      </div>
      <div className="mt-8 grid items-center gap-x-14 gap-y-6 lg:grid-cols-[auto_1fr]">
        <Act onClick={play} className="min-h-14! px-7! text-[1.0625rem]!"><Glyph name={playing ? "pause" : "play"} />{playing ? "Arrêter" : "Écouter la semaine"}</Act>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-5">
          {[4, 3, 2, 1, 0].map((wire) => <div key={wire}><dt className="leading-tight text-(--soft)">{NAMES[wire]}</dt><dd className="mt-1 text-[1.5rem] font-semibold tabular-nums">{WEEK.flat().reduce((sum, [at, taps]) => sum + (at === wire ? taps : 0), 0)}</dd></div>)}
        </dl>
      </div>
    </Part>
  );
}

/** Une carte postale : un ciel, un fil, et qui s'y trouve. */
const Postcard = ({ hour, flock, away }: { hour: number; flock: readonly (readonly [kind: number, x: number])[]; away?: boolean }) => (
  <svg viewBox="0 0 320 220" aria-hidden style={{ background: wash(hour), color: isNight(hour) ? "#e2e8ff" : "#14213d" }} className="block w-full rounded-[14px]">
    <path d="M-4 158Q160 176 324 152" fill="none" stroke="currentColor" strokeWidth="2.5" />
    {flock.map(([kind, x]) => <g key={x} transform={`translate(${x} 165) scale(.7) translate(-51 -97)`}><path d={PERCHED[kind]} fill="currentColor" /><path d={FEET} stroke="currentColor" strokeWidth="5" /></g>)}
    {away && <g transform="translate(226 74) rotate(-14)" fill="currentColor"><path d={FLYING} /><path d="M-14 0C-22-20-16-42 2-52 6-32 16-14 14 0z" /></g>}
  </svg>
);
const LINKS = [["Le fil", "#demo"], ["La portée", "#portee"], ["Les nids", "#fonctions"], ["Les prix", "#tarifs"], ["Questions", "#questions"]] as const;
const plain = (name: string) => name.toLowerCase().replaceAll("œ", "oe").replaceAll("æ", "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "vous";

export function PerchoirPage() {
  const [hour, setHour] = useState(7);
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <div style={{ color: isNight(hour) ? "#ffffff" : "#14213d" }} className="transition-colors duration-700 motion-reduce:transition-none [&_details[open]>summary]:text-[#14213d]">
        <NavCorner name="Perchoir" mark={<Finch kind={4} className="size-9" />} links={LINKS} act={["Réserver mon fil", "#debut"]} />
      </div>
      <main>
        <Morning hour={hour} setHour={setHour} />
        <Stave />
        {/* La bande du kit s'arrête avant le bord des grands écrans : ici, le fil va jusqu'au bout. */}
        <div className="contents lg:[&_ul]:me-[calc(50%-50vw)] lg:[&_ul]:pe-[calc(50vw-50%)]">
          <Strip
            title="Chaque lien a ses habitudes"
            lead="Certains restent, d’autres passent. Le fil s’en souvient à votre place."
            items={[
              { title: "Celui qui arrive à l’heure", text: "Le lien du concert se pose le jour de l’ouverture des places, à dix heures, sans vous.", figure: <Postcard hour={8} flock={[[0, 74], [2, 150]]} away /> },
              { title: "Celui qui repart", text: "Une offre finit dimanche\u00a0? Son oiseau s’envole à minuit, et personne ne tombe sur une page vide.", figure: <Postcard hour={23} flock={[[4, 96]]} away /> },
              { title: "Celui qui passe devant", text: "Pour une semaine, un lien prend la première place. Les autres se poussent, puis reviennent.", figure: <Postcard hour={17} flock={[[3, 70], [0, 150], [1, 212], [4, 270]]} /> },
              { title: "Celui qui ne suit personne", text: "On compte les clics, pas les gens. Aucun traceur, donc aucun bandeau à fermer.", figure: <Postcard hour={12} flock={[[1, 160]]} /> },
              { title: "Celui qui parle votre langue", text: "Le nom d’un lien change selon la langue du téléphone. L’adresse, elle, reste la même.", figure: <Postcard hour={20} flock={[[2, 92], [2, 168], [2, 244]]} /> },
            ]}
          />
        </div>
        <ProofVoice
          voice={{ text: "J’avais neuf liens et personne n’en touchait aucun. J’en ai laissé quatre. On dirait que les gens ont enfin trouvé la porte.", who: "Lou Kermadec", role: "chansons de bord de mer" }}
          note="Lou, ses chansons et ses clics sont inventés pour cette page."
          side={<Postcard hour={6} flock={[[0, 62], [1, 128], [2, 196], [4, 258]]} />}
        />
        <PlanLines
          tone="card"
          title="Trois façons de se poser"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Moineau", text: "Six liens, tous les ciels, une adresse courte. Pour toujours.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Hirondelle", text: "Autant de liens qu’il en tient, leurs horaires, et votre propre nom de domaine.", prices: ["4\u00a0€", "40\u00a0€"] },
            { name: "Volée", text: "Dix fils pour un label, un théâtre ou une équipe, avec une seule facture.", prices: ["12\u00a0€", "120\u00a0€"] },
          ]}
          act="Réserver mon fil"
          note="À l’année, deux mois sont offerts. Prix imaginaires, comme le reste de la volière."
        />
        <FaqOpen
          title="On siffle, on répond"
          items={[
            ["Où est-ce que je mets l’adresse\u00a0?", "Partout où l’on ne vous en accorde qu’une\u00a0: sous un profil, au dos d’un disque, à la fin d’un courriel, sur une affiche."],
            ["Et si un lien ne marche plus\u00a0?", "Nous les essayons chaque nuit. Si l’un d’eux ne répond pas deux fois de suite, vous recevez un mot avant vos visiteurs."],
            ["Combien de liens faut-il\u00a0?", "Moins que vous ne pensez. Au-delà de six, on lit le premier, le dernier, et l’on repart."],
            ["Puis-je emporter ma page\u00a0?", "Oui. Un fichier HTML, sans rien d’autre à charger, que vous posez où vous voulez."],
          ]}
        />
        <EndField tone="card" title="Quel nom sur le fil&nbsp;?" lead="Court, si possible. On le lira sur un téléphone, au soleil." label="Votre nom" hint="Lou Kermadec" act="Réserver mon fil" done={(name) => `perchoir.example/${plain(name)} serait à vous, si Perchoir existait. Rien n’a été envoyé.`} />
      </main>
      <FootGiant name="Perchoir" letter={0.47} links={LINKS} note="Perchoir est imaginaire, comme Lou, ses liens et ses prix. Le ciel suit vraiment l’heure que vous réglez, le fil vibre comme une corde, et la mélodie est jouée à partir des clics d’exemple." />
    </div>
  );
}
