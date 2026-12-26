"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Choice, Dial, Go, Lead, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useDrawing, useGlide, useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#e6f3f1",
  card: "#f7fdfc",
  ink: "#0d2326",
  soft: "#41595c",
  line: "#bcd6d3",
  tint: "#0d2326",
  onTint: "#ffffff",
  display: "'Unbounded Variable', Unbounded, sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 28,
  press: 999,
  weight: 500,
  track: -0.05,
  lead: 1.06,
  size: 3,
};

/**
 * Une spirale de même pente partout, que l'on suit en marchant le long du regard.
 * La matière est une section posée sur la courbe, aussi grande que la courbe est loin de son œil : c'est ainsi que pousse une coquille.
 */
const SCENE = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform vec3 uAt;
uniform vec4 uForm, uPose, uSkin;
uniform float uTime, uGrow, uLamp;
out vec4 color;
const float PI = 3.14159265, TAU = 6.2831853;
float slab(vec3 p, float rho, float phi) {
  float r = exp(uGrow * (phi - PI));
  vec2 q = abs(vec2((rho - r) * .985, p.z - uForm.w * (1. - r))) - uForm.xy * r;
  // Près du bout, l'épaisseur cesse de croître : le tube et sa calotte se rejoignent sans pli.
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uForm.z * exp(uGrow * (phi - PI - .5 * exp(2. * (phi - PI))));
}
float map(vec3 p) {
  float rho = max(length(p.xy), .002), th = atan(p.y, p.x);
  float n = floor((log(rho) / uGrow + PI - th) / TAU);
  float d = min(slab(p, rho, th + TAU * min(n, 0.)), slab(p, rho, th + TAU * min(n + 1., 0.)));
  // Le bout extérieur : fermé net, ou prolongé d'une tige.
  vec2 way = normalize(vec2(-uGrow, -1.)), e = p.xy + vec2(1., 0.);
  float far = dot(e, way);
  vec2 q = abs(vec2(e.x * way.y - e.y * way.x, p.z)) - uForm.xy;
  d = min(d, length(vec3(max(q, 0.), far - clamp(far, 0., uPose.z))) - uForm.z * exp(-.5 * uGrow));
  return min(d, length(p - vec3(0., 0., uForm.w)) - uPose.w);
}
// Un film mince : chaque couleur revient plus ou moins fort selon l'épaisseur traversée.
vec3 film(float c, float nm) {
  vec3 s = sin(TAU * 1.33 * nm * sqrt(1. - (1. - c * c) / 1.77) / vec3(640., 540., 450.));
  return s * s;
}
vec3 room(vec3 d, vec3 lamp) {
  vec3 c = mix(vec3(.13, .26, .29), vec3(.86, .96, .95), smoothstep(-.32, .32, d.y));
  c += 1.7 * smoothstep(.84, .9, dot(d, lamp));
  float side = dot(d, normalize(cross(lamp, vec3(0., 1., 0.))));
  return c + .9 * smoothstep(.13, .09, abs(side - .6)) * smoothstep(.95, .6, abs(d.y));
}
float shadow(vec3 o, vec3 d, float t, float end) {
  float k = 1.;
  for (int i = 0; i < 26; i++) {
    float h = map(o + d * t);
    k = min(k, .5 + .5 * h / (.085 * t + .014));
    if (k < 0. || t > end) break;
    t += clamp(h * .8, .035, .3);
  }
  k = max(k, 0.);
  return k * k * (3. - 2. * k);
}
mat3 M;
vec3 lamp, l;
// La matière, au point p, vue le long de d, devant un fond.
vec3 matter(vec3 p, vec3 d, vec3 back, float end) {
  vec2 e = vec2(.0014, -.0014);
  vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
  float occ = (.05 - map(p + n * .05)) + (.14 - map(p + n * .14)) * .55 + (.32 - map(p + n * .32)) * .3;
  float ao = clamp(1. - 1.9 * occ, .1, 1.), ndv = max(-dot(n, d), 0.), fres = pow(1. - ndv, 5.);
  float key = max(dot(n, l), 0.) * shadow(p + n * .014, l, .04, 2.6);
  vec3 sky = mix(vec3(.62, .74, .8), vec3(1.04, 1.02, .98), (n * M).y * .5 + .5) * pow(vec3(ao), vec3(.75, .62, .5));
  vec3 mirror = room(reflect(d, n) * M, lamp) * mix(.35, 1., ao);
  float along = log(length(p.xy) + .03) / uGrow;
  vec3 f = film(ndv, 340. + 105. * sin(along * .5 + p.z * 2. + 1.3) + 40. * sin(p.x * 2.6 - p.y * 2.1));
  vec3 m = uSkin.x * (mix(vec3(1., .985, .97), .34 + .9 * f, .52) * (sky * .72 + key * .5) + f * .07 + mirror * (.06 + .55 * fres));
  m += uSkin.y * mirror * mix(vec3(.98, 1., 1.), .55 + .62 * f, .4);
  m += uSkin.w * (vec3(.96, .44, .31) * (sky * .66 + key * .7) + mirror * .04);
  if (uSkin.z > .01) {
    // Le verre se traverse : on compte la matière et les parois rencontrées.
    float deep = 0., rim = 0., s = 0.;
    for (int i = 0; i < 64; i++) {
      float h = map(p + d * s), hop = max(abs(h) * .9, .016);
      if (h < 0.) deep += hop;
      rim += hop * smoothstep(.022, 0., abs(h));
      s += hop;
      if (s > end) break;
    }
    m += uSkin.z * (back * exp(-deep * vec3(1.5, .42, .4)) * (1. - min(rim * 1.5, .5)) + mirror * (.05 + fres) + f * min(rim, .5) * .9);
  }
  return m * (1. + m * .12) / (1. + m * .22);
}
void main() {
  vec2 uv = (2. * gl_FragCoord.xy - uRes) / uRes.y;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5);
  float yaw = uPose.x + sin(uTime * .35) * .13 + (uPointer.x - .5) * .35, tilt = uPose.y - (uPointer.y - .5) * .25;
  float cy = cos(yaw), sy = sin(yaw), cx = cos(tilt), sx = sin(tilt);
  M = mat3(cy, 0., sy, 0., 1., 0., -sy, 0., cy) * mat3(1., 0., 0., 0., cx, -sx, 0., sx, cx);
  lamp = normalize(vec3(sin(uLamp), .72, cos(uLamp) * .8 + .2));
  l = M * lamp;
  vec3 eye = vec3(0., 0., 5.4), ray = normalize(vec3((uv - uAt.xy) / uAt.z, -3.3));

  // Le mur, l'ombre portée, et l'arc de couleurs que l'objet y renvoie.
  vec3 w = eye + ray * (7. / -ray.z);
  float edge = smoothstep(-1., -.72, uv.y);
  float halo = exp(-dot(w.xy, w.xy) * .17) * edge;
  vec3 wall = vec3(.902, .953, .945);
  wall *= mix(vec3(1.), .9 + .16 * film(1., 190. + 150. * length(w.xy + lamp.xy * 1.6)), halo * .85);
  float size = 1.72 + uPose.z, b = dot(M * w, l), q = b * b - dot(w, w) + size * size;
  float lit = q > 0. ? shadow(M * w, l, max(.05, -b - sqrt(q)) + grain * .05, -b + sqrt(q)) : 1.;
  wall *= mix(mix(vec3(.66, .79, .83), .74 + .34 * film(1., 420. + 60. * w.x), uSkin.z * .8), vec3(1.), mix(1., lit, edge));
  vec3 c = wall;

  vec3 o = M * eye, d = M * ray;
  b = dot(o, d); q = b * b - dot(o, o) + size * size;
  if (q > 0.) {
    // Un bord frôlé puis dépassé couvre une part du pixel : on le garde pour l'adoucir devant ce qui vient après.
    float t = -b - sqrt(q), end = -b + sqrt(q), px = 2. / (uRes.y * 3.3 * uAt.z), last = 1e3, rim = 0., part = 0.;
    bool hit = false;
    for (int i = 0; i < 110; i++) {
      float h = map(o + d * t);
      if (h < px * t * .25) { hit = true; break; }
      if (h > last && last < px * t && 1. - last / (px * t) > part) { part = 1. - last / (px * t); rim = t - last * .88; }
      last = h;
      t += h * .88;
      if (t > end) break;
    }
    if (hit) c = matter(o + d * t, d, wall, end - t);
    if (part > 0.) c = mix(c, matter(o + d * rim, d, c, end - rim), part);
  }
  color = vec4(c + (grain - .5) / 255., 1.);
}`;

const SHAPES = [["shell", "Coquille"], ["ribbon", "Ruban"], ["crook", "Crosse"]] as const;
const SKINS = [["pearl", "Nacre"], ["mercury", "Mercure"], ["glass", "Verre"], ["clay", "Argile"]] as const;
const RAD = Math.PI / 180;
/** Ce qu'un tour complet fait à la taille : l'exponentielle de la pente, sur deux pi. */
const swell = (grow: number) => Math.exp((grow / 1000) * Math.PI * 2);

/** Le plateau : la volute se prend à la souris, au doigt ou aux flèches. */
function Turntable({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const grip = useRef<{ x: number; y: number; yaw: number; tilt: number; speed: number } | null>(null);
  const [shape, setShape] = useState<(typeof SHAPES)[number][0]>("shell");
  const [skin, setSkin] = useState<(typeof SKINS)[number][0]>("pearl");
  const [lamp, setLamp] = useState(-38);
  const [grow, setGrow] = useState(120);
  const [yaw, setYaw] = useState(-32);
  const [tilt, setTilt] = useState(14);
  const [held, setHeld] = useState(false);
  const shell = useGlide(shape === "shell" ? 1 : 0, 1200);
  const crook = useGlide(shape === "crook" ? 1 : 0, 1200);
  const skins = [useGlide(skin === "pearl" ? 1 : 0, 900), useGlide(skin === "mercury" ? 1 : 0, 900), useGlide(skin === "glass" ? 1 : 0, 900), useGlide(skin === "clay" ? 1 : 0, 900)] as const;
  const pace = useGlide(grow, 500);
  const light = useGlide(lamp, 700);
  const spin = useGlide(yaw, held ? 1 : 1500);
  const lean = useGlide(tilt, held ? 1 : 900);
  useShader(scene, SCENE, ({ gl, uniform, width, height }) => {
    const ribbon = 1 - shell - crook;
    const room = width / height;
    // La coquille se touche d'un tour à l'autre : le rayon du tube vient de la croissance.
    const tube = (swell(pace) - 1) / (swell(pace) + 1);
    gl.uniform4f(uniform("uForm"), 0.016 * ribbon, 0.56 * ribbon, 0.018 * ribbon + tube * shell + 0.13 * crook, 0.34 * ribbon + 0.62 * shell);
    gl.uniform4f(uniform("uPose"), spin * RAD, lean * RAD, 2.6 * crook, 0.12 * ribbon + 0.05 * shell + 0.2 * crook);
    gl.uniform4f(uniform("uSkin"), ...skins);
    gl.uniform1f(uniform("uGrow"), pace / 1000);
    gl.uniform1f(uniform("uLamp"), light * RAD);
    // Dès que le texte se met à gauche, la volute passe à droite.
    if (innerWidth >= 1024) gl.uniform3f(uniform("uAt"), room * 0.45, 0.14, Math.min(1.02, room * 0.64));
    else gl.uniform3f(uniform("uAt"), 0, 0, Math.min(1, room * 1.08));
  }, 1.25);
  useTour(host, [
    [2200, () => setShape("ribbon")],
    [2300, () => { setSkin("mercury"); setYaw(24); }],
    [1700, () => setLamp(52)],
    [2000, () => { setShape("crook"); setSkin("clay"); }],
    [2400, () => { setShape("shell"); setSkin("glass"); }],
    [2600, () => { setSkin("pearl"); setYaw(-392); setLamp(-38); }],
  ], 0.3);
  const press = (event: KeyboardEvent) => {
    const way = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[event.key];
    if (!way) return;
    event.preventDefault();
    setYaw(yaw + (way[0] ?? 0));
    setTilt(Math.max(-60, Math.min(60, tilt - (way[1] ?? 0))));
  };
  const pull = (event: PointerEvent) => {
    const from = grip.current;
    if (!from) return;
    const next = from.yaw + (event.clientX - from.x) * 0.45;
    from.speed = from.speed * 0.6 + (next - yaw) * 0.4;
    setYaw(next);
    setTilt(Math.max(-60, Math.min(60, from.tilt + (event.clientY - from.y) * 0.3)));
  };
  const drop = () => {
    // Lâchée en route, elle finit son élan.
    if (grip.current) setYaw(yaw + grip.current.speed * 14);
    grip.current = null;
    setHeld(false);
  };
  return (
    <div ref={host} data-part="demo" id="demo" className="relative isolate -mt-20 flex flex-col pt-20 lg:min-h-[max(50rem,100svh)]">
      <div
        ref={scene}
        role="slider"
        tabIndex={0}
        aria-label="Tourner la volute"
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={Math.round((((yaw + 180) % 360) + 360) % 360) - 180}
        aria-valuetext={`${Math.round(((yaw % 360) + 360) % 360)} degrés`}
        onKeyDown={press}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          grip.current = { x: event.clientX, y: event.clientY, yaw: spin, tilt: lean, speed: 0 };
          // Le but rejoint ce que l'on voit : saisie en plein élan, la volute ne saute pas.
          setYaw(spin);
          setTilt(lean);
          setHeld(true);
        }}
        onPointerMove={pull}
        onPointerUp={drop}
        onPointerCancel={drop}
        className="absolute inset-0 -z-10 cursor-grab touch-pan-y focus-visible:outline-3 focus-visible:-outline-offset-6 focus-visible:outline-(--ink) active:cursor-grabbing max-lg:h-[30rem]"
      />
      <div className="pointer-events-none mx-auto flex w-full max-w-(--wide) flex-1 items-center px-5 max-lg:pt-[24.5rem] sm:px-8 xl:px-0">
        <div className="pointer-events-auto max-w-[37rem] lg:max-w-[45%]">{children}</div>
      </div>
      <div className="mx-auto w-full max-w-(--wide) px-5 pt-8 pb-6 sm:px-8 xl:px-0">
        <div className="grid items-end gap-x-9 gap-y-3 rounded-(--round) border border-(--line) bg-(--card) p-5 sm:p-6 md:grid-cols-[4fr_5fr] lg:grid-cols-2 xl:grid-cols-[auto_auto_1fr_1fr]">
          <div><p aria-hidden className="mb-2 text-[0.9375rem]">Forme</p><Choice label="Forme" options={SHAPES} value={shape} onChange={setShape} /></div>
          <div><p aria-hidden className="mb-2 text-[0.9375rem]">Matière</p><Choice label="Matière" options={SKINS} value={skin} onChange={setSkin} /></div>
          <Dial label="Lumière" shown={lamp === 0 ? "De face" : `${Math.abs(lamp)}° à ${lamp < 0 ? "gauche" : "droite"}`} value={lamp} min={-80} max={80} step={2} onChange={setLamp} />
          <Dial label="Taille à chaque tour" shown={`× ${swell(grow).toFixed(1).replace(".", ",")}`} value={grow} min={75} max={240} step={5} onChange={setGrow} />
        </div>
      </div>
    </div>
  );
}

/** Les trois réponses de l'œil à une longueur d'onde, approchées par des cloches. */
const seen = (nm: number) => {
  const bell = (at: number, wide: number) => Math.exp(-0.5 * (at / wide) ** 2);
  const green = 1.014 * bell(Math.log(nm / 556.3), 0.075);
  return [1.065 * bell(nm - 595.8, 33.33) + 0.366 * bell(nm - 446.8, 19.44), green, 1.839 * bell(Math.log(nm / 449.8), 0.051)] as const;
};
/** Ce que renvoie un film d'eau de cette épaisseur : on additionne toutes les longueurs d'onde, une par une, puis on adoucit comme le fait un ciel blanc. */
const soap = (thick: number) => {
  const sum = [0, 0, 0];
  const white = [0, 0, 0];
  for (let nm = 380; nm <= 780; nm += 10) {
    const [x, y, z] = seen(nm);
    const back = Math.sin((2 * Math.PI * 1.33 * thick) / nm) ** 2;
    [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z].forEach((part, i) => {
      sum[i] = (sum[i] ?? 0) + part * back;
      white[i] = (white[i] ?? 0) + part;
    });
  }
  const pure = sum.map((part, i) => Math.max(0, Math.min(1, part / (white[i] ?? 1))) ** 0.36);
  const grey = pure.reduce((all, part) => all + part / 3, 0);
  return pure.map((part) => Math.round(255 * (grey * 0.42 + part * 0.58)));
};
const NM = 6;
const FILM = Array.from({ length: 220 }, (_, i) => soap(i * NM));
const shine = (thick: number) => `rgb(${FILM[Math.round(thick / NM)]?.join(" ")})`;

/** Le film, en grand. Il coule : mince en haut, épais en bas, et l'épaisseur fait la couleur. */
function Bubble() {
  const host = useRef<HTMLDivElement>(null);
  const [thick, setThick] = useState(360);
  /** Les remous du film, calculés une fois par taille : le curseur ne change que l'épaisseur. */
  const swirl = useRef<{ w: number; h: number; at: Float32Array } | null>(null);
  useDrawing(host, (c, { width, height }) => {
    const [w, h] = [Math.max(2, Math.round(width / 4)), Math.max(2, Math.round(height / 4))];
    if (swirl.current?.w !== w || swirl.current.h !== h)
      swirl.current = { w, h, at: Float32Array.from({ length: w * h }, (_, i) => {
        const y = Math.floor(i / w) / h;
        let [u, v] = [((i % w) / h) * 1.7, y * 2.1];
        for (let k = 1; k < 5; k++) [u, v] = [u + 0.5 * Math.sin(1.6 * v + k * 1.9), v + 0.4 * Math.sin(1.8 * u + k * 2.7)];
        return 0.4 + y * 0.66 + 0.28 * Math.sin(u * 1.1 + v * 1.6);
      }) };
    const small = document.createElement("canvas");
    [small.width, small.height] = [w, h];
    const pen = small.getContext("2d");
    if (!pen) return false;
    const image = pen.createImageData(w, h);
    swirl.current.at.forEach((part, i) => {
      const at = Math.max(0, Math.min(FILM.length - 2, (thick * part) / NM));
      const [low, high] = [FILM[Math.floor(at)], FILM[Math.floor(at) + 1]];
      for (let k = 0; k < 3; k++) image.data[i * 4 + k] = (low?.[k] ?? 0) + ((high?.[k] ?? 0) - (low?.[k] ?? 0)) * (at % 1);
      image.data[i * 4 + 3] = 255;
    });
    pen.putImageData(image, 0, 0);
    c.imageSmoothingQuality = "high";
    c.drawImage(small, 0, 0, width, height);
    return false;
  });
  return (
    <section data-part="extra" className="relative isolate overflow-hidden px-5 py-(--air) sm:px-8 lg:px-12">
      <div ref={host} aria-hidden className="absolute inset-0 -z-10 bg-(--ink)" />
      <div className="mx-auto max-w-(--wide)">
        <div className="max-w-xl rounded-(--round) bg-(--card) p-7 sm:p-10 lg:my-10">
          <Title>La couleur d’une bulle est une épaisseur</Title>
          <Lead className="mt-5">Il n’y a aucun pigment dans la nacre ni dans le savon. La lumière rebondit sur les deux faces d’un film, et les deux retours s’ajoutent ou s’effacent. Volute calcule cela, couleur par couleur.</Lead>
          <Dial className="mt-7" label="Épaisseur du film" shown={`${thick}\u00a0nm`} value={thick} min={12} max={720} step={6} onChange={setThick} />
          <div aria-hidden className="relative mx-2.5 mt-1 h-11 rounded-[8px]" style={{ background: `linear-gradient(90deg, ${Array.from({ length: 60 }, (_, i) => shine(12 + i * 12)).join(",")})` }}>
            <span className="absolute -top-1.5 -bottom-1.5 w-1 -translate-x-1/2 rounded-full bg-(--ink) ring-2 ring-(--card)" style={{ left: `${((thick - 12) / 708) * 100}%` }} />
          </div>
          <p aria-live="polite" className="mt-5 leading-relaxed">{thick < 40 ? "Si mince qu’il ne renvoie presque plus rien\u00a0: une bulle passe au noir juste avant d’éclater." : `Il en faudrait ${Math.round(70000 / thick).toLocaleString("fr-FR")} pour faire un cheveu de 70 microns.`}</p>
        </div>
      </div>
    </section>
  );
}

/** La même courbe, à plat, en tracé. */
const curl = (grow: number, turns: number, size: number) =>
  Array.from({ length: Math.round(turns * 40) + 1 }, (_, i) => {
    const a = Math.PI - (i / 40) * Math.PI * 2;
    const r = size * Math.exp(grow * (a - Math.PI));
    return `${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(-r * Math.sin(a)).toFixed(1)}`;
  }).join("");
const Card = ({ children, box = "-130 -90 260 180" }: { children: ReactNode; box?: string }) => <svg viewBox={box} aria-hidden className="h-52 w-full rounded-[18px] bg-(--paper) fill-none stroke-(--ink) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;
/** Quatorze copies décalées d'un trait : il prend de l'épaisseur. */
const Relief = ({ d, wide = 7 }: { d: string; wide?: number }) => <>{Array.from({ length: 14 }, (_, i) => <path key={i} d={d} transform={`translate(${12 - i} ${12 - i})`} strokeWidth={wide} stroke={i === 13 ? "#fff" : shine(214 + i * 9)} />)}</>;

export function VolutePage() {
  const mark = <svg viewBox="-12 -12 24 24" aria-hidden className="size-8 fill-none stroke-(--ink) stroke-[2.6] [stroke-linecap:round]"><path d={curl(0.16, 1.9, 10)} /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Volute" mark={mark} links={[["La scène", "#demo"], ["L’atelier", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Modeler", "#debut"]} />
      <main>
        <section data-part="hero">
          <Turntable>
            <h1 className="font-(family-name:--display) text-[clamp(2.5rem,5.9vw,5.25rem)] leading-[1.02] font-(--title-weight) tracking-[-0.06em]">Faites le tour de vos idées</h1>
            <Lead className="mt-7 max-w-[28em]!">Volute met la 3D dans une page comme on y met une image. On modèle, on éclaire, on publie, et vos visiteurs la font tourner.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Modeler une première forme</Go><Go kind="bare" href="#fonctions">Visiter l’atelier</Go></p>
          </Turntable>
        </section>
        <Strip
          title="Un atelier, sans la poussière"
          lead="Pas de menus en cascade. Une courbe, une matière, une lampe, et ce que l’on voit est ce que l’on publie."
          items={[
            { title: "Un trait prend du volume", text: "On dessine la courbe à plat. En tirant dessus, elle gagne une épaisseur, puis une ombre.", figure: <Card><Relief d={curl(0.135, 2.4, 74)} /></Card> },
            { title: "La lampe se tient à la main", text: "On l’attrape, on la promène. L’ombre suit, et la matière dit tout de suite si elle ment.", figure: <Card><circle r="46" cx="14" cy="16" fill="url(#volute-boule)" /><ellipse cx="36" cy="66" rx="52" ry="7" className="fill-(--ink) stroke-none opacity-15" /><path d="M-96-42A112 112 0 01-14-86" strokeDasharray="1 8" /><circle cx="-78" cy="-58" r="13" className="fill-(--card)" /><path d="M-58-38l22 24M-50-52l30 18M-72-34l10 28" /><defs><radialGradient id="volute-boule" cx="0.28" cy="0.22" r="0.95"><stop stopColor="#fff" /><stop offset="0.35" stopColor={shine(252)} /><stop offset="0.65" stopColor={shine(330)} /><stop offset="1" stopColor={shine(402)} /></radialGradient></defs></Card> },
            { title: "Une scène, c’est du texte", text: `Aucun fichier à attendre\u00a0: celle qui tourne en haut de la page tient en ${(SCENE.length / 1000).toFixed(1).replace(".", ",")}\u00a0Ko.`, figure: <pre aria-hidden className="h-52 overflow-hidden rounded-[18px] bg-(--ink) p-5 font-['Commit_Mono',ui-monospace,monospace] text-[0.75rem] leading-relaxed text-(--paper)">{SCENE.slice(SCENE.indexOf("float slab"), SCENE.indexOf("// Le bout"))}</pre> },
            { title: "On tourne autour à plusieurs", text: "Chacun voit d’où les autres regardent. Plus de «\u00a0à gauche, non, l’autre gauche\u00a0».", figure: <Card><path d={curl(0.16, 1.8, 30)} strokeWidth="5" />{([[-88, -44, 27, "Ada"], [86, -30, 160, "Milo"], [-52, 62, -48, "Rose"]] as const).map(([x, y, a, who], i) => <g key={who} transform={`translate(${x} ${y})`}><path d="M0 0L44-17V17z" transform={`rotate(${a})`} fill={shine(246 + i * 66)} className="stroke-none opacity-60" /><circle r="9" fill={shine(246 + i * 66)} /><text y="-15" textAnchor="middle" className="fill-(--ink) stroke-none text-[12px] font-semibold">{who}</text></g>)}</Card> },
            { title: "Elle sait rester immobile", text: "Chez qui a coupé les animations, la forme est posée et ne bouge que si on la prend.", figure: <Card><path d="M-54 78l8-34h92l8 34zM-58 44h116v-9H-58z" className="fill-(--card)" /><g transform="translate(-4 -22) scale(0.72)"><Relief d={curl(0.16, 2, 66)} wide={9} /></g></Card> },
          ]}
        />
        <Bubble />
        <ProofVoice
          voice={{ text: "«\u00a0J’ai envoyé un lien au lieu d’un plan. Ma cliente a tourné la poignée pendant dix minutes, puis elle a commandé la porte.\u00a0»", who: "Solveig Prigent", role: "ferronnière, Atelier Contrepoids" }}
          note="Témoignage d’exemple&nbsp;: ni l’atelier ni la porte n’existent."
          side={<svg viewBox="-120 -130 240 260" aria-hidden className="mx-auto w-full max-w-80 fill-none [stroke-linecap:round]"><rect x="-56" y="-124" width="112" height="248" rx="14" fill="#cfe4e1" /><circle cy="-100" r="6" fill="#8fb0ae" /><circle cy="100" r="6" fill="#8fb0ae" /><g transform="translate(18 6)"><Relief d={curl(0.17, 2.1, 84)} wide={11} /></g></svg>}
        />
        <PlanSingle
          tone="tint"
          title="Un seul prix"
          price="18&nbsp;€"
          per="par mois, pour chaque personne qui modèle"
          lead="Regarder, tourner, commenter ne coûte rien, à personne. On paie quand on met les mains dedans."
          points={["Autant de scènes que d’idées", "Image, vidéo ou code, au choix", "Un an d’historique, forme par forme"]}
          act="Essayer un mois"
          note="Ce que vous modelez pendant l’essai reste à vous, même si vous partez."
        />
        <FaqStack
          title="On peut toucher&nbsp;?"
          items={[
            ["Faut-il une machine de course\u00a0?", "Non. Quand l’ordinateur peine, la scène baisse d’elle-même sa finesse, jusqu’à la moitié s’il le faut, et continue de tourner. Celle du haut de la page le fait aussi."],
            ["Et si la 3D me donne le tournis\u00a0?", "Le réglage «\u00a0mouvement réduit\u00a0» de votre appareil est écouté. La volute se pose, et ne tourne que sous votre main."],
            ["Puis-je apporter un modèle déjà fait\u00a0?", "Oui, en glTF ou en OBJ. Les matières sont traduites, et vos objets gardent leurs noms, même «\u00a0Cube 14\u00a0»."],
            ["Que voit un vieux navigateur\u00a0?", "La dernière image enregistrée, à la même place et à la même taille. Personne ne tombe sur un carré gris."],
          ]}
        />
        <EndPoster title="À vous de tourner" act={["Modeler une forme", "#haut"]} art={<svg viewBox="-110 -110 220 220" aria-hidden className="pointer-events-none absolute -end-28 top-[30%] w-[31rem] fill-none [stroke-linecap:round] max-lg:hidden"><Relief d={curl(0.135, 2.6, 92)} wide={6} /></svg>} />
      </main>
      <FootLine name="Volute" mark={mark} links={[["La scène", "#demo"], ["L’atelier", "#fonctions"], ["Tarif", "#tarifs"]]} note="Page de démonstration. Volute, l’Atelier Contrepoids et le tarif sont imaginaires. La spirale est de la même famille que celle des coquilles, et les couleurs du film viennent d’un vrai calcul d’interférences." />
    </div>
  );
}
