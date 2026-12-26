"use client";

import "@fontsource-variable/syne/index.css";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import type { IUniform, Material, Mesh, Texture } from "three";
import { along, between, clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { breathe } from "@/lib/sillage/pages/breathe";
import { blend, COLUMNS, etch, openDeck, play, TURN, type Deck, type Sound } from "@/lib/sillage/pages/groove";
import { frameOf, reframe, useStudio, type Shot, type Stage, type StudioOptions } from "@/lib/sillage/pages/studio";

const COLORS = { green: "#17b765", pink: "#ffb1cb", ivory: "#fff5e1", red: "#ff4d2e", sky: "#8ecbff", brown: "#54260f", ink: "#0f0d0c" } as const;
type Tint = keyof typeof COLORS;
const PALETTE = Object.fromEntries(Object.entries(COLORS).map(([name, value]) => [`--${name}`, value])) as CSSProperties;

type Part = readonly [Sound, string];
interface Release {
  title: string;
  by: string;
  text: string;
  price: number;
  /** Du bord vers le centre, chaque anneau ajoute un son au précédent. */
  parts: readonly Part[];
  vinyl: Tint;
  /** Le fond de la section : sous le texte, puis sous la platine. */
  table: readonly [Tint, Tint];
  paint: (g: CanvasRenderingContext2D, parts: readonly Part[]) => void;
}
const signs = (steps: string | undefined) => [...(steps ?? "")].map((sign) => (sign === "." ? -1 : Number.parseInt(sign, 16) || 0));
const ART = 1024;
/** Les pochettes se dessinent d'après la partition du disque. */
const RELEASES: readonly Release[] = [
  {
    title: "Rue vide",
    by: "Cabine 4",
    text: "Un accord, son écho, et personne dehors. Restez sur l’anneau du bord\u00a0: il n’y a que la grosse caisse.",
    price: 18,
    parts: [["kick", "x...x...x...x..."], ["open", "..x...x...x...x."], ["stab", "..0.....0..0...."], ["sub", "0..0..3...0..5.."], ["clap", "....x.......x..."], ["hat", "x.xxx.xxx.xxx.xx"]],
    vinyl: "ink",
    table: ["pink", "green"],
    paint: (g, parts) => {
      g.fillStyle = COLORS.ink;
      g.fillRect(0, 0, ART, ART);
      parts.forEach(([, steps], ring) => {
        g.strokeStyle = ring === 2 ? COLORS.pink : ring % 2 ? COLORS.green : COLORS.ivory;
        g.lineWidth = 58;
        signs(steps).forEach((sign, i) => {
          if (sign < 0) return;
          const from = -Math.PI / 2 - (i * Math.PI) / 8;
          g.beginPath();
          g.arc(ART / 2, ART / 2, 470 - ring * 72, from, from - Math.PI / 8 + 0.02, true);
          g.stroke();
        });
      });
    },
  },
  {
    title: "Grand huit",
    by: "Moka Sept",
    text: "Une basse qui monte, redescend, et ne reprend jamais son souffle. Seize notes, puis les mêmes.",
    price: 18,
    parts: [["kick", "x...x...x...x..."], ["acid", "0.0c0.3a0.0c0a37"], ["open", "..x...x...x...x."], ["clap", "....x.......x..."], ["stab", "x.....x........."], ["hat", "x.x.x.x.x.x.x.x."]],
    vinyl: "red",
    table: ["ivory", "sky"],
    paint: (g, parts) => {
      g.fillStyle = COLORS.pink;
      g.fillRect(0, 0, ART, ART);
      let last = 0;
      signs(parts[1]?.[1]).forEach((sign, i) => {
        last = sign < 0 ? last : sign;
        const high = 150 + last * 58;
        g.fillStyle = sign < 0 ? COLORS.brown : COLORS.red;
        g.fillRect(i * 64, ART - high, 64, high);
      });
    },
  },
  {
    title: "Gros sel",
    by: "Les Mains Pleines",
    text: "Une peau, un bout de bois, et des grains qu’on secoue. La boucle compte en quatre, les mains comptent en trois.",
    price: 18,
    parts: [["kick", "x.....x...x....."], ["skin", "0..3..0..3..5..3"], ["wood", "x..x..x...x.x..."], ["hat", "x.xxx.xxx.xxx.xx"], ["sub", "0.....0...0....."], ["bell", "....7.....5....."]],
    vinyl: "ivory",
    table: ["brown", "red"],
    paint: (g, parts) => {
      g.fillStyle = COLORS.sky;
      g.fillRect(0, 0, ART, ART);
      const [skins, woods] = [signs(parts[1]?.[1]), signs(parts[2]?.[1])];
      for (let i = 0; i < 16; i++) {
        const [x, y, skin] = [(i % 4) * 256, Math.floor(i / 4) * 256, skins[i] ?? -1];
        g.fillStyle = skin < 0 ? COLORS.ivory : skin ? COLORS.brown : COLORS.ink;
        g.beginPath();
        // Un quart de rond par frappe, tourné selon la note.
        const [cx, cy, from] = ([[x, y, 0], [x + 256, y, 1], [x + 256, y + 256, 2], [x, y + 256, 3]] as const)[skin < 0 ? (i + 1) % 4 : skin === 3 ? 1 : skin === 5 ? 2 : 0] ?? [x, y, 0];
        g.moveTo(cx, cy);
        g.arc(cx, cy, 256, (from * Math.PI) / 2, ((from + 1) * Math.PI) / 2);
        g.fill();
        if ((woods[i] ?? -1) < 0) continue;
        g.fillStyle = COLORS.red;
        g.beginPath();
        g.arc(x + 128, y + 128, 44, 0, Math.PI * 2);
        g.fill();
      }
    },
  },
  {
    title: "Minuit dix",
    by: "Radio Salon",
    text: "Une boîte à rythmes qui boite, une voix de robot, et une cloche qui a déjà dix minutes de retard.",
    price: 18,
    parts: [["kick", "x.....x...x....."], ["clap", "....x.......x..."], ["robot", "0.0...0.3.5...a."], ["hat", "x.x.x.xxx.x.x.xx"], ["bell", "0.7.c.7.3.7.a.7."], ["stab", "0..............."]],
    vinyl: "green",
    table: ["sky", "ink"],
    paint: (g, parts) => {
      g.fillStyle = COLORS.ivory;
      g.fillRect(0, 0, ART, ART);
      const line = (turn: number, from: number, to: number, wide: number) => {
        const [x, y] = [Math.sin(turn * Math.PI * 2), -Math.cos(turn * Math.PI * 2)];
        g.lineWidth = wide;
        g.beginPath();
        g.moveTo(512 + x * from, 512 + y * from);
        g.lineTo(512 + x * to, 512 + y * to);
        g.stroke();
      };
      // Le cadran : un trait par note de cloche, plus long quand elle est plus haute.
      g.strokeStyle = COLORS.green;
      signs(parts[4]?.[1]).forEach((sign, i) => line(i / 16, 440 - (sign < 0 ? 0 : 60 + sign * 14), 470, sign < 0 ? 14 : 44));
      g.strokeStyle = COLORS.ink;
      line(10 / 720, -60, 250, 74);
      line(10 / 60, -60, 400, 40);
    },
  },
  {
    title: "Ciel de lit",
    by: "Ouate",
    text: "Pas de grosse caisse. Une nappe qui respire une fois par tour, et deux battements de cœur.",
    price: 18,
    parts: [["pad", "0..............."], ["sub", "0.......5......."], ["bell", "0..3..7..a..7..."], ["wood", "..x..x..x..x..x."], ["skin", "0.0............."], ["hat", "..x...x...x...x."]],
    vinyl: "sky",
    table: ["green", "ivory"],
    paint: (g) => {
      g.fillStyle = COLORS.red;
      g.fillRect(0, 0, ART, ART);
      g.fillStyle = COLORS.pink;
      for (let i = 0; i < 16; i++) {
        const high = 6 + 56 * Math.sin((Math.PI * (i + 0.5)) / 16) ** 2;
        g.fillRect(0, i * 64 + 32 - high / 2, ART, high);
      }
    },
  },
];
/** Le disque à graver : cinq sons, chacun dans son anneau. */
const VOICES: readonly { name: string; sound: Sound; note: string }[] = [
  { name: "Grosse caisse", sound: "kick", note: "x" },
  { name: "Claquement", sound: "clap", note: "x" },
  { name: "Charley", sound: "open", note: "x" },
  { name: "Basse", sound: "acid", note: "0" },
  { name: "Accord", sound: "stab", note: "0" },
];
const DRAFT = ["x...x...x...x...", "....x.......x...", "..x...x...x...x.", "x..x..x...x..x..", "......x........."];
const NOTES = "0035a7035c3a0735";
const RINGS = 6;
const SPEEDS = [
  { name: "33 tours", rate: 1 },
  { name: "45 tours", rate: 1.35 },
  { name: "À l’envers", rate: -1 },
  { name: "Arrêt", rate: 0 },
] as const;
const SOUNDS: Record<Sound, string> = { kick: "grosse caisse", hat: "grains", open: "charley", clap: "claquement", wood: "bois", skin: "peau", sub: "basse", acid: "basse", robot: "voix de robot", stab: "accord", bell: "cloche", pad: "nappe" };

/** Un disque prêt à lire : une boucle par anneau, et l'image de ses sillons. */
interface Pressing {
  loops: readonly Float32Array[];
  image: Uint8Array;
}
/** Le même son sert à plusieurs disques, et à chaque retouche du vôtre. */
const heard = new Map<string, Float32Array>();
function layer([sound, steps]: Part) {
  const key = sound + steps;
  const known = heard.get(key) ?? play(sound, steps);
  heard.set(key, known);
  return known;
}
/** Où en est le plateau. Le son et l'image lisent le même. */
interface Spin {
  /** Tours faits, puis tours par seconde. */
  at: number;
  speed: number;
  goal: number;
  /** Là où la main tient le disque, en tours. */
  hand: number | null;
  /** L'aiguille est au-dessus du disque : entre deux disques, elle se lève seule. */
  up: boolean;
  deck: Deck | null;
}
const wrap = (turns: number) => turns - Math.round(turns);
interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Tools {
  spinRef: RefObject<Spin>;
  /** Pose ou lève l'aiguille, côté son. */
  settle: () => void;
  pressings: readonly (Pressing | undefined)[];
  title: string;
  ring: number;
  playing: boolean;
  pile: readonly number[];
  rooms: RefObject<Room[]>;
  /** Rend le point du disque sous un point de l'écran : son rayon, et son angle en tours. */
  aimRef: RefObject<((x: number, y: number) => { r: number; turn: number } | null) | null>;
  dial: RefObject<HTMLElement | null>;
}

/** Le rayon du disque vaut 1. Le bras tourne autour de `PIVOT`, et l'aiguille est à `REACH` de lui. */
const TOP = 0.172;
const PIVOT = [1.21, -0.78] as const;
const REACH = 1.53;
const [OUTER, INNER] = [0.972, 0.405];
const radiusOf = (ring: number) => OUTER - ((ring + 0.5) / RINGS) * (OUTER - INNER);
/** L'angle du bras qui pose l'aiguille à ce rayon. */
function swing(r: number) {
  const away = Math.hypot(...PIVOT);
  return Math.atan2(-PIVOT[1], -PIVOT[0]) - Math.acos((away * away + REACH * REACH - r * r) / (2 * away * REACH));
}
/** L'aiguille lit le disque ici, à quelques degrés près d'un anneau à l'autre. */
const UNDER = 0.92;
const CIRCLE = Math.PI * 2;
const FIRST = 2;
const CUT = FIRST + RELEASES.length;

const LAMPS = 4;
const GROOVE = `
uniform highp sampler2D uGroove;
uniform sampler2D uArt;
uniform mat4 uStand;
uniform vec4 uLamp[${LAMPS}];
uniform vec3 uTint[${LAMPS}];
uniform float uTurn, uShow;
varying vec3 vSpot, vMid, vAxis;
varying vec2 vFlat;
const float LINES = 13.0;
float bell(float x, float s) { return exp(-0.5 * x * x / (s * s)) / s; }
float speck(float x) { return fract(sin(x * 91.17) * 43758.5453); }
vec3 grooves(float shade, inout vec3 body) {
  float r = length(vFlat);
  vec3 up = normalize(vAxis), eye = normalize(cameraPosition - vSpot);
  vec3 away = vSpot - vMid;
  vec3 across = normalize(away - up * dot(away, up)), side = cross(up, across);
  float lane = (${OUTER.toFixed(3)} - r) / ${(OUTER - INNER).toFixed(3)} * ${RINGS}.0;
  float ring = clamp(floor(lane), 0.0, ${RINGS - 1}.0), f = lane - ring;
  float soft = fwidth(lane) + 0.004;
  float band = smoothstep(0.035, 0.035 + soft, f) * smoothstep(0.035, 0.035 + soft, 1.0 - f) * step(0.0, lane) * step(lane, ${RINGS}.0);
  float turn = uTurn + (${UNDER} - atan(vFlat.y, vFlat.x)) / ${CIRCLE.toFixed(6)};
  vec4 cut = textureLod(uGroove, vec2(turn, (ring + 0.5) / ${RINGS}.0), 0.0) * vec4(1.0, 2.0, 2.0, 1.0) - vec4(0.0, 1.0, 1.0, 0.0);
  cut *= band;
  // Le sillon ondule avec les graves : de près, on voit l'onde ; de loin, seulement ce qu'elle fait à la lumière.
  float line = (f + cut.g * 0.034) * LINES;
  float foot = fwidth(f * LINES);
  float near = (1.0 - smoothstep(0.16, 0.55, foot)) * band;
  float u = fract(line);
  float slope = 0.95 * sin(u * 6.28318) * (1.0 - 0.45 * smoothstep(0.1, 0.5, foot));
  float deep = 1.0 - near * 0.6 * (0.5 - 0.5 * cos(u * 6.28318));
  vec3 cutting = normalize(up + across * slope + side * cut.b * 0.5);
  float streak = speck(floor(r * 760.0)) * 0.5 + speck(floor(r * 233.0)) * 0.5;
  float spread = mix(0.034, 0.30, cut.r * cut.r * 0.6 + cut.r * 0.4) + 0.012 * streak;
  vec3 light = vec3(0.0);
  float glance = pow(1.0 - max(dot(up, eye), 0.0), 5.0);
  float mirror = 0.045 + 0.955 * glance;
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 to = uLamp[i].xyz - vSpot;
    vec3 L = normalize(to), H = normalize(L + eye);
    float hn = max(dot(H, up), 0.05), a = dot(H, side) / hn, b = dot(H, across) / hn;
    float wide = length(vec2(spread, uLamp[i].w / length(to)));
    float far = 0.30 * bell(b, 0.10) + 0.55 * bell(abs(b) - 0.42, 0.26) + 0.10;
    float caught = max(dot(cutting, H), 0.0);
    float close = pow(caught, 20.0) * 3.4 + pow(caught, 140.0) * 12.0;
    light += uTint[i] * mix(bell(a, wide) * far * (0.72 + 0.56 * streak), close * (1.0 + cut.r), near) * max(dot(L, up), 0.0);
  }
  light *= mirror * deep * shade;
  body *= 1.0 - band * (0.05 + 0.2 * cut.r + 0.1 * streak) - 0.12 * (1.0 - band);
  // Le vinyle est un miroir noir : la pochette s'y reflète, étirée par les sillons.
  if (uShow > 0.0) {
    vec3 art = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float tilt = (float(i) - 2.5) * 0.055 * (0.4 + band);
      vec3 way = reflect(-eye, normalize(up + across * tilt));
      vec3 from = (uStand * vec4(vSpot, 1.0)).xyz;
      way = mat3(uStand) * way;
      float t = -from.z / min(way.z, -0.001);
      vec2 q = (from.xy + way.xy * t);
      float in_ = step(0.0, t) * smoothstep(1.06, 1.0, abs(q.x)) * smoothstep(1.06, 1.0, abs(q.y));
      art += textureLod(uArt, q * 0.4808 + 0.5, 2.5).rgb * in_ / 6.0;
    }
    light += art * mirror * uShow * (1.0 - 0.45 * band) * 1.1;
  }
  return light;
}`;

const pressroom = async ({ THREE, scene, camera, renderer }: Stage) => {
  renderer.shadowMap.type = THREE.VSMShadowMap;
  await Promise.all(['800 90px "Syne Variable"', '500 40px "Syne Variable"'].map((font) => document.fonts.load(font, "Sillon Fermé")));
  const sheet = (size: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d");
    if (g) draw(g);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  const metal = new THREE.MeshStandardMaterial({ color: "#d9dade", metalness: 1, roughness: 0.24 });
  const black = new THREE.MeshPhysicalMaterial({ color: "#141313", roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const red = new THREE.MeshPhysicalMaterial({ color: COLORS.red, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 });
  const add = (geometry: ConstructorParameters<typeof Mesh>[0], material: Material, parent: { add: (one: Mesh) => unknown } = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const lathe = (points: readonly (readonly [number, number])[], segments = 160) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);

  // Le plateau. Son bord porte deux rangs de points : 216 et 160.
  const turning: IUniform<number> = { value: 0 };
  const rim = new THREE.MeshStandardMaterial({ color: "#c3c4ca", metalness: 1, roughness: 0.36 });
  rim.onBeforeCompile = (shader) => {
    shader.uniforms.uTurn = turning;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRim;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRim = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRim;\nuniform float uTurn;")
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        float round_ = atan(vRim.z, vRim.x) / ${CIRCLE.toFixed(6)} - uTurn;
        float dots = 0.0;
        for (int i = 0; i < 2; i++) {
          float many = i == 0 ? 216.0 : 160.0;
          vec2 q = vec2((fract(round_ * many) - 0.5) * ${(CIRCLE * 1.075).toFixed(4)} / many, vRim.y - (i == 0 ? 0.098 : 0.056));
          float d = length(q * vec2(1.0, 1.0)) - (i == 0 ? 0.0098 : 0.0125);
          dots = max(dots, 1.0 - smoothstep(-0.0016, 0.0016, d));
        }
        dots *= step(1.05, length(vRim.xz));
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.42, vec3(0.95), dots);
        roughnessFactor = mix(0.5, 0.16, dots);`,
      );
  };
  add(lathe([[0, 0.012], [1.04, 0.012], [1.07, 0.024], [1.075, 0.034], [1.075, 0.122], [1.066, 0.134], [1.045, 0.137], [0, 0.137]], 220), rim);
  const mat = add(new THREE.CylinderGeometry(1.0, 1.0, 0.018, 128).translate(0, 0.146, 0), new THREE.MeshStandardMaterial({ color: "#191716", roughness: 1 }));
  mat.castShadow = false;
  add(lathe([[0.024, 0.14], [0.024, 0.2], [0.02, 0.212], [0.01, 0.219], [0, 0.22]], 32), metal);

  // Le bras, couché le long de x : le pivot est à zéro, la pointe à REACH.
  const mount = new THREE.Group();
  const arm = new THREE.Group();
  const tilt = new THREE.Group();
  mount.add(arm);
  arm.add(tilt);
  scene.add(mount);
  add(lathe([[0.2, 0], [0.2, 0.03], [0.19, 0.042], [0.13, 0.046], [0.1, 0.06], [0.1, 0.17], [0.085, 0.182], [0, 0.182]], 64), black, mount);
  add(lathe([[0.072, 0.18], [0.072, 0.29], [0.06, 0.302], [0, 0.302]], 48), metal, arm);
  const path = new THREE.CatmullRomCurve3([[-0.34, 0.012, 0], [0, 0.012, 0], [0.4, 0.008, 0.022], [0.85, 0, 0.03], [1.16, -0.006, 0.01], [1.34, -0.01, -0.012]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  add(new THREE.TubeGeometry(path, 90, 0.0165, 16), metal, tilt);
  add(new THREE.CylinderGeometry(0.073, 0.073, 0.13, 48).rotateZ(Math.PI / 2).translate(-0.3, 0.012, 0), black, tilt);
  add(new THREE.CylinderGeometry(0.0745, 0.0745, 0.022, 48).rotateZ(Math.PI / 2).translate(-0.215, 0.012, 0), metal, tilt);
  const head = new THREE.Group();
  head.position.set(1.33, -0.01, -0.012);
  head.rotation.y = -0.3;
  tilt.add(head);
  const plate = new THREE.Shape();
  plate.moveTo(0, -0.022).lineTo(0.05, -0.05).lineTo(0.2, -0.05).quadraticCurveTo(0.226, -0.05, 0.226, -0.03).lineTo(0.226, 0.03).quadraticCurveTo(0.226, 0.05, 0.2, 0.05).lineTo(0.05, 0.05).lineTo(0, 0.022);
  const shell = new THREE.ExtrudeGeometry(plate, { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  add(shell, black, head);
  const side = new THREE.Shape();
  side.moveTo(0.06, 0).lineTo(0.06, -0.022).lineTo(0.1, -0.034).lineTo(0.165, -0.034).lineTo(0.205, -0.014).lineTo(0.205, 0);
  add(new THREE.ExtrudeGeometry(side, { depth: 0.05, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }).translate(0, -0.006, -0.025), red, head);
  add(new THREE.BoxGeometry(0.05, 0.012, 0.022).translate(0.135, -0.044, 0), black, head);
  add(new THREE.CylinderGeometry(0.0024, 0.0034, 0.07, 12).rotateZ(1.3).translate(0.165, -0.0475, 0), metal, head);
  add(new THREE.ConeGeometry(0.0036, 0.011, 12).rotateX(Math.PI).translate(0.196, -0.0605, 0), metal, head);
  for (const z of [-0.03, 0.03]) add(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 20).translate(0.11, 0.018, z), metal, head);
  const lift = new THREE.CatmullRomCurve3([[0.21, 0.006, 0.05], [0.25, 0.012, 0.1], [0.3, 0.03, 0.15]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  add(new THREE.TubeGeometry(lift, 20, 0.0055, 8), metal, head);

  // Les pochettes : un carton de trente centimètres, imprimé d'un côté.
  const cards = RELEASES.map(({ title, by, paint, parts }, i) => {
    const art = sheet(ART, (g) => {
      paint(g, parts);
      g.textBaseline = "alphabetic";
      // Une étiquette collée sur la pochette, comme en magasin.
      g.font = '800 46px "Syne Variable", sans-serif';
      g.fillStyle = COLORS.ivory;
      g.fillRect(44, 44, Math.max(300, g.measureText(title).width + 44), 132);
      g.fillStyle = COLORS.ink;
      g.fillText(title, 66, 104);
      g.font = '500 28px "Syne Variable", sans-serif';
      g.fillText(`${by}, SF ${i + 1}`, 66, 148);
    });
    const front = new THREE.MeshPhysicalMaterial({ map: art, roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.35 });
    const paper = new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.95 });
    const card = add(new THREE.BoxGeometry(2.08, 2.08, 0.036).translate(0, 1.04, 0), front);
    (card as Mesh).material = [paper, paper, paper, paper, front, paper];
    return { card, art };
  });

  // Les disques. Même matière, mais chacun son sillon et sa couleur.
  const lamps = Array.from({ length: LAMPS }, () => new THREE.Vector4());
  const body = lathe([[0.024, 0.004], [0.4, 0.004], [0.99, 0.005], [1, 0.009], [1, 0.015], [0.994, 0.019], [0.98, 0.0165], [0.4, 0.0165], [0.38, 0.018], [0.024, 0.018]], 220);
  const blank = new Uint8Array(COLUMNS * RINGS * 4).fill(0).map((_, i) => (i % 4 === 1 || i % 4 === 2 ? 128 : 0));
  const label = new THREE.RingGeometry(0.024, 0.333, 96).rotateX(-Math.PI / 2).translate(0, 0.0195, 0);
  const sticker = (g: CanvasRenderingContext2D, title: string, by: string, [one, two]: readonly [Tint, Tint]) => {
    g.fillStyle = COLORS[one];
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = COLORS[two];
    g.fillRect(0, 256, 512, 256);
    g.textAlign = "center";
    g.fillStyle = one === "ink" || one === "brown" ? COLORS.ivory : COLORS.ink;
    let size = 64;
    do g.font = `800 ${size}px "Syne Variable", sans-serif`;
    while (g.measureText(title).width > 380 && (size -= 3) > 18);
    g.fillText(title, 256, 176);
    g.fillStyle = two === "ink" || two === "brown" ? COLORS.ivory : COLORS.ink;
    g.font = '500 30px "Syne Variable", sans-serif';
    g.fillText(by, 256, 372);
    g.fillText("33 tours ⅓", 256, 420);
  };
  const discs = [...RELEASES.map(({ title, by, vinyl, table }) => ({ title, by, vinyl, table })), { title: "", by: "Gravé par vous", vinyl: "ink" as Tint, table: ["ivory", "pink"] as const }].map(({ title, by, vinyl, table }) => {
    const cut = blank.slice();
    const groove = new THREE.DataTexture(cut, COLUMNS, RINGS);
    groove.wrapS = THREE.RepeatWrapping;
    groove.magFilter = groove.minFilter = THREE.LinearFilter;
    groove.needsUpdate = true;
    const uniforms = {
      uGroove: { value: groove },
      uArt: { value: null as Texture | null },
      uStand: { value: new THREE.Matrix4() },
      uLamp: { value: lamps },
      uTint: { value: RIG.lamps.slice(0, LAMPS).map(({ tint = "#ffffff", power }) => new THREE.Color(tint).multiplyScalar(power * 0.115)) },
      uTurn: { value: 0 },
      uShow: { value: 0 },
    };
    const material = new THREE.MeshStandardMaterial({ color: COLORS[vinyl], roughness: 1, envMapIntensity: 0.6 });
    if (vinyl === "ink") material.color.set("#060606");
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vSpot, vMid, vAxis;\nvarying vec2 vFlat;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlat = position.xz;\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;\nvMid = modelMatrix[3].xyz;\nvAxis = mat3(modelMatrix) * vec3(0.0, 1.0, 0.0);");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${GROOVE}`)
        .replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>")
        .replace("#include <opaque_fragment>", "vec3 shine = grooves(mix(0.35, 1.0, getShadowMask()), outgoingLight);\noutgoingLight += shine;\n#include <opaque_fragment>");
    };
    const group = new THREE.Group();
    scene.add(group);
    add(body, material, group);
    const paint = new THREE.MeshStandardMaterial({ map: sheet(512, (g) => sticker(g, title, by, table)), roughness: 0.85 });
    const centre = add(label, paint, group);
    centre.castShadow = false;
    return { group, centre, cut, groove, uniforms, paint, pressing: undefined as Pressing | undefined };
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#1a0800", opacity: 0.42 }));
  floor.receiveShadow = true;
  scene.add(floor);
  const sun = new THREE.DirectionalLight("#fff8ee", 3.5);
  sun.position.set(-4.2, 5, 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.radius = 9;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.01;
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 14 });
  scene.add(sun, sun.target);

  const own = discs[RELEASES.length];
  let printed = "";
  let lap = 0;
  let needle = 0;
  let sweep = swing(1.12);
  let packed = 0;
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP);
  const point = new THREE.Vector3();
  const middle = new THREE.Matrix4().makeTranslation(0, -1.04, -0.018);

  return ({ width, height, delta, at, pointer, still }: Shot, { spinRef, settle, pressings, title, ring, playing, pile, rooms, aimRef, dial }: Tools) => {
    const spin = spinRef.current;
    discs.forEach((disc, i) => {
      const pressing = pressings[i];
      if (!pressing || pressing === disc.pressing) return;
      disc.pressing = pressing;
      disc.cut.set(pressing.image);
      disc.groove.needsUpdate = true;
    });
    if (own && title !== printed) {
      printed = title;
      own.paint.map?.dispose();
      own.paint.map = sheet(512, (g) => sticker(g, title || "Sans titre", "Gravé par vous", ["ivory", "pink"])) as Texture;
    }

    // Le plateau : le moteur le ramène à sa vitesse, la main le tient, et le son, quand il joue, fait foi.
    spin.speed += (spin.goal - spin.speed) * (1 - Math.exp(-delta / (spin.hand === null ? 0.23 : 0.006)));
    if (!still) spin.at += spin.speed * delta;
    const told = spin.deck?.heard();
    if (told != null) {
      const gap = wrap(told - spin.at);
      spin.at += gap * (Math.abs(gap) > 0.05 ? 1 : 0.06);
    }

    // À la gravure, la caméra monte sur le disque : il ne tourne plus, c'est la lumière qui fait le tour.
    const ride = ramp(CUT - 0.42, CUT - 0.1, at) * (1 - ramp(CUT + 0.1, CUT + 0.42, at));
    const zero = -0.25 - UNDER / CIRCLE;
    if (ride === 0 || ride === 1) lap = Math.round(spin.at - zero);
    const drift = ride * (spin.at - zero - lap);
    const shown = spin.at - drift;
    turning.value = shown;
    const [c, s] = [Math.cos(-drift * CIRCLE), Math.sin(-drift * CIRCLE)];
    lamps.forEach((lamp, i) => {
      const { at: [x, y, z], size } = RIG.lamps[i] ?? { at: [0, 5, 0] as const, size: [1, 1] as const };
      lamp.set(x * c - z * s, y, x * s + z * c, Math.min(...size) * 0.3);
    });

    // Changer de disque : l'ancien se lève et rentre dans sa pochette, le suivant sort de la sienne.
    cards.forEach(({ card }, i) => {
      const t = at - FIRST - i;
      const order = pile.indexOf(i);
      // La dernière section les range côte à côte.
      const kept = ramp(CUT + 0.35, CUT + 0.95, at);
      const count = pile.filter((one) => one < RELEASES.length).length;
      const inPile = order >= 0 && kept > 0;
      const row = (order - (count - 1) / 2) * Math.min(0.62, 1.7 / Math.max(count, 1));
      const x = inPile ? row + (1 - kept) * 6 : t < 0 ? 5.4 * (1 - ramp(-0.74, -0.44, t)) : 0;
      card.visible = inPile || Math.abs(t) < 0.74;
      // Une pochette arrive par la droite et s'en va par le haut : elle ne passe jamais devant le texte.
      card.position.set(x, inPile ? 0 : 3.6 * ramp(0.4, 0.7, t), -1.42 + (inPile ? order * 0.11 : 0));
      card.rotation.set(-0.15, inPile ? 0.16 : 0, 0);
      card.updateMatrixWorld();
    });
    discs.forEach((disc, i) => {
      const beat = FIRST + i;
      // Le premier attend déjà sur le plateau, le dernier y reste.
      const t = i === 0 && at < FIRST ? 0 : i === RELEASES.length && at > CUT ? 0 : at - beat;
      const away = t < 0 ? 1 - ramp(-0.5, -0.14, t) : ramp(0.14, 0.5, t);
      const card = cards[i]?.card;
      disc.group.visible = Math.abs(t) < 0.74;
      if (!disc.group.visible) return;
      const [rise, turn, slide] = [ramp(0, 0.42, away), ramp(0.22, 0.68, away), ramp(0.62, 1, away)];
      // Dans la pochette, le disque est au milieu du carton : à sa place, il disparaît.
      const [home, lifted] = card ? [card.position.x * turn, card.position.y * turn] : [5.4 * (1 - ramp(-0.74, -0.44, t)), 0];
      const y = TOP - 0.0165 + rise * 1.35 + turn * (1.026 - 1.35 - TOP) + Math.sin(turn * Math.PI) * 0.5;
      disc.group.position.set(turn * 2.14 * (1 - slide) + home, y + lifted, -1.586 * turn);
      disc.group.rotation.set(turn * (Math.PI / 2 - 0.15), 0, 0);
      disc.centre.rotation.y = (zero - shown) * CIRCLE;
      disc.uniforms.uTurn.value = shown;
      const face = cards[clamp(Math.round(at) - FIRST, 0, cards.length - 1)];
      const near = face && Math.abs(at - Math.round(at)) < 0.5 && at > FIRST - 0.6 && at < CUT - 0.4;
      disc.uniforms.uShow.value = near ? 1 - turn : 0;
      if (face) {
        disc.uniforms.uArt.value = face.art;
        // L'origine d'une pochette est à son pied : le reflet se compte depuis son milieu.
        disc.uniforms.uStand.value.copy(face.card.matrixWorld).invert().premultiply(middle);
      }
    });

    const between_ = Math.abs(at - Math.round(at)) > 0.13 && at > FIRST - 0.0 && at < CUT + 0.0;
    if (between_ !== spin.up) {
      spin.up = between_;
      settle();
    }
    const down = playing && !spin.up;
    const ease = still ? 1 : 1 - Math.exp(-delta * 9);
    const read = at > CUT - 0.5 ? RINGS - 1 : ring;
    // De près, l'aiguille montre l'anneau choisi, même levée.
    const aimed = swing(spin.up ? 1.3 : playing || Math.abs(at - 1) < 0.5 ? radiusOf(read) : 1.12);
    sweep += (aimed - sweep) * ease * (down && needle < 0.2 && Math.abs(aimed - sweep) > 0.02 ? 1 : 0.8);
    needle += ((down && Math.abs(aimed - sweep) < 0.03 ? 1 : 0) - needle) * ease;
    mount.position.set(PIVOT[0] + ramp(CUT - 0.6, CUT - 0.2, at) * (1 - ramp(CUT + 0.3, CUT + 0.8, at)) * 5, 0, PIVOT[1]);
    arm.rotation.y = -sweep;
    tilt.position.y = 0.252;
    tilt.rotation.z = -0.0125 + (1 - needle) * 0.05;

    // Sans pochette à montrer, le dernier cadre se resserre sur la platine.
    const goal = pile.some((one) => one < RELEASES.length) ? 1 : 0;
    packed += (goal - packed) * (still ? 1 : 1 - Math.exp(-delta * 4));
    const sights = VIEWS.map((one, i): View => (i < CUT + 1 ? one : { ...one, look: [0, 0.12 + 0.63 * packed, -0.8 * packed], box: [2.9 + 0.65 * packed, 1.7 + 1.2 * packed] }));
    const list = rooms.current;
    const views = sights.map(({ box: [w, h] }, i) => {
      const room = list[i] ?? { x: 0, y: 0, w: width, h: height };
      return { scale: Math.min(room.w / w, room.h / h), x: room.x + room.w / 2, y: room.y + room.h / 2 };
    });
    const scale = Math.exp(between(views.map((one) => Math.log(Math.max(one.scale, 1))), at));
    const far = height / scale / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const yaw = between(VIEWS.map((one) => one.yaw), at) + (still ? 0 : pointer.x * 0.05 * (1 - ride));
    const pitch = Math.min(between(VIEWS.map((one) => one.pitch), at) - (still ? 0 : pointer.y * 0.03 * (1 - ride)), Math.PI / 2);
    // Le gros plan suit l'aiguille, d'un anneau à l'autre.
    const tip = [PIVOT[0] + Math.cos(sweep) * REACH, TOP + 0.02, PIVOT[1] + Math.sin(sweep) * REACH] as const;
    const [lx, ly, lz] = along(sights.map((one, i) => (i === 1 ? tip : one.look)), at);
    camera.position.set(lx + Math.sin(yaw) * Math.cos(pitch) * far, ly + Math.sin(pitch) * far, lz + Math.cos(yaw) * Math.cos(pitch) * far);
    camera.up.set(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));
    camera.lookAt(lx, ly, lz);
    reframe(camera, between(views.map((one) => one.x / width - 0.5), at), between(views.map((one) => 0.5 - one.y / height), at));
    camera.updateMatrixWorld();

    if (dial.current) dial.current.style.transform = `rotate(${(-spin.at * 360).toFixed(2)}deg)`;
    aimRef.current = (px, py) => {
      const frame = frameOf(renderer);
      ray.setFromCamera(new THREE.Vector2(((px - frame.left) / frame.width) * 2 - 1, 1 - ((py - frame.top) / frame.height) * 2), camera);
      const hit = ray.ray.intersectPlane(plane, point);
      if (!hit) return null;
      return { r: Math.hypot(hit.x, hit.z), turn: Math.atan2(hit.z, hit.x) / CIRCLE };
    };
    return true;
  };
};

interface View {
  look: readonly [number, number, number];
  /** Tour et hauteur de la caméra, en radians. */
  yaw: number;
  pitch: number;
  /** Ce qui doit tenir dans la place laissée par le texte. */
  box: readonly [number, number];
}
const LISTEN: View = { look: [0.08, 0.95, -0.76], yaw: -0.2, pitch: 0.5, box: [2.7, 2.95] };
const VIEWS: readonly View[] = [
  { look: [0.05, 0.12, 0], yaw: -0.42, pitch: 0.4, box: [2.3, 1.1] },
  { look: [0, 0, 0], yaw: -0.36, pitch: 0.36, box: [0.42, 0.34] },
  ...RELEASES.map(() => LISTEN),
  { look: [0, TOP, 0], yaw: 0, pitch: Math.PI / 2, box: [2.16, 2.16] },
  { look: [0, 0.75, -0.8], yaw: 0.16, pitch: 0.42, box: [3.4, 2.9] },
];
const RIG: StudioOptions = {
  lens: 26,
  walls: "#837e79",
  tone: "neutral",
  exposure: 1,
  lamps: [
    { size: [1.1, 4.6], at: [-3.2, 3.4, -4.4], power: 9, tint: "#fffaf2", soft: 0.3 },
    { size: [0.7, 3.6], at: [4.6, 3, -2.2], power: 7, tint: "#fff1e2", soft: 0.4 },
    { size: [1.2, 3], at: [-4.2, 3.4, 3.2], power: 5, tint: "#f0f5ff", soft: 0.5 },
    { size: [2.6, 1.4], at: [1.6, 5.4, 3.4], power: 4, tint: "#ffffff", soft: 0.6 },
  ],
};

/** Grave un disque sans figer la page : un son à la fois. Un disque du catalogue empile ses sons ; le vôtre les sépare, puis les mêle au dernier anneau. */
async function press(parts: readonly Part[], stacked: boolean): Promise<Pressing> {
  const image = new Uint8Array(COLUMNS * RINGS * 4);
  const layers: Float32Array[] = [];
  for (const part of parts) {
    layers.push(layer(part));
    await breathe();
  }
  const loops: Float32Array[] = [];
  for (let i = 0; i < RINGS; i++) {
    const loop = blend(stacked ? layers.slice(0, i + 1) : i < layers.length ? layers.slice(i, i + 1) : layers);
    etch(loop, image, i);
    loops.push(loop);
    if (stacked) await breathe();
  }
  return { loops, image };
}

const euros = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-current";
const HEAD = "text-[clamp(2.125rem,5.5vw,5.75rem)] leading-[0.88] landscape:max-lg:text-[4.9vw] font-extrabold tracking-[-0.035em]";
const TEXT = "max-w-[27rem] text-[clamp(1rem,1.35vw,1.25rem)] leading-[1.36] font-medium landscape:max-lg:text-[0.9375rem]";
const PILL = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-3 px-6 text-[1.0625rem] leading-none font-bold transition-colors duration-150";

/** Le titre suit son mot le plus long : un disque ne se nomme pas d'après la largeur d'une colonne. */
const sizeOf = (name: string) => `clamp(2.125rem, ${Math.min(6.7, 36 / Math.max(...name.split(" ").map((word) => word.length))).toFixed(2)}vw, 6.75rem)`;

/** Deux couleurs côte à côte : la table de la section. Sur un écran étroit, celle du texte vient avec lui, et finit l'écran quand la barre du navigateur se replie. */
function Table({ under, stage, low = "h-[calc(100lvh-100svh)]" }: { under: Tint; stage: Tint; low?: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 z-0 overflow-clip">
      <div className="sticky top-0 flex h-lvh flex-col-reverse landscape:flex-row">
        <div className={`landscape:h-full landscape:w-[42%] ${low}`} style={{ background: `var(--${under})` }} />
        <div className="flex-1" style={{ background: `var(--${stage})` }} />
      </div>
    </div>
  );
}
const VIEW = "sticky top-0 z-20 flex h-svh flex-col [container-type:size] landscape:justify-center";
/** La place laissée à la platine : au-dessus du texte, ou à sa droite. */
const ROOM = "mx-[2%] mt-[4.25rem] min-h-0 flex-1 landscape:absolute landscape:top-[3%] landscape:right-0 landscape:m-0 landscape:h-[94%] landscape:w-[58%] [@media(max-height:30rem)]:landscape:right-[5%]";
const SAYS = "relative px-4 pt-4 pb-[clamp(1.25rem,calc(100svh-33rem),4.25rem)] sm:px-6 landscape:w-[42%] landscape:py-0 lg:pe-[3vw]";
const BOX = "relative grid min-h-11 cursor-pointer place-items-center border-2 px-3.5 text-[1rem] leading-none font-bold transition-colors duration-150 has-checked:border-(--ink) has-checked:bg-(--ink) has-checked:text-(--ivory) has-focus-visible:outline-3 has-focus-visible:outline-offset-2 max-sm:px-2 max-sm:text-[0.875rem] [@media(max-height:30rem)]:landscape:min-h-9 [@media(max-height:30rem)]:landscape:px-2.5 [@media(max-height:30rem)]:landscape:text-[0.875rem]";
/** Sur un petit téléphone, l'image passe avant ce texte. */
const SHORT = "portrait:[@container(max-height:700px)]:sr-only [@media(max-height:30rem)]:landscape:sr-only";
const PICK = "absolute inset-0 cursor-pointer opacity-0";

export function MusicLabel() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const rooms = useRef<Room[]>([]);
  const aim = useRef<((x: number, y: number) => { r: number; turn: number } | null) | null>(null);
  const spin = useRef<Spin>({ at: 0, speed: 1 / TURN, goal: 1 / TURN, hand: null, up: false, deck: null });
  const grip = useRef({ turn: 0, r: 0, far: 0, since: 0 });
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState(false);
  const [rate, setRate] = useState(0);
  const [ring, setRing] = useState(2);
  const [voice, setVoice] = useState(1);
  const [draft, setDraft] = useState<readonly string[]>(DRAFT);
  const [title, setTitle] = useState("");
  const [pile, setPile] = useState<readonly number[]>([]);
  const [said, setSaid] = useState("");
  const [catalogue, setCatalogue] = useState<readonly (Pressing | undefined)[]>([]);
  const [mine, setMine] = useState<Pressing>();
  const { step, read } = useBeats(root);
  const pressings = useMemo(() => [...RELEASES.map((_, i) => catalogue[i]), mine], [catalogue, mine]);
  const disc = clamp(step - FIRST, 0, RELEASES.length);
  const loop = pressings[disc]?.loops[disc === RELEASES.length ? RINGS - 1 : ring];
  const motor = (SPEEDS[rate]?.rate ?? 1) / TURN;

  const settle = () => spin.current.deck?.tell({ down: playing && !spin.current.up ? 1 : 0 });
  const status = useStudio(stage, { ...RIG, read }, pressroom, { spinRef: spin, settle, pressings, title, ring, playing, pile, rooms, aimRef: aim, dial });

  useEffect(() => {
    let alive = true;
    const all = async () => {
      for (const { parts } of RELEASES) {
        const done = await press(parts, true);
        if (!alive) return;
        setCatalogue((old) => [...old, done]);
      }
    };
    void all();
    return () => {
      alive = false;
      setCatalogue([]);
    };
  }, []);
  useEffect(() => {
    let alive = true;
    void press(draft.map((steps, i): Part => [VOICES[i]?.sound ?? "kick", steps]), false).then((done) => alive && setMine(done));
    return () => {
      alive = false;
    };
  }, [draft]);

  // Le son suit la page : la boucle sous l'aiguille, la vitesse du moteur, l'aiguille elle-même.
  useEffect(() => {
    if (loop) spin.current.deck?.tell({ now: loop });
  }, [loop, live]);
  useEffect(() => {
    spin.current.goal = motor;
    spin.current.deck?.tell({ goal: motor, slack: 0.23 });
  }, [motor, live]);
  useEffect(() => {
    const now = spin.current;
    const timer = setTimeout(() => now.deck?.tell({ down: playing && !now.up ? 1 : 0 }), playing ? 420 : 0);
    return () => clearTimeout(timer);
  }, [playing, live]);
  useEffect(() => {
    const now = spin.current;
    return () => {
      now.deck?.close();
      now.deck = null;
    };
  }, []);

  useEffect(() => {
    const places = [...(root.current?.querySelectorAll<HTMLElement>("[data-room]") ?? [])];
    const watch = new ResizeObserver(() => {
      rooms.current = places.map((one) => {
        const [box, view] = [one, one.closest("[data-view]") ?? one].map((el) => el.getBoundingClientRect()) as [DOMRect, DOMRect];
        return { x: box.left - view.left, y: box.top - view.top, w: box.width, h: box.height };
      });
    });
    for (const one of places) watch.observe(one);
    return () => watch.disconnect();
  }, []);

  const toggle = async () => {
    setPlaying(!playing);
    if (playing || spin.current.deck) return;
    const deck = await openDeck().catch(() => null);
    if (!deck) {
      setPlaying(false);
      setSaid("Ce navigateur ne sait pas lire le son de cette page.");
      return;
    }
    const { at, speed } = spin.current;
    deck.tell({ at: at - Math.floor(at), speed });
    spin.current.deck = deck;
    setLive(true);
  };

  /** La main sur le disque : il va là où elle va, et le son avec lui. */
  const follow = () => {
    const now = spin.current;
    if (now.hand === null) return;
    const told = now.deck?.heard();
    const from = told == null ? now.at : now.at + wrap(told - now.at);
    now.goal = clamp((now.hand - from) / 0.045, -7, 7);
    now.deck?.tell({ goal: now.goal, slack: 0.006 });
    requestAnimationFrame(follow);
  };
  const over = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest("a, button, label, input, [data-solid]")) return null;
    const hit = aim.current?.(e.clientX, e.clientY);
    return hit && hit.r < 1 ? hit : null;
  };
  const grab = (e: PointerEvent<HTMLDivElement>) => {
    const hit = e.button ? null : over(e);
    if (!hit) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { ...hit, far: 0, since: e.timeStamp };
    spin.current.hand = spin.current.at;
    follow();
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const now = spin.current;
    if (now.hand === null) {
      if (e.pointerType === "mouse") e.currentTarget.style.cursor = over(e) ? "grab" : "";
      return;
    }
    const hit = aim.current?.(e.clientX, e.clientY);
    if (!hit) return;
    const moved = wrap(hit.turn - grip.current.turn);
    grip.current.turn = hit.turn;
    grip.current.far += Math.abs(moved);
    now.hand += moved;
  };
  const drop = (e: PointerEvent) => {
    const now = spin.current;
    if (now.hand === null) return;
    now.hand = null;
    now.goal = motor;
    now.deck?.tell({ goal: motor, slack: 0.23 });
    // Un simple appui : l'aiguille va dans l'anneau touché.
    const { r, far, since } = grip.current;
    if (e.type === "pointerup" && far < 0.01 && e.timeStamp - since < 350 && r > INNER && r < OUTER) setRing(Math.floor(((OUTER - r) / (OUTER - INNER)) * RINGS));
  };

  /** Pose ou efface une frappe du son choisi. La basse et l'accord prennent la note prévue à cette place. */
  const engrave = (at: number, on: boolean) => {
    const fresh = VOICES[voice]?.note === "0" ? (NOTES[at] ?? "0") : "x";
    setDraft((old) => old.map((steps, v) => (v === voice ? [...steps].map((was, i) => (i === at ? (on ? "." : fresh) : was)).join("") : steps)));
  };
  const keep = (i: number) => setPile((old) => (old.includes(i) ? old.filter((one) => one !== i) : [...old, i]));
  const names = [...RELEASES.map((one) => one.title), title || "Sans titre"];
  const priceOf = (i: number) => RELEASES[i]?.price ?? 32;
  const total = pile.reduce((sum, i) => sum + priceOf(i), 0);
  const rings = (parts: readonly Part[], name: string) => (
    <fieldset className="mt-4 w-fit landscape:mt-6 landscape:max-lg:mt-3">
      <legend className={`text-[1.0625rem] font-bold landscape:max-lg:sr-only ${SHORT}`}>Anneau sous l’aiguille</legend>
      <div className="mt-1.5 flex gap-1.5 [@media(max-height:30rem)]:landscape:gap-0.5">
        {parts.map(([sound], i) => (
          <label key={i} className={`${BOX} size-11 px-0! [@media(max-height:30rem)]:landscape:size-9`}>
            <input type="radio" name={name} checked={ring === i} onChange={() => setRing(i)} className={PICK} aria-label={`Anneau ${i + 1}, ${SOUNDS[sound]}`} />
            {i + 1}
          </label>
        ))}
      </div>
      <p className="mt-1.5 text-[1rem] leading-snug font-medium">{parts.slice(0, ring + 1).map(([sound]) => SOUNDS[sound]).join(", ")}</p>
    </fieldset>
  );
  const aside = (i: number, dark: boolean) => (
    <button type="button" onClick={() => keep(i)} aria-pressed={pile.includes(i)} className={`${PILL} mt-4 border-2 landscape:mt-6 landscape:max-lg:mt-3 ${pile.includes(i) ? "border-(--ink) bg-(--ink) text-(--ivory)" : dark ? "border-(--ivory) bg-(--ivory) text-(--ink)" : "border-(--ink)"} ${FOCUS}`}>
      {pile.includes(i) ? "Dans votre pile" : `Mettre de côté, ${euros(priceOf(i))}`}
    </button>
  );

  return (
    <div ref={root} style={PALETTE} onPointerDown={grab} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} className="relative isolate touch-pan-y touch-pinch-zoom bg-(--green) font-[Syne_Variable,Syne,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--ivory)">
      <div className="sticky top-0 z-30 h-0">
        <div className="flex justify-end gap-2 px-4 py-3 sm:p-6 max-lg:landscape:p-3">
          <a href="#stack" className={`${PILL} border-2 border-(--ink) bg-(--ivory) whitespace-nowrap hover:bg-(--red) max-sm:px-4 max-sm:text-[1rem] [@media(max-height:30rem)]:landscape:px-3 [@media(max-height:30rem)]:landscape:text-[0.9375rem] ${FOCUS}`}>{pile.length ? `Pile, ${pile.length}` : "Pile vide"}</a>
          <button type="button" onClick={() => void toggle()} aria-pressed={playing} className={`${PILL} border-2 border-(--ivory) bg-(--ink) whitespace-nowrap text-(--ivory) hover:bg-(--red) hover:text-(--ink) max-sm:gap-2 max-sm:px-4 max-sm:text-[1rem] [@media(max-height:30rem)]:landscape:px-3.5 ${FOCUS}`}>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor">{playing ? <path d="M3 3h5v14H3zM12 3h5v14h-5z" /> : <path d="M4 2l14 8-14 8z" />}</svg>
            <span className="[@media(max-height:30rem)]:landscape:sr-only">{playing ? "Lever l’aiguille" : "Poser l’aiguille"}</span>
          </button>
        </div>
      </div>
      <div className="pointer-events-none sticky top-0 z-10 h-lvh overflow-hidden">
        <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-300 ${status === "ready" ? "" : "opacity-0"}`} />
      </div>
      <main className="relative -mt-[100lvh]">
        <section data-beat className="relative">
          <Table under="pink" stage="green" low="h-[calc(100lvh-56svh)]" />
          <div data-view className="relative flex h-svh min-h-[34rem] flex-col justify-between landscape:min-h-0">
            <h1 className="relative z-[5] px-4 pt-[4.75rem] text-[15.9vw] leading-[0.8] font-extrabold tracking-[-0.035em] sm:px-6 landscape:pt-[5svh] landscape:text-[min(15.4vw,33svh)] landscape:max-lg:pt-[3.9rem] landscape:max-lg:text-[clamp(2.25rem,(100svh-17.5rem)/1.6,15.4vw)]">Sillon<br /><span className="landscape:ps-[10vw]">Fermé</span></h1>
            <div data-room className="mx-[2%] min-h-0 flex-1 landscape:absolute landscape:top-[44%] landscape:right-[1%] landscape:m-0 landscape:h-[54%] landscape:w-[66%] landscape:max-lg:w-[60%]" />
            <div className="relative z-20 px-4 pb-[clamp(1.25rem,calc(100svh-33rem),4.25rem)] sm:px-6 landscape:max-w-[30%] landscape:pb-[7svh] landscape:max-lg:max-w-[40%] landscape:max-lg:pb-3">
              <p className={TEXT}>Des disques sans début ni fin&nbsp;: chaque anneau est une boucle d’un seul tour. Posez la main sur le plateau, il vous obéit, et la musique avec lui.</p>
              <fieldset className="mt-4 w-fit">
                <legend className="sr-only">Vitesse du plateau</legend>
                <div className="flex flex-wrap gap-1.5">
                  {SPEEDS.map(({ name }, i) => (
                    <label key={name} className={BOX}>
                      <input type="radio" name="speed" checked={rate === i} onChange={() => setRate(i)} className={PICK} />
                      {name}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>
        </section>

        <section data-beat className="relative min-h-[170svh]">
          <Table under="ivory" stage="ink" />
          <div data-view className={VIEW}>
            <div data-room className="min-h-0 flex-1 landscape:absolute landscape:inset-y-0 landscape:right-0 landscape:w-[58%]" />
            <div data-solid className={`${SAYS} bg-(--ivory) shadow-[0_calc(100lvh-100svh)_var(--ivory)] landscape:flex landscape:h-full landscape:flex-col landscape:justify-center`}>
              <h2 className={HEAD}>On voit la musique</h2>
              <p className={`${TEXT} mt-3 landscape:mt-5 landscape:max-lg:mt-2`}>À 33 tours et un tiers, un tour dure 1,8 seconde. C’est aussi une mesure, à 133 battements et un tiers. La grosse caisse tombe donc toujours au même endroit, et creuse quatre rayons.</p>
              {rings(RELEASES[0]?.parts ?? [], "ring")}
            </div>
          </div>
        </section>

        {RELEASES.map(({ title: name, by, text, parts, table: [under, side] }, i) => {
          const dark = under === "ink" || under === "brown";
          return (
            <section key={name} data-beat className="relative min-h-[170svh]">
              <Table under={under} stage={side} />
              <div data-view className={VIEW}>
                <div data-room className={ROOM} />
                <div data-solid style={{ background: `var(--${under})` }} className={`${SAYS} landscape:bg-transparent! ${dark ? "text-(--ivory)" : ""}`}>
                  <h2 style={{ "--size": sizeOf(name) } as CSSProperties} className={`${HEAD} lg:text-(length:--size)`}>{name}</h2>
                  <p className="mt-1.5 text-[clamp(1.0625rem,1.7vw,1.5rem)] leading-tight font-bold landscape:mt-3 landscape:max-lg:mt-1">{by}</p>
                  <p className={`${TEXT} mt-2 landscape:mt-4 landscape:max-lg:mt-2`}>{text}</p>
                  {rings(parts, `ring-${i}`)}
                  {aside(i, dark)}
                </div>
              </div>
            </section>
          );
        })}

        <section data-beat className="relative min-h-[170svh]">
          <Table under="pink" stage="brown" />
          <div data-view className={VIEW}>
            <div className="mt-[4.25rem] grid min-h-0 flex-1 place-items-center overflow-clip [container-type:size] landscape:absolute landscape:top-12 landscape:right-0 landscape:bottom-0 landscape:m-0 landscape:w-[58%] [@media(max-height:30rem)]:landscape:top-6! [@media(max-height:30rem)]:landscape:right-[4%]">
              <div role="group" aria-label={`Seize cases, ${VOICES[voice]?.name ?? ""}`} className="relative size-[min(calc(108cqh-2.5rem),96cqw)] landscape:size-[min(88cqh,92cqw)] [@media(max-height:30rem)]:landscape:size-[80cqh]">
                <div data-room className="absolute inset-[13%]" />
                <div ref={dial} aria-hidden="true" className="pointer-events-none absolute inset-0"><span className="absolute top-[10%] left-1/2 h-[4.5%] w-1.5 -translate-x-1/2 bg-(--red)" /></div>
                {[...(draft[voice] ?? "")].map((sign, i) => {
                  const on = sign !== ".";
                  const turn = (CIRCLE * (i + 0.25)) / 16;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={on}
                      aria-label={`Case ${i + 1}`}
                      onClick={() => engrave(i, on)}
                      style={{ left: `${50 - 46 * Math.sin(turn)}%`, top: `${50 - 46 * Math.cos(turn)}%` }}
                      className={`group absolute z-20 grid size-11 -translate-1/2 place-items-center rounded-full max-sm:size-10 [@media(max-height:30rem)]:landscape:size-10 ${FOCUS} focus-visible:outline-(--ivory)`}
                    >
                      <span className={`rounded-full border-3 border-(--ivory) transition-colors duration-150 group-hover:bg-(--red) ${i % 4 ? "size-7 max-sm:size-6" : "size-9 max-sm:size-8"} ${on ? "bg-(--ivory)" : ""}`} />
                    </button>
                  );
                })}
              </div>
            </div>
            <div data-solid className={`${SAYS} portrait:bg-(--pink)`}>
              <h2 className={HEAD}>Gravez la vôtre</h2>
              <p className={`${TEXT} mt-2 landscape:mt-4 landscape:max-lg:mt-2 ${SHORT}`}>Choisissez un son, puis ses places autour du disque. Chacun a son anneau, et le dernier, près du centre, les joue ensemble.</p>
              <fieldset className="mt-4 landscape:mt-6 landscape:max-lg:mt-3">
                <legend className="sr-only">Son à graver</legend>
                <div className="flex flex-wrap gap-1.5">
                  {VOICES.map(({ name }, i) => (
                    <label key={name} className={BOX}>
                      <input type="radio" name="voice" checked={voice === i} onChange={() => setVoice(i)} className={PICK} />
                      {name}
                    </label>
                  ))}
                </div>
              </fieldset>
              {aside(RELEASES.length, false)}
            </div>
          </div>
        </section>

        <section id="stack" data-beat className="relative min-h-svh">
          <Table under="ivory" stage="pink" />
          <div data-view className="relative z-20 flex min-h-svh flex-col landscape:justify-center">
            <div data-room className={`${ROOM} min-h-[38svh]! landscape:min-h-0!`} />
            <div data-solid className={`${SAYS} portrait:bg-(--ivory) landscape:py-10!`}>
              <h2 className={HEAD}>Votre pile</h2>
              {pile.length ? (
                <ul className="mt-3 max-w-[27rem] text-[1.125rem] font-bold landscape:mt-5">
                  {pile.map((i) => (
                    <li key={i} className="flex items-center justify-between gap-3 border-t-2 border-(--ink) py-1.5">
                      {i < RELEASES.length ? (
                        <span className="min-w-0 truncate">{names[i]}</span>
                      ) : (
                        <input type="text" value={title} maxLength={24} onChange={(e) => setTitle(e.target.value)} placeholder="Titre sur l’étiquette" aria-label="Titre de votre gravure" className={`h-11 min-w-0 flex-1 bg-transparent font-bold placeholder:text-(--ink)/65 ${FOCUS}`} />
                      )}
                      <span className="flex items-center gap-3"><bdi className="tabular-nums">{euros(priceOf(i))}</bdi><button type="button" onClick={() => keep(i)} aria-label={`Retirer ${names[i] ?? ""}`} className={`min-h-11 cursor-pointer text-[1rem] font-medium underline underline-offset-4 ${FOCUS}`}>Retirer</button></span>
                    </li>
                  ))}
                  <li className="flex justify-between border-t-2 border-(--ink) py-3"><span>Total</span><bdi className="tabular-nums">{euros(total)}</bdi></li>
                </ul>
              ) : (
                <p className={`${TEXT} mt-3 landscape:mt-5`}>Rien pour l’instant. Remontez au catalogue, ou gravez le vôtre.</p>
              )}
              <button type="button" onClick={() => setSaid(pile.length ? "Page de démonstration\u00a0: aucune commande n’est passée." : "Mettez d’abord un disque de côté.")} className={`${PILL} mt-4 bg-(--ink) text-(--ivory) hover:bg-(--red) hover:text-(--ink) ${FOCUS}`}>Commander</button>
              <p role="status" className="mt-2 min-h-6 text-[1.0625rem] font-medium">{said}</p>
              <p className="mt-4 max-w-[27rem] text-[0.9375rem] leading-snug">Page de démonstration. Le label, les artistes, les disques et les prix sont inventés. La musique est calculée par la page, et le dessin des sillons vient d’elle.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
