import { breathe } from "@/lib/sillage/pages/breathe";

/** Une figure à creuser. Les tracés sont absolus, écrits avec M, L, C, Q et Z, dans une dalle haute de 300. */
export interface Cut {
  /** Tracé fermé. Taillé en relief creux : un bord profond, un milieu bombé qui ne dépasse pas la pierre. */
  path?: string;
  /** Un mot à la place du tracé : x, ligne de base, corps, police. Taillé en V, comme une inscription. */
  word?: readonly [text: string, x: number, y: number, size: number, font: string];
  /** Traits gravés dans la figure, et leur épaisseur. */
  marks?: string;
  pen?: number;
  /** Profondeur au bord, et distance sur laquelle la figure s'arrondit. */
  depth?: number;
  round?: number;
  /** Pigment de la figure et de ses traits : il teinte la pierre. */
  paint?: string;
  ink?: string;
}
export interface Slab {
  /** Largeur de la dalle, pour une hauteur de 300. */
  wide: number;
  outline: string;
  /** Traits gravés dans le fond : coups d'outil, fissures, motifs. Leur force va de 0 à 1, et ils peuvent être peints. */
  scratches: readonly (readonly [path: string, pen: number, force: number, paint?: string])[];
  cuts: readonly Cut[];
  /** Pigment du fond. */
  ground?: string;
}
export interface Engraving {
  /** Quatre nombres par point : hauteur, pente vers la droite, pente vers le bas, pierre brute de 0 à 1. */
  relief: Float32Array;
  /** Les pigments, sur blanc. Transparent hors de la dalle. */
  paint: HTMLCanvasElement;
}

const HIGH = 300;
const FAR = 1e20;
/** Le hasard, toujours le même pour une même graine. */
export function chance(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Casse les côtés d'un polygone : chaque milieu s'écarte un peu, de moins en moins loin. */
export function rough(points: readonly (readonly [number, number])[], seed: number, amount = 0.07): string {
  const next = chance(seed);
  let line = points.map(([x, y]) => [x, y] as const);
  for (let pass = 0; pass < 6; pass++) {
    line = line.flatMap(([x, y], i) => {
      const [x2, y2] = line[(i + 1) % line.length] ?? [x, y];
      const away = (next() - 0.5) * 2 * amount;
      return [[x, y] as const, [(x + x2) / 2 + (y2 - y) * away, (y + y2) / 2 - (x2 - x) * away] as const];
    });
  }
  return `M ${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ")} Z`;
}

/** Une passe de la distance exacte de Felzenszwalb et Huttenlocher : le carré de la distance au vide, le long d'une ligne. */
function sweep(grid: Float32Array, from: number, step: number, count: number, gap: number, line: Float64Array, hull: Int32Array, edge: Float64Array) {
  const g = gap * gap;
  // `as number` : une valeur de repli dans ces boucles triple leur durée.
  for (let q = 0; q < count; q++) line[q] = grid[from + q * step] as number;
  let k = 0;
  hull[0] = 0;
  edge[0] = -FAR;
  edge[1] = FAR;
  for (let q = 1; q < count; q++) {
    const here = (line[q] as number) / g + q * q;
    let meet: number;
    do {
      const r = hull[k] as number;
      meet = (here - (line[r] as number) / g - r * r) / (2 * (q - r));
    } while (meet <= (edge[k] as number) && --k >= 0);
    k += 1;
    hull[k] = q;
    edge[k] = meet;
    edge[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < count; q++) {
    while ((edge[k + 1] as number) < q) k += 1;
    const r = hull[k] as number;
    grid[from + q * step] = (line[r] as number) + g * (q - r) * (q - r);
  }
}

/** Creuse une dalle. Renvoie `null` si `alive` devient faux en route. */
export async function engrave(slab: Slab, width: number, height: number, alive: () => boolean): Promise<Engraving | null> {
  const board = document.createElement("canvas");
  const sheet = document.createElement("canvas");
  for (const canvas of [board, sheet]) [canvas.width, canvas.height] = [width, height];
  const pen = board.getContext("2d", { willReadFrequently: true });
  const brush = sheet.getContext("2d");
  if (!pen || !brush) return null;
  const [kx, ky] = [width / slab.wide, height / HIGH];
  for (const ctx of [pen, brush]) {
    ctx.setTransform(kx, 0, 0, ky, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }
  const size = Math.max(width, height) + 2;
  const [line, hull, edge] = [new Float64Array(size), new Int32Array(size), new Float64Array(size)];
  const heights = new Float32Array(width * height);
  const relief = new Float32Array(width * height * 4);

  /** Dessine une forme en rouge et ses traits en vert, puis mesure la distance de chaque point rouge au bord. */
  const read = async (box: readonly [number, number, number, number], shape: () => void, lines: () => void) => {
    const [x0, y0, x1, y1] = box;
    const [w, h] = [x1 - x0, y1 - y0];
    pen.globalCompositeOperation = "source-over";
    pen.fillStyle = "#000";
    pen.fillRect(x0 / kx, y0 / ky, w / kx, h / ky);
    pen.fillStyle = "#f00";
    shape();
    pen.globalCompositeOperation = "lighter";
    lines();
    const { data } = pen.getImageData(x0, y0, w, h);
    await breathe();
    const away = new Float32Array(w * h);
    for (let i = 0; i < away.length; i++) {
      const cover = (data[i * 4] as number) / 255;
      away[i] = cover >= 1 ? FAR : (Math.max(0, cover - 0.5) / kx) ** 2;
    }
    for (let x = 0; x < w; x++) {
      sweep(away, x, w, h, 1 / ky, line, hull, edge);
      if (x % 128 === 127) await breathe();
    }
    for (let y = 0; y < h; y++) {
      sweep(away, y * w, 1, w, 1 / kx, line, hull, edge);
      if (y % 128 === 127) await breathe();
    }
    return { data, away, w, h };
  };

  // La dalle d'abord : ses bords cassés, puis les traces laissées dans son fond.
  const outline = new Path2D(slab.outline);
  const base = await read([0, 0, width, height], () => pen.fill(outline), () => {
    for (const [path, thick, force] of slab.scratches) {
      pen.lineWidth = thick;
      pen.strokeStyle = `rgb(0 ${Math.round(force * 255)} 0)`;
      pen.stroke(new Path2D(path));
    }
  });
  for (let i = 0; i < heights.length; i++) {
    // La cassure n'a jamais la même largeur : un éclat ici, presque rien là.
    const [x, y] = [(i % width) / kx, Math.floor(i / width) / ky];
    const chip = 0.5 + 0.5 * Math.sin(x * 0.043 + 1.9 * Math.sin(y * 0.037) + 0.7 * Math.sin(x * 0.11 - y * 0.07));
    const broken = Math.max(0, 1 - Math.sqrt(base.away[i] as number) / (2.5 + 8 * chip));
    heights[i] = -(2.5 + 4 * chip) * broken ** 1.5 - ((base.data[i * 4 + 1] as number) / 255) * 3;
    relief[i * 4 + 3] = broken;
  }
  await breathe();
  brush.fillStyle = slab.ground ?? "#fff";
  brush.fill(outline);
  brush.globalCompositeOperation = "source-atop";
  for (const [path, thick, , paint] of slab.scratches) {
    if (!paint) continue;
    brush.lineWidth = thick * 1.7;
    brush.strokeStyle = paint;
    brush.stroke(new Path2D(path));
  }
  await breathe();

  for (const cut of slab.cuts) {
    if (!alive()) return null;
    const { depth = 5, round = 14, marks, pen: thick = 1.1 } = cut;
    let corners: number[];
    let shape: () => void;
    let tint: () => void;
    if (cut.word) {
      const [text, x, y, size, font] = cut.word;
      pen.font = brush.font = `${font.replace("SIZE", String(size))}`;
      const box = pen.measureText(text);
      corners = [x - box.actualBoundingBoxLeft, y - box.actualBoundingBoxAscent, x + box.actualBoundingBoxRight, y + box.actualBoundingBoxDescent];
      shape = () => pen.fillText(text, x, y);
      tint = () => brush.fillText(text, x, y);
    } else {
      const path = new Path2D(cut.path);
      const [xs, ys]: [number[], number[]] = [[], []];
      (cut.path?.match(/-?[\d.]+/g) ?? []).forEach((value, i) => (i % 2 ? ys : xs).push(Number(value)));
      corners = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      shape = () => pen.fill(path);
      tint = () => brush.fill(path);
    }
    const [left = 0, top = 0, right = 0, bottom = 0] = corners;
    const box = [Math.max(0, Math.floor(left * kx) - 2), Math.max(0, Math.floor(top * ky) - 2), Math.min(width, Math.ceil(right * kx) + 2), Math.min(height, Math.ceil(bottom * ky) + 2)] as const;
    if (box[2] - box[0] < 4 || box[3] - box[1] < 4) continue;
    const lines = marks ? new Path2D(marks) : null;
    const { data, away, w, h } = await read(box, shape, () => {
      if (!lines) return;
      pen.lineWidth = thick;
      pen.strokeStyle = "#0f0";
      pen.stroke(lines);
    });
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const cover = (data[i * 4] as number) / 255;
        if (cover === 0) continue;
        const d = Math.sqrt(away[i] as number);
        const t = Math.min(1, d / round);
        const goal = cut.word ? -Math.min(depth, d * 1.15) : -depth * (1 - 0.74 * Math.sqrt(t * (2 - t))) - ((data[i * 4 + 1] as number) / 255) * 1.7;
        const at = (box[1] + y) * width + box[0] + x;
        heights[at] = (heights[at] as number) + (goal - (heights[at] as number)) * cover;
        relief[at * 4 + 3] = (relief[at * 4 + 3] as number) * (1 - cover);
      }
    }
    brush.fillStyle = cut.paint ?? "#fff";
    tint();
    if (lines) {
      brush.lineWidth = thick * 1.2;
      brush.strokeStyle = cut.ink ?? "#8a7f70";
      brush.save();
      if (cut.path) brush.clip(new Path2D(cut.path));
      brush.stroke(lines);
      brush.restore();
    }
    await breathe();
  }

  // Les pentes se calculent ici, en pleine précision : une carte graphique de téléphone y laisserait des marches.
  for (let y = 0; y < height; y++) {
    const [up, down] = [Math.max(0, y - 1) * width, Math.min(height - 1, y + 1) * width];
    for (let x = 0; x < width; x++) {
      const [l, r, row] = [Math.max(0, x - 1), Math.min(width - 1, x + 1), y * width];
      const a = heights[up + l] as number, b = heights[up + x] as number, c = heights[up + r] as number;
      const d = heights[row + l] as number, e = heights[row + r] as number;
      const f = heights[down + l] as number, g = heights[down + x] as number, k = heights[down + r] as number;
      const at = (row + x) * 4;
      relief[at] = heights[row + x] as number;
      relief[at + 1] = ((c + 2 * e + k - a - 2 * d - f) * kx) / 8;
      relief[at + 2] = ((f + 2 * g + k - a - 2 * b - c) * ky) / 8;
    }
    if (y % 96 === 95) await breathe();
  }
  return alive() ? { relief, paint: sheet } : null;
}

/** Le grain d'une pierre ou d'un enduit, en carreau qui se répète : hauteur, deux pentes, et une seconde hauteur pour les taches. */
export function grain(size: number, seed: number): Float32Array {
  const next = chance(seed);
  const layer = (falloff: number) => {
    const out = new Float32Array(size * size);
    for (let cells = 4, force = 1; cells <= size / 2; cells *= 2, force *= falloff) {
      const knots = Float32Array.from({ length: cells * cells }, () => next() - 0.5);
      const knot = (x: number, y: number) => knots[(y % cells) * cells + (x % cells)] ?? 0;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const [u, v] = [(x / size) * cells, (y / size) * cells];
          const [i, j] = [Math.floor(u), Math.floor(v)];
          const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
          const [s, t] = [smooth(u - i), smooth(v - j)];
          const top = knot(i, j) + (knot(i + 1, j) - knot(i, j)) * s;
          const low = knot(i, j + 1) + (knot(i + 1, j + 1) - knot(i, j + 1)) * s;
          out[y * size + x] = (out[y * size + x] ?? 0) + (top + (low - top) * t) * force;
        }
      }
    }
    return out;
  };
  const [bumps, stains] = [layer(0.62), layer(0.5)];
  const tile = new Float32Array(size * size * 4);
  const read = (x: number, y: number) => bumps[((y + size) % size) * size + ((x + size) % size)] ?? 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      tile.set([read(x, y), (read(x + 1, y) - read(x - 1, y)) * size * 0.5, (read(x, y + 1) - read(x, y - 1)) * size * 0.5, stains[y * size + x] ?? 0], (y * size + x) * 4);
    }
  }
  return tile;
}
