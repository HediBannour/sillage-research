"use client";

import "@fontsource-variable/big-shoulders/index.css";
import "@fontsource-variable/archivo/index.css";
import { useRef, useState, type CSSProperties } from "react";
import type { BufferGeometry, Group, Material, Mesh } from "three";
import { between, clamp, isLying, ramp, stepBack, useBeats, useFreeBands, type FreeBand } from "@/lib/sillage/pages/beats";
import { dice, painted } from "@/lib/sillage/pages/forms";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--sky": "#a7c6dd", "--ink": "#16202b", "--signal": "#f24d1f", "--chalk": "#f4f1ea" } as CSSProperties;
// Un angle minuscule et une caméra lointaine : les droites parallèles le restent, comme sur un plan d'architecte.
const RIG: StudioOptions = { lens: 7, exposure: 1.02, tone: "neutral", walls: "#8fa9bd", lamps: [{ size: [14, 14], at: [6, 9, 4], power: 2.4, soft: 0.8 }] };

/** Hauteur d'un étage, demi-largeur, et l'écart qui s'ouvre au-dessus de celui que l'on visite. */
const RISE = 3.6;
const HALF = 4;
const GAP = 5.2;
/** Du centre de l'image au sommet des arbres du toit, au premier écran d'un téléphone, en largeurs d'écran. */
const CROWN = 0.45;

type Verdict = "wait" | "yes" | "no";
interface Setup {
  verdict: Verdict;
  bands: readonly FreeBand[];
}
type Spot = readonly [number, number];
interface Walk {
  /** Un parcours fermé. L'agent marque un temps à chaque coin. */
  route: readonly Spot[];
  /** Secondes pour un tour, et avance au départ. */
  lap: number;
  shift: number;
  /** Part du tour pendant laquelle il porte une caisse. */
  load: readonly [number, number];
}

/** Où en est un agent sur son parcours, à l'instant donné. */
function stroll({ route, lap, shift }: Walk, time: number) {
  const turn = (((time / lap + shift) % 1) + 1) % 1;
  const leg = turn * route.length;
  const i = Math.floor(leg) % route.length;
  const [a, b] = [route[i] ?? [0, 0], route[(i + 1) % route.length] ?? [0, 0]];
  const t = ramp(0.16, 0.92, leg % 1);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, hop: Math.abs(Math.sin(t * Math.PI * 5)) * 0.07 * Math.sin(t * Math.PI), turn };
}

/** Un bloc dont la texture garde l'échelle du monde : le grain du béton est le même sur un poteau et sur un mur. */
function block(THREE: Three, [w, h, d]: readonly [number, number, number], [x, y, z]: readonly [number, number, number]): BufferGeometry {
  const geometry = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const [at, normal, uv] = [geometry.getAttribute("position"), geometry.getAttribute("normal"), geometry.getAttribute("uv")];
  for (let i = 0; i < at.count; i++) {
    const [px, py, pz] = [at.getX(i), at.getY(i), at.getZ(i)];
    if (Math.abs(normal.getY(i)) > 0.5) uv.setXY(i, px / 4, pz / 4);
    else uv.setXY(i, (Math.abs(normal.getX(i)) > 0.5 ? pz : px) / 4, py / 4);
  }
  return geometry;
}

/** Le béton des murs, coulé dans un coffrage de planches : une planche plus claire que l'autre, des trous de tirants, des bulles. Celui des sols, taloché : des nuages et des joints. */
function concrete(THREE: Three) {
  const deal = dice(11);
  const boards = Array.from({ length: 16 }, () => deal());
  const grit = Array.from({ length: 256 * 256 }, () => deal());
  // Le relief se calcule une fois : la teinte et la bosse le lisent toutes les deux.
  const fine = 512;
  const relief = new Float32Array(fine * fine);
  for (let i = 0; i < relief.length; i++) {
    const [u, v] = [((i % fine) + 0.5) / fine, (Math.floor(i / fine) + 0.5) / fine];
    const seam = Math.abs(((u * 16) % 1) - 0.5) < 0.47 ? 1 : 0.62;
    relief[i] = (0.8 + 0.12 * (boards[Math.floor(u * 16)] ?? 0) + 0.08 * (grit[Math.floor(u * 256) + Math.floor(v * 24) * 256] ?? 0)) * seam;
  }
  // Un trou ne regarde que son petit carré, pas tout le mur.
  const dig = (u: number, v: number, r: number, depth: number) => {
    const from = (at: number) => Math.max(0, Math.floor((at - r) * fine));
    const to = (at: number) => Math.min(fine, Math.ceil((at + r) * fine));
    for (let y = from(v); y < to(v); y++) {
      for (let x = from(u); x < to(u); x++) {
        if (Math.hypot((x + 0.5) / fine - u, (y + 0.5) / fine - v) < r) relief[x + y * fine] = (relief[x + y * fine] ?? 0) * depth;
      }
    }
  };
  for (let i = 0; i < 90; i++) dig(deal(), deal(), 0.0012 + deal() * 0.0024, 0.55);
  for (const u of [0.25, 0.75]) for (const v of [0.2, 0.7]) dig(u, v, 0.011, 0.35);
  const height = (u: number, v: number) => relief[Math.floor(u * fine) + Math.floor(v * fine) * fine] ?? 1;
  const shade = painted(THREE, fine, (u, v) => {
    const value = 0.5 + 0.5 * height(u, v);
    return [value, value, value];
  });
  const wave = (u: number, v: number, n: number, p: number) => Math.sin(Math.PI * 2 * (u * n + p)) * Math.sin(Math.PI * 2 * (v * n + p * 1.7));
  const floor = painted(THREE, fine, (u, v) => {
    const cloud = wave(u, v, 1, 0.1) + wave(v, u, 2, 0.37) * 0.6 + wave(u, v, 3, 0.71) * 0.45 + wave(v, u, 5, 0.23) * 0.3;
    const joint = Math.min(Math.abs(u - 0.5), Math.abs(v - 0.5)) < 0.0022 ? 0.55 : 1;
    const value = (0.9 + 0.035 * cloud + 0.035 * (grit[Math.floor(u * 256) + Math.floor(v * 256) * 256] ?? 0)) * joint;
    return [value, value, value];
  });
  for (const one of [shade, floor]) one.colorSpace = THREE.SRGBColorSpace;
  return { shade, floor, bump: painted(THREE, fine, (u, v) => [height(u, v), 0, 0]) };
}

/** Un chiffre peint au pochoir sur le mur. */
function stencil(THREE: Three, text: string) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [640, 640];
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.font = "900 760px 'Big Shoulders Variable', 'Big Shoulders', sans-serif";
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    pen.fillStyle = "#fff";
    pen.fillText(text, 320, 596);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

/** Ce qui bouge dans l'immeuble : appelé à chaque image avec l'heure et la décision prise à la porte. */
type Part = (time: number, gate: { open: number; back: number }) => void;

async function builder({ THREE, scene, camera, renderer }: Stage) {
  await document.fonts.load('900 760px "Big Shoulders Variable"', "1234").catch(() => []);
  camera.far = 400;
  camera.near = 10;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const { shade, floor, bump } = concrete(THREE);
  const cast = new THREE.MeshStandardMaterial({ color: "#d2ccc0", map: shade, bumpMap: bump, bumpScale: 1.4, roughness: 0.92, envMapIntensity: 0.4 });
  const screed = new THREE.MeshStandardMaterial({ color: "#d2ccc0", map: floor, roughness: 0.86, envMapIntensity: 0.4 });
  // Les six faces d'un bloc : seule celle du dessus est talochée.
  const raw = [cast, cast, screed, cast, cast, cast];
  // Une pièce s'assombrit vers ses coins : les murs près des dalles, le sol près des murs.
  cast.onBeforeCompile = screed.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 room; varying vec3 faces;").replace("#include <begin_vertex>", "#include <begin_vertex>\nroom = position; faces = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 room; varying vec3 faces;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float inside = step(-4.0, room.x) * step(-4.0, room.z);
        float wall = mix(0.55, 1.0, smoothstep(-0.1, 1.1, room.y)) * mix(0.62, 1.0, smoothstep(0.0, 1.5, ${(RISE - 0.5).toFixed(1)} - room.y));
        float ground = mix(0.5, 1.0, smoothstep(0.0, 1.7, room.x + 4.0)) * mix(0.5, 1.0, smoothstep(0.0, 1.7, room.z + 4.0));
        diffuseColor.rgb *= mix(1.0, mix(wall, ground, step(0.5, faces.y)), inside);`);
  };
  const steel = new THREE.MeshStandardMaterial({ color: "#3b4650", roughness: 0.45, metalness: 0.7 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#20272e", roughness: 0.8 });
  const signal = new THREE.MeshPhysicalMaterial({ color: "#ee4a1c", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 0.6 });
  const chalk = new THREE.MeshStandardMaterial({ color: "#f3efe5", roughness: 0.75 });
  const navy = new THREE.MeshStandardMaterial({ color: "#2f4d74", roughness: 0.6 });
  const leaf = new THREE.MeshStandardMaterial({ color: "#5d7f49", roughness: 1, envMapIntensity: 0.3 });
  const lamps = { on: new THREE.MeshBasicMaterial({ color: "#58d38b" }), off: new THREE.MeshBasicMaterial({ color: "#f24d1f" }) };

  const tower = new THREE.Group();
  scene.add(tower);
  const parts: Part[][] = [];
  const add = (to: Group, geometry: BufferGeometry, material: Material | Material[], x = 0, y = 0, z = 0): Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };
  const box = (to: Group, size: readonly [number, number, number], at: readonly [number, number, number], material: Material | Material[] = raw) => add(to, block(THREE, size, at), material);

  // Un pion : le corps d'un agent. La caisse qu'il porte apparaît quand il l'a prise.
  const pawnShape = new THREE.LatheGeometry([[0, 0], [0.27, 0], [0.28, 0.05], [0.21, 0.13], [0.15, 0.36], [0.12, 0.52], [0.16, 0.56], [0.16, 0.59], [0.1, 0.62], [0.17, 0.72], [0.19, 0.82], [0.16, 0.93], [0.09, 0.99], [0, 1.01]].map(([r = 0, h = 0]) => new THREE.Vector2(r, h)), 40);
  const crate = block(THREE, [0.46, 0.34, 0.46], [0, 0, 0]);
  const agent = (to: Group, walk: Walk, cargo: Material = chalk): Part => {
    const pawn = new THREE.Group();
    add(pawn, pawnShape, signal);
    const load = add(pawn, crate, cargo, 0, 1.22, 0);
    to.add(pawn);
    return (time) => {
      const { x, z, hop, turn } = stroll(walk, time);
      pawn.position.set(x, hop, z);
      load.visible = turn > walk.load[0] && turn < walk.load[1];
    };
  };

  const storey = (level: number, opening: "round" | "slots" | "grid" | "none") => {
    const group = new THREE.Group();
    tower.add(group);
    const tall = RISE - 0.5;
    box(group, [HALF * 2 + 0.9, 0.5, HALF * 2 + 0.9], [0.1, -0.25, 0.1]);
    box(group, [HALF * 2 + 1.5, 0.16, 0.5], [0.1, -0.42, HALF + 0.35]);
    box(group, [0.5, 0.16, HALF * 2 + 1.5], [HALF + 0.35, -0.42, 0.1]);
    if (opening === "none") return group;
    // Deux murs au fond. Celui de droite est percé, et le soleil dessine sa fenêtre sur le sol.
    box(group, [0.4, tall, HALF * 2 + 0.4], [-HALF - 0.2, tall / 2, 0]);
    const wall = new THREE.Shape([[-HALF, 0], [HALF, 0], [HALF, tall], [-HALF, tall]].map(([x, y]) => new THREE.Vector2(x, y)));
    const cut = (points: readonly (readonly [number, number])[]) => wall.holes.push(new THREE.Path(points.map(([x, y]) => new THREE.Vector2(x, y))));
    if (opening === "round") for (const x of [-1.9, 1.5]) cut(Array.from({ length: 64 }, (_, i) => [x + Math.cos((i / 64) * Math.PI * 2) * 1.05, tall / 2 + 0.05 + Math.sin((i / 64) * Math.PI * 2) * 1.05] as const));
    if (opening === "slots") for (let i = 0; i < 9; i++) cut([[-3.3 + i * 0.78, 0.5], [-2.95 + i * 0.78, 0.5], [-2.95 + i * 0.78, 2.6], [-3.3 + i * 0.78, 2.6]]);
    if (opening === "grid") for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cut([[-3.2 + i * 1.7, 0.45 + j * 1.15], [-1.95 + i * 1.7, 0.45 + j * 1.15], [-1.95 + i * 1.7, 1.35 + j * 1.15], [-3.2 + i * 1.7, 1.35 + j * 1.15]]);
    const pierced = new THREE.ExtrudeGeometry(wall, { depth: 0.4, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -HALF - 0.4);
    const [at, normal, uv] = [pierced.getAttribute("position"), pierced.getAttribute("normal"), pierced.getAttribute("uv")];
    for (let i = 0; i < at.count; i++) uv.setXY(i, (Math.abs(normal.getX(i)) > 0.5 ? at.getZ(i) : at.getX(i)) / 4, at.getY(i) / 4);
    add(group, pierced, cast);
    box(group, [0.7, tall, 0.7], [-HALF + 0.1, tall / 2, HALF - 0.05]);
    box(group, [0.7, tall, 0.7], [HALF - 0.05, tall / 2, -HALF + 0.1]);
    const number = add(group, new THREE.PlaneGeometry(2.7, 2.7).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ee4a1c", alphaMap: stencil(THREE, String(level)), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), -HALF + 0.012, 1.55, 0.9);
    number.castShadow = false;
    return group;
  };

  // Rez-de-chaussée fermé, puis les quatre métiers, puis le toit.
  const mail = storey(1, "round");
  const books = storey(2, "slots");
  const shop = storey(3, "grid");
  const gate = storey(4, "round");
  const roof = storey(5, "none");
  const storeys = [mail, books, shop, gate, roof];

  // 1. Le courrier : un tapis roulant, des casiers.
  box(mail, [6.6, 0.5, 1], [-0.2, 0.3, -2.7], steel);
  box(mail, [6.7, 0.06, 0.8], [-0.2, 0.58, -2.7], rubber);
  const letters = Array.from({ length: 6 }, (_, i) => box(mail, [0.6, 0.12 + (i % 3) * 0.13, 0.5], [0, 0.06 + (i % 3) * 0.065, 0], i % 3 === 1 ? navy : chalk));
  for (let i = 0; i < 4; i++) {
    box(mail, [0.9, 0.06, 0.8], [2.9, 0.05 + i * 0.5, 0.2 + 1], chalk);
    box(mail, [0.9, 0.06, 0.8], [2.9, 0.05 + i * 0.5, 0.2 + 2], chalk);
  }
  for (const z of [0.78, 1.7, 2.62]) box(mail, [0.9, 1.9, 0.05], [2.9, 0.95, z], chalk);
  for (const [y, z, one] of [[0.2, 1.2, navy], [0.7, 2.2, signal], [1.2, 1.2, chalk], [0.2, 2.15, chalk], [1.7, 2.2, navy]] as const) box(mail, [0.6, 0.24, 0.5], [2.9, y, z], one);
  parts.push([
    (time) => letters.forEach((one, i) => {
      const t = (((time * 0.05 + i / 6) % 1) + 1) % 1;
      one.position.set(-3.3 + t * 6.2, 0.61, -2.7);
      one.scale.setScalar(clamp(Math.min(t, 1 - t) * 18));
    }),
    agent(mail, { route: [[-1.6, -1.7], [1.9, 1.1], [-0.6, 1.9]], lap: 11, shift: 0, load: [0.08, 0.36] }),
    agent(mail, { route: [[0.6, -1.7], [2, 2.2], [-1.9, 2.9]], lap: 13, shift: 0.45, load: [0.08, 0.36] }, navy),
  ]);

  // 2. Les comptes : des piles de factures qui montent et descendent, un tampon.
  for (const x of [-2.4, -0.4, 1.6]) box(books, [1.5, 0.12, 1.1], [x, 0.78, -2.6], chalk);
  for (const x of [-2.4, -0.4, 1.6]) for (const s of [-0.62, 0.62]) box(books, [0.08, 0.74, 0.9], [x + s, 0.37, -2.6], steel);
  const piles = Array.from({ length: 6 }, (_, i) => add(books, block(THREE, [0.42, 1, 0.56], [0, 0.5, 0]), i % 3 === 2 ? navy : chalk, -2.75 + Math.floor(i / 2) * 2 + (i % 2) * 0.68, 0.84, -2.6));
  box(books, [1.7, 0.5, 1.7], [1.5, 0.25, 1.3]);
  const stamp = new THREE.Group();
  books.add(stamp);
  box(stamp, [1.1, 0.34, 1.1], [1.5, 0.17, 1.3], signal);
  box(stamp, [0.22, 1.5, 0.22], [1.5, 1.05, 1.3], steel);
  for (const [x, z] of [[0.75, 0.55], [2.25, 2.05]] as const) box(books, [0.12, 2.5, 0.12], [x, 1.25, z], steel);
  const sheet = box(books, [0.8, 0.05, 0.8], [0, 0.03, 0], chalk);
  parts.push([
    (time) => {
      piles.forEach((pile, i) => pile.scale.setY(0.16 + 0.42 * (0.5 + 0.5 * Math.sin(time * 0.35 + i * 1.9))));
      const beat = (time * 0.42) % 1;
      stamp.position.y = 0.55 + 0.9 * (1 - ramp(0.34, 0.44, beat) + ramp(0.5, 0.78, beat));
      sheet.position.set(1.5 + (ramp(0.78, 1, beat) - (1 - ramp(0, 0.24, beat))) * 1.7, 0.5, 1.3);
    },
    agent(books, { route: [[-2.4, -1.5], [-2.2, 2.2], [0.1, 1.3]], lap: 12, shift: 0.1, load: [0.06, 0.6] }),
    agent(books, { route: [[1.7, -1.5], [-0.4, -1.4], [-0.9, 3]], lap: 15, shift: 0.6, load: [0.3, 0.62] }, navy),
  ]);

  // 3. L'atelier : un mur qui se monte brique à brique sous un portique, et ses témoins de test.
  const bricks = Array.from({ length: 24 }, (_, i) => add(shop, block(THREE, [0.86, 0.42, 0.5], [0, 0, 0]), i % 7 === 3 ? navy : chalk, -2.1 + (i % 6) * 0.9 + (Math.floor(i / 6) % 2) * 0.22, 0.21 + Math.floor(i / 6) * 0.44, -1.6));
  for (const x of [-3.1, 3.3]) box(shop, [0.16, 2.8, 0.16], [x, 1.4, -1.6], steel);
  box(shop, [6.6, 0.2, 0.2], [0.1, 2.8, -1.6], steel);
  const hook = new THREE.Group();
  shop.add(hook);
  box(hook, [0.5, 0.24, 0.5], [0, 2.8, 0], signal);
  const rope = add(hook, new THREE.CylinderGeometry(0.02, 0.02, 1, 8).translate(0, -0.5, 0), steel, 0, 2.7, 0);
  const held = add(hook, block(THREE, [0.86, 0.42, 0.5], [0, 0, 0]), chalk);
  box(shop, [2.6, 0.5, 0.12], [1.2, 0.95, 3.1], steel);
  const tests = Array.from({ length: 6 }, (_, i) => add(shop, new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24).rotateX(Math.PI / 2), lamps.off, 0.2 + i * 0.4, 0.95, 3.18));
  box(shop, [0.1, 0.75, 0.1], [1.2, 0.36, 3.1], steel);
  parts.push([
    (time) => {
      const run = (time * 0.62) % 27;
      const laid = Math.floor(run);
      bricks.forEach((brick, i) => (brick.visible = i < laid));
      const next = bricks[Math.min(laid, 23)]?.position ?? new THREE.Vector3();
      const t = run % 1;
      const busy = laid < 24;
      hook.position.set(3 + (next.x - 3) * ramp(0.05, 0.5, busy ? t : 0), 0, -1.6);
      const low = next.y + (2.3 - next.y) * (1 - ramp(0.55, 0.98, busy ? t : 0));
      held.position.y = low;
      rope.scale.y = 2.7 - low;
      held.visible = busy;
      tests.forEach((one, i) => (one.material = laid >= (i + 1) * 4 ? lamps.on : lamps.off));
    },
    agent(shop, { route: [[3, 0.2], [2.4, 2.1], [-2.6, 2.3], [-1.4, -0.4]], lap: 14, shift: 0, load: [0, 0] }),
    agent(shop, { route: [[-2.8, 0.6], [0.4, 0.3], [0.2, 2.2]], lap: 11, shift: 0.3, load: [0.02, 0.3] }),
  ]);

  // 4. La porte : l'agent attend, et n'entre que si une personne l'a dit.
  box(gate, [0.5, 2.7, 2.2], [0.4, 1.35, -2.9]);
  box(gate, [0.5, 2.7, 1.7], [0.4, 1.35, 3.1]);
  box(gate, [0.5, 0.5, 3.9], [0.4, 2.45, 0.3]);
  const leafDoor = add(gate, block(THREE, [0.24, 2.2, 4], [0, 1.1, 0.25]), signal, 0.79, 0, 0);
  const asking = new THREE.Group();
  add(asking, pawnShape, signal);
  const invoice = add(asking, crate, chalk, 0, 1.22, 0);
  gate.add(asking);
  const queue = [[2.9, 1.7], [3.2, 2.9]] as const;
  for (const [x, z] of queue) add(gate, pawnShape, signal, x, 0, z);
  box(gate, [1.3, 1.3, 1.3], [-2.4, 0.65, -2.4], navy);
  parts.push([
    (time, { open, back }) => {
      // Elle monte, comme une herse.
      leafDoor.position.y = 2.15 * ramp(0, 0.5, open);
      const pass = ramp(0.45, 1, open);
      asking.position.set(1.8 - pass * 3.6 + back * 1.3, Math.abs(Math.sin(time * 1.4)) * 0.03 * (1 - pass) + Math.abs(Math.sin(pass * 16)) * 0.08 * Math.sin(pass * Math.PI), 0.3 - pass * 1.7 + back * 2.2);
      invoice.visible = pass < 0.98;
    },
  ]);

  // 5. Le toit : des bacs, des arbres, un banc.
  box(roof, [HALF * 2 + 0.9, 0.7, 0.3], [0.1, 0.35, -HALF - 0.2]);
  box(roof, [0.3, 0.7, HALF * 2 + 0.9], [-HALF - 0.2, 0.35, 0.1]);
  const deal = dice(23);
  for (const [x, z, w, d] of [[-2.3, -2.4, 2.6, 2.2], [2.2, -2.7, 2.2, 1.6], [-2.6, 1.7, 1.8, 3]] as const) {
    box(roof, [w, 0.6, d], [x, 0.3, z]);
    // Des boules de buis, taillées : une sphère dont la surface frise.
    for (let i = 0; i < 3; i++) {
      const [along2, tall, wide] = [(i - 1) * 0.68, 0.35 + deal() * 1.15, 0.36 + deal() * 0.24];
      const [tx, tz] = w > d ? [x + along2 * (w / 2.1), z + (deal() - 0.5) * 0.5] : [x + (deal() - 0.5) * 0.4, z + along2 * (d / 2.3)];
      add(roof, new THREE.CylinderGeometry(0.035, 0.05, tall, 8).translate(0, tall / 2, 0), steel, tx, 0.6, tz);
      const ball = new THREE.IcosahedronGeometry(wide, 14);
      const at = ball.getAttribute("position");
      for (let j = 0; j < at.count; j++) {
        const curl = 1 + 0.045 * Math.sin(at.getX(j) * 41 + i) * Math.sin(at.getY(j) * 37 + 2 * i) * Math.sin(at.getZ(j) * 43);
        at.setXYZ(j, at.getX(j) * curl, at.getY(j) * curl, at.getZ(j) * curl);
      }
      ball.computeVertexNormals();
      add(roof, ball, leaf, tx, 0.6 + tall + wide * 0.8, tz);
    }
  }
  box(roof, [2.4, 0.16, 0.6], [1.4, 0.5, 1.6], chalk);
  for (const x of [0.5, 2.3]) box(roof, [0.18, 0.42, 0.5], [x, 0.21, 1.6]);
  parts.push([agent(roof, { route: [[0.2, -0.6], [2.8, 0.2], [2.6, 3], [-0.8, 2.9]], lap: 16, shift: 0, load: [0, 0] })]);

  // La cage d'ascenseur suit toute la hauteur ; la cabine est toujours à l'étage que l'on lit.
  const shaft = new THREE.Group();
  scene.add(shaft);
  const rails = [[HALF + 1.05, -HALF + 0.1], [HALF + 2.25, -HALF + 0.1], [HALF + 1.05, -HALF + 1.4], [HALF + 2.25, -HALF + 1.4]] as const;
  for (const [x, z] of rails) box(shaft, [0.09, 60, 0.09], [x, 18, z], steel);
  const cabin = new THREE.Group();
  scene.add(cabin);
  box(cabin, [1.05, 0.12, 1.15], [HALF + 1.65, 0.02, -HALF + 0.75], signal);
  box(cabin, [1.05, 0.12, 1.15], [HALF + 1.65, 2.2, -HALF + 0.75], signal);
  box(cabin, [0.08, 2.2, 1.15], [HALF + 1.16, 1.1, -HALF + 0.75], signal);
  box(cabin, [1.05, 2.2, 0.08], [HALF + 1.65, 1.1, -HALF + 0.2], signal);

  const plinth = new THREE.Group();
  tower.add(plinth);
  box(plinth, [HALF * 2 + 0.4, 40, HALF * 2 + 0.4], [0.1, -20.5, 0.1]);
  for (let i = 0; i < 4; i++) box(plinth, [HALF * 2 + 0.9, 0.5, HALF * 2 + 0.9], [0.1, -RISE * (i + 1) - 0.25, 0.1]);

  scene.add(new THREE.HemisphereLight("#cfe4f5", "#8d8274", 1.15));
  const sun = new THREE.DirectionalLight("#fff1dc", 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.radius = 2;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 });
  scene.add(sun, sun.target);

  const door = { open: 0, back: 0 };
  return ({ width, height, aspect, at, time, delta, pointer, still }: Shot, { verdict, bands }: Setup) => {
    const narrow = aspect < 1;
    const lying = isLying(width, height);
    const ease = still ? 1 : 1 - Math.exp(-delta * 2.6);
    door.open += ((verdict === "yes" ? 1 : 0) - door.open) * ease;
    door.back += ((verdict === "no" ? 1 : 0) - door.back) * ease;

    // Au premier écran, l'immeuble est fermé. Puis il s'ouvre à l'étage que l'on lit.
    const seen = ramp(0.15, 0.95, at);
    const lift = Math.max(0, between([0, 0, 1, 2, 3, 4], at));
    storeys.forEach((group, i) => (group.position.y = i * RISE + GAP * seen * ramp(0.15, 0.85, i - lift)));
    const level = lift * RISE;
    cabin.position.y = level + (1 - seen) * RISE * 1.5;
    const clock = still ? 5.2 : time;
    parts.forEach((list, i) => {
      if (Math.abs(i - lift) < 1.2 || seen < 1) list.forEach((play) => play(clock, door));
    });

    const far = between([158, 126, 126, 126, 126, 128], at) * (narrow ? 1.06 : stepBack(aspect, lying));
    const swing = Math.PI / 4 + between([-0.16, 0, 0.05, -0.04, 0.08, -0.1], at) + pointer.x * 0.035;
    const rise = between([0.44, 0.56, 0.56, 0.56, 0.56, 0.48], at);
    const y = between([8.2, 1.1, 1.1, 1.1, 1.1, 0.9], at) + level;
    camera.position.set(Math.sin(swing) * Math.cos(rise) * far, y + Math.sin(rise) * far + pointer.y * 0.8, Math.cos(swing) * Math.cos(rise) * far);
    camera.lookAt(0, y, 0);
    // Sur un écran tenu droit, les arbres du toit commencent sous le premier texte, et les câbles passent à sa droite. Ensuite, l'étage est au milieu de la place libre.
    const seats = bands.map(({ top, bottom }, i) => 0.5 - (i ? bottom / 2 : top + 16 + CROWN * width) / height);
    reframe(camera, narrow ? between([0.045, -0.02], at) : between(lying ? [0.25, 0.25, 0.25, 0.25, 0.25, 0.25] : [0.23, 0.18, 0.18, 0.18, 0.18, 0.19], at), narrow ? between(seats, at) : 0);
    sun.position.set(-7, y + 17, 15);
    sun.target.position.set(0, y, 0);
    return !still;
  };
}

const JOBS = [
  { name: "Le courrier", text: "Il lit les demandes qui arrivent et les range par sujet. Vous trouvez les urgentes en haut de la pile.", opens: "La boîte de réception, en lecture", shut: "Répondre à votre place" },
  { name: "Les comptes", text: "Il rapproche chaque facture de son paiement, et vous montre celles qui ne tombent pas juste.", opens: "Les factures et le relevé de banque", shut: "Payer" },
  { name: "L’atelier", text: "Il corrige un défaut, relance les tests, et ne vous appelle que lorsque tout passe.", opens: "Une copie du code", shut: "Mettre en ligne" },
] as const;

const TITLE = "lg:max-w-[5.2em] font-[Big_Shoulders_Variable,Big_Shoulders,sans-serif] text-[clamp(3.5rem,7.3vw,8rem)] leading-[0.86] font-[850] tracking-[-0.012em]";
const TEXT = "max-w-[25rem] max-lg:landscape:max-w-[min(25rem,44vw)] lg:max-w-[min(25rem,29vw)] text-[1.1875rem] leading-[1.45]";
const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const PLACE = "sticky top-0 isolate flex h-svh flex-col justify-end px-5 pb-10 max-lg:landscape:justify-center max-lg:landscape:pb-0 sm:px-10 lg:justify-center lg:px-16 lg:pb-0";
/** Sur un écran tenu droit, l'immeuble descend derrière le texte : un voile de ciel l'efface, du titre jusqu'en bas. */
const VEIL = "relative max-lg:portrait:before:absolute max-lg:portrait:before:-inset-x-5 max-lg:portrait:before:-top-20 max-lg:portrait:before:bottom-[calc(100svh-100lvh-2.5rem)] max-lg:portrait:before:-z-10 max-lg:portrait:before:bg-[linear-gradient(transparent,var(--sky)_5rem)] max-lg:portrait:sm:before:-inset-x-10";
const BUTTON = `inline-flex min-h-13 items-center px-6 text-[1.125rem] font-semibold ${FOCUS}`;

/** La page d'un système d'agents. Chaque agent a son étage, et le défilement est l'ascenseur. */
export function AgentOs() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [verdict, setVerdict] = useState<Verdict>("wait");
  const { read } = useBeats(root);
  const bands = useFreeBands(root);
  const status = useStudio(stage, { ...RIG, read }, builder, { verdict, bands });
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--sky) font-[Archivo_Variable,Archivo,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--sky)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-10 lg:px-16">
            <a href="#entrance" className={`font-[Big_Shoulders_Variable,Big_Shoulders,sans-serif] text-[2rem] leading-none font-[850] ${FOCUS}`}>Palier</a>
            <a href="#roof" className={`inline-flex min-h-11 items-center bg-(--ink) px-5 text-[1rem] font-semibold text-(--chalk) transition-colors duration-150 hover:bg-(--signal) hover:text-(--ink) ${FOCUS}`}>Commencer</a>
          </header>
          <section id="entrance" data-beat className="flex min-h-svh flex-col px-5 pt-28 pb-24 max-lg:landscape:pt-20 max-lg:landscape:pb-6 sm:px-10 lg:justify-center lg:px-16 lg:py-0">
            <h1 className="max-w-[5.4em] lg:max-w-[4.4em] font-[Big_Shoulders_Variable,Big_Shoulders,sans-serif] text-[19.5vw] sm:text-[clamp(4.75rem,min(13.4vw,24svh),13.5rem)] max-lg:landscape:text-[min(12vw,20svh)] pb-[0.08em] leading-[0.85] font-[900] tracking-[-0.018em]">Chaque agent a son étage</h1>
            <p className={`${TEXT} mt-7 max-sm:max-w-[17rem] max-[22rem]:max-w-[15.25rem]`}>Palier fait travailler des agents sans vous. Chacun a une tâche, une clé, et une porte que vous seul ouvrez.</p>
          </section>
          {JOBS.map(({ name, text, opens, shut }) => (
            <section key={name} data-beat className="min-h-[180svh]">
              <div className={PLACE}>
                <div className={VEIL}>
                  <h2 className={TITLE}>{name}</h2>
                  <p className={`${TEXT} mt-4`}>{text}</p>
                  <dl className="mt-6 grid max-w-[25rem] gap-3 max-lg:landscape:max-w-[min(25rem,44vw)] lg:max-w-[min(25rem,29vw)] text-[1.0625rem] leading-snug">
                    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3">
                      <dt>Sa clé ouvre</dt>
                      <dd className="font-semibold">{opens}</dd>
                    </div>
                    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3">
                      <dt>Reste fermé</dt>
                      <dd className="font-semibold line-through decoration-(--signal) decoration-2">{shut}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>
          ))}
          <section data-beat className="min-h-[180svh]">
            <div className={PLACE}>
              <div className={VEIL}>
                <h2 className={TITLE}>La porte</h2>
                <p className={`${TEXT} mt-4`}>L’agent des comptes demande à payer 1&nbsp;840&nbsp;€ à un fournisseur. Cette porte n’a de poignée que de votre côté.</p>
                <div className="mt-6 flex flex-wrap gap-3 max-lg:landscape:gap-2">
                  <button type="button" aria-pressed={verdict === "yes"} onClick={() => setVerdict("yes")} className={`${BUTTON} max-lg:landscape:px-3.5 max-lg:landscape:text-[1rem] bg-(--ink) text-(--chalk) transition-colors duration-150 hover:bg-(--signal) hover:text-(--ink)`}>Autoriser le paiement</button>
                  <button type="button" aria-pressed={verdict === "no"} onClick={() => setVerdict("no")} className={`${BUTTON} max-lg:landscape:px-3.5 max-lg:landscape:text-[1rem] border-2 border-(--ink) transition-colors duration-150 hover:bg-(--ink) hover:text-(--chalk)`}>Refuser</button>
                </div>
                <p role="status" className="mt-4 min-h-[3.1em] max-w-[25rem] max-lg:landscape:max-w-[min(25rem,44vw)] lg:max-w-[min(25rem,29vw)] text-[1.0625rem] leading-[1.45] font-semibold">
                  {verdict === "yes" ? "Payé. La porte se refermera derrière lui." : verdict === "no" ? "Refusé. Il rapporte la facture et note votre décision." : ""}
                </p>
              </div>
            </div>
          </section>
          <section id="roof" data-beat className={`${PLACE} relative! min-h-svh`}>
            <div className={VEIL}>
              <h2 className={`${TITLE} max-w-[5em]`}>Ouvrez le premier étage</h2>
              <p className={`${TEXT} mt-5`}>Un agent, une tâche, une clé. Vous en ajouterez un deuxième quand le premier tiendra tout seul.</p>
              <p className="mt-7">
                <a href="mailto:bonjour@palier.example" className={`${BUTTON} bg-(--signal) text-(--ink) transition-colors duration-150 hover:bg-(--ink) hover:text-(--chalk)`}>Commencer avec un agent</a>
              </p>
            </div>
          </section>
        </main>
      </div>
      <footer className="relative bg-(--ink) px-5 py-8 text-[1rem] text-(--chalk) sm:px-10 lg:px-16">Page de démonstration. Produit, agents et facture inventés.</footer>
    </div>
  );
}
