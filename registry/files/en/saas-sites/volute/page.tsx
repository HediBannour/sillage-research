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
 * A spiral with the same slope everywhere, followed by marching along the line of sight.
 * The material is a section laid on the curve, as large as the curve is far from its eye: that is how a shell grows.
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
  // Near the tip, the thickness stops growing: the tube and its cap meet without a crease.
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uForm.z * exp(uGrow * (phi - PI - .5 * exp(2. * (phi - PI))));
}
float map(vec3 p) {
  float rho = max(length(p.xy), .002), th = atan(p.y, p.x);
  float n = floor((log(rho) / uGrow + PI - th) / TAU);
  float d = min(slab(p, rho, th + TAU * min(n, 0.)), slab(p, rho, th + TAU * min(n + 1., 0.)));
  // The outer end: closed flush, or drawn out into a stem.
  vec2 way = normalize(vec2(-uGrow, -1.)), e = p.xy + vec2(1., 0.);
  float far = dot(e, way);
  vec2 q = abs(vec2(e.x * way.y - e.y * way.x, p.z)) - uForm.xy;
  d = min(d, length(vec3(max(q, 0.), far - clamp(far, 0., uPose.z))) - uForm.z * exp(-.5 * uGrow));
  return min(d, length(p - vec3(0., 0., uForm.w)) - uPose.w);
}
// A thin film: each color comes back more or less strongly depending on the thickness it crossed.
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
// The material, at point p, seen along d, in front of a background.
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
    // Glass lets you through: we count the matter and the walls met on the way.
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

  // The wall, the cast shadow and the arc of colors the object throws back onto it.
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
    // An edge grazed then passed covers part of the pixel: we keep it, to soften it against what comes behind.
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

const SHAPES = [["shell", "Shell"], ["ribbon", "Ribbon"], ["crook", "Fiddlehead"]] as const;
const SKINS = [["pearl", "Nacre"], ["mercury", "Mercury"], ["glass", "Glass"], ["clay", "Clay"]] as const;
const RAD = Math.PI / 180;
/** What one full turn does to the size: the exponential of the slope times two pi. */
const swell = (grow: number) => Math.exp((grow / 1000) * Math.PI * 2);

/** The turntable: the volute can be taken by mouse, by finger or with the arrow keys. */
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
    // The shell touches itself from one turn to the next: the tube's radius comes from the growth.
    const tube = (swell(pace) - 1) / (swell(pace) + 1);
    gl.uniform4f(uniform("uForm"), 0.016 * ribbon, 0.56 * ribbon, 0.018 * ribbon + tube * shell + 0.13 * crook, 0.34 * ribbon + 0.62 * shell);
    gl.uniform4f(uniform("uPose"), spin * RAD, lean * RAD, 2.6 * crook, 0.12 * ribbon + 0.05 * shell + 0.2 * crook);
    gl.uniform4f(uniform("uSkin"), ...skins);
    gl.uniform1f(uniform("uGrow"), pace / 1000);
    gl.uniform1f(uniform("uLamp"), light * RAD);
    // As soon as the text moves to the left, the volute moves to the right.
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
    // Let go mid-move, it finishes its swing.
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
        aria-label="Turn the volute"
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={Math.round((((yaw + 180) % 360) + 360) % 360) - 180}
        aria-valuetext={`${Math.round(((yaw % 360) + 360) % 360)} degrees`}
        onKeyDown={press}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          grip.current = { x: event.clientX, y: event.clientY, yaw: spin, tilt: lean, speed: 0 };
          // The target catches up with what is on screen: grabbed mid-spin, the volute does not jump.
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
          <div><p aria-hidden className="mb-2 text-[0.9375rem]">Shape</p><Choice label="Shape" options={SHAPES} value={shape} onChange={setShape} /></div>
          <div><p aria-hidden className="mb-2 text-[0.9375rem]">Material</p><Choice label="Material" options={SKINS} value={skin} onChange={setSkin} /></div>
          <Dial label="Light" shown={lamp === 0 ? "Head-on" : `${Math.abs(lamp)}° to the ${lamp < 0 ? "left" : "right"}`} value={lamp} min={-80} max={80} step={2} onChange={setLamp} />
          <Dial label="Growth per turn" shown={`× ${swell(grow).toFixed(1)}`} value={grow} min={75} max={240} step={5} onChange={setGrow} />
        </div>
      </div>
    </div>
  );
}

/** The eye's three responses to a wavelength, approximated by bell curves. */
const seen = (nm: number) => {
  const bell = (at: number, wide: number) => Math.exp(-0.5 * (at / wide) ** 2);
  const green = 1.014 * bell(Math.log(nm / 556.3), 0.075);
  return [1.065 * bell(nm - 595.8, 33.33) + 0.366 * bell(nm - 446.8, 19.44), green, 1.839 * bell(Math.log(nm / 449.8), 0.051)] as const;
};
/** What a film of water this thick sends back: we add up every wavelength, one by one, then soften it the way a white sky does. */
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

/** The film, up close. It flows: thin at the top, thick at the bottom, and thickness makes the color. */
function Bubble() {
  const host = useRef<HTMLDivElement>(null);
  const [thick, setThick] = useState(360);
  /** The swirls of the film, computed once per size: the slider only changes the thickness. */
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
          <Title>The color of a bubble is a thickness</Title>
          <Lead className="mt-5">There is no pigment in nacre, nor in soap. Light bounces off both faces of a film, and the two reflections add up or cancel out. Volute works that out, color by color.</Lead>
          <Dial className="mt-7" label="Film thickness" shown={`${thick}\u00a0nm`} value={thick} min={12} max={720} step={6} onChange={setThick} />
          <div aria-hidden className="relative mx-2.5 mt-1 h-11 rounded-[8px]" style={{ background: `linear-gradient(90deg, ${Array.from({ length: 60 }, (_, i) => shine(12 + i * 12)).join(",")})` }}>
            <span className="absolute -top-1.5 -bottom-1.5 w-1 -translate-x-1/2 rounded-full bg-(--ink) ring-2 ring-(--card)" style={{ left: `${((thick - 12) / 708) * 100}%` }} />
          </div>
          <p aria-live="polite" className="mt-5 leading-relaxed">{thick < 40 ? "So thin it sends back almost nothing: a bubble turns black just before it bursts." : `It would take ${Math.round(70000 / thick).toLocaleString("en-US")} of them to make a 70-micron hair.`}</p>
        </div>
      </div>
    </section>
  );
}

/** The same curve, flat, as a path. */
const curl = (grow: number, turns: number, size: number) =>
  Array.from({ length: Math.round(turns * 40) + 1 }, (_, i) => {
    const a = Math.PI - (i / 40) * Math.PI * 2;
    const r = size * Math.exp(grow * (a - Math.PI));
    return `${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(-r * Math.sin(a)).toFixed(1)}`;
  }).join("");
const Card = ({ children, box = "-130 -90 260 180" }: { children: ReactNode; box?: string }) => <svg viewBox={box} aria-hidden className="h-52 w-full rounded-[18px] bg-(--paper) fill-none stroke-(--ink) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;
/** Fourteen offset copies of a stroke: it gains thickness. */
const Relief = ({ d, wide = 7 }: { d: string; wide?: number }) => <>{Array.from({ length: 14 }, (_, i) => <path key={i} d={d} transform={`translate(${12 - i} ${12 - i})`} strokeWidth={wide} stroke={i === 13 ? "#fff" : shine(214 + i * 9)} />)}</>;

export function VolutePage() {
  const mark = <svg viewBox="-12 -12 24 24" aria-hidden className="size-8 fill-none stroke-(--ink) stroke-[2.6] [stroke-linecap:round]"><path d={curl(0.16, 1.9, 10)} /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Volute" mark={mark} links={[["The scene", "#demo"], ["The workshop", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Start modeling", "#debut"]} />
      <main>
        <section data-part="hero">
          <Turntable>
            <h1 className="font-(family-name:--display) text-[clamp(2.5rem,5.9vw,5.25rem)] leading-[1.02] font-(--title-weight) tracking-[-0.06em]">Walk around your ideas</h1>
            <Lead className="mt-7 max-w-[28em]!">Volute puts 3D in a page the way you put in a picture. You model, you light, you publish, and your visitors spin it around.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Model a first shape</Go><Go kind="bare" href="#fonctions">Visit the workshop</Go></p>
          </Turntable>
        </section>
        <Strip
          title="A workshop without the dust"
          lead="No cascading menus. One curve, one material, one lamp, and what you see is what you publish."
          items={[
            { title: "A line takes on volume", text: "You draw the curve flat. Pull on it, and it gains thickness, then a shadow.", figure: <Card><Relief d={curl(0.135, 2.4, 74)} /></Card> },
            { title: "The lamp is held by hand", text: "You grab it, you move it around. The shadow follows, and the material tells you right away if it’s lying.", figure: <Card><circle r="46" cx="14" cy="16" fill="url(#volute-boule)" /><ellipse cx="36" cy="66" rx="52" ry="7" className="fill-(--ink) stroke-none opacity-15" /><path d="M-96-42A112 112 0 01-14-86" strokeDasharray="1 8" /><circle cx="-78" cy="-58" r="13" className="fill-(--card)" /><path d="M-58-38l22 24M-50-52l30 18M-72-34l10 28" /><defs><radialGradient id="volute-boule" cx="0.28" cy="0.22" r="0.95"><stop stopColor="#fff" /><stop offset="0.35" stopColor={shine(252)} /><stop offset="0.65" stopColor={shine(330)} /><stop offset="1" stopColor={shine(402)} /></radialGradient></defs></Card> },
            { title: "A scene is just text", text: `No file to wait for: the one turning at the top of this page fits in ${(SCENE.length / 1000).toFixed(1)}\u00a0KB.`, figure: <pre aria-hidden className="h-52 overflow-hidden rounded-[18px] bg-(--ink) p-5 font-['Commit_Mono',ui-monospace,monospace] text-[0.75rem] leading-relaxed text-(--paper)">{SCENE.slice(SCENE.indexOf("float slab"), SCENE.indexOf("// The outer end"))}</pre> },
            { title: "Walk around it together", text: "Everyone sees where the others are looking from. No more “left, no, the other left.”", figure: <Card><path d={curl(0.16, 1.8, 30)} strokeWidth="5" />{([[-88, -44, 27, "Ada"], [86, -30, 160, "Milo"], [-52, 62, -48, "Rose"]] as const).map(([x, y, a, who], i) => <g key={who} transform={`translate(${x} ${y})`}><path d="M0 0L44-17V17z" transform={`rotate(${a})`} fill={shine(246 + i * 66)} className="stroke-none opacity-60" /><circle r="9" fill={shine(246 + i * 66)} /><text y="-15" textAnchor="middle" className="fill-(--ink) stroke-none text-[12px] font-semibold">{who}</text></g>)}</Card> },
            { title: "It knows how to hold still", text: "For anyone who has turned animations off, the shape sits there and only moves when they take hold of it.", figure: <Card><path d="M-54 78l8-34h92l8 34zM-58 44h116v-9H-58z" className="fill-(--card)" /><g transform="translate(-4 -22) scale(0.72)"><Relief d={curl(0.16, 2, 66)} wide={9} /></g></Card> },
          ]}
        />
        <Bubble />
        <ProofVoice
          voice={{ text: "“I sent a link instead of a drawing. My client turned the handle for ten minutes, then she ordered the door.”", who: "Solveig Prigent", role: "blacksmith, Counterweight Forge" }}
          note="Sample testimonial: neither the forge nor the door exists."
          side={<svg viewBox="-120 -130 240 260" aria-hidden className="mx-auto w-full max-w-80 fill-none [stroke-linecap:round]"><rect x="-56" y="-124" width="112" height="248" rx="14" fill="#cfe4e1" /><circle cy="-100" r="6" fill="#8fb0ae" /><circle cy="100" r="6" fill="#8fb0ae" /><g transform="translate(18 6)"><Relief d={curl(0.17, 2.1, 84)} wide={11} /></g></svg>}
        />
        <PlanSingle
          tone="tint"
          title="One price"
          price="€18"
          per="per month, for each person who models"
          lead="Looking, turning and commenting cost nobody a thing. You pay when you get your hands dirty."
          points={["As many scenes as you have ideas", "Image, video or code, your choice", "A year of history, shape by shape"]}
          act="Try it for a month"
          note="What you model during the trial stays yours, even if you leave."
        />
        <FaqStack
          title="Can I touch?"
          items={[
            ["Do I need a gaming rig?", "No. When the computer struggles, the scene lowers its own sharpness, down to half if need be, and keeps turning. The one at the top of this page does it too."],
            ["What if 3D makes me dizzy?", "Volute respects your device’s “reduced motion” setting. The shape settles, and only turns under your hand."],
            ["Can I bring a model I already have?", "Yes, in glTF or OBJ. Materials are translated, and your objects keep their names, even “Cube 14.”"],
            ["What does an old browser see?", "The last image saved, in the same place and at the same size. Nobody lands on a gray square."],
          ]}
        />
        <EndPoster title="Your turn" act={["Model a shape", "#haut"]} art={<svg viewBox="-110 -110 220 220" aria-hidden className="pointer-events-none absolute -end-28 top-[30%] w-[31rem] fill-none [stroke-linecap:round] max-lg:hidden"><Relief d={curl(0.135, 2.6, 92)} wide={6} /></svg>} />
      </main>
      <FootLine name="Volute" mark={mark} links={[["The scene", "#demo"], ["The workshop", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Volute, the Counterweight Forge and the price are imaginary. The spiral belongs to the same family as those of seashells, and the colors of the film come from a real interference calculation." />
    </div>
  );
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

/** A narrow column in the middle: the page tightens before the end. */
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A single price, said big. Nothing to compare. */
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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
