import type { Texture, WebGLRenderTarget } from "three";
import type { Stage } from "@/lib/sillage/pages/studio";

type Triple = readonly [number, number, number];
/** À qui appartient une chose : 0 pour le décor, 1 ou 2 pour les deux objets qui peuvent quitter la pièce. */
type Owner = 0 | 1 | 2;
/** Ce qui arrête la lumière : une boîte, un tambour debout ou un œuf. */
export interface Block {
  kind: "box" | "drum" | "egg";
  at: Triple;
  half: Triple;
  tint: string;
  owner?: Owner;
}
export interface Bulb {
  at: Triple;
  radius: number;
  tint: string;
  power: number;
  owner?: Owner;
}
/** Une pièce en boîte, ouverte vers le lecteur. Son sol est à zéro, son ouverture aussi : elle s'étend vers les z négatifs. */
export interface Chamber {
  size: Triple;
  /** Fond, gauche, droite, sol, plafond. */
  tints: readonly [string, string, string, string, string];
  /** La lumière du ciel, qui entre par l'ouverture. */
  front: string;
  fill: number;
  /** Un soleil qui entre aussi. La cuisson ne garde que ses rebonds : son rayon direct, net, se dessine avec la carte d'ombres. */
  sun?: { from: Triple; tint: string; power: number };
  blocks: readonly Block[];
  bulbs: readonly Bulb[];
}

const [TILE_W, TILE_H] = [144, 104];
const [MOST_BLOCKS, MOST_BULBS] = [16, 4];

const RAYS = `
varying vec2 vUv;
uniform vec3 uSize, uFront, uSun, uDay;
uniform vec3 uTints[5];
uniform vec4 uBlock[${MOST_BLOCKS}], uHalf[${MOST_BLOCKS}];
uniform vec3 uPaint[${MOST_BLOCKS}];
uniform vec4 uBulb[${MOST_BULBS}], uGlow[${MOST_BULBS}];
uniform int uBlocks, uBulbs, uCount, uSeed;
int row;
uint state;
float dice() {
  state = state * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return float((word >> 22u) ^ word) / 4294967296.0;
}
vec3 ball() {
  float z = 1.0 - 2.0 * dice(), a = 6.2831853 * dice(), r = sqrt(max(0.0, 1.0 - z * z));
  return vec3(r * cos(a), r * sin(a), z);
}
bool here(float owner) { return owner < 0.5 || int(owner + 0.5) == row; }
/* La première chose touchée : sa distance, sa face et sa couleur. Une distance négative : le rayon sort par l'ouverture. */
float meet(vec3 o, vec3 d, float limit, out vec3 n, out vec3 tint) {
  float best = limit;
  n = vec3(0.0);
  tint = vec3(0.0);
  vec3 w = 1.0 / d;
  for (int i = 0; i < uBlocks; i++) {
    if (!here(uHalf[i].w)) continue;
    vec3 c = uBlock[i].xyz, h = uHalf[i].xyz, q = o - c;
    float t = 1e9;
    vec3 m = vec3(0.0);
    if (uBlock[i].w < 0.5) {
      vec3 a = (-h - q) * w, b = (h - q) * w, lo = min(a, b), hi = max(a, b);
      float near = max(max(lo.x, lo.y), lo.z), far = min(min(hi.x, hi.y), hi.z);
      if (near < far && near > 0.0) { t = near; m = -sign(d) * step(vec3(near), lo); }
    } else if (uBlock[i].w < 1.5) {
      float a = dot(d.xz, d.xz), b = dot(q.xz, d.xz), e = b * b - a * (dot(q.xz, q.xz) - h.x * h.x);
      if (e > 0.0) {
        float s = (-b - sqrt(e)) / a, y = q.y + d.y * s;
        if (s > 0.0 && abs(y) < h.y) { t = s; m = vec3((q.xz + d.xz * s) / h.x, 0.0).xzy; }
      }
      float s = (sign(-d.y) * h.y - q.y) * w.y;
      vec2 at = q.xz + d.xz * s;
      if (s > 0.0 && s < t && dot(at, at) < h.x * h.x) { t = s; m = vec3(0.0, sign(-d.y), 0.0); }
    } else {
      vec3 p = q / h, v = d / h;
      float a = dot(v, v), b = dot(p, v), e = b * b - a * (dot(p, p) - 1.0);
      if (e > 0.0) { float s = (-b - sqrt(e)) / a; if (s > 0.0) { t = s; m = normalize((p + v * s) / h); } }
    }
    if (t < best) { best = t; n = m; tint = uPaint[i]; }
  }
  if (limit < 1e8) return best;
  /* Les murs, vus de l'intérieur. */
  vec3 wall = vec3((sign(d.x) * uSize.x * 0.5 - o.x) * w.x, ((d.y > 0.0 ? uSize.y : 0.0) - o.y) * w.y, ((d.z > 0.0 ? 0.0 : -uSize.z) - o.z) * w.z);
  float t = min(min(wall.x, wall.y), wall.z);
  if (t < best) {
    best = t;
    if (t == wall.z) { if (d.z > 0.0) return -1.0; n = vec3(0.0, 0.0, 1.0); tint = uTints[0]; }
    else if (t == wall.x) { n = vec3(-sign(d.x), 0.0, 0.0); tint = d.x < 0.0 ? uTints[1] : uTints[2]; }
    else { n = vec3(0.0, -sign(d.y), 0.0); tint = d.y < 0.0 ? uTints[3] : uTints[4]; }
  }
  return best;
}
/* Ce que les lampes donnent en ce point, ombres comprises. */
vec3 bulbs(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0), a, b;
  for (int i = 0; i < uBulbs; i++) {
    if (!here(uGlow[i].w)) continue;
    vec3 way = uBulb[i].xyz - p, skin = ball();
    skin *= sign(-dot(skin, way));
    vec3 to = way + skin * uBulb[i].w;
    float far = length(to);
    to /= far;
    float lit = dot(n, to) * max(-dot(skin, to), 0.0);
    if (lit <= 0.0) continue;
    if (meet(p + n * 0.002, to, far - uBulb[i].w * 0.4, a, b) < far - uBulb[i].w * 0.45) continue;
    sum += uGlow[i].rgb * lit * 2.0 * uBulb[i].w * uBulb[i].w / (far * far);
  }
  return sum;
}
vec3 day(vec3 p, vec3 n) {
  float lit = dot(n, uSun);
  vec3 a, b;
  return lit > 0.0 && meet(p + n * 0.002, uSun, 1e9, a, b) < 0.0 ? uDay * lit : vec3(0.0);
}
void main() {
  vec2 cell = vUv * vec2(5.0, 3.0);
  int face = int(cell.x);
  row = int(cell.y);
  vec2 at = fract(cell);
  state = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uSeed) * 26699u;
  dice();
  vec3 sum = vec3(0.0);
  for (int i = 0; i < uCount; i++) {
    vec2 j = at + (vec2(dice(), dice()) - 0.5) / vec2(${TILE_W}.0, ${TILE_H}.0);
    j = clamp(j, 0.001, 0.999);
    vec3 p, n;
    if (face == 0) { p = vec3((j.x - 0.5) * uSize.x, j.y * uSize.y, -uSize.z); n = vec3(0.0, 0.0, 1.0); }
    else if (face < 3) { float s = face == 1 ? -1.0 : 1.0; p = vec3(s * uSize.x * 0.5, j.y * uSize.y, -j.x * uSize.z); n = vec3(-s, 0.0, 0.0); }
    else { p = vec3((j.x - 0.5) * uSize.x, face == 3 ? 0.0 : uSize.y, -j.y * uSize.z); n = vec3(0.0, face == 3 ? 1.0 : -1.0, 0.0); }
    vec3 through = vec3(1.0);
    sum += bulbs(p, n);
    for (int bounce = 0; bounce < 3; bounce++) {
      vec3 d = normalize(n + ball() * 0.999), m, tint;
      float t = meet(p + n * 0.002, d, 1e9, m, tint);
      if (t < 0.0) { sum += through * uFront; break; }
      p += d * t;
      n = m;
      through *= tint;
      sum += through * (bulbs(p, n) + day(p, n));
    }
  }
  gl_FragColor = vec4(sum, float(uCount)) / 64.0;
}`;

/** Efface le grain du lancer de rayons, sans mélanger deux faces voisines. */
const SOFTEN = `
varying vec2 vUv;
uniform sampler2D uRaw;
void main() {
  vec2 grid = vec2(5.0, 3.0), cell = floor(vUv * grid) / grid, dot = 1.0 / (grid * vec2(${TILE_W}.0, ${TILE_H}.0));
  vec4 sum = vec4(0.0);
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
    vec2 at = clamp(vUv + vec2(x, y) * dot, cell + dot * 0.5, cell + 1.0 / grid - dot * 0.5);
    sum += textureLod(uRaw, at, 0.0) * exp(-float(x * x + y * y) / 3.4);
  }
  gl_FragColor = sum / 9.65;
}`;

/** À coller dans un nuanceur : la lumière cuite d'une face, de 0 à 4, selon la présence des deux objets. */
export const BAKED = `
vec3 baked(sampler2D map, float face, vec2 at, vec2 here) {
  at = clamp(at, 0.5 / vec2(${TILE_W}.0, ${TILE_H}.0), 1.0 - 0.5 / vec2(${TILE_W}.0, ${TILE_H}.0));
  vec2 uv = (vec2(face, 0.0) + at) / vec2(5.0, 3.0);
  vec4 a = textureLod(map, uv, 0.0), b = textureLod(map, uv + vec2(0.0, 1.0 / 3.0), 0.0), c = textureLod(map, uv + vec2(0.0, 2.0 / 3.0), 0.0);
  vec3 bare = a.rgb / max(a.a, 0.001);
  return max(bare + here.x * (b.rgb / max(b.a, 0.001) - bare) + here.y * (c.rgb / max(c.a, 0.001) - bare), 0.0);
}`;

export interface Baking {
  texture: Texture;
  /** Repart de zéro pour une autre pièce, ou d'autres mesures. */
  start: (chamber: Chamber) => void;
  /** Lance `count` rayons de plus par point. */
  shoot: (count: number) => void;
  /** Rayons déjà lancés par point. */
  shot: () => number;
}
/**
 * Cuit la lumière d'une pièce par lancer de rayons, rebonds de couleur compris. L'image contient trois fois la pièce : vide, avec le premier objet, avec le second.
 * Quand un objet s'en va, son ombre s'en va avec lui ; quand c'est une lampe, sa lumière aussi.
 */
export function kiln({ THREE, renderer }: Pick<Stage, "THREE" | "renderer">): Baking {
  const [raw, soft] = [0, 1].map(() => new THREE.WebGLRenderTarget(TILE_W * 5, TILE_H * 3, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })) as [WebGLRenderTarget, WebGLRenderTarget];
  const vectors = (count: number) => Array.from({ length: count }, () => new THREE.Vector4());
  const colors = (count: number) => Array.from({ length: count }, () => new THREE.Color());
  const uniforms = {
    uSize: { value: new THREE.Vector3() },
    uFront: { value: new THREE.Color() },
    uSun: { value: new THREE.Vector3() },
    uDay: { value: new THREE.Color() },
    uTints: { value: colors(5) },
    uBlock: { value: vectors(MOST_BLOCKS) },
    uHalf: { value: vectors(MOST_BLOCKS) },
    uPaint: { value: colors(MOST_BLOCKS) },
    uBulb: { value: vectors(MOST_BULBS) },
    uGlow: { value: vectors(MOST_BULBS) },
    uBlocks: { value: 0 },
    uBulbs: { value: 0 },
    uCount: { value: 1 },
    uSeed: { value: 1 },
  };
  const flat = { depthTest: false, depthWrite: false, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }" };
  const adding = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...flat, ...adding, uniforms, fragmentShader: RAYS }));
  const cloth = new THREE.Mesh(rays.geometry, new THREE.ShaderMaterial({ ...flat, uniforms: { uRaw: { value: raw.texture } }, fragmentShader: SOFTEN }));
  rays.frustumCulled = cloth.frustumCulled = false;
  const eye = new THREE.Camera();
  const kinds = ["box", "drum", "egg"];
  let shot = 0;
  /** Dessine dans une image cuite sans déranger ce que le moteur était en train de faire. */
  const into = (target: WebGLRenderTarget, work: () => void) => {
    const [before, clearing] = [renderer.getRenderTarget(), renderer.autoClear];
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    work();
    renderer.setRenderTarget(before);
    renderer.autoClear = clearing;
  };
  return {
    texture: soft.texture,
    shot: () => shot,
    start: ({ size, tints, front, fill, sun, blocks, bulbs }) => {
      uniforms.uSize.value.set(...size);
      uniforms.uFront.value.set(front).multiplyScalar(fill);
      uniforms.uSun.value.set(...(sun?.from ?? [0, 0, 1])).normalize();
      uniforms.uDay.value.set(sun?.tint ?? "#000000").multiplyScalar(sun?.power ?? 0);
      tints.forEach((tint, i) => uniforms.uTints.value[i]?.set(tint));
      blocks.slice(0, MOST_BLOCKS).forEach(({ kind, at, half, tint, owner = 0 }, i) => {
        uniforms.uBlock.value[i]?.set(...at, kinds.indexOf(kind));
        uniforms.uHalf.value[i]?.set(...half, owner);
        uniforms.uPaint.value[i]?.set(tint);
      });
      bulbs.slice(0, MOST_BULBS).forEach(({ at, radius, tint, power, owner = 0 }, i) => {
        const { r, g, b } = new THREE.Color(tint).multiplyScalar(power);
        uniforms.uBulb.value[i]?.set(...at, radius);
        uniforms.uGlow.value[i]?.set(r, g, b, owner);
      });
      uniforms.uBlocks.value = Math.min(blocks.length, MOST_BLOCKS);
      uniforms.uBulbs.value = Math.min(bulbs.length, MOST_BULBS);
      shot = 0;
      into(raw, () => {
        const alpha = renderer.getClearAlpha();
        renderer.setClearAlpha(0);
        renderer.clear();
        renderer.setClearAlpha(alpha);
      });
    },
    shoot: (count) => {
      uniforms.uCount.value = count;
      uniforms.uSeed.value = 1 + shot;
      shot += count;
      into(raw, () => renderer.render(rays, eye));
      into(soft, () => renderer.render(cloth, eye));
    },
  };
}
