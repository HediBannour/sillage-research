import type { BufferGeometry, Shape } from "three";
import type { Three } from "@/lib/sillage/pages/studio";

/** A plate cut from a shape, with softened edges: without that bevel, metal catches no light. It sits on z = 0 and rises toward positive z. */
export function slab(THREE: Three, shape: Shape, depth: number, bevel = 0.006, curveSegments = 24): BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments });
  return geometry.translate(0, 0, bevel);
}

/** A part turned around the z axis. Its profile, radius then height, starts at the top and goes down the outside. */
export function turned(THREE: Three, profile: readonly (readonly [number, number])[], segments = 96): BufferGeometry {
  // Every point is doubled: the edge stays sharp instead of blending into the next face.
  const points = [...profile].reverse().flatMap(([r, h], i) => (i === 0 || i === profile.length - 1 ? [new THREE.Vector2(r, h)] : [new THREE.Vector2(r, h), new THREE.Vector2(r, h)]));
  return new THREE.LatheGeometry(points, segments).rotateX(Math.PI / 2);
}

/** Texture coordinates, flat on the face: `size` units cover the texture once. */
export function flatUv(geometry: BufferGeometry, size: number): BufferGeometry {
  const at = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / size + 0.5, at.getY(i) / size + 0.5);
  return geometry;
}

/** A closed outline, from a list of points. */
export const outline = (THREE: Three, points: readonly (readonly [number, number])[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

/** A series of random numbers, the same on every visit. */
export function dice(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A texture painted point by point: `paint` receives a position from 0 to 1 and returns red, green and blue, from 0 to 1. */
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

/** The direction of the lathe: grooves in circles around the center. Turned metal gets its two fans of light from them. */
export const lathed = (THREE: Three) =>
  painted(THREE, 256, (u, v) => {
    const [x, y] = [u - 0.5, v - 0.5];
    const r = Math.hypot(x, y) || 1;
    return [0.5 - (y / r) * 0.5, 0.5 + (x / r) * 0.5, 1];
  });
