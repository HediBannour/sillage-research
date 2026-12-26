"use client";

import "@fontsource-variable/anybody/wdth-italic.css";
import { useRef, useState, type CSSProperties } from "react";
import type { Object3D } from "three";
import { between, clamp, isLying, ramp, stepBack, useBeats } from "@/lib/sillage/pages/beats";
import { bake } from "@/lib/sillage/pages/bake";
import { breathe } from "@/lib/sillage/pages/breathe";
import { bar, carve, melt, type Field } from "@/lib/sillage/pages/carve";
import { dice, turned } from "@/lib/sillage/pages/forms";
import { reframe, useStudio, type Build, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--mist": "#e6eae8", "--ink": "#142021", "--signal": "#ff5420" } as CSSProperties;
const NAME = "Crécerelle";

/** Le ciel d'avant sept heures : une bande chaude derrière les crêtes, la brume claire dessous, le bleu dessus. */
const STUDIO: StudioOptions = {
  lens: 28,
  exposure: 1.02,
  tone: "neutral",
  walls: "#7f9198",
  lamps: [
    { size: [18, 5], at: [8, 2.4, -9], power: 5.2, tint: "#ffd6a0", soft: 0.8 },
    { size: [18, 18], at: [0, 11, 0], power: 0.9, tint: "#a8c3d2", soft: 0.5 },
    { size: [20, 20], at: [0, -9, 0], power: 0.8, tint: "#e9efee", soft: 0.4 },
    { size: [9, 4], at: [-9, 3.4, 6], power: 1.9, tint: "#dcecf6", soft: 0.8 },
    { size: [26, 1.6], at: [0, -0.4, 12], power: -0.75, soft: 0.5 },
    { size: [1.6, 9], at: [-12, 1, -2], power: -0.6, soft: 0.6 },
  ],
};
const SUN = [0.78, 0.19, -0.6] as const;
/** Un moteur, en unités de scène : l'envergure en fait 2,2, soit cinquante centimètres. */
const MOTOR = [0.8, 0.07, 0.62] as const;
const METRE = 4.4;

/** Un quart du châssis. La symétrie fait le reste : un berceau pour la batterie, un bras en deux os, une couronne pour le moteur. */
const upper = bar([0.15, 0.015, 0.27, 0.046], [0.42, 0.12, 0.38], [0.8, 0.06, 0.62, 0.03]);
const lower = bar([0.158, -0.03, 0.02, 0.038], [0.46, -0.1, 0.2], [0.78, 0.0, 0.59, 0.022]);
const webs = [bar([0.34, 0.07, 0.345, 0.014], [0.36, 0, 0.27], [0.36, -0.055, 0.185, 0.014], 4), bar([0.55, 0.075, 0.45, 0.012], [0.57, 0.02, 0.4], [0.575, -0.04, 0.36, 0.012], 4)];
const cradle = [bar([0, 0, 0.44, 0.036], [0.15, 0, 0.42], [0.158, 0, 0.2, 0.042]), bar([0.158, 0, 0.2, 0.042], [0.166, 0, 0.1], [0.158, 0, 0, 0.04], 4)];
const foot = bar([0.8, 0.03, 0.62, 0.028], [0.815, -0.1, 0.63], [0.86, -0.23, 0.665, 0.0165], 6);
const frame: Field = (a, y, b) => {
  const [x, z] = [Math.abs(a), Math.abs(b)];
  let d = Math.min(...cradle.map((part) => part(x, y, z)));
  d = melt(d, upper(x, y, z), 0.1);
  d = melt(d, lower(x, y, z), 0.1);
  for (const web of webs) d = melt(d, web(x, y, z), 0.07);
  const r = Math.hypot(x - MOTOR[0], z - MOTOR[2]);
  const crown = Math.hypot(Math.max(Math.abs(r - 0.082) - 0.006, 0), Math.max(Math.abs(y - 0.07) - 0.036, 0)) - 0.009;
  const plate = Math.hypot(Math.max(r - 0.074, 0), Math.max(Math.abs(y - 0.036) - 0.004, 0)) - 0.007;
  return melt(melt(d, Math.min(crown, plate), 0.055), foot(x, y, z), 0.05);
};

/** Une pale : large au tiers, fine au bout, vrillée pour mordre l'air partout pareil. */
function blade(THREE: Three) {
  const [rows, ring] = [26, 12];
  const points: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < rows; i++) {
    const s = i / (rows - 1);
    const chord = 0.018 + 0.066 * Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.88)) ** 0.7 * (1 - 0.38 * s);
    const twist = 0.55 - 0.4 * s;
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      const [u, v] = [Math.cos(a) * chord * 0.5, Math.sin(a) * chord * 0.055 + 0.004 * (1 - Math.cos(a) ** 2)];
      points.push(0.05 + 0.32 * s, u * Math.sin(twist) + v * Math.cos(twist) + 0.018 * s * s, u * Math.cos(twist) - v * Math.sin(twist) - 0.03 * s * s);
      if (i === 0) continue;
      const [p, q] = [i * ring + j, i * ring + ((j + 1) % ring)];
      index.push(p, q, p - ring, q, q - ring, p - ring);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Des tirages au hasard qui se répètent tous les `n` pas : l'image cuite se raccorde à elle-même. */
const CHANCE = `
varying vec2 vUv;
vec2 pick(ivec2 at, int n) {
  uvec2 v = uvec2(at + n * 64) % uint(n) + uint(n) * 7u;
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u;
  return vec2(v >> 8u) / 16777215.0;
}
// Une bosse douce, et ses deux pentes.
vec3 lump(vec2 p, int n) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 a = pick(i, n) * 2.0 - 1.0, b = pick(i + ivec2(1, 0), n) * 2.0 - 1.0, c = pick(i + ivec2(0, 1), n) * 2.0 - 1.0, d = pick(i + 1, n) * 2.0 - 1.0;
  float va = dot(a, f), vb = dot(b, f - vec2(1, 0)), vc = dot(c, f - vec2(0, 1)), vd = dot(d, f - 1.0), k = va - vb - vc + vd;
  return vec3(va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k, a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d) + du * (u.yx * k + vec2(vb, vc) - va));
}`;

/** Des crêtes que l'érosion a creusées : chaque détail glisse le long de la pente du précédent. */
const PEAKS = `${CHANCE}
void main() {
  vec2 slide = vec2(0.0);
  float sum = 0.0, part = 0.5;
  int n = 5;
  for (int i = 0; i < 9; i++) {
    vec3 k = lump((vUv * 5.0 + slide * 0.17) * float(n) / 5.0, n);
    sum += part * (1.0 - abs(k.x) * 1.7);
    slide -= part * k.yz * sign(k.x);
    part *= 0.5 * clamp(sum, 0.0, 1.0);
    n *= 2;
  }
  gl_FragColor = vec4(sum);
}`;
/** Des nuages vus de dessus : des dômes sur des dômes, soulevés par une houle. */
const PUFFS = `${CHANCE}
float dome(vec2 p, int n) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  float d = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y) + pick(i + ivec2(x, y), n) - f; d = min(d, dot(g, g)); }
  return 1.0 - d;
}
void main() {
  vec3 swell = lump(vUv * 3.0, 3), bend = lump(vUv * 9.0, 9);
  vec2 p = vUv + 0.02 * swell.yz + 0.012 * bend.yz;
  float rough = smoothstep(-0.35, 0.35, swell.x + 0.5 * bend.x);
  float h = 0.5 + 0.34 * swell.x + 0.16 * bend.x;
  h += rough * (0.3 * dome(p * 8.0, 8) + 0.15 * dome(p * 19.0, 19) + 0.075 * dome(p * 43.0, 43) + 0.036 * dome(p * 97.0, 97) + 0.016 * dome(p * 211.0, 211));
  gl_FragColor = vec4(h);
}`;
/** La lumière rasante, cuite d'avance : hauteur, soleil avec son ombre portée, part de ciel visible, et platitude. */
const DAWN = `
uniform sampler2D uMap;
uniform float uHigh, uTile, uSoft;
uniform vec3 uSun;
varying vec2 vUv;
float at(vec2 uv) { return textureLod(uMap, uv, 0.0).r * uHigh; }
void main() {
  float h = at(vUv), e = 1.0 / float(textureSize(uMap, 0).x), size = e * uTile;
  vec3 n = normalize(vec3(at(vUv - vec2(e, 0)) - at(vUv + vec2(e, 0)), 2.0 * size, at(vUv - vec2(0, e)) - at(vUv + vec2(0, e))));
  float across = length(uSun.xz), shade = 1.0, t = size * 1.5;
  for (int i = 0; i < 52; i++) {
    float gap = h + uSun.y / across * t - at(vUv + uSun.xz / across * t / uTile);
    shade = min(shade, 0.5 + 0.5 * gap / (t * uSoft));
    if (shade <= 0.0) break;
    t *= 1.095;
  }
  float open = 0.0;
  for (int i = 0; i < 10; i++) {
    float a = float(i) * 0.6283, top = 0.0;
    for (float r = size * 2.0; r < uTile * 0.09; r *= 2.1) top = max(top, (at(vUv + vec2(cos(a), sin(a)) * r / uTile) - h) / r);
    open += 1.0 - top / sqrt(1.0 + top * top);
  }
  shade = clamp(shade, 0.0, 1.0);
  gl_FragColor = vec4(h / uHigh, max(dot(n, uSun), 0.0) * shade * shade * (3.0 - 2.0 * shade), open * 0.1, n.y);
}`;

/** Où sont la roche et la brume, au-dessus d'un point du sol. */
const FIELD = `
uniform sampler2D uRock, uMist;
uniform float uGo, uLevel, uTime;
vec4 rock(vec2 p) {
  vec4 r = LOOK(uRock, (p - vec2(0, uGo)) / 640.0);
  // Devant le texte, les sommets restent sous la brume.
  float d = length(p) + 1.0, keep = max(smoothstep(120.0, 230.0, d), smoothstep(0.12, 0.4, p.x / d) * smoothstep(24.0, 70.0, d));
  r.r = 104.0 * r.r - 74.0 - 60.0 * (1.0 - keep);
  return r;
}
vec4 mist(vec2 p) {
  vec2 q = (p - vec2(0, uGo)) / 260.0;
  vec4 a = LOOK(uMist, q + uTime * vec2(0.0012, 0.0004)), b = LOOK(uMist, q * 2.7 + 0.37 - uTime * vec2(0.0018, -0.0007));
  return vec4(uLevel + 13.0 * (a.r - 0.7) + 3.5 * (b.r - 0.7), a.g * (0.55 + 0.9 * b.g), a.b * (0.45 + 0.55 * b.b), 0.0);
}`;
const HAZE = `
uniform vec3 uSun;
vec3 haze(vec3 way) { return mix(vec3(0.6, 0.71, 0.76), vec3(1.0, 0.8, 0.55), pow(max(dot(way, uSun), 0.0), 3.0)); }`;
/** La roche et la mer de nuages ne font qu'une surface : la plus haute des deux. Ses mailles s'ouvrent en éventail devant la caméra. */
const LAND = {
  vertex: `
uniform float uFan;
varying vec3 vSpot;
float coarse = 0.0;
#define LOOK(map, uv) textureLod(map, uv, coarse)
${FIELD}
void main() {
  float a = sign(position.x) * pow(abs(position.x), 1.2) * uFan, r = 4.0 + 380.0 * pow(1.0 - position.z, 2.3);
  vec2 p = cameraPosition.xz + r * vec2(sin(a), -cos(a));
  coarse = log2(max(r * 0.015, 1.0));
  float high = rock(p).r, low = mist(p).r, h = clamp(0.5 + 0.5 * (high - low) / 1.4, 0.0, 1.0);
  vSpot = vec3(p.x, mix(low, high, h) + 1.4 * h * (1.0 - h), p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vSpot, 1.0);
}`,
  fragment: `
varying vec3 vSpot;
#define LOOK(map, uv) texture(map, uv)
${FIELD}
${HAZE}
void main() {
  vec2 p = vSpot.xz;
  vec4 stone = rock(p), puff = mist(p), fine = texture(uRock, (p - vec2(0, uGo)) / 71.0);
  float steep = texture(uRock, (p - vec2(0, uGo)) / 640.0, 3.0).a + 0.3 * (fine.a - 0.8);
  vec3 way = vSpot - cameraPosition;
  float far = length(way);
  way /= far;
  float sun = stone.g * (0.35 + 1.5 * fine.g), sky = stone.b * (0.55 + 0.55 * fine.b);
  vec3 c = mix(vec3(0.055, 0.075, 0.09), vec3(0.74, 0.82, 0.88), smoothstep(0.7, 0.8, steep));
  c *= vec3(0.44, 0.6, 0.76) * sky + vec3(1.0, 0.63, 0.36) * 2.7 * sun;
  vec3 wool = vec3(0.42, 0.54, 0.64) * (0.35 + 0.8 * puff.b) + vec3(1.0, 0.72, 0.46) * 1.2 * smoothstep(0.02, 0.42, puff.g);
  c = mix(wool, c, smoothstep(-0.5, 1.1, stone.r - puff.r + 1.6 * (fine.r - 0.75)));
  float low = exp(-max(vSpot.y - uLevel, 0.0) / 11.0);
  c = mix(c, haze(way), 1.0 - exp(-pow(far * (0.0032 + 0.0042 * low), 1.35)));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};
const SKY = {
  vertex: `varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
  fragment: `
varying vec3 vWay;
${HAZE}
void main() {
  vec3 d = normalize(vWay);
  vec3 c = mix(haze(d), vec3(0.2, 0.37, 0.52), smoothstep(-0.02, 0.7, d.y));
  c += vec3(1.0, 0.72, 0.42) * 0.6 * pow(max(dot(d, uSun), 0.0), 40.0);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

/** Le nom, posé debout dans la mer de nuages. */
async function banner(THREE: Three) {
  const face = "italic 900 semi-expanded";
  await document.fonts.load(`${face} 200px "Anybody Variable"`, NAME).catch(() => []);
  const pen = document.createElement("canvas").getContext("2d");
  const canvas = pen?.canvas ?? document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 420;
  if (pen) {
    pen.font = `${face} 200px "Anybody Variable", sans-serif`;
    const box = pen.measureText(NAME);
    const size = (200 * canvas.width * 0.97) / (box.actualBoundingBoxRight + box.actualBoundingBoxLeft);
    pen.font = `${face} ${size}px "Anybody Variable", sans-serif`;
    pen.fillStyle = "#fff";
    pen.fillText(NAME, canvas.width * 0.015 + (box.actualBoundingBoxLeft * size) / 200, canvas.height * 0.94);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  return { map, ratio: canvas.height / canvas.width };
}

interface Flight {
  /** Vent, en kilomètres par heure. */
  wind: number;
  tell: (lean: number, drift: number) => void;
}

const build: Build<Flight> = async ({ THREE, scene, camera, renderer }) => {
  camera.near = 0.1;
  camera.far = 900;
  const sun = new THREE.Vector3(...SUN).normalize();
  const lit = (size: number, shape: string, uHigh: number, uTile: number, uSoft: number) => {
    const raw = bake({ THREE, renderer }, size, shape);
    const done = bake({ THREE, renderer }, size, DAWN, { uMap: { value: raw }, uSun: { value: sun }, uHigh: { value: uHigh }, uTile: { value: uTile }, uSoft: { value: uSoft } });
    raw.dispose();
    return done;
  };
  const rock = lit(1536, PEAKS, 104, 640, 0.08);
  await breathe();
  const mist = lit(1024, PUFFS, 13, 260, 0.3);
  await breathe();
  const knobs = {
    uRock: { value: rock },
    uMist: { value: mist },
    uGo: { value: 0 }, uLevel: { value: -8 }, uTime: { value: 0 }, uFan: { value: 1.35 }, uSun: { value: sun },
  };

  const land = new THREE.PlaneGeometry(2, 1, 520, 320).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const ground = new THREE.Mesh(land, new THREE.ShaderMaterial({ uniforms: knobs, vertexShader: LAND.vertex, fragmentShader: LAND.fragment }));
  ground.frustumCulled = false;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ uniforms: knobs, vertexShader: SKY.vertex, fragmentShader: SKY.fragment, side: THREE.BackSide, depthWrite: false }));
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  scene.add(ground, dome);

  const { map, ratio } = await banner(THREE);
  const signKnobs = { ...knobs, uMap: { value: map }, uSink: { value: 0 } };
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1, ratio),
    new THREE.ShaderMaterial({
      uniforms: signKnobs,
      transparent: true,
      vertexShader: `varying vec2 vUv; varying vec3 vSpot; void main() { vUv = uv; vSpot = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vSpot, 1.0); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uSink; varying vec2 vUv; varying vec3 vSpot;
#define LOOK(map, uv) texture(map, uv)
${FIELD}
void main() {
  float clear = smoothstep(0.0, 6.0, vSpot.y - mist(vSpot.xz).r);
  gl_FragColor = vec4(1.0, 0.089, 0.014, texture2D(uMap, vUv).a * clear * (1.0 - uSink));
  #include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sign);

  // Le titane reflète le vrai paysage : une vue à 360 degrés, prise une fois depuis la place du drone.
  knobs.uFan.value = Math.PI;
  sign.visible = false;
  const around = new THREE.CubeCamera(0.5, 800, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }));
  around.update(renderer, scene);
  const softener = new THREE.PMREMGenerator(renderer);
  scene.environment = softener.fromCubemap(around.renderTarget.texture).texture;
  softener.dispose();
  around.renderTarget.dispose();
  knobs.uFan.value = 1.35;
  await breathe();

  const key = new THREE.DirectionalLight("#ffc98f", 3.4);
  key.position.copy(sun).multiplyScalar(6);
  const fill = new THREE.DirectionalLight("#d5e6ee", 1.1);
  fill.position.set(-3, 4, 5);
  scene.add(key, fill);

  const titanium = new THREE.MeshStandardMaterial({ color: "#a69c92", metalness: 1, roughness: 0.27 });
  const black = new THREE.MeshStandardMaterial({ color: "#1b1f20", metalness: 0.35, roughness: 0.42 });
  const carbon = new THREE.MeshPhysicalMaterial({ color: "#17191a", roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 });
  const signal = new THREE.MeshStandardMaterial({ color: "#ff5420", roughness: 0.45 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#0a1014", roughness: 0.04, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 320 });

  const craft = new THREE.Group();
  scene.add(craft);
  const quarter = carve(THREE, frame, [-0.014, -0.27, -0.014], [0.92, 0.17, 0.76], 0.0115);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const part = new THREE.Mesh(quarter, titanium);
    part.scale.set(x, 1, z);
    craft.add(part);
  }

  // La batterie : un galet noir tenu par le berceau, et sa languette orange.
  const pebble = carve(THREE, (x, y, z) => (Math.hypot(x / 0.128, (y - 0.01) / 0.088, z / 0.37) - 1) * 0.088, [-0.15, -0.1, -0.4], [0.15, 0.12, 0.4], 0.016);
  const pod = new THREE.Group();
  const tab = new THREE.Mesh(carve(THREE, (x, y, z) => Math.hypot(Math.max(Math.abs(x) - 0.012, 0), Math.max(Math.abs(y - 0.082) - 0.012, 0), Math.max(Math.abs(z + 0.12) - 0.09, 0)) - 0.007, [-0.03, 0.05, -0.24], [0.03, 0.11, 0], 0.007), signal);
  pod.add(new THREE.Mesh(pebble, carbon), tab);
  craft.add(pod);

  // La caméra, sur sa nacelle : elle garde l'horizon, et suit le pointeur.
  const eye = new THREE.Group();
  eye.position.set(0, -0.055, 0.5);
  const lens = turned(THREE, [[0, 0.07], [0.036, 0.07], [0.04, 0.076], [0.05, 0.076], [0.054, 0.07], [0.056, 0.02], [0.05, 0.01], [0, 0.01]], 64).translate(0, 0, 0.012);
  const front = new THREE.Mesh(new THREE.SphereGeometry(0.06, 40, 20, 0, Math.PI * 2, 0, 0.62).rotateX(Math.PI / 2).translate(0, 0, 0.032), glass);
  eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.066, 48, 32), black), new THREE.Mesh(lens, titanium), front);
  const yoke = new THREE.Mesh(carve(THREE, (a, y, z) => { const x = Math.abs(a); return melt(bar([0, 0.005, 0.43, 0.02], [0.07, 0.0, 0.42], [0.082, -0.05, 0.5, 0.014], 5)(x, y, z), Math.hypot(x - 0.08, y + 0.055, z - 0.5) - 0.02, 0.03); }, [-0.12, -0.09, 0.38], [0.12, 0.04, 0.54], 0.011), titanium);
  const head = new THREE.Group();
  head.add(eye, yoke);
  craft.add(head);

  // Les moteurs, les pales, et le disque flou qu'elles dessinent en tournant.
  const bell = turned(THREE, [[0, 0.098], [0.02, 0.098], [0.022, 0.09], [0.05, 0.088], [0.064, 0.078], [0.066, 0.03], [0.06, 0.028], [0.06, 0.018], [0.066, 0.016], [0.066, 0.002], [0, 0]], 72).rotateX(-Math.PI / 2);
  const cap = turned(THREE, [[0, 0.128], [0.012, 0.126], [0.022, 0.112], [0.024, 0.098], [0, 0.098]], 40).rotateX(-Math.PI / 2);
  const vane = blade(THREE);
  const spin = { uTurn: { value: 0 } };
  const smear = new THREE.ShaderMaterial({
    uniforms: spin,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTurn; varying vec2 vAt;
void main() {
  float r = length(vAt) / 0.372, a = atan(vAt.y, vAt.x), e = fwidth(r);
  float wash = pow(0.5 + 0.5 * cos(2.0 * (a - uTurn)), 2.0);
  float tip = smoothstep(0.955 - e, 0.965, r) * (1.0 - smoothstep(0.995 - e, 0.995 + e, r));
  float body = smoothstep(0.16, 0.3, r) * (1.0 - smoothstep(0.96, 0.97, r)) * (0.09 + 0.3 * wash) * (1.0 - 0.35 * r);
  gl_FragColor = vec4(mix(vec3(0.012, 0.016, 0.018), vec3(1.0, 0.1, 0.018), tip), max(body, tip * (0.5 + 0.45 * wash)));
  #include <colorspace_fragment>
}`,
  });
  const rotors = ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([x, z]) => {
    const rotor = new THREE.Group();
    rotor.position.set(MOTOR[0] * x, MOTOR[1] - 0.026, MOTOR[2] * z);
    const blades = new THREE.Group();
    for (const turn of [0, Math.PI]) {
      const one = new THREE.Mesh(vane, carbon);
      one.rotation.y = turn;
      blades.add(one);
    }
    blades.position.y = 0.102;
    blades.scale.z = x * z;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.376, 96).rotateX(-Math.PI / 2), smear);
    disc.position.y = 0.112;
    disc.renderOrder = 3;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 10), new THREE.MeshBasicMaterial({ color: z > 0 ? "#fff7e2" : "#ff3414", toneMapped: false }));
    lamp.position.set(x * 0.075, 0.028, z * 0.062);
    rotor.add(new THREE.Mesh(bell, black), new THREE.Mesh(cap, titanium), blades, disc, lamp);
    craft.add(rotor);
    return { rotor, blades, disc, x, z };
  });

  // Le vent : des traits de brume, d'autant plus longs qu'il souffle.
  const roll = dice(19);
  const threads = 90;
  const [seeds, sides, order]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i < threads; i++) {
    const seed = [roll(), roll(), roll()];
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      seeds.push(...seed);
      sides.push(u, v, 0);
    }
    order.push(...[0, 1, 2, 0, 2, 3].map((n) => n + i * 4));
  }
  const breeze = new THREE.BufferGeometry();
  breeze.setAttribute("position", new THREE.Float32BufferAttribute(seeds, 3));
  breeze.setAttribute("side", new THREE.Float32BufferAttribute(sides, 3));
  breeze.setIndex(order);
  const gust = { uRun: { value: 0 }, uForce: { value: 0 } };
  const wind = new THREE.Mesh(
    breeze,
    new THREE.ShaderMaterial({
      uniforms: gust,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `uniform float uRun, uForce; attribute vec3 side; varying vec2 vUv; varying float vNear;
void main() {
  vUv = side.xy;
  float x = mod(position.x * 14.0 + uRun * (0.7 + 0.6 * position.z), 14.0) - 7.0;
  vNear = smoothstep(7.0, 4.5, abs(x));
  vec3 p = vec3(x + side.x * uForce * (0.8 + 1.3 * position.y), (position.y - 0.45) * 3.6 + side.y * 0.006, (position.z - 0.55) * 5.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `uniform float uForce; varying vec2 vUv; varying float vNear;
void main() { gl_FragColor = vec4(vec3(1.0), vNear * uForce * 0.85 * vUv.x * (1.0 - smoothstep(0.92, 1.0, vUv.x))); }`,
    }),
  );
  wind.frustumCulled = false;
  scene.add(wind);

  const shift = (part: Object3D, x: number, y: number, z: number, away: number) => part.position.set(x * away, y * away, z * away);
  // Le pilote automatique : une position, une vitesse, et ce qu'il a appris du vent.
  const hold = { x: 0, v: 0, learnt: 0, lean: 0, told: 0 };
  return ({ width, height, aspect, time, delta, at, pointer, still }, { wind: blow, tell }) => {
    const dt = Math.min(delta, 0.05);
    const portrait = aspect < 1;
    const lying = isLying(width, height);
    const bare = ramp(1.45, 1.9, at) * (1 - ramp(2.2, 2.6, at));
    const flight = ramp(2.35, 2.95, at) * (1 - ramp(3.2, 3.75, at));
    const windy = ramp(0.55, 0.9, at) * (1 - ramp(1.15, 1.5, at));

    // La tenue au vent, calculée pour de vrai : la poussée de l'air, puis la correction du pilote.
    const metres = (blow / 3.6) * windy * (still ? 1 : 1 + 0.2 * Math.sin(time * 1.7) * Math.sin(time * 0.61));
    const push = 0.0237 * metres * metres;
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      hold.learnt = clamp(hold.learnt + hold.x * h * 9, -14, 14);
      const order_ = clamp(-(14 * hold.x + 5.2 * hold.v + hold.learnt), -11, 11);
      hold.lean += (order_ - hold.lean) * Math.min(1, h * 13);
      hold.v += (push * (1 - hold.v / Math.max(metres, 6)) + hold.lean) * h;
      hold.x += hold.v * h;
    }
    if (still) Object.assign(hold, { x: 0, v: 0, learnt: push, lean: -push });
    const lean = Math.atan2(-hold.lean, 9.81);
    if (time - hold.told > 0.12 || still) {
      hold.told = time;
      tell(Math.round((lean * 180) / Math.PI), Math.round(Math.abs(hold.x) * 100));
    }

    knobs.uTime.value = time;
    knobs.uGo.value += dt * (1.4 + 62 * flight);
    knobs.uLevel.value = between([-11, -12, -14, -19, -10], at);
    spin.uTurn.value = time * 7.3;
    gust.uRun.value += dt * metres * 1.1;
    gust.uForce.value = clamp(metres / 22);
    wind.visible = metres > 0.5 && !still;

    const breath = still ? 0 : 1;
    const gone = ramp(0.12, 0.7, at);
    const yaw = between([-0.52, 0, 0.62, -Math.PI, -Math.PI * 2 + 0.3], at) + bare * time * 0.12 * breath + pointer.x * 0.1 * (1 - flight);
    const steer = (pointer.x * 0.5 + 0.22 * Math.sin(time * 0.7) * breath) * flight;
    craft.position.set(hold.x * METRE + steer * 1.1, (0.035 * Math.sin(time * 1.1) + 0.02 * Math.sin(time * 1.9)) * breath * (1 - bare) + pointer.y * 0.25 * flight + (portrait ? 0.42 : 0) * (1 - gone), 0);
    craft.rotation.set(0, 0, 0);
    craft.rotateZ(lean - steer * 1.1 + 0.012 * Math.sin(time * 1.3) * breath);
    craft.rotateX(between([0.06, 0, 0.5, -0.3, 0.02], at) + 0.01 * Math.sin(time * 0.9) * breath);
    craft.rotateY(yaw);

    // Le châssis reste seul : tout le reste s'écarte par où il se monte.
    const away = bare * 4.2;
    for (const { rotor, blades, disc, x, z } of rotors) {
      rotor.position.set(MOTOR[0] * x * (1 + away), MOTOR[1] - 0.026 + away * 0.35, MOTOR[2] * z * (1 + away));
      blades.visible = still || bare > 0.02;
      disc.visible = !blades.visible;
      blades.rotation.y = (x * z * Math.PI) / 5;
    }
    shift(pod, 0, 1, -0.4, away * 0.8);
    shift(head, 0, -0.2, 1, away);
    eye.rotation.set(-pointer.y * 0.35 + 0.05 - craft.rotation.x * 0.5, clamp(pointer.x * 0.6 - yaw * (at < 1.5 ? 0.9 : 0), -0.9, 0.9), -lean);

    // Le nom s'enfonce dans la brume quand la lecture commence.
    const wide = 2 * 78 * Math.tan((14 * Math.PI) / 180) * (portrait ? 1 : aspect) * 0.93;
    sign.scale.setScalar(wide);
    sign.position.set(portrait ? 0 : -0.12 * 2 * 78 * Math.tan((14 * Math.PI) / 180) * aspect, (portrait ? -7 : lying ? -7.5 : -11) + (wide * ratio) / 2 - gone * 9, -72);
    signKnobs.uSink.value = gone;
    sign.visible = gone < 1;

    const reach = between([5.7, 5.3, 4.3, 5.4, 6.4], at) * (portrait ? 1.06 : stepBack(aspect, lying));
    const high = between([0.12, 0.05, 2.6, 0.95, -0.35], at);
    camera.position.set(steer * 0.5, high, Math.sqrt(Math.max(reach * reach - high * high, 1)));
    camera.lookAt(steer * 0.35, between([0.02, 0, 0, 0.12, 0.05], at), 0);
    reframe(camera, portrait ? 0 : between([0.12, 0.2, lying ? 0.23 : 0.2, 0.17, 0.23], at), portrait ? between([0.17, 0.2, 0.2, 0.18, 0.2], at) : between([0.13, 0.05, 0.02, 0.06, 0.2], at));
    return true;
  };
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const TITLE = "max-w-[9.5em] text-[clamp(1.875rem,min(8.6vw,5.4svh),2.75rem)] leading-[1] font-extrabold tracking-[-0.03em] font-stretch-[112%] lg:text-[clamp(2.25rem,4.3vw,4.5rem)]";
const TEXT = "mt-[clamp(0.75rem,2.2svh,1.25rem)] max-w-[27rem] max-lg:landscape:max-w-[min(27rem,41vw)] lg:max-w-[min(27rem,30vw)] text-[clamp(1.0625rem,2.4svh,1.1875rem)] leading-[1.45] font-medium";
const PLACE = "sticky top-0 flex h-svh flex-col justify-end px-5 pb-[clamp(1.25rem,5svh,3.5rem)] sm:px-10 lg:justify-center lg:px-16 lg:pb-0";
const BUTTON = `inline-flex min-h-13 items-center px-6 text-[1.125rem] font-bold transition-colors duration-150 ${FOCUS}`;

/** La page de lancement d'un drone. Le jour se lève, le vent se règle, et le drone tient sa place. */
export function DroneLaunch() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lean = useRef<HTMLElement>(null);
  const drift = useRef<HTMLElement>(null);
  const [wind, setWind] = useState(35);
  const { read } = useBeats(root);
  // Les deux mesures changent dix fois par seconde : elles s'écrivent sans refaire la page.
  const tell = (tilt: number, gap: number) => {
    if (lean.current) lean.current.textContent = `${tilt}°`;
    if (drift.current) drift.current.textContent = `${gap} cm`;
  };
  const status = useStudio(stage, { ...STUDIO, read }, build, { wind, tell });
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--mist) font-[Anybody_Variable,Anybody,sans-serif] text-(--ink) italic text-balance antialiased selection:bg-(--signal) selection:text-(--ink)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div aria-hidden="true" className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-10 lg:px-16">
            <a href="#kestrel" className={`text-[clamp(1.0625rem,5.4vw,1.375rem)] font-black tracking-[-0.03em] font-stretch-[130%] ${FOCUS}`}>{NAME}</a>
            <a href="#book" className={`${BUTTON} min-h-11! bg-(--ink) px-5! text-[1rem]! text-(--mist) hover:bg-(--signal) hover:text-(--ink)`}>Réserver</a>
          </header>
          <section id="kestrel" data-beat className="flex min-h-svh flex-col justify-end px-5 pb-[clamp(5rem,11svh,6.5rem)] max-lg:landscape:pb-5 sm:px-10 lg:px-16">
            <h1 className="max-w-[12em] text-[clamp(2.125rem,9.4vw,2.75rem)] max-lg:landscape:max-w-none max-lg:landscape:text-[2.125rem] leading-[1] font-extrabold tracking-[-0.03em] font-stretch-[112%] lg:text-[clamp(2.5rem,min(4.3vw,7.4svh),4.5rem)]">Le drone qui tient l’air</h1>
            <p className={TEXT}>Un châssis de titane d’un seul bloc, et quatre rotors qui répondent avant la rafale.</p>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 className={TITLE}>Soufflez, il reste là</h2>
              <p className={TEXT}>Réglez le vent. Le drone se penche juste ce qu’il faut, puis revient sur son point.</p>
              <label className="mt-[clamp(0.75rem,2.6svh,1.5rem)] grid max-w-[27rem] max-lg:landscape:max-w-[min(27rem,41vw)] lg:max-w-[min(27rem,30vw)] grid-cols-[minmax(0,1fr)_auto] text-[1.125rem] font-bold">
                Vent
                <span className="tabular-nums">{wind} km/h</span>
                <input type="range" min={0} max={70} value={wind} onChange={(e) => setWind(e.target.valueAsNumber)} className={`col-span-2 mt-1 h-9 w-full accent-(--ink) ${FOCUS}`} />
              </label>
              <dl className="mt-3 grid max-w-[27rem] max-lg:landscape:max-w-[min(27rem,41vw)] lg:max-w-[min(27rem,30vw)] grid-cols-2 gap-x-6 text-[1.0625rem] font-medium">
                <div>
                  <dt>Inclinaison</dt>
                  <dd ref={lean} className="text-[clamp(1.75rem,min(5svh,9vw),2.75rem)] leading-none font-black whitespace-nowrap tabular-nums font-stretch-[120%]">0°</dd>
                </div>
                <div>
                  <dt>Écart</dt>
                  <dd ref={drift} className="text-[clamp(1.75rem,min(5svh,9vw),2.75rem)] leading-none font-black whitespace-nowrap tabular-nums font-stretch-[120%]">0 cm</dd>
                </div>
              </dl>
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 className={TITLE}>Du métal là où ça force</h2>
              <p className={TEXT}>Un calcul retire la matière qui ne porte rien. Il reste un os de titane, imprimé d’une pièce, sans une vis.</p>
            </div>
          </section>
          <section data-beat className="min-h-[220svh]">
            <div className={PLACE}>
              <h2 className={TITLE}>Au ras des crêtes</h2>
              <p className={TEXT}>À quatre-vingt-dix kilomètres à l’heure, la caméra garde l’horizon. <span className="pointer-coarse:hidden motion-reduce:hidden">Déplacez le pointeur pour piloter.</span></p>
            </div>
          </section>
          <section id="book" data-beat className={`${PLACE} relative! min-h-svh`}>
            <h2 className={`${TITLE} lg:text-[clamp(2.5rem,4.9vw,5.25rem)]!`}>Premier envol au printemps</h2>
            <p className={TEXT}>Réservez sans payer. Nous vous écrivons quand le vôtre est prêt à décoller.</p>
            <p className="mt-7">
              <a href="mailto:vol@crecerelle.example" className={`${BUTTON} bg-(--ink) text-(--mist) hover:bg-(--signal) hover:text-(--ink)`}>Réserver la mienne</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative bg-(--ink) px-5 py-8 text-[1rem] leading-normal font-medium text-(--mist) sm:px-10 lg:px-16">Page de démonstration. Le drone, ses chiffres et sa date sont inventés. Sa tenue au vent, elle, est simulée en direct.</footer>
    </div>
  );
}
