"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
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

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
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

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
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
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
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

/** Monte une scène 2D dans `host`, qui doit être positionné. */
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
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
