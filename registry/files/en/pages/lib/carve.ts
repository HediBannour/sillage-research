import type { BufferGeometry } from "three";
import type { Three } from "@/lib/sillage/pages/studio";

/** The distance to the matter: negative inside, positive outside. */
export type Field = (x: number, y: number, z: number) => number;
type Corner = readonly [number, number, number];

/** Two shapes melted into one another, with a fillet of width `k`. */
export function melt(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** A curved bar, from `a` to `c`, aiming at `b`. The fourth number is its radius. */
export function bar(a: readonly [number, number, number, number], b: Corner, c: readonly [number, number, number, number], pieces = 9): Field {
  const joints = Array.from({ length: pieces + 1 }, (_, i) => {
    const t = i / pieces;
    const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [a[0] * p + b[0] * q + c[0] * r, a[1] * p + b[1] * q + c[1] * r, a[2] * p + b[2] * q + c[2] * r, a[3] + (c[3] - a[3]) * t] as const;
  });
  // This field is read hundreds of thousands of times: what does not depend on the point is computed here.
  const bones = joints.slice(1).map((n, i) => {
    const [px, py, pz, pr] = joints[i] ?? a;
    const [dx, dy, dz] = [n[0] - px, n[1] - py, n[2] - pz];
    return { px, py, pz, pr, dx, dy, dz, dr: n[3] - pr, per: 1 / (dx * dx + dy * dy + dz * dz) };
  });
  return (x, y, z) => {
    let best = Infinity;
    for (const { px, py, pz, pr, dx, dy, dz, dr, per } of bones) {
      const [ex, ey, ez] = [x - px, y - py, z - pz];
      const t = Math.max(0, Math.min(1, (ex * dx + ey * dy + ez * dz) * per));
      best = Math.min(best, Math.sqrt((ex - dx * t) ** 2 + (ey - dy * t) ** 2 + (ez - dz * t) ** 2) - pr - dr * t);
    }
    return best;
  };
}

/**
 * Carves a smooth mesh out of a distance field. Every cell crossed by the surface receives a point, in the middle of its zero crossings,
 * and neighboring cells are sewn together. The normals come from the field itself: no facet shows.
 * They are measured over a gap `feel`: a wider one erases the small ridges left by bars laid end to end.
 */
export function carve(THREE: Three, field: Field, low: Corner, high: Corner, cell: number, feel = cell * 0.4): BufferGeometry {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil(((high[i] ?? 0) - (low[i] ?? 0)) / cell) + 1) as [number, number, number];
  const step = [1, nx, nx * ny] as const;
  const values = new Float32Array(nx * ny * nz);
  const read = (x: number, y: number, z: number) => field(low[0] + x * cell, low[1] + y * cell, low[2] + z * cell);
  // A distance also tells how much empty space surrounds it: far from the surface, a single reading serves sixty-four points.
  for (let bz = 0; bz < nz; bz += 4) {
    for (let by = 0; by < ny; by += 4) {
      for (let bx = 0; bx < nx; bx += 4) {
        const far = read(bx + 1.5, by + 1.5, bz + 1.5);
        const empty = Math.abs(far) > cell * 3.4;
        for (let z = bz; z < Math.min(bz + 4, nz); z++) {
          for (let y = by; y < Math.min(by + 4, ny); y++) {
            for (let x = bx; x < Math.min(bx + 4, nx); x++) values[x + y * step[1] + z * step[2]] = empty ? far : read(x, y, z);
          }
        }
      }
    }
  }
  const inside = (i: number) => (values[i] ?? 1) < 0;
  const slots = new Int32Array(values.length).fill(-1);
  const points: number[] = [];
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const base = x + y * step[1] + z * step[2];
        // Most cells are entirely inside, or outside.
        let full = 0;
        for (let corner = 0; corner < 8; corner++) if (inside(base + (corner & 1) + ((corner >> 1) & 1) * step[1] + (corner >> 2) * step[2])) full++;
        if (full === 0 || full === 8) continue;
        const sum = [0, 0, 0];
        let cuts = 0;
        for (let corner = 0; corner < 8; corner++) {
          const at = [corner & 1, (corner >> 1) & 1, corner >> 2] as const;
          const from = base + at[0] + at[1] * step[1] + at[2] * step[2];
          for (const axis of [0, 1, 2] as const) {
            if (at[axis] === 1 || inside(from) === inside(from + step[axis])) continue;
            const [v, w] = [values[from] ?? 0, values[from + step[axis]] ?? 0];
            at.forEach((c, k) => (sum[k] = (sum[k] ?? 0) + c + (k === axis ? v / (v - w) : 0)));
            cuts++;
          }
        }
        slots[base] = points.length / 3;
        [x, y, z].forEach((c, k) => points.push((low[k] ?? 0) + (c + (sum[k] ?? 0) / cuts) * cell));
      }
    }
  }
  const index: number[] = [];
  for (let z = 1; z < nz - 1; z++) {
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const base = x + y * step[1] + z * step[2];
        for (const axis of [0, 1, 2] as const) {
          if (inside(base) === inside(base + step[axis])) continue;
          const [u, v] = [step[((axis + 1) % 3) as 0 | 1 | 2], step[((axis + 2) % 3) as 0 | 1 | 2]];
          const [a, b, c, d] = [slots[base] ?? 0, slots[base - u] ?? 0, slots[base - u - v] ?? 0, slots[base - v] ?? 0];
          index.push(...(inside(base) ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        }
      }
    }
  }
  const normals = new Float32Array(points.length);
  const e = feel;
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i] ?? 0, points[i + 1] ?? 0, points[i + 2] ?? 0];
    const n = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
    const long = Math.hypot(...n) || 1;
    normals.set(n.map((v) => v / long), i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}
