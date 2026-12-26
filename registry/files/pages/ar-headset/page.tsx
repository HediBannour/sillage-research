"use client";

import "@fontsource-variable/albert-sans/index.css";
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { Group, Material } from "three";
import { along, between, clamp, isLying, ramp, stepBack, useBeats } from "@/lib/sillage/pages/beats";
import { dice, flatUv, outline, painted, slab } from "@/lib/sillage/pages/forms";
import { pin } from "@/lib/sillage/pages/pins";
import { frameOf, reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--wall": "#eceef0", "--ink": "#15171a", "--faint": "#7d858d", "--line": "#c9ced3" } as CSSProperties;
// Une lampe de puissance négative est un drap noir : sur un fond blanc, c'est lui qui dessine le métal.
const RIG: StudioOptions = {
  lens: 22,
  exposure: 1.05,
  tone: "neutral",
  walls: "#c4c8cc",
  lamps: [
    { size: [9, 4], at: [0, 7, 2], power: 2.6, soft: 0.4 },
    { size: [2.2, 9], at: [-8, 1, 3], power: 4.4, soft: 0.35 },
    { size: [1.6, 9], at: [8, 1, 1], power: 5, soft: 0.35 },
    { size: [3, 12], at: [-6, 0, 7], power: -0.5, soft: 0.5 },
    { size: [3, 12], at: [6, 0, 7], power: -0.5, soft: 0.5 },
    { size: [16, 3], at: [0, -5, 5], power: -0.36, soft: 0.6 },
  ],
};
const METALS = [
  { name: "Titane brut", color: "#cdc8bf", rough: 0.32 },
  { name: "Graphite", color: "#3a3d42", rough: 0.42 },
  { name: "Or pâle", color: "#d6b98a", rough: 0.28 },
] as const;

/** Le contour d'un verre, en centièmes de décimètre : plus plat en haut, plus rond en bas. `grow` l'agrandit d'autant. */
const lensAt = (turn: number, grow = 0): [number, number] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const round = s > 0 ? 0.68 : 0.82;
  return [Math.sign(c) * Math.abs(c) ** 0.76 * (0.255 + grow) * (1 + 0.03 * s), Math.sign(s) * Math.abs(s) ** round * ((s > 0 ? 0.2 : 0.225) + grow)];
};
const ring = (count: number, grow = 0) => Array.from({ length: count }, (_, i) => lensAt((i / count) * Math.PI * 2, grow));
const APART = 0.34;

/** Une branche : une section arrondie que l'on fait glisser le long d'une courbe. Elle part du cercle, tourne, porte le projecteur, puis s'affine. */
function temple(THREE: Three, side: number, metal: Material, soft: Material): Group {
  const course = new THREE.CatmullRomCurve3([[0.592, 0.112, 0.002], [0.632, 0.113, -0.002], [0.667, 0.113, -0.03], [0.688, 0.113, -0.1], [0.734, 0.112, -0.5], [0.78, 0.098, -0.95], [0.792, 0.03, -1.15], [0.786, -0.12, -1.32], [0.78, -0.19, -1.38]].map(([x = 0, y = 0, z = 0]) => new THREE.Vector3(x * side, y, z)));
  const [rows, columns] = [160, 28];
  const spots: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const wideAt = (t: number) => 0.0085 + 0.012 * ramp(0.07, 0.14, t) * (1 - ramp(0.24, 0.4, t)) + 0.006 * ramp(0.72, 0.95, t);
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const at = course.getPointAt(t);
    const ahead = course.getTangentAt(t);
    const across = new THREE.Vector3().crossVectors(up, ahead).normalize();
    const rise = new THREE.Vector3().crossVectors(ahead, across).normalize();
    const cap = Math.sqrt(1 - clamp(1 - Math.min(t, 1 - t) / 0.008) ** 2);
    const tall = (0.02 + 0.026 * ramp(0.06, 0.13, t) * (1 - ramp(0.24, 0.42, t)) + 0.012 * ramp(0.72, 0.95, t)) * cap;
    const wide = wideAt(t) * cap;
    for (let j = 0; j <= columns; j++) {
      const a = (j / columns) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const [u, v] = [Math.sign(c) * Math.abs(c) ** 0.5 * wide, Math.sign(s) * Math.abs(s) ** 0.5 * tall];
      spots.push(at.x + across.x * u + rise.x * v, at.y + across.y * u + rise.y * v, at.z + across.z * u + rise.z * v);
      uv.push(t * 6, j / columns);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < columns; j++) {
      const a = i * (columns + 1) + j;
      index.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const arm = new THREE.Group();
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.052, 32), metal);
  axis.position.set(side * 0.67, 0.113, -0.05);
  arm.add(new THREE.Mesh(geometry, metal), axis);
  // Sur la face extérieure : deux micros, puis la fente du haut-parleur.
  for (const [t, long] of [[0.17, 0], [0.187, 0], [0.31, 0.055]] as const) {
    const hole = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, long, 6, 16).rotateX(Math.PI / 2), soft);
    hole.position.copy(course.getPointAt(t));
    hole.position.x += side * wideAt(t);
    hole.scale.x = 0.3;
    arm.add(hole);
  }
  return arm;
}

interface Setup {
  metal: number;
  /** Position choisie au curseur, de 0 à 1, ou rien : les lunettes suivent le pointeur. */
  guide: number | null;
  labels: RefObject<(HTMLElement | null)[]>;
  /** Le doigt posé sur un texte, en pixels d'écran : les lunettes viennent s'y mettre. */
  fingerRef: RefObject<{ x: number; y: number } | null>;
  /** Les textes à traduire. Leur calque français n'apparaît que dans les verres. */
  readings: RefObject<(HTMLElement | null)[]>;
}

/** Les couches d'un verre, de l'avant vers l'œil : teinte, opacité une fois écartées (`haze`) puis montées (`clear`), gravure, place. */
const LAYERS = [
  { name: "Verre avant", tint: "#a9c1c9", haze: 0.13, clear: 0.02, rainbow: 0, z: 0.62 },
  { name: "Teinte variable", tint: "#2c3136", haze: 0.5, clear: 0.045, rainbow: 0, z: 0.36 },
  { name: "Guide d’onde", tint: "#b9c6d6", haze: 0.16, clear: 0, rainbow: 1, z: 0.08 },
  { name: "Correction", tint: "#aec7bb", haze: 0.15, clear: 0, rainbow: 0, z: -0.22 },
] as const;

function optician({ THREE, scene, camera, renderer }: Stage) {
  // Le brossage suit la longueur : la rugosité change d'un trait à l'autre, et le reflet s'étire en travers.
  const deal = dice(5);
  const strokes = Array.from({ length: 256 }, () => deal());
  const brushed = painted(THREE, 256, (_, v) => {
    const value = 0.84 + 0.16 * (strokes[Math.floor(v * 256)] ?? 0);
    return [value, value, value];
  });
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const metal = new THREE.MeshPhysicalMaterial({ color: METALS[0].color, metalness: 1, roughness: METALS[0].rough, roughnessMap: brushed, anisotropy: 0.55 });
  const soft = new THREE.MeshStandardMaterial({ color: "#24272b", roughness: 0.55 });
  const glasses = new THREE.Group();
  scene.add(glasses);

  // Du verre sur un mur blanc ne brille pas : il assombrit un peu, ses bords se colorent, une fenêtre y glisse.
  const film = (tint: string, rainbow: number, knobs: Record<"haze" | "lit" | "pulse", { value: number }>) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { tint: { value: new THREE.Color(tint) }, rainbow: { value: rainbow }, ...knobs },
      vertexShader: "varying vec3 face, look; varying vec2 at; void main() { at = position.xy; vec4 p = modelViewMatrix * vec4(position, 1.0); face = normalMatrix * normal; look = -p.xyz; gl_Position = projectionMatrix * p; }",
      fragmentShader: `varying vec3 face, look; varying vec2 at; uniform vec3 tint; uniform float haze, rainbow, lit, pulse;
        float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.012; }
        float bump(float x) { return exp(-x * x * 60.0); }
        void main() {
          vec3 n = normalize(face), v = normalize(look);
          float front = gl_FrontFacing ? 1.0 : 0.0, c = abs(dot(n, v)), rim = pow(1.0 - c, 3.0), side = 1.0 - smoothstep(0.55, 0.9, abs(n.z));
          // Trois zones gravées : la lumière entre, s'étale, puis sort vers l'œil. Leur couleur dépend de l'angle, comme sur un disque.
          float entry = length(at - vec2(0.17, 0.135)) - 0.026, spread = box(at - vec2(0.02, 0.125), vec2(0.105, 0.018)), leave = box(at - vec2(-0.01, -0.035), vec2(0.135, 0.095));
          float px = fwidth(at.x) + 1e-5, zone = clamp(0.5 - min(entry, min(spread, leave)) / px, 0.0, 1.0) * rainbow * front;
          float slant = v.x * 1.5 + v.y * 0.8 + (leave < 0.0 ? at.y * 1.7 + at.x * 0.7 : at.x * 2.4);
          vec3 band = mix(vec3(1.0), 0.5 + 0.5 * cos(6.2831853 * (slant * 1.2 + vec3(0.0, 0.34, 0.67))), 0.82);
          float lines = 0.82 + 0.18 * step(0.5, fract((leave < 0.0 ? at.y : at.x + at.y) * 120.0));
          // L'image fait le même trajet, encore et encore.
          float trip = leave < 0.0 ? 0.42 + (0.07 - at.y) * 2.2 : spread < 0.0 ? 0.14 + (0.14 - at.x) * 1.1 : 0.06;
          float glow = bump(pulse - trip) * lit;
          vec3 r = reflect(-v, n);
          float w = fract((at.x + at.y * 0.55 + r.x * 0.8 + r.y * 0.5) * 1.25);
          float window = front * smoothstep(-0.24, 0.16, at.y) * (smoothstep(0.46, 0.53, w) * smoothstep(0.66, 0.63, w) + 0.5 * smoothstep(0.69, 0.715, w) * smoothstep(0.75, 0.735, w));
          vec3 color = mix(tint * (1.0 - 0.5 * rim) * (1.0 - 0.5 * side), band, zone * 0.9);
          float alpha = haze + rim * 0.2 + side * 0.34 + zone * mix(0.08, 0.52, lit) * lines;
          color = mix(color, vec3(1.0), clamp(window * 0.6 + zone * glow * 0.9, 0.0, 1.0));
          alpha += window * (0.05 + haze * 0.3) + zone * glow * 0.5;
          gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.96));
          #include <colorspace_fragment>
        }`,
    });

  const inner = ring(120);
  const frame = outline(THREE, ring(200, 0.019));
  frame.holes.push(new THREE.Path(ring(200, -0.003).map(([x, y]) => new THREE.Vector2(x, y))));
  const rim = flatUv(slab(THREE, frame, 0.036, 0.007, 4), 0.6);
  const pane = slab(THREE, outline(THREE, inner), 0.011, 0.003, 4);
  const films = LAYERS.map(({ tint, rainbow }) => {
    const knobs = { haze: { value: 0 }, lit: { value: 0 }, pulse: { value: 0 } };
    return { knobs, glass: film(tint, rainbow, knobs) };
  });
  const stacks: { group: Group; z: number }[] = [];
  for (const side of [1, -1]) {
    const half = new THREE.Group();
    half.position.x = side * APART;
    const hoop = new THREE.Mesh(rim, metal);
    hoop.scale.x = side;
    hoop.position.z = -0.018;
    half.add(hoop);
    for (const [i, { z }] of LAYERS.entries()) {
      const layer = new THREE.Group();
      const sheet = new THREE.Mesh(pane, films[i]?.glass);
      sheet.scale.x = side;
      sheet.renderOrder = 10 - i;
      layer.add(sheet);
      half.add(layer);
      // Seul le verre de droite s'ouvre : l'autre reste monté, pour comparer.
      if (side > 0) stacks.push({ group: layer, z });
    }
    glasses.add(half);
    const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.045, 8, 20), soft);
    pad.position.set(side * 0.086, -0.07, -0.082);
    pad.rotation.set(0.3, side * 0.7, side * -0.34);
    pad.scale.x = 0.5;
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.098, 0.02, -0.004], [0.094, 0.0, -0.05], [0.09, -0.05, -0.078]].map(([x = 0, y = 0, z = 0]) => new THREE.Vector3(x * side, y, z))), 24, 0.0045, 10), metal);
    glasses.add(temple(THREE, side, metal, soft), pad, wire);
  }
  const bridge = new THREE.CatmullRomCurve3([[-0.082, 0.052, 0], [-0.045, 0.084, 0.004], [0, 0.094, 0.006], [0.045, 0.084, 0.004], [0.082, 0.052, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  glasses.add(new THREE.Mesh(new THREE.TubeGeometry(bridge, 48, 0.0115, 18), metal));

  // L'ombre portée tombe sur le mur, donc sur le texte qui y est écrit.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: "#1c2530" }));
  wall.position.z = -1.7;
  wall.receiveShadow = true;
  scene.add(wall);
  const sun = new THREE.DirectionalLight("#ffffff", 0.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(300);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.006;
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 9 });
  scene.add(sun, sun.target);
  glasses.traverse((node) => {
    node.castShadow = "material" in node && node.material === metal;
  });

  const color = new THREE.Color(METALS[0].color);
  const spot = new THREE.Vector3();
  const hand = { x: -0.9, y: 0.1 };
  return ({ width, height, aspect, at, pointer, delta, time, still }: Shot, input: Setup) => {
    const tall = aspect < 1;
    const lying = isLying(width, height);
    // Sur un téléphone couché, les lunettes démontées s'écartent du texte.
    const aside = height < 480 ? 0.56 : 0.3;
    const chosen = METALS[input.metal] ?? METALS[0];
    const ease = still ? 1 : 1 - Math.exp(-delta * 6);
    metal.color.lerp(color.set(chosen.color), ease);
    metal.roughness += (chosen.rough - metal.roughness) * ease;

    const far = between([4.5, 5.6, 5, 3.5, 5.6], at) * (tall ? 0.95 : stepBack(aspect, lying));
    const reach = Math.tan((11 * Math.PI) / 180) * far;
    const top = reach / Math.min(aspect, 1);
    // Sur les deux textes à lire, les lunettes sont dans la main ; ailleurs, elles ont leur place.
    const [title, menu] = [1 - ramp(0.12, 0.6, at), ramp(1.5, 1.9, at) * (1 - ramp(2.1, 2.5, at))];
    const loose = Math.max(title, menu);
    const wander = still ? 0 : Math.sin(time * 0.55);
    const held = !tall && Math.hypot(pointer.x, pointer.y) > 0.001;
    const rest = tall
      ? { x: wander * 0.17, y: top * (menu > 0 ? -0.27 : 0.38) + Math.sin(time * 0.34) * (menu > 0 ? 0.3 : 0.2) }
      : { x: menu > 0 ? -0.06 : -0.72 + wander * 0.34, y: menu > 0 ? Math.sin(time * 0.4) * 0.3 : 0.12 };
    if (held) Object.assign(rest, { x: clamp(pointer.x * reach * aspect, menu > 0 ? -0.12 : -1.1, 1), y: clamp(pointer.y * reach, -0.42, 0.42) });
    const frame = frameOf(renderer);
    const touch = input.fingerRef.current;
    if (touch) Object.assign(rest, { x: clamp((((touch.x - frame.left) / frame.width) * 2 - 1) * reach, -0.45, 0.45), y: (1 - ((touch.y - frame.top) / frame.height) * 2) * top + 0.18 });
    if (input.guide !== null) Object.assign(rest, { x: tall ? 0 : -0.06, y: tall ? -0.03 - input.guide * 0.87 : 0.36 - input.guide * 0.72 });
    hand.x += (rest.x - hand.x) * ease;
    hand.y += (rest.y - hand.y) * ease;

    const [x, y, z] = along([[0, 0, 0], [tall ? -0.12 : aside, tall ? top * 0.22 : 0.02, 0], [0, 0, 0], [tall ? 0.18 : lying ? -0.34 : -0.18, tall ? top * 0.48 : 0, 0], [tall ? 0 : lying ? 0.72 : 0.52, tall ? top * 0.55 : 0.04, 0]], at);
    glasses.position.set(x + (hand.x - x) * loose, y + (hand.y - y) * loose, z);
    glasses.rotation.set(
      between([0.04, 0.2, 0.04, 0.2, 0.42], at) + Math.atan2(hand.y, far) * loose,
      // Tournées vers l'œil : les branches restent dehors, et rien ne cache le texte.
      between([0, -0.9, 0, 1.12, -0.62], at) - Math.atan2(hand.x, far) * loose + (1 - loose) * pointer.x * 0.08,
      between([0, 0.05, 0, -0.03, 0.05], at),
    );
    const open = ramp(0.45, 0.92, at) * (1 - ramp(1.08, 1.5, at));
    for (const { group, z: away } of stacks) group.position.z = away * open;
    films.forEach(({ knobs }, i) => {
      const { haze = 0, clear = 0 } = LAYERS[i] ?? {};
      knobs.haze.value = clear + (haze - clear) * open;
      knobs.lit.value = open;
      knobs.pulse.value = still ? 0.6 : (time * 0.42) % 1.3;
    });

    camera.position.set(0, 0, far);
    camera.lookAt(0, 0, 0);
    reframe(camera, 0, 0);
    sun.position.set(glasses.position.x - 1.5, glasses.position.y + 1, 3.4);
    sun.target.position.copy(glasses.position);
    wall.visible = open < 0.5 && at < 2.6;
    wall.material.opacity = 0.13 * (1 - open * 2) * (1 - ramp(2.2, 2.6, at));

    camera.updateMatrixWorld();
    glasses.updateMatrixWorld();
    const named = ramp(0.78, 0.96, at) * (1 - ramp(1.05, 1.3, at));
    LAYERS.forEach((_, i) => {
      const { group } = stacks[i] ?? {};
      if (group) pin(input.labels.current[i], group.localToWorld(spot.set(0.02, tall ? 0.24 : -0.25, 0)), camera, named);
    });
    // Le contour des deux verres, projeté à l'écran, découpe le calque traduit.
    for (const layer of input.readings.current) {
      if (!layer) continue;
      const box = layer.getBoundingClientRect();
      if (box.bottom < frame.top - 200 || box.top > frame.bottom + 200) continue;
      const cut = [1, -1].map((side) => {
        const points = ring(40, -0.002).map(([px, py]) => {
          spot.set(px * side + side * APART, py, 0.01).applyMatrix4(glasses.matrixWorld).project(camera);
          return `${(frame.left + ((spot.x + 1) / 2) * frame.width - box.left).toFixed(1)} ${(frame.top + ((1 - spot.y) / 2) * frame.height - box.top).toFixed(1)}`;
        });
        return `M${points.join("L")}Z`;
      });
      layer.style.clipPath = still ? "none" : `path("${cut.join("")}")`;
    }
    return !still;
  };
}

interface ReadingProps {
  foreign: ReactNode;
  layer: (el: HTMLElement | null) => void;
  fingerRef: Setup["fingerRef"];
  children: ReactNode;
  className?: string;
}
/** Ce que l'on regarde, et ce que l'on comprend. Le texte traduit est le vrai : un lecteur d'écran ne lit que lui. */
function Reading({ foreign, layer, fingerRef, children, className }: ReadingProps) {
  const follow = (e: PointerEvent) => {
    if (e.pointerType === "touch") fingerRef.current = { x: e.clientX, y: e.clientY };
  };
  const leave = () => {
    fingerRef.current = null;
  };
  return (
    <div onPointerDown={follow} onPointerMove={follow} onPointerUp={leave} onPointerCancel={leave} className={`relative touch-pan-y ${className ?? ""}`}>
      <div aria-hidden="true" lang="it" className="text-(--faint) select-none">{foreign}</div>
      <div ref={layer} className="absolute -inset-x-4 -inset-y-12 bg-(--wall) px-4 py-12">{children}</div>
    </div>
  );
}

const MENU = [
  ["Acciughe marinate, burro freddo", "Anchois marinés, beurre froid", "9"],
  ["Tagliolini al limone", "Pâtes fines au citron", "14"],
  ["Coniglio in porchetta", "Lapin roulé au fenouil", "19"],
  ["Cicoria ripassata in padella", "Chicorée revenue à la poêle", "7"],
  ["Torta di nocciole", "Gâteau aux noisettes", "8"],
] as const;
const FACTS = [["Poids", "48 g"], ["Épaisseur du verre", "3,1 mm"], ["Langues sans réseau", "21"], ["Autonomie", "9 h"]] as const;

const TITLE = "max-w-[12em] text-[clamp(2rem,4.4vw,4.25rem)] leading-[1.02] font-medium tracking-[-0.04em]";
const TEXT = "mt-5 max-w-[29rem] text-[1.125rem] leading-[1.5] [@media(max-height:30rem)]:landscape:mt-3 [@media(max-height:30rem)]:landscape:max-w-[20rem]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const HEAD = "text-[19vw] sm:text-[clamp(3.1rem,11.4vw,12.5rem)] leading-[0.88] font-semibold tracking-[-0.065em]";
const DISH = "grid grid-cols-[minmax(0,1fr)_auto] gap-6 border-b border-(--line) py-[0.55em] text-[clamp(1.25rem,2.5vw,2.375rem)] leading-[1.15] tracking-[-0.025em]";

/** La page de lunettes qui traduisent. Le titre est écrit dans une autre langue : on le lit dans les verres. */
export function ArHeadset() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const readings = useRef<(HTMLElement | null)[]>([]);
  const fingerRef = useRef<{ x: number; y: number }>(null);
  const [metal, setMetal] = useState(0);
  const [guide, setGuide] = useState<number | null>(null);
  const { step, read } = useBeats(root);
  const status = useStudio(stage, { ...RIG, read }, optician, { metal, guide: step === 2 ? guide : null, labels, fingerRef, readings });
  const section = "relative flex min-h-[140svh] flex-col justify-center px-5 sm:px-10 lg:px-16";
  const low = "max-lg:justify-end max-lg:pb-[clamp(23svh,calc(100svh-33rem),30svh)]";
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--wall) font-[Albert_Sans_Variable,Albert_Sans,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--wall)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-6 text-[1.125rem] sm:px-10 lg:px-16">
          <a href="#read" className={`text-[1.375rem] font-semibold tracking-[-0.045em] ${FOCUS}`}>Nacre</a>
          <a href="#trial" className={`inline-flex min-h-11 items-center rounded-full bg-(--ink) px-5 text-[1rem] font-medium text-(--wall) transition-opacity duration-200 hover:opacity-85 ${FOCUS}`}>Essayer une semaine</a>
        </header>
        <main>
          <div className="pointer-events-none sticky top-0 z-10 h-lvh overflow-hidden">
            <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
            <ul aria-label="Couches du verre" className={`absolute inset-x-0 top-0 h-svh text-[1.0625rem] font-medium ${status === "ready" ? "" : "sr-only"}`}>
              {LAYERS.map(({ name }, i) => (
                <li key={name} ref={(el) => void (labels.current[i] = el)} style={{ opacity: 0, "--rank": i } as CSSProperties} className="absolute w-max ps-2 before:absolute before:inset-y-1 before:left-0 before:w-px before:bg-(--ink) landscape:pt-[calc(6.5rem-var(--rank)*1.5rem)] [@media(max-height:30rem)]:landscape:pt-[calc(4.5rem-var(--rank)*1.25rem)] portrait:-translate-y-full portrait:pb-[calc(6.5rem-var(--rank)*1.5rem)] portrait:text-[0.9375rem]">{name}</li>
              ))}
            </ul>
          </div>
          <div className="relative -mt-[100lvh]">
            <section id="read" data-beat className="relative flex min-h-svh flex-col justify-center px-5 pt-24 pb-28 max-lg:justify-between sm:px-10 lg:px-16">
              <Reading layer={(el) => void (readings.current[0] = el)} fingerRef={fingerRef} className="max-lg:mt-[9svh]" foreign={<p className={HEAD}>Leggi tutto,<br />ovunque</p>}>
                <h1 className={HEAD}>Lisez tout,<br />partout</h1>
              </Reading>
              <p className={`${TEXT} relative lg:absolute lg:bottom-20 lg:left-16`}>Nacre, ce sont des lunettes de 48 grammes qui traduisent ce que vous regardez. Promenez-les sur le titre.</p>
            </section>
            <section data-beat className={`${section} ${low}`}>
              <h2 className={`${TITLE} max-lg:landscape:max-w-[45vw] lg:max-w-[8em]`}>L’image voyage dans un millimètre de verre</h2>
              <p className={`${TEXT} lg:max-w-[23rem]`}>Un projecteur gros comme un grain de riz éclaire la tranche. La lumière rebondit d’une face à l’autre, puis un réseau gravé la renvoie vers l’œil.</p>
            </section>
            <section data-beat className={section}>
              <div className="lg:grid lg:grid-cols-[min(19rem,21.2vw)_minmax(0,1fr)] lg:gap-[min(5rem,5.6vw)]">
                <div>
                  <h2 className="text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.08] font-medium tracking-[-0.035em]">Un menu de trattoria, téléphone dans la poche</h2>
                  <label className="mt-8 grid gap-2 text-[1.0625rem]">
                    Déplacer les lunettes
                    <input type="range" min={0} max={1} step={0.01} value={guide ?? 0.5} onChange={(e) => setGuide(e.target.valueAsNumber)} onPointerLeave={() => setGuide(null)} className={`h-8 w-full cursor-ew-resize accent-(--ink) ${FOCUS}`} />
                  </label>
                </div>
                <Reading
                  layer={(el) => void (readings.current[1] = el)}
                  fingerRef={fingerRef}
                  className="max-lg:mt-10"
                  foreign={
                    <ul className="font-medium">
                      {MENU.map(([dish, , price]) => <li key={dish} className={DISH}><span>{dish}</span><span className="tabular-nums">{price}&nbsp;€</span></li>)}
                    </ul>
                  }
                >
                  <ul className="font-medium">
                    {MENU.map(([, dish, price]) => <li key={dish} className={DISH}><span>{dish}</span><span className="tabular-nums">{price}&nbsp;€</span></li>)}
                  </ul>
                </Reading>
              </div>
            </section>
            <section data-beat className={`${section} ${low} landscape:items-end`}>
              <div className="max-lg:landscape:w-[min(29rem,44vw)] lg:w-[min(29rem,33vw)]">
                <h2 className={TITLE}>Du titane, parce qu’il plie sans casser</h2>
                <p className={TEXT}>La branche porte le projecteur, la batterie et deux micros. Elle s’affine dès qu’elle n’a plus rien à porter.</p>
                <fieldset className="mt-8">
                  <legend className="text-[1.0625rem]">Finition de la monture</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {METALS.map(({ name, color }, i) => (
                      <button key={name} type="button" aria-pressed={i === metal} onClick={() => setMetal(i)} className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border border-(--line) ps-2 pe-4 text-[1.0625rem] transition-colors duration-200 aria-pressed:border-(--ink) ${FOCUS}`}>
                        <span aria-hidden="true" className="size-7 rounded-full" style={{ backgroundColor: color }} />
                        {name}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </section>
            <section id="trial" data-beat className={`${section} min-h-svh! max-lg:justify-end max-lg:pb-16`}>
              <h2 className={`${TITLE} lg:max-w-[8em]`}>Portez-les une semaine, puis décidez</h2>
              <dl className="mt-8 grid max-w-[27rem] grid-cols-2 gap-x-8 gap-y-5 max-lg:landscape:mt-5 max-lg:landscape:max-w-[min(27rem,46vw)] max-lg:landscape:gap-x-4 max-lg:landscape:gap-y-3">
                {FACTS.map(([name, value]) => (
                  <div key={name}>
                    <dt className="text-[1.0625rem]">{name}</dt>
                    <dd className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-8">
                <a href="mailto:bonjour@nacre.example" className={`inline-flex min-h-13 items-center rounded-full bg-(--ink) px-7 text-[1.125rem] font-medium text-(--wall) transition-opacity duration-200 hover:opacity-85 ${FOCUS}`}>Recevoir une paire d’essai</a>
              </p>
            </section>
          </div>
        </main>
      </div>
      <footer className="relative border-t border-(--line) px-5 py-8 text-[1rem] sm:px-10 lg:px-16">Page de démonstration. Marque, produit et mesures inventés.</footer>
    </div>
  );
}
