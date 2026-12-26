"use client";

import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/albert-sans/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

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

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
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

/** Le nom au centre, comme sur une devanture : les liens se partagent les deux côtés. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Principale" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** Une seule ligne. */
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

/** Une question, et sa réponse. */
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

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un seul prix, dit en grand. Rien à comparer. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
      </div>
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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
