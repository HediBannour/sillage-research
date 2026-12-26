"use client";

import "@fontsource-variable/gabarito/index.css";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { BufferGeometry, Group, Mesh, MeshPhysicalMaterial, Object3D, Texture, WebGLProgramParametersWithUniforms } from "three";
import { clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { dice, slab } from "@/lib/sillage/pages/forms";
import { stencil, trace } from "@/lib/sillage/pages/letters";
import { BAKED, kiln, type Block, type Bulb, type Chamber } from "@/lib/sillage/pages/radiance";
import { useStudio, warm, type Build, type Lamp, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--sky": "#a9ddc6", "--tile": "#4d2b1c", "--cream": "#f8ecd6", "--ink": "#2b160d", "--lift": "#e4502b" } as CSSProperties;

type Point = readonly [number, number, number];
/** Une pièce : ses couleurs pour la cuisson (fond, côtés, sol, plafond), son papier peint, et ce qui l'éclaire. */
interface Floor {
  name: string;
  note: string;
  tints: Chamber["tints"];
  sky: number;
  sunny: boolean;
  paper: string;
}
const FLOORS: readonly Floor[] = [
  {
    name: "Assises",
    note: "De la laine cousue en trèfle, et une chaise faite d’un seul pli de hêtre.",
    tints: ["#d99a1b", "#d99a1b", "#d99a1b", "#8a4a22", "#f3e3c0"],
    sky: 0.84,
    sunny: true,
    paper: `
      if (face > 3.5) return vec3(0.9, 0.78, 0.55);
      if (face > 2.5) {
        vec2 q = vec2(p.x / 0.11, p.y / 0.9 + chance(vec2(floor(p.x / 0.11), 3.0)));
        float tone = chance(floor(q)), seam = min(line(fract(q.x) * 0.11, 0.0025), line(fract(q.y) * 0.9, 0.0025));
        return mix(vec3(0.24, 0.075, 0.025), vec3(0.36, 0.13, 0.045), tone * 0.7 + 0.3 * grain(vec2(p.x * 90.0, p.y * 7.0))) * mix(0.35, 1.0, seam);
      }
      vec2 q = (fract(p / 0.4 + vec2(0.5, 0.0)) - 0.5) * 0.4;
      float d = length(max(abs(q) - 0.09, 0.0)) - 0.09;
      vec3 c = mix(vec3(0.68, 0.31, 0.012), vec3(0.8, 0.43, 0.03), cover(d));
      c = mix(c, vec3(0.6, 0.24, 0.01), cover(d + 0.035));
      return mix(c, vec3(0.86, 0.52, 0.07), cover(d + 0.075));`,
  },
  {
    name: "Lumières",
    note: "Ici le store reste baissé. Prenez une lampe, la pièce s’assombrit.",
    tints: ["#5068d2", "#5068d2", "#5068d2", "#3f54b4", "#4a60c4"],
    sky: 0.035,
    sunny: false,
    paper: `
      if (face > 3.5) return vec3(0.07, 0.12, 0.55);
      if (face > 2.5) return mix(vec3(0.045, 0.075, 0.4), vec3(0.06, 0.1, 0.5), grain(p * 260.0));
      float d = abs(fract(p.x / 0.13) - 0.5) * 0.13;
      return mix(vec3(0.07, 0.125, 0.58), vec3(0.092, 0.165, 0.7), cover(d - 0.032));`,
  },
  {
    name: "Tables",
    note: "Du grès et du bois tourné, pour servir le thé et jouer avec le poivre.",
    tints: ["#ee8a78", "#ee8a78", "#ee8a78", "#d9a795", "#f7d9cd"],
    sky: 0.82,
    sunny: true,
    paper: `
      if (face > 3.5) return vec3(0.92, 0.68, 0.6);
      if (face > 2.5) {
        vec2 q = p / 0.2 + vec2(0.5, 0.0);
        float odd = mod(floor(q.x) + floor(q.y), 2.0);
        vec2 e = abs(fract(q) - 0.5);
        return mix(vec3(0.5, 0.055, 0.03), vec3(0.93, 0.83, 0.68), odd) * mix(0.55, 1.0, line((0.5 - max(e.x, e.y)) * 0.2, 0.002));
      }
      vec2 q = p / 0.2 + vec2(0.5, 0.0), e = fract(q) - 0.5, id = floor(q);
      if (chance(id) > 0.5) e.x = -e.x;
      float arc = min(abs(length(e - 0.5) - 0.5), abs(length(e + 0.5) - 0.5)) * 0.2;
      vec3 c = mix(vec3(0.84, 0.23, 0.17), vec3(0.93, 0.36, 0.27), cover(arc - 0.027));
      c = mix(c, vec3(0.8, 0.17, 0.12), cover(arc - 0.009));
      vec2 rim = 0.5 - abs(fract(q) - 0.5);
      return c * (0.94 + 0.1 * chance(id + 7.0)) * mix(0.72, 1.0, line(min(rim.x, rim.y) * 0.2, 0.0022));`,
  },
  {
    name: "Jeux",
    note: "Un pouf qui boucle comme un agneau, et cinq arches qui s’emboîtent.",
    tints: ["#2f9160", "#2f9160", "#2f9160", "#7fae6c", "#cfe3c4"],
    sky: 0.86,
    sunny: true,
    paper: `
      if (face > 3.5) return vec3(0.62, 0.77, 0.55);
      if (face > 2.5) {
        float r = length((p - vec2(0.0, -0.54)) * vec2(0.62, 1.0));
        float k = floor(r / 0.082);
        vec3 c = mod(k, 2.0) < 0.5 ? vec3(0.9, 0.79, 0.58) : vec3(0.86, 0.33, 0.06);
        if (k > 5.5) c = vec3(0.11, 0.3, 0.1);
        return c * (0.86 + 0.28 * grain(p * 210.0));
      }
      vec2 q = p / 0.44;
      q.x += mod(floor(q.y), 2.0) * 0.5;
      vec2 e = (fract(q) - 0.5) * 0.44;
      float a = atan(e.y, e.x), r = length(e);
      float petal = r - 0.15 * (0.62 + 0.38 * pow(abs(cos(a * 3.0)), 0.6));
      vec3 c = mix(vec3(0.026, 0.27, 0.115), vec3(0.05, 0.37, 0.17), cover(petal));
      return mix(c, vec3(0.02, 0.2, 0.085), cover(r - 0.036));`,
  },
];

interface Thing {
  id: string;
  name: string;
  kind: string;
  by: string;
  price: number;
}
/** Deux objets par étage, dans l'ordre de la descente. */
const THINGS: readonly Thing[] = [
  { id: "clover", name: "Trèfle", kind: "Tabouret en laine", by: "Ilse, tapissière", price: 240 },
  { id: "ribbon", name: "Ruban", kind: "Chaise d’un seul pli", by: "Marius, menuisier", price: 380 },
  { id: "mushroom", name: "Cèpe", kind: "Lampe en verre soufflé", by: "Odile, verrière", price: 190 },
  { id: "discs", name: "Mille-feuille", kind: "Lampe à disques", by: "Bastien, tourneur", price: 260 },
  { id: "balloon", name: "Montgolfière", kind: "Théière en grès", by: "Yuna, céramiste", price: 95 },
  { id: "ninepins", name: "Quilles", kind: "Trois moulins à poivre", by: "Côme, tourneur", price: 120 },
  { id: "sheep", name: "Mouton", kind: "Pouf bouclé", by: "Zélie, tisserande", price: 210 },
  { id: "arches", name: "Arches", kind: "Jeu d’empilage", by: "Ange, ébéniste", price: 68 },
];
const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

/** Une pièce mesure toujours 1,6 de haut : la largeur suit l'écran. */
const [HIGH, DEEP] = [1.6, 1.15];
const SUN: Point = [-0.52, 0.46, 0.72];
const SUNLIGHT = 0.92;
const ROUND = 0.13;

const NOISE = `
float chance(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(chance(i), chance(i + vec2(1, 0)), f.x), mix(chance(i + vec2(0, 1)), chance(i + vec2(1, 1)), f.x), f.y);
}
/* Une forme pleine, et un trait, sans dents de scie. */
float cover(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
float line(float d, float wide) { float w = max(fwidth(d), 1e-5); return smoothstep(wide * 0.4, wide * 0.4 + max(w, wide * 0.6), d); }`;

/** Ajoute quelques lignes à un matériau de Three.js, sans réécrire le reste. */
function weave(material: { onBeforeCompile: unknown; customProgramCacheKey: () => string }, key: string, uniforms: Record<string, { value: unknown }>, edit: (shader: WebGLProgramParametersWithUniforms) => void) {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    edit(shader);
  };
  material.customProgramCacheKey = () => key;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Où la page a posé les fenêtres et la cage, en pixels : milieu en largeur, haut en hauteur. */
interface Plan {
  wide: number;
  roof: number;
  rooms: Box[];
  shaft: Box;
  dock: Box;
}
function usePlan(root: RefObject<HTMLElement | null>) {
  const plan = useRef<Plan | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      const from = el.getBoundingClientRect();
      const box = (node: Element): Box => {
        const { left, top, width, height } = node.getBoundingClientRect();
        return { x: left - from.left + width / 2, y: top - from.top, w: width, h: height };
      };
      const [roof, shaft, dock] = ["roof", "shaft", "dock"].map((name) => el.querySelector(`[data-${name}]`));
      if (roof && shaft && dock) plan.current = { wide: from.width, roof: box(roof).y, rooms: [...el.querySelectorAll("[data-room]")].map(box), shaft: box(shaft), dock: box(dock) };
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [root]);
  return plan;
}

/** Un rectangle aux coins ronds, autour de l'origine. */
function rounded(THREE: Three, w: number, h: number, r: number) {
  const [x, y] = [w / 2, h / 2];
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}
/** Le cadre d'une fenêtre : le mur a de l'épaisseur, et son arête prend le soleil. */
function trim(THREE: Three, w: number, h: number, band: number) {
  const shape = rounded(THREE, w + band * 2, h + band * 2, ROUND + band);
  shape.holes.push(rounded(THREE, w, h, ROUND));
  return slab(THREE, shape, 0.075, 0.014, 20);
}

/** Les cinq faces d'une pièce, vues de l'intérieur. `at` : la place dans la lumière cuite ; `spot` : la place sur le papier peint, en mesures vraies. */
function shell(THREE: Three, w: number) {
  const [x, h, z] = [w / 2, HIGH, -DEEP];
  const faces: readonly (readonly [Point, Point, Point, Point, Point, (p: Point) => readonly [number, number, number, number]])[] = [
    [[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], [0, 0, 1], ([a, b]) => [a / w + 0.5, b / h, a, b]],
    [[-x, 0, 0], [-x, 0, z], [-x, h, z], [-x, h, 0], [1, 0, 0], ([, b, c]) => [c / z, b / h, -x - DEEP - c, b]],
    [[x, 0, z], [x, 0, 0], [x, h, 0], [x, h, z], [-1, 0, 0], ([, b, c]) => [c / z, b / h, x + DEEP + c, b]],
    [[-x, 0, 0], [x, 0, 0], [x, 0, z], [-x, 0, z], [0, 1, 0], ([a, , c]) => [a / w + 0.5, c / z, a, c]],
    [[-x, h, z], [x, h, z], [x, h, 0], [-x, h, 0], [0, -1, 0], ([a, , c]) => [a / w + 0.5, c / z, a, c]],
  ];
  const [position, normal, at, spot, face, index]: number[][] = [[], [], [], [], [], []];
  faces.forEach(([a, b, c, d, n, map], f) => {
    for (const p of [a, b, c, d]) {
      const [u, v, s, t] = map(p);
      position?.push(...p);
      normal?.push(...n);
      at?.push(u, v);
      spot?.push(s, t);
      face?.push(f);
    }
    index?.push(...[0, 1, 2, 0, 2, 3].map((i) => f * 4 + i));
  });
  const geometry = new THREE.BufferGeometry();
  const put = (name: string, values: number[] | undefined, size: number) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(values ?? [], size));
  put("position", position, 3);
  put("normal", normal, 3);
  put("aAt", at, 2);
  put("aSpot", spot, 2);
  put("aFace", face, 1);
  return geometry.setIndex(index ?? []);
}

/** Un tube de rayon variable le long d'une courbe : un bec, une anse. */
function pipe(THREE: Three, points: readonly Point[], radii: readonly number[], sides = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const steps = 56;
  const geometry = new THREE.TubeGeometry(curve, steps, 1, sides);
  const at = geometry.getAttribute("position");
  const [center, vertex] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, center);
    const place = (i / steps) * (radii.length - 1);
    const k = Math.min(Math.floor(place), radii.length - 2);
    const [from = 0, to = 0] = [radii[k], radii[k + 1]];
    const r = from + (to - from) * (place - k);
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      vertex.fromBufferAttribute(at, n).sub(center).multiplyScalar(r).add(center);
      at.setXYZ(n, vertex.x, vertex.y, vertex.z);
    }
  }
  return geometry;
}
/** Un profil tourné, du bas vers le haut, lissé entre ses points. */
function spun(THREE: Three, profile: readonly (readonly [number, number])[], steps = 72, segments = 96) {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  return new THREE.LatheGeometry(
    curve.getPoints(steps).map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y)),
    segments,
  );
}
/** Pousse un volume tourné selon son angle, puis refait ses normales sans laisser de couture. */
function lobed(geometry: BufferGeometry, segments: number, push: (angle: number) => number) {
  const at = geometry.getAttribute("position");
  const row = at.count / (segments + 1);
  for (let i = 0; i < at.count; i++) {
    const k = push((Math.floor(i / row) / segments) * Math.PI * 2);
    at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k);
  }
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute("normal");
  for (let j = 0; j < row; j++) {
    const last = segments * row + j;
    const sum = [normal.getX(j) + normal.getX(last), normal.getY(j) + normal.getY(last), normal.getZ(j) + normal.getZ(last)] as const;
    const long = Math.hypot(...sum) || 1;
    for (const i of [j, last]) normal.setXYZ(i, sum[0] / long, sum[1] / long, sum[2] / long);
  }
  return geometry;
}

const GRAIN = `
float toss(vec3 p) { p = fract(p * 0.3183099 + 0.1) * 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cloud(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(toss(i), toss(i + e.yxx), f.x), mix(toss(i + e.xyx), toss(i + e.yyx), f.x), f.y), mix(mix(toss(i + e.xxy), toss(i + e.yxy), f.x), mix(toss(i + e.xyy), toss(i + e.yyy), f.x), f.y), f.z);
}`;
/** Donne une matière à un objet sans texture : un grain par axe, du relief, une variation de teinte, et un décor si `paint` en écrit un. */
function textured(material: MeshPhysicalMaterial, grain: Point, bump: number, tone: number, paint = "") {
  weave(material, `matter${paint}`, { uGrain: { value: grain }, uBump: { value: bump }, uTone: { value: tone } }, (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vOwn;\nuniform mat3 normalMatrix;\nuniform vec3 uGrain;\nuniform float uBump, uTone;\n${GRAIN}\n${NOISE}`)
      .replace("#include <color_fragment>", `{ vec3 c = diffuseColor.rgb;\n${paint}\ndiffuseColor.rgb = c * (1.0 + uTone * (cloud(vOwn * uGrain) - 0.5)); }`)
      .replace(
        "#include <normal_fragment_maps>",
        `vec3 seed = vOwn * uGrain;
        float base = cloud(seed);
        vec3 slope = normalMatrix * (vec3(cloud(seed + vec3(0.35, 0, 0)), cloud(seed + vec3(0, 0.35, 0)), cloud(seed + vec3(0, 0, 0.35))) - base);
        normal = normalize(normal - uBump * (slope - normal * dot(slope, normal)));`,
      );
  });
  return material;
}
/** Un verre éclairé de l'intérieur : plein feu là où on le voit de face, plus sombre au bord. `shade` écrit cette lueur. */
function glowing(material: MeshPhysicalMaterial, lit: { value: number }, shade: string) {
  weave(material, `glow${shade}`, { uLit: lit }, (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOwn;\nuniform float uLit;")
      .replace("#include <emissivemap_fragment>", `{ float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);\nvec3 warm = vec3(0.0);\n${shade}\ntotalEmissiveRadiance = warm * uLit; }`);
  });
  return material;
}

/** Une chaise d'une seule bande cintrée : le chemin de profil, en profondeur et en hauteur, puis ses coins adoucis. */
function ribbon(THREE: Three, corners: readonly (readonly [number, number])[], wide: number, thick: number) {
  const path = new THREE.Path();
  corners.forEach(([z, y], i) => {
    const [before, after] = [corners[i - 1], corners[i + 1]];
    if (!before) return path.moveTo(z, y);
    if (!after) return path.lineTo(z, y);
    const near = ([a, b]: readonly [number, number], reach: number) => {
      const long = Math.hypot(a - z, b - y);
      return [z + ((a - z) / long) * reach, y + ((b - y) / long) * reach] as const;
    };
    path.lineTo(...near(before, 0.12));
    return path.quadraticCurveTo(z, y, ...near(after, 0.12));
  });
  const steps = 190;
  // Les points se serrent vers les deux bouts, là où les coins s'arrondissent.
  const places = Array.from({ length: steps + 1 }, (_, i) => 0.5 - 0.5 * Math.cos((i / steps) * Math.PI));
  const points = places.map((place) => path.getPointAt(place));
  const long = path.getLength();
  const sheets = [new THREE.BufferGeometry(), new THREE.BufferGeometry()] as const;
  const [skin, edge]: [number[][], number[][]] = [[[], [], [], []], [[], [], [], []]];
  const strip = (into: number[][], a: Point, b: Point, n: Point, u: number, first: boolean, flip: boolean) => {
    const k = (into[0]?.length ?? 0) / 3;
    into[0]?.push(...a, ...b);
    into[1]?.push(...n, ...n);
    into[2]?.push(u, 0, u, 1);
    if (!first) into[3]?.push(...(flip ? [k - 2, k, k - 1, k - 1, k, k + 1] : [k - 2, k - 1, k, k - 1, k + 1, k]));
  };
  for (const [face, side] of [[skin, 1], [skin, -1], [edge, 1], [edge, -1]] as const) {
    for (let i = 0; i <= steps; i++) {
      const [here, from, to] = [points[i], points[Math.max(0, i - 1)], points[Math.min(steps, i + 1)]];
      if (!here || !from || !to) continue;
      const span = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const [ny, nz] = [(to.x - from.x) / span, -(to.y - from.y) / span];
      // Les deux bouts s'arrondissent, comme une planche poncée.
      const reach = (places[i] ?? 0) * long;
      const end = Math.min(reach, long - reach);
      const half = wide / 2 - (end < 0.07 ? 0.07 - Math.sqrt(0.07 ** 2 - (0.07 - end) ** 2) : 0);
      const t = (thick / 2) * side;
      if (face === skin) strip(skin, [-half, here.y + ny * t, here.x + nz * t], [half, here.y + ny * t, here.x + nz * t], [0, ny * side, nz * side], reach, i === 0, side > 0);
      else strip(edge, [half * side, here.y - (ny * thick) / 2, here.x - (nz * thick) / 2], [half * side, here.y + (ny * thick) / 2, here.x + (nz * thick) / 2], [side, 0, 0], reach, i === 0, side < 0);
    }
  }
  sheets.forEach((geometry, i) => {
    const [position, normal, uv, index] = i ? edge : skin;
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position ?? [], 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal ?? [], 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv ?? [], 2));
    geometry.setIndex(index ?? []);
  });
  return sheets;
}

/** Un objet prêt à poser : ce qu'on voit, ce qui arrête la lumière, ce qui en donne, et ce qui reste de sa taille dans un casier. */
interface Model {
  node: Group;
  blocks: Block[];
  bulbs: Bulb[];
  wide: number;
  tall: number;
  turn: number;
  lit?: { value: number };
}
function tools({ THREE }: Pick<Stage, "THREE">) {
  const coat = (color: string, roughness = 0.4, more: object = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...more });
  const lacquer = (color: string) => coat(color, 0.42, { clearcoat: 1, clearcoatRoughness: 0.14 });
  const metal = (color: string, roughness = 0.3) => coat(color, roughness, { metalness: 1 });
  const wool = (color: string) => textured(coat(color, 1, { sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(color) }), [230, 230, 230], 1.1, 0.55);
  const timber = (color: string) => textured(coat(color, 0.55, { clearcoat: 0.35, clearcoatRoughness: 0.35 }), [70, 5, 70], 0.12, 0.55);
  const group = (...parts: (readonly [BufferGeometry, MeshPhysicalMaterial, Point?])[]) => {
    const node = new THREE.Group();
    for (const [geometry, material, at] of parts) {
      const mesh = new THREE.Mesh(geometry, material);
      if (at) mesh.position.set(...at);
      node.add(mesh);
    }
    return node;
  };
  return { THREE, coat, lacquer, metal, wool, timber, group };
}
type Kit = ReturnType<typeof tools>;
const block = (kind: Block["kind"], at: Point, half: Point, tint: string): Block => ({ kind, at, half, tint });

const MODELS: Record<string, (kit: Kit) => Model> = {
  clover: ({ THREE, lacquer, wool, group }) => {
    const clover = (profile: readonly (readonly [number, number])[]) => lobed(spun(THREE, profile, 64, 132), 132, (a) => 1 + 0.17 * Math.cos(3 * a + 0.4));
    return {
      node: group(
        [clover([[0, 0.375], [0.12, 0.372], [0.23, 0.378], [0.277, 0.41], [0.285, 0.455], [0.262, 0.505], [0.2, 0.53], [0.11, 0.528], [0.04, 0.508], [0, 0.498]]), wool("#14525f")],
        [clover([[0, 0], [0.12, 0], [0.208, 0.002], [0.22, 0.016], [0.2, 0.036], [0.125, 0.085], [0.088, 0.19], [0.105, 0.3], [0.175, 0.366], [0.18, 0.378]]), lacquer("#f3e2c2")],
        [new THREE.SphereGeometry(0.02, 24, 16), lacquer("#e4502b"), [0, 0.504, 0]],
      ),
      blocks: [block("drum", [0, 0.45, 0], [0.26, 0.075, 0.26], "#14525f"), block("drum", [0, 0.2, 0], [0.105, 0.18, 0.105], "#f3e2c2"), block("drum", [0, 0.012, 0], [0.2, 0.012, 0.2], "#f3e2c2")],
      bulbs: [],
      wide: 0.62,
      tall: 0.53,
      turn: 0.5,
    };
  },
  ribbon: ({ THREE, coat, lacquer, group }) => {
    const [skin, edge] = ribbon(THREE, [[-0.27, 0.012], [0.27, 0.012], [0.21, 0.46], [-0.19, 0.415], [-0.31, 0.93]], 0.42, 0.022);
    const plies = new THREE.DataTexture(new Uint8Array(Array.from({ length: 9 }, (_, i) => (i % 2 ? [128, 78, 40, 255] : [226, 176, 118, 255])).flat()), 1, 9);
    plies.colorSpace = THREE.SRGBColorSpace;
    plies.magFilter = THREE.NearestFilter;
    plies.minFilter = THREE.LinearFilter;
    plies.wrapS = THREE.RepeatWrapping;
    plies.needsUpdate = true;
    return {
      node: group([skin, lacquer("#fbf0da")], [edge, coat("#ffffff", 0.6, { map: plies })]),
      blocks: [
        block("box", [0, 0.014, 0], [0.2, 0.012, 0.25], "#fbf0da"),
        block("box", [0, 0.23, 0.235], [0.2, 0.2, 0.02], "#fbf0da"),
        block("box", [0, 0.435, 0], [0.2, 0.02, 0.2], "#fbf0da"),
        block("box", [0, 0.68, -0.25], [0.2, 0.24, 0.03], "#fbf0da"),
      ],
      bulbs: [],
      wide: 0.62,
      tall: 0.93,
      turn: -0.62,
    };
  },
  mushroom: ({ THREE, coat, group }) => {
    const lit = { value: 1 };
    const glass = (shade: string) => glowing(coat("#d2430f", 0.25, { clearcoat: 1, clearcoatRoughness: 0.05 }), lit, shade);
    return {
      node: group(
        [spun(THREE, [[0.05, 0.43], [0.16, 0.418], [0.262, 0.422], [0.29, 0.452], [0.272, 0.53], [0.2, 0.625], [0.1, 0.675], [0, 0.688]], 80), glass("warm = mix(vec3(0.95, 0.1, 0.0), vec3(2.3, 0.86, 0.2), pow(facing, 1.7) * smoothstep(0.36, 0.52, vOwn.y));")],
        [spun(THREE, [[0, 0], [0.13, 0], [0.158, 0.012], [0.15, 0.042], [0.085, 0.12], [0.058, 0.24], [0.062, 0.36], [0.1, 0.44]], 60), glass("warm = mix(vec3(0.42, 0.03, 0.0), vec3(1.9, 0.62, 0.12), smoothstep(0.05, 0.44, vOwn.y) * (0.35 + 0.65 * facing));")],
      ),
      blocks: [block("drum", [0, 0.2, 0], [0.06, 0.2, 0.06], "#d2430f"), block("drum", [0, 0.02, 0], [0.15, 0.02, 0.15], "#d2430f")],
      bulbs: [{ at: [0, 0.54, 0], radius: 0.235, tint: "#ffd2a8", power: 7 }],
      wide: 0.6,
      tall: 0.69,
      turn: 0,
      lit,
    };
  },
  discs: ({ THREE, coat, lacquer, group }) => {
    const lit = { value: 1 };
    const sizes = [0.11, 0.18, 0.232, 0.262, 0.272, 0.262, 0.232, 0.18, 0.11];
    const flat = (r: number, t: number) => new THREE.LatheGeometry([[0, -t], [r - t, -t], [r - t * 0.3, -t * 0.7], [r, 0], [r - t * 0.3, t * 0.7], [r - t, t], [0, t]].map(([x = 0, y = 0]) => new THREE.Vector2(x, y)), 96);
    // De l'opaline : la tranche garde un peu du feu que les faces reçoivent du cœur.
    const shade = "float r = length(vOwn.xz); warm = vec3(1.0, 0.6, 0.27) * (0.55 + 1.7 * pow(0.05 / max(r, 0.045), 0.9) * smoothstep(0.2, 0.9, abs(normalize(cross(dFdx(vOwn), dFdy(vOwn))).y)));";
    const disc = glowing(coat("#f6e6c9", 0.4, { clearcoat: 0.8, clearcoatRoughness: 0.12 }), lit, shade);
    return {
      node: group(
        ...sizes.map((r, i) => [flat(r, 0.009), disc, [0, 0.12 + i * 0.062, 0]] as const),
        [new THREE.CylinderGeometry(0.03, 0.03, 0.54, 32), glowing(coat("#fff3dc"), lit, "warm = vec3(3.2, 2.1, 1.15);"), [0, 0.365, 0]],
        [spun(THREE, [[0, 0], [0.12, 0], [0.135, 0.012], [0.12, 0.028], [0.045, 0.05], [0.032, 0.12]], 40), lacquer("#f3e2c2")],
        [new THREE.SphereGeometry(0.026, 32, 20), lacquer("#f3e2c2"), [0, 0.65, 0]],
      ),
      blocks: [block("drum", [0, 0.016, 0], [0.13, 0.016, 0.13], "#d9a557")],
      bulbs: [{ at: [0, 0.37, 0], radius: 0.2, tint: "#ffe3c2", power: 6 }],
      wide: 0.56,
      tall: 0.68,
      turn: 0,
      lit,
    };
  },
  balloon: ({ THREE, coat, metal, timber, group }) => {
    const gores = `float turn = atan(vOwn.z, vOwn.x) / 6.2831853 * 12.0;
      float odd = abs(fract(turn * 0.5) - 0.5) * 2.0;
      vec3 navy = vec3(0.022, 0.05, 0.2), cream = vec3(0.93, 0.82, 0.62);
      c = mix(navy, cream, clamp(0.5 + (odd - 0.5) / max(fwidth(odd), 1e-4), 0.0, 1.0));
      if (vOwn.y > 0.545) c = navy;`;
    const glaze = (paint: string) => textured(coat("#ffffff", 0.3, { clearcoat: 1, clearcoatRoughness: 0.08 }), [26, 26, 26], 0.05, 0.12, paint);
    const navy = "c = vec3(0.022, 0.05, 0.2);";
    const body = lobed(spun(THREE, [[0, 0.135], [0.06, 0.137], [0.105, 0.17], [0.178, 0.25], [0.232, 0.345], [0.242, 0.425], [0.205, 0.505], [0.13, 0.55], [0.06, 0.566], [0, 0.57]], 90, 144), 144, (a) => 1 - 0.034 * Math.abs(Math.cos(6 * a)) ** 8);
    return {
      node: group(
        [body, glaze(gores)],
        [new THREE.SphereGeometry(0.03, 32, 20), metal("#d9a557"), [0, 0.592, 0]],
        [pipe(THREE, [[0.19, 0.3, 0], [0.3, 0.325, 0], [0.345, 0.42, 0], [0.4, 0.485, 0]], [0.052, 0.036, 0.026, 0.021]), glaze(navy)],
        [pipe(THREE, [[-0.17, 0.5, 0], [-0.29, 0.525, 0], [-0.36, 0.43, 0], [-0.335, 0.32, 0], [-0.2, 0.28, 0]], [0.016, 0.017, 0.017, 0.016]), glaze(navy)],
        [new THREE.CylinderGeometry(0.085, 0.07, 0.085, 48), timber("#b9783d"), [0, 0.0425, 0]],
        ...[0, 1, 2, 3, 4, 5].map((i) => {
          const [x, z] = [Math.cos((i * Math.PI) / 3 + 0.3), Math.sin((i * Math.PI) / 3 + 0.3)];
          return [pipe(THREE, [[x * 0.08, 0.08, z * 0.08], [x * 0.092, 0.125, z * 0.092], [x * 0.108, 0.18, z * 0.108]], [0.0045, 0.0045], 8), metal("#d9a557")] as const;
        }),
      ),
      blocks: [block("egg", [0, 0.36, 0], [0.24, 0.215, 0.24], "#8b8ea0"), block("drum", [0, 0.045, 0], [0.08, 0.045, 0.08], "#b9783d")],
      bulbs: [],
      wide: 0.78,
      tall: 0.63,
      turn: -0.28,
    };
  },
  ninepins: ({ THREE, coat, metal, group }) => {
    const profile = [[0, 0], [0.045, 0], [0.056, 0.008], [0.066, 0.05], [0.086, 0.14], [0.09, 0.2], [0.074, 0.29], [0.047, 0.38], [0.043, 0.43], [0.056, 0.49], [0.056, 0.54], [0.035, 0.578], [0, 0.588]] as const;
    const bands = (body: string, ring: string) => `float y = vOwn.y;
      c = ${body};
      c = mix(c, ${ring}, max(cover(abs(y - 0.372) - 0.011), cover(abs(y - 0.412) - 0.011)));
      c *= mix(0.12, 1.0, line(abs(y - 0.452), 0.0022));`;
    const [cream, red, ink, oak] = ["vec3(0.94, 0.83, 0.64)", "vec3(0.72, 0.06, 0.02)", "vec3(0.022, 0.05, 0.2)", "vec3(0.5, 0.21, 0.06)"];
    const pins: readonly { at: Point; size: number; body: string; ring: string; tint: string }[] = [
      { at: [-0.15, 0, -0.06], size: 1.16, body: cream, ring: red, tint: "#f3e6cc" },
      { at: [0.045, 0, 0.1], size: 0.94, body: oak, ring: cream, tint: "#b8763a" },
      { at: [0.2, 0, -0.05], size: 0.76, body: ink, ring: cream, tint: "#2a3c78" },
    ];
    const node = new THREE.Group();
    for (const { at, size, body, ring } of pins) {
      const pin = group([spun(THREE, profile, 90, 64), textured(coat("#ffffff", 0.45, { clearcoat: 0.8, clearcoatRoughness: 0.12 }), [60, 4, 60], 0.04, body === oak ? 0.7 : 0.08, bands(body, ring))], [new THREE.SphereGeometry(0.017, 24, 16), metal("#d9a557"), [0, 0.6, 0]]);
      pin.position.set(...at);
      pin.scale.setScalar(size);
      node.add(pin);
    }
    return {
      node,
      blocks: pins.flatMap(({ at: [x, , z], size, tint }) => [block("drum", [x, 0.15 * size, z], [0.08 * size, 0.15 * size, 0.08 * size], tint), block("drum", [x, 0.45 * size, z], [0.05 * size, 0.15 * size, 0.05 * size], tint)]),
      bulbs: [],
      wide: 0.56,
      tall: 0.7,
      turn: 0,
    };
  },
  sheep: ({ THREE, wool, timber, group }) => {
    const [a, b] = [0.325, 0.2];
    // Un coussin plus carré qu'un œuf : le rayon à chaque hauteur, de -1 à 1.
    const girth = (y: number) => (1 - Math.abs(y) ** 2.7) ** (1 / 2.7);
    const count = 3000;
    const cream = wool("#f1e4cb");
    const curls = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0145, 0.0078, 5, 8), cream, count);
    const toss = dice(12);
    const [at, out, spin, size, matrix] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Matrix4()];
    const [front, tilt] = [new THREE.Vector3(0, 0, 1), new THREE.Quaternion()];
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count;
      const angle = i * 2.399963;
      const r = girth(y);
      at.set(Math.cos(angle) * r * a, y * b, Math.sin(angle) * r * a);
      out.set((Math.cos(angle) * r ** 1.7) / a, (Math.sign(y) * Math.abs(y) ** 1.7) / b, (Math.sin(angle) * r ** 1.7) / a).normalize();
      spin.setFromUnitVectors(front, out).multiply(tilt.setFromEuler(new THREE.Euler((toss() - 0.5) * 2.6, (toss() - 0.5) * 2.6, toss() * 6)));
      curls.setMatrixAt(i, matrix.compose(at.addScaledVector(out, (toss() - 0.3) * 0.014), spin, size.setScalar(0.85 + toss() * 0.5)));
    }
    curls.position.y = b + 0.045;
    const node = group([new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => new THREE.Vector2(girth(i / 16 - 1) * (a - 0.004), (i / 16 - 1) * (b - 0.004))), 48), cream, [0, b + 0.045, 0]], ...[0, 1, 2, 3].map((i) => [new THREE.SphereGeometry(0.036, 32, 20), timber("#7a4320"), [Math.cos(i * 1.5708 + 0.7) * 0.17, 0.034, Math.sin(i * 1.5708 + 0.7) * 0.17]] as const));
    node.add(curls);
    return { node, blocks: [block("egg", [0, b + 0.045, 0], [a + 0.02, b + 0.01, a + 0.02], "#f1e4cb")], bulbs: [], wide: 0.74, tall: 0.47, turn: 0 };
  },
  arches: ({ THREE, coat, group }) => {
    const colors = ["#e4502b", "#f5ab3a", "#f8ecd6", "#2c62ba", "#7d2348"];
    const wood = (color: string) => textured(coat(color, 0.6, { clearcoat: 0.25, clearcoatRoughness: 0.4 }), [9, 80, 80], 0.1, 0.12);
    const node = new THREE.Group();
    colors.forEach((color, i) => {
      const [R, leg] = [0.34 - i * 0.064, 0.1];
      const r = R - 0.06;
      const shape = new THREE.Shape();
      shape.moveTo(-R, 0).lineTo(-R, leg).absarc(0, leg, R, Math.PI, 0, true).lineTo(R, 0).lineTo(r, 0).lineTo(r, leg);
      shape.absarc(0, leg, r, 0, Math.PI, false).lineTo(-r, 0).lineTo(-R, 0);
      const arch = group([slab(THREE, shape, 0.15, 0.009, 40), wood(color), [0, 0, -0.075]]);
      arch.position.z = [0, 0.035, -0.02, 0.14, 0.3][i] ?? 0;
      arch.position.x = [0, 0, 0, 0.02, 0.17][i] ?? 0;
      arch.rotation.y = [0, 0, 0, 0.16, -0.5][i] ?? 0;
      node.add(arch);
    });
    const post = (x: number, tint: string) => block("box", [x, 0.12, 0], [0.095, 0.12, 0.08], tint);
    return { node, blocks: [post(-0.24, "#e08a4a"), post(0.24, "#e08a4a"), block("box", [0, 0.33, 0], [0.2, 0.1, 0.08], "#e4502b"), block("box", [0.17, 0.09, 0.3], [0.08, 0.09, 0.07], "#7d2348")], bulbs: [], wide: 0.72, tall: 0.45, turn: 0.32 };
  },
};

const LAMPS: readonly Lamp[] = [
  { size: [16, 9], at: [0, 9, 3], power: 1.7, tint: "#f4fbff", soft: 0.9 },
  { size: [3, 3], at: [-6.5, 5.6, 7], power: 14, tint: "#ffe9bf", soft: 0.8 },
  { size: [5, 12], at: [9, 1, 5], power: 0.9, tint: "#d9f2ea", soft: 0.9 },
];
const STUDIO: StudioOptions = { lamps: LAMPS, walls: "#97908a", lens: 34 };
const SHUT = 1;
const CAGE = 1.46;
const SLOT = 0.355;
const SHOTS = 192;

interface Ride {
  cart: readonly string[];
  away: boolean;
  held: string | null;
}

/** La façade en carreaux émaillés, percée de ses fenêtres. Chaque carreau penche un peu : aucun ne renvoie le même bout de ciel. */
function facade(THREE: Three, holes: { value: unknown }, roof: { value: number }, tile: { value: number }, signs: Record<string, { value: unknown }>) {
  const cut = `varying vec2 vPlace;
    uniform vec4 uHoles[5];
    uniform float uRoof;
    float wall(vec2 p) {
      float d = uRoof - p.y;
      for (int i = 0; i < 5; i++) {
        vec2 q = abs(p - uHoles[i].xy) - uHoles[i].zw + ${ROUND};
        d = min(d, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${ROUND});
      }
      return d;
    }`;
  const place = (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPlace;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.0)).xy;");
  };
  const glaze = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07 });
  weave(glaze, "facade", { uHoles: holes, uRoof: roof, uTile: tile, ...signs }, (shader) => {
    place(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${cut}\nuniform float uTile;\nuniform sampler2D uSign[4];\nuniform vec4 uAt[4];\n${NOISE}
float sign_(sampler2D map, vec4 at, vec2 p) {
  vec2 uv = (p - at.xy) / at.zw;
  return at.z > 0.0 && uv == clamp(uv, 0.0, 1.0) ? textureLod(map, uv, 0.0).a : 0.0;
}`)
      .replace(
        "#include <color_fragment>",
        `if (wall(vPlace) < 0.0) discard;
        vec2 size = vec2(uTile, uTile * 4.2), cell = vPlace / size, id = floor(cell), q = (fract(cell) - 0.5) * size, rim = size * 0.5 - abs(q);
        float tone = chance(id), seam = line(min(rim.x, rim.y), uTile * 0.075);
        diffuseColor.rgb = mix(vec3(0.052, 0.02, 0.011), vec3(0.096, 0.034, 0.016), tone);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.05, 0.02), 0.5 * grain(vPlace * vec2(9.0, 2.0)));
        diffuseColor.rgb = mix(vec3(0.028, 0.014, 0.01), diffuseColor.rgb, seam);
        float ink = max(max(sign_(uSign[0], uAt[0], vPlace), sign_(uSign[1], uAt[1], vPlace)), max(sign_(uSign[2], uAt[2], vPlace), sign_(uSign[3], uAt[3], vPlace)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.84, 0.68) * (0.94 + 0.08 * tone), ink * mix(0.5, 1.0, seam));`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, roughnessFactor, seam);")
      .replace(
        "#include <clearcoat_normal_fragment_maps>",
        `#include <clearcoat_normal_fragment_maps>
        vec2 lean = (vec2(chance(id + 3.1), chance(id + 9.7)) - 0.5) * vec2(0.07, 0.05);
        lean += sign(q) * exp(-rim / (uTile * 0.12)) * 0.34;
        clearcoatNormal = normalize(clearcoatNormal + vec3(lean, 0.0));
        normal = normalize(normal + vec3(lean, 0.0));`,
      )
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= seam;");
  });
  const shade = new THREE.MeshDepthMaterial();
  return { glaze, shade, cut, place };
}

/** Le bâtiment entier : la façade, les pièces, la gaine et son monte-charge. Il se mesure sur la page, et se remonte quand elle change de taille. */
async function building({ THREE, scene, camera, renderer }: Stage, root: RefObject<HTMLElement | null>, plan: RefObject<Plan | null>): Promise<Awaited<ReturnType<Build<Ride>>>> {
  const kit = tools({ THREE });
  const { lacquer, metal, coat, group } = kit;
  const aim = new THREE.Vector3(...SUN).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(aim).normalize();
  const over = aim.clone().cross(side);

  const sun = new THREE.DirectionalLight("#fff1d6", SUNLIGHT * Math.PI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 2.4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, sun.target);

  // La façade, et son double qui ne sert qu'à arrêter le soleil. L'étage des lampes y reste bouché : son store est baissé.
  const quads = (count: number) => ({ value: Array.from({ length: count }, () => new THREE.Vector4(0, 0, -1, -1)) });
  const [holes, open, roof, tile] = [quads(5), quads(5), { value: 0 }, { value: 0.05 }];
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  const [painting, spots] = [{ value: FLOORS.map((): Texture => blank) }, quads(FLOORS.length)];
  const { glaze, shade, cut, place } = facade(THREE, holes, roof, tile, { uSign: painting, uAt: spots });
  weave(shade, "shade", { uHoles: open, uRoof: roof }, (shader) => {
    place(shader);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${cut}`).replace("void main() {", "void main() {\nif (wall(vPlace) < 0.0) discard;");
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glaze);
  wall.receiveShadow = true;
  const mask = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  mask.castShadow = true;
  mask.customDepthMaterial = shade;
  for (const one of [wall, mask]) one.frustumCulled = false;
  scene.add(wall, mask);

  const cream = lacquer("#f8ecd6");
  const shadowed = <T extends Object3D>(node: T, cast = true) => {
    node.traverse((one) => {
      one.castShadow = cast;
      one.receiveShadow = true;
    });
    return node;
  };

  // Une forme d'attente, avec ses normales : sans elles, le programme préparé ne serait pas le bon.
  const plain = (): BufferGeometry => new THREE.PlaneGeometry(1, 1);
  // Un seul programme pour les quatre papiers peints : la pièce suivante n'en attend pas un nouveau.
  const papers = FLOORS.map(({ paper }, i) => `if (uRoom == ${i}) {${paper}\n}`).join("\n");
  const rooms = FLOORS.map((floor, i) => {
    const oven = kiln({ THREE, renderer });
    const here = { value: new THREE.Vector2(1, 1) };
    const paint = new THREE.MeshLambertMaterial();
    weave(paint, "room", { uBake: { value: oven.texture }, uHere: here, uRoom: { value: i } }, (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 aAt, aSpot;\nattribute float aFace;\nvarying vec2 vAt, vSpot;\nvarying float vFace;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = aAt;\nvSpot = aSpot;\nvFace = aFace;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec2 vAt, vSpot;\nvarying float vFace;\nuniform sampler2D uBake;\nuniform vec2 uHere;\nuniform int uRoom;\n${BAKED}\n${NOISE}\nvec3 paper(float face, vec2 p) {\n${papers}\nreturn vec3(0.0);\n}`)
        .replace("#include <color_fragment>", "diffuseColor.rgb = paper(vFace, vSpot);")
        .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse = diffuseColor.rgb * baked(uBake, floor(vFace + 0.5), vAt, uHere);")
        .replace("#include <envmap_fragment>", "");
    });
    const node = new THREE.Group();
    const box = new THREE.Mesh(plain(), paint);
    box.receiveShadow = true;
    const frame = shadowed(new THREE.Mesh(plain(), cream));
    node.add(box, frame);
    scene.add(node);
    return { floor, oven, here, node, box, frame, wide: 0, mirror: null as Texture | null };
  });

  const things = THINGS.map(({ id }, i) => {
    const model = MODELS[id]?.(kit);
    if (!model) throw new Error(id);
    const node = shadowed(model.node);
    const mirrors: MeshPhysicalMaterial[] = [];
    node.traverse((one) => {
      const { material } = one as Partial<Mesh>;
      if (material && !Array.isArray(material)) mirrors.push(material as MeshPhysicalMaterial);
    });
    scene.add(node);
    return { id, model, node, mirrors, room: i >> 1, left: i % 2 === 0, home: new THREE.Vector3(), slot: 0, size: 1, fit: 1, t: 0, spin: 0, indoors: false };
  });

  // La gaine, ses rails, son câble, et la cage.
  const hoist = new THREE.Group();
  const shaft = { value: new THREE.Vector2() };
  const extent = { value: new THREE.Vector2() };
  const plaster = new THREE.MeshLambertMaterial({ side: THREE.BackSide });
  weave(plaster, "shaft-wall", { uCage: shaft, uExtent: extent }, (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;\nvarying float vHigh;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 spot = modelMatrix * vec4(position, 1.0);\nvHigh = spot.y;\nvSpot = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpot;\nvarying float vHigh;\nuniform vec2 uCage, uExtent;\n${NOISE}`)
      .replace("#include <color_fragment>", `vec2 brick = vec2((vSpot.x + vSpot.z) * uExtent.x / 0.27, vHigh / 0.135);
        brick.x += 0.5 * mod(floor(brick.y), 2.0);
        vec2 rim = (0.5 - abs(fract(brick) - 0.5)) * vec2(0.27, 0.135);
        diffuseColor.rgb = vec3(0.86, 0.8, 0.66) * (0.93 + 0.1 * chance(floor(brick))) * mix(0.8, 1.0, line(min(rim.x, rim.y), 0.004));`)
      .replace(
        "#include <aomap_fragment>",
        `float side = (0.5 - abs(vSpot.x)) * uExtent.x, deep = 0.5 - vSpot.z;
        float open = mix(1.0, 0.42, smoothstep(0.0, 1.0, deep)) * mix(0.6, 1.0, smoothstep(0.0, 0.16, max(side, (1.0 - deep) * 0.5)));
        float behind = smoothstep(uCage.x - 0.14, uCage.x + 0.1, vHigh) * smoothstep(uCage.y + 0.14, uCage.y - 0.1, vHigh);
        reflectedLight.indirectDiffuse = diffuseColor.rgb * vec3(0.84, 0.9, 0.9) * open * (1.0 - 0.42 * behind * deep);`,
      )
      .replace("#include <envmap_fragment>", "");
  });
  const tube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), plaster);
  tube.receiveShadow = true;
  const mouth = shadowed(new THREE.Mesh(plain(), cream));
  const steel = metal("#c9cdca", 0.34);
  const brass = metal("#e0ac55", 0.26);
  const rod = new THREE.CylinderGeometry(1, 1, 1, 10);
  const rails = [-1, 1].map(() => shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.03), steel)));
  const cables = [0, 1, 2].map(() => shadowed(new THREE.Mesh(rod, metal("#6d6a66", 0.4))));
  const weight = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.42, 0.05), lacquer("#2b160d")));
  hoist.add(tube, mouth, ...rails, ...cables, weight);
  scene.add(hoist);

  const cage = new THREE.Group();
  const red = lacquer("#e4502b");
  scene.add(cage);
  const LATTICE = { posts: 7, rows: 3 };
  const gate = shadowed(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lacquer("#f3b23c"), LATTICE.posts + (LATTICE.posts - 1) * LATTICE.rows * 2));
  gate.frustumCulled = false;
  cage.add(gate);
  let breadth = 0.6;
  const fold = (opened: number) => {
    const { posts, rows } = LATTICE;
    const span = breadth * (1 - 0.86 * opened);
    const step = span / (posts - 1);
    const arm = (breadth / (posts - 1)) * 1.5;
    const rise = Math.sqrt(Math.max(arm * arm - step * step, 0));
    const [matrix, at, turn, size] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    const axis = new THREE.Vector3(0, 0, 1);
    let n = 0;
    for (let k = 0; k < posts; k++) gate.setMatrixAt(n++, matrix.compose(at.set(breadth / 2 - k * step, CAGE / 2, 0), turn.identity(), size.set(0.0075, CAGE - 0.09, 0.012)));
    for (let k = 0; k < posts - 1; k++) {
      for (let r = 0; r < rows; r++) {
        for (const way of [-1, 1]) {
          turn.setFromAxisAngle(axis, Math.atan2(rise * way, step));
          gate.setMatrixAt(n++, matrix.compose(at.set(breadth / 2 - (k + 0.5) * step, CAGE * (0.2 + 0.3 * r), 0.008), turn, size.set(arm, 0.0055, 0.004)));
        }
      }
    }
    gate.instanceMatrix.needsUpdate = true;
  };

  // Le treuil, sur le toit.
  const winch = new THREE.Group();
  const [wheel, drum] = [new THREE.Group(), 0.19];
  wheel.add(shadowed(new THREE.Mesh(new THREE.TorusGeometry(drum, 0.02, 14, 72), red)));
  wheel.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 28).rotateX(Math.PI / 2), brass)));
  for (let i = 0; i < 6; i++) {
    const spoke = shadowed(new THREE.Mesh(new THREE.BoxGeometry(drum, 0.016, 0.016), red));
    spoke.position.set((Math.cos((i * Math.PI) / 3) * drum) / 2, (Math.sin((i * Math.PI) / 3) * drum) / 2, 0);
    spoke.rotation.z = (i * Math.PI) / 3;
    wheel.add(spoke);
  }
  for (const z of [-0.07, 0.07]) {
    const leg = new THREE.Shape();
    leg.moveTo(-0.26, 0).lineTo(-0.2, 0).lineTo(0, 0.36).lineTo(0.2, 0).lineTo(0.26, 0).lineTo(0.035, 0.44).absarc(0, 0.42, 0.04, 0.4, Math.PI - 0.4, false).lineTo(-0.26, 0);
    const sheet = shadowed(new THREE.Mesh(slab(THREE, leg, 0.02, 0.004), lacquer("#2b160d")));
    sheet.position.z = z - 0.01;
    winch.add(sheet);
  }
  wheel.position.y = 0.4;
  winch.add(wheel);
  const coping = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.055, 0.12), cream));
  const deck = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, DEEP), coat("#cbb795", 0.9)));
  scene.add(winch, coping, deck);

  // Le titre, en lettres épaisses posées sur le toit.
  const sign = shadowed(new THREE.Mesh(plain(), [lacquer("#2b160d"), coat("#f0532f", 0.85)]));
  scene.add(sign);

  const generator = new THREE.PMREMGenerator(renderer);
  /** Ce que la pièce, une fois cuite, renvoie sur ses objets. */
  const reflect = (room: (typeof rooms)[number]) => {
    const space = new THREE.Scene();
    space.background = new THREE.Color("#fff4e6").multiplyScalar(room.floor.sky);
    space.add(room.box);
    room.box.position.copy(room.node.position);
    const { texture } = generator.fromScene(space, 0.02, 0.02, 20, { size: 256, position: new THREE.Vector3(room.node.position.x, room.node.position.y + 0.62, -0.42) });
    room.box.position.set(0, 0, 0);
    room.node.add(room.box);
    room.mirror = texture;
  };

  // Un matériau change de programme avec la taille de son reflet. Tout se prépare ici, pas quand l'objet paraît.
  const spare = generator.fromScene(new THREE.Scene(), 0, 0.1, 1, { size: 256 });
  const wear = (map: Texture | null) => things.forEach(({ mirrors }) => mirrors.forEach((material) => (material.envMap = map)));
  wear(spare.texture);
  await warm({ scene, camera, renderer });
  wear(null);
  renderer.setRenderTarget(spare);
  for (const { box } of rooms.slice(0, 1)) renderer.compile(box, camera, new THREE.Scene());
  renderer.setRenderTarget(null);
  spare.dispose();

  let known: Plan | null = null;
  let tall = 0;
  let unit = 300;
  let [middle, ground, slim, column] = [0, 0, 1, 0.3];
  let levels: number[] = [];
  /** La distance de l'œil à la façade. */
  let far = 4;
  const arrange = (next: Plan, height: number) => {
    known = next;
    unit = (next.rooms[0]?.h ?? 480) / HIGH;
    far = height / unit / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const [px, py] = [(x: number) => (x - next.wide / 2) / unit, (y: number) => -y / unit];
    tile.value = clamp(0.052, 13 / unit, 22 / unit);
    rooms.forEach((room, i) => {
      const box = next.rooms[i];
      if (!box) return;
      const wide = box.w / unit;
      room.node.position.set(px(box.x), py(box.y + box.h), 0);
      const hole = [room.node.position.x, room.node.position.y + HIGH / 2, wide / 2, HIGH / 2] as const;
      holes.value[i]?.set(...hole);
      if (i !== SHUT) open.value[i]?.set(...hole);
      const spread = Math.min(wide * 0.235, 0.66);
      const size = clamp(wide / 1.62, 0.7, 1);
      const pair = things.filter((thing) => thing.room === i);
      pair.forEach((thing) => {
        thing.home.set(room.node.position.x + (thing.left ? -spread : spread), room.node.position.y + 0.001, thing.left ? -0.56 : -0.5);
        thing.size = size;
      });
      if (Math.abs(room.wide - wide) < 0.01) return;
      room.wide = wide;
      room.box.geometry.dispose();
      room.box.geometry = shell(THREE, wide);
      room.frame.geometry.dispose();
      room.frame.geometry = trim(THREE, wide, HIGH, 0.045);
      room.frame.position.set(0, HIGH / 2, 0);
      const { tints, sky, sunny } = room.floor;
      const owned = <T extends { at: Point; owner?: 0 | 1 | 2 }>(list: (model: Model) => readonly T[], grow: (one: T) => T) =>
        pair.flatMap(({ model, home, left }) =>
          list(model).map((one) => ({ ...grow(one), at: [one.at[0] * size + home.x - room.node.position.x, one.at[1] * size, one.at[2] * size + home.z] as Point, owner: (left ? 1 : 2) as 1 | 2 })),
        );
      room.oven.start({
        size: [wide, HIGH, DEEP],
        tints,
        front: "#fff4e6",
        fill: sky,
        sun: sunny ? { from: SUN, tint: "#fff1d6", power: SUNLIGHT } : undefined,
        blocks: owned((model) => model.blocks, (one) => ({ ...one, half: [one.half[0] * size, one.half[1] * size, one.half[2] * size] })),
        bulbs: owned((model) => model.bulbs, (one) => ({ ...one, radius: one.radius * size })),
      });
      room.mirror = null;
    });

    roof.value = py(next.roof);
    const page = root.current;
    const from = page?.getBoundingClientRect();
    if (page && from) {
      page.querySelectorAll<HTMLElement>("h2[data-paint]").forEach((title, i) => {
        const { canvas, x, y, w, h } = stencil(title, from);
        painting.value[i]?.dispose();
        painting.value[i] = new THREE.CanvasTexture(canvas);
        spots.value[i]?.set(px(x), py(y + h), w / unit, h / unit);
      });
      const title = page.querySelector("h1");
      if (title) {
        const { canvas, x, y, h, fine } = stencil(title, from, 1.6);
        // La face avant est plus près de l'œil que la façade : on la réduit d'autant, pour qu'elle garde sa place sur la page.
        const front = 0.15;
        const near = 1 - front / far;
        const size = near / (fine * unit);
        const base = roof.value + 0.04;
        sign.geometry.dispose();
        sign.geometry = new THREE.ExtrudeGeometry(trace(THREE, canvas), { depth: front / size, bevelEnabled: false });
        sign.scale.setScalar(size);
        sign.position.set(px(x) * near, base + (py(y + h) - base) * near, 0);
      }
    }

    const { shaft, dock } = next;
    [middle, slim, ground] = [px(shaft.x), shaft.w / unit, py(shaft.y + shaft.h)];
    const drop = py(shaft.y) - ground;
    const hole = [middle, ground + drop / 2, slim / 2, drop / 2] as const;
    holes.value[4]?.set(...hole);
    open.value[4]?.set(...hole);
    extent.value.set(slim, drop);
    tube.scale.set(slim + 0.02, drop, 0.66);
    tube.position.set(middle, ground + drop / 2, -0.331);
    mouth.geometry.dispose();
    mouth.geometry = trim(THREE, slim, drop, 0.045);
    mouth.position.set(middle, ground + drop / 2, 0);
    rails.forEach((rail, i) => {
      rail.scale.y = drop;
      rail.position.set(middle + (i ? 1 : -1) * (slim / 2 - 0.018), ground + drop / 2, -0.3);
    });
    levels = [0, ...rooms.map((room) => room.node.position.y), Math.max(ground + 0.06, py(dock.y + dock.h / 2) - CAGE / 2)];
    levels[0] = Math.max(py(shaft.y) - CAGE - 0.2, levels[1] ?? 0);
    winch.scale.setScalar(clamp(slim * 1.6, 0.72, 1.3));
    winch.position.set(middle - drum * winch.scale.x, roof.value + 0.012, -0.3);
    const span = next.wide / unit + 2;
    coping.scale.x = deck.scale.x = span;
    coping.position.set(0, roof.value + 0.012, 0.03);
    deck.position.set(0, roof.value - 0.012, -DEEP / 2);

    // La cage remplit la gaine : quatre rangs de deux casiers.
    breadth = slim - 0.1;
    column = breadth / 2;
    cage.traverse((one) => (one as Partial<Mesh>).geometry !== gate.geometry && (one as Partial<Mesh>).geometry?.dispose());
    cage.clear();
    const bar = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
    const post = (x: number, z: number) => [bar(0.022, CAGE, 0.022), red, [x, CAGE / 2, z]] as const;
    const plate = (y: number, h: number, material: MeshPhysicalMaterial) => [bar(breadth + 0.02, h, 0.42), material, [0, y, -0.25]] as const;
    const half = breadth / 2;
    cage.add(
      shadowed(
        group(
          post(-half, -0.045), post(half, -0.045), post(-half, -0.455), post(half, -0.455),
          plate(0.012, 0.024, red), plate(CAGE - 0.012, 0.024, red),
          ...[1, 2, 3].map((row) => plate(0.024 + row * SLOT, 0.01, red)),
          [bar(0.012, CAGE - 0.04, 0.012), red, [0, CAGE / 2, -0.05]],
          [bar(0.012, CAGE - 0.04, 0.012), red, [0, CAGE / 2, -0.45]],
          [bar(0.16, 0.035, 0.06), steel, [0, CAGE + 0.014, -0.3]],
        ),
      ),
      gate,
    );
    gate.position.z = -0.022;
    for (const thing of things) thing.fit = (Math.min((column * 0.86) / thing.model.wide, (SLOT * 0.84) / thing.model.tall)) / thing.size;
    weight.scale.x = slim * 0.3;
  };

  const lift = { y: 0, v: 0, sag: 0, kick: 0, gate: 0, set: false };
  const [place3, goal3] = [new THREE.Vector3(), new THREE.Vector3()];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;

  return (shot, { cart, away, held }) => {
    const { delta, at, pointer, still } = shot;
    const [page, layout] = [root.current, plan.current];
    if (!page || !layout) return true;
    // L'image a sa propre finesse : tout se compte ici en pixels de la page.
    const [width, height] = [layout.wide, (shot.height * layout.wide) / shot.width];
    if (layout !== known || height !== tall) arrange(layout, (tall = height));
    const { top } = page.getBoundingClientRect();
    const eye = (top - height / 2) / unit;

    // La cuisson avance pendant que la page vit : d'abord la pièce la plus proche.
    const raw = rooms.filter((room) => !room.mirror).sort((a, b) => Math.abs(a.node.position.y - eye) - Math.abs(b.node.position.y - eye));
    for (const room of still ? raw : raw.slice(0, 1)) {
      do room.oven.shoot(6);
      while (still && room.oven.shot() < SHOTS);
      if (room.oven.shot() >= SHOTS) reflect(room);
    }

    // L'œil recule jusqu'à ce qu'une mesure de façade fasse exactement sa taille sur la page. Le pointeur le décale sans que la façade bouge.
    const [dx, dy] = still ? [0, 0] : [pointer.x * 0.34, pointer.y * 0.2];
    camera.position.set(dx, eye + dy, far);
    camera.setViewOffset(width, height, -dx * unit, dy * unit, width, height);

    const reach = Math.hypot(width, height) / unit / 2 + 0.7;
    const shadow = sun.shadow.camera;
    if (Math.abs(shadow.right - reach) > 0.01) {
      Object.assign(shadow, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 16 });
      shadow.updateProjectionMatrix();
    }
    // Le soleil avance d'un point entier de sa carte à la fois : les ombres ne grésillent pas.
    const dot = (reach * 2) / 2048;
    place3.set(0, eye, -0.2);
    const [a, b] = [place3.dot(side), place3.dot(over)];
    place3.addScaledVector(side, Math.round(a / dot) * dot - a).addScaledVector(over, Math.round(b / dot) * dot - b);
    sun.target.position.copy(place3);
    sun.position.copy(place3).addScaledVector(aim, 8);
    const [spanX, spanY] = [width / unit + 3, height / unit + 4];
    wall.scale.set(spanX, spanY, 1);
    mask.scale.set(spanX, spanY, 1);
    wall.position.set(0, eye, 0);
    mask.position.set(0, eye, -0.012);
    rooms.forEach((room) => (room.node.visible = Math.abs(room.node.position.y + HIGH / 2 - eye) < height / unit / 2 + HIGH));

    // Le monte-charge vient à l'étage de la personne, attend ce qu'on lui apporte, puis repart grille fermée.
    const beat = Math.round(clamp(at, 0, levels.length - 1));
    const want = away ? ground - CAGE - 0.4 : (levels[beat] ?? 0);
    if (!lift.set) Object.assign(lift, { y: want, set: true });
    const busy = things.some(({ t }) => t > 0.001 && t < 0.999);
    const gap = want - lift.y;
    if (still) Object.assign(lift, { y: want, v: 0, sag: 0, kick: 0, gate: 1 });
    else {
      if (Math.abs(gap) > 0.004 && !busy && lift.gate < 0.04) {
        const pace = Math.sign(gap) * Math.min(9, Math.sqrt(2 * 6.5 * Math.abs(gap)));
        lift.v += clamp(pace - lift.v, -11 * delta, 11 * delta);
        if (Math.abs(lift.v * delta) >= Math.abs(gap)) lift.v = gap / Math.max(delta, 0.001);
        lift.y += lift.v * delta;
      } else if (Math.abs(gap) <= 0.004) {
        lift.y = want;
        lift.v = 0;
      }
      const rest = Math.abs(gap) <= 0.004 || busy;
      lift.gate = clamp(lift.gate + (rest && !away ? 2.4 : -3.2) * delta);
      lift.kick += (-lift.sag * 190 - lift.kick * 11) * delta;
      lift.sag += lift.kick * delta;
    }
    const level = lift.y + lift.sag;
    cage.position.set(middle, level, 0);
    shaft.value.set(level, level + CAGE);
    fold(ramp(0, 1, lift.gate));
    const pulley = winch.position.y + 0.4 * winch.scale.x;
    const swing = drum * winch.scale.x;
    wheel.rotation.z = lift.y / drum;
    const low = clamp(roof.value + ground - lift.y - 0.6, ground + 0.24, roof.value - 0.5);
    const shy = middle - slim * 0.31;
    weight.position.set(shy, low, -0.6);
    const runs = [[level + CAGE, pulley, middle, -0.3], [roof.value, pulley, middle - swing * 2, -0.3], [low + 0.2, roof.value, shy, -0.6]] as const;
    runs.forEach(([from, to, x, z], i) => {
      cables[i]?.scale.set(0.006, Math.max(0.01, to - from), 0.006);
      cables[i]?.position.set(x, (from + to) / 2, z);
    });

    let moving = lift.gate > 0.001 && lift.gate < 0.999;
    for (const thing of things) {
      const { model, node, home, mirrors } = thing;
      const n = cart.indexOf(thing.id);
      if (n >= 0) thing.slot = n;
      const goal = n >= 0 ? 1 : 0;
      if (still || (away === false && goal === 0 && thing.t === 1 && lift.y < ground - 0.5)) thing.t = goal;
      else if (goal !== thing.t && (thing.t > 0.001 && thing.t < 0.999 || lift.gate > 0.7)) {
        const before = thing.t;
        thing.t = clamp(thing.t + (goal ? 1 : -1) * (delta / 1.25));
        if (before < 0.94 && thing.t >= 0.94 && goal) lift.kick -= 0.22;
        moving = true;
      } else if (goal !== thing.t) moving = true;
      const t = thing.t;
      // Vue de côté, la cage cache son bord gauche : les objets s'écartent un peu pour rester visibles.
      goal3.set(middle * (1 + 0.14 / far) + (thing.slot % 2 ? column / 2 : -column / 2), level + 0.026 + Math.floor(thing.slot / 2) * SLOT + (thing.slot > 1 ? 0.004 : 0), -0.24);
      const [out, across, into] = [ramp(0, 0.34, t), ramp(0.2, 0.76, t), ramp(0.7, 1, t)];
      node.position.set(mix(home.x, goal3.x, across), mix(home.y, goal3.y, ramp(0.08, 0.76, t)) + 0.12 * Math.sin(Math.PI * t), mix(mix(home.z, 0.46, out), goal3.z, into));
      node.scale.setScalar(thing.size * mix(1, thing.fit, ramp(0.15, 0.8, t)));
      thing.spin = held === thing.id && !still ? thing.spin + delta * 0.9 : thing.spin * Math.exp(-delta * 3);
      if (Math.abs(thing.spin) > 0.002) moving = true;
      node.rotation.y = model.turn + thing.spin + Math.PI * 2 * ramp(0.05, 0.95, t);
      node.visible = Math.abs(node.position.y + 0.3 - eye) < height / unit / 2 + 0.8;
      const room = rooms[thing.room];
      const present = 1 - (model.lit ? ramp(0.02, 0.2, t) : ramp(0.06, 0.4, t));
      if (model.lit) model.lit.value = present;
      if (room) room.here.value[thing.left ? "x" : "y"] = present;
      const indoors = t < 0.3 && Boolean(room?.mirror);
      for (const material of mirrors) material.envMap = indoors ? (room?.mirror ?? null) : null;
    }
    return moving || raw.length > 0 || Math.abs(gap) > 0.004 || Math.abs(lift.sag) + Math.abs(lift.kick) > 0.0008;
  };
}

function Tag({ thing, taken, onTake, onHold }: { thing: Thing; taken: boolean; onTake: () => void; onHold: (held: boolean) => void }) {
  return (
    <li className="flex flex-col justify-between gap-3 text-(--cream) lg:flex-row lg:items-end lg:gap-5 lg:px-2" onPointerEnter={() => onHold(true)} onPointerLeave={() => onHold(false)}>
      <div>
        <h3 className="text-[1.25rem] leading-tight font-bold max-[22rem]:text-[1.0625rem] md:text-[1.6rem]">{thing.name}</h3>
        <p className="mt-0.5 text-[0.9rem] leading-snug md:text-[1rem]">
          {thing.kind}, par {thing.by}
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-2 md:flex-row md:items-center md:gap-4">
        <bdi className="text-[1.1rem] font-bold tabular-nums md:text-[1.25rem]">{euros.format(thing.price)}</bdi>
        <button
          type="button"
          aria-pressed={taken}
          aria-label={`Prendre ${thing.name}`}
          onClick={onTake}
          onFocus={() => onHold(true)}
          onBlur={() => onHold(false)}
          className="min-h-11 cursor-pointer rounded-full bg-(--cream) px-5 text-[1rem] font-bold text-(--ink) outline-offset-3 transition-[background-color,color] duration-200 hover:bg-[#fff] focus-visible:outline-3 focus-visible:outline-(--cream) aria-pressed:bg-[#b23512] aria-pressed:text-[#fff]"
        >
          {taken ? "Reposer" : "Prendre"}
        </button>
      </div>
    </li>
  );
}

export function SpatialMarketplace() {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const plan = usePlan(root);
  const { step, read } = useBeats(root);
  const [cart, setCart] = useState<string[]>([]);
  const [held, setHeld] = useState<string | null>(null);
  const [away, setAway] = useState(false);
  const status = useStudio(host, { ...STUDIO, read }, (stage) => building(stage, root, plan), { cart, away, held });

  const chosen = cart.flatMap((id) => THINGS.filter((thing) => thing.id === id));
  const total = euros.format(chosen.reduce((sum, { price }) => sum + price, 0));
  const count = `${cart.length} objet${cart.length > 1 ? "s" : ""}`;
  const toggle = (id: string) => {
    if (away) return;
    setCart((list) => (list.includes(id) ? list.filter((one) => one !== id) : [...list, id]));
  };
  useEffect(() => {
    if (!away) return;
    const back = setTimeout(() => {
      setCart([]);
      setAway(false);
    }, 3200);
    return () => clearTimeout(back);
  }, [away]);

  return (
    <div
      ref={root}
      style={PALETTE}
      className="relative overflow-x-clip bg-(--sky) font-['Gabarito_Variable',ui-rounded,system-ui,sans-serif] text-(--ink) [--gap:clamp(0.75rem,3vw,3rem)] [--gut:clamp(0.875rem,4.6vw,5rem)] [--shaft:clamp(4.4rem,18vw,16.5rem)] text-balance"
    >
      <div className="sticky top-0 h-lvh overflow-clip">
        <div ref={host} className="absolute inset-x-0 top-0 h-svh" />
      </div>
      <main className="relative -mt-[100lvh]">
        <section data-beat className="flex min-h-[80svh] flex-col justify-between gap-[5svh] px-(--gut) pt-[max(5.5rem,11svh)] max-lg:landscape:pt-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between max-lg:landscape:flex-row max-lg:landscape:justify-between">
            <div className="max-w-[25rem] text-[1.15rem] leading-snug font-medium md:text-[1.4rem] max-lg:landscape:text-[1.15rem]">
              <p>Une place de marché tenue par huit ateliers. Vous descendez, le monte-charge porte vos achats.</p>
              <a href="#floor-4" className="mt-5 inline-flex min-h-12 items-center rounded-full bg-(--ink) px-6 text-[1.05rem] font-bold text-(--cream) outline-offset-3 transition-colors duration-200 hover:bg-[#b23512] focus-visible:outline-3 focus-visible:outline-(--ink)">
                Descendre
              </a>
            </div>
            <nav aria-label="Étages">
              <ul className="grid grid-cols-2 gap-x-8 text-[1.15rem] font-bold sm:grid-cols-1 md:text-[1.4rem] max-lg:landscape:grid-cols-2 max-lg:landscape:text-[1.15rem]">
                {[...FLOORS.map(({ name }, i) => [`floor-${4 - i}`, 4 - i, name] as const), ["dock", 0, "Le quai"] as const].map(([id, level, name]) => (
                  <li key={id}>
                    <a href={`#${id}`} className="flex min-h-9 items-center gap-3 whitespace-nowrap decoration-3 underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-3 focus-visible:outline-(--ink)">
                      <span className="w-[1ch]">{level}</span>
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <h1 className={`mb-[-0.005em] text-[22.5vw] leading-[0.81] font-extrabold tracking-[-0.045em] md:text-[min(20.5vw,33svh)] max-lg:landscape:text-[min(10.5vw,24svh)] ${status === "ready" ? "opacity-0" : ""}`}>
            Quatre <br className="max-lg:landscape:hidden" />étages
          </h1>
        </section>

        <div data-roof className={`relative ${status === "ready" ? "" : "bg-(--tile)"}`}>
          <div data-shaft className="absolute top-10 right-(--gut) bottom-[6svh] w-(--shaft) md:top-14" />
          <div className="pt-6 pr-[calc(var(--gut)+var(--shaft)+var(--gap))] pl-(--gut)">
            {FLOORS.map(({ name, note, tints }, i) => (
              <section key={name} data-beat id={`floor-${4 - i}`} aria-labelledby={`name-${4 - i}`} className="flex min-h-svh scroll-mt-0 flex-col justify-center py-[7svh]">
                <div className="flex flex-col gap-2 text-(--cream) md:flex-row md:items-end md:justify-between md:gap-10">
                  <h2 id={`name-${4 - i}`} data-paint className={`flex items-end gap-[0.18em] text-[2.6rem] leading-[0.85] font-extrabold tracking-[-0.035em] md:text-[clamp(3.6rem,7.4vw,7.5rem)] ${status === "ready" ? "opacity-0" : ""}`}>
                    <span>{4 - i}</span>
                    <span>{name}</span>
                  </h2>
                  <p className="max-w-[24rem] text-[1rem] leading-snug md:pb-1 md:text-[1.15rem]">{note}</p>
                </div>
                <div data-room className="my-6 h-[clamp(15rem,36svh,21rem)] md:my-9 md:h-[clamp(17rem,56svh,40rem)] max-lg:landscape:my-5 max-lg:landscape:h-[56svh]" style={status === "ready" ? undefined : { background: tints[0], borderRadius: "3rem" }} />
                <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:gap-x-10">
                  {THINGS.slice(i * 2, i * 2 + 2).map((thing) => (
                    <Tag key={thing.id} thing={thing} taken={cart.includes(thing.id)} onTake={() => toggle(thing.id)} onHold={(on) => setHeld(on ? thing.id : null)} />
                  ))}
                </ul>
              </section>
            ))}
            <section data-beat id="dock" aria-labelledby="name-dock" className="flex min-h-svh flex-col justify-center py-[8svh]">
              <div data-dock className="flex flex-col rounded-[1.75rem] md:min-h-[56svh] bg-(--cream) p-5 md:rounded-[2.75rem] md:p-10">
                <h2 id="name-dock" className="text-[2.6rem] leading-[0.9] font-extrabold tracking-[-0.035em] md:text-[clamp(3rem,6vw,6rem)]">
                  Le quai
                </h2>
                {chosen.length === 0 ? (
                  <p className="mt-5 max-w-[26rem] text-[1.1rem] leading-snug">{away ? "" : "Votre monte-charge est arrivé vide. Remontez d’un étage\u00a0: tout peut encore descendre."}</p>
                ) : (
                  <>
                    <ul className="mt-6">
                      {chosen.map((thing) => (
                        <li key={thing.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b-2 border-(--ink)/15 py-1.5 text-[1.05rem] md:text-[1.2rem]">
                          <span className="font-bold">{thing.name}</span>
                          <span className="flex items-center gap-4">
                            <bdi className="tabular-nums">{euros.format(thing.price)}</bdi>
                            <button type="button" aria-label={`Reposer ${thing.name}`} onClick={() => toggle(thing.id)} className="min-h-11 cursor-pointer font-bold text-[#b23512] underline decoration-2 underline-offset-4 outline-offset-2 hover:text-(--ink) focus-visible:outline-3 focus-visible:outline-(--ink)">
                              Reposer
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 flex items-baseline justify-between gap-4 text-[1.5rem] font-extrabold md:text-[2.2rem]">
                      <span>Total</span>
                      <bdi className="tabular-nums">{total}</bdi>
                    </p>
                    <button type="button" onClick={() => setAway(true)} className="mt-5 min-h-13 w-full cursor-pointer rounded-full bg-(--ink) px-6 text-[1.1rem] font-bold text-(--cream) outline-offset-3 transition-colors duration-200 hover:bg-(--lift) focus-visible:outline-3 focus-visible:outline-(--ink)">
                      Commander
                    </button>
                  </>
                )}
                <p role="status" className="mt-4 min-h-[1.4em] text-[1rem] leading-snug font-medium">
                  {away ? "Commande notée\u00a0: le monte-charge part au sous-sol. C’est une démonstration, rien ne sera livré ni payé." : chosen.length > 0 ? `${count} dans le monte-charge.` : ""}
                </p>
              </div>
            </section>
          </div>
          <footer className="relative bg-(--ink) px-(--gut) py-8 text-[1rem] leading-snug text-(--cream)">
            <p className="max-w-[46rem]">Page de démonstration. Les ateliers, les objets et les prix sont inventés.</p>
          </footer>
        </div>
      </main>
      <p className="sr-only" aria-live="polite">
        {step > 0 && step < 5 && cart.length > 0 ? `${count} dans le monte-charge, ${total}.` : ""}
      </p>
    </div>
  );
}
