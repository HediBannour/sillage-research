"use client";

import "@fontsource-variable/jost/index.css";
import { useRef, useState, type CSSProperties } from "react";
import type { BufferGeometry } from "three";
import { along, between, clamp, isLying, fitBand, ramp, stepBack, useBeats, useFreeBands, type FreeBand } from "@/lib/sillage/pages/beats";
import { dice, outline } from "@/lib/sillage/pages/forms";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const INK = "#15181c";
/** Le papier au ras de l'horizon, puis en plein jour. */
const PAPER = ["#ecccb8", "#e4e8ea"] as const;
const paperAt = (noon: number) => {
  const [from, to] = PAPER.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)));
  return `rgb(${from?.map((value, i) => Math.round(value + ((to?.[i] ?? value) - value) * noon)).join(" ")})`;
};
const LIGHTS: StudioOptions = { lens: 17, exposure: 1, tone: "neutral", walls: "#8d97a3", lamps: [{ size: [14, 14], at: [0, 9, 0], power: 0.8, soft: 1, tint: "#dfe9f6" }] };

/** La maison est posée ici : la course du soleil est celle de ce lieu. */
const LATITUDE = 43.3;
const DAYS = [
  { name: "21 juin", tilt: 23.44 },
  { name: "20 mars", tilt: 0 },
  { name: "21 décembre", tilt: -23.44 },
] as const;
const RAD = Math.PI / 180;
/** Direction du soleil (est, haut, sud) à une heure solaire. Sa deuxième valeur est le sinus de sa hauteur. */
function sunAt(tilt: number, hour: number): [number, number, number] {
  const [here, lean, turn] = [LATITUDE * RAD, tilt * RAD, (hour - 12) * 15 * RAD];
  return [
    -Math.cos(lean) * Math.sin(turn),
    Math.sin(here) * Math.sin(lean) + Math.cos(here) * Math.cos(lean) * Math.cos(turn),
    Math.sin(here) * Math.cos(lean) * Math.cos(turn) - Math.cos(here) * Math.sin(lean),
  ];
}
const heightAt = (tilt: number, hour: number) => Math.asin(sunAt(tilt, hour)[1]) / RAD;
/** Du lever au coucher, à cinq degrés près : plus bas, les ombres sortent de la maquette. */
const daylight = (tilt: number) => {
  const half = Math.acos((Math.sin(5 * RAD) - Math.sin(LATITUDE * RAD) * Math.sin(tilt * RAD)) / (Math.cos(LATITUDE * RAD) * Math.cos(tilt * RAD))) / RAD / 15;
  return [12 - half, 12 + half] as const;
};

type Block = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** Une ouverture dans un mur : de, à, bas, haut. */
type Hole = readonly [from: number, to: number, low: number, high: number];
/** Un mur percé, en blocs pleins : allèges, linteaux et trumeaux. */
function wall(along: "x" | "z", at: number, from: number, to: number, low: number, high: number, holes: readonly Hole[] = [], thick = 0.26): Block[] {
  const block = (a: number, b: number, y0: number, y1: number): Block => (along === "x" ? [a, y0, at, b, y1, at + thick] : [at, y0, a, at + thick, y1, b]);
  const blocks: Block[] = [];
  let last = from;
  for (const [a, b, y0, y1] of holes) {
    blocks.push(block(last, a, low, high));
    if (y0 > low) blocks.push(block(a, b, low, y0));
    if (y1 < high) blocks.push(block(a, b, y1, high));
    last = b;
  }
  return [...blocks, block(last, to, low, high)];
}

/** La maison, en mètres. Le sud est vers les z positifs, l'est vers les x positifs. */
const HOUSE: readonly Block[] = [
  // Le socle : une barre basse, adossée à la pente.
  [-8.2, -0.3, -3.2, 4.2, 0.02, 2.8],
  ...wall("x", -3, -8, 4, 0, 3),
  ...wall("z", -8, -2.74, 2.6, 0, 3, [[-0.4, 1.4, 0, 2.3]]),
  ...wall("z", 3.74, -2.74, 2.6, 0, 3, [[-1.6, 1.8, 0.9, 2.3]]),
  ...wall("z", -4.3, -2.74, 1.1, 0, 3, [[-0.2, 0.8, 0, 2.2]], 0.14),
  ...wall("z", -0.7, -2.74, 1.4, 0, 3, [[0, 1, 0, 2.2]], 0.14),
  ...[-8, -5.95, -3.9, -1.85, 0.2, 2.25, 3.84].map((x): Block => [x, 0, 2.44, x + 0.16, 3, 2.6]),
  // La toiture du socle sert de terrasse. Quatre morceaux, autour de la trémie de l'escalier.
  [-8.4, 3, -3.2, 0.45, 3.3, 3.2],
  [2.05, 3, -3.2, 4.4, 3.3, 3.2],
  [0.45, 3, -3.2, 2.05, 3.3, -2.5],
  [0.45, 3, 1.7, 2.05, 3.3, 3.2],
  ...Array.from({ length: 17 }, (_, i): Block => [0.6, i * 0.186, 1.6 - i * 0.25, 1.9, (i + 1) * 0.186, 1.6 - (i + 1) * 0.25 + 0.02]),
  // La barre haute sort de la colline et passe au-dessus du vide.
  [-2.8, 3, -9.5, 2.8, 3.3, -3.2],
  [-2.8, 3, 3.2, 2.8, 3.3, 7.8],
  ...wall("z", -2.6, -9.4, 7.6, 3.3, 6.1, [[-7.6, -6, 4.2, 5.5], [-1.2, 2.4, 3.3, 5.6], [4.4, 5.6, 3.9, 5.6]]),
  ...wall("z", 2.34, -9.4, 7.6, 3.3, 6.1, [[-7, -2, 4.9, 5.5], [0.4, 3, 3.3, 5.6], [6.2, 7.4, 3.3, 6]]),
  ...wall("x", -9.4, -2.34, 2.34, 3.3, 6.1, [[-0.6, 0.6, 3.3, 5.5]]),
  ...wall("x", -5.7, -2.34, 2.34, 3.3, 6.1, [[-1.9, -1, 3.3, 5.4]], 0.14),
  ...wall("x", -2.9, -2.34, 0.3, 3.3, 6.1, [[-1.9, -1, 3.3, 5.4]], 0.14),
  ...wall("z", 0.3, -5.6, -2.9, 3.3, 6.1, [[-4.4, -3.5, 3.3, 5.4]], 0.14),
  ...[-2.34, -1.2, -0.05, 1.1, 2.24].map((x): Block => [x, 3.3, 6, x + 0.1, 6.1, 6.1]),
  // Le toit et ses deux verrières.
  [-2.9, 6.1, -9.7, -1, 6.4, 7.9],
  [0.6, 6.1, -9.7, 2.9, 6.4, 7.9],
  [-1, 6.1, -9.7, 0.6, 6.4, -5],
  [-1, 6.1, -3.6, 0.6, 6.4, 0.2],
  [-1, 6.1, 1.8, 0.6, 6.4, 7.9],
  ...[-5, 0.2].flatMap((z): Block[] => [...wall("x", z - 0.1, -1.1, 0.7, 6.4, 7.05, [], 0.1), ...wall("x", z + 1.4 + (z > 0 ? 0.2 : 0), -1.1, 0.7, 6.4, 6.75, [], 0.1), ...wall("z", -1.1, z, z + 1.5, 6.4, 6.8, [], 0.1), ...wall("z", 0.6, z, z + 1.5, 6.4, 6.8, [], 0.1)]),
  [-2.2, 6.4, 3, -1.5, 7.7, 3.6],
  // Du mobilier, pour l'échelle : table, bancs, lit, plan de travail.
  [-7, 0.7, -1.2, -5, 0.78, -0.3],
  [-6.9, 0, -1, -6.8, 0.7, -0.5],
  [-5.2, 0, -1, -5.1, 0.7, -0.5],
  [-3.6, 0, -2.6, -1.2, 0.9, -2],
  [-1.9, 3.3, -8.6, -0.1, 3.8, -6.6],
  [-1.6, 3.3, 3.2, -0.6, 3.7, 5.2],
  // Dehors : le mur de soutènement, le bassin, l'escalier du jardin.
  [-15, 0, -3.6, -8, 1.8, -3.3],
  [4, 0, -3.6, 5, 2.4, -3.3],
  ...Array.from({ length: 12 }, (_, i): Block => [5, 0, -3.3 - (i + 1) * 0.42, 6.5, (i + 1) * 0.275, -3.3 - i * 0.42]),
  [-14, 0, -0.2, -9.6, 0.32, 0],
  [-14, 0, 3, -9.6, 0.32, 3.2],
  [-14.2, 0, -0.2, -14, 0.32, 3.2],
  [-9.6, 0, -0.2, -9.4, 0.32, 3.2],
];
/** Les arbres du modèle réduit : place, altitude, rayon. Des boules de mousse, comme sur toute maquette. */
const TREES = [[-12.5, 1.1, -7.2, 1.5], [-10, 2.2, -9.4, 1.9], [-6.6, 2.2, -8.2, 1.3], [8.8, 1.65, -7.4, 1.7], [11.6, 2.75, -10.2, 2], [7.4, 0, 1.2, 1.35], [13, 0.5, -5.2, 1.4], [11.8, -1.1, 6.8, 1.6], [-7.4, -1.1, 7.2, 1.5], [-12.6, -2.2, 9.6, 1.9], [8, -2.75, 11.4, 1.4]] as const;
const PEOPLE = [[-6.6, 3.3, 1.4], [-5.9, 3.3, 1.7], [5.7, 0.55, -3.9], [-9, 0, 4]] as const;

const STEP = 0.55;
/** Jusqu'où avance la feuille numéro k du terrain. Au-dessus de zéro la colline, au-dessous la vallée. */
const edgeAt = (k: number, x: number) => (k >= 0 ? -4.1 - k * 1.12 : 4 - k * 1.2) + 0.55 * Math.sin(x * 0.27 + k * 0.33) + 0.2 * Math.sin(x * 0.71 + 1.3);

function bricks(THREE: Three, blocks: readonly Block[]): BufferGeometry {
  const parts = blocks.map(([x0, y0, z0, x1, y1, z1]) => new THREE.BoxGeometry(x1 - x0, y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  return joined(THREE, parts);
}
/** Plusieurs volumes en un seul, sans outil extérieur : positions et normales suffisent à une maquette blanche. */
function joined(THREE: Three, parts: readonly BufferGeometry[]): BufferGeometry {
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const whole = new THREE.BufferGeometry();
  for (const name of ["position", "normal"]) {
    const arrays = flat.map((part) => part.getAttribute(name).array as Float32Array);
    const all = new Float32Array(arrays.reduce((sum, one) => sum + one.length, 0));
    arrays.reduce((at, one) => (all.set(one, at), at + one.length), 0);
    whole.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  for (const part of [...parts, ...flat]) part.dispose();
  return whole;
}
/** Le terrain : des feuilles de carton découpées sur les courbes de niveau, empilées. */
function ground(THREE: Three): BufferGeometry {
  const chance = dice(9);
  const sheets = Array.from({ length: 18 }, (_, i) => i - 9).map((k) => {
    const [left, right] = [-16 - chance() * 0.07, 16 + chance() * 0.07];
    const curve = Array.from({ length: 65 }, (_, i): [number, number] => {
      const x = right + ((left - right) * i) / 64;
      return [x, -edgeAt(k, x)];
    });
    const sheet = new THREE.ExtrudeGeometry(outline(THREE, [[left, 14], [left, 14], ...curve.reverse(), [right, 14]]), { depth: STEP, bevelEnabled: false });
    return sheet.rotateX(-Math.PI / 2).translate(0, k * STEP, 0);
  });
  // De la plus haute à la plus basse : ce qu'une feuille cache n'est pas peint pour rien.
  return joined(THREE, [...sheets.reverse(), new THREE.BoxGeometry(33, 1.2, 31.5).translate(0, -9 * STEP - 0.6, 1.6)]);
}

interface Setup {
  hour: number;
  tilt: number;
  bands: readonly FreeBand[];
}
/** Ce que la maison occupe à chaque section, sur un écran tenu droit. Le bas du terrain peut passer sous le texte, pas elle. */
const SPANS = [[0.3, 0.32], [0.2, 0.27], [0.36, 0.41], [0.15, 0.2], [0.3, 0.26]] as const;

function model({ THREE, scene, camera, renderer }: Stage) {
  renderer.localClippingEnabled = true;
  scene.environmentIntensity = 0.55;
  const house = new THREE.Group();
  house.scale.setScalar(0.1);
  house.position.set(0, -0.12, 0);
  scene.add(house);

  // Deux coupes : une verticale, face à l'est, et une horizontale. L'ombre s'arrête au même endroit que la matière.
  const upright = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 9);
  const level = new THREE.Plane(new THREE.Vector3(0, -1, 0), 9);
  const planes = [upright, level];
  const card = (color: string) => new THREE.MeshLambertMaterial({ color, clippingPlanes: planes, clipShadows: true, shadowSide: THREE.DoubleSide });
  const land = ground(THREE);
  const built = bricks(THREE, HOUSE);
  const solids = [new THREE.Mesh(built, card("#f7f6f3")), new THREE.Mesh(land, card("#e9e7e2"))];

  // Un volume coupé montre son dos : peint d'une couleur unie, il devient le plein du dessin d'architecte.
  // Deux volumes qui se touchent partagent une face : le plein passe devant.
  const front = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 };
  const poche = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, clippingPlanes: planes, ...front });
  const earth = new THREE.MeshBasicMaterial({ color: "#b9b7b1", side: THREE.BackSide, clippingPlanes: planes, ...front });
  earth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", "if (mod(gl_FragCoord.x + gl_FragCoord.y, 11.0) < 1.6) gl_FragColor.rgb *= 0.45;");
  };
  house.add(...solids, new THREE.Mesh(built, poche), new THREE.Mesh(land, earth));

  const foam = new THREE.Mesh(joined(THREE, TREES.flatMap(([x, y, z, r]) => [new THREE.IcosahedronGeometry(r, 4).translate(x, y + r * 1.5, z), new THREE.CylinderGeometry(0.07, 0.07, r, 8).translate(x, y + r * 0.45, z)])), new THREE.MeshLambertMaterial({ color: "#f3f2ee", side: THREE.DoubleSide, clippingPlanes: [upright], clipShadows: true }));
  const crowd = new THREE.Mesh(joined(THREE, PEOPLE.flatMap(([x, y, z]) => [new THREE.CapsuleGeometry(0.17, 1.05, 4, 12).translate(x, y + 0.72, z), new THREE.SphereGeometry(0.14, 16, 12).translate(x, y + 1.6, z)])), new THREE.MeshLambertMaterial({ color: "#4d5359", clippingPlanes: planes, clipShadows: true }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3).rotateX(-Math.PI / 2).translate(-11.8, 0.2, 1.5), new THREE.MeshStandardMaterial({ color: "#7f97a6", roughness: 0.08, metalness: 0.4, clippingPlanes: [upright] }));
  house.add(foam, crowd, water);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(0, -0.735, 0), new THREE.ShadowMaterial({ color: "#1d2733", opacity: 0.32 }));
  scene.add(table);
  for (const one of [...solids, foam, crowd]) one.castShadow = one.receiveShadow = true;
  table.receiveShadow = water.receiveShadow = true;

  const aimed = (map: number, reach: number, radius: number) => {
    const light = new THREE.DirectionalLight("#ffffff", 1);
    light.castShadow = true;
    light.shadow.mapSize.setScalar(map);
    Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 9 });
    Object.assign(light.shadow, { radius, bias: -0.0006, normalBias: 0.004, autoUpdate: false });
    scene.add(light);
    return light;
  };
  // Le ciel : sept lampes aux ombres floues. Leur somme assombrit les creux, comme un vrai ciel.
  const sky = Array.from({ length: 7 }, (_, i) => {
    const light = aimed(512, 2.6, 7);
    const [turn, high] = [(i / 6) * Math.PI * 2 + 0.4, i === 6 ? 1.5 : i % 2 ? 0.95 : 0.52];
    light.position.set(Math.cos(turn) * Math.cos(high), Math.sin(high), Math.sin(turn) * Math.cos(high)).multiplyScalar(5);
    light.color.set("#c9dbf3");
    light.intensity = i === 6 ? 0.42 : 0.26;
    return light;
  });
  const sun = aimed(2048, 2.5, 1.6);
  const [low, high] = [new THREE.Color("#ff9d52"), new THREE.Color("#fff3e0")];

  let shown = 0;
  let before = "";
  // Les ombres du ciel à refaire. Deux par image suffisent : elles sont floues, et l'œil suit la coupe.
  let stale: typeof sky = [];
  return ({ width, height, aspect, at, pointer, delta, still }: Shot, { hour, tilt, bands }: Setup) => {
    const [rise] = daylight(tilt);
    // Une fois, à l'ouverture : le jour se lève sur la maquette.
    if (!shown) shown = still ? hour : rise;
    shown += (hour - shown) * (still ? 1 : 1 - Math.exp(-delta * 3.2));
    const way = sunAt(tilt, shown);
    sun.position.set(...way).multiplyScalar(5);
    const warm = ramp(0, 0.55, way[1]);
    sun.color.lerpColors(low, high, warm);
    sun.intensity = 1.5 + 2.1 * warm;

    upright.constant = between([1.75, 0.115, 1.75, 1.75, 1.75], at);
    level.constant = between([1.2, 1.2, 0.365, 1.2, 1.2], at);
    const now = `${upright.constant.toFixed(4)} ${level.constant.toFixed(4)}`;
    if (now !== before) stale = [...new Set([...stale, ...sky])];
    before = now;
    for (const light of stale.splice(0, still ? sky.length : 2)) light.shadow.needsUpdate = true;
    sun.shadow.needsUpdate = true;

    const tall = aspect < 1;
    const lying = isLying(width, height);
    const seat = fitBand(bands, at, width, SPANS);
    const far = (tall ? 1.3 / seat.fit : lying ? 1.14 * stepBack(aspect, true) : stepBack(aspect)) * 1.02;
    const [x, y, z] = along([[5.4, 4, 6.6], [7.7, 0.6, 0.55], [0.02, 10.6, 0.6], [2.6, 0.55, 8.9], [-6.4, 5.4, 6.2]], at);
    camera.position.set((x + pointer.x * 0.35) * far, (y + pointer.y * 0.2) * far, z * far);
    camera.lookAt(0, between([-0.05, 0.05, 0, 0.12, -0.05], at), 0);
    if (tall) reframe(camera, 0, 0.5 - seat.y / height);
    else reframe(camera, between(lying ? [0.24, 0.28, 0.26, 0.34, 0.26] : [0.17, 0.1, 0.26, 0.28, 0.27], at), between([-0.09, -0.12, -0.05, -0.02, -0.04], at));
    return stale.length > 0 || Math.abs(hour - shown) > 0.002;
  };
}

const [DAWN, DUSK] = [4, 20];
const clock = (hour: number) => `${Math.floor(hour)} h ${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
/** La hauteur du soleil au fil du jour, en pourcentage du cadre. */
const curve = (tilt: number) => Array.from({ length: 65 }, (_, i) => DAWN + ((DUSK - DAWN) * i) / 64).map((hour, i) => `${i ? "L" : "M"}${((hour - DAWN) / (DUSK - DAWN)) * 100} ${100 - (heightAt(tilt, hour) / 76) * 100}`).join("");

/** La course du soleil : une courbe par saison. On tire l'astre, la maquette suit. */
function SunPath({ day, hour, onDay, onHour }: { day: number; hour: number; onDay: (day: number) => void; onHour: (hour: number) => void }) {
  const { tilt } = DAYS[day] ?? DAYS[0];
  const [rise, set] = daylight(tilt);
  const high = Math.round(heightAt(tilt, hour));
  return (
    <div className="flex min-w-0 items-end gap-x-8 gap-y-2 max-md:landscape:gap-x-5 max-sm:flex-col max-sm:items-stretch">
      <div className="relative h-16 min-w-0 flex-1 overflow-hidden border-b max-sm:h-11 max-sm:flex-none border-current has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-current">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full fill-none stroke-current">
          {DAYS.map((one, i) => <path key={one.name} d={curve(one.tilt)} vectorEffect="non-scaling-stroke" className={`transition-opacity duration-300 ${i === day ? "" : "opacity-25"}`} />)}
        </svg>
        <span aria-hidden="true" className="absolute size-5 -translate-1/2 rounded-full bg-(--sun)" style={{ left: `${((hour - DAWN) / (DUSK - DAWN)) * 100}%`, top: `${100 - (heightAt(tilt, hour) / 76) * 100}%` }} />
        <input type="range" min={DAWN} max={DUSK} step={0.1} value={hour} aria-label="Heure solaire" aria-valuetext={`${clock(hour)}, soleil à ${high}°`} onChange={(e) => onHour(clamp(e.target.valueAsNumber, rise, set))} className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
      </div>
      <div className="flex items-center justify-between gap-6">
        <p className="w-[9.5rem] text-[0.9375rem] text-nowrap max-sm:w-auto max-lg:landscape:w-[6rem] max-md:landscape:sr-only leading-[1.35] tabular-nums">
          {clock(hour)}
          <br />
          Soleil à {high}°
        </p>
        <div role="group" aria-label="Saison" className="flex">
          {DAYS.map((one, i) => (
            <button
              key={one.name}
              type="button"
              aria-pressed={i === day}
              onClick={() => {
                const [from, to] = daylight(one.tilt);
                onDay(i);
                onHour(clamp(hour, from, to));
              }}
              className="min-h-9 border border-current px-3 text-[0.9375rem] max-[22rem]:px-2 transition-colors duration-200 not-first:-ms-px aria-pressed:bg-(--ink) aria-pressed:text-(--card) focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              {one.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const WORKS = [
  ["Maison dans la pente", "Habitation", "2031"],
  ["École des trois cours", "Enseignement", "2030"],
  ["Halle aux vents", "Marché couvert", "2029"],
  ["Chapelle basse", "Lieu de silence", "2027"],
  ["Quai des ateliers", "Artisanat", "2026"],
] as const;

const TITLE = "max-lg:landscape:max-w-[42vw] text-[clamp(2.25rem,4.6vw,4.5rem)] leading-[1] font-normal tracking-[-0.035em]";
const TEXT = "mt-5 max-w-[27rem] max-lg:landscape:max-w-[36vw] lg:max-w-[min(27rem,30vw)] text-[1.125rem] leading-[1.5]";
/** Sur un écran tenu droit, le terrain descend derrière le texte : un voile de papier l'efface, d'un bout à l'autre des lignes. */
const VEIL = "max-lg:portrait:relative max-lg:portrait:before:absolute max-lg:portrait:before:-inset-x-5 max-lg:portrait:before:-inset-y-16 max-lg:portrait:before:-z-1 max-lg:portrait:before:bg-[linear-gradient(transparent,var(--air)_4rem,var(--air)_calc(100%_-_4rem),transparent)] max-lg:portrait:sm:before:-inset-x-10";

/** La page d'une agence d'architecture. La maquette est éclairée par le vrai soleil du lieu, à l'heure que l'on choisit. */
export function ArchitectureMonograph() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [day, setDay] = useState(1);
  const [hour, setHour] = useState(15.2);
  const { read } = useBeats(root);
  const bands = useFreeBands(root);
  const { tilt } = DAYS[day] ?? DAYS[0];
  const status = useStudio(stage, { ...LIGHTS, read }, model, { hour, tilt, bands });
  // Le papier prend la couleur du ciel : rose et bas le matin, froid et clair à midi.
  const noon = ramp(6, 42, heightAt(tilt, hour));
  const paper = { "--ink": INK, "--card": PAPER[1], "--sun": "#ef7b2d", "--air": paperAt(noon) } as CSSProperties;
  const section = "relative flex min-h-[135svh] flex-col px-5 pt-[36svh] pb-16 max-lg:justify-end max-lg:pb-[22svh] sm:px-10";
  return (
    <div ref={root} style={paper} className="relative bg-(--air) font-[Jost_Variable,Jost,Futura,Century_Gothic,sans-serif] text-(--ink) text-balance antialiased transition-colors duration-500 selection:bg-(--ink) selection:text-(--card)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <header data-bar className="sticky top-0 z-10 grid items-end gap-x-10 gap-y-3 bg-(--air) px-5 pt-4 pb-3 transition-colors duration-500 max-lg:landscape:grid-cols-[auto_minmax(0,1fr)] max-md:landscape:gap-x-5 sm:px-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <a href="#model" className="inline-flex min-h-11 items-center text-[1.375rem] leading-none font-medium tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">Atelier Corvisy</a>
          <SunPath day={day} hour={hour} onDay={setDay} onHour={setHour} />
        </header>
        <div className="sticky top-0 -mb-[100lvh] h-lvh overflow-hidden" aria-hidden="true">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <main className="relative isolate">
          <section id="model" data-beat className="relative flex min-h-[calc(100svh-6rem)] flex-col justify-between lg:justify-start max-sm:min-h-[calc(100svh-10rem)] gap-10 px-5 pt-6 pb-10 max-lg:landscape:gap-5 max-lg:landscape:pt-3 max-lg:landscape:pb-5 sm:px-10">
            <h1 className="max-w-[9em] text-[clamp(3rem,8.4vw,8.5rem)] max-[22rem]:text-[2.8rem] max-lg:landscape:text-[min(7.4vw,15svh)] leading-[0.92] font-normal tracking-[-0.05em]">Nous dessinons l’ombre d’abord</h1>
            <div className={VEIL}>
              <p className="max-w-[24rem] text-[1.125rem] max-lg:landscape:max-w-[36vw] lg:max-w-[min(24rem,26.7vw)] leading-[1.5]">Cette maison est la dernière que nous avons livrée, au-dessus de Marseille. Le soleil de la maquette est le vrai. Tirez-le le long de sa courbe.</p>
            </div>
          </section>
          <section data-beat className={section}>
            <div className={VEIL}>
              <h2 className={TITLE}>Couper pour comprendre</h2>
              <p className={TEXT}>Deux barres croisées. Celle du bas s’adosse à la pente, celle du haut en sort et passe au-dessus du vide. L’escalier les relie en dix-sept marches.</p>
            </div>
          </section>
          <section data-beat className={`${section} lg:justify-center`}>
            <div className={VEIL}>
              <h2 className={`${TITLE} max-w-[7.5em]`}>Au-dessus, on vit du nord au sud</h2>
              <p className={`${TEXT} lg:max-w-[min(22rem,24.5vw)]!`}>On entre par la colline, de plain-pied. Puis viennent la chambre, l’escalier, et le séjour, qui finit en balcon sur la vallée.</p>
            </div>
          </section>
          <section id="projects" data-beat className={`${section} max-lg:pb-10! lg:justify-center lg:bg-[linear-gradient(to_right,var(--air)_36%,transparent_60%)]`}>
            <div className={VEIL}>
              <h2 className={TITLE}>Cinq projets en six ans</h2>
              <ul className="mt-8 max-w-[31rem] max-lg:landscape:max-w-[41vw] lg:max-w-[min(31rem,34.5vw)] border-b border-current">
                {WORKS.map(([name, use, year]) => (
                  <li key={name} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-t border-current py-3 text-[1.125rem] sm:grid-cols-[1.4fr_1fr_auto]">
                    <span className="font-medium">{name}</span>
                    <span className="max-sm:col-start-1 max-sm:row-start-2">{use}</span>
                    <span className="tabular-nums">{year}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section id="contact" data-beat className={`${section} min-h-svh! max-lg:pb-16! lg:justify-center`}>
            <div className={VEIL}>
              <h2 className={`${TITLE} lg:max-w-[6.5em]`}>Venez avec un terrain</h2>
              <p className={TEXT}>Nous passons une journée dessus, du lever au coucher, avant de tracer le premier mur. Cette journée est offerte.</p>
              <p className="mt-8">
                <a href="mailto:agence@corvisy.example" className="inline-flex min-h-12 items-center border border-current px-6 text-[1.125rem] transition-colors duration-200 hover:bg-(--ink) hover:text-(--card) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">agence@corvisy.example</a>
              </p>
            </div>
          </section>
        </main>
      </div>
      <footer className="relative bg-(--air) px-5 py-8 text-[0.9375rem] transition-colors duration-500 sm:px-10">Page de démonstration. Agence et projets inventés, course du soleil calculée pour 43,3° de latitude nord.</footer>
    </div>
  );
}
