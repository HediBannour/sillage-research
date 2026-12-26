"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import type { IUniform } from "three";
import { between, clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { reframe, useStudio, type Stage, type Shot, type StudioOptions } from "@/lib/sillage/pages/studio";

const PALETTE = { "--page": "#ff6a13", "--ink": "#1b0c04", "--paper": "#fff3e2", "--glaze": "#1f35d6" } as CSSProperties;

type Point = readonly [number, number];
type Part = "at" | "into" | "out";
/** Un point du trait, en centimètres : son rayon et sa hauteur, puis ses deux bras. */
type Knot = Readonly<Record<Part, Point>>;
type Line = readonly Knot[];
const NAMES = ["Pied", "Ventre", "Col", "Lèvre"] as const;
const SHAPES: readonly { name: string; line: Line }[] = [
  {
    name: "Vase",
    line: [
      { at: [4.4, 0], into: [0, 0], out: [3.4, 1.1] },
      { at: [9, 10.6], into: [0.1, -4.6], out: [-0.1, 4.8] },
      { at: [3.2, 20.2], into: [0.1, -3.4], out: [-0.05, 1.9] },
      { at: [5.2, 24.6], into: [-1.5, -1.3], out: [0, 0] },
    ],
  },
  {
    name: "Bouteille",
    line: [
      { at: [4.3, 0], into: [0, 0], out: [1.1, 1.2] },
      { at: [5.4, 8.6], into: [0, -3.6], out: [0, 4.4] },
      { at: [1.7, 20.4], into: [0, -4.4], out: [0, 2.6] },
      { at: [2.2, 27], into: [-0.4, -1.6], out: [0, 0] },
    ],
  },
  {
    name: "Bol",
    line: [
      { at: [3.8, 0], into: [0, 0], out: [3, 0.5] },
      { at: [9, 4.8], into: [-1, -2.2], out: [0.8, 1.8] },
      { at: [10.6, 9], into: [-0.4, -1.4], out: [0.2, 0.8] },
      { at: [11.1, 11.4], into: [-0.2, -0.8], out: [0, 0] },
    ],
  },
  {
    name: "Carafe",
    line: [
      { at: [9.6, 0], into: [0, 0], out: [2, 1.8] },
      { at: [8.4, 7.4], into: [2.2, -1.9], out: [-3.4, 2.9] },
      { at: [2.3, 18], into: [0, -3.8], out: [0, 2.2] },
      { at: [4.4, 23.6], into: [-1.6, -1.2], out: [0, 0] },
    ],
  },
];
const VASE = SHAPES[0]?.line ?? [];
/** La série : un nom, puis ce que devient chaque mesure du trait, en rayon et en hauteur. */
const SIZES = [
  { name: "Gobelet", scale: [0.46, 0.4] },
  { name: "Coupe", scale: [1.12, 0.34] },
  { name: "Vase", scale: [1, 1] },
  { name: "Flûte", scale: [0.56, 1.3] },
  { name: "Jarre", scale: [1.42, 1.62] },
] as const;
const MAIN = 2;
/** Les trois personnes qui tirent sur le même trait : leur point, ce qu'elles déplacent, et leur moment dans la lecture. */
const GUESTS = [
  { name: "Inès", knot: 1, pull: [2.5, -1.2], from: 2.42, look: "bg-(--glaze) text-(--paper)" },
  { name: "Tom", knot: 2, pull: [-0.8, 1.9], from: 2.62, look: "bg-(--ink) text-(--paper)" },
  { name: "Aya", knot: 3, pull: [2.6, 3.4], from: 2.8, look: "bg-(--paper) text-(--ink)" },
] as const;

/** Déplace un point ou un bras, sans jamais croiser le point voisin. */
function pull(line: Line, index: number, part: Part, [r, y]: Point): Line {
  return line.map((knot, i) => {
    if (i !== index) return knot;
    if (part === "at") {
      const [below, above] = [line[i - 1]?.at[1] ?? -2, line[i + 1]?.at[1] ?? 38];
      return { ...knot, at: [clamp(r, 1.2, 14), i === 0 ? 0 : clamp(y, below + 1.6, above - 1.6)] };
    }
    const way = part === "out" ? 1 : -1;
    const arm: Point = [clamp(r - knot.at[0], -9, 9), way * clamp((y - knot.at[1]) * way, 0.3, 9)];
    // Les deux bras d'un point restent dans le même axe : le trait ne casse pas.
    const other = part === "out" ? "into" : "out";
    const ratio = -Math.hypot(...knot[other]) / Math.hypot(...arm);
    return { ...knot, [part]: arm, [other]: [arm[0] * ratio, arm[1] * ratio] };
  });
}
const resize = (line: Line, [kr, ky]: Point): Line =>
  line.map(({ at, into, out }) => ({ at: [at[0] * kr, at[1] * ky], into: [into[0] * kr, into[1] * ky], out: [out[0] * kr, out[1] * ky] }));
const flat = (line: Line) => line.flatMap(({ at, into, out }) => [...at, ...into, ...out]);

const PER_SPAN = 24;
/** Le trait, point par point : rayon, hauteur, puis direction. */
function trace(values: ArrayLike<number>): number[][] {
  const read = (i: number) => values[i] ?? 0;
  const points: number[][] = [];
  for (let span = 0; span < 3; span++) {
    const [a, b] = [span * 6, span * 6 + 6];
    const curve = [0, 1].map((axis) => [read(a + axis), read(a + axis) + read(a + 4 + axis), read(b + axis) + read(b + 2 + axis), read(b + axis)]);
    for (let i = span ? 1 : 0; i <= PER_SPAN; i++) {
      const t = i / PER_SPAN;
      const s = 1 - t;
      points.push([
        ...curve.map(([p = 0, q = 0, u = 0, v = 0]) => s * s * s * p + 3 * s * s * t * q + 3 * s * t * t * u + t * t * t * v),
        ...curve.map(([p = 0, q = 0, u = 0, v = 0]) => 3 * s * s * (q - p) + 6 * s * t * (u - q) + 3 * t * t * (v - u)),
      ]);
    }
  }
  return points;
}
const FLOOR_THICK = 0.8;
/** Ce que l'objet mesure vraiment : hauteur et diamètre en centimètres, contenance en litres. */
function measure(line: Line, wall: number) {
  let [wide, litres, last] = [0, 0, FLOOR_THICK];
  const points = trace(flat(line));
  for (const [r = 0, y = 0, dr = 0, dy = 1] of points) {
    wide = Math.max(wide, r * 2);
    const long = Math.hypot(dr, dy) || 1;
    const [inner, level] = [Math.max(0, r - (dy / long) * wall), y + (dr / long) * wall];
    if (level > last) {
      litres += (Math.PI * inner * inner * (level - last)) / 1000;
      last = level;
    }
  }
  return { high: line.at(-1)?.at[1] ?? 0, wide, litres };
}

const HALF = 3 * PER_SPAN + 1 + 2 + 5;
const COUNT = HALF * 2;
const LIP = 5;
/** Le tour complet de la paroi, du dessous jusqu'au fond en passant par la lèvre : rayon, hauteur et normale, une ligne de texture par pièce. */
function wrap(values: ArrayLike<number>, wall: number, table: Float32Array, row: number) {
  const outside: Point[] = [[0, 0]];
  const inside: Point[] = [[0, FLOOR_THICK]];
  const points = trace(values);
  points.forEach(([r = 0, y = 0, dr = 0, dy = 1], i) => {
    const long = Math.hypot(dr, dy) || 1;
    const [nr, ny] = [dy / long, -dr / long];
    if (i === 0) {
      outside.push([r * 0.93, 0]);
      inside.push([Math.max(0.05, r * 0.8), FLOOR_THICK]);
    }
    outside.push([r, Math.max(y, 0)]);
    inside.push([Math.max(0.05, r - nr * wall), Math.max(FLOOR_THICK, y - ny * wall)]);
    if (i < points.length - 1) return;
    const [cr, cy] = [r - (nr * wall) / 2, y - (ny * wall) / 2];
    for (let j = 1; j <= LIP; j++) {
      const a = (j / (LIP + 0.5)) * (Math.PI / 2);
      const [side, up] = [(Math.cos(a) * wall) / 2, (Math.sin(a) * wall) / 2];
      outside.push([cr + nr * side - ny * up, cy + ny * side + nr * up]);
      inside.push([cr - nr * side - ny * up, cy - ny * side + nr * up]);
    }
  });
  const loop = [...outside, ...inside.reverse()];
  const start = row * (COUNT + 1) * 4;
  loop.forEach(([r, y], i) => {
    const [r0, y0] = loop[Math.max(0, i - 1)] ?? [r, y];
    const [r1, y1] = loop[Math.min(loop.length - 1, i + 1)] ?? [r, y];
    const long = Math.hypot(r1 - r0, y1 - y0) || 1;
    // Dix centimètres font une unité de la scène.
    table.set([r / 10, y / 10, (y1 - y0) / long, (r0 - r1) / long], start + i * 4);
  });
}

const LATHE = `
uniform highp sampler2D uLoop;
varying vec4 vPot;
varying float vTurn;
void lathe(vec3 key, out vec3 place, out vec3 side) {
  int k = int(key.x + 0.5);
  vec4 here = texelFetch(uLoop, ivec2(k, gl_InstanceID), 0);
  vec4 state = texelFetch(uLoop, ivec2(${COUNT}, gl_InstanceID), 0);
  float angle = -key.y * state.x;
  float c = cos(angle), s = sin(angle);
  place = vec3(here.x * c, here.y, here.x * s);
  side = key.z > 0.5 ? (key.y < 0.5 ? 1.0 : -1.0) * vec3(-s, 0.0, c) : vec3(here.z * c, here.w, here.z * s);
  vPot = vec4(key.x / ${COUNT - 1}.0, here.xy, state.y);
  vTurn = key.y;
}`;

interface Tools {
  line: Line;
  wall: number;
  /** Le calque du dessin : le trait, ses points et ses cotes. */
  board: RefObject<HTMLDivElement | null>;
  /** Rend la place d'un point de l'écran dans le plan du trait, en centimètres. */
  aimRef: RefObject<((x: number, y: number) => Point) | null>;
  /** Sur un téléphone, la hauteur que chaque texte laisse libre au-dessus de lui, en pixels. */
  rooms: RefObject<number[]>;
}

const pottery = ({ THREE, scene, camera, renderer }: Stage) => {
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const table = new Float32Array((COUNT + 1) * SIZES.length * 4);
  const loops = new THREE.DataTexture(table, COUNT + 1, SIZES.length, THREE.RGBAFormat, THREE.FloatType);
  const uniforms: Record<string, IUniform> = { uLoop: { value: loops } };
  const none = new THREE.Matrix4().makeScale(0, 0, 0);

  const TURNS = 144;
  const skin = new THREE.BufferGeometry();
  {
    const [keys, index]: [number[], number[]] = [[], []];
    for (let j = 0; j <= TURNS; j++) {
      for (let i = 0; i < COUNT; i++) {
        keys.push(i, j / TURNS, 0);
        const a = j * COUNT + i;
        if (j < TURNS && i < COUNT - 1) index.push(a, a + COUNT, a + 1, a + 1, a + COUNT, a + COUNT + 1);
      }
    }
    skin.setAttribute("position", new THREE.Float32BufferAttribute(keys, 3));
    skin.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(keys.length), 3));
    skin.setIndex(index);
  }
  // Les deux tranches de la coupe : un ruban tendu entre la face du dehors et celle du dedans.
  const slice = new THREE.BufferGeometry();
  {
    const [keys, index]: [number[], number[]] = [[], []];
    for (const end of [0, 1]) {
      for (let i = 0; i < HALF; i++) {
        const a = keys.length / 3;
        keys.push(i, end, 1, COUNT - 1 - i, end, 1);
        if (i === HALF - 1) continue;
        // Les deux tranches se font face : l'une tourne dans un sens, l'autre dans l'autre.
        index.push(...(end ? [a, a + 1, a + 2, a + 1, a + 3, a + 2] : [a, a + 2, a + 1, a + 1, a + 2, a + 3]));
      }
    }
    slice.setAttribute("position", new THREE.Float32BufferAttribute(keys, 3));
    slice.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(keys.length), 3));
    slice.setIndex(index);
  }

  const glaze = new THREE.MeshPhysicalMaterial({ color: "#f1f9ff", roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.04 });
  const cut = new THREE.MeshStandardMaterial({ color: "#fffaf0", roughness: 0.9, side: THREE.DoubleSide });
  const shade = (material: typeof glaze | typeof cut, paint: string) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${LATHE}`)
        .replace("#include <beginnormal_vertex>", "vec3 place, objectNormal;\nlathe(position, place, objectNormal);")
        .replace("#include <begin_vertex>", "vec3 transformed = place;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vPot;\nvarying float vTurn;")
        .replace("#include <color_fragment>", paint);
    };
  };
  shade(
    glaze,
    `// Dehors blanc, dedans bleu. L'émail s'amincit sur la lèvre et laisse voir la terre.
    float inner = smoothstep(0.497, 0.503, vPot.x);
    float lip = 1.0 - smoothstep(0.0, 0.034, abs(vPot.x - 0.5));
    float deep = clamp(vPot.z / max(vPot.w, 0.01), 0.0, 1.0);
    vec3 blue = vec3(0.004, 0.05, 0.75) * mix(0.42, 1.25, deep * deep);
    // Des grains de fer, comme dans un grès : plus petits qu'un millimètre, jamais au même écart.
    float specks = 0.0;
    for (int i = 0; i < 2; i++) {
      vec2 cell = vec2(vTurn * vPot.w * 26.0, vPot.z * 9.0) * (i == 0 ? 1.0 : 2.3) + float(i) * 7.0;
      vec2 id = floor(cell);
      vec3 odd = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)))) * 43758.5453);
      specks = max(specks, step(0.55, odd.z) * (1.0 - smoothstep(0.02, 0.05 + 0.05 * odd.z, length(fract(cell) - 0.2 - 0.6 * odd.xy))));
    }
    diffuseColor.rgb *= 1.0 - 0.72 * specks * vec3(0.6, 0.85, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, blue, inner);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.1, 0.03), lip * 0.8);`,
  );
  shade(
    cut,
    `float across = (vPot.y + vPot.z) * 30.0;
    float wide = fwidth(across);
    float ink = 1.0 - smoothstep(0.17, 0.17 + wide, abs(fract(across) - 0.5));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.008, 0.003), ink * smoothstep(0.8, 0.3, wide));`,
  );
  const dark = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  dark.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${LATHE}`)
      .replace("#include <begin_vertex>", "vec3 transformed, side;\nlathe(position, transformed, side);");
  };
  const pots = new THREE.InstancedMesh(skin, glaze, SIZES.length);
  const slices = new THREE.InstancedMesh(slice, cut, SIZES.length);
  pots.customDepthMaterial = slices.customDepthMaterial = dark;
  for (const mesh of [pots, slices]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#5a1200", opacity: 0.5 }));
  floor.receiveShadow = true;
  scene.add(floor);
  // L'ombre de contact, sous chaque pied : ce que la lampe seule ne donne pas.
  const soot = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const away = Math.hypot((i % 128) - 63.5, Math.floor(i / 128) - 63.5) / 63.5;
    soot.set([60, 14, 0, 215 * clamp(1 - away) ** 1.7], i * 4);
  }
  const smudge = new THREE.DataTexture(soot, 128, 128);
  smudge.magFilter = THREE.LinearFilter;
  smudge.colorSpace = THREE.SRGBColorSpace;
  smudge.needsUpdate = true;
  const feet = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: smudge, transparent: true, depthWrite: false, toneMapped: false }), SIZES.length);
  feet.frustumCulled = false;
  scene.add(feet);

  const sun = new THREE.DirectionalLight("#fff6ea", 1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(640);
  sun.shadow.radius = 15;
  sun.shadow.blurSamples = 25;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const shown = Float64Array.from(flat(VASE));
  const place = new THREE.Matrix4();
  const spot = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let thick = 0.45;
  let begun = -1;

  return ({ aspect, time, delta, at, pointer, still }: Shot, { line, wall, board, aimRef, rooms }: Tools) => {
    const tall = aspect < 1;
    const host = board.current;
    if (!host) return true;
    const [w, h] = [host.clientWidth, host.clientHeight];
    if (begun < 0) begun = time;
    const age = still ? 9 : time - begun;

    // Le trait affiché suit celui de la personne ; pendant le travail à plusieurs, trois mains s'y ajoutent.
    const goal = flat(line);
    const off = 1 - ramp(3.36, 3.62, at);
    for (const { knot, pull: [r, y], from } of GUESTS) {
      const t = ramp(from, from + 0.16, at) * off;
      goal[knot * 6] = (goal[knot * 6] ?? 0) + r * t;
      goal[knot * 6 + 1] = (goal[knot * 6 + 1] ?? 0) + y * t;
    }
    const ease = still ? 1 : 1 - Math.exp(-delta * 16);
    let moving = age < 3;
    goal.forEach((value, i) => {
      const gap = value - (shown[i] ?? 0);
      if (Math.abs(gap) > 0.002) moving = true;
      shown[i] = (shown[i] ?? 0) + gap * ease;
    });
    if (Math.abs(wall - thick) > 0.002) moving = true;
    thick += (wall - thick) * ease;

    // Le trait se dessine, puis fait un tour. À la deuxième section, il en défait la moitié.
    const spun = ramp(0.75, 2.5, age);
    const open = ramp(0.35, 0.95, at) * (1 - ramp(1.12, 1.5, at));
    const turn = Math.PI * 2;
    const radius = (i: number) => {
      let most = 0;
      const row = i * (COUNT + 1) * 4;
      for (let k = 0; k < HALF; k++) most = Math.max(most, table[row + k * 4] ?? 0);
      return most;
    };
    SIZES.forEach(({ scale: [kr, ky] }, i) => {
      wrap(shown.map((value, j) => value * (j % 2 ? ky : kr)), thick, table, i);
      const mine = i === MAIN ? spun * (1 - open / 2) : ramp(1.32 + Math.abs(i - MAIN) * 0.12, 1.86 + Math.abs(i - MAIN) * 0.05, at) * (1 - ramp(2.12, 2.44, at));
      table.set([Math.max(mine, 0.0001) * turn, ((shown[19] ?? 0) * ky) / 10, 0, 0], (i * (COUNT + 1) + COUNT) * 4);
    });
    loops.needsUpdate = true;

    // Les pièces se rangent d'elles-mêmes : si l'une s'élargit, ses voisines s'écartent. Un écran étroit les met sur deux rangs.
    const wides = SIZES.map((_, i) => radius(i));
    const half = (i: number) => wides[i] ?? 0;
    const row = tall ? [0, MAIN, 1] : [0, 1, MAIN, 3, 4];
    const gap = tall ? 0.24 : 0.42;
    const spots = SIZES.map((): [number, number] => [0, 0]);
    for (const way of [-1, 1]) {
      let edge = half(MAIN);
      for (let j = row.indexOf(MAIN) + way; j >= 0 && j < row.length; j += way) {
        const i = row[j] ?? 0;
        spots[i] = [way * (edge + gap + half(i)), 0];
        edge += gap + half(i) * 2;
      }
    }
    const [first, last] = [row[0] ?? 0, row.at(-1) ?? 0];
    const [left, right] = [(spots[first]?.[0] ?? 0) - half(first), (spots[last]?.[0] ?? 0) + half(last)];
    if (tall) {
      const [start, behind] = [(left + right) / 2 - half(3) - half(4) - gap, -half(4) - half(MAIN) - 0.3];
      spots[3] = [start + half(3), behind];
      spots[4] = [start + half(3) * 2 + gap * 2 + half(4), behind];
    }
    SIZES.forEach((_, i) => {
      const there = (table[(i * (COUNT + 1) + COUNT) * 4] ?? 0) > 0.01;
      const [x, z] = spots[i] ?? [0, 0];
      place.makeTranslation(x, 0, z);
      pots.setMatrixAt(i, there ? place : none);
      slices.setMatrixAt(i, there ? place : none);
      const foot = (table[(i * (COUNT + 1) + 1) * 4] ?? 0) * 1.75 * Math.min(1, (table[(i * (COUNT + 1) + COUNT) * 4] ?? 0) / turn + 0.2);
      place.makeScale(foot, 1, foot).setPosition(x + 0.05, 0.003, z);
      feet.setMatrixAt(i, there ? place : none);
    });
    for (const mesh of [pots, slices, feet]) mesh.instanceMatrix.needsUpdate = true;

    // La caméra recule juste assez : le vase tient dans la place libre, même étiré jusqu'en haut.
    const span = right - left;
    const top = shown[19] ?? 0;
    const belly = half(MAIN) * 2;
    const steep = tall ? 0.36 : 0.13;
    const frames = [0, 1, 2, 3, 4].map((beat) => {
      const series = beat === 2;
      const [low, high] = [series ? -0.12 : -0.24, series ? Math.max(...spots.map(([, z], i) => (table[(i * (COUNT + 1) + COUNT) * 4 + 1] ?? 0) - (z < 0 ? z - ((shown[18] ?? 0) * (SIZES[i]?.scale[0] ?? 1)) / 10 : 0) * steep)) + 0.12 : top / 10 + 0.24];
      const across = series ? span + 0.5 : belly + (tall ? 0.5 : beat === 0 || beat === 4 ? 1.8 : 0.7);
      // Sous l'objet, une ligne de cotes ou deux lignes d'étiquettes gardent leur taille, quel que soit le recul.
      const under = series ? 62 : beat === 0 || beat === 4 ? 34 : 0;
      const [ceiling, ground] = tall ? [beat === 0 ? 74 : series ? 62 : 14, (rooms.current[beat] ?? h / 2) - 12 - under] : [h * (beat === 0 ? 0.12 : 0.07), h * 0.95 - under];
      const scale = Math.min((ground - ceiling) / (high - low), (tall ? w * 0.94 : series ? w * 0.97 : w * 0.46 - (beat === 0 || beat === 4 ? 36 : 0)) / across, h / 3.4);
      return { seen: h / scale, middle: (low + high) / 2, shift: 0.5 - (ceiling + ground) / 2 / h };
    });
    const seen = between(frames.map((one) => one.seen), at);
    const far = seen / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const middle = between(frames.map((one) => one.middle), at);
    const side = between([0, -0.42, 0, 0, 0], at) + (still ? 0 : pointer.x * 0.05);
    const rise = between([0.17, 0.2, steep, 0.15, 0.17], at) - (still ? 0 : pointer.y * 0.02);
    const x = ((left + right) / 2) * between([0, 0, 1, 0, 0], at);
    camera.position.set(x + Math.sin(side) * Math.cos(rise) * far, middle + Math.sin(rise) * far, Math.cos(side) * Math.cos(rise) * far);
    camera.lookAt(x, middle, 0);
    reframe(camera, between(tall ? [0, 0, 0, 0, 0] : [-0.235, 0.21, 0, 0.17, -0.27], at), between(frames.map((one) => one.shift), at));
    camera.updateMatrixWorld();
    const reach = Math.max(between([2.6, 2.6, tall ? 5 : 2.6, 2.6, 2.6], at), (span / 2 + 1.4) * between([0, 0, 1, 0, 0], at));
    sun.position.set(x - 3.6, 7.5, 5);
    sun.target.position.set(x, 1, 0);
    const box = sun.shadow.camera;
    Object.assign(box, { left: -reach - 1, right: reach + 1, top: reach, bottom: -reach, near: 1, far: 18 });
    box.updateProjectionMatrix();

    aimRef.current = (px, py) => {
      const frame = host.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((px - frame.left) / w) * 2 - 1, 1 - ((py - frame.top) / h) * 2), camera);
      const hit = ray.ray.intersectPlane(plane, spot);
      return hit ? [hit.x * 10, hit.y * 10] : [0, 0];
    };
    /** Un point de la scène, en centimètres, vers l'écran. Le trait est dans le plan zéro. */
    const to = (r: number, y: number, z = 0): [number, number] => {
      spot.set(r / 10, y / 10, z / 10).project(camera);
      return [((spot.x + 1) * w) / 2, ((1 - spot.y) * h) / 2];
    };
    const part = <T extends Element>(name: string) => host.querySelector<T & (HTMLElement | SVGElement)>(`[data-part="${name}"]`);
    const path = (points: readonly [number, number][]) => `M ${points.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L ")}`;
    const curve = trace(shown);
    const drawn = ramp(0, 0.95, age);
    const ink = part("line");
    ink?.setAttribute("d", path(curve.map(([r = 0, y = 0]) => to(r, y))));
    ink?.setAttribute("stroke-dashoffset", String(1 - drawn));
    part("axis")?.setAttribute("d", path([to(0, -1.4), to(0, top + 1.6)]));
    const wide = half(MAIN) * 10;
    const show = (name: string, value: number) => {
      const el = part(name);
      if (el) el.style.opacity = String(value);
    };
    const [a, b, c, d] = [to(wide + 3.4, 0), to(wide + 3.4, top), to(-wide, -2.1), to(wide, -2.1)];
    const tick = ([px, py]: [number, number], across: boolean) => (across ? `M ${px - 7} ${py} L ${px + 7} ${py}` : `M ${px} ${py - 7} L ${px} ${py + 7}`);
    part("measures")?.setAttribute("d", [...(tall ? [] : [path([a, b]), tick(a, true), tick(b, true)]), path([c, d]), tick(c, false), tick(d, false)].join(" "));
    const measured = drawn * Math.max(1 - ramp(0.2, 0.5, at), ramp(3.7, 3.95, at));
    for (const name of ["sizes", "high", "wide"]) show(name, measured);
    const put = (name: string, [px, py]: [number, number]) => {
      const el = part(name);
      if (el) el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    };
    put("high", [a[0], (a[1] + b[1]) / 2]);
    put("wide", [(c[0] + d[0]) / 2, c[1]]);

    // Les points et les bras du trait, puis les curseurs des autres.
    const free = (1 - ramp(2.3, 2.42, at)) + ramp(3.62, 3.75, at);
    for (let i = 0; i < 4; i++) {
      const [r, y, ir, iy, or, oy] = [0, 1, 2, 3, 4, 5].map((j) => shown[i * 6 + j] ?? 0) as [number, number, number, number, number, number];
      const here = to(r, y);
      const ends = [to(r + ir, y + iy), to(r + or, y + oy)] as const;
      put(`at-${i}`, here);
      put(`into-${i}`, ends[0]);
      put(`out-${i}`, ends[1]);
      part(`arms-${i}`)?.setAttribute("d", path([ends[0], here, ends[1]]));
    }
    const grips = part<HTMLElement>("grips");
    if (grips) {
      grips.style.opacity = String(ramp(0.8, 1.2, age) * clamp(free));
      grips.style.visibility = free > 0.02 ? "visible" : "hidden";
    }
    GUESTS.forEach(({ knot, from }, i) => {
      const [px, py] = to(shown[knot * 6] ?? 0, shown[knot * 6 + 1] ?? 0);
      const near = ramp(from - 0.2, from, at) * (1 - ramp(3.38, 3.62, at));
      put(`guest-${i}`, [px + (1 - near) * w * 0.4, py + (1 - near) * h * (0.3 - i * 0.3)]);
      show(`guest-${i}`, clamp(near * 4));
    });
    SIZES.forEach(({ scale: [kr] }, i) => {
      const [x, z] = spots[i] ?? [0, 0];
      const start = i * (COUNT + 1) * 4;
      // Au premier rang, le nom est sous le pied et l'ombre qui le touche ; au second, au-dessus du bord le plus lointain de la lèvre.
      const [px, py] = z < 0 ? to(x * 10, (table[start + COUNT * 4 + 1] ?? 0) * 10, z * 10 - (shown[18] ?? 0) * kr) : to(x * 10, 0, (table[start + 4] ?? 0) * (tall ? 14.5 : 10));
      put(`label-${i}`, [px, z < 0 ? py - 52 : py + (tall ? 12 : 22)]);
      show(`label-${i}`, ramp(1.72, 1.94, at) * (1 - ramp(2.1, 2.3, at)));
    });
    return moving;
  };
};

const RIG: StudioOptions = {
  lens: 17,
  walls: "#a4552c",
  tone: "neutral",
  exposure: 0.92,
  lamps: [
    { size: [2.6, 4.4], at: [-4.4, 3.2, 3.8], power: 11, soft: 0.16 },
    { size: [0.5, 5.5], at: [5, 2.4, 1.4], power: 13, soft: 0.3 },
    { size: [5, 3], at: [0, 6, -0.5], power: 3.4, tint: "#fff4e6", soft: 0.8 },
  ],
};

const number = (value: number, digits = 1) => value.toLocaleString("fr-FR", { maximumFractionDigits: digits });
/** Sous un litre, un potier compte en centilitres. */
const volume = (litres: number) => (litres < 1 ? `${number(litres * 100, 0)} cl` : `${number(litres)} l`);

/** Le même trait, dans trois langues que d'autres outils lisent. */
const FORMATS: readonly { name: string; write: (line: Line, wall: number) => string }[] = [
  {
    name: "SVG",
    write: (line) => {
      const { high, wide } = measure(line, 0);
      const at = ([r, y]: Point) => `${fix(r)} ${fix(high - y)}`;
      return `<svg viewBox="0 0 ${fix(wide / 2)} ${fix(high)}" fill="none" stroke="currentColor">\n  <path d="M ${at(line[0]?.at ?? [0, 0])}${spans(line).map((span) => `\n    C ${span.map(at).join(" ")}`).join("")}" />\n</svg>`;
    },
  },
  {
    name: "Three.js",
    write: (line) => {
      const at = (points: readonly Point[]) => points.map(([r, y]) => `${fix(r)}, ${fix(y)}`).join(", ");
      return `import { LatheGeometry, Path } from "three";\n\nconst line = new Path();\nline.moveTo(${at([line[0]?.at ?? [0, 0]])});\n${spans(line).map((span) => `line.bezierCurveTo(${at(span)});`).join("\n")}\n\nexport const vase = new LatheGeometry(line.getPoints(24), 128);`;
    },
  },
  {
    name: "OpenSCAD",
    write: (line, wall) => {
      const table = new Float32Array((COUNT + 1) * 4);
      wrap(flat(line), wall, table, 0);
      const points = Array.from({ length: COUNT }, (_, i) => [table[i * 4] ?? 0, table[i * 4 + 1] ?? 0]).filter((_, i) => i % 6 === 0 || i === COUNT - 1);
      const note = "En millimètres, prêt pour une imprimante 3D.";
      return `// ${note}\nrotate_extrude($fn = 160)\n  polygon([\n    ${points.map(([r = 0, y = 0]) => `[${fix(r * 100)}, ${fix(y * 100)}]`).join(", ")}\n  ]);`;
    },
  },
];
const fix = (value: number) => Number(value.toFixed(2)).toString();
/** Les courbes du trait : deux bras, puis l'arrivée. */
const spans = (line: Line) =>
  line.slice(1).map((knot, i): readonly Point[] => {
    const from = line[i] ?? knot;
    return [[from.at[0] + from.out[0], from.at[1] + from.out[1]], [knot.at[0] + knot.into[0], knot.at[1] + knot.into[1]], knot.at];
  });
/** La silhouette d'une forme, en petit, pour les boutons. */
const outline = (line: Line) => {
  const points = trace(flat(line)).filter((_, i) => i % 4 === 0);
  const side = (way: number) => points.map(([r = 0, y = 0]) => `${fix(16 + way * r)} ${fix(30 - y)}`);
  return `M ${[...side(1), ...side(-1).reverse()].join(" L ")} Z`;
};

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
/** Le texte est tenu en bas sur un téléphone, au milieu sur un écran large. */
const PINNED = "flex flex-col justify-end px-5 pb-[clamp(1.25rem,calc(100svh-35.5rem),5rem)] sm:px-8 landscape:justify-center landscape:pb-0 lg:px-[4vw]";
const HEAD = "text-[clamp(2.625rem,7.4vw,7rem)] [@media(max-height:30rem)]:landscape:text-[11svh] leading-[0.92] font-extrabold tracking-[-0.042em] font-stretch-[75%]";
const TEXT = "max-w-[25rem] text-[clamp(1.125rem,1.45vw,1.3125rem)] landscape:max-lg:text-[1rem] leading-[1.32] font-medium tracking-[-0.012em]";

export function DesignTool() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const aim = useRef<((x: number, y: number) => Point) | null>(null);
  const grab = useRef<Point>([0, 0]);
  const [line, setLine] = useState<Line>(VASE);
  const [wall, setWall] = useState(0.45);
  const [picked, setPicked] = useState(1);
  const [format, setFormat] = useState(1);
  const [said, setSaid] = useState("");
  const rooms = useRef<number[]>([]);
  const { read } = useBeats(root);
  const status = useStudio(stage, { ...RIG, read }, pottery, { line, wall, board, aimRef: aim, rooms });

  useEffect(() => {
    const texts = [...(root.current?.querySelectorAll<HTMLElement>("[data-room]") ?? [])];
    const watch = new ResizeObserver(() => {
      rooms.current = texts.map((el) => el.offsetTop);
    });
    for (const el of texts) for (const one of [el.parentElement, ...(el.parentElement?.children ?? [])]) if (one) watch.observe(one);
    return () => watch.disconnect();
  }, []);

  const { high, wide, litres } = measure(line, wall);
  const code = FORMATS[format]?.write(line, wall) ?? "";
  const place = (i: number, part: Part): Point => {
    const knot = line[i];
    if (!knot) return [0, 0];
    return part === "at" ? knot.at : [knot.at[0] + knot[part][0], knot.at[1] + knot[part][1]];
  };
  const grip = (i: number, part: Part) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const [r, y] = place(i, part);
      const [pr, py] = aim.current?.(e.clientX, e.clientY) ?? [r, y];
      grab.current = [r - pr, y - py];
      if (part === "at") setPicked(i);
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const hit = e.currentTarget.hasPointerCapture(e.pointerId) && aim.current?.(e.clientX, e.clientY);
      if (hit) setLine((old) => pull(old, i, part, [hit[0] + grab.current[0], hit[1] + grab.current[1]]));
    },
    onKeyDown: (e: KeyboardEvent) => {
      const [dr, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] ?? [0, 0];
      if (!dr && !dy) return;
      e.preventDefault();
      const [r, y] = place(i, part);
      const far = e.shiftKey ? 1 : 0.2;
      setLine((old) => pull(old, i, part, [r + (dr ?? 0) * far, y + (dy ?? 0) * far]));
    },
  });
  const copy = async () => {
    const done = await navigator.clipboard.writeText(code).then(() => true, () => false);
    setSaid(done ? "Copié. C’est votre trait, tel qu’il est à l’écran." : "Le navigateur a refusé la copie\u00a0: sélectionnez le code à la main.");
  };

  return (
    <div ref={root} style={PALETTE} className="relative bg-(--page) font-[Bricolage_Grotesque_Variable,Bricolage_Grotesque,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--page)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 text-[1.0625rem] font-semibold sm:px-8 lg:px-[4vw]">
          <a href="#line" className={`text-[1.75rem] leading-none font-extrabold tracking-[-0.06em] ${FOCUS}`}>Galbe</a>
          <a href="#output" className={`inline-flex min-h-11 items-center rounded-full bg-(--ink) px-5 text-(--paper) transition-colors duration-150 hover:bg-(--glaze) ${FOCUS}`}>Prendre le code</a>
        </header>
        <main>
          <div className="pointer-events-none sticky top-0 z-10 h-lvh overflow-hidden">
            <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-300 ${status === "ready" ? "" : "opacity-0"}`} />
            <div ref={board} className={`absolute inset-x-0 top-0 h-svh ${status === "ready" ? "" : "invisible"}`}>
              <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" fill="none" stroke="var(--ink)" strokeLinecap="round" strokeLinejoin="round">
                <path data-part="axis" strokeWidth="1.25" strokeDasharray="14 5 1 5" />
                <g data-part="sizes" strokeWidth="1.25"><path data-part="measures" /></g>
                <path data-part="line" strokeWidth="3.5" pathLength="1" strokeDasharray="1 1" />
                {NAMES.map((name, i) => <path key={name} data-part={`arms-${i}`} strokeWidth="1.5" className={picked === i ? "" : "hidden"} />)}
              </svg>
              <p data-part="high" className="absolute top-0 left-0 portrait:hidden [@media(max-height:30rem)]:landscape:hidden text-[1.0625rem] font-bold whitespace-nowrap tabular-nums"><span className="absolute ms-3 -translate-y-1/2">{number(high)} cm</span></p>
              <p data-part="wide" className="absolute top-0 left-0 text-[1.0625rem] font-bold whitespace-nowrap tabular-nums"><span className="absolute mt-2 -translate-x-1/2">{number(wide)}<span className="landscape:hidden [@media(max-height:30rem)]:landscape:inline"> × {number(high)}</span> cm, contient {volume(litres)}</span></p>
              <div data-part="grips" role="group" aria-label="Points du trait, à déplacer avec la souris, le doigt ou les flèches">
                {NAMES.map((name, i) => (
                  <div key={name}>
                    {picked === i && (["into", "out"] as const).map((part) => (line[i]?.[part][1] ? (
                      <button key={part} type="button" data-part={`${part}-${i}`} {...grip(i, part)} aria-label={`${name}, bras du ${part === "into" ? "bas" : "haut"}`} className="group pointer-events-auto absolute -top-5 -left-5 grid size-10 cursor-grab touch-none place-items-center outline-none active:cursor-grabbing">
                        <span className="size-3 rounded-full border-2 border-(--ink) bg-(--page) transition-transform duration-150 group-hover:scale-130 group-focus-visible:scale-150 group-focus-visible:bg-(--paper) group-focus-visible:outline-2 group-focus-visible:outline-offset-3 group-focus-visible:outline-(--ink)" />
                      </button>
                    ) : null))}
                    <button type="button" data-part={`at-${i}`} {...grip(i, "at")} onFocus={() => setPicked(i)} aria-label={`${name}\u00a0: rayon ${number(line[i]?.at[0] ?? 0)} cm, hauteur ${number(line[i]?.at[1] ?? 0)} cm`} className="group pointer-events-auto absolute -top-6 -left-6 grid size-12 cursor-grab touch-none place-items-center outline-none active:cursor-grabbing">
                      <span className={`size-4 border-[2.5px] border-(--ink) transition-transform duration-150 group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-offset-3 group-focus-visible:outline-(--ink) ${picked === i ? "bg-(--ink)" : "bg-(--paper)"}`} />
                    </button>
                  </div>
                ))}
              </div>
              {GUESTS.map(({ name, look }, i) => (
                <p key={name} data-part={`guest-${i}`} aria-hidden="true" style={{ opacity: 0 }} className="absolute top-0 left-0 text-[1.0625rem] leading-none font-bold">
                  <svg viewBox="0 0 24 24" className="absolute size-7" fill="var(--ink)" stroke="var(--paper)" strokeWidth="1.5" strokeLinejoin="round"><path d="M2 2 L9 21 L12 13 L20 10 Z" /></svg>
                  <span className={`absolute top-6 left-6 rounded-[0.25rem] px-2.5 py-1.5 portrait:top-2 portrait:right-2 portrait:left-auto ${look}`}>{name}</span>
                </p>
              ))}
              {SIZES.map(({ name, scale }, i) => (
                <p key={name} data-part={`label-${i}`} style={{ opacity: 0 }} className="absolute top-0 left-0 text-[clamp(0.9375rem,1.3vw,1.1875rem)] leading-tight font-bold whitespace-nowrap">
                  <span className="absolute -translate-x-1/2 text-center">{name}<br /><span className="font-medium tabular-nums">{volume(measure(resize(line, scale), wall).litres)}</span></span>
                </p>
              ))}
            </div>
          </div>
          <div className="relative -mt-[100lvh]">
            <section id="line" data-beat className={`${PINNED} relative h-svh`}>
              <div data-room className="landscape:ps-[50%] landscape:pt-12">
              <h1 className="text-[clamp(4rem,19vw,14rem)] leading-[0.8] font-extrabold tracking-[-0.045em] font-stretch-[75%] landscape:text-[min(14.2vw,23svh)] [@media(max-height:30rem)]:landscape:text-[18svh]">Tirez sur<br />le trait</h1>
              <p className={`${TEXT} mt-[clamp(1rem,3.4svh,2.25rem)]`}>Galbe est un outil de dessin où une ligne suffit. Elle fait un tour, et l’objet est là. Prenez un point du vase, et tirez.</p>
              <fieldset className="mt-[clamp(0.875rem,2.8svh,1.75rem)] w-fit">
                <legend className="sr-only">Forme de départ</legend>
                <div className="flex gap-1.5">
                  {SHAPES.map(({ name, line: shape }) => (
                    <label key={name} className="grid cursor-pointer justify-items-center gap-1 rounded-[0.375rem] px-2.5 pt-2 pb-1.5 text-[0.9375rem] leading-none font-semibold outline-(--ink) transition-colors duration-150 hover:bg-(--ink)/12 has-checked:bg-(--ink) has-checked:text-(--paper) has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
                      <input type="radio" name="shape" checked={line === shape} onChange={() => setLine(shape)} className="sr-only" />
                      <svg aria-hidden="true" viewBox="2 0 28 32" className="h-10 w-9" fill="currentColor"><path d={outline(shape)} /></svg>
                      {name}
                    </label>
                  ))}
                </div>
              </fieldset>
              </div>
            </section>

            <section data-beat className="min-h-[180svh]">
              <div className={`${PINNED} sticky top-0 h-svh`}>
              <div data-room className="landscape:max-w-[44%]">
                <h2 className={HEAD}>Ouvrez-le, la ligne est toujours là</h2>
                <p className={`${TEXT} mt-[clamp(1rem,3svh,1.75rem)]`}>La paroi, le fond et la lèvre ne sont pas des calques de plus. Ils suivent le trait, à la même épaisseur partout.</p>
                <label className="mt-6 block max-w-[21rem] text-[1.0625rem] font-semibold">
                  <span className="flex justify-between gap-4"><span>Épaisseur de la paroi</span><bdi className="tabular-nums">{number(wall * 10)} mm</bdi></span>
                  <input type="range" min={0.2} max={1.1} step={0.05} value={wall} onChange={(e) => setWall(e.target.valueAsNumber)} className={`mt-1 h-11 w-full cursor-pointer accent-(--ink) ${FOCUS}`} />
                </label>
              </div>
              </div>
            </section>

            <section data-beat className="min-h-[180svh]">
              <div className={`${PINNED} sticky top-0 h-svh landscape:justify-start! landscape:pt-[7svh]`}>
              <div data-room className="landscape:max-w-[46%] landscape:max-lg:max-w-[39%]">
                <h2 className={HEAD}>Cinq tailles, un seul trait</h2>
                <p className={`${TEXT} mt-[clamp(0.75rem,2.4svh,1.5rem)]`}>Chaque pièce garde l’épaisseur de sa paroi. Tirez encore&nbsp;: les autres suivent, et se poussent si l’une grossit.</p>
              </div>
              </div>
            </section>

            <section data-beat className="min-h-[260svh]">
              <div className={`${PINNED} sticky top-0 h-svh`}>
              <div data-room className="landscape:max-w-[42%]">
                <h2 className={HEAD}>À trois sur la même courbe</h2>
                <p className={`${TEXT} mt-[clamp(1rem,3svh,1.75rem)]`}>Inès élargit le ventre, Tom serre le col, Aya ouvre la lèvre. Personne n’attend son tour&nbsp;: chacun tient son point, et le volume reste d’un seul tenant.</p>
              </div>
              </div>
            </section>

            <section id="output" data-beat className="min-h-[120svh]">
              <div className={`${PINNED} sticky top-0 h-svh`}>
              <div data-room className="landscape:ps-[46%]">
              <h2 className={HEAD}>Le trait est à vous</h2>
              <div role="tablist" aria-label="Format du code" className="mt-6 flex gap-1.5">
                {FORMATS.map(({ name }, i) => (
                  <button key={name} type="button" role="tab" id={`format-${i}`} aria-selected={format === i} aria-controls="code" tabIndex={format === i ? 0 : -1} onClick={() => setFormat(i)} onKeyDown={(e) => {
                    const next = { ArrowRight: i + 1, ArrowLeft: i - 1 }[e.key];
                    if (next === undefined) return;
                    const to = (next + FORMATS.length) % FORMATS.length;
                    setFormat(to);
                    e.currentTarget.parentElement?.querySelectorAll("button")[to]?.focus();
                  }} className={`min-h-11 rounded-[0.375rem] px-4 text-[1.0625rem] font-bold transition-colors duration-150 ${format === i ? "bg-(--ink) text-(--paper)" : "hover:bg-(--ink)/12"} ${FOCUS}`}>{name}</button>
                ))}
              </div>
              <div role="tabpanel" id="code" aria-labelledby={`format-${format}`} tabIndex={0} className={`mt-1.5 h-[min(17rem,34svh)] [@media(max-height:30rem)]:landscape:h-[max(4.5rem,calc(100svh-16.4rem))] max-w-[40rem] overflow-auto rounded-[0.375rem] bg-(--ink) p-5 text-(--paper) portrait:h-[min(11rem,19svh)] portrait:p-4 ${FOCUS}`}>
                <pre className="font-[ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.875rem] leading-[1.6] whitespace-pre-wrap">{code}</pre>
              </div>
              <div className="mt-4 flex max-w-[40rem] flex-wrap items-center gap-x-5 gap-y-3">
                <button type="button" onClick={() => void copy()} className={`min-h-12 rounded-full bg-(--ink) px-6 text-[1.125rem] font-bold text-(--paper) transition-colors duration-150 hover:bg-(--glaze) ${FOCUS}`}>Copier mon trait</button>
                <p role="status" className="min-h-[1.4em] flex-1 basis-56 text-[1.0625rem] leading-snug font-medium">{said || "Le code se récrit pendant que vous tirez."}</p>
              </div>
              </div>
              </div>
            </section>
          </div>
        </main>
      </div>
      <footer className="px-5 pt-6 pb-10 text-[1rem] leading-snug font-medium sm:px-8 lg:px-[4vw]">Page de démonstration. L’outil Galbe et ses trois utilisateurs sont inventés. Les mesures, la contenance et le code sont calculés d’après votre trait.</footer>
    </div>
  );
}
