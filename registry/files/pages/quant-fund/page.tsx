"use client";

import "@fontsource-variable/libre-caslon-condensed/index.css";
import { useRef, useState, type CSSProperties, type RefObject } from "react";
import { along, between, clamp, isLying, ramp, stepBack, useBeats } from "@/lib/sillage/pages/beats";
import { pin } from "@/lib/sillage/pages/pins";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions } from "@/lib/sillage/pages/studio";

const PALETTE = { "--paper": "#dfebe4", "--ink": "#0f3a31", "--violet": "#652a6b", "--line": "#9fbdb1" } as CSSProperties;
const RIG: StudioOptions = { lens: 26, lamps: [], tone: "neutral" };

/** L'encre et le papier d'un billet : la teinte glisse du vert au violet d'un bord à l'autre, et quelques fibres de couleur sont prises dans la pâte. */
const NOTE = `
uniform vec2 uRes;
uniform float uTime, uDpr;
uniform vec4 uMedal, uQuiet[4];
/* La réserve : un graveur ne trace rien sous un petit texte. */
float free(vec2 at) {
  float keep = 1.0;
  for (int i = 0; i < 4; i++) {
    vec4 b = uQuiet[i];
    vec2 d = abs(at - b.xy) - b.zw;
    keep = min(keep, smoothstep(-6.0 * uDpr, 78.0 * uDpr, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0)));
  }
  return keep;
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 ink(float x) { return x < 0.5 ? mix(vec3(0.03, 0.25, 0.2), vec3(0.09, 0.22, 0.42), smoothstep(0.05, 0.5, x)) : mix(vec3(0.09, 0.22, 0.42), vec3(0.4, 0.14, 0.42), smoothstep(0.5, 0.95, x)); }
vec3 paper(vec2 at) {
  vec2 uv = at / uRes;
  vec3 base = mix(vec3(0.874, 0.922, 0.894), vec3(0.9, 0.886, 0.937), smoothstep(0.1, 1.0, uv.x * 0.8 + uv.y * 0.3));
  vec2 cell = at / uDpr / 74.0, id = floor(cell), p = (fract(cell) - 0.5) * 74.0;
  float roll = hash(id);
  if (roll > 0.82) {
    float a = roll * 97.0, bow = 0.03 + 0.05 * hash(id + 5.3);
    p -= (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 44.0;
    p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
    p.y += bow * p.x * p.x;
    float fibre = smoothstep(1.1, 0.3, abs(p.y)) * smoothstep(6.0, 4.5, abs(p.x));
    base = mix(base, hash(id + 1.7) > 0.5 ? vec3(0.72, 0.3, 0.36) : vec3(0.27, 0.42, 0.66), fibre * 0.4);
  }
  return base;
}`;

/** La surface de volatilité. Une seule formule, de Gatheral et Jacquier, donne la peur à chaque prix et à chaque échéance. */
const FEAR = `
uniform vec4 uMood;
uniform float uFold;
float fear(float k, float t) {
  float base = uMood.y + (uMood.x - uMood.y) * exp(-t * 1.8), total = base * base * t;
  float a = uMood.w / sqrt(total * (1.0 + total)) * k, r = uMood.z;
  float w = 0.5 * total * (1.0 + r * a + sqrt((a + r) * (a + r) + 1.0 - r * r));
  return sqrt(w / t);
}
float years(float s) { return 0.05 + 1.95 * s * s; }
vec3 place(vec2 q) {
  vec2 d = (q - vec2(-0.12, 0.42)) / vec2(0.13, 0.085);
  float fold = uFold * (exp(-dot(d - vec2(0.0, 0.8), d - vec2(0.0, 0.8))) - exp(-dot(d + vec2(0.0, 0.8), d + vec2(0.0, 0.8))));
  return vec3(q.x * 2.6, (fear(q.x, years(q.y)) + fold - 0.1) * 2.5, 1.35 - 2.7 * q.y);
}`;

const BACK = `${NOTE}
/* Une rosace de billet : des anneaux de courbes entrelacées, comme en trace un tour à guillocher. */
float ring(float r, float a, float mid, float swing, float waves, float count, float px) {
  if (abs(r - mid) > swing + 0.02) return 0.0;
  float cover = 0.0;
  for (float i = 0.0; i < count; i++) {
    float f = waves * a + 6.2831853 * i / count, y = mid + swing * cos(f), slope = -swing * waves * sin(f) / r;
    cover = max(cover, 1.0 - smoothstep(0.35, 1.25, abs(r - y) / sqrt(1.0 + slope * slope) / px));
  }
  return cover;
}
void main() {
  vec2 at = gl_FragCoord.xy, p = (at - uMedal.xy) / uMedal.z;
  float r = length(p), a = atan(p.y, p.x), px = uDpr * 0.62 / uMedal.z, spin = uTime * 0.012;
  float cover = 0.0;
  if (r < 1.02 && uMedal.w > 0.0) {
    float open = 0.55 + 0.45 * uMedal.w;
    cover = max(cover, ring(r, a + spin, 0.86, 0.12 * open, 24.0, 14.0, px));
    cover = max(cover, ring(r, a - spin * 1.7, 0.62, 0.15 * open, 14.0, 14.0, px));
    cover = max(cover, ring(r, a + spin * 2.3, 0.36, 0.13 * open, 9.0, 12.0, px));
    cover = max(cover, ring(r, a - spin * 3.1, 0.14, 0.09 * open, 5.0, 10.0, px));
  }
  gl_FragColor = vec4(mix(paper(at), ink(at.x / uRes.x), cover * 0.62 * uMedal.w * free(at)), 1.0);
}`;

/** La taille-douce : pas d'ombre peinte, seulement des traits qui s'épaississent, puis se croisent. */
const RELIEF = `${NOTE}
${FEAR}
uniform vec3 uSun;
uniform vec3 uPick;
varying vec2 q;
/* La part d'encre d'une famille de traits : quand ils se touchent à force d'être loin, il ne reste que leur valeur moyenne. */
float strokes(float x, float thick) {
  float wide = fwidth(x), d = abs(fract(x) - 0.5) * 2.0;
  float cover = clamp((d - (1.0 - thick)) / (wide * 2.0) + 0.5, 0.0, 1.0);
  return mix(cover, thick, smoothstep(0.2, 0.46, wide));
}
void main() {
  const float E = 0.0025;
  vec3 p = place(q);
  vec3 n = normalize(cross(place(q + vec2(E, 0)) - p, place(q + vec2(0, E)) - p));
  if (n.y < 0.0) n = -n;
  float lit = max(dot(n, uSun), 0.0), shade = 1.0;
  for (float i = 1.0; i < 15.0; i++) {
    vec3 s = p + uSun * i * 0.085;
    vec2 at = vec2(s.x / 2.6, (1.35 - s.z) / 2.7);
    if (at.y < 0.0 || at.y > 1.0 || abs(at.x) > 0.6) break;
    shade = min(shade, clamp((s.y - place(at).y) * 9.0 / (0.4 + i * 0.12) + 0.5, 0.0, 1.0));
  }
  float tone = pow(lit, 0.85) * (0.3 + 0.7 * shade) + 0.05;
  float rim = min(min(q.y, 1.0 - q.y) * 1.6, 0.6 - abs(q.x));
  float quiet = free(gl_FragCoord.xy), fade = smoothstep(0.0, 0.16, rim) * quiet;
  float dark = clamp(1.0 - tone, 0.0, 1.0);
  float cover = strokes(q.y * 104.0, clamp(0.15 + 0.76 * dark * dark, 0.0, 0.88) * fade);
  cover = max(cover, strokes(q.x * 92.0, clamp((dark - 0.5) * 1.15, 0.0, 0.6) * fade));
  cover = max(cover, strokes((q.x * 1.1 + q.y) * 74.0, clamp((dark - 0.74) * 1.6, 0.0, 0.5) * fade));
  vec3 color = mix(paper(gl_FragCoord.xy), ink(gl_FragCoord.x / uRes.x), cover * (0.35 + 0.65 * fade));
  float chosen = 1.0 - smoothstep(0.9, 1.9, abs(q.y - uPick.y) / fwidth(q.y) / uDpr);
  color = mix(color, vec3(0.396, 0.165, 0.42), chosen * uPick.z * quiet * smoothstep(0.0, 0.05, 0.6 - abs(q.x)));
  vec2 d = (q - vec2(-0.12, 0.42)) / vec2(0.2, 0.17);
  color = mix(color, vec3(0.62, 0.12, 0.34) + color * 0.35, cover * clamp(uFold * 16.0, 0.0, 1.0) * exp(-dot(d, d) * 1.4) * 0.85);
  gl_FragColor = vec4(color, 1.0);
}`;

interface Policy {
  /** La baisse à partir de laquelle on est couvert, en pour cent. */
  fall: number;
  months: number;
  /** De 0, un marché calme, à 100, la panique. */
  nerve: number;
}
const START: Policy = { fall: 20, months: 6, nerve: 25 };
/** Volatilité à court terme, à long terme, penchant pour les baisses, courbure. */
const moodOf = (nerve: number): [number, number, number, number] => {
  const n = nerve / 100;
  return [0.12 + 0.06 * n + 0.3 * n * n, 0.18 + 0.1 * n, -0.58 - 0.17 * n, 1.05];
};
/** Le même calcul que dans le shader : la volatilité attendue pour une baisse et une durée. */
function fearOf({ fall, months, nerve }: Policy) {
  const [short, long, lean, curve] = moodOf(nerve);
  const [k, t] = [Math.log(1 - fall / 100), months / 12];
  const base = long + (short - long) * Math.exp(-t * 1.8);
  const total = base * base * t;
  const a = (curve / Math.sqrt(total * (1 + total))) * k;
  const w = 0.5 * total * (1 + lean * a + Math.sqrt((a + lean) ** 2 + 1 - lean * lean));
  return { k, t, w, volatility: Math.sqrt(w / t) };
}
/** Part de la courbe en cloche à gauche de x. Abramowitz et Stegun, 7.1.26. */
function below(x: number) {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const tail = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z);
  return x > 0 ? 1 - tail / 2 : tail / 2;
}
/** Le prix de l'assurance, en part de la somme couverte : la formule de Black et Scholes, sans taux ni dividende. */
function premium(policy: Policy) {
  const { k, w } = fearOf(policy);
  const root = Math.sqrt(w);
  const first = -k / root + root / 2;
  return Math.exp(k) * below(root - first) - below(-first);
}

interface Setup {
  policy: Policy;
  labels: RefObject<(HTMLElement | null)[]>;
  /** La page : ses blocs `data-quiet` sont de petits textes, sous lesquels rien n'est gravé. */
  page: RefObject<HTMLElement | null>;
}
/** Des repères au bord de la surface : la baisse ou la hausse, puis la durée. */
const MARKS = [
  { name: "−20 %", k: Math.log(0.8), s: -0.03 },
  { name: "Prix du jour", k: 0, s: -0.03 },
  { name: "+20 %", k: Math.log(1.2), s: -0.03 },
] as const;

function engraver({ THREE, scene, camera, renderer }: Stage) {
  renderer.toneMapping = THREE.NoToneMapping;
  const shared = { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uDpr: { value: 1 }, uMedal: { value: new THREE.Vector4(0.5, 0.5, 300, 1) }, uQuiet: { value: Array.from({ length: 4 }, () => new THREE.Vector4(-1e5, 0, 1, 1)) } };
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms: shared, vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }", fragmentShader: BACK, depthWrite: false, depthTest: false }),
  );
  back.frustumCulled = false;
  back.renderOrder = -1;
  const knobs = { uMood: { value: new THREE.Vector4() }, uFold: { value: 0 }, uSun: { value: new THREE.Vector3() }, uPick: { value: new THREE.Vector3() } };
  const relief = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1, 220, 220).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({ uniforms: { ...shared, ...knobs }, vertexShader: `${FEAR}\nvarying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(place(q), 1.0); }`, fragmentShader: RELIEF, side: THREE.DoubleSide }),
  );
  relief.frustumCulled = false;
  scene.add(back, relief);

  // L'épingle plantée à l'endroit que l'on assure.
  const violet = new THREE.MeshBasicMaterial({ color: "#652a6b" });
  const needle = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 12).translate(0, 0.21, 0), violet);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.034, 32, 20).translate(0, 0.42, 0), violet);
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 24, 16), violet);
  needle.add(stem, head, foot);
  scene.add(needle);

  const { uMood, uFold, uSun, uPick } = knobs;
  const now = { ...START };
  const look = new THREE.Vector3();
  const tip = new THREE.Vector3();
  uMood.value.set(...moodOf(now.nerve));
  return ({ width, height, below, dpr, aspect, time, delta, at, pointer, still }: Shot, { policy, labels, page }: Setup) => {
    const tall = aspect < 1;
    const lying = isLying(width, height);
    const ease = still ? 1 : 1 - Math.exp(-delta * 6);
    for (const key of ["fall", "months", "nerve"] as const) now[key] += (policy[key] - now[key]) * ease;
    const tool = ramp(0.5, 0.95, at) * (1 - ramp(1.15, 1.6, at));
    // Hors de l'outil, le marché respire, à peine.
    const breath = still ? 0 : Math.sin(time * 0.5) * 3 * (1 - tool);
    uMood.value.set(...moodOf(now.nerve * tool + (42 + breath) * (1 - tool)));
    uFold.value = 0.1 * ramp(1.35, 1.75, at) * (1 - ramp(2.02, 2.42, at));

    const [x, y, z] = along([[-1.9, 0.95, -4.7], [1.35, 1.55, 5.5], [2.7, 2.2, 2.9], [0.15, 7.7, 0.7], [2.3, 0.8, -4.9]], at);
    const [lx, ly, lz] = along([[-0.35, 0.42, 0], [0, 0.42, 0], [-0.15, 0.45, 0.1], [0, 0, 0], [0.2, 0.5, 0]], at);
    // Le trajet passe de l'arrière à l'avant : la caméra fait le tour au lieu de traverser la montagne.
    const swing = Math.sin(Math.PI * clamp(at)) * 4.6 + Math.sin(Math.PI * clamp(at - 3)) * 1.5;
    const far = tall ? 1.32 : stepBack(aspect, lying);
    // Un téléphone dont la barre d'adresse est ouverte est court : l'image monte pour laisser la place au texte.
    const lift = tall ? clamp((aspect - 0.46) / 0.12) : 0;
    // Dans la panique, la surface se dresse : la caméra recule et lève les yeux.
    const storm = (now.nerve / 100) ** 2 * tool;
    camera.position.set((x + swing + pointer.x * 0.16) * far, (y + storm * 0.9 + pointer.y * 0.1) * far, (z + storm * 3) * far);
    camera.lookAt(look.set(lx - storm * 0.35, ly + storm * 0.8, lz));
    reframe(camera, tall ? 0 : between([0.13, lying ? 0.26 : 0.225, 0.24, 0.35, 0.12], at), tall ? between([0.02, 0.2 + 0.11 * lift, 0.18 + 0.05 * lift, 0.2, 0.12 + 0.09 * lift], at) : between([-0.24, 0, -0.02, 0, -0.2], at));
    camera.updateMatrixWorld();

    // Une lumière rasante, qui tourne avec la caméra : elle vient toujours de la gauche.
    const side = Math.atan2(camera.position.x, camera.position.z);
    const from = side + between([2.3, -1.25, -1.5, -1.25, 2.2], at);
    uSun.value.set(Math.sin(from), between([0.55, 0.5, 0.34, 0.5, 0.5], at), Math.cos(from)).normalize();
    shared.uRes.value.set(width * dpr, height * dpr);
    shared.uTime.value = still ? 40 : time;
    shared.uDpr.value = dpr;
    const small = Math.min(width, height) * dpr;
    const [mx, my, mr] = along(tall ? [[0.62, 0.62, 0.62], [1.2, 1.1, 0.5], [1.2, 1.1, 0.5], [-0.3, 1.1, 0.5], [0.5, 0.74, 0.44]] : [[0.72, 0.6, 0.56], [1.12, 1.08, 0.5], [1.12, 1.08, 0.5], [1.1, 1.1, 0.6], [0.7, 0.56, 0.52]], at);
    shared.uMedal.value.set(mx * width * dpr, (my * height + below) * dpr, mr * small, 1);

    const { k, t, volatility } = fearOf(now);
    const s = Math.sqrt((t - 0.05) / 1.95);
    needle.position.set(k * 2.6, (volatility - 0.1) * 2.5, 1.35 - 2.7 * s);
    needle.scale.setScalar(Math.max(tool, 0.001));
    needle.visible = tool > 0.01;
    uPick.value.set(k, s, tool);
    pin(labels.current[0], tip.copy(needle.position).setY(needle.position.y + 0.5), camera, ramp(0.8, 1, tool));
    const [short, , lean, curve] = moodOf(now.nerve);
    MARKS.forEach((mark, i) => {
      const root = Math.sqrt(short * short * 0.05);
      const a = (curve / root) * mark.k;
      const height = Math.sqrt((0.5 * root * root * (1 + lean * a + Math.sqrt((a + lean) ** 2 + 1 - lean * lean))) / 0.05);
      pin(labels.current[i + 1], tip.set(mark.k * 2.6, (height - 0.1) * 2.5 - 0.06, 1.35 - 2.7 * mark.s), camera, tall ? 0 : ramp(0.8, 1, tool) * clamp(1 - storm * 4));
    });
    const canvas = renderer.domElement.getBoundingClientRect();
    const scale = (width * dpr) / canvas.width;
    const near = [...(page.current?.querySelectorAll("[data-quiet]") ?? [])].map((el) => el.getBoundingClientRect()).filter((box) => box.bottom > canvas.top && box.top < canvas.bottom);
    shared.uQuiet.value.forEach((slot, i) => {
      const box = near[i];
      if (box) slot.set((box.left + box.width / 2 - canvas.left) * scale, (canvas.bottom - box.top - box.height / 2) * scale, (box.width / 2) * scale, (box.height / 2) * scale);
      else slot.set(-1e5, 0, 1, 1);
    });
    return !still;
  };
}

const RULES = [
  ["Un seul fonds", "Pas de version réservée aux grands comptes, pas de frais qui changent selon le nom."],
  ["Notre argent d’abord", "Les associés y placent leur épargne, aux mêmes conditions que vous."],
  ["Une perte décidée d’avance", "Une position est fermée avant de coûter un demi pour cent du fonds."],
  ["La porte ouverte", "Vous sortez à la fin de chaque mois, sans vous justifier."],
] as const;

const TITLE = "max-w-[10em] text-[clamp(2.75rem,6.2vw,6rem)] leading-[0.97] tracking-[-0.022em]";
const TEXT = "mt-5 max-w-[27rem] text-[1.375rem] leading-[1.35]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";

interface DialProps {
  label: string;
  value: string;
  min: number;
  max: number;
  step?: number;
  at: number;
  onChange: (value: number) => void;
}
function Dial({ label, value, min, max, step = 1, at, onChange }: DialProps) {
  return (
    <label className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 text-[1.1875rem]">
      {label}
      <span className="tabular-nums">{value}</span>
      <input type="range" min={min} max={max} step={step} value={at} aria-valuetext={value} onChange={(e) => onChange(e.target.valueAsNumber)} className={`col-span-2 h-8 w-full accent-(--violet) ${FOCUS}`} />
    </label>
  );
}

/** La page d'un fonds privé, gravée comme un billet de banque. La montagne est une vraie surface de volatilité. */
export function QuantFund() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const [policy, setPolicy] = useState(START);
  const { read } = useBeats(root);
  const status = useStudio(stage, { ...RIG, read }, engraver, { policy, labels, page: root });
  const set = (key: keyof Policy) => (value: number) => setPolicy((old) => ({ ...old, [key]: value }));
  const price = premium(policy);
  const { volatility } = fearOf(policy);
  const money = (Math.round((price * 100_000) / 10) * 10).toLocaleString("fr-FR");
  const mood = policy.nerve < 20 ? "Calme" : policy.nerve < 50 ? "Inquiet" : policy.nerve < 80 ? "Tendu" : "Panique";
  const section = "relative isolate flex min-h-[170svh] flex-col justify-center px-5 sm:px-10 lg:px-16";
  const low = "max-lg:justify-end max-lg:pb-[37svh]";
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--paper) font-[Libre_Caslon_Condensed_Variable,Libre_Caslon_Condensed,serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--paper)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-svh">
            <p ref={(el) => void (labels.current[0] = el)} style={{ opacity: 0 }} className="absolute w-max -translate-x-1/2 -translate-y-full rounded-xs bg-(--violet) px-2.5 pt-1 pb-0.5 text-[1.125rem] text-(--paper) tabular-nums">
              Volatilité {Math.round(volatility * 100)}&nbsp;%
            </p>
            {MARKS.map(({ name }, i) => (
              <p key={name} ref={(el) => void (labels.current[i + 1] = el)} style={{ opacity: 0 }} className="absolute w-max -translate-x-1/2 text-[1.125rem] tabular-nums">{name}</p>
            ))}
          </div>
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-baseline justify-between px-5 py-6 text-[1.1875rem] sm:px-10 lg:px-16">
            <a href="#surface" className={`text-[2rem] leading-none tracking-[-0.02em] ${FOCUS}`}>Hachure</a>
            <a data-quiet href="#write" className={`inline-flex min-h-11 items-center underline decoration-1 underline-offset-4 ${FOCUS}`}>Écrire au fonds</a>
          </header>
          <section id="surface" data-beat className="relative isolate flex min-h-svh flex-col px-5 pt-28 pb-24 max-lg:landscape:pt-20 max-lg:landscape:pb-6 sm:px-10 lg:px-16 lg:pt-36">
            <h1 className="max-w-[6em] text-[clamp(4.25rem,13vw,13rem)] max-lg:landscape:text-[min(12vw,24svh)] leading-[0.86] tracking-[-0.035em]">La peur a une forme</h1>
            <p data-quiet className={`${TEXT} max-lg:mt-auto max-lg:pt-5 max-lg:text-[1.1875rem] lg:mt-8`}>Cette montagne est le prix de l’assurance sur un marché d’actions. Chaque trait est une durée, et plus il monte, plus la chute fait peur.</p>
          </section>
          <section data-beat className={`${section} ${low}`}>
            <h2 className={`${TITLE} lg:max-w-[6em]`}>Le prix d’une nuit tranquille</h2>
            <div data-quiet className="mt-7 max-w-[25rem] max-lg:landscape:mt-4 max-lg:landscape:max-w-[min(25rem,46vw)]">
              <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
                <Dial label="Se couvrir au-delà d’une baisse de" value={`${policy.fall} %`} min={5} max={40} at={policy.fall} onChange={set("fall")} />
                <Dial label="Pendant" value={`${policy.months} mois`} min={1} max={24} at={policy.months} onChange={set("months")} />
                <Dial label="Humeur du marché" value={mood} min={0} max={100} at={policy.nerve} onChange={set("nerve")} />
              </form>
              <p aria-live="polite" className="mt-5 text-[1.1875rem] leading-[1.35]">
                Pour 100&nbsp;000&nbsp;€ d’actions, l’assurance coûte
                <strong className="mt-1 block text-[clamp(3.75rem,7vw,6.5rem)] leading-[0.95] font-normal tracking-[-0.03em] text-(--violet)">{money}&nbsp;€</strong>
              </p>
            </div>
          </section>
          <section data-beat className={`${section} ${low}`}>
            <div data-quiet className="max-w-[31rem]">
              <h2 className={TITLE}>Nous cherchons les plis</h2>
              <p className={TEXT}>Deux prix voisins doivent s’accorder. Quand l’un s’écarte, la surface se froisse. Nous achetons le creux, nous vendons la bosse, et nous attendons qu’elle se repasse.</p>
            </div>
          </section>
          <section data-beat className={`${section} max-lg:justify-end max-lg:pb-[30svh]`}>
            <div data-quiet className="max-w-[42rem]">
              <h2 className={TITLE}>Quatre règles écrites avant le premier euro</h2>
              <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {RULES.map(([name, text]) => (
                  <div key={name}>
                    <dt className="text-[1.625rem] leading-tight">{name}</dt>
                    <dd className="mt-1 text-[1.1875rem] leading-[1.35]">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
          <section id="write" data-beat className="relative isolate flex min-h-svh flex-col justify-center px-5 pb-20 max-lg:justify-end sm:px-10 lg:px-16">
            <h2 className="max-w-[6em] pb-[0.14em] text-[clamp(3.5rem,9vw,9rem)] leading-[0.86] tracking-[-0.03em]">Écrivez-nous une page</h2>
            <p data-quiet className={TEXT}>Dites ce que vous voulez protéger, et de quoi. Nous répondons à la main, sous dix jours.</p>
            <p className="mt-7">
              <a href="mailto:bonjour@hachure.example" className={`inline-flex min-h-13 items-center rounded-xs bg-(--ink) px-6 pt-0.5 text-[1.375rem] text-(--paper) transition-colors duration-200 hover:bg-(--violet) ${FOCUS}`}>bonjour@hachure.example</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative border-t border-(--line) bg-(--paper) px-5 py-8 text-[1.125rem] sm:px-10 lg:px-16">Page de démonstration. Fonds, règles et marché inventés&nbsp;; la formule des prix est la vraie. Ceci n’est pas un conseil de placement.</footer>
    </div>
  );
}
