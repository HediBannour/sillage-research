import { dice } from "@/lib/sillage/pages/forms";

type Spot = readonly [number, number, number];

/** Ce qui fait tomber une étoffe autrement qu'une autre. */
export interface Weave {
  /** Résistance au pli, de 0 à 1. Une étoffe raide fait quelques grands plis ronds, une souple en fait beaucoup de petits. */
  stiff: number;
  /** Prise à l'air, par seconde. Une étoffe légère freine, et se gonfle. */
  air: number;
}
/** Un membre que l'étoffe ne traverse pas : ses deux bouts, et le rayon à chacun. */
export interface Limb {
  from: Spot;
  to: Spot;
  radius: readonly [number, number];
}
/** Où en est le corps à la fin de l'image. */
export interface Pose {
  /** La place d'un point de la taille, d'après son angle : 0 devant, un quart de tour à sa gauche. */
  waist: (angle: number) => Spot;
  limbs: readonly Limb[];
  wind: Spot;
  /** À 1, la jupe s'étale à plat autour de la taille, tournée de `turn`. */
  flat: number;
  turn: number;
}
export interface Skirt {
  columns: number;
  rows: number;
  /** Trois nombres par point, rang après rang, de la taille à l'ourlet. */
  at: Float64Array;
  /** Avance d'une image. Renvoie la vitesse moyenne des points, en mètres par seconde. */
  step: (delta: number, pose: Pose, weave: Weave) => number;
  /** Étale la jupe d'un coup. */
  lay: (pose: Pose) => void;
  /** Le point le plus proche d'un rayon, du côté de l'œil, ou -1. */
  find: (eye: Spot, ahead: Spot) => number;
  /** Prend l'étoffe entre deux doigts, la déplace, la lâche. */
  grip: (point: number) => void;
  carry: (to: Spot) => void;
  drop: () => void;
}
interface Threads {
  ends: Uint16Array;
  /** Longueur au carré, et part de la correction faite à chaque passage. */
  rest: Float64Array;
  hold: Float64Array;
}

const STEP = 1 / 360;
const SKIN = 0.007;

/**
 * Une jupe en cercle complet. Elle est taillée à plat, un disque percé à la taille, puis suspendue : des points reliés par des fils
 * tombent, butent sur les jambes et freinent dans l'air. Aucun pli n'est dessiné.
 */
export function circleSkirt({ columns, rows, waist, length }: { columns: number; rows: number; waist: number; length: number }): Skirt {
  const count = columns * rows;
  const [at, was, speed, facing] = Array.from({ length: 4 }, () => new Float64Array(count * 3)) as [Float64Array, Float64Array, Float64Array, Float64Array];
  const free = new Float64Array(count).fill(1).fill(0, 0, columns);
  const [ring, before] = [new Float64Array(columns * 3), new Float64Array(columns * 3)];
  const angle = (column: number) => (column / columns) * Math.PI * 2;
  const reach = (row: number) => waist + (row / (rows - 1)) * length;
  const point = (row: number, column: number) => row * columns + ((column + columns) % columns);

  /** Deux points reliés gardent la distance qu'ils ont à plat. Un fil en diagonale du tissu cède un peu : c'est le biais. */
  function tie(pairs: readonly (readonly [number, number, number, number])[]): Threads {
    const ends = new Uint16Array(pairs.length * 2);
    const rest = new Float64Array(pairs.length);
    const hold = new Float64Array(pairs.length);
    pairs.forEach(([row, column, down, across], k) => {
      const [a, b] = [angle(column), angle(column + across)];
      const [p, q] = [reach(row), reach(row + down)];
      const [x, z] = [q * Math.sin(b) - p * Math.sin(a), q * Math.cos(b) - p * Math.cos(a)];
      ends.set([point(row, column), point(row + down, column + across)], k * 2);
      rest[k] = x * x + z * z;
      hold[k] = 1 - 0.5 * Math.sin(2 * Math.atan2(x, z)) ** 2;
    });
    return { ends, rest, hold };
  }
  // Une colonne sur deux, puis les autres : deux fils voisins ne tirent jamais sur le même point l'un après l'autre, et le processeur en traite plusieurs à la fois.
  const every = (from: number, down: number, across: number) =>
    Array.from({ length: Math.max(0, rows - down - from) * columns }, (_, i) => {
      const step = (i % columns) * 2;
      return [from + Math.floor(i / columns), step < columns ? step : step - columns + 1, down, across] as const;
    });
  const threads = tie([...every(0, 1, 0), ...every(1, 0, 1), ...every(0, 1, 1), ...every(0, 1, -1)]);
  const folds = tie([...every(0, 2, 0), ...every(1, 0, 2)]);
  folds.hold.fill(1);

  // Dans ces boucles, `as number` remplace `?? 0` : l'indice est sûr par construction, et la garde triplerait le coût de chaque fil.
  function pull({ ends, rest, hold }: Threads, gain: number) {
    for (let k = 0; k < rest.length; k++) {
      const a = ends[k * 2] as number;
      const b = ends[k * 2 + 1] as number;
      const i = a * 3;
      const j = b * 3;
      const dx = (at[j] as number) - (at[i] as number);
      const dy = (at[j + 1] as number) - (at[i + 1] as number);
      const dz = (at[j + 2] as number) - (at[i + 2] as number);
      const long = rest[k] as number;
      // L'écart relatif, sans racine carrée : exact au repos, et sage quand le fil est très comprimé.
      const by = (0.5 - long / (dx * dx + dy * dy + dz * dz + long)) * (hold[k] as number) * gain;
      const fa = free[a] as number;
      const fb = free[b] as number;
      const mine = by * fa * (2 - fb);
      const yours = by * fb * (2 - fa);
      at[i] = (at[i] as number) + dx * mine;
      at[i + 1] = (at[i + 1] as number) + dy * mine;
      at[i + 2] = (at[i + 2] as number) + dz * mine;
      at[j] = (at[j] as number) - dx * yours;
      at[j + 1] = (at[j + 1] as number) - dy * yours;
      at[j + 2] = (at[j + 2] as number) - dz * yours;
    }
  }

  /** L'étoffe qui entre dans un membre ressort à sa surface, et y accroche un peu. */
  function collide([ax, ay, az]: Spot, [bx, by, bz]: Spot, ra: number, rb: number) {
    const [ex, ey, ez] = [bx - ax, by - ay, bz - az];
    const inverse = 1 / (ex * ex + ey * ey + ez * ez || 1);
    const top = Math.max(ay + ra, by + rb) + SKIN;
    const bottom = Math.min(ay - ra, by - rb) - SKIN;
    for (let i = columns * 3; i < at.length; i += 3) {
      const y = at[i + 1] as number;
      if (y > top || y < bottom) continue;
      const x = at[i] as number;
      const z = at[i + 2] as number;
      let t = ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) * inverse;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = x - ax - ex * t;
      const dy = y - ay - ey * t;
      const dz = z - az - ez * t;
      const radius = ra + (rb - ra) * t + SKIN;
      const near = dx * dx + dy * dy + dz * dz;
      if (near >= radius * radius || free[i / 3] === 0) continue;
      const far = Math.sqrt(near) || 1e-6;
      const out = (radius - far) / far;
      at[i] = x + dx * out;
      at[i + 1] = y + dy * out;
      at[i + 2] = z + dz * out;
      for (let k = i; k < i + 3; k++) was[k] = (was[k] as number) + ((at[k] as number) - (was[k] as number)) * 0.12;
    }
  }

  /** Vers où l'étoffe est tournée, point par point : l'air ne la pousse que de face. */
  function face() {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const l = point(row, column - 1) * 3;
        const r = point(row, column + 1) * 3;
        const u = point(Math.max(0, row - 1), column) * 3;
        const d = point(Math.min(rows - 1, row + 1), column) * 3;
        const ax = (at[r] as number) - (at[l] as number);
        const ay = (at[r + 1] as number) - (at[l + 1] as number);
        const az = (at[r + 2] as number) - (at[l + 2] as number);
        const bx = (at[d] as number) - (at[u] as number);
        const by = (at[d + 1] as number) - (at[u + 1] as number);
        const bz = (at[d + 2] as number) - (at[u + 2] as number);
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const i = point(row, column) * 3;
        facing[i] = nx / long;
        facing[i + 1] = ny / long;
        facing[i + 2] = nz / long;
      }
    }
  }

  /** La même jupe posée à plat, avant qu'on la tourne : deux nombres par point. */
  const pattern = new Float64Array(count * 2);
  for (let i = 0; i < count; i++) pattern.set([Math.sin(angle(i % columns)) * reach(Math.floor(i / columns)), Math.cos(angle(i % columns)) * reach(Math.floor(i / columns))], i * 2);
  function spread(turn: number, height: number, by: number) {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    for (let i = columns; i < count; i++) {
      const x = pattern[i * 2] as number;
      const z = pattern[i * 2 + 1] as number;
      const k = i * 3;
      at[k] = (at[k] as number) + (x * cos + z * sin - (at[k] as number)) * by;
      at[k + 1] = (at[k + 1] as number) + (height - (at[k + 1] as number)) * by;
      at[k + 2] = (at[k + 2] as number) + (z * cos - x * sin - (at[k + 2] as number)) * by;
    }
  }
  const held: { point: number; dx: number; dy: number; dz: number }[] = [];
  let goal: Spot = [0, 0, 0];
  let old: readonly Limb[] = [];
  let left = 0;
  let begun = false;

  function start(pose: Pose) {
    begun = true;
    const roll = dice(11);
    old = pose.limbs;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = pose.waist(angle(i % columns));
      const down = (Math.floor(i / columns) / (rows - 1)) * length;
      const a = angle(i % columns) + pose.turn;
      const out = i < columns ? 0 : down * 0.5 + (roll() - 0.5) * 0.02;
      at.set([x + Math.sin(a) * out, y - down * 0.85, z + Math.cos(a) * out], i * 3);
    }
    before.set(at.subarray(0, columns * 3));
    face();
  }

  return {
    columns,
    rows,
    at,
    step(delta, pose, { stiff, air }) {
      if (!begun) start(pose);
      left = Math.min(left + delta, STEP * 14);
      const times = Math.floor(left / STEP);
      left -= times * STEP;
      for (let c = 0; c < columns; c++) ring.set(pose.waist(angle(c)), c * 3);
      const height = ring[1] ?? 0;
      const [wx, wy, wz] = pose.wind;
      const grip = 1 - Math.exp(-air * STEP);
      const calm = Math.exp(-0.35 * STEP);
      const lay = pose.flat * 0.04;
      const fall = 9.81 * (1 - pose.flat) * STEP;
      let sum = 0;
      for (let s = 1; s <= times; s++) {
        const t = s / times;
        for (let i = 0; i < columns * 3; i++) at[i] = (before[i] as number) + ((ring[i] as number) - (before[i] as number)) * t;
        for (let i = columns * 3; i < at.length; i += 3) {
          const vx = speed[i] as number;
          const vy = speed[i + 1] as number;
          const vz = speed[i + 2] as number;
          const nx = facing[i] as number;
          const ny = facing[i + 1] as number;
          const nz = facing[i + 2] as number;
          const push = ((vx - wx) * nx + (vy - wy) * ny + (vz - wz) * nz) * grip;
          const x = at[i] as number;
          const y = at[i + 1] as number;
          const z = at[i + 2] as number;
          was[i] = x;
          was[i + 1] = y;
          was[i + 2] = z;
          at[i] = x + (vx - nx * push) * calm * STEP;
          at[i + 1] = Math.max(0.004, y + ((vy - ny * push) * calm - fall) * STEP);
          at[i + 2] = z + (vz - nz * push) * calm * STEP;
        }
        if (lay > 0) spread(pose.turn, height, lay);
        for (const { point: i, dx, dy, dz } of held) {
          [goal[0] + dx, goal[1] + dy, goal[2] + dz].forEach((to, k) => {
            const gap = to - (at[i * 3 + k] as number);
            at[i * 3 + k] = (at[i * 3 + k] as number) + Math.max(-0.012, Math.min(0.012, gap * 0.12));
          });
        }
        pull(threads, 1);
        pull(folds, stiff * stiff);
        if (pose.flat < 0.5) {
          pose.limbs.forEach(({ from, to, radius }, i) => {
            const past = old[i] ?? { from, to };
            const mid = (a: Spot, b: Spot): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
            collide(mid(past.from, from), mid(past.to, to), ...radius);
          });
        }
        for (let i = columns * 3; i < at.length; i++) speed[i] = ((at[i] as number) - (was[i] as number)) / STEP;
        for (const { point: i } of held) {
          speed.fill(0, i * 3, i * 3 + 3);
        }
      }
      if (times > 0) {
        before.set(ring);
        old = pose.limbs;
        face();
      }
      for (let i = columns * 3; i < at.length; i += 3) sum += Math.abs(speed[i] ?? 0) + Math.abs(speed[i + 1] ?? 0) + Math.abs(speed[i + 2] ?? 0);
      return sum / count;
    },
    lay(pose) {
      begun = true;
      old = pose.limbs;
      for (let i = 0; i < columns; i++) at.set(pose.waist(angle(i)), i * 3);
      spread(pose.turn, pose.waist(0)[1], 1);
      before.set(at.subarray(0, columns * 3));
      speed.fill(0);
      face();
    },
    find([ox, oy, oz], [dx, dy, dz]) {
      let [best, near] = [-1, Infinity];
      for (let i = columns; i < count; i++) {
        const [x, y, z] = [(at[i * 3] ?? 0) - ox, (at[i * 3 + 1] ?? 0) - oy, (at[i * 3 + 2] ?? 0) - oz];
        const deep = x * dx + y * dy + z * dz;
        const aside = Math.hypot(x - dx * deep, y - dy * deep, z - dz * deep);
        if (aside < 0.035 && deep + aside * 4 < near) [best, near] = [i, deep + aside * 4];
      }
      return best;
    },
    grip(center) {
      this.drop();
      const [row, column] = [Math.floor(center / columns), center % columns];
      goal = [at[center * 3] ?? 0, at[center * 3 + 1] ?? 0, at[center * 3 + 2] ?? 0];
      for (let r = Math.max(1, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
        for (let c = column - 1; c <= column + 1; c++) {
          const i = point(r, c);
          free[i] = 0;
          held.push({ point: i, dx: ((at[i * 3] ?? 0) - goal[0]) * 0.6, dy: ((at[i * 3 + 1] ?? 0) - goal[1]) * 0.6, dz: ((at[i * 3 + 2] ?? 0) - goal[2]) * 0.6 });
        }
      }
    },
    carry(to) {
      goal = to;
    },
    drop() {
      for (const { point: i } of held.splice(0)) free[i] = 1;
    },
  };
}
