"use client";

import "@fontsource/six-caps/index.css";
import "@fontsource-variable/albert-sans/index.css";
import { useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import type { BufferGeometry, IUniform, Mesh } from "three";
import { between, clamp, isLying, ramp, stepBack, useBeats } from "@/lib/sillage/pages/beats";
import { bar, carve, melt } from "@/lib/sillage/pages/carve";
import { circleSkirt, type Limb, type Pose } from "@/lib/sillage/pages/cloth";
import { pin } from "@/lib/sillage/pages/pins";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--lilac": "#cbbcec", "--ink": "#2a0f38", "--pale": "#ece5fb", "--mid": "#7559bd" } as CSSProperties;
const RIG: StudioOptions = {
  lens: 24,
  exposure: 1,
  tone: "neutral",
  walls: "#6f6386",
  lamps: [
    { size: [7, 3], at: [0, 6, 1.5], power: 3, soft: 0.5 },
    { size: [1.6, 8], at: [-6, 1.5, 3], power: 5, soft: 0.4 },
    { size: [1, 8], at: [6.5, 1.5, -2], power: 6, soft: 0.4 },
    { size: [2.4, 9], at: [3.5, 0, 6.5], power: -0.3, soft: 0.6 },
    { size: [9, 3], at: [0, -4, 5], power: 0.5, tint: "#cbbcec", soft: 0.8 },
  ],
};

/** Une étoffe : sa couleur, son aspect, et la façon dont elle tombe. */
interface Fabric {
  name: string;
  hue: string;
  note: string;
  stiff: number;
  air: number;
  /** Opacité, puis rugosité, métal, vernis, duvet, sens du fil, paillettes, grain. */
  look: readonly [number, number, number, number, number, number, number, number];
}
const FABRICS: readonly [Fabric, ...Fabric[]] = [
  { name: "Satin", hue: "#e0341a", note: "Souple et lourd\u00a0: il coule, et ses plis sont nombreux.", stiff: 0.34, air: 0.7, look: [1, 0.4, 0.5, 0, 0, 0.8, 0, 0] },
  { name: "Organza", hue: "#4316b0", note: "Raide et léger\u00a0: il se gonfle, et l’on voit au travers.", stiff: 0.75, air: 3.2, look: [0.36, 0.42, 0, 0, 0.2, 0.3, 0, 0] },
  { name: "Vinyle", hue: "#120a16", note: "Épais et lisse\u00a0: peu de plis, tous ronds.", stiff: 1, air: 0.5, look: [1, 0.2, 0, 1, 0, 0, 0, 0] },
  { name: "Laine", hue: "#66702c", note: "Dense et mate\u00a0: elle garde le mouvement plus longtemps.", stiff: 0.62, air: 0.35, look: [1, 1, 0, 0, 1, 0, 0, 1] },
  { name: "Paillettes", hue: "#d6cbea", note: "Chaque écaille est inclinée à sa façon\u00a0: elles s’allument à tour de rôle.", stiff: 0.45, air: 0.3, look: [1, 0.24, 1, 0, 0, 0, 1, 0] },
];

const WAIST = 1.045;
const WAIST_RADIUS = 0.1025;
const LENGTH = 0.8;
/** Hauteurs du corps qui porte la robe : hauteur, demi-largeur, demi-profondeur, avancée, et jusqu'où l'étoffe en fait le tour. */
const BUST = [
  [1.448, 0.053, 0.056, -0.005, 1.35],
  [1.36, 0.092, 0.076, 0.002, 0.78],
  [1.285, 0.132, 0.1, 0.012, 0.76],
  [1.215, 0.144, 0.114, 0.018, 1.42],
  [1.13, 0.128, 0.103, 0.008, 2.15],
  [1.045, 0.112, 0.092, 0, 3.1416],
] as const;
const [COLLAR, FRONT, BELT] = [5, 18, 5];

/** Les plans, un par section : tour de la caméra, hauteur, recul, point visé, décalage. */
const TOUR = [-0.18, -1.4, -0.32, 0, 0.5, 2.75];
const RISE = [0.03, 0.05, 0.14, Math.PI / 2, 0.08, 0.06];
const AWAY = [4.5, 4.4, 5, 5.4, 4.1, 4.6];
const LOOK = [0.77, 0.74, 0.7, WAIST, 0.74, 0.76];
const ASIDE = [0, 0.2, -0.2, 0.25, 0.2, -0.2];
/** Sur un téléphone couché, elle s'écarte davantage : le texte y prend plus de place. */
const CLOSE = [0, 0.21, -0.23, 0.25, 0.21, -0.25];
/** Sur un écran tenu droit, le texte passe dessous : la robe monte, et prend toujours la même part de la hauteur. */
const TALL_AWAY = [8.6, 10.2, 10.6, 10.8, 10.2, 10.6];
const TALL_RISE = [0.004, 0.27, 0.27, 0.28, 0.28, 0.31];

type Joint = [number, number, number];
/** Ce que la main fait sur l'image, lu par la scène. */
interface Hand {
  x: number;
  y: number;
}

/** Une courbe lisse par des repères réguliers. */
function glide(stops: readonly number[], at: number): number {
  const i = clamp(Math.floor(at), 0, stops.length - 2);
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => stops[clamp(i + k, 0, stops.length - 1)] ?? 0) as [number, number, number, number];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** Les mots écrits sur le patron, et leur place sur le disque, en mètres. */
const LABELS = [
  { text: "Droit fil", to: [0.05, 0.42] },
  { text: "Biais", to: [-0.36, -0.5] },
  { text: "Couture", to: [0.45, -0.075] },
  { text: `Ourlet\u00a0: ${((WAIST_RADIUS + LENGTH) * 2 * Math.PI).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} m`, to: [0.06, 0.62] },
] as const;

/** Un pas, de la pose du talon au retour en l'air : avancée, hauteur, et bascule de la pointe. */
function foot(phase: number): [number, number, number] {
  const p = phase - Math.floor(phase);
  if (p < 0.6) {
    const [heel, push] = [1 - ramp(0, 0.1, p), ramp(0.36, 0.6, p)];
    return [0.31 - (p / 0.6) * 0.62, 0.045 * heel, 0.32 * heel - 0.8 * push];
  }
  const q = (p - 0.6) / 0.4;
  return [-0.31 + 0.62 * ramp(0, 1, q), 0.075 * Math.sin(Math.PI * q) + 0.045 * ramp(0.7, 1, q), -0.8 + 1.12 * ramp(0.1, 0.9, q)];
}

/** Une bottine : pointe, cambrure, talon, et une tige ouverte. L'origine est sous l'avant du pied. */
function boot(THREE: Three): BufferGeometry {
  const front = bar([0, 0.034, -0.03, 0.033], [0, 0.03, 0.05], [0, 0.017, 0.108, 0.011], 24);
  const arch = bar([0, 0.036, -0.01, 0.034], [0, 0.07, -0.05], [0, 0.092, -0.125, 0.035], 24);
  const shaft = bar([0, 0.09, -0.13, 0.036], [0, 0.15, -0.132], [0, 0.25, -0.128, 0.041]);
  const inside = bar([0, 0.13, -0.131, 0.029], [0, 0.18, -0.131], [0, 0.27, -0.128, 0.036]);
  const heel = bar([0, -0.02, -0.146, 0.0125], [0, 0.03, -0.146], [0, 0.075, -0.142, 0.021]);
  return carve(
    THREE,
    (x, y, z) => {
      const foot = melt(melt(front(x * 0.86, y, z), arch(x, y, z), 0.03), shaft(x, y, z), 0.03);
      return Math.max(melt(foot, heel(x, y, z), 0.01), -y, y - 0.222, -inside(x, y, z));
    },
    [-0.06, -0.006, -0.19],
    [0.06, 0.232, 0.126],
    0.0042,
    0.006,
  );
}

const DRAPE = `
uniform highp sampler2D uCloth;
uniform ivec4 uSpan;
varying vec2 vFlat;
varying float vLevel;
varying vec3 vWarp;
vec4 pull4(float t) { float s = 1.0 - t; return vec4(s * s * s, 3.0 * t * t * t - 6.0 * t * t + 4.0, 3.0 * s * s * s - 6.0 * s * s + 4.0, t * t * t) / 6.0; }
vec4 lean4(float t) { float s = 1.0 - t; return vec4(-0.5 * s * s, 1.5 * t * t - 2.0 * t, -1.5 * s * s + 2.0 * s, 0.5 * t * t); }
vec3 knot(int c, int r) {
  c = uSpan.w == 1 ? (c + uSpan.z) % uSpan.z : clamp(c, 0, uSpan.z - 1);
  return texelFetch(uCloth, ivec2(c, uSpan.x + clamp(r, 0, uSpan.y - 1)), 0).xyz;
}
void drape(vec2 cell, out vec3 place, out vec3 across, out vec3 down) {
  ivec2 base = ivec2(floor(cell));
  vec2 t = cell - vec2(base);
  vec4 wx = pull4(t.x), wy = pull4(t.y), dx = lean4(t.x), dy = lean4(t.y);
  place = across = down = vec3(0.0);
  for (int j = 0; j < 4; j++) {
    vec3 row = vec3(0.0), lean = vec3(0.0);
    for (int i = 0; i < 4; i++) { vec3 k = knot(base.x + i - 1, base.y + j - 1); row += k * wx[i]; lean += k * dx[i]; }
    place += row * wy[j]; across += lean * wy[j]; down += row * dy[j];
  }
}`;

function runway({ THREE, scene, camera }: Stage) {
  const [columns, rows] = innerWidth < 700 ? [72, 34] : [96, 43];
  const skirt = circleSkirt({ columns, rows, waist: WAIST_RADIUS, length: LENGTH });
  const upper = COLLAR + FRONT + BELT;
  const sheet = new Float32Array(columns * (upper + rows) * 4);
  const cloth = new THREE.DataTexture(sheet, columns, upper + rows, THREE.RGBAFormat, THREE.FloatType);

  const shades: Record<string, IUniform> = {
    uCloth: { value: cloth },
    uFrom: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
    uTo: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
    uFront: { value: 0 },
    uChalk: { value: 0 },
  };
  const group = new THREE.Group();
  scene.add(group);

  const [solid, sheer]: [Mesh[], Mesh[]] = [[], []];
  /** Un morceau de la robe : ses rangs dans la feuille de points, et s'il se referme sur lui-même. Renvoie de quoi l'effacer. */
  function piece(first: number, count: number, closed: boolean, level: readonly [number, number], kind: number): IUniform<number> {
    const fine = 3;
    const [across, down] = [(closed ? columns : columns - 1) * fine, (count - 1) * fine];
    const spots: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) spots.push(i / fine, j / fine, 0);
    for (let j = 0; j < down; j++) {
      for (let i = 0; i < across; i++) {
        const a = j * (across + 1) + i;
        index.push(a, a + across + 1, a + 1, a + 1, a + across + 1, a + across + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
    // Des normales vides : sans elles, Three.js passerait en facettes. Les vraies se calculent dans le shader.
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(spots.length), 3));
    geometry.setIndex(index);
    const seen = { value: 1 };
    const own: Record<string, IUniform> = { uSpan: { value: new THREE.Vector4(first, count, columns, closed ? 1 : 0) }, uLevel: { value: new THREE.Vector2(...level) }, uSeen: seen };
    const dark = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    dark.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shades, own);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${DRAPE}`)
        .replace("#include <begin_vertex>", "vec3 transformed, across, down;\ndrape(position.xy, transformed, across, down);\nvFlat = vec2(0.0); vLevel = 0.0; vWarp = vec3(0.0);");
    };
    // Deux passes : ce qui est opaque se cache derrière soi, ce qui est voilé se superpose. Une étoffe qui change est un peu des deux.
    for (const veiled of [false, true]) {
      const material = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: !veiled, anisotropy: 0.5, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 1, sheenRoughness: 0.42 });
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, shades, own);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>\n#define KIND ${kind}\nuniform vec2 uLevel;\n${DRAPE}`)
          .replace(
            "#include <beginnormal_vertex>",
            `vec3 place, across, down;
            drape(position.xy, place, across, down);
            vec3 objectNormal = normalize(cross(down, across));
            float way = position.y / float(uSpan.y - 1);
            vLevel = mix(uLevel.x, uLevel.y, way);
            #if KIND == 1
              float turn = position.x / float(uSpan.z) * 6.2831853;
              vFlat = vec2(sin(turn), cos(turn)) * (${WAIST_RADIUS.toFixed(4)} + way * ${LENGTH.toFixed(3)});
              // Le fil de chaîne court tout droit dans le disque : une fois la jupe pendue, il tourne autour d'elle.
              vWarp = normalMatrix * (cos(turn) * normalize(down) - sin(turn) * normalize(across));
            #else
              vFlat = vec2(position.x / float(uSpan.z) * 0.64, -vLevel * 1.4);
              vWarp = normalMatrix * down;
            #endif`,
          )
          .replace("#include <begin_vertex>", "vec3 transformed = place;");
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            #define KIND ${kind}
            uniform vec4 uFrom[3], uTo[3];
            uniform float uFront, uChalk, uSeen;
            varying vec2 vFlat;
            varying float vLevel;
            varying vec3 vWarp;
            vec3 roll3(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
            float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(roll3(i).x, roll3(i + vec2(1, 0)).x, f.x), mix(roll3(i + vec2(0, 1)).x, roll3(i + vec2(1, 1)).x, f.x), f.y); }
            float thread(float away, float wide) { float w = fwidth(away); return 1.0 - smoothstep(wide - w, wide + w, abs(away)); }`,
          )
          .replace(
            "#include <color_fragment>",
            `// L'étoffe change rang par rang, de l'ourlet au col.
            float changed = smoothstep(-0.012, 0.012, vLevel - uFront + 0.01 * soft(vFlat * 60.0));
            vec4 hue = mix(uFrom[0], uTo[0], step(0.5, changed)), look = mix(uFrom[1], uTo[1], changed), more = mix(uFrom[2], uTo[2], changed);
            if (hue.a ${veiled ? ">" : "<"} 0.99) discard;
            diffuseColor.rgb = hue.rgb * (gl_FrontFacing ? 1.0 : 0.62);
            // Paillettes : des écailles en quinconce, chacune un peu de travers.
            vec2 cell = vFlat / 0.0125;
            cell.x += 0.5 * mod(floor(cell.y), 2.0);
            vec3 chance = roll3(floor(cell) + 40.0);
            vec2 inside = fract(cell) - 0.5;
            float scale = more.y * smoothstep(0.02, 0.0, fwidth(cell.x) * 0.02);
            diffuseColor.rgb *= mix(1.0, 0.55 + 0.45 * smoothstep(0.52, 0.4, length(inside)), scale);
            float felt = more.z * (soft(vFlat * 900.0) * 0.6 + soft(vFlat * 320.0) * 0.4);
            diffuseColor.rgb *= 1.0 - 0.22 * felt;`,
          )
          .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nvec3 warp = normalize(vWarp - normal * dot(vWarp, normal));\ntbn = mat3(warp, cross(normal, warp), normal);")
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor = look.x;")
          .replace("#include <metalnessmap_fragment>", "float metalnessFactor = look.y;")
          .replace(
            "#include <normal_fragment_maps>",
            `normal = normalize(normal + (tbn[0] * (chance.x - 0.5) + tbn[1] * (chance.y - 0.5)) * 0.62 * more.y);
            normal = normalize(normal + (tbn[0] * (soft(vFlat * 700.0) - 0.5) + tbn[1] * (soft(vFlat.yx * 700.0) - 0.5)) * 0.35 * more.z);`,
          )
          .replace(
            "#include <lights_physical_fragment>",
            `#include <lights_physical_fragment>
            material.clearcoat = look.z;
            material.sheenColor = (hue.rgb * 0.7 + 0.12) * look.w;
            material.anisotropy = more.x;
            material.alphaT = mix(pow2(material.roughness), 1.0, pow2(material.anisotropy));`,
          )
          .replace(
            "#include <opaque_fragment>",
            `// Un voile est plus dense vu de biais : le regard y croise davantage de fils.
            diffuseColor.a = hue.a > 0.99 ? 1.0 : 1.0 - pow(1.0 - hue.a, 1.0 / max(0.12, abs(dot(normal, normalize(vViewPosition)))));
            #if KIND == 1
              float reach = length(vFlat);
              float chalk = 0.0;
              if (uChalk > 0.0) {
                float edge = ${(WAIST_RADIUS + LENGTH).toFixed(4)};
                float turn = atan(vFlat.x, vFlat.y);
                // L'armure de la toile : un fil sur deux passe dessus.
                vec2 loom = vFlat / 0.04, knot = floor(loom), slip = (fract(loom) - 0.5) * 0.04;
                bool over = mod(knot.x + knot.y, 2.0) < 1.0;
                vec2 lie = over ? slip : slip.yx;
                float w = fwidth(vFlat.x) + fwidth(vFlat.y);
                chalk = 0.34 * (1.0 - smoothstep(0.0, w, abs(lie.x))) * (1.0 - smoothstep(0.013, 0.013 + w, abs(lie.y)));
                chalk = max(chalk, thread(reach - edge + 0.028, 0.0016) * step(0.4, fract(turn * 28.0)));
                chalk = max(chalk, thread(vFlat.y, 0.0014));
                vec2 slant = vec2(vFlat.x + vFlat.y, vFlat.x - vFlat.y) * 0.70710678;
                chalk = max(chalk, thread(slant.y, 0.0016) * step(0.0, -slant.x) * step(0.35, fract(slant.x * 26.0)));
                float shaft = step(0.2, vFlat.y) * step(vFlat.y, 0.8);
                float barb = max(thread(abs(vFlat.x) - (0.8 - vFlat.y) * 0.5, 0.0022) * step(0.755, vFlat.y) * step(vFlat.y, 0.8), thread(abs(vFlat.x) - (vFlat.y - 0.2) * 0.5, 0.0022) * step(vFlat.y, 0.245) * step(0.2, vFlat.y));
                chalk = max(chalk, max(thread(vFlat.x, 0.0022) * shaft, barb));
                chalk *= smoothstep(0.0, 0.06, uChalk * 1.05 - reach);
              }
              outgoingLight = mix(outgoingLight, vec3(1.0), chalk);
              diffuseColor.a = max(diffuseColor.a, chalk);
            #endif
            diffuseColor.a *= uSeen;
            #include <opaque_fragment>`,
          );
      };
      material.customProgramCacheKey = () => `robe-${kind}-${veiled}`;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.customDepthMaterial = dark;
      mesh.renderOrder = veiled ? 1 : 0;
      group.add(mesh);
      (veiled ? sheer : solid).push(mesh);
    }
    return seen;
  }
  const worn = [piece(0, COLLAR, true, [0, 0.03], 0), piece(COLLAR, FRONT, false, [0.03, 0.33], 0), piece(COLLAR + FRONT, BELT, true, [0.32, 0.35], 0)];
  piece(upper, rows, true, [0.35, 1], 1);

  const polish = new THREE.MeshPhysicalMaterial({ color: "#170a1d", roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const last = boot(THREE);
  const boots = [1, -1].map((side) => {
    const shoe = new THREE.Mesh(last, polish);
    shoe.scale.x = side;
    shoe.castShadow = shoe.receiveShadow = true;
    group.add(shoe);
    return shoe;
  });

  const key = new THREE.DirectionalLight("#fff4ea", 2.6);
  key.position.set(-2.4, 4.4, 3);
  key.target.position.set(0, 0.7, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0016;
  key.shadow.normalBias = 0.022;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 9 });
  const rim = new THREE.DirectionalLight("#e8dcff", 2.4);
  rim.position.set(3, 2.4, -3.4);
  scene.add(key, key.target, rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#2a0f38", opacity: 0.42 }));
  floor.receiveShadow = true;
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uStep: { value: 0 }, uInk: { value: new THREE.Color("#2a0f38") }, uLight: { value: new THREE.Color("#f4eeff") } },
      vertexShader: "varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vAt; uniform float uStep; uniform vec3 uInk, uLight;
      float stripe(float away, float wide) { float w = fwidth(away); return (1.0 - smoothstep(wide - w, wide + w, abs(away))) * min(1.0, wide / w + 0.35); }
      void main() {
        float far = smoothstep(3.4, 1.3, length(vAt.xz));
        float lane = smoothstep(0.0, fwidth(vAt.x) + 0.002, 0.95 - abs(vAt.x));
        float seams = stripe(abs(vAt.x) - 0.95, 0.004);
        seams = max(seams, lane * stripe((fract((vAt.z + uStep) / 1.3) - 0.5) * 1.3, 0.005));
        float pool = lane * 0.34 + 0.2 * smoothstep(2.6, 0.2, length(vAt.xz));
        // Un grain d'un demi-niveau, pour que le dégradé ne fasse pas de marches.
        float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 90.0;
        gl_FragColor = vec4(mix(uLight, uInk, seams), clamp(far * (max(pool, seams * 0.24) + grain), 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  path.position.y = -0.002;
  path.renderOrder = -2;
  floor.renderOrder = -1;
  scene.add(path, floor);

  const shown = { from: 0, to: 0 };
  const dress = (set: { value: { set: (x: number, y: number, z: number, w: number) => void }[] }, { hue, look }: Fabric) => {
    const tint = new THREE.Color(hue);
    set.value[0]?.set(tint.r, tint.g, tint.b, look[0]);
    set.value[1]?.set(look[1], look[2], look[3], look[4]);
    set.value[2]?.set(look[5], look[6], look[7], 0);
  };
  dress(shades.uFrom as never, FABRICS[0]);
  dress(shades.uTo as never, FABRICS[0]);

  const [walk, spin] = [{ phase: 0, speed: 0, gait: 0 }, { turn: 0, speed: 0 }];
  let [breeze, past, front, settled] = [0, 0, 1, false];
  const eye = new THREE.Vector3();
  const ray = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const spot = new THREE.Vector3();
  let held = 0;

  return ({ width, height, aspect, delta, at, pointer, still }: Shot, { fabric, turns, pulling, hand, labels, touch }: Input): boolean => {
    const wide = ramp(0.95, 1.25, aspect);
    const step = Math.min(delta, 0.05);

    // La marche suit le défilement, au pas le plus vif qu'un corps puisse tenir.
    let goal = still ? 0 : 3 * clamp(at) + 1.3 * clamp((at - 1) / 0.5) + 3 * clamp(at - 4);
    if (Math.abs(goal - walk.phase) > 1.6) walk.phase += Math.trunc(goal - walk.phase - Math.sign(goal - walk.phase));
    const pace = clamp((goal - walk.phase) * 5, -1.1, 1.1);
    walk.speed += (pace - walk.speed) * (1 - Math.exp(-step * 7));
    walk.phase += walk.speed * step;
    walk.gait += (clamp(Math.abs(walk.speed) / 0.45) - walk.gait) * (1 - Math.exp(-step * 6));
    const gait = walk.gait < 0.002 ? 0 : walk.gait;

    // Le tour aussi : la vitesse est celle d'un pivot sur la pointe, et la jupe fait le reste.
    goal = still ? 0 : Math.PI * 2 * (2 * ramp(1.5, 1.98, at) + 2 * ramp(2.3, 2.95, at) + ramp(3.05, 3.6, at) + turns);
    if (Math.abs(goal - spin.turn) > Math.PI * 4.2) spin.turn += Math.PI * 2 * Math.trunc((goal - spin.turn) / (Math.PI * 2) - Math.sign(goal - spin.turn));
    const rush = clamp((goal - spin.turn) * 3.2, -8, 8);
    spin.speed += (rush - spin.speed) * (1 - Math.exp(-step * 4.5));
    spin.turn += spin.speed * step;
    const tip = clamp(Math.abs(spin.speed) / 7);
    const flat = ramp(2.45, 2.9, at) * (1 - ramp(3.08, 3.3, at));

    const [cos, sin] = [Math.cos(spin.turn), Math.sin(spin.turn)];
    const round = Math.PI * 2 * walk.phase;
    const loose = (1 - gait) * (1 - flat);
    const hip = { x: gait * 0.022 * Math.sin(round + 0.6), y: tip * 0.03 * (1 - flat) - gait * (0.022 + 0.011 * Math.cos(round * 2)), yaw: -gait * 0.15 * Math.cos(round) + loose * 0.05, roll: gait * 0.055 * Math.sin(round) + loose * 0.02 };
    /** Du corps au plateau : le bassin roule et pivote, les épaules lui répondent, et le tout tourne. */
    const place = (x: number, y: number, z: number): Joint => {
      const up = ramp(1, 1.36, y);
      const yaw = hip.yaw * (1 - 1.7 * up);
      const [px, py] = [x - (y - 1) * hip.roll * (1 - 1.5 * up) + hip.x, y + x * hip.roll * (1 - 1.6 * up) + hip.y];
      const [qx, qz] = [px * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - px * Math.sin(yaw)];
      return [qx * cos + qz * sin, py, qz * cos - qx * sin];
    };
    const spun = ([x, y, z]: Joint): Joint => [x * cos + z * sin, y, z * cos - x * sin];

    // Les jambes : la hanche et la cheville sont connues, le genou s'en déduit.
    const limbs: Limb[] = [{ from: place(-0.062, 0.89, -0.014), to: place(0.062, 0.89, -0.014), radius: [0.106, 0.106] }];
    [1, -1].forEach((side, i) => {
      const [z, y, pitch] = foot(walk.phase + i * 0.5);
      const rest = side > 0 ? 0.045 : -0.055;
      const ball: Joint = [side * (0.075 - 0.045 * gait), y * gait, 0.07 + z * gait + rest * (1 - gait)];
      const bend = pitch * gait - tip * 0.42 * (1 - gait);
      const [heelY, heelZ] = [0.12 * Math.cos(bend) + 0.13 * Math.sin(-bend), 0.12 * Math.sin(bend) * -1 - 0.13 * Math.cos(bend)];
      const ankle: Joint = [ball[0], ball[1] + heelY, ball[2] + heelZ];
      const top: Joint = [side * 0.082 + hip.x, 0.925 + hip.y + side * hip.roll * 0.08, -side * Math.sin(hip.yaw) * 0.08];
      const [dx, dy, dz] = [ankle[0] - top[0], ankle[1] - top[1], ankle[2] - top[2]];
      const long = Math.min(0.858, Math.hypot(dx, dy, dz));
      const out = Math.sqrt(Math.max(0, 0.43 ** 2 - (long / 2) ** 2));
      const lean = Math.hypot(dy, dz) || 1;
      const knee: Joint = [top[0] + dx / 2, top[1] + dy / 2 - (dz / lean) * out * Math.sign(-dy || 1) * 0, top[2] + dz / 2 + (-dy / lean) * out];
      limbs.push({ from: spun(top), to: spun(knee), radius: [0.082, 0.056] }, { from: spun(knee), to: spun(ankle), radius: [0.055, 0.036] });
      const shoe = boots[i];
      if (!shoe) return;
      shoe.position.set(...spun(ball));
      shoe.rotation.set(-bend, spin.turn + side * 0.09 * (1 - gait), 0, "YXZ");
    });

    // Le buste, point par point.
    const write = (row: number, column: number, [x, y, z]: Joint) => sheet.set([x, y, z], (row * columns + column) * 4);
    for (let c = 0; c < columns; c++) {
      const a = (c / columns) * Math.PI * 2;
      for (let r = 0; r < COLLAR; r++) {
        const t = r / (COLLAR - 1);
        write(r, c, place(Math.sin(a) * (0.054 + 0.004 * t), 1.474 - 0.046 * t, Math.cos(a) * (0.056 + 0.005 * t) - 0.006 + 0.003 * t));
      }
      const u = (c / (columns - 1)) * 2 - 1;
      for (let r = 0; r < FRONT; r++) {
        const k = (r / (FRONT - 1)) * (BUST.length - 1);
        const [y, w, d, z, span] = [0, 1, 2, 3, 4].map((i) => glide(BUST.map((row) => row[i] ?? 0), k)) as [number, number, number, number, number];
        const b = u * span;
        const chest = 0.024 * Math.exp(-(((y - 1.222) / 0.05) ** 2)) * (Math.exp(-(((b - 0.62) / 0.36) ** 2)) + Math.exp(-(((b + 0.62) / 0.36) ** 2)));
        write(COLLAR + r, c, place(Math.sin(b) * (w + chest * 0.5), y, z + Math.cos(b) * (d + chest)));
      }
      for (let r = 0; r < BELT; r++) {
        const t = r / (BELT - 1);
        write(COLLAR + FRONT + r, c, place(Math.sin(a) * (0.1165 + 0.002 * t), 1.068 - 0.04 * t, Math.cos(a) * (0.0965 + 0.002 * t)));
      }
    }

    // L'air : celui de la marche, et celui que la main déplace.
    breeze += ((still ? 0 : (pointer.x - past) / Math.max(step, 0.004)) - breeze) * (1 - Math.exp(-step * 8));
    past = pointer.x;
    const tour = between(TOUR, at);
    const wind = spun([0, 0, -walk.speed * 1.1]);
    wind[0] += Math.cos(tour) * breeze * 0.8;
    wind[2] -= Math.sin(tour) * breeze * 0.8;
    const { stiff, air } = FABRICS[fabric] ?? FABRICS[0];
    // La taille est ovale, et la jupe est taillée ronde : elle le redevient sur la table.
    const pose: Pose = { waist: (a) => place(Math.sin(a) * (0.112 + (WAIST_RADIUS - 0.112) * flat), WAIST, Math.cos(a) * (0.092 + (WAIST_RADIUS - 0.092) * flat)), limbs, wind, flat, turn: spin.turn };
    let restless = 1;
    if (still && flat > 0.5) skirt.lay(pose);
    else if (still || !settled) {
      for (let i = 0; i < (settled ? 24 : 110); i++) restless = skirt.step(1 / 60, pose, { stiff, air });
      settled = true;
    } else restless = skirt.step(delta, pose, { stiff, air });

    // Le plan.
    const rise = between(RISE, at);
    const lying = isLying(width, height);
    const near = Math.max(3.1, between(TALL_AWAY, at) * Math.min(aspect, 1));
    const away = near + (between(AWAY, at) * stepBack(aspect, lying) - near) * wide;
    camera.rotation.set(-rise + (still ? 0 : pointer.y * 0.012), tour + (still ? 0 : pointer.x * 0.05), 0, "YXZ");
    ahead.set(0, 0, -1).applyEuler(camera.rotation);
    camera.position.set(0, between(LOOK, at), 0).addScaledVector(ahead, -away);
    reframe(camera, between(lying ? CLOSE : ASIDE, at) * wide, (1 - wide) * between(TALL_RISE, at));
    camera.updateMatrixWorld();

    // La main : elle prend le point visé, et le tire dans le plan de l'image.
    const grabbed = hand.current;
    if (grabbed) {
      eye.copy(camera.position);
      ray.set(grabbed.x, grabbed.y, 0.5).unproject(camera).sub(eye).normalize();
      const over = held > 0 ? -1 : skirt.find([eye.x, eye.y, eye.z], [ray.x, ray.y, ray.z]);
      if (pulling && held === 0 && over >= 0) {
        skirt.grip(over);
        held = spot.set(skirt.at[over * 3] ?? 0, skirt.at[over * 3 + 1] ?? 0, skirt.at[over * 3 + 2] ?? 0).sub(eye).dot(ahead);
      }
      if (held > 0 && pulling) {
        spot.copy(ray).multiplyScalar(held / ray.dot(ahead)).add(eye);
        spot.y -= WAIST;
        spot.clampLength(0, LENGTH * 0.94);
        spot.y = Math.max(0.05, spot.y + WAIST);
        skirt.carry([spot.x, spot.y, spot.z]);
      } else if (held > 0) {
        skirt.drop();
        held = 0;
      }
      if (touch.current) touch.current.style.cursor = held > 0 ? "grabbing" : over >= 0 ? "grab" : "";
    }
    // Chaque point se dessine à mi-chemin de ses voisins : les plis plus fins que le calcul ne se voient pas.
    for (let row = 0; row < rows; row++) {
      for (let c = 0; c < columns; c++) {
        const [here, left, right] = [(row * columns + c) * 3, (row * columns + ((c + columns - 1) % columns)) * 3, (row * columns + ((c + 1) % columns)) * 3];
        const to = ((upper + row) * columns + c) * 4;
        for (let k = 0; k < 3; k++) sheet[to + k] = ((skirt.at[here + k] as number) * 2 + (skirt.at[left + k] as number) + (skirt.at[right + k] as number)) / 4;
      }
    }
    cloth.needsUpdate = true;

    // Le changement d'étoffe.
    if (fabric !== shown.to && front >= 1) {
      Object.assign(shown, { from: shown.to, to: fabric });
      front = still ? 1 : 0;
      dress(shades.uFrom as never, FABRICS[shown.from] ?? FABRICS[0]);
      dress(shades.uTo as never, FABRICS[fabric] ?? FABRICS[0]);
    }
    front = Math.min(1, front + step / 1.1);
    if (shades.uFront) shades.uFront.value = 1.06 - 1.12 * ramp(0, 1, front);
    const [veil, before] = [(FABRICS[shown.to] ?? FABRICS[0]).look[0], (FABRICS[shown.from] ?? FABRICS[0]).look[0]];
    key.shadow.intensity = before + (veil - before) * front;
    // Le haut de la robe s'efface quand la jupe est à plat, et son ombre avec.
    const top = 1 - ramp(0.3, 0.8, flat);
    for (const seen of worn) seen.value = top;
    solid.forEach((mesh, i) => (mesh.visible = (veil > 0.99 || (front < 1 && before > 0.99)) && (i === worn.length || top > 0.02)));
    sheer.forEach((mesh, i) => (mesh.visible = (veil < 0.99 || (front < 1 && before < 0.99)) && (i === worn.length || top > 0.02)));
    const chalk = still ? flat : ramp(2.8, 2.98, at) * (1 - ramp(3.03, 3.12, at));
    if (shades.uChalk) shades.uChalk.value = chalk;
    boots.forEach((shoe) => (shoe.visible = flat < 0.6));
    const seams = path.material.uniforms.uStep;
    if (seams) seams.value = walk.phase * 1.03;

    LABELS.forEach(({ to }, i) => {
      const [x, z] = to;
      pin(labels.current?.[i], spot.set(x * cos + z * sin, WAIST, z * cos - x * sin), camera, ramp(0.75, 1, chalk));
    });
    return restless > 0.012 || front < 1 || held > 0 || gait > 0.01 || Math.abs(spin.speed) > 0.02 || Math.abs(breeze) > 0.02;
  };
}

interface Input {
  fabric: number;
  turns: number;
  pulling: boolean;
  hand: RefObject<Hand | null>;
  labels: RefObject<(HTMLElement | null)[]>;
  touch: RefObject<HTMLElement | null>;
}

const TITLE = "max-w-[3.6em] font-[Six_Caps] text-[clamp(4.5rem,min(23.5svh,13vw),16rem)] leading-[1.05] portrait:text-[min(13svh,24vw)] [@media(max-height:30rem)]:landscape:max-w-[min(6em,46vw)] [@media(max-height:30rem)]:landscape:text-[17svh] font-normal";
const PINNED = "sticky top-0 flex h-svh flex-col justify-end px-5 pb-[clamp(1.25rem,calc(100svh-34rem),6rem)] landscape:justify-center landscape:px-10 landscape:pb-[8svh]";
const FOCUS = "outline-offset-4 focus-visible:outline-2 focus-visible:outline-(--ink)";

export function DigitalFashion() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const touch = useRef<HTMLDivElement>(null);
  const hand = useRef<Hand | null>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const [fabric, setFabric] = useState(0);
  const [turns, setTurns] = useState(0);
  const [pulling, setPulling] = useState(false);
  const [booked, setBooked] = useState(false);
  const { read } = useBeats(root);
  const status = useStudio(stage, { ...RIG, read }, runway, { fabric, turns, pulling, hand, labels, touch });
  const chosen = FABRICS[fabric] ?? FABRICS[0];

  const follow = (e: PointerEvent<HTMLElement>, down?: boolean) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    hand.current = { x: ((e.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((e.clientY - box.top) / box.height) * 2 };
    // L'état réveille une scène endormie ; la position, elle, se lit à chaque image.
    if (down !== undefined) setPulling(down);
  };

  return (
    <div ref={root} style={PALETTE} className="relative isolate bg-(--lilac) font-['Albert_Sans_Variable',sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--pale)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div className="pointer-events-none sticky top-0 z-10 h-lvh overflow-clip">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "opacity-100" : "opacity-0"}`} />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-svh text-[0.9375rem] font-semibold text-(--pale)">
            {LABELS.map(({ text }, i) => (
              <span key={text} ref={(el) => void (labels.current[i] = el)} className="absolute bg-(--ink) px-2 py-0.5 whitespace-nowrap opacity-0">
                {text}
              </span>
            ))}
          </div>
        </div>

        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 sm:px-10">
          <a href="#show" className={`font-[Six_Caps] text-[3rem] leading-none ${FOCUS}`}>
            Biais
          </a>
          <nav className="flex gap-6 text-[0.9375rem] font-medium sm:gap-8">
            <a href="#pattern" className={`inline-flex min-h-11 items-center ${FOCUS}`}>
              Patron
            </a>
            <a href="#fabrics" className={`inline-flex min-h-11 items-center ${FOCUS}`}>
              Étoffes
            </a>
            <a href="#book" className={`inline-flex min-h-11 items-center ${FOCUS}`}>
              Réserver
            </a>
          </nav>
        </header>

        <main className="relative -mt-[100lvh]">
          <section data-beat id="show" className="relative min-h-svh">
            <h1 className="absolute inset-x-0 top-0 flex h-svh justify-center gap-[0.14em] pt-[5.25rem] font-[Six_Caps] text-[34vw] leading-none font-normal whitespace-nowrap landscape:items-center landscape:justify-between landscape:px-10 landscape:pt-0 landscape:text-[min(calc(92svh-8rem),32vw)] [@media(max-height:30rem)]:landscape:pb-10 [@media(max-height:30rem)]:landscape:text-[min(calc(92svh-9.5rem),24vw)] [@media(min-height:30rem)]:landscape:items-end [@media(min-height:30rem)]:landscape:pb-[13.5rem] [@media(min-height:30rem)]:landscape:text-[min(calc((100svh-20.5rem)*1.19),32vw)]">
              <span>Faites</span> <span>défiler</span>
            </h1>
            <div className="sticky top-0 z-20 flex h-svh flex-col justify-end px-5 pb-[clamp(1.25rem,calc(100svh-34rem),6rem)] landscape:px-10 [@media(max-height:30rem)]:pb-4">
              <p className="max-w-[34ch] text-[1.0625rem] leading-snug font-medium [@media(max-height:30rem)]:landscape:max-w-[min(34ch,34vw)] [@media(max-height:30rem)]:landscape:text-[0.9375rem] [@media(min-height:30rem)]:landscape:max-w-[25ch]">Cette robe n’existe qu’à l’écran, et il n’y a personne dedans. Elle avance quand vous faites défiler, et s’arrête quand vous lisez.</p>
            </div>
          </section>

          <section data-beat className="relative z-20 min-h-[190svh]">
            <div className={PINNED}>
              <h2 className={TITLE}>La jupe arrive toujours après</h2>
              <p className="mt-4 max-w-[36ch] max-lg:landscape:max-w-[min(36ch,42vw)] text-[1.0625rem] leading-snug font-medium">Les jambes poussent, l’étoffe suit, et l’air la retient. Aucun pli n’est dessiné&nbsp;: des milliers de points tirent les uns sur les autres.</p>
            </div>
          </section>

          <section data-beat className="relative z-20 min-h-[200svh]">
            <div className={`landscape:items-end ${PINNED}`}>
              <div>
                <h2 className={TITLE}>Au bout, elle tourne</h2>
                <p className="mt-4 max-w-[34ch] text-[1.0625rem] leading-snug font-medium">La jupe s’ouvre avec l’élan, puis s’enroule autour des jambes quand il retombe.</p>
                <button type="button" onClick={() => setTurns((n) => n + 1)} className={`mt-5 h-12 cursor-pointer rounded-full bg-(--ink) px-6 font-semibold text-(--pale) transition-transform duration-150 active:scale-[0.97] ${FOCUS}`}>
                  Encore un tour
                </button>
              </div>
            </div>
          </section>

          <section data-beat id="pattern" className="relative z-20 min-h-[210svh]">
            <div className={PINNED}>
              <h2 className={TITLE}>Vue de haut, c’est son patron</h2>
              <p className="mt-4 max-w-[34ch] max-lg:landscape:max-w-[min(34ch,42vw)] text-[1.0625rem] leading-snug font-medium">Un disque, un trou pour la taille, deux coutures. La diagonale du tissu cède plus que ses fils&nbsp;: c’est le biais, et la maison lui doit son nom.</p>
            </div>
          </section>

          <section data-beat id="fabrics" className="relative z-20 min-h-[190svh]">
            <div
              ref={touch}
              onPointerDown={(e) => {
                if ((e.target as Element).closest("fieldset")) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                follow(e, true);
              }}
              onPointerMove={(e) => follow(e)}
              onPointerUp={(e) => follow(e, false)}
              onPointerCancel={(e) => follow(e, false)}
              onPointerLeave={(e) => follow(e, false)}
              className={`touch-pan-y select-none ${PINNED}`}
            >
              <h2 className="max-w-[30ch] text-[1.375rem] leading-tight font-semibold">Une seule coupe, cinq façons de tomber. Tirez sur la jupe.</h2>
              <fieldset className="mt-3 flex w-fit flex-wrap gap-x-[0.24em] font-[Six_Caps] text-[min(9.5svh,17vw)] leading-[0.94] landscape:mt-4 landscape:flex-col landscape:text-[clamp(1.75rem,calc(19svh-2rem),11rem)]">
                <legend className="sr-only">Étoffe de la robe</legend>
                {FABRICS.map(({ name }, i) => (
                  <label key={name} className="w-fit cursor-pointer text-(--mid) transition-colors duration-200 hover:text-(--ink)/70 has-checked:text-(--ink) has-focus-visible:outline-2 has-focus-visible:outline-(--ink)">
                    <input type="radio" name="fabric" value={name} checked={fabric === i} onChange={() => setFabric(i)} className="sr-only" />
                    {name}
                  </label>
                ))}
              </fieldset>
              <p aria-live="polite" className="mt-4 min-h-[2lh] max-w-[34ch] text-[1.0625rem] leading-snug font-medium">
                {chosen.note}
              </p>
            </div>
          </section>

          <section data-beat id="book" className="relative z-20 min-h-[130svh]">
            <div className={`landscape:items-end ${PINNED}`}>
              <div>
                <h2 className={TITLE}>Un fichier, pas un colis</h2>
                <p className="mt-4 max-w-[34ch] text-[1.0625rem] leading-snug font-medium">Quarante exemplaires signés. Nous posons la robe sur votre photo, votre film ou votre personnage.</p>
                <button type="button" aria-pressed={booked} onClick={() => setBooked((on) => !on)} className={`mt-5 h-12 cursor-pointer rounded-full bg-(--ink) px-6 font-semibold text-(--pale) transition-transform duration-150 active:scale-[0.97] ${FOCUS}`}>
                  {booked ? "Robe réservée" : "Réserver la robe, 180 €"}
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
      <footer className="bg-(--ink) px-5 py-8 text-[0.9375rem] font-medium text-(--pale) sm:px-10">Page de démonstration. La maison, la robe et son prix sont inventés.</footer>
    </div>
  );
}
