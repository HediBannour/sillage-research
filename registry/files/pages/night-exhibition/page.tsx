"use client";

import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/eb-garamond/index.css";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from "react";
import { clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";
import { chance, engrave, grain, rough, type Cut, type Slab } from "@/lib/sillage/pages/relief";

const NIGHT = { "--wall": "#000000", "--ink": "#f0e6d4", "--plate": "#26221c", "--lamp": "#ffd08a" } as CSSProperties;
const DAY = { "--wall": "#b4c4bf", "--ink": "#14110c", "--plate": "#f7f5ef", "--lamp": "#ffd08a" } as CSSProperties;

/** Le titre taillé dans la première pierre, une ligne par mot. */
const TITLE = ["NUIT", "RASANTE"] as const;
const FACE = '600 SIZEpx "EB Garamond Variable", "EB Garamond", Georgia, serif';
/** Les pigments : bleu, vert, ocre jaune, ocre rouge et noir de charbon. */
const [BLUE, GREEN, YELLOW, RED, BLACK] = ["#1f66b4", "#2f9c74", "#f2a71f", "#c43d1d", "#2e2822"] as const;

/** Pose un tracé : tourné, agrandi, retourné, déplacé. Chaque paire « x y » du tracé est un point. */
const put = (path: string, x: number, y: number, size = 1, turn = 0, flip: 1 | -1 = 1) => {
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
  return path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, u: string, v: string) => {
    const [a, b] = [Number(u) * flip, Number(v)];
    return `${(x + a * c - b * s).toFixed(1)} ${(y + a * s + b * c).toFixed(1)}`;
  });
};
/** Un pétale, une plume ou une feuille, du pied à la pointe. */
const leaf = (long: number, wide: number) =>
  `M 0 0 C ${-wide} ${-long * 0.3} ${-wide * 0.8} ${-long * 0.75} 0 ${-long} C ${wide * 0.8} ${-long * 0.75} ${wide} ${-long * 0.3} 0 0 Z`;
const disc = (r: number) => {
  const k = r * 0.552;
  return `M ${-r} 0 C ${-r} ${-k} ${-k} ${-r} 0 ${-r} C ${k} ${-r} ${r} ${-k} ${r} 0 C ${r} ${k} ${k} ${r} 0 ${r} C ${-k} ${r} ${-r} ${k} ${-r} 0 Z`;
};
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const star = `M ${range(10).map((i) => {
  const [r, a] = [i % 2 ? 0.27 : 1, (i / 10) * Math.PI * 2];
  return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`;
}).join(" L ")} Z`;
/** L'eau s'écrit en zigzags, comme dans l'écriture égyptienne. */
const ripple = (wide: number, y: number, step: number, tall: number) =>
  `M ${range(Math.ceil(wide / step) + 1).map((i) => `${(i * step).toFixed(1)} ${(y + (i % 2 ? -tall : tall)).toFixed(1)}`).join(" L ")}`;

/** Les coups de ciseau du fond, rangés par gestes, et une fissure qui traverse la dalle. */
function wear(wide: number, seed: number): Slab["scratches"] {
  const next = chance(seed);
  const strokes = range(Math.round(wide / 2.3)).map(() => {
    const [x, y, turn, gap] = [next() * wide, next() * 300, -0.9 + (next() - 0.5) * 1.5, 2.2 + next() * 1.6];
    return range(3 + Math.floor(next() * 5)).map((i) => {
      const [long, slide] = [6 + next() * 12, (next() - 0.5) * 5];
      const [u, v] = [x - Math.sin(turn) * i * gap + Math.cos(turn) * slide, y + Math.cos(turn) * i * gap + Math.sin(turn) * slide];
      return `M ${u.toFixed(1)} ${v.toFixed(1)} L ${(u + Math.cos(turn) * long).toFixed(1)} ${(v + Math.sin(turn) * long).toFixed(1)}`;
    }).join(" ");
  }).join(" ");
  const crack = (x: number, y: number, turn: number) => {
    let line = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let i = 0; i < 46; i++) {
      const a = turn + (next() - 0.5) * 1.5;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      line += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return line;
  };
  return [
    [strokes, 1.5, 0.075],
    [crack(wide * (0.55 + next() * 0.35), -4, 1.9), 0.9, 0.75],
  ];
}

const DUCK = {
  tail: "M -36 2 C -50 -6 -62 -11 -78 -13 L -75 -6 L -82 -1 L -77 4 L -80 12 C -64 13 -50 11 -36 8 Z",
  tailMarks: "M -40 4 L -74 -9 M -40 5 L -78 -1 M -40 6 L -75 8",
  wing: "M 24 -4 C 31 -26 25 -48 8 -64 C -6 -78 -28 -88 -54 -91 C -48 -85 -45 -81 -44 -76 C -50 -77 -54 -77 -59 -75 C -51 -70 -46 -66 -44 -61 C -49 -62 -53 -61 -57 -58 C -48 -54 -42 -49 -39 -44 C -43 -44 -47 -43 -50 -40 C -38 -33 -26 -20 -18 -2 Z",
  wingMarks: "M 15 -6 C 19 -28 12 -46 -2 -58 C -14 -68 -28 -74 -44 -76 M 5 -5 C 7 -24 0 -38 -12 -47 C -20 -53 -30 -58 -44 -61 M -8 -44 L -39 -44 M -2 -36 L -46 -40 M 2 -28 L -34 -32 M 4 -20 L -27 -23 M 5 -12 L -22 -13 M 20 -30 L 13 -28 M 17 -42 L 8 -38 M 8 -53 L 0 -48 M -6 -64 L -11 -57",
  body: "M -42 6 C -32 -10 -4 -16 20 -12 C 34 -10 42 -14 52 -20 C 58 -24 66 -27 73 -24 C 78 -22 82 -19 95 -16 C 96 -14 95 -13 92 -13 L 79 -13 C 73 -11 67 -10 61 -5 C 51 4 36 13 14 15 C -10 17 -32 14 -42 6 Z",
  bodyMarks: "M 73 -19 L 74.4 -19 M 46 -17 C 51 -12 52 -8 50 1 M 42 -15 C 47 -10 48 -6 46 4 M 82 -18 L 94 -15 M 30 -4 L 26 0 M 22 -7 L 18 -3 M 22 3 L 18 7 M 12 -8 L 8 -4 M 12 2 L 8 6 M 2 -9 L -2 -5 M 2 1 L -2 5 M -9 -8 L -13 -4 M -9 2 L -13 6 M -21 -4 L -25 0 M -21 5 L -25 9",
} as const;
/** L'aile du dessous est celle du dessus, retournée. */
const under = (path: string) => path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, u: string, v: string) => `${u} ${(-Number(v)).toFixed(1)}`);
const duck = (x: number, y: number, size: number, turn: number, flip: 1 | -1): Cut[] => {
  const at = (path: string) => put(path, x, y, size, turn, flip);
  const thin = 1.5 * size;
  return [
    { path: at(DUCK.tail), marks: at(DUCK.tailMarks), pen: thin, depth: 3.4, round: 7, paint: BLACK, ink: "#d8cbb4" },
    { path: at(put(DUCK.wing, 0, 0)), marks: at(DUCK.wingMarks), pen: thin, depth: 4.4, round: 12, paint: BLUE },
    { path: at(put(under(DUCK.wing), -2, 4, 0.86, -0.1)), marks: at(put(under(DUCK.wingMarks), -2, 4, 0.86, -0.1)), pen: thin, depth: 4.4, round: 12, paint: GREEN },
    { path: at(DUCK.body), marks: at(DUCK.bodyMarks), pen: thin, depth: 5, round: 12, paint: YELLOW },
  ];
};

const UMBEL = "M 0 2 C -5 -10 -16 -24 -37 -36 C -18 -46 18 -46 37 -36 C 16 -24 5 -10 0 2 Z";
const UMBEL_MARKS = `${range(11).map((i) => `M ${(i - 5) * 0.7} -7 C ${(i - 5) * 2} -20 ${(i - 5) * 4.4} -30 ${(i - 5) * 7} -42`).join(" ")} M -30 -36 C -14 -41 14 -41 30 -36`;
const SHEATH = "M -4 4 C -9 -8 -14 -14 -17 -20 C -10 -17 -7 -14 -5 -11 C -4 -16 -2 -20 0 -24 C 2 -20 4 -16 5 -11 C 7 -14 10 -17 17 -20 C 14 -14 9 -8 4 4 Z";
/** Une tige de papyrus et sa tête. `open` à faux donne un bouton. */
const papyrus = (x: number, foot: number, top: number, lean: number, size: number, open: boolean): Cut[] => {
  const head = x + lean;
  const stem = `M ${x - 1.9} ${foot} C ${x - 1.9} ${(foot + top) / 2} ${head - 1.6} ${top + 40} ${head - 1.4} ${top} L ${head + 1.4} ${top} C ${head + 1.6} ${top + 40} ${x + 1.9} ${(foot + top) / 2} ${x + 1.9} ${foot} Z`;
  const turn = lean * 0.012;
  if (!open) return [{ path: stem, depth: 3, round: 2, paint: GREEN }, { path: put(leaf(34, 9), head, top + 3, size, turn), marks: put("M 0 -3 L 0 -30 M -3 -6 C -5 -14 -4 -22 -1 -30 M 3 -6 C 5 -14 4 -22 1 -30", head, top + 3, size, turn), depth: 4, round: 6, paint: GREEN }];
  return [
    { path: stem, depth: 3, round: 2, paint: GREEN },
    { path: put(UMBEL, head, top, size, turn), marks: put(UMBEL_MARKS, head, top, size, turn), depth: 4.6, round: 15, paint: GREEN },
    { path: put(SHEATH, head, top, size, turn), depth: 3, round: 4, paint: YELLOW },
  ];
};

const HERON = {
  legs: [
    "M 100 154 L 105 153 C 107 166 108 178 109 190 L 109 212 L 119 216 L 118 218 L 104 218 L 105 191 C 103 178 101 166 100 154 Z",
    "M 113 151 L 118 149 C 122 164 126 178 128 190 L 128 212 L 138 216 L 137 218 L 123 218 L 124 191 C 121 178 117 164 113 151 Z",
  ],
  neck: "M 116 126 C 110 110 116 99 125 91 C 133 83 135 76 129 70 C 125 64 127 56 136 53 C 145 50 152 54 157 59 L 192 70 L 157 69 C 151 73 147 77 146 83 C 144 95 133 101 133 111 C 133 119 139 126 141 134 Z",
  neckMarks: "M 142 61 L 143.4 61 M 157 64 L 188 69.6 M 121 106 C 124 109 128 110 131 110 M 119 112 C 122 115 127 116 131 116",
  plumes: ["M 134 56 C 117 49 101 56 88 76 C 102 63 117 59 132 62 Z", "M 131 61 C 117 61 105 72 97 94 C 107 78 119 70 131 67 Z"],
  body: "M 135 110 C 148 121 146 145 125 158 C 108 168 84 171 48 190 C 53 176 62 166 71 155 C 84 135 104 109 135 110 Z",
  bodyMarks: "M 128 119 C 108 122 92 136 82 156 M 134 128 C 116 130 102 142 94 160 M 112 127 L 92 150 M 122 130 L 104 154 M 130 134 L 116 158 M 98 138 L 60 180 M 90 148 L 56 184 M 100 154 L 66 176 M 137 122 L 134 125 M 140 130 L 137 133 M 139 139 L 135 142 M 133 147 L 129 150",
} as const;
const HULL = "M 14 178 C 20 197 34 214 62 219 C 96 225 130 225 164 219 C 192 214 206 197 212 178 C 219 206 204 235 166 241 C 132 246 92 246 60 241 C 22 235 7 206 14 178 Z";
const HULL_MARKS = "M 20 204 C 34 222 60 229 113 230 C 166 229 192 222 206 204 M 24 216 C 42 230 70 236 113 236 C 156 236 184 230 202 216 M 40 206 L 34 228 M 45 208 L 39 231 M 84 222 L 82 244 M 90 222 L 88 244 M 136 222 L 138 244 M 142 222 L 144 244 M 181 208 L 187 231 M 186 206 L 192 228";

const FISH = {
  fins: ["M 24 -20 C 14 -40 -10 -45 -37 -36 C -35 -29 -36 -23 -39 -12 C -24 -24 0 -27 24 -20 Z", "M 12 22 C 9 32 0 40 -11 40 C -10 33 -9 28 -8 23 Z", "M -16 21 C -20 32 -31 37 -41 34 C -38 26 -35 19 -31 13 Z"],
  finMarks: "M 16 -22 L 8 -40 M 8 -23 L -3 -43 M -1 -24 L -14 -43 M -10 -23 L -23 -41 M -19 -21 L -30 -39 M -28 -18 L -37 -34 M 6 24 L -2 38 M 0 24 L -8 38 M -21 20 L -30 35 M -26 17 L -37 33",
  body: "M 48 1 C 41 -14 18 -27 -8 -26 C -26 -25 -38 -14 -46 -5 C -52 -11 -58 -17 -66 -23 C -63 -8 -63 7 -66 21 C -58 15 -52 9 -46 4 C -36 16 -22 24 -4 24 C 20 24 40 15 48 1 Z",
  bodyMarks: `${range(7).flatMap((i) => range(7).map((j) => {
    const [x, y] = [17 - i * 9, -27 + j * 9 + (i % 2 ? 4.5 : 0)];
    return `M ${x} ${y} C ${x - 6} ${y + 1.5} ${x - 6} ${y + 7.5} ${x} ${y + 9}`;
  })).join(" ")} M 27 -20 C 18 -9 18 9 26 19 M 34 -5 L 35.6 -5 M 48 2 L 41 4 M -50 -4 L -62 -14 M -51 0 L -63 -1 M -50 3 L -62 13`,
  arm: "M 15 5 C 6 -2 -6 -2 -13 6 C -5 12 7 13 15 5 Z",
} as const;
const fish = (x: number, y: number, size: number, turn: number, flip: 1 | -1): Cut[] => {
  const at = (path: string) => put(path, x, y, size, turn, flip);
  const thin = 1.2 * size;
  return [
    ...FISH.fins.map((path): Cut => ({ path: at(path), marks: at(FISH.finMarks), pen: thin, depth: 3.6, round: 7, paint: RED })),
    { path: at(FISH.body), marks: at(FISH.bodyMarks), pen: thin, depth: 5.4, round: 18, paint: BLUE },
    { path: at(FISH.arm), depth: 2.6, round: 4, paint: YELLOW },
  ];
};
const lotus = (x: number, y: number, size: number, turn: number): Cut[] => {
  const petal = (a: number, long: number, wide: number, paint: string): Cut => {
    const place = (path: string) => put(put(path, 0, 0, 1, a), x, y, size, turn);
    return { path: place(leaf(long, wide)), marks: place(`M 0 -8 L 0 ${-long + 8}`), pen: size, depth: 4, round: 7, paint };
  };
  return [
    { path: put("M -1.6 0 C 0 24 6 44 14 70 L 18 70 C 9 44 4 24 1.6 0 Z", x, y, size, turn), depth: 3, round: 2, paint: GREEN },
    ...[-0.26, 0.26, -0.74, 0.74].map((a) => petal(a, 45, 10, "#ffffff")),
    ...[-1.05, 1.05, -0.5, 0.5, 0].map((a) => petal(a, a === 0 ? 50 : 46, 12, a === 0 || Math.abs(a) > 1 ? GREEN : BLUE)),
  ];
};

const SCARAB = {
  wing: "M 20 -8 C 52 -20 86 -32 116 -60 C 134 -76 146 -92 152 -112 C 162 -86 157 -52 138 -24 C 118 4 84 23 54 30 C 40 33 28 29 18 22 Z",
  wingMarks: `M 22 -1 C 54 -11 88 -23 118 -48 C 136 -62 146 -78 153 -96 M 22 8 C 54 0 86 -11 114 -32 C 134 -48 146 -64 156 -82 ${range(13).map((i) => {
    const t = i / 12;
    return `M ${(30 + t * 118).toFixed(1)} ${(4 - t * 26 - t * t * 58).toFixed(1)} L ${(27 + t * 126).toFixed(1)} ${(46 - t * 10 - t * t * 58).toFixed(1)}`;
  }).join(" ")} ${range(16).map((i) => {
    const t = i / 15;
    return `M ${(26 + t * 122).toFixed(1)} ${(-9 - t * 24 - t * t * 66).toFixed(1)} L ${(27 + t * 122).toFixed(1)} ${(-1 - t * 22 - t * t * 64).toFixed(1)}`;
  }).join(" ")}`,
  legs: [
    "M 14 -24 C 27 -34 29 -52 17 -66 L 23 -70 C 38 -54 36 -34 20 -20 Z",
    "M 24 24 C 38 32 42 48 32 64 L 38 67 C 51 48 46 28 26 16 Z",
  ],
  shell: "M -24 -3 C -31 20 -23 48 0 58 C 23 48 31 20 24 -3 C 14 4 -14 4 -24 -3 Z",
  shellMarks: "M 0 2 L 0 56 M -9 3 C -13 22 -11 40 -3 54 M 9 3 C 13 22 11 40 3 54 M -17 1 C -22 20 -18 38 -8 50 M 17 1 C 22 20 18 38 8 50",
  chest: "M -25 -6 C -27 -20 -14 -29 0 -29 C 14 -29 27 -20 25 -6 C 12 1 -12 1 -25 -6 Z",
  chestMarks: "M -20 -11 C -10 -5 10 -5 20 -11 M 0 -26 L 0 -8",
  head: "M -17 -24 L -21 -38 L -13 -36 L -9 -46 L 0 -40 L 9 -46 L 13 -36 L 21 -38 L 17 -24 Z",
  headMarks: "M -7 -33 L -5.6 -33 M 5.6 -33 L 7 -33",
} as const;

type Points = readonly (readonly [number, number])[];
/** Une pierre : sa silhouette de coin en coin, de 0 à 1, puis ce qu'on y taille. */
const STONES: readonly { shape: Points; seed: number; carve: (wide: number) => Pick<Slab, "cuts" | "ground"> & { lines?: Slab["scratches"] } }[] = [
  {
    seed: 11,
    shape: [[-0.1, 0.015], [0.31, 0.01], [0.74, 0.02], [1.1, 0.01], [1.1, 0.86], [0.83, 0.98], [0.66, 0.9], [0.4, 0.985], [0.17, 0.89], [-0.1, 0.96]],
    carve: (wide) => {
      const size = Math.min(128, (wide * 0.9) / 4.75);
      const [first, second] = [150 - size * 0.08, 150 + size * 0.86];
      const words: Cut[] = [
        { word: [TITLE[0], wide * 0.05, first, size, FACE], depth: 9 },
        { word: [TITLE[1], wide * 0.95 - size * 4.75, second, size, FACE], depth: 9 },
      ];
      const next = chance(5);
      const gap = 31;
      const stars = range(11).flatMap((row) => range(Math.ceil(wide / gap) + 1).flatMap((column): Cut[] => {
        const [x, y] = [column * gap + (row % 2 ? gap / 2 : 0), 14 + row * gap * 0.87];
        const free = (left: number, right: number, base: number) => x < left - 13 || x > right + 13 || y < base - size * 0.66 - 12 || y > base + 11;
        if (!free(wide * 0.05, wide * 0.05 + size * 2.75, first) || !free(wide * 0.95 - size * 4.75, wide * 0.95, second)) return [];
        return [{ path: put(star, x + next() - 0.5, y + next() - 0.5, 11 + next(), (next() - 0.5) * 0.3), depth: 3.4, round: 5, paint: YELLOW }];
      }));
      return { cuts: [...stars, ...words], ground: BLUE };
    },
  },
  {
    seed: 23,
    shape: [[0.03, 0.12], [0.24, 0.02], [0.66, 0.05], [0.97, 0.01], [0.985, 0.42], [0.93, 0.7], [0.98, 0.97], [0.52, 0.985], [0.2, 0.94], [0.015, 0.98], [0.05, 0.52]],
    carve: (wide) => {
      const count = Math.round(wide / 42);
      const next = chance(9);
      const stems = range(count).flatMap((i) => {
        const t = (i + 0.5) / count;
        const away = t * 2 - 1;
        const tall = i % 2 ? 0 : 1;
        return papyrus(t * wide * 0.9 + wide * 0.05, 320, 214 - tall * 34 + away * away * 26 + next() * 10, away * 22, 0.82 + 0.1 * tall, i % 3 !== 1);
      });
      return { cuts: [...stems, ...duck(wide * 0.34, 92, 0.95, -0.2, 1), ...duck(wide * 0.78, 76, 0.66, 0.16, -1)] };
    },
  },
  {
    seed: 37,
    shape: [[0.1, 0.03], [0.46, 0.005], [0.9, 0.05], [0.985, 0.3], [0.95, 0.62], [0.99, 0.96], [0.6, 0.99], [0.3, 0.95], [0.02, 0.985], [0.05, 0.6], [0.01, 0.3]],
    carve: (wide) => {
      const side = (wide - 225) / 2;
      const at = (path: string) => put(path, side, 6);
      const thin = 1.3;
      return {
        cuts: [
          { path: at(put(disc(18), 138, 27)), depth: 5, round: 16, paint: RED },
          ...HERON.legs.map((path): Cut => ({ path: at(path), depth: 3.6, round: 3, paint: RED })),
          ...HERON.plumes.map((path): Cut => ({ path: at(path), depth: 3, round: 3, paint: BLACK })),
          { path: at(HERON.neck), marks: at(HERON.neckMarks), pen: thin, depth: 4.8, round: 9, paint: "#ffffff", ink: BLACK },
          { path: at(HERON.body), marks: at(HERON.bodyMarks), pen: thin, depth: 5, round: 17, paint: BLUE },
          { path: at(HULL), marks: at(HULL_MARKS), pen: thin, depth: 5, round: 11, paint: GREEN, ink: BLACK },
          { path: at(put(UMBEL, 14, 181, 0.52, -0.35)), marks: at(put(UMBEL_MARKS, 14, 181, 0.52, -0.35)), pen: 0.9, depth: 4, round: 8, paint: GREEN },
          { path: at(put(UMBEL, 212, 181, 0.52, 0.35)), marks: at(put(UMBEL_MARKS, 212, 181, 0.52, 0.35)), pen: 0.9, depth: 4, round: 8, paint: GREEN },
        ],
        lines: range(4).map((i) => [ripple(wide, 259 + i * 9, 5.6, 2.6), 1.5, 0.9, BLUE] as const),
      };
    },
  },
  {
    seed: 41,
    shape: [[-0.1, 0.04], [0.22, 0.09], [0.45, 0.02], [0.8, 0.07], [1.1, 0.03], [1.1, 0.97], [0.7, 0.93], [0.52, 0.985], [0.26, 0.91], [-0.1, 0.96]],
    carve: (wide) => {
      const count = Math.max(1, Math.round(wide / 236));
      const step = wide / count;
      return {
        cuts: range(count).flatMap((i) => [
          ...lotus(step * (i + 0.94), 146 - (i % 2) * 14, 1.36, i % 2 ? 0.12 : -0.1),
          ...fish(step * (i + 0.42), 142 + (i % 2) * 14, 1.42, i % 2 ? 0.06 : -0.07, i % 3 === 1 ? -1 : 1),
        ]),
        lines: [27, 35, 43, 255, 263, 271].map((y) => [ripple(wide, y, 6.4, 2.8), 1.5, 0.9, BLUE] as const),
      };
    },
  },
  {
    seed: 59,
    shape: [[0.02, 0.1], [0.2, 0.02], [0.5, 0.04], [0.82, 0.01], [0.985, 0.13], [0.96, 0.5], [0.985, 0.8], [0.8, 0.98], [0.52, 0.94], [0.22, 0.99], [0.01, 0.82], [0.04, 0.48]],
    carve: (wide) => {
      const size = Math.min(1.42, wide / 352);
      const side = (path: string, flip: 1 | -1) => put(path, wide / 2, 172, size, 0, flip);
      const both = (path: string, cut: Omit<Cut, "path">, marks?: string): Cut[] =>
        ([1, -1] as const).map((flip) => ({ ...cut, path: side(path, flip), marks: marks && side(marks, flip) }));
      return {
        cuts: [
          ...both(SCARAB.wing, { pen: 1.4, depth: 5, round: 16, paint: BLUE, ink: YELLOW }, SCARAB.wingMarks),
          { path: side(put(disc(23), 0, -84), 1), depth: 5.4, round: 22, paint: RED },
          ...SCARAB.legs.flatMap((path) => both(path, { depth: 4, round: 4, paint: BLACK })),
          { path: side(SCARAB.shell, 1), marks: side(SCARAB.shellMarks, 1), pen: 1.6, depth: 6, round: 24, paint: GREEN, ink: BLACK },
          { path: side(SCARAB.head, 1), marks: side(SCARAB.headMarks, 1), pen: 2.6, depth: 4.4, round: 7, paint: BLACK },
          { path: side(SCARAB.chest, 1), marks: side(SCARAB.chestMarks, 1), pen: 1.4, depth: 5.4, round: 15, paint: YELLOW, ink: BLACK },
        ],
      };
    },
  },
];
/** Où attend la lampe devant chaque pierre, de 0 à 1 : à côté, pour que la lumière arrive de profil. */
const SPOTS = [[-0.03, 0.98], [0.1, -0.07], [1.12, 0.2], [-0.02, -0.06], [0.5, -0.16]] as const;
/** Sa hauteur, en part de celle que la personne règle : le mur du titre est grand, elle s'écarte. */
const LIFTS = [2.6, 1, 1.5, 2.2, 1.7] as const;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DArray;
uniform vec2 uRes;
uniform vec3 uLamp;
uniform float uRoom, uCm;
uniform vec4 uBox[3];
uniform float uLayer[3];
uniform sampler2DArray uRelief, uPaint;
uniform sampler2D uGrain;
uniform vec3 uDay;
out vec4 color;

const vec3 WARM = vec3(1.0, 0.8, 0.55);
const float THICK = 4.0;

float noise() { return fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 inside(vec4 box, vec2 at) { return vec2((at.x - box.x) / box.z, (box.y - at.y) / box.w); }

// La lampe est une petite boule : sa lumière baisse avec la distance, et une surface la reçoit selon son angle.
vec3 lamp(vec3 at, vec3 n) {
  vec3 to = uLamp - at;
  float far = length(to);
  float reach = far / (uCm * 24.0);
  return WARM * max(dot(n, to / far), 0.0) * 6.4 / (0.7 + reach * reach);
}

vec3 stone(vec4 box, vec2 uv, float layer, float seed) {
  float unit = box.w / 300.0;
  vec2 p = uv * box.zw / unit;
  vec4 rel = textureLod(uRelief, vec3(uv, layer), 0.0);
  vec4 fine = texture(uGrain, p / 113.0 + layer * 0.37);
  vec4 wide = texture(uGrain, p.yx / 391.0 + layer * 0.61);
  vec2 slope = rel.yz + fine.yz * (0.009 + 0.055 * rel.w) + wide.yz * 0.006;
  vec3 n = normalize(vec3(-slope.x, slope.y, 1.0));
  vec3 at = vec3(gl_FragCoord.xy, rel.x * unit);

  // On remonte vers la lampe : tout ce qui dépasse du rayon la cache un peu.
  float light = 1.0;
  vec2 goal = inside(box, uLamp.xy);
  float end = clamp((0.5 * unit - at.z) / max(uLamp.z - at.z, 1.0), 0.0, 1.0);
  float bulb = min(uCm * 1.6, uLamp.z * 0.4);
  for (int i = 0; i < 16; i++) {
    float t = end * (float(i) + 0.3 + seed) / 16.0;
    float h = textureLod(uRelief, vec3(mix(uv, goal, t), layer), 0.0).x * unit;
    light = min(light, 0.5 + 0.5 * (mix(at.z, uLamp.z, t) - h) / (bulb * t + 0.35));
  }
  light = smoothstep(0.0, 1.0, light);

  vec3 bare = mix(vec3(0.8, 0.72, 0.6), vec3(0.62, 0.51, 0.39), smoothstep(-0.25, 0.4, wide.w));
  bare *= 1.0 - 0.28 * smoothstep(0.12, 0.5, fine.x) - 0.1 * rel.w;
  vec3 paint = pow(texture(uPaint, vec3(uv, layer)).rgb, vec3(2.2));
  // La peinture a tenu au fond des creux, et ne se voit bien que de face.
  float flake = wide.w * 0.9 + fine.w * 0.42 + fine.x * 0.3;
  float kept = smoothstep(0.05, 0.0, flake - 0.13 + rel.x * 0.05) * (0.88 + 0.2 * fine.w) * (1.0 - smoothstep(0.1, 0.4, rel.w));
  float faced = normalize(uLamp - at).z;
  vec3 body = bare * mix(vec3(1.0), paint, kept * mix(0.2 + 0.6 * faced * faced, 1.0, uRoom));

  float open = 1.0 + 0.055 * rel.x;
  vec3 dark = lamp(at, n) * light * (1.0 - 0.75 * uRoom) + vec3(0.005, 0.006, 0.009) * open;
  vec3 day = vec3(1.02, 1.0, 0.96) * (0.3 + 0.85 * max(dot(n, normalize(vec3(-0.25, 0.45, 1.0))), 0.0)) * open;
  return body * (dark + day * uRoom * 0.92);
}

void main() {
  float seed = noise();
  vec2 frag = gl_FragCoord.xy;
  vec4 plaster = texture(uGrain, frag / 420.0);
  vec3 n = normalize(vec3(-plaster.y * 0.004, plaster.z * 0.004, 1.0));
  vec3 at = vec3(frag, -THICK * uCm);
  float lit = 1.0, drop = 0.0, pool = 0.0;
  vec3 slab = vec3(0.0);
  float cover = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 box = uBox[i];
    float layer = uLayer[i];
    if (layer < 0.0) continue;
    vec2 uv = inside(box, frag);
    if (all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
      cover = texture(uPaint, vec3(uv, layer)).a;
      if (cover > 0.004) slab = stone(box, uv, layer, seed);
    }
    if (cover > 0.996) break;
    vec2 off = (frag - vec2(box.x + box.z * 0.5, box.y - box.w * 0.4)) / (box.zw * 0.5 + uCm * 9.0);
    pool = max(pool, exp(-dot(off, off) * 0.8));
    // L'ombre de la dalle sur le mur : on suit le rayon tant qu'il passe derrière sa face.
    vec2 goal = inside(box, uLamp.xy);
    float end = THICK * uCm / (THICK * uCm + uLamp.z);
    float blur = log2(max(uCm * 0.8 * float(textureSize(uPaint, 0).y) / box.w, 1.0));
    for (int j = 0; j < 8; j++) {
      float t = end * (j == 7 ? 1.0 : (float(j) + seed) / 8.0);
      vec2 q = mix(uv, goal, t);
      vec2 edge = smoothstep(vec2(-0.004), vec2(0.004), q) * smoothstep(vec2(-0.004), vec2(0.004), 1.0 - q);
      lit = min(lit, 1.0 - edge.x * edge.y * textureLod(uPaint, vec3(q, layer), blur * t / end).a);
    }
    vec2 low = uv - vec2(-0.6, 1.6) * uCm / box.zw;
    vec2 edge = smoothstep(vec2(-0.03), vec2(0.03), low) * smoothstep(vec2(-0.03), vec2(0.03), 1.0 - low);
    drop = max(drop, edge.x * edge.y * textureLod(uPaint, vec3(low, layer), 5.0).a);
  }
  vec3 night = lamp(at, n) * lit * vec3(0.03, 0.028, 0.027) * (1.0 - uRoom);
  vec3 day = -log(1.0 - uDay) / 1.5 * (0.82 + 0.34 * pool) * (1.0 - 0.5 * drop) * (1.0 + 0.8 * n.x);
  vec3 wall = night + day * uRoom;
  vec3 c = 1.0 - exp(-mix(wall, slab, cover) * 1.5);
  color = vec4(pow(c, vec3(1.0 / 2.2)) + (seed - 0.5) / 255.0, 1.0);
}`;

const NIGHTS = [
  { day: "Jeudi", hour: "21 h", left: 14 },
  { day: "Vendredi", hour: "22 h", left: 6 },
  { day: "Samedi", hour: "23 h", left: 2 },
] as const;

interface Bench {
  gl: WebGL2RenderingContext;
  width: number;
  height: number;
  /** La largeur taillée de chaque pierre, ou 0. */
  done: number[];
}

const BUTTON = "inline-flex min-h-12 items-center justify-center bg-(--ink) px-6 text-[1.1875rem] leading-none font-medium text-(--wall) transition-colors duration-150 hover:bg-(--lamp) hover:text-[#14110c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const HEAD = "text-[clamp(2.5rem,4.6vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.022em]";
const TEXT = "mt-[clamp(1rem,2.4svh,1.75rem)] max-w-[27rem] text-[clamp(1.1875rem,1.45vw,1.4375rem)] leading-[1.38]";

export function NightExhibition() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bench = useRef<Bench | null>(null);
  const hand = useRef({ x: 0, y: 0, held: false });
  const light = useRef({ x: 0, y: 0, z: 0, room: 0, since: -1 });
  const [lit, setLit] = useState(false);
  const [high, setHigh] = useState(6);
  const [carved, setCarved] = useState(0);
  const [night, setNight] = useState(1);
  const [booked, setBooked] = useState("");
  const { read } = useBeats(root);

  // Les pierres se taillent une à une, la première d'abord. Une nouvelle largeur les fait retailler.
  useEffect(() => {
    let live = true;
    let round = 0;
    const boxes = [...(root.current?.querySelectorAll<HTMLElement>("[data-stone]") ?? [])];
    const carve = async () => {
      const mine = ++round;
      const alive = () => live && mine === round && bench.current !== null;
      await document.fonts.load(FACE.replace("SIZE", "100"), TITLE.join("")).catch(() => undefined);
      for (const [i, el] of boxes.entries()) {
        const [stone, tools] = [STONES[i], bench.current];
        if (!stone || !tools || !alive()) return;
        const wide = Math.round((el.offsetWidth / el.offsetHeight) * 300);
        if (tools.done[i] === wide) continue;
        const { lines = [], ...rest } = stone.carve(wide);
        const outline = rough(stone.shape.map(([x, y]) => [x * wide, y * 300] as const), stone.seed);
        const made = await engrave({ wide, outline, scratches: [...wear(wide, stone.seed), ...lines], ...rest }, tools.width, tools.height, alive);
        if (!made) return;
        const { gl } = tools;
        gl.activeTexture(gl.TEXTURE0);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, tools.width, tools.height, 1, gl.RGBA, gl.FLOAT, made.relief);
        gl.activeTexture(gl.TEXTURE1);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, tools.width, tools.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, made.paint);
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        tools.done[i] = wide;
        setCarved((n) => n + 1);
      }
    };
    let later = 0;
    const watch = new ResizeObserver(() => {
      clearTimeout(later);
      later = window.setTimeout(() => void carve(), 160);
    });
    for (const el of boxes) watch.observe(el);
    return () => {
      live = false;
      clearTimeout(later);
      watch.disconnect();
    };
  }, []);

  const setup = (gl: WebGL2RenderingContext) => {
    const [width, height] = gl.drawingBufferWidth < 1000 ? [832, 624] : [1152, 864];
    const make = (unit: number, target: GLenum, wrap: GLenum, min: GLenum) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texture);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(target, side, wrap);
      return texture;
    };
    const textures = [
      make(2, gl.TEXTURE_2D, gl.REPEAT, gl.LINEAR),
      make(1, gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR),
      make(0, gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE, gl.LINEAR),
    ];
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, width, height, STONES.length);
    gl.activeTexture(gl.TEXTURE1);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 7, gl.RGBA8, width, height, STONES.length);
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 256, 0, gl.RGBA, gl.FLOAT, grain(256, 3));
    bench.current = { gl, width, height, done: STONES.map(() => 0) };
    return () => {
      bench.current = null;
      for (const texture of textures) gl.deleteTexture(texture);
    };
  };

  const draw = ({ gl, uniform, width, height, dpr, time, delta, at, still }: Take) => {
    const now = light.current;
    const tools = bench.current;
    const frame = stage.current?.getBoundingClientRect();
    if (!tools || !frame) return false;
    const boxes = [...(root.current?.querySelectorAll<HTMLElement>("[data-stone]") ?? [])].map((el) => el.getBoundingClientRect());
    const cm = Math.min(width, height * 0.9) / dpr / 62;

    // Sans main pour la tenir, la lampe va d'une pierre à l'autre avec la lecture.
    const spot = (i: number) => {
      const box = boxes[clamp(i, 0, boxes.length - 1)];
      const [u, v] = SPOTS[clamp(i, 0, SPOTS.length - 1)] ?? [0, 0];
      return box ? [box.left + box.width * u, box.top + box.height * v] as const : [0, 0] as const;
    };
    const step = Math.floor(at);
    const [from, to, mix] = [spot(step), spot(step + 1), ramp(0.25, 0.75, at - step)];
    let [x, y] = [from[0] + (to[0] - from[0]) * mix, from[1] + (to[1] - from[1]) * mix];
    if (hand.current.held) [x, y] = [hand.current.x, hand.current.y];

    // À l'ouverture, la lampe traverse le mur et le titre sort de la pierre.
    if (now.since < 0 && tools.done[0]) now.since = time;
    const age = now.since < 0 ? 0 : time - now.since;
    const sweep = still ? 1 : ramp(0, 3, age);
    if (sweep < 1) {
      [x, y] = [width / dpr * (1.15 - 1.12 * sweep), height / dpr * (0.12 + 0.46 * sweep)];
      [now.x, now.y] = [x, y];
    }
    const ease = still ? 1 : 1 - Math.exp(-delta * 9);
    now.x += (x - now.x) * ease;
    now.y += (y - now.y) * ease;
    const lift = high * cm * ((LIFTS[clamp(step, 0, 4)] ?? 1) * (1 - mix) + (LIFTS[clamp(step + 1, 0, 4)] ?? 1) * mix);
    now.z += (lift - now.z) * ease;
    now.room += ((lit ? 1 : 0) - now.room) * (still ? 1 : 1 - Math.exp(-delta * 5));

    gl.uniform1i(uniform("uRelief"), 0);
    gl.uniform1i(uniform("uPaint"), 1);
    gl.uniform1i(uniform("uGrain"), 2);
    gl.uniform3f(uniform("uLamp"), (now.x - frame.left) * dpr, height - (now.y - frame.top) * dpr, now.z * dpr);
    gl.uniform1f(uniform("uRoom"), now.room);
    gl.uniform1f(uniform("uCm"), cm * dpr);
    gl.uniform3f(uniform("uDay"), (0xb4 / 255) ** 2.2, (0xc4 / 255) ** 2.2, (0xbf / 255) ** 2.2);
    const seen = boxes.flatMap((box, i) => (tools.done[i] && box.bottom > frame.top - 90 && box.top < frame.bottom + 90 ? [{ box, i }] : []));
    for (let k = 0; k < 3; k++) {
      const { box, i } = seen[k] ?? {};
      gl.uniform1f(uniform(`uLayer[${k}]`), i ?? -1);
      if (box) gl.uniform4f(uniform(`uBox[${k}]`), (box.left - frame.left) * dpr, height - (box.top - frame.top) * dpr, box.width * dpr, box.height * dpr);
    }
    return sweep < 1 || hand.current.held || Math.hypot(x - now.x, y - now.y) > 0.4 || Math.abs(now.room - (lit ? 1 : 0)) > 0.002 || Math.abs(lift - now.z) > 0.2;
  };
  const status = useFilm(stage, { fragment: FRAGMENT, setup, read, draw });
  const ready = status === "ready" && carved > 0;

  const hold = (e: PointerEvent) => {
    hand.current = { x: e.clientX, y: e.clientY, held: true };
  };
  const release = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.type === "pointerleave") hand.current.held = false;
  };
  const book = (e: FormEvent) => {
    e.preventDefault();
    const pick = NIGHTS[night];
    if (pick) setBooked(`C’est noté\u00a0: une lampe vous attend ${pick.day.toLowerCase()} à ${pick.hour}. Rien n’a été envoyé, le musée n’existe pas.`);
  };
  const shadow = Math.round(50 / high);
  return (
    <div ref={root} style={lit ? DAY : NIGHT} onPointerDown={hold} onPointerMove={hold} onPointerUp={release} onPointerCancel={release} onPointerLeave={release} className="relative isolate bg-(--wall) font-[EB_Garamond_Variable,EB_Garamond,Georgia,serif] text-(--ink) text-balance antialiased transition-colors duration-500 selection:bg-(--lamp) selection:text-[#14110c]">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div className="overflow-x-clip">
        <div aria-hidden="true" className="pointer-events-none sticky top-0 -z-10 h-lvh overflow-hidden">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-300 ${ready ? "" : "opacity-0"}`} />
        </div>
        <main className="relative -mt-[100lvh]">
          <div className="pointer-events-none sticky top-0 z-10 flex h-[4.75rem] items-center justify-end px-5 sm:px-8 lg:px-[4vw]">
            <button type="button" role="switch" aria-checked={lit} onClick={() => setLit(!lit)} className="pointer-events-auto flex min-h-11 items-center gap-3 rounded-[0.3rem] bg-(--plate) ps-4 pe-3 text-[1.0625rem] leading-none text-(--ink) transition-colors duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)">
              <span>Allumer<span className="max-[25rem]:sr-only"> la salle</span></span>
              <span aria-hidden="true" className="flex h-6 w-10 items-center rounded-[0.2rem] bg-(--ink)/20 p-[0.1875rem]">
                <span className={`h-full w-1/2 rounded-[0.125rem] transition-transform duration-200 ${lit ? "translate-x-full bg-(--ink)" : "bg-(--ink)/65"}`} />
              </span>
            </button>
          </div>
          <section data-beat className="relative -mt-[4.75rem] flex min-h-svh flex-col">
            <p className="flex h-[4.75rem] shrink-0 items-center px-5 text-[1.375rem] leading-none font-medium tracking-[-0.01em] sm:px-8 lg:px-[4vw]">Musée des Sables</p>
            <div data-stone className="relative min-h-[17rem] w-full flex-1 touch-pan-y">
              <h1 className={ready ? "sr-only" : "px-5 text-[clamp(3.5rem,14vw,12rem)] leading-[0.85] font-semibold sm:px-8 lg:px-[4vw]"}>Nuit rasante</h1>
            </div>
            <div className="grid shrink-0 gap-x-10 gap-y-6 px-5 pt-6 pb-24 sm:px-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-[4vw] lg:pb-14">
              <p className="max-w-[36rem] text-[clamp(1.375rem,2.1vw,2rem)] leading-[1.16] tracking-[-0.012em]">Cinq reliefs et pas un projecteur. À l’entrée, on vous remet une lampe&nbsp;: la pierre ne montre que ce que vous éclairez de côté.</p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 md:justify-self-end">
                <p className="text-[1.1875rem] leading-snug">Du 5 février au 30 mai,<br />du jeudi au samedi, après 21 h</p>
                <a href="#lamp" className={BUTTON}>Choisir un soir</a>
              </div>
            </div>
          </section>

          <section data-beat className="grid min-h-[118svh] items-center gap-x-[5vw] gap-y-10 px-5 py-20 sm:px-8 sm:max-lg:landscape:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:px-[4vw]">
            <div data-stone className="-mx-3 aspect-4/3 touch-pan-y sm:max-lg:landscape:order-1 lg:-ms-[7vw]" />
            <div>
              <h2 className={HEAD}>De côté, le geste</h2>
              <p className={TEXT}>Posée au ras de la pierre, une lampe allonge les ombres. Les archéologues lisent ainsi les inscriptions que le vent a presque effacées.</p>
              <label className="mt-8 block max-w-[24rem]">
                <span className="flex items-baseline justify-between gap-4 text-[1.1875rem] leading-tight"><span>Hauteur de la lampe</span><bdi className="tabular-nums">{high} cm</bdi></span>
                <input type="range" min={3} max={40} value={high} onChange={(e) => setHigh(Number(e.target.value))} className="mt-3 h-11 w-full cursor-pointer accent-(--lamp) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)" />
              </label>
              <p className="mt-2 max-w-[24rem] text-[1.1875rem] leading-[1.35]">À cinquante centimètres d’elle, un creux d’un millimètre fait une ombre de <bdi className="tabular-nums">{shadow} mm</bdi>.</p>
            </div>
          </section>

          <section data-beat className="grid min-h-[118svh] items-center gap-x-[5vw] gap-y-10 px-5 py-20 sm:px-8 sm:max-lg:landscape:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_auto] lg:px-[4vw]">
            <div className="sm:max-lg:landscape:order-1 lg:order-1 lg:justify-self-end">
              <div data-stone className="mx-auto aspect-3/4 w-[min(100%,34rem)] touch-pan-y sm:max-lg:landscape:h-[94svh] sm:max-lg:landscape:w-auto lg:h-[min(94svh,60rem)] lg:w-auto" />
            </div>
            <div className="lg:ps-[8vw]">
              <h2 className={HEAD}>De face, la couleur</h2>
              <p className={TEXT}>Allumez la salle. Le relief s’aplatit, et la peinture revient&nbsp;: il en reste au fond des creux, là où le sable n’a pas frotté.</p>
              <button type="button" onClick={() => setLit(!lit)} className={`${BUTTON} mt-8`}>{lit ? "Éteindre" : "Allumer"}</button>
            </div>
          </section>

          <section data-beat className="flex min-h-[112svh] flex-col justify-center gap-10 py-20">
            <div data-stone className="aspect-5/4 w-full touch-pan-y sm:aspect-2/1 max-lg:landscape:aspect-[3/1]! lg:aspect-[2.5/1]" />
            <div className="grid gap-x-[5vw] gap-y-5 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:px-[4vw]">
              <h2 className={HEAD}>Le dessin descend dans la pierre</h2>
              <p className="max-w-[36rem] text-[clamp(1.1875rem,1.45vw,1.4375rem)] leading-[1.38] lg:pt-2">Un relief en creux se taille sans toucher au fond. Le sculpteur cerne la figure, puis l’arrondit à l’intérieur de son contour&nbsp;: rien ne dépasse. Sur les murs extérieurs des temples égyptiens, le soleil laissait ainsi une ombre dans chaque trait.</p>
            </div>
          </section>

          <section data-beat id="lamp" className="flex min-h-[118svh] flex-col justify-center gap-x-[5vw] gap-y-10 px-5 pt-20 pb-28 sm:px-8 sm:max-lg:landscape:grid sm:max-lg:landscape:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:max-lg:landscape:items-center lg:grid lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:items-center lg:px-[4vw]">
            <div data-stone className="-mx-[12vw] aspect-[1.7/1] touch-pan-y sm:mx-0 sm:max-lg:landscape:order-1 lg:-ms-[3vw]" />
            <form onSubmit={book}>
              <h2 className={HEAD}>Prenez une lampe</h2>
              <fieldset className="mt-[clamp(1.25rem,3svh,2rem)] max-w-[27rem]">
                <legend className="text-[1.1875rem] leading-tight">Une heure de visite, vingt lampes par soir</legend>
                <div className="mt-4 grid gap-1.5">
                  {NIGHTS.map(({ day, hour, left }, i) => (
                    <label key={day} className="flex min-h-13 cursor-pointer items-center justify-between gap-4 bg-(--ink)/10 px-4 text-[1.3125rem] leading-none outline-(--ink) transition-colors duration-150 hover:bg-(--ink)/18 has-checked:bg-(--lamp) has-checked:text-[#14110c] has-focus-visible:outline-2 has-focus-visible:outline-offset-3">
                      <span><input type="radio" name="night" checked={night === i} onChange={() => setNight(i)} className="sr-only" />{day}, {hour}</span>
                      <span className="text-[1.0625rem] tabular-nums">{left} lampes</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className={`${BUTTON} mt-6`}>Réserver une lampe</button>
              <p role="status" className="mt-4 min-h-[3.2em] max-w-[27rem] text-[1.1875rem] leading-[1.35]">{booked}</p>
            </form>
          </section>
        </main>
      </div>
      <footer className="border-t border-(--ink)/20 px-5 py-8 text-[1.0625rem] leading-snug sm:px-8 lg:px-[4vw]">Page de démonstration. Le musée, l’exposition et les horaires sont inventés. Les cinq reliefs ont été dessinés pour cette page, à la manière du relief en creux égyptien.</footer>
    </div>
  );
}
