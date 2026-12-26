import type { Shape } from "three";
import type { Three } from "@/lib/sillage/pages/studio";

type Spot = readonly [number, number];
/** Un titre de la page, relevé tel qu'il est dessiné : son image, et son cadre en pixels depuis le coin donné. */
export interface Stencil {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Points d'image par pixel de page. */
  fine: number;
}

/** Relève un titre lettre par lettre : la scène peut le refaire à la même place, à la même taille, avec la police de la page. */
export function stencil(el: HTMLElement, from: { left: number; top: number }, fine = Math.min(devicePixelRatio, 2) * 1.25): Stencil {
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(el);
  // Une marge : un accent ou un jambage dépassent du cadre quand les lignes sont serrées.
  const pad = Number.parseFloat(fontSize) * 0.35;
  const box = el.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((box.width + pad * 2) * fine);
  canvas.height = Math.ceil((box.height + pad * 2) * fine);
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.scale(fine, fine);
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    pen.fillStyle = "#ffffff";
    const rise = pen.measureText("É").fontBoundingBoxAscent;
    const range = document.createRange();
    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      const text = node.textContent ?? "";
      for (let i = 0; i < text.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const { left, top } = range.getBoundingClientRect();
        pen.fillText(text.charAt(i), left - box.left + pad, top - box.top + pad + rise);
      }
    }
  }
  return { canvas, x: box.left - from.left - pad, y: box.top - from.top - pad, w: canvas.width / fine, h: canvas.height / fine, fine };
}

/** Pour chaque façon dont le bord traverse une case, le côté où il entre et celui où il sort : haut, droite, bas, gauche. La matière reste à sa gauche. */
const WAYS: readonly (readonly (readonly [number, number])[])[] = [[], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[3, 2]], [[2, 3]], [[2, 0]], [[0, 1], [2, 3]], [[2, 1]], [[1, 3]], [[1, 0]], [[0, 3]], []];

const area = (loop: readonly Spot[]) => loop.reduce((sum, [x, y], i) => sum + x * (loop[(i + 1) % loop.length]?.[1] ?? 0) - y * (loop[(i + 1) % loop.length]?.[0] ?? 0), 0) / 2;
function within([x, y]: Spot, loop: readonly Spot[]) {
  let inside = false;
  loop.forEach(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length] ?? [0, 0];
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
  });
  return inside;
}
/** Retire les points qu'un segment droit remplace, à `slack` près. */
function thin(line: readonly Spot[], slack: number): Spot[] {
  const last = line.length - 1;
  const [[ax, ay] = [0, 0], [bx, by] = [0, 0]] = [line[0], line[last]];
  const long = Math.hypot(bx - ax, by - ay);
  let [worst, far] = [0, slack];
  for (let i = 1; i < last; i++) {
    const [x, y] = line[i] ?? [0, 0];
    const off = long < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / long;
    if (off > far) [worst, far] = [i, off];
  }
  return worst ? [...thin(line.slice(0, worst + 1), slack).slice(0, -1), ...thin(line.slice(worst), slack)] : line.filter((_, i) => i === 0 || i === last);
}

/**
 * Les contours d'un dessin, prêts à recevoir une épaisseur : on suit la ligne où l'encre passe la moitié, entre deux points de l'image.
 * Les mesures sont en points d'image, depuis le coin bas gauche.
 */
export function trace(THREE: Three, canvas: HTMLCanvasElement, slack = 0.14): Shape[] {
  const { width, height } = canvas;
  const data = canvas.getContext("2d")?.getImageData(0, 0, width, height).data;
  if (!data) return [];
  const ink = (x: number, y: number) => data[(y * width + x) * 4 + 3] ?? 0;
  /** D'un côté de case au suivant. Un côté se nomme par son point de départ, et par son sens : couché ou debout. */
  const next = new Map<number, number>();
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const way = WAYS[(ink(x, y) > 127 ? 1 : 0) | (ink(x + 1, y) > 127 ? 2 : 0) | (ink(x + 1, y + 1) > 127 ? 4 : 0) | (ink(x, y + 1) > 127 ? 8 : 0)];
      if (!way?.length) continue;
      const at = (y * width + x) * 2;
      const sides = [at, at + 3, at + width * 2, at + 1];
      for (const [from, to] of way) next.set(sides[from] ?? 0, sides[to] ?? 0);
    }
  }
  const loops: Spot[][] = [];
  for (const start of next.keys()) {
    const loop: Spot[] = [];
    for (let side = start, to = next.get(side); to !== undefined; side = to, to = next.get(side)) {
      next.delete(side);
      const [x, y, stands] = [(side >> 1) % width, Math.floor((side >> 1) / width), side & 1];
      const [a, b] = [ink(x, y), stands ? ink(x, y + 1) : ink(x + 1, y)];
      const t = (127.5 - a) / (b - a);
      loop.push([x + (stands ? 0 : t), height - y - (stands ? t : 0)]);
    }
    if (loop.length < 8) continue;
    // Une boucle n'a pas de bout : on la coupe au point le plus éloigné de son départ.
    const [ox, oy] = loop[0] ?? [0, 0];
    const cut = loop.reduce((best, [x, y], i) => (Math.hypot(x - ox, y - oy) > Math.hypot((loop[best]?.[0] ?? 0) - ox, (loop[best]?.[1] ?? 0) - oy) ? i : best), 0);
    loops.push([...thin(loop.slice(0, cut + 1), slack).slice(0, -1), ...thin([...loop.slice(cut), [ox, oy]], slack).slice(0, -1)]);
  }
  const solid = loops.filter((loop) => area(loop) > 0).sort((a, b) => area(a) - area(b));
  const vectors = (loop: readonly Spot[]) => loop.map(([x, y]) => new THREE.Vector2(x, y));
  const shapes = solid.map((loop) => new THREE.Shape(vectors(loop)));
  for (const hole of loops.filter((loop) => area(loop) < 0)) {
    const around = solid.findIndex((loop) => within(hole[0] ?? [0, 0], loop));
    shapes[around]?.holes.push(new THREE.Path(vectors(hole)));
  }
  return shapes;
}
