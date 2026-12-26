/** flow: arranges a graph in layers. Every node has the same size: nothing to measure, everything is calculated. */

export interface FlowEdge {
  from: string;
  to: string;
}
export interface FlowPlace {
  /** Layer, from the start. */
  layer: number;
  /** Place across, in nodes. Can be fractional. */
  at: number;
}
export interface FlowRoute extends FlowEdge {
  /** True if the link goes backwards: a correction, a retry. */
  back: boolean;
  /** Places the link goes through, layer by layer, between its two ends. */
  through: FlowPlace[];
}
export interface FlowLayout {
  places: Map<string, FlowPlace>;
  routes: FlowRoute[];
  layers: number;
  low: number;
  high: number;
}

/** A slot in a layer: a node, or the place where a link going further passes through. */
interface Cell {
  key: string;
  node: boolean;
  at: number;
  up: Cell[];
  down: Cell[];
}

const mean = (cells: readonly Cell[]) => cells.reduce((sum, c) => sum + c.at, 0) / cells.length;
/** Gap between two neighboring slots: a link passing through takes less room than a node. */
const apart = (a: Cell, b: Cell) => (a.node && b.node ? 1 : a.node || b.node ? 0.72 : 0.36);

/** The links that close a loop, found by starting from the nodes nothing precedes. */
function backward(ids: readonly string[], edges: readonly FlowEdge[]): Set<FlowEdge> {
  const seen = new Map<string, "open" | "shut">();
  const back = new Set<FlowEdge>();
  const visit = (id: string) => {
    seen.set(id, "open");
    for (const edge of edges) {
      if (edge.from !== id) continue;
      if (seen.get(edge.to) === "open") back.add(edge);
      else if (!seen.has(edge.to)) visit(edge.to);
    }
    seen.set(id, "shut");
  };
  const fed = new Set(edges.map((e) => e.to));
  for (const id of [...ids.filter((i) => !fed.has(i)), ...ids]) if (!seen.has(id)) visit(id);
  return back;
}

/** Crossings between two neighboring layers. */
const crossings = (row: readonly Cell[]) => {
  const ends = row.flatMap((cell, i) => cell.down.map((d) => [i, d.at] as const));
  let count = 0;
  for (const [i, a] of ends) for (const [j, b] of ends) if (i < j && a > b) count++;
  return count;
};

/**
 * Layers: each node comes after all those that feed it. Then the order in each layer is the one that crosses the fewest links,
 * and places align with the neighbors. Unknown nodes, duplicate links and those from a node to itself are ignored.
 */
export function layoutOf(ids: readonly string[], given: readonly FlowEdge[]): FlowLayout {
  const known = new Set(ids);
  const once = new Set<string>();
  const edges = given.filter((e) => {
    const key = JSON.stringify([e.from, e.to]);
    if (e.from === e.to || !known.has(e.from) || !known.has(e.to) || once.has(key)) return false;
    once.add(key);
    return true;
  });
  const back = backward(ids, edges);
  const forward = edges.filter((e) => !back.has(e));

  const layer = new Map<string, number>(ids.map((id) => [id, 0]));
  // The longest path from the start. As many passes as there are nodes at worst, two or three usually.
  for (let moved = true; moved; ) {
    moved = false;
    for (const { from, to } of forward) {
      const least = (layer.get(from) ?? 0) + 1;
      if ((layer.get(to) ?? 0) < least) {
        layer.set(to, least);
        moved = true;
      }
    }
  }
  // A start that is only used further on moves closer to what it feeds.
  for (const id of ids) {
    const next = forward.filter((e) => e.from === id).map((e) => layer.get(e.to) ?? 0);
    if (next.length && !forward.some((e) => e.to === id)) layer.set(id, Math.max(0, Math.min(...next) - 1));
  }

  const layers = ids.length ? Math.max(...layer.values()) + 1 : 0;
  const rows: Cell[][] = Array.from({ length: layers }, () => []);
  const cells = new Map<string, Cell>();
  const add = (key: string, node: boolean, level: number) => {
    const cell: Cell = { key, node, at: rows[level]?.length ?? 0, up: [], down: [] };
    rows[level]?.push(cell);
    cells.set(key, cell);
    return cell;
  };
  for (const id of ids) add(id, true, layer.get(id) ?? 0);
  const chains = new Map<FlowEdge, { cell: Cell; layer: number }[]>();
  forward.forEach((edge, n) => {
    const [a, b] = [layer.get(edge.from) ?? 0, layer.get(edge.to) ?? 0];
    const chain = Array.from({ length: Math.max(0, b - a - 1) }, (_, i) => ({ cell: add(`${n}/${i}`, false, a + 1 + i), layer: a + 1 + i }));
    chains.set(edge, chain);
    const line = [cells.get(edge.from), ...chain.map((c) => c.cell), cells.get(edge.to)];
    line.forEach((cell, i) => {
      const next = line[i + 1];
      if (!cell || !next) return;
      cell.down.push(next);
      next.up.push(cell);
    });
  });

  // The order: each slot is placed by the average of its neighbors, going down then up. The best pass is kept.
  const rank = () => rows.forEach((row) => row.forEach((cell, i) => (cell.at = i)));
  const total = () => rows.reduce((sum, row) => sum + crossings(row), 0);
  let best = { count: total(), order: rows.map((row) => [...row]) };
  for (let turn = 0; turn < 10 && best.count > 0; turn++) {
    const down = turn % 2 === 0;
    for (const row of down ? rows : [...rows].reverse()) {
      const wish = new Map(row.map((cell) => { const near = down ? cell.up : cell.down; return [cell, near.length ? mean(near) : cell.at]; }));
      row.sort((a, b) => (wish.get(a) ?? 0) - (wish.get(b) ?? 0));
      row.forEach((cell, i) => (cell.at = i));
    }
    const count = total();
    if (count < best.count) best = { count, order: rows.map((row) => [...row]) };
  }
  best.order.forEach((row, i) => (rows[i] = row));
  rank();

  // The places: each slot aims at the middle of its neighbors, at a distance from those of its layer.
  for (let turn = 0; turn < 40; turn++) {
    for (const row of turn % 2 ? [...rows].reverse() : rows) {
      const wish = row.map((cell) => { const near = [...cell.up, ...cell.down]; return near.length ? mean(near) : cell.at; });
      const [after, before] = [[...wish], [...wish]];
      row.forEach((cell, i) => {
        const left = row[i - 1];
        if (left) after[i] = Math.max(after[i] ?? 0, (after[i - 1] ?? 0) + apart(left, cell));
      });
      for (let i = row.length - 2; i >= 0; i--) {
        const [cell, right] = [row[i], row[i + 1]];
        if (cell && right) before[i] = Math.min(before[i] ?? 0, (before[i + 1] ?? 0) - apart(cell, right));
      }
      row.forEach((cell, i) => (cell.at = ((after[i] ?? 0) + (before[i] ?? 0)) / 2));
    }
  }

  const all = [...cells.values()].map((c) => c.at);
  const places = new Map(ids.map((id) => [id, { layer: layer.get(id) ?? 0, at: cells.get(id)?.at ?? 0 }]));
  const routes = edges.map((edge) => ({ from: edge.from, to: edge.to, back: back.has(edge), through: (chains.get(edge) ?? []).map((c) => ({ layer: c.layer, at: c.cell.at })) }));
  return { places, routes, layers, low: all.length ? Math.min(...all) : 0, high: all.length ? Math.max(...all) : 0 };
}
