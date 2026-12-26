"use client";

import "@fontsource/michroma/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { useRef, useState, type CSSProperties } from "react";
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { along, between, clamp, isLying, ramp, stepBack, useBeats, useFreeBands, type FreeBand } from "@/lib/sillage/pages/beats";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

/** The paints. The whole studio takes the chosen tint: the wall, the floor and the text. */
const PAINTS = [
  { name: "Minium red", paint: "#c22a16", room: "#d8432c", ink: "#140301" },
  { name: "Flame blue", paint: "#1746b8", room: "#2f63d9", ink: "#ffffff" },
  { name: "Sulfur yellow", paint: "#e0ac08", room: "#ecc22e", ink: "#1b1503" },
  { name: "Absinthe green", paint: "#5f8f3e", room: "#86b160", ink: "#0d1807" },
  { name: "Bare aluminum", paint: "#a9afb5", room: "#c4c9cd", ink: "#101315" },
] as const;
const RIG: StudioOptions = {
  lens: 22,
  exposure: 1,
  tone: "neutral",
  walls: "#3a3c40",
  lamps: [
    { size: [26, 1.5], at: [0, 8, 1.5], power: 9, soft: 0.25 },
    { size: [24, 0.7], at: [0, 6, -6], power: 8, soft: 0.3 },
    { size: [22, 2.6], at: [0, 2.6, 11], power: 1.6, soft: 0.7 },
    { size: [2.4, 9], at: [-12, 3, 5], power: 5, soft: 0.4 },
    { size: [2.4, 9], at: [12, 3, 4], power: 5, soft: 0.4 },
    { size: [30, 8], at: [0, -6, 6], power: 0.35, soft: 1 },
  ],
};

type Stop = readonly [at: number, value: number];
/** A smooth curve through given points. Its curvature breaks nowhere: on a car body, a reflection forgives nothing. */
function spline(stops: readonly Stop[]) {
  const n = stops.length;
  const x = stops.map(([at]) => at);
  const y = stops.map(([, value]) => value);
  const [bend, low, mid] = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  const get = (list: ArrayLike<number>, i: number) => list[i] ?? 0;
  for (let i = 1; i < n - 1; i++) {
    const share = (get(x, i) - get(x, i - 1)) / (get(x, i + 1) - get(x, i - 1));
    const p = share * get(low, i - 1) + 2;
    low[i] = (share - 1) / p;
    const slope = (get(y, i + 1) - get(y, i)) / (get(x, i + 1) - get(x, i)) - (get(y, i) - get(y, i - 1)) / (get(x, i) - get(x, i - 1));
    mid[i] = ((6 * slope) / (get(x, i + 1) - get(x, i - 1)) - share * get(mid, i - 1)) / p;
  }
  for (let i = n - 2; i >= 0; i--) bend[i] = get(low, i) * get(bend, i + 1) + get(mid, i);
  return (at: number) => {
    const i = Math.max(0, Math.min(n - 2, x.findIndex((edge) => edge > at) - 1 + (at >= get(x, n - 1) ? n : 0)));
    const wide = get(x, i + 1) - get(x, i);
    const [a, b] = [(get(x, i + 1) - at) / wide, (at - get(x, i)) / wide];
    return a * get(y, i) + b * get(y, i + 1) + (((a ** 3 - a) * get(bend, i) + (b ** 3 - b) * get(bend, i + 1)) * wide * wide) / 6;
  };
}

/** The car, in meters. The nose is on the left, at x = -2.45; the tail at x = 2.75. */
const [NOSE, LONG] = [-2.45, 5.2];
const WHEELS = [{ x: -1.5, r: 0.315 }, { x: 1.36, r: 0.33 }] as const;
const WIDTH = spline([[0, 0.62], [0.06, 0.76], [0.16, 0.9], [0.3, 0.96], [0.45, 0.93], [0.62, 0.84], [0.78, 0.67], [0.9, 0.46], [1, 0.24]]);
const ROOF = spline([[0, 0.42], [0.06, 0.49], [0.16, 0.56], [0.3, 0.625], [0.46, 0.66], [0.62, 0.66], [0.78, 0.62], [0.9, 0.57], [1, 0.52]]);
const WAIST = spline([[0, 0.3], [0.1, 0.34], [0.3, 0.38], [0.6, 0.41], [0.85, 0.44], [1, 0.44]]);
const KEEL = spline([[0, 0.17], [0.1, 0.11], [0.3, 0.09], [0.7, 0.09], [0.86, 0.16], [1, 0.33]]);
/** A rounded end: the section closes over a few centimeters. */
const closed = (s: number) => Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - s / 0.075) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (1 - s) / 0.03) ** 2));
const hill = (value: number, wide: number) => Math.exp(-((value / wide) ** 2));
const power = (value: number, by: number) => Math.sign(value) * Math.abs(value) ** by;

/** A point of the bodywork. s: from nose to tail. v: around the section, 0 at the top, a quarter turn on the flank. */
function skin(s: number, v: number): [number, number, number] {
  const x = NOSE + LONG * s;
  const cap = closed(s);
  const [up, out] = [Math.cos(v), Math.sin(v)];
  const waist = WAIST(s);
  const z = WIDTH(s) * cap * power(out, 0.72);
  const height = up > 0 ? (ROOF(s) - waist) * power(up, 0.86) : (waist - KEEL(s)) * power(up, 0.55);
  // The fenders: four bumps above the wheels, which melt into the hood.
  const swell = WHEELS.reduce((sum, wheel, i) => sum + (i ? 0.2 : 0.25) * hill(x - wheel.x, i ? 0.74 : 0.6) * hill(Math.abs(z) - (i ? 0.58 : 0.72), 0.23), 0);
  return [x, waist + height * cap + swell * Math.max(up, 0) ** 0.6 * cap, z];
}
/** The bubble: a drop of water set on the drop of water. */
function dome(s: number, v: number): [number, number, number] {
  const x = -1.02 + 3.05 * s;
  const long = Math.sin(Math.PI * s ** 0.72) ** 0.62;
  return [x, 0.5 + 0.55 * long * Math.max(Math.cos(v), -0.2) ** 1, 0.54 * long * (1 - 0.45 * s) * power(Math.sin(v), 0.94)];
}

function lofted(THREE: Three, point: (s: number, v: number) => [number, number, number], rows: number, columns: number, turn = Math.PI): BufferGeometry {
  const positions = new Float32Array((rows + 1) * (columns + 1) * 3);
  const index: number[] = [];
  for (let i = 0; i <= rows; i++) {
    // More points at both ends, where the shape turns quickly.
    const s = 0.5 - 0.5 * Math.cos((Math.PI * i) / rows);
    for (let j = 0; j <= columns; j++) positions.set(point(s, -turn + (2 * turn * j) / columns), (i * (columns + 1) + j) * 3);
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < columns; j++) {
      const a = i * (columns + 1) + j;
      index.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

interface Setup {
  paint: string;
  open: boolean;
  turn: number;
  speed: number;
  bands: readonly FreeBand[];
}

function garage({ THREE, scene, camera }: Stage) {
  const paint = new THREE.MeshPhysicalMaterial({ color: PAINTS[0].paint, metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, alphaToCoverage: true });
  // The wheel arches are cut out in the paint: the edge stays sharp, however fine the mesh is.
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float arch = length(vSpot.xy - vec2(${WHEELS[0].x}, ${WHEELS[0].r + 0.005})) - ${(WHEELS[0].r + 0.022).toFixed(3)};
        if (abs(vSpot.z) > 0.8) diffuseColor.a = clamp(arch / fwidth(arch) + 0.5, 0.0, 1.0);
        if (diffuseColor.a < 0.02) discard;`);
  };
  const glass = new THREE.MeshPhysicalMaterial({ color: "#07090b", roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.01, ior: 1.7 });
  const dark = new THREE.MeshStandardMaterial({ color: "#0b0c0d", roughness: 0.62 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.78 });
  const alloy = new THREE.MeshStandardMaterial({ color: "#c9cdd1", metalness: 1, roughness: 0.24 });
  const seam = new THREE.MeshBasicMaterial({ color: "#0a0a0a" });
  const [front, rear] = ["#ffffff", "#ff2a1c"].map((color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }));

  const car = new THREE.Group();
  const tube = (points: readonly (readonly [number, number, number])[], radius: number, material: MeshStandardMaterial | typeof seam | undefined) =>
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), points.length * 5, radius, 8), material);
  /** A line laid on the bodywork, from marks on its surface. */
  const drawn = (marks: readonly (readonly [number, number])[], radius: number, material: Parameters<typeof tube>[2]) => {
    const course = marks.slice(1).flatMap(([s, v], i) => {
      const [s0, v0] = marks[i] ?? [0, 0];
      return Array.from({ length: 12 }, (_, k) => skin(s0 + ((s - s0) * k) / 12, v0 + ((v - v0) * k) / 12));
    });
    return tube([...course, skin(...(marks.at(-1) ?? [0, 0]))], radius, material);
  };
  car.add(new THREE.Mesh(lofted(THREE, skin, 260, 168), paint));
  car.add(new THREE.Mesh(lofted(THREE, dome, 120, 72, Math.PI * 0.62), glass));
  for (const side of [1, -1]) {
    // The door, the front hood, the lights.
    car.add(drawn([[0.33, side * 0.86], [0.345, side * 1.4], [0.36, side * 1.92]], 0.0028, seam));
    car.add(drawn([[0.6, side * 0.94], [0.585, side * 1.4], [0.55, side * 1.92]], 0.0028, seam));
    car.add(drawn([[0.36, side * 1.92], [0.45, side * 1.95], [0.55, side * 1.92]], 0.0028, seam));
    car.add(drawn([[0.045, side * 0.42], [0.12, side * 0.5], [0.22, side * 0.52], [0.31, side * 0.5]], 0.0024, seam));
    car.add(drawn([[0.02, side * 0.98], [0.034, side * 1.16], [0.066, side * 1.27], [0.11, side * 1.26]], 0.0085, front));
  }
  car.add(drawn([[0.3, -0.5], [0.302, 0], [0.3, 0.5]], 0.0024, seam));
  car.add(drawn([[0.968, -1.2], [0.985, -0.8], [0.991, 0], [0.985, 0.8], [0.968, 1.2]], 0.011, rear));
  // The fin, on the axis: it keeps the car straight in a crosswind.
  const fin = new THREE.Shape();
  fin.moveTo(1.1, 0.7);
  fin.bezierCurveTo(1.6, 0.86, 2.1, 0.93, 2.6, 0.95);
  fin.bezierCurveTo(2.62, 0.82, 2.5, 0.7, 2.36, 0.5);
  fin.lineTo(1.1, 0.5);
  const blade = new THREE.ExtrudeGeometry(fin, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.011, bevelSize: 0.03, bevelSegments: 6, curveSegments: 48 });
  car.add(new THREE.Mesh(blade.translate(0, 0, -0.002), paint));
  // The floor pan and the inside of the wheel arches.
  car.add(new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.05, 1.2).translate(-0.05, 0.14, 0), dark));

  const rims = WHEELS.flatMap(({ x, r }, axle) =>
    [1, -1].map((side) => {
      const wheel = new THREE.Group();
      wheel.position.set(x, r, side * (axle ? 0.53 : 0.77));
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(r - 0.062, 0.062, 24, 96), rubber), new THREE.Mesh(new THREE.CylinderGeometry(r - 0.02, r - 0.02, 0.17, 96).rotateX(Math.PI / 2).translate(0, 0, -side * 0.05), rubber));
      const cover = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.052], [0.04, 0.05], [0.16, 0.036], [r - 0.092, 0.012], [r - 0.086, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 96).rotateX((side * Math.PI) / 2), alloy);
      cover.material = alloy.clone();
      cover.material.side = THREE.DoubleSide;
      const spokes = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, r - 0.1, 0.03).translate(0, (r - 0.1) / 2, side * 0.02), alloy);
        arm.rotation.z = (i / 9) * Math.PI * 2;
        spokes.add(arm);
      }
      spokes.add(new THREE.Mesh(new THREE.TorusGeometry(r - 0.098, 0.011, 16, 96), alloy), new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 40).rotateX(Math.PI / 2), alloy));
      wheel.add(cover, spokes);
      car.add(wheel);
      return { wheel, cover, spokes };
    }),
  );
  scene.add(car);
  // The polished floor: the same car, upside down, under a coat of the studio's paint.
  const mirror = car.clone();
  mirror.scale.y = -1;
  scene.add(mirror);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { room: { value: new THREE.Color(PAINTS[0].room) }, low: { value: 0 }, soft: { value: 1 } },
    vertexShader: "varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 at; uniform vec3 room; uniform float low, soft;
      void main() {
        // The shadow on the ground: dense under the body, blurred around it.
        vec2 q = abs(at - vec2(0.1, 0.0)) - vec2(2.0, 0.62);
        float far = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
        float shade = 0.9 * exp(-max(far + 0.12, 0.0) * 5.0) + 0.24 * exp(-max(far, 0.0) * 1.4);
        float edge = 1.0 - smoothstep(4.0, 13.0, length(at));
        // The reflection and the shadow fade out before the text.
        float clear = smoothstep(low, low + soft, gl_FragCoord.y);
        shade *= clear;
        float veil = mix(1.0 - smoothstep(10.0, 14.0, length(at)), 0.84 * edge, clear);
        float alpha = 1.0 - (1.0 - veil) * (1.0 - shade * edge);
        gl_FragColor = vec4(mix(room, vec3(0.0), shade * edge * 0.82), max(alpha, 0.0));
        #include <colorspace_fragment>
      }`,
  }));
  floor.renderOrder = 1;
  scene.add(floor);

  // The wind: streams that rise over the car as over a bump, then close behind it.
  const topAt = (x: number, z: number) => {
    const s = (x - NOSE) / LONG;
    if (s <= 0 || s >= 1) return 0;
    const shell = Math.abs(z) < WIDTH(s) ? skin(s, Math.asin(Math.min(1, (Math.abs(z) / WIDTH(s)) ** (1 / 0.72)))) : [0, 0];
    const d = (x + 1.02) / 3.05;
    const bubble = d > 0 && d < 1 ? dome(d, Math.asin(Math.min(1, Math.abs(z) / 0.5)))[1] : 0;
    return Math.max(shell[1] ?? 0, Math.abs(z) < 0.4 ? bubble : 0);
  };
  const BREEZE = spline([[-6, 0], [-4.4, 0.02], [-3.2, 0.12], [-2.45, 0.42], [-1.5, 0.76], [-0.6, 0.95], [0.3, 1.09], [1.1, 1.02], [1.9, 0.86], [2.75, 0.66], [3.8, 0.38], [4.8, 0.17], [6.2, 0]]);
  const wind = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, seen: { value: 0 }, ink: { value: new THREE.Color("#ffffff") } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 at; uniform float time, seen; uniform vec3 ink;
      void main() {
        float lane = floor(at.y), run = fract(at.x * 1.6 - time + fract(lane * 0.618) );
        float a = (0.2 + 0.8 * smoothstep(0.0, 0.9, run) * (1.0 - smoothstep(0.96, 1.0, run))) * smoothstep(0.0, 0.12, at.x) * (1.0 - smoothstep(0.86, 1.0, at.x));
        gl_FragColor = vec4(ink, a * seen);
        #include <colorspace_fragment>
      }`,
  });
  const lanes = [0, 0.16, 0.34, 0.54, 0.76].flatMap((z) => [0.05, 0.3, 0.62, 1.02].map((h) => [z, h] as const));
  const flows = lanes.map(([z, h], lane) => {
    const path = Array.from({ length: 140 }, (_, i) => {
      const x = -5.6 + (11.6 * i) / 139;
      // The air sees the car coming and leaves it little by little: it follows a softer envelope than the body.
      const top = Math.max(topAt(x, z) + 0.01, BREEZE(x) * (1 - 0.4 * z));
      return new THREE.Vector3(x, Math.hypot(h, top) + 0.012, z + 0.02);
    });
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 220, 0.0042, 5);
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, lane + 0.5);
    const mesh = new THREE.Mesh(geometry, wind);
    scene.add(mesh);
    return mesh;
  });

  const goal = new THREE.Color();
  const room = new THREE.Color(PAINTS[0].room);
  let [spin, blow, orbit, bare] = [0, 0, 0, 0];
  return ({ width, height, below, dpr, aspect, at, pointer, delta, still }: Shot, { paint: chosen, open, turn, speed, bands }: Setup) => {
    const ease = still ? 1 : 1 - Math.exp(-delta * 4.5);
    const swatch = PAINTS.find((one) => one.paint === chosen) ?? PAINTS[0];
    paint.color.lerp(goal.set(chosen), ease);
    room.lerp(goal.set(swatch.room), ease);
    floor.material.uniforms.room?.value.copy(room);
    bare += ((open ? 1 : 0) - bare) * ease;
    orbit += (turn - orbit) * ease;

    const windy = ramp(0.55, 0.95, at) * (1 - ramp(1.15, 1.5, at));
    spin -= still ? 0 : delta * windy * (speed / 3.6 / 0.34) * 0.35;
    blow += still ? 0 : delta * (speed / 130) * 0.55;
    for (const { wheel, cover, spokes } of rims) {
      wheel.rotation.z = spin;
      cover.scale.setScalar(Math.max(0.001, 1 - bare));
      cover.visible = bare < 0.98;
      spokes.visible = bare > 0.02;
    }
    const { time, seen } = wind.uniforms;
    if (time) time.value = still ? 0.3 : blow;
    if (seen) seen.value = windy;
    for (const flow of flows) flow.visible = windy > 0.01;

    const tall = aspect < 1;
    const ring = between([0, 0, 1, 0, 0], at) * orbit;
    const [x, y, z] = along([[-5.6, 1.25, 6.2], [0, 0.95, 12.6], [-7.2, 1.9, 7.4], [0.02, 15, 0.5], [7.4, 1.9, 7.6]], at);
    // A phone lying down: the text keeps its size, the car steps back and leaves it its column.
    const lying = isLying(width, height);
    const far = tall ? between([1.42, 1.18, 1.36, 1.12, 1.42], at) : (lying ? Math.max(1.04, 2.35 / aspect) : stepBack(aspect)) * between([1, 1, 1.05, 1, 1], at);
    const [c, s] = [Math.cos(ring), Math.sin(ring)];
    camera.position.set((x * c + z * s) * far + pointer.x * 0.25, y * far + pointer.y * 0.16, (z * c - x * s) * far);
    camera.lookAt(between([0, 0.1, 0, 0.1, 0.1], at), between([0.42, 0.62, 0.42, 0, 0.42], at), 0);
    // When the text is below, the car stands in the middle of what it leaves free.
    const free = [1, 2, 3, 4].map((i) => clamp((bands[i]?.bottom ?? height / 2) / height, 0.2, 0.75));
    const [side = 0.5] = free;
    if (tall) reframe(camera, 0, between([0.08, ...free.map((room) => 0.5 - room / 2)], at));
    else reframe(camera, between(lying ? [0.225, 0, 0.225, 0.2, 0.205] : [0.13, 0, 0.21, 0.2, 0.175], at), between([-0.13, 0.5 - side / 2, -0.02, 0, -0.03], at));
    const { low, soft } = floor.material.uniforms;
    if (low && soft) [low.value, soft.value] = [(below + height * between(tall ? [-0.08, ...free.map((room) => 1 - room)] : [-0.08, 1 - side, -0.08, -0.08, -0.08], at)) * dpr, height * dpr * 0.08];
    // The large neon tube glides from one end of the body to the other as you scroll.
    scene.environmentRotation.set(between([0.1, -0.15, 0.12, 0.3, -0.1], at) + pointer.y * 0.06, between([0.12, -0.05, 0.3, 0.2, -0.22], at) + pointer.x * 0.08, 0);
    return !still && (windy > 0.01 || Math.abs(turn - orbit) > 0.002 || Math.abs((open ? 1 : 0) - bare) > 0.004 || Math.abs(goal.set(chosen).r - paint.color.r) + Math.abs(goal.b - paint.color.b) > 0.004);
  };
}

/** What speed costs: overcoming the air, then the flattening of the tires. In kilowatt-hours per hundred kilometers. */
const energyAt = (kmh: number, area: number, mass: number) => {
  const v = kmh / 3.6;
  return ((0.6 * area * v * v + mass * 9.81 * 0.008) * 100_000) / 3.6e6 / 0.9;
};
const [OURS, SEDAN] = [{ area: 0.14 * 1.85, mass: 1180 }, { area: 0.25 * 2.3, mass: 1900 }] as const;
const one = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const TITLE = "text-[clamp(1.6rem,3.1vw,3.1rem)] leading-[1.14] tracking-[-0.04em]";
const BODY = "mt-5 text-[1.0625rem] leading-[1.55] font-[Instrument_Sans_Variable,sans-serif]";
const TEXT = `${BODY} max-w-[30rem] landscape:max-w-[min(30rem,33.4vw)]`;
const PANEL = "max-w-[26rem] max-lg:landscape:max-w-[40vw] lg:max-w-[min(26rem,29vw)] font-[Instrument_Sans_Variable,sans-serif]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";

/** The page of an electric car. The studio takes the color of the paint you choose. */
export function HypercarConfigurator() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState(0);
  const [open, setOpen] = useState(false);
  const [turn, setTurn] = useState(0);
  const [speed, setSpeed] = useState(130);
  const { read } = useBeats(root);
  const bands = useFreeBands(root);
  const swatch = PAINTS[choice] ?? PAINTS[0];
  const status = useStudio(stage, { ...RIG, read }, garage, { paint: swatch.paint, open, turn, speed, bands });
  const [mine, theirs] = [energyAt(speed, OURS.area, OURS.mass), energyAt(speed, SEDAN.area, SEDAN.mass)];
  const section = "relative flex min-h-[140svh] flex-col px-5 sm:px-10 lg:px-14 max-lg:justify-end max-lg:pb-[28svh]";
  return (
    <div ref={root} style={{ "--room": swatch.room, "--ink": swatch.ink, "--paint": swatch.paint } as CSSProperties} className="relative bg-(--room) font-[Michroma,sans-serif] text-(--ink) text-balance antialiased transition-colors duration-700 selection:bg-(--ink) selection:text-(--room)">
      {/* The stage stops with the last section: the footer does not push the text up over it. */}
      <div>
        <div className="sticky top-0 h-lvh overflow-hidden" aria-hidden="true">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-1000 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-6 sm:px-10 lg:px-14">
          <a href="#s5" className={`text-[1.0625rem] tracking-[-0.02em] ${FOCUS}`}>Halden</a>
          <a href="#color" className={`inline-flex min-h-11 items-center border border-current px-5 text-[0.8125rem] transition-colors duration-200 hover:bg-(--ink) hover:text-(--room) ${FOCUS}`}>Choose your paint</a>
        </header>
        <main className="relative -mt-[100lvh]">
          <section id="s5" data-beat className="relative flex min-h-svh flex-col px-5 pt-[max(15svh,4.75rem)] pb-24 max-lg:justify-between max-lg:landscape:pb-12 sm:px-10 lg:px-14">
            <h1 className="text-[clamp(2.6rem,6.6vw,7rem)] leading-[1.04] tracking-[-0.055em]">
              Less drag, <br /> more road
            </h1>
            <p className={TEXT}>The Halden S5 is a two-seat electric car, drawn like a drop of water. It weighs 1,180&nbsp;kg and covers 940&nbsp;km per charge.</p>
          </section>
          <section data-beat className={`${section} lg:justify-end lg:pb-[24svh]`}>
            <div className="max-lg:landscape:grid max-lg:landscape:grid-cols-2 max-lg:landscape:items-end max-lg:landscape:gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-end lg:gap-16">
              <div>
                <h2 className={TITLE}>On the highway, you mostly pay for air</h2>
                <p className={`${BODY} max-w-[30rem]`}>The effort grows with the square of the speed. A shape that closes slowly behind itself asks for half as much.</p>
              </div>
              <div className="mt-8 font-[Instrument_Sans_Variable,sans-serif] max-lg:landscape:mt-0">
                <label className="grid gap-2 text-[1.0625rem]">
                  <span className="flex items-baseline justify-between">
                    Speed <span className="font-[Michroma,sans-serif] text-[1.125rem] tabular-nums">{speed} km/h</span>
                  </span>
                  <input type="range" min={50} max={200} step={5} value={speed} aria-valuetext={`${speed} km/h`} onChange={(e) => setSpeed(e.target.valueAsNumber)} className={`h-8 w-full cursor-ew-resize accent-(--ink) ${FOCUS}`} />
                </label>
                <dl className="mt-4 grid gap-3 text-[1.0625rem]">
                  {([["Halden S5", mine], ["Electric sedan", theirs]] as const).map(([name, value]) => (
                    <div key={name} className="grid grid-cols-[1fr_auto] gap-x-4">
                      <dt>{name}</dt>
                      <dd className="font-semibold tabular-nums">{one(value)}&nbsp;kWh/100&nbsp;km</dd>
                      <span aria-hidden="true" className="col-span-2 mt-1.5 h-2 origin-left bg-(--ink) transition-transform duration-300" style={{ transform: `scaleX(${Math.min(1, value / 42)})` }} />
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
          <section id="color" data-beat className={`${section} lg:justify-center`}>
            <h2 className={`${TITLE} max-w-[12em]`}>The studio takes its color</h2>
            <fieldset className={`mt-8 max-lg:landscape:mt-5 ${PANEL}`}>
              <legend className="text-[1.0625rem]">
                Paint <span className="font-semibold">{swatch.name}</span>
              </legend>
              <div className="mt-3 flex gap-3 max-lg:landscape:gap-2">
                {PAINTS.map(({ name, paint }, i) => (
                  <button key={name} type="button" aria-pressed={i === choice} aria-label={name} onClick={() => setChoice(i)} style={{ backgroundColor: paint }} className={`size-12 rounded-full border-2 border-(--ink)/25 ring-(--ink) ring-offset-4 ring-offset-(--room) transition-shadow duration-200 aria-pressed:border-transparent aria-pressed:ring-2 ${FOCUS}`} />
                ))}
              </div>
            </fieldset>
            <fieldset className={`mt-7 max-lg:landscape:mt-4 ${PANEL}`}>
              <legend className="text-[1.0625rem]">Wheels</legend>
              <div className="mt-3 flex">
                {[["Faired", false], ["Nine-spoke", true]].map(([name, value]) => (
                  <button key={String(name)} type="button" aria-pressed={open === value} onClick={() => setOpen(Boolean(value))} className={`min-h-12 flex-1 border border-(--ink) px-4 text-[1.0625rem] whitespace-nowrap max-xl:landscape:px-2 transition-colors duration-200 not-first:-ms-px aria-pressed:bg-(--ink) aria-pressed:text-(--room) ${FOCUS}`}>{name}</button>
                ))}
              </div>
            </fieldset>
            <label className={`mt-7 grid gap-2 text-[1.0625rem] max-lg:landscape:mt-4 ${PANEL}`}>
              Walk around it <input type="range" min={-1.6} max={4.7} step={0.02} value={turn} onChange={(e) => setTurn(e.target.valueAsNumber)} className={`h-8 w-full cursor-ew-resize accent-(--ink) ${FOCUS}`} />
            </label>
          </section>
          <section data-beat className={`${section} lg:justify-center`}>
            <h2 className={`${TITLE} max-w-[9em]`}>Round in front, pointed behind</h2>
            <p className={TEXT}>Seen from above, it has the shape of a drop. At the front, the air parts on its own. It is at the back that it holds you, when it no longer knows how to close again.</p>
          </section>
          <section id="drive" data-beat className={`${section} min-h-svh! max-lg:pb-24! lg:justify-center`}>
            <h2 className={`${TITLE} max-w-[10em]`}>One day, one road, your verdict</h2>
            <p className={`${BODY} max-w-[25rem] landscape:max-w-[min(25rem,28vw)]`}>We drop the car at your door in the morning and pick it up in the evening. No salesperson on board.</p>
            <p className="mt-8">
              <a href="mailto:essai@halden.example" className={`inline-flex min-h-13 items-center bg-(--ink) px-7 text-[0.875rem] text-(--room) transition-opacity duration-200 hover:opacity-85 ${FOCUS}`}>Ask for a test drive</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative px-5 py-8 font-[Instrument_Sans_Variable,sans-serif] text-[0.9375rem] sm:px-10 lg:px-14">Demonstration page. The car and brand are invented; consumption is computed, with no heating and no hills.</footer>
    </div>
  );
}
