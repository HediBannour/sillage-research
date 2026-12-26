import type { BufferGeometry, Shape } from "three";
import type { Three } from "@/lib/sillage/pages/studio";

/** Une plaque découpée dans une forme, aux arêtes adoucies : sans ce biseau, un métal n'accroche aucune lumière. Posée sur z = 0, elle monte vers les z positifs. */
export function slab(THREE: Three, shape: Shape, depth: number, bevel = 0.006, curveSegments = 24): BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments });
  return geometry.translate(0, 0, bevel);
}

/** Une pièce tournée autour de l'axe z. Son profil, rayon puis hauteur, part du dessus et descend par l'extérieur. */
export function turned(THREE: Three, profile: readonly (readonly [number, number])[], segments = 96): BufferGeometry {
  // Chaque point est doublé : l'arête reste vive au lieu de se fondre dans la face voisine.
  const points = [...profile].reverse().flatMap(([r, h], i) => (i === 0 || i === profile.length - 1 ? [new THREE.Vector2(r, h)] : [new THREE.Vector2(r, h), new THREE.Vector2(r, h)]));
  return new THREE.LatheGeometry(points, segments).rotateX(Math.PI / 2);
}

/** Les coordonnées de texture, à plat sur la face : `size` unités couvrent la texture une fois. */
export function flatUv(geometry: BufferGeometry, size: number): BufferGeometry {
  const at = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / size + 0.5, at.getY(i) / size + 0.5);
  return geometry;
}

/** Un contour fermé, d'après une liste de points. */
export const outline = (THREE: Three, points: readonly (readonly [number, number])[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

/** Une suite de nombres au hasard, la même à chaque visite. */
export function dice(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Une texture peinte point par point : `paint` reçoit une position de 0 à 1 et rend rouge, vert et bleu, de 0 à 1. */
export function painted(THREE: Three, size: number, paint: (u: number, v: number) => readonly [number, number, number]) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [r, g, b] = paint(((i % size) + 0.5) / size, (Math.floor(i / size) + 0.5) / size);
    data[i * 4] = r * 255;
    data[i * 4 + 1] = g * 255;
    data[i * 4 + 2] = b * 255;
    data[i * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** Le sens du tour : des sillons en cercle autour du centre. Un métal tourné y gagne ses deux éventails de lumière. */
export const lathed = (THREE: Three) =>
  painted(THREE, 256, (u, v) => {
    const [x, y] = [u - 0.5, v - 0.5];
    const r = Math.hypot(x, y) || 1;
    return [0.5 - (y / r) * 0.5, 0.5 + (x / r) * 0.5, 1];
  });
