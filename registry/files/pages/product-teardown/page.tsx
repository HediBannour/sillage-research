"use client";

import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import { useRef, useState, type CSSProperties, type RefObject } from "react";
import type { Group, Mesh, Plane } from "three";
import { along, between, isLying, fitBand, ramp, stepBack, useBeats, useFreeBands, type FreeBand } from "@/lib/sillage/pages/beats";
import { outline, slab } from "@/lib/sillage/pages/forms";
import { pin } from "@/lib/sillage/pages/pins";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--grey": "#737373", "--white": "#ffffff", "--black": "#141516", "--yellow": "#e7c71f" } as CSSProperties;
const RIG: StudioOptions = {
  lens: 18,
  exposure: 1,
  tone: "neutral",
  walls: "#4b4d50",
  lamps: [
    { size: [8, 3.4], at: [-1, 7, 2.4], power: 7, soft: 0.35 },
    { size: [1.5, 6], at: [-8, 1.2, 2.6], power: 11, soft: 0.25 },
    { size: [1.2, 8], at: [7.5, 0, 3.4], power: 7, soft: 0.4 },
    { size: [9, 1.2], at: [0, 1.6, -8], power: 5, soft: 0.6 },
    { size: [9, 5], at: [0, -7, 3], power: 0.9, soft: 1 },
    { size: [5, 7], at: [-6, 1, 7], power: 1.3, soft: 0.9 },
    { size: [16, 12], at: [0, 0, 11], power: 0.9, soft: 1 },
  ],
};

/**
 * La formule optique, en millimètres : rayon de courbure, distance jusqu'à la surface suivante, indice de ce qui suit, demi-hauteur utile.
 * Un double Gauss de 75 mm, six lentilles en quatre groupes. Calculée pour cette page : à pleine ouverture, un point y fait moins d'un centième de millimètre.
 */
const SURFACES = [
  { r: 44.466, gap: 5.225, n: 1.713, h: 24 },
  { r: 123.479, gap: 1.763, n: 1, h: 24 },
  { r: 26.085, gap: 8.157, n: 1.713, h: 19.6 },
  { r: 39.815, gap: 1.8, n: 1.7283, h: 17.2 },
  { r: 17.835, gap: 12.962, n: 1, h: 14.2 },
  { r: Infinity, gap: 10.444, n: 1, h: 13 },
  { r: -20.718, gap: 1.8, n: 1.7283, h: 11.6 },
  { r: -43.149, gap: 7.624, n: 1.713, h: 13 },
  { r: -25.406, gap: 0.4, n: 1, h: 14.4 },
  { r: 258.113, gap: 4.472, n: 1.713, h: 15.2 },
  { r: -66.9, gap: 46, n: 1, h: 15.4 },
] as const;
/** Focale, écart entre les plans principaux, demi-diaphragme à pleine ouverture, distance de la première lentille au capteur. */
const [FOCAL, HIATUS, STOP, SENSOR] = [75.25, -21.46, 11.83, 100.647];
const SUBJECT = 2000;
/** De combien le bloc optique avance pour une distance de mise au point, mesurée depuis le capteur. */
function extension(distance: number) {
  if (!Number.isFinite(distance)) return 0;
  const reach = distance - HIATUS - 2 * FOCAL;
  return (reach - Math.sqrt(reach * reach - 4 * FOCAL * FOCAL)) / 2;
}
type Point = readonly [x: number, y: number];
const sag = (r: number, y: number) => (Number.isFinite(r) ? r - Math.sign(r) * Math.sqrt(r * r - y * y) : 0);

/** Suit un rayon de surface en surface, avec la loi de Descartes. Ses points sont en millimètres ; rien s'il sort du verre. */
function follow(from: Point, slope: number, extra: number): Point[] | null {
  let [x, y]: Point = from;
  let [l, m] = [Math.cos(slope), Math.sin(slope)];
  let [index, vertex] = [1, 0];
  const path: Point[] = [from];
  for (const { r, gap, n, h } of SURFACES) {
    const k = 1 / r;
    const flat = y + (m / l) * (vertex - x);
    const [f, g] = [k * flat * flat, l - k * m * flat];
    const s = f / (g + Math.sqrt(g * g - k * f));
    const [dx, height] = [l * s, flat + m * s];
    if (!(Math.abs(height) <= h)) return null;
    const [nx, ny] = [1 - k * dx, -k * height];
    const [cos, ratio] = [l * nx + m * ny, index / n];
    const bend = Math.sqrt(1 - ratio * ratio * (1 - cos * cos)) - ratio * cos;
    [l, m] = [ratio * l + bend * nx, ratio * m + bend * ny];
    [x, y, index] = [vertex + dx, height, n];
    path.push([x, y]);
    vertex += gap;
  }
  return [...path, [vertex + extra, y + (m / l) * (vertex + extra - x)]];
}
/** Le rayon qui part d'un point du sujet et traverse le diaphragme à une hauteur choisie. On le cherche par moitiés. */
function aimed(subject: Point, target: number, extra: number): Point[] | null {
  let [low, high] = [-24, 24];
  let found: Point[] | null = null;
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2;
    const path = follow(subject, Math.atan2(middle - subject[1], -subject[0]), extra);
    const height = path?.[6]?.[1] ?? Math.sign(middle) * 99;
    if (height < target) low = middle;
    else high = middle;
    if (path && Math.abs(height - target) < 0.05) found = path;
  }
  return found;
}
/** Où commencent les rayons dessinés : au-delà du bord gauche de l'écran. */
const EDGE = -230;
const placed = (extra: number, y: number): Point => [SENSOR + extra - SUBJECT, y];
/** Le diamètre, sur le capteur, de l'image d'un point placé à deux mètres. */
function blurOf(distance: number) {
  const extra = extension(distance);
  const ends = [1, 0.7, -0.7, -1].map((side) => aimed(placed(extra, 0), STOP * side, extra)?.at(-1)?.[1] ?? 0);
  return Math.max(...ends) - Math.min(...ends);
}
/** Du plus proche au plus lointain qui reste net, en mètres, à trois mètres du sujet. Tolérance : un quarantième de millimètre. */
function depthOf(stop: number): [number, number] {
  const far = (FOCAL * FOCAL) / ((stop / 1.044) * 0.025) + FOCAL;
  return [(3 * (far - FOCAL)) / (far + 3000 - 2 * FOCAL), far > 3000 ? (3 * (far - FOCAL)) / (far - 3000) : Infinity];
}
/** Ce que renvoie une surface de verre nue, vue de face. */
const bounce = (n: number) => ((n - 1) / (n + 1)) ** 2;
const bare = SURFACES.reduce((light, { n }, i) => {
  const before = SURFACES[i - 1]?.n ?? 1;
  return n !== before && Math.min(n, before) === 1 ? light * (1 - bounce(Math.max(n, before))) : light;
}, 1);
const COATED = 0.997 ** 8;

const MM = 0.01;
/** Une pièce de révolution autour de l'axe optique, d'après sa coupe : distance à la première lentille, puis rayon, en millimètres. L'avant est à gauche. */
function spun(THREE: Three, cut: readonly Point[], crisp = true) {
  const points = cut.flatMap(([x, r], i) => {
    const one = new THREE.Vector2(r * MM, x * MM);
    return crisp && i > 0 && i < cut.length - 1 ? [one, one.clone()] : [one];
  });
  return new THREE.LatheGeometry(points, 180).rotateZ(-Math.PI / 2);
}
/** Casse les arêtes d'une coupe fermée : sans ce biseau, un métal n'accroche aucune lumière. */
const eased = (cut: readonly Point[], by = 0.5) =>
  cut.flatMap(([x, r], i) =>
    [-1, 1].map((way): Point => {
      const [nx, nr] = cut[(i + way + cut.length) % cut.length] ?? [x, r];
      const far = Math.hypot(nx - x, nr - r) || 1;
      const t = Math.min(by, far / 2.5) / far;
      return [x + (nx - x) * t, r + (nr - r) * t];
    }),
  );
/** Les verres : première surface, dernière surface. */
const ELEMENTS = [[0, 1], [2, 3], [3, 4], [6, 7], [7, 8], [9, 10]] as const;
const vertexOf = (surface: number) => SURFACES.slice(0, surface).reduce((sum, { gap }) => sum + gap, 0);
const faceOf = (surface: number, half: number): Point[] =>
  Array.from({ length: 33 }, (_, i) => {
    const y = (half * i) / 32;
    return [vertexOf(surface) + sag(SURFACES[surface]?.r ?? Infinity, y), y];
  });

type Metal = "black" | "brass" | "steel";
interface Part {
  name: string;
  glass?: readonly number[];
  metals?: readonly (readonly [Metal, readonly Point[]])[];
  /** Milieu et rayon, pour l'étiquette. */
  at: Point;
  /** Où va la pièce, section par section, le long de l'axe. */
  stops: readonly number[];
}
const PARTS: readonly Part[] = [
  { name: "Bague frontale", at: [-6, 47.5], stops: [0, -1.72, 0, -4.4, -3.4, 0], metals: [["black", [[-16, 47.5], [4, 47.5], [4, 26.4], [-1, 26.4], [-1, 41.6], [-3, 43.4], [-16, 43.4]]]] },
  { name: "Lentille 1", at: [6, 30], stops: [0, -1.3, 0, -4, 0, 0], glass: [0], metals: [["brass", [[4.5, 30], [10, 30], [10, 23.2], [8, 23.2], [8, 24.2], [4.5, 24.2]]]] },
  { name: "Doublet avant", at: [17, 30], stops: [0, -0.92, 0, -3.8, 5, 0], glass: [1, 2], metals: [["black", [[14, 30], [25, 30], [25, 14.4], [24.1, 14.4], [24.1, 17.5], [19.2, 17.5], [19.2, 19.8], [14, 19.8]]]] },
  { name: "Mise au point", at: [15.7, 49.5], stops: [0, -0.45, 0, -3.6, 5, 0], metals: [["black", [[4.4, 47.2], [27, 47.2], [27, 40], [4.4, 40]]]] },
  { name: "Diaphragme", at: [30, 33], stops: [0, -0.02, 0, 0, 5, 0], metals: [["black", [[27.6, 33], [32.4, 33], [32.4, 27], [27.6, 27]]]] },
  { name: "Ouverture", at: [33.3, 49.5], stops: [0, 0.4, 0, 3.4, 5, 0], metals: [["black", [[27.6, 47.2], [39, 47.2], [39, 40], [27.6, 40]]]] },
  { name: "Doublet arrière", at: [42, 30], stops: [0, 0.8, 0, 3.6, 5, 0], glass: [3, 4], metals: [["black", [[36, 30], [47, 30], [47, 14.6], [45.6, 14.6], [45.6, 13.2], [40, 13.2], [40, 11.8], [36, 11.8]]]] },
  { name: "Lentille 6", at: [52, 24.6], stops: [0, 1.17, 0, 3.8, 5, 0], glass: [5], metals: [["brass", [[49.5, 24.6], [54.5, 24.6], [54.5, 14.2], [53.2, 14.2], [53.2, 15.6], [49.5, 15.6]]]] },
  { name: "Monture", at: [47, 47.5], stops: [0, 1.62, 0, 4.2, 5, 0], metals: [["black", [[39.6, 47.2], [44, 47.2], [47, 40], [47, 31], [39.6, 31]]], ["steel", [[48.2, 27], [58, 27], [58, 25], [48.2, 25]]]] },
];
const TSTOPS = [2.1, 2.8, 4, 5.6, 8, 11, 16, 22] as const;
const NEAREST = 700;
/** Ce que l'objectif occupe à chaque section, sur un écran tenu droit : monté, en neuf pièces, puis en coupe, l'iris, un verre, et l'arrière. */
const SPANS = [[0.34, 0.3], [0.65, 0.61], [0.22, 0.29], [0.24, 0.25], [0.23, 0.29], [0.33, 0.26]] as const;
const RANGE = extension(NEAREST);

interface Setup {
  focus: number;
  stop: number;
  coated: boolean;
  labels: RefObject<(HTMLElement | null)[]>;
  bands: readonly FreeBand[];
}

/** Une bague gravée : chaque repère est placé sur le tour, à lire l'objectif couché. */
function engraved(THREE: Three, radius: number, wide: number, clippingPlanes: Plane[], marks: readonly (readonly [turn: number, text: string, color: string])[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 8192;
  canvas.height = Math.round((canvas.width * wide) / (Math.PI * 2 * radius));
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  pen.font = '600 88px "Barlow Semi Condensed", sans-serif';
  pen.textBaseline = "middle";
  for (const [turn, text, color] of marks) {
    pen.save();
    pen.translate((((turn % 1) + 1) % 1) * canvas.width, canvas.height);
    pen.rotate(-Math.PI / 2);
    pen.fillStyle = color;
    pen.fillText(text, 16, 4);
    if (canvas.height > 200) pen.fillRect(canvas.height - 60, -5, 60, 10);
    pen.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = THREE.RepeatWrapping;
  return new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, wide, 160, 1, true).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, clippingPlanes }));
}
/** Un engrenage de suivi de point, au pas de 0,8 mm. */
function toothed(THREE: Three, count: number, depth: number) {
  const points = Array.from({ length: count }, (_, i) => i).flatMap((i) =>
    ([[-0.28, 47.1], [-0.16, 49.4], [0.16, 49.4], [0.28, 47.1]] as const).map(([turn, r]): Point => {
      const angle = ((i + turn) / count) * Math.PI * 2;
      return [Math.cos(angle) * r * MM, Math.sin(angle) * r * MM];
    }),
  );
  const shape = outline(THREE, points);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.44, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return slab(THREE, shape, depth, 0.003).rotateY(Math.PI / 2);
}

async function bench({ THREE, scene, camera, renderer }: Stage) {
  await document.fonts.load('600 58px "Barlow Semi Condensed"').catch(() => []);
  renderer.localClippingEnabled = true;
  scene.environmentIntensity = 1.1;
  const key = new THREE.DirectionalLight("#ffffff", 1.6);
  key.position.set(-2.5, 5, 4);
  scene.add(key);

  const lens = new THREE.Group();
  const axis = new THREE.Group();
  axis.position.x = -0.21;
  lens.add(axis);
  scene.add(lens);

  // La coupe : un plan passe par l'axe. Chaque pièce tranchée montre son profil, haché comme sur un dessin d'atelier.
  const saw = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1);
  const solid = (color: string, metalness: number, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide, clippingPlanes: [saw] });
  // L'aluminium anodisé n'est pas un miroir : une peau noire, qui n'attrape que le bord des lampes.
  const anodized = new THREE.MeshPhysicalMaterial({ color: "#1c1d1f", roughness: 0.36, ior: 1.95, side: THREE.DoubleSide, clippingPlanes: [saw] });
  const metals = { black: anodized, brass: solid("#cfa660", 1, 0.3), steel: solid("#d3d6d9", 1, 0.24) };
  const fill = (color: string, way: number) => {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, toneMapped: false });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", `if (mod(gl_FragCoord.x + gl_FragCoord.y * ${way.toFixed(1)} + 9000.0, 9.0) < 1.5) gl_FragColor.rgb *= 0.35;`);
    };
    material.customProgramCacheKey = () => `hatch ${way}`;
    return material;
  };
  const fills = [fill("#dcdcdc", 1), fill("#dcdcdc", -1), fill("#e7c71f", 1)];
  const clear = new THREE.MeshBasicMaterial({ color: "#d9eef0", transparent: true, side: THREE.DoubleSide, toneMapped: false });
  // Le verre n'a pas de couleur à lui : seuls ses reflets s'ajoutent à l'image, teintés par le traitement.
  const shines = [300, 420, 520].map((thick) => {
    const material = new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.02, ior: 1.72, iridescence: 1, iridescenceIOR: 2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, clippingPlanes: [saw] });
    material.iridescenceThicknessMaximum = thick;
    return material;
  });
  const body = new THREE.MeshBasicMaterial({ color: "#b9cdd0", transparent: true, opacity: 0.1, depthWrite: false, clippingPlanes: [saw] });
  const rim = solid("#0e0f10", 0, 0.7);

  const groups = PARTS.map(({ glass = [], metals: cuts = [] }, rank) => {
    const group = new THREE.Group();
    const flat = new THREE.Group();
    const face = (points: readonly Point[], material: (typeof fills)[number]) => {
      for (const side of [1, -1]) flat.add(new THREE.Mesh(new THREE.ShapeGeometry(outline(THREE, points.map(([x, r]) => [x * MM, r * MM * side]))), material));
    };
    for (const [metal, cut] of cuts) {
      const soft = eased(cut);
      group.add(new THREE.Mesh(spun(THREE, [...soft, soft[0] ?? [0, 0]]), metals[metal]));
      face(soft, metal === "brass" ? (fills[2] as typeof clear) : (fills[rank % 2] as typeof clear));
    }
    for (const id of glass) {
      const [front, back] = ELEMENTS[id] ?? [0, 1];
      const [near, far] = [faceOf(front, SURFACES[front]?.h ?? 1), faceOf(back, SURFACES[back]?.h ?? 1)];
      for (const [i, surface] of [near, far].entries()) {
        const round = spun(THREE, surface, false);
        const [tint, gloss] = [new THREE.Mesh(round, body), new THREE.Mesh(round, shines[(front + i) % 3])];
        tint.renderOrder = 1;
        gloss.renderOrder = 2 + i;
        group.add(tint, gloss);
      }
      group.add(new THREE.Mesh(spun(THREE, [near.at(-1) ?? [0, 0], far.at(-1) ?? [0, 0]]), rim));
      face([...near, ...[...far].reverse()], clear);
    }
    flat.renderOrder = 5;
    group.add(flat);
    axis.add(group);
    return { group, flat };
  });
  const part = (rank: number) => groups[rank]?.group as Group;

  // Les gravures et les dentures.
  const white = "#f4f4f2";
  const focusMarks = [700, 800, 900, 1000, 1200, 1500, 2000, 3000, 5000, 10000, Infinity].map((d) => [(-extension(d) / RANGE) * 0.75, Number.isFinite(d) ? `${String(d / 1000).replace(".", ",")} m` : "∞", white] as const);
  const focusScale = engraved(THREE, 0.4735, 0.115, [saw], focusMarks);
  focusScale.position.x = 0.208;
  const stopScale = engraved(THREE, 0.4735, 0.055, [saw], TSTOPS.map((t, i) => [i * -0.045, String(t).replace(".", ","), i ? white : "#e7c71f"]));
  stopScale.position.x = 0.362;
  const [bigGear, smallGear] = [0.075, 0.05].map((depth) => new THREE.Mesh(toothed(THREE, 118, depth), metals.black));
  bigGear?.position.setX(0.062);
  smallGear?.position.setX(0.283);
  if (bigGear) part(3).add(focusScale, bigGear);
  if (smallGear) part(5).add(stopScale, smallGear);
  const plate = document.createElement("canvas");
  plate.width = plate.height = 1400;
  const pen = plate.getContext("2d") as CanvasRenderingContext2D;
  pen.font = '600 82px "Barlow Semi Condensed", sans-serif';
  pen.fillStyle = white;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (const [text, middle] of [["Verrane 75 mm", -0.9], ["T2,1", 0.62], ["Nº 0417", 2.2]] as const)
    [...text].forEach((letter, i) => {
      pen.save();
      pen.translate(700, 700);
      pen.rotate(middle + (i - (text.length - 1) / 2) * 0.092);
      pen.fillText(letter, 0, -580);
      pen.restore();
    });
  const lettering = new THREE.CanvasTexture(plate);
  lettering.colorSpace = THREE.SRGBColorSpace;
  lettering.anisotropy = 8;
  part(0).add(new THREE.Mesh(new THREE.RingGeometry(0.266, 0.414, 96).rotateY(-Math.PI / 2).translate(-0.0106, 0, 0), new THREE.MeshStandardMaterial({ map: lettering, transparent: true, roughness: 0.6, clippingPlanes: [saw] })));
  // Le plateau de la monture : quatre ailettes, comme sur une vraie monture de cinéma.
  const wings = outline(THREE, Array.from({ length: 160 }, (_, i): Point => {
    const angle = (i / 160) * Math.PI * 2;
    const r = Math.abs(Math.sin(angle * 2)) > 0.5 ? 0.36 : 0.305;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  }));
  const well = new THREE.Path();
  well.absarc(0, 0, 0.27, 0, Math.PI * 2, true);
  wings.holes.push(well);
  part(8).add(new THREE.Mesh(slab(THREE, wings, 0.022, 0.004, 48).rotateY(Math.PI / 2).translate(0.468, 0, 0), metals.steel));

  // Les neuf lames. Chacune pivote sur son bord : plus elle tourne, plus le trou se ferme.
  const [pivot, inner] = [20, 13.5];
  const blade = new THREE.Shape();
  blade.absarc(-pivot * MM, 0, 26.4 * MM, -0.16, 2.72, false);
  blade.absarc(-pivot * MM, 0, inner * MM, 2.72, -0.16, true);
  const leaf = slab(THREE, blade, 0.0026, 0.0008, 60);
  // Trois gris se suivent : chaque lame se détache de celle qu'elle recouvre.
  const steels = ["#a4a7ac", "#7f8388", "#5f6368"].map((color) => solid(color, 1, 0.36));
  const iris = new THREE.Group();
  iris.position.x = vertexOf(5) * MM;
  iris.rotation.y = Math.PI / 2;
  const blades = Array.from({ length: 9 }, (_, i): Mesh => {
    const arm = new THREE.Group();
    const angle = (i / 9) * Math.PI * 2;
    arm.position.set(Math.cos(angle) * pivot * MM, Math.sin(angle) * pivot * MM, 0);
    arm.rotation.z = angle;
    const tilt = new THREE.Group();
    tilt.rotation.x = -0.06;
    const one = new THREE.Mesh(leaf, steels[i % 3]);
    tilt.add(one);
    arm.add(tilt, new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 24).rotateX(Math.PI / 2), metals.brass));
    iris.add(arm);
    return one;
  });
  part(4).add(iris);
  const light = new THREE.Mesh(new THREE.CircleGeometry(0.2, 64).rotateY(-Math.PI / 2).translate(0.42, 0, 0), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, toneMapped: false }));
  part(4).add(light);

  // Les rayons : un ruban par segment, dans le plan de la coupe.
  const [fields, heights] = [[0, -420, 420], [-1, -0.67, -0.34, 0, 0.34, 0.67, 1]];
  const beams = fields.map((_, i) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(heights.length * 12 * 18), 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: ["#ffffff", "#e7c71f", "#67bdaa"][i], transparent: true, side: THREE.DoubleSide, toneMapped: false, depthTest: false }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;
    axis.add(mesh);
    return mesh;
  });
  const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.42, 0.02).translate(SENSOR * MM + 0.006, 0, 0), new THREE.MeshBasicMaterial({ color: "#141516", transparent: true }));
  axis.add(sensor);
  const draw = (extra: number, opening: number, thick: number) => {
    for (const [i, mesh] of beams.entries()) {
      const spots = mesh.geometry.getAttribute("position");
      let n = 0;
      for (const height of heights) {
        const path = aimed(placed(extra, fields[i] ?? 0), height * opening, extra);
        if (!path) continue;
        const [first, second] = [path[0] ?? [0, 0], path[1] ?? [0, 0]];
        const start: Point = [EDGE, first[1] + ((second[1] - first[1]) * (EDGE - first[0])) / (second[0] - first[0])];
        const line = [start, ...path.slice(1)];
        for (let j = 0; j + 1 < line.length; j++) {
          const [[ax, ay], [bx, by]] = [line[j] ?? start, line[j + 1] ?? start];
          const far = Math.hypot(bx - ax, by - ay) || 1;
          const [ox, oy] = [(-(by - ay) / far) * thick, ((bx - ax) / far) * thick];
          for (const [x, y] of [[ax + ox, ay + oy], [ax - ox, ay - oy], [bx + ox, by + oy], [bx + ox, by + oy], [ax - ox, ay - oy], [bx - ox, by - oy]] as const) spots.setXYZ(n++, (x - extra) * MM, y * MM, 0.004);
        }
      }
      mesh.geometry.setDrawRange(0, n);
      spots.needsUpdate = true;
    }
  };

  let [focus, stop, coat] = [extension(SUBJECT), 2.1, 1];
  let before = "";
  const anchor = new THREE.Vector3();
  return ({ aspect, at, pointer, delta, still, width, height }: Shot, input: Setup) => {
    const ease = still ? 1 : 1 - Math.exp(-delta * 9);
    focus += (extension(input.focus) - focus) * ease;
    stop += (input.stop - stop) * ease;
    coat += ((input.coated ? 1 : 0) - coat) * ease;
    const tall = aspect < 1;
    const here = Math.min(Math.floor(at), 4);

    // Chaque pièce part un peu après sa voisine.
    PARTS.forEach(({ stops, glass }, i) => {
      const { group } = groups[i] ?? {};
      if (!group) return;
      const late = i * 0.035;
      const from = stops[here] ?? 0;
      const way = from + ((stops[here + 1] ?? from) - from) * ramp(0.06 + late, 0.62 + late, at - here);
      group.position.x = way - (glass ? focus * MM * ramp(1.5, 2, at) * (1 - ramp(2.1, 2.5, at)) : 0);
      group.visible = Math.abs(way) < 3.35;
    });
    focusScale.rotation.x = bigGear ? (bigGear.rotation.x = -(focus / RANGE) * 0.75 * Math.PI * 2) : 0;
    const wideOpen = 1 - ramp(2.35, 2.9, at) * (1 - ramp(3.5, 4, at));
    const now = stop + (2.1 - stop) * wideOpen;
    const opening = Math.min(12.6, (STOP * 2.1) / now);
    for (const one of blades) one.rotation.z = 2 * Math.asin((inner - opening) / (2 * pivot));
    if (smallGear) stopScale.rotation.x = smallGear.rotation.x = (now - 2.1) * -0.08;
    light.material.opacity = ramp(2.5, 2.9, at) * (1 - ramp(3.2, 3.6, at));
    light.visible = light.material.opacity > 0.01;

    // La scie descend, les hachures paraissent, puis la lumière entre.
    const open = ramp(1.45, 1.9, at) * (1 - ramp(2.2, 2.55, at));
    saw.constant = open > 0 ? (1 - open) * 0.55 : 9;
    const shown = ramp(1.82, 1.94, at) * (1 - ramp(2.12, 2.24, at));
    for (const { flat } of groups) flat.visible = shown > 0.01;
    for (const one of fills) one.opacity = shown;
    clear.opacity = shown * 0.86;
    for (const one of [...beams, sensor]) {
      one.visible = shown > 0.01;
      one.material.opacity = shown;
    }
    const thick = (tall ? 0.2 : 0.17) * Math.max(1, 1500 / width) * 0.9;
    const state = `${focus.toFixed(3)} ${thick.toFixed(2)}`;
    if (shown > 0.01 && state !== before) {
      draw(focus, STOP, thick);
      before = state;
    }

    // Traité, le verre n'a plus qu'un reflet coloré ; nu, il renvoie les lampes en blanc.
    for (const one of shines) {
      one.iridescence = coat;
      one.envMapIntensity = 0.5 + (1 - coat) * 1.7;
    }
    // Les lampes suivent la caméra : de face, les lames ont elles aussi un panneau à refléter.
    scene.environmentRotation.y = between([0, 0, 0, -1.2, -0.55, 0], at);

    const [x, y, z] = along([[-3, 0.8, 3.3], [-2.9, 1.9, 8.7], [0.12, 0, 6.5], [-3.3, 0.35, 1.05], [-1.85, 0.42, 1.75], [3.1, 0.9, 3.3]], at);
    const [tx, ty] = [between([0, -0.04, 0.12, 0.09, -0.15, 0], at), between([0, -0.06, 0, 0, 0, 0], at)];
    // Sur un téléphone, l'objectif tient entre les onglets et le titre : on recule autant qu'il le faut.
    const seat = fitBand(input.bands, at, width, SPANS);
    const lying = isLying(width, height);
    const far = tall ? between([1.18, 1.1, 1.16, 1.16, 1.1, 1.24], at) / seat.fit : lying ? stepBack(aspect, true) * between([1, 1.1, 1.2, 1, 1, 1], at) : stepBack(aspect);
    // Sur un téléphone, l'axe optique est debout : l'avant regarde le ciel.
    lens.rotation.z = tall ? -Math.PI / 2 : 0;
    if (tall) camera.position.set(y * far, -x * far, z * far);
    else camera.position.set(x * far, y * far, z * far);
    camera.position.x += pointer.x * 0.16 * (1 - open);
    camera.position.y += pointer.y * 0.12 * (1 - open);
    if (tall) camera.lookAt(ty, -tx, 0);
    else camera.lookAt(tx, ty, 0);
    if (tall) reframe(camera, between([0, -0.12, 0, 0, 0, 0], at), 0.5 - seat.y / height);
    else reframe(camera, between([0.22, 0, 0, 0.24, -0.24, lying ? 0.24 : 0.2], at), between(lying ? [0.02, 0.19, 0.17, 0, 0, 0] : [0.02, 0.13, 0.13, 0, 0, 0.06], at));
    camera.updateMatrixWorld();

    const named = ramp(0.72, 0.96, at) * (1 - ramp(1.06, 1.3, at));
    lens.updateMatrixWorld();
    PARTS.forEach(({ at: [middle, r] }, i) => {
      const { group } = groups[i] ?? {};
      if (group) pin(input.labels.current[i], group.localToWorld(anchor.set(middle * MM, (tall ? r : -r) * MM, 0)), camera, named);
    });
    return Math.abs(extension(input.focus) - focus) > 0.002 || Math.abs(input.stop - stop) > 0.005 || Math.abs((input.coated ? 1 : 0) - coat) > 0.004;
  };
}

/** Les six plages de gris d'une mire photographique servent de sommaire. */
const STEPS = [
  { id: "whole", name: "Monté", grey: "#f3f3f2", ink: "#141516" },
  { id: "apart", name: "Démonté", grey: "#c8c8c8", ink: "#141516" },
  { id: "section", name: "Coupe", grey: "#a0a0a0", ink: "#141516" },
  { id: "iris", name: "Iris", grey: "#7f7f7f", ink: "#141516" },
  { id: "coating", name: "Traitement", grey: "#555555", ink: "#ffffff" },
  { id: "specs", name: "Fiche", grey: "#343434", ink: "#ffffff" },
] as const;
const SPECS = [
  ["Focale", "75 mm"],
  ["Ouverture", "T2,1 à T22"],
  ["Mise au point", "0,7 m à l’infini"],
  ["Diaphragme", "9 lames"],
  ["Diamètre avant", "95 mm"],
  ["Monture", "PL"],
] as const;
const metres = (value: number, digits = 2) => (Number.isFinite(value) ? `${value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })} m` : "l’infini");
const percent = (part: number) => `${Math.round(part * 100)} %`;
/** Le curseur va de 0 à 1, comme la bague : l'infini d'un côté, 70 cm de l'autre. */
const distanceAt = (turn: number) => {
  const extra = turn * RANGE;
  return extra < 0.02 ? Infinity : (FOCAL * FOCAL) / extra + extra + 2 * FOCAL + HIATUS;
};

const TITLE = "max-w-[11em] text-[clamp(2.25rem,5vw,5rem)] leading-[0.98] font-semibold tracking-[-0.025em]";
const TEXT = "mt-5 portrait:mt-[clamp(0.625rem,calc(100svh-35rem),1.25rem)] max-w-[30rem] max-lg:landscape:max-w-[min(30rem,43vw)] lg:max-w-[min(30rem,33.4vw)] text-[1.1875rem] leading-[1.45]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--white)";

/** La page d'un objectif de cinéma, démonté au fil de la lecture. Chaque rayon de la coupe est calculé à travers les vrais verres. */
export function ProductTeardown() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const [turn, setTurn] = useState(() => extension(SUBJECT) / RANGE);
  const [stop, setStop] = useState<number>(5.6);
  const [coated, setCoated] = useState(true);
  const { step, read } = useBeats(root);
  const focus = distanceAt(turn);
  const bands = useFreeBands(root);
  const status = useStudio(stage, { ...RIG, read }, bench, { focus, stop, coated, labels, bands });
  const blur = blurOf(focus);
  const [near, far] = depthOf(stop);
  const along3 = (value: number) => `${Math.min(100, Math.max(0, ((value - 2) / 2.5) * 100))}%`;
  const pinned = "sticky top-0 flex h-svh flex-col justify-end px-5 pt-20 pb-(--low) [--low:clamp(2rem,calc(33svh-14rem),6rem)] sm:px-10 sm:[--low:4rem] [@media(max-height:30rem)]:landscape:pt-16 [@media(max-height:30rem)]:landscape:[--low:1.25rem]";
  // Sur un téléphone couché, les réglages passent à côté du texte.
  const beside = "[@media(max-height:30rem)]:landscape:grid [@media(max-height:30rem)]:landscape:grid-cols-2 [@media(max-height:30rem)]:landscape:content-end [@media(max-height:30rem)]:landscape:items-end [@media(max-height:30rem)]:landscape:gap-x-10";
  // Sur un petit téléphone, la scène descend plus bas que le haut du texte : un voile passe entre les deux.
  const veil = "portrait:bg-[linear-gradient(transparent_calc(var(--sill)-3rem),var(--grey)_var(--sill))] portrait:shadow-[0_calc(100lvh-100svh)_var(--grey)]";
  const sill = (i: number) => ({ "--sill": bands[i] ? `${bands[i].bottom}px` : "50%" }) as CSSProperties;
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--grey) font-[Barlow_Semi_Condensed,Arial_Narrow,sans-serif] text-(--white) text-balance antialiased selection:bg-(--yellow) selection:text-(--black)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <header className="sticky top-0 z-20 h-0">
          <nav data-bar aria-label="Étapes du démontage" className="flex h-14 items-start">
            {STEPS.map(({ id, name, grey, ink }, i) => (
              <a key={id} href={`#${id}`} aria-current={step === i ? "step" : undefined} style={{ backgroundColor: grey, color: ink }} className="flex h-9 flex-1 items-end px-3 pb-1.5 text-[1.0625rem] leading-none font-semibold transition-[height] duration-300 outline-offset-[-5px] outline-current focus-visible:outline-2 aria-[current]:h-14 max-sm:px-2 max-sm:text-[0.8125rem] max-[24rem]:text-[0]">
                {name}
              </a>
            ))}
          </nav>
        </header>
        <main>
          <div className="sticky top-0 h-lvh overflow-hidden">
            <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
            <ul aria-label="Pièces de l’objectif" className={`absolute inset-x-0 top-0 h-svh text-[1.0625rem] leading-tight ${status === "ready" ? "" : "sr-only"}`}>
              {PARTS.map(({ name }, i) => (
                <li key={name} ref={(el) => void (labels.current[i] = el)} style={{ opacity: 0 }} className="absolute w-max [@media(max-height:30rem)]:landscape:[clip-path:inset(50%)] before:absolute before:bg-(--white) landscape:-translate-x-1/2 landscape:pt-14 landscape:before:top-2 landscape:before:left-1/2 landscape:before:h-10 landscape:before:w-px landscape:even:pt-24 landscape:even:before:h-20 portrait:-translate-y-1/2 portrait:ps-9 portrait:before:top-1/2 portrait:before:left-2 portrait:before:h-px portrait:before:w-5">
                  {name}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative -mt-[100lvh]">
            <section id="whole" data-beat className="flex min-h-svh flex-col justify-end px-5 pb-24 sm:px-10 sm:pb-16">
              <h1 className="max-w-[7.4em] text-[clamp(3.25rem,8.6vw,9rem)] max-lg:landscape:text-[min(6.6vw,16svh)] leading-[0.9] font-semibold tracking-[-0.035em]">Tout ce qu’il faut pour un point net</h1>
              <p className={TEXT}>Le Verrane 75 est un objectif de cinéma. Six lentilles, neuf lames, trois bagues. Faites défiler&nbsp;: il se démonte.</p>
            </section>
            <section id="apart" data-beat className="min-h-[190svh]">
              <div className={`${pinned} lg:grid lg:grid-cols-[auto_minmax(0,26rem)] lg:content-end lg:items-end lg:justify-between lg:gap-x-16`}>
                <h2 className={`${TITLE} [@media(max-height:30rem)]:landscape:max-w-none`}>Neuf ensembles sur un seul axe</h2>
                <p className={`${TEXT} lg:mt-0 lg:pb-2`}>Chacun sort par l’avant ou par l’arrière, jamais de côté. Un atelier peut l’ouvrir sans perdre le centrage.</p>
              </div>
            </section>
            <section id="section" data-beat className="min-h-[190svh]">
              <div style={sill(2)} className={`${pinned} ${veil} ${beside} lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:content-end lg:items-end lg:gap-x-16`}>
                <div>
                  <h2 className={`${TITLE} [@media(max-height:30rem)]:landscape:max-w-none [@media(max-height:30rem)]:landscape:text-[1.5rem]`}>Dix surfaces, un seul point</h2>
                  <p className={`${TEXT} [@media(max-height:30rem)]:landscape:mt-3 [@media(max-height:30rem)]:landscape:text-[1.0625rem] [@media(max-height:30rem)]:landscape:leading-[1.35]`}>Chaque rayon est plié par le verre selon la loi de Descartes. Tournez la mise au point&nbsp;: ils se croisent avant le capteur, ou après.</p>
                </div>
                <div className="mt-6 portrait:mt-[clamp(0.5rem,calc(100svh-35rem),1.5rem)] grid grid-cols-[minmax(0,1fr)_clamp(5.5rem,calc(100svh-32rem),7rem)] items-end gap-x-6 [@media(max-height:30rem)]:landscape:grid-cols-[minmax(0,1fr)_5.5rem] [@media(max-height:30rem)]:landscape:gap-x-4">
                  <label className="grid gap-2 text-[1.0625rem]">
                    <span className="flex items-baseline justify-between gap-2">
                      Mise au point <span className="text-[1.5rem] font-semibold text-nowrap tabular-nums">{metres(focus / 1000, focus > 9999 ? 0 : 2)}</span>
                    </span>
                    <input type="range" min={0} max={1} step={0.002} value={turn} aria-valuetext={metres(focus / 1000)} onChange={(e) => setTurn(e.target.valueAsNumber)} className={`h-8 w-full cursor-ew-resize accent-(--yellow) ${FOCUS}`} />
                  </label>
                  <figure>
                    <svg viewBox="-60 -60 120 120" aria-hidden="true" className="aspect-square w-full rounded-full border border-(--white)">
                      <circle r={Math.max(1.4, Math.min(56, blur * 16))} className="fill-(--white)" />
                    </svg>
                  </figure>
                  <p className="col-span-2 mt-2 text-[1.0625rem]">
                    À deux mètres, un point devient un disque de <span className="font-semibold tabular-nums">{blur.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}&nbsp;mm</span>.
                  </p>
                </div>
              </div>
            </section>
            <section id="iris" data-beat className="min-h-[190svh]">
              <div style={sill(3)} className={`${pinned} ${veil} lg:justify-center`}>
                <h2 className={`${TITLE} [@media(max-height:30rem)]:landscape:text-[clamp(1.5rem,8.4svh,2rem)]`}>Neuf lames règlent la profondeur</h2>
                <p className={`${TEXT} [@media(max-height:30rem)]:landscape:mt-2 [@media(max-height:30rem)]:landscape:text-[1.0625rem] [@media(max-height:30rem)]:landscape:leading-[1.35]`}>Le sujet est à trois mètres. Fermez le diaphragme, et le décor redevient net autour de lui.</p>
                <div role="group" aria-label="Ouverture" className="mt-6 portrait:mt-[clamp(0.75rem,calc(100svh-35rem),1.5rem)] flex max-w-[30rem] bg-(--grey) max-lg:landscape:max-w-[min(30rem,43vw)] [@media(max-height:30rem)]:landscape:mt-3 lg:max-w-[min(30rem,33.4vw)] text-[1.125rem] font-semibold tabular-nums">
                  {TSTOPS.map((t) => (
                    <button key={t} type="button" aria-pressed={t === stop} onClick={() => setStop(t)} className="h-11 flex-1 border-y border-e border-(--white) transition-colors duration-200 first:border-s aria-pressed:bg-(--white) aria-pressed:text-(--black) focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--white)">
                      {t.toLocaleString("fr-FR")}
                    </button>
                  ))}
                </div>
                <div className="mt-8 portrait:mt-[clamp(0.75rem,calc(100svh-35rem),2rem)] max-w-[30rem] max-lg:landscape:max-w-[min(30rem,43vw)] [@media(max-height:30rem)]:landscape:mt-3 lg:max-w-[min(30rem,33.4vw)]">
                  <p className="text-[1.1875rem]" aria-live="polite">
                    Net de <span className="font-semibold tabular-nums">{metres(near)}</span> à <span className="font-semibold tabular-nums">{metres(far)}</span>
                  </p>
                  <div aria-hidden="true" className="relative mt-3 portrait:mt-[clamp(0.375rem,calc(100svh-35rem),0.75rem)] h-10 portrait:h-[clamp(1.25rem,calc(100svh-34rem),2.5rem)] border-b border-(--white) [@media(max-height:30rem)]:landscape:hidden">
                    <div className="absolute inset-y-0 bg-(--white) transition-[left,right] duration-500" style={{ left: along3(near), right: `calc(100% - ${along3(far)})` }} />
                    <div className="absolute inset-y-0 w-[3px] bg-(--yellow)" style={{ left: along3(3) }} />
                  </div>
                  <div aria-hidden="true" className="mt-1.5 flex justify-between text-[1rem] tabular-nums [@media(max-height:30rem)]:landscape:hidden">
                    {["2", "2,5", "3", "3,5", "4", "4,5 m"].map((mark) => <span key={mark}>{mark}</span>)}
                  </div>
                </div>
              </div>
            </section>
            <section id="coating" data-beat className="min-h-[190svh]">
              <div className={`${pinned} max-lg:landscape:ms-[50%] max-lg:landscape:ps-0 lg:ms-[50%] lg:justify-center`}>
                <h2 className={`${TITLE} [@media(max-height:30rem)]:landscape:text-[clamp(1.5rem,8.4svh,2rem)]`}>Nu, le verre perd {percent(1 - bare)} de la lumière</h2>
                <p className={`${TEXT} [@media(max-height:30rem)]:landscape:mt-2 [@media(max-height:30rem)]:landscape:text-[1.0625rem] [@media(max-height:30rem)]:landscape:leading-[1.35]`}>Huit surfaces touchent l’air, et chacune en renvoie 7&nbsp;%. Une couche épaisse d’un quart de longueur d’onde ramène ce reflet à 0,3&nbsp;%.</p>
                <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 [@media(max-height:30rem)]:landscape:mt-3 [@media(max-height:30rem)]:landscape:gap-x-4 [@media(max-height:30rem)]:landscape:gap-y-1">
                  <button type="button" role="switch" aria-checked={coated} onClick={() => setCoated(!coated)} className={`group flex min-h-11 items-center gap-3 text-[1.1875rem] font-semibold ${FOCUS}`}>
                    <span className="flex h-8 w-15 items-center border border-(--white) p-1 transition-colors duration-200 group-aria-checked:bg-(--white)">
                      <span className="h-full w-6 bg-(--white) transition-transform duration-300 group-aria-checked:translate-x-6.5 group-aria-checked:bg-(--black)" />
                    </span>
                    Traitement
                  </button>
                  <p className="text-[1.1875rem]" aria-live="polite">
                    <span className="text-[2.5rem] leading-none font-semibold tabular-nums [@media(max-height:30rem)]:landscape:text-[1.5rem]">{percent(coated ? COATED : bare)}</span> arrivent au capteur
                  </p>
                </div>
              </div>
            </section>
            <section id="specs" data-beat className="flex min-h-svh flex-col justify-end px-5 pt-20 pb-[clamp(2rem,calc(33svh-14rem),6rem)] max-lg:landscape:pt-16 max-lg:landscape:pb-5 sm:px-10 sm:pb-16">
              <h2 className={TITLE}>Remonté, réglé, prêt à tourner</h2>
              <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 text-[1.1875rem] sm:grid-cols-3 max-lg:landscape:mt-5 max-lg:landscape:max-w-[48vw] max-lg:landscape:gap-x-4 max-lg:landscape:gap-y-2 max-lg:landscape:text-[1rem] lg:max-w-[min(39rem,43.4vw)]">
                {SPECS.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd className="text-[1.5rem] leading-tight font-semibold tabular-nums max-lg:landscape:text-[1.1875rem]">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-8 max-lg:landscape:mt-5">
                <a href="mailto:pret@verrane.example" className={`inline-flex min-h-12 items-center bg-(--white) px-6 text-[1.1875rem] font-semibold text-(--black) transition-colors duration-200 hover:bg-(--yellow) ${FOCUS}`}>Demander un prêt d’essai</a>
              </p>
            </section>
          </div>
        </main>
      </div>
      <footer className="relative bg-(--black) px-5 py-8 text-[1rem] sm:px-10">Page de démonstration. La marque est inventée&nbsp;; la formule optique, les rayons et la profondeur de champ sont calculés.</footer>
    </div>
  );
}
