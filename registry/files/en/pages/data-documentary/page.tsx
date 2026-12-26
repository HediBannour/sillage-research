"use client";

import "@fontsource-variable/newsreader/index.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";

const PALETTE = { "--ink": "#14160e", "--meadow": "#a3b87a", "--straw": "#d3bb80", "--mud": "#ab9880", "--snow": "#eef2f6", "--coat": "#26345a", "--man": "#d4291f" } as CSSProperties;

type Dot = readonly [number, number];
/** A step: longitude, latitude, thousands of men in the band; then, when two columns march together there, those of this one. */
type Stop = readonly [lon: number, lat: number, band: number, own?: number];

/** The numbers of Minard's map, transcribed in HistData. The three columns leave side by side, as in the drawing. */
const MOSCOW: readonly Stop[] = [
  [24, 54.9, 340], [24.5, 55, 340], [25.5, 54.5, 340], [26, 54.7, 320], [27, 54.8, 300], [28, 54.9, 280], [28.5, 55, 240], [29, 55.1, 210], [30, 55.2, 180], [30.3, 55.3, 175],
  [32, 54.8, 145], [33.2, 54.9, 140], [34.4, 55.5, 127.1], [35.2, 55.42, 127.1], [35.5, 55.4, 100], [36, 55.5, 100], [37.6, 55.8, 100],
  [37.7, 55.7, 100], [37.5, 55.7, 98], [37, 55, 97], [36.8, 55, 96], [35.4, 55.3, 87], [34.3, 55.2, 55], [33.3, 54.8, 37], [32, 54.6, 24], [30.4, 54.4, 20],
  [29.2, 54.3, 50, 20], [28.5, 54.2, 50, 20], [28.3, 54.3, 28, 11.2], [27.5, 54.5, 28, 11.2], [26.8, 54.3, 12, 5.6], [26.4, 54.4, 14, 5.6], [25, 54.4, 8, 3.2], [24.4, 54.4, 4, 1.6], [24.1, 54.4, 4, 1.6],
];
const POLOTZK: readonly Stop[] = [
  [24, 55.165, 60], [24.5, 55.265, 60], [25.5, 54.765, 60], [26.6, 55.7, 40], [27.4, 55.6, 33], [28.7, 55.5, 33],
  [29.2, 54.3, 50, 30], [28.5, 54.2, 50, 30], [28.3, 54.3, 28, 16.8], [27.5, 54.5, 28, 16.8], [26.8, 54.3, 12, 8.4], [26.4, 54.4, 14, 8.4], [25, 54.4, 8, 4.8], [24.4, 54.4, 4, 2.4], [24.1, 54.4, 4, 2.4],
];
const NORTH: readonly Stop[] = [[24, 55.217, 22], [24.5, 55.32, 22], [24.6, 55.8, 6], [24.2, 54.45, 6], [24.1, 54.4, 6]];
/** Where the return begins, in the first list. */
const TURN = 17;

/** A longitude and a latitude, in kilometers from Kowno. */
const onMap = (lon: number, lat: number): [number, number] => [(lon - 24) * 63.9, (lat - 54.9) * 111.3];

/** The course of the rivers, in half kilometers from Kowno, and their half width as drawn. Natural Earth, public domain. */
const RIVERS: readonly (readonly [half: number, course: string])[] = [
  [0.55, "383,-243 400,-244 401,-255 410,-259 413,-270 409,-280 408,-299 397,-312 402,-324 395,-344 378,-322 364,-332 342,-312 317,-293 301,-292 279,-273 275,-256 260,-250 226,-226 206,-236 193,-248 182,-271 163,-283 154,-296 90,-325 65,-330 51,-329 33,-318 24,-307 8,-303 -3,-280 -26,-270 -29,-265 -22,-241 -30,-224 -24,-213 -20,-209 -14,-210 -8,-197 6,-183 20,-180 22,-164 9,-158 -2,-160 -5,-154 5,-117 12,-115 7,-105 7,-91 12,-78 3,-78 -6,-86 -12,-80 -4,-70 -5,-56 -2,-55 5,-64 8,-63 14,-52 12,-44 16,-21 28,-19 28,-14 10,1 0,-5 -5,-1 -7,-5 -32,8 -47,10 -55,31 -75,40 -87,38 -128,46 -137,41 -144,43 -171,37 -183,40 -200,35 -224,38 -237,34 -243,29 -249,30"],
  [0.32, "496,-49 484,-55 470,-50 466,-51 453,-66 424,-75 412,-87 401,-92 375,-90 362,-104 351,-108 339,-102 329,-105 307,-84 306,-75 312,-70 306,-58 308,-54 292,-46 294,-32 285,-26 279,-27 280,-20 273,-14 266,-14 245,-25 233,-15 231,-9 224,-17 222,-9 209,2 193,-15 177,-10 173,-20 174,-31 165,-37 165,-46 156,-47 152,-54 137,-47 130,-37 125,-35 127,-32 120,-27 124,-21 114,-23 114,-12 109,-11 99,3 86,7 69,22 59,26 43,44 16,35 9,19 -9,12 -16,1 -21,2"],
  [0.6, "1032,447 1030,438 1050,433 1061,422 1063,412 1063,401 1055,383 1055,370 1048,367 1043,361 1034,326 1030,323 1035,290 1018,282 1022,275 1021,261 994,253 984,256 980,261 976,258 962,259 958,251 939,237 947,220 946,207 958,181 956,170 952,168 946,170 939,163 921,163 909,152 907,138 894,129 872,126 853,113 851,118 845,119 831,114 810,93 791,79 782,76 791,66 788,61 761,60 755,61 750,71 747,70 732,62 731,47 722,52 714,50 698,34 694,39 694,52 686,49 681,52 674,64 674,72 670,73 665,82 657,79 637,103 638,109 643,111 641,116 604,133 591,147 585,148 574,141 567,145 550,144 529,154 521,169 503,181 499,206 455,199 439,200 421,214 409,214 402,221 397,218 389,223 376,218 371,227 367,221 357,226 350,220 346,229 330,216 321,216 312,226 304,244 298,281 289,292 280,295 281,308 276,329 266,337 263,345 228,363 223,371 224,383 202,373 191,374 191,381 179,385 168,377 158,375 143,384 127,383 116,389 111,400 97,406 75,426 38,436 13,458"],
  [0.42, "535,77 538,66 533,53 520,36 537,-5 539,-17 535,-43 547,-65 557,-75 565,-78 552,-110 552,-118 561,-137 571,-142 588,-163 616,-185 633,-211 638,-230 631,-254 634,-266 630,-282 634,-298 633,-318 641,-333 648,-361 663,-371 668,-378"],
  [0.5, "1244,217 1258,203 1251,201 1248,195 1263,188 1266,182 1252,163 1250,149 1245,143 1232,150 1225,147 1222,121 1226,91 1222,76 1215,73 1207,34 1200,22 1203,13 1202,5 1193,6 1186,3 1172,15 1165,14 1149,25 1133,18 1125,11 1126,7 1117,6 1105,-11 1108,-18 1107,-23 1092,-34 1093,-41 1081,-54 1082,-50 1074,-48 1064,-48 1065,-44 1058,-34 1049,-33 1040,-22 1024,-23 987,-31 959,-52 950,-51 944,-43 932,-42 919,-50 886,-52 865,-58 855,-71 848,-71 839,-81 834,-81 831,-75 827,-78 816,-95 817,-109 802,-136 807,-148 805,-154 814,-174 816,-208 821,-210 824,-221 808,-223 803,-229 800,-249 805,-263 799,-306 807,-315 808,-331 814,-345 811,-351 815,-365 800,-368 797,-378"],
  [0.34, "1446,150 1446,163 1454,161 1458,169 1483,175 1502,165 1507,161 1508,156 1516,154 1517,150 1538,137 1545,151 1563,161 1582,163 1603,158 1622,180 1654,187 1675,185 1696,193 1712,207 1719,197 1733,185 1740,184 1749,170 1760,167 1780,149 1786,147 1795,151 1806,146 1830,115 1849,116 1864,108 1880,87 1885,52 1900,38"],
];

/** Their course in kilometers, every bend cut twice: broken lines do not flow. */
const COURSES = RIVERS.map(([half, line]) => {
  let course = line.split(" ").map((at): Dot => {
    const [x = 0, y = 0] = at.split(",").map(Number);
    return [x / 2, y / 2];
  });
  for (let pass = 0; pass < 2; pass++) {
    const [first = [0, 0], last = first] = [course[0], course.at(-1)];
    const cut = course.slice(1).flatMap(([bx, by], i): Dot[] => {
      const [ax, ay] = course[i] ?? first;
      return [[ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]];
    });
    course = [first, ...cut, last];
  }
  return { half, course };
});

/** A road: one point every STEP kilometers, from BEFORE kilometers before the Niemen to AFTER after the return. */
const [STEP, BEFORE, AFTER] = [2, 200, 80];
/** One millimeter for ten thousand men on Minard's map: in kilometers, for one man. */
const BAND = 1.41e-4;

/** The value at a point, between sorted marks. */
function read(keys: readonly number[], values: readonly number[], at: number) {
  const next = keys.findIndex((key) => key > at);
  if (next < 0) return values.at(-1) ?? 0;
  if (next === 0) return values[0] ?? 0;
  const [a = 0, b = 1, from = 0, to = 0] = [keys[next - 1], keys[next], values[next - 1], values[next]];
  return from + ((to - from) * (at - a)) / (b - a);
}
/** The same, with a soft start and a soft arrival. */
function ease(keys: readonly (readonly [number, number])[], at: number) {
  const next = keys.findIndex(([when]) => when > at);
  if (next <= 0) return keys.at(next)?.[1] ?? 0;
  const [[a, from] = [0, 0], [b, to] = [1, 0]] = [keys[next - 1], keys[next]];
  return from + (to - from) * ramp(a, b, at);
}
function soften(values: readonly number[], reach: number) {
  const span = Math.ceil(reach * 2.5);
  return values.map((_, i) => {
    let [sum, weight] = [0, 0];
    for (let k = -span; k <= span; k++) {
      const w = Math.exp((-k * k) / (2 * reach * reach));
      sum += w * (values[clamp(i + k, 0, values.length - 1)] ?? 0);
      weight += w;
    }
    return sum / weight;
  });
}

interface Road {
  stops: readonly Stop[];
  /** The distance of each step, in kilometers of march from the Niemen. */
  marks: number[];
  /** A point of the road: its place, the half width of the band, its direction. */
  spots: [x: number, y: number, half: number, turn: number][];
}
function lay(stops: readonly Stop[]): Road {
  const places = stops.map(([lon, lat]) => onMap(lon, lat));
  const [first = [0, 0]] = places;
  const last = places.at(-1) ?? first;
  const line = [[first[0] - BEFORE, first[1]], ...places, [last[0] - AFTER, last[1] - 6]] as [number, number][];
  const far = [-BEFORE];
  for (let i = 1; i < line.length; i++) {
    const [[x, y] = [0, 0], [a, b] = [0, 0]] = [line[i], line[i - 1]];
    far.push((far[i - 1] ?? 0) + Math.hypot(x - a, y - b));
  }
  const steps = Array.from({ length: Math.floor(((far.at(-1) ?? 0) + BEFORE) / STEP) + 1 }, (_, i) => i * STEP - BEFORE);
  const [x, y] = [0, 1].map((k) => soften(steps.map((d) => read(far, line.map((one) => one[k] ?? 0), d)), 9 / STEP)) as [number[], number[]];
  const men = [stops[0], ...stops, stops.at(-1)].map((stop) => (stop?.[2] ?? 0) * 1000);
  const half = soften(steps.map((d) => (read(far, men, d) * BAND) / 2), 4 / STEP);
  const [gentleX, gentleY] = [soften(x, 16 / STEP), soften(y, 16 / STEP)];
  let turn = 0;
  const spots = steps.map((_, i): Road["spots"][number] => {
    const [a, b] = [Math.max(0, i - 1), Math.min(steps.length - 1, i + 1)];
    const way = Math.atan2((gentleY[b] ?? 0) - (gentleY[a] ?? 0), (gentleX[b] ?? 0) - (gentleX[a] ?? 0));
    // A continuous angle: at the Moscow turnaround, it goes through the south instead of jumping.
    turn += Math.atan2(Math.sin(way - turn), Math.cos(way - turn));
    return [x[i] ?? 0, y[i] ?? 0, half[i] ?? 0, turn];
  });
  return { stops, marks: far.slice(1, -1), spots };
}
const [MAIN, SECOND, THIRD] = [lay(MOSCOW), lay(POLOTZK), lay(NORTH)];
const ROADS = [MAIN, SECOND, THIRD];
const MEN = [340_000, 60_000, 22_000] as const;
const ALL = 422_000;
const mark = (column: number, stop: number) => ROADS[column]?.marks.at(stop) ?? 0;
/** The distances that pace the story, on the Moscow road: way out, way back, and the junction with those from Polotzk. */
const [WILNA, WITEBSK, SMOLENSK, MOSKOWA, KREMLIN, BACK, JUNCTION, BRIDGES, HOME] = [mark(0, 2), mark(0, 9), mark(0, 10), mark(0, 14), mark(0, 16), mark(0, 24), mark(0, 26), mark(0, 28), mark(0, -1)] as const;

/** Where the road crosses the Berezina: the band tightens to pass over two bridges. */
const CROSSING = (() => {
  const shore = COURSES[3]?.course ?? [];
  const gap = (d: number) => {
    const [x = 0, y = 0] = MAIN.spots[Math.round((d + BEFORE) / STEP)] ?? [];
    return Math.min(...shore.slice(1).map(([bx = 0, by = 0], i) => {
      const [ax = 0, ay = 0] = shore[i] ?? [];
      const k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      return Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k);
    }));
  };
  const around = Array.from({ length: 50 }, (_, i) => BRIDGES - 50 + i * STEP);
  return around.reduce((a, b) => (gap(b) < gap(a) ? b : a));
})();
const strait = (d: number) => ramp(-9, -0.8, -Math.abs(d - CROSSING));

/** A random number between 0 and 1, the same in JavaScript and on the graphics card. */
const luck = (id: number, salt: number) => {
  let n = (Math.imul(id, 747796405) + Math.imul(salt, 2891336453)) >>> 0;
  n = Math.imul((n >>> ((n >>> 28) + 4)) ^ n, 277803737) >>> 0;
  return (((n >>> 22) ^ n) >>> 0) / 4294967296;
};
const SIDE = 650;
const SAFE = 1e5;
/** One draw per column. Changing it changes everyone's fate, never the numbers. */
const DRAWS = [5717, 41, 42] as const;
let drawn: Float32Array | undefined;
/** Where each man stops, in kilometers of march; SAFE if he returns. Fate draws in the proportions of the map. */
function fates(): Float32Array {
  if (drawn) return drawn;
  const all = new Float32Array(SIDE * SIDE).fill(SAFE);
  let start = 0;
  ROADS.forEach(({ stops, marks }, column) => {
    const men = MEN[column] ?? 0;
    const order = Uint32Array.from({ length: men }, (_, i) => start + i);
    for (let i = men - 1; i > 0; i--) {
      const j = Math.floor(luck(i, DRAWS[column] ?? 0) * (i + 1));
      [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
    }
    let next = 0;
    stops.forEach(([, , band, own = band], i) => {
      const [, , bandAfter, after = bandAfter] = stops[i + 1] ?? [0, 0, own];
      for (let lost = Math.round((own - after) * 1000); lost > 0; lost--) {
        const id = order[next++] ?? 0;
        // At Borodino, everything happens in one place.
        const share = column === 0 && i === 13 ? (luck(id, 7) + luck(id, 17)) / 2 : luck(id, 7);
        all[id] = (marks[i] ?? 0) + ((marks[i + 1] ?? 0) - (marks[i] ?? 0)) * share;
      }
    });
    start += men;
  });
  return (drawn = all);
}

/** The ranks: forty men abreast, twenty-five deep, in meters. */
const [FILES, RANKS, ACROSS, DEEP, WIDTH, HEIGHT] = [40, 25, 1.3, 1.7, 65, 55];
const SQUARES = ALL / 1000;
/** The square seen up close, at the start and at the end, its middle file, and the man followed first. */
const [FRONT, MIDDLE] = [2, 14];
const FIRST = FRONT * 1000 + 3 * FILES + 13;
const columnOf = (id: number) => (id < 340_000 ? 0 : id < 400_000 ? 1 : 2);

const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
uniform int uGrid;
uniform vec2 uRes;
uniform float uDense, uTime, uBelow;
uniform sampler2D uFate, uRoad;
/* A point, in pixels from the middle of the frame. The picture continues further down, by uBelow pixels. */
vec4 spot(vec2 p) { return vec4((p * 2.0 + vec2(0.0, uBelow)) / (uRes + vec2(0.0, uBelow)), 0.0, 1.0); }
float luck(int id, uint salt) {
  uint n = uint(id) * 747796405u + salt * 2891336453u;
  n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;
  return float((n >> 22u) ^ n) / 4294967296.0;
}
vec2 rank(int id) {
  int square = id / 1000, i = id % 1000;
  return vec2(float(square % uGrid) * ${WIDTH}.0 + float(i % ${FILES}) * ${ACROSS} + (luck(id, 1u) - 0.5) * 0.2, -(float(square / uGrid) * ${HEIGHT}.0 + float(i / ${FILES}) * ${DEEP} + (luck(id, 2u) - 0.5) * 0.18));
}
vec4 road(float d, int column) {
  float t = clamp((d + ${BEFORE}.0) / ${STEP}.0, 0.0, float(textureSize(uRoad, 0).x - 2));
  int i = int(t);
  return mix(texelFetch(uRoad, ivec2(i, column), 0), texelFetch(uRoad, ivec2(i + 1, column), 0), t - float(i));
}
float strait(float d, int column) { return column == 0 ? smoothstep(-9.0, -0.8, -abs(d - ${CROSSING.toFixed(1)})) : column == 1 ? smoothstep(-9.0, -0.8, -abs(d - ${(CROSSING - JUNCTION + mark(1, 6)).toFixed(1)})) : 0.0; }`;

/** All the men, one dot each: from their place in the ranks to their place on the road. */
const DOTS = {
  vertex: `${COMMON}
uniform vec4 uField, uMap;
uniform vec3 uHead, uLong;
uniform float uFly, uWinter, uShown, uBare;
out vec4 vColor;
out float vSize;
void main() {
  // One man per square, then the next: two neighbors drawn one after the other would get in each other's way, and the image would cost five times more.
  int square = gl_VertexID % ${SQUARES}, i = (gl_VertexID / ${SQUARES} * 619) % 1000, id = square * 1000 + i;
  int column = square < 340 ? 0 : square < 400 ? 1 : 2;
  int own = square - (column == 0 ? 0 : column == 1 ? 340 : 400);
  float stop = texelFetch(uFate, ivec2(id % ${SIDE}, id / ${SIDE}), 0).r;
  vec2 inRanks = (rank(id) - uField.xy) * uField.z;

  // The square keeps its shape on the march, then falls apart: at the end, there are no ranks left.
  float lanes = column == 0 ? 17.0 : column == 1 ? 3.0 : 1.1;
  float back = (float(own % 20) + (float(39 - i % 40) / 40.0) * 0.84) / 20.0;
  float side = 1.0 - 2.0 * (float(own / 20) + 0.08 + float(i / 40) / 25.0 * 0.84) / lanes;
  float walked = uHead[column] - back * uLong[column];
  float gone = smoothstep(0.0, 30.0, walked - stop);
  float d = min(walked, stop);
  float loose = smoothstep(30.0, 620.0, d);
  float wave = sin(d * 0.42 - uTime * 1.9);
  d += (luck(id, 3u) - 0.5) * (1.2 + loose * 9.0) + (1.0 - gone) * wave * 0.5;
  vec4 at = road(d, column);
  float tight = strait(d, column) * (1.0 - gone);
  side = mix(side, 1.0 - 2.0 * luck(id, 4u), loose) + (luck(id, 5u) - 0.5) * 0.02;
  side = mix(side, sign(side) * 0.74 + side * 0.26, tight) * (1.0 - 0.9 * tight);
  vec2 onRoad = at.xy + vec2(-sin(at.w), cos(at.w)) * side * at.z + gone * (vec2(luck(id, 6u) + luck(id, 14u), luck(id, 8u) + luck(id, 15u)) - 1.0) * vec2(8.0, 3.0 + at.z * 0.5);
  onRoad = (onRoad - uMap.xy) * uMap.z;

  // The squares leave one after the other, the leading ones first.
  float go = smoothstep(0.0, 1.0, uFly * 1.75 - 0.5 * float(own % 20) / 20.0 - 0.25 * luck(id, 9u));
  vec2 p = mix(inRanks, onRoad, go);
  gl_Position = spot(p);

  float tone = luck(id, 10u);
  vec3 coat = tone < 0.6 ? mix(vec3(0.12, 0.17, 0.32), vec3(0.2, 0.28, 0.5), luck(id, 11u)) : tone < 0.76 ? vec3(0.07, 0.08, 0.1) : tone < 0.9 ? vec3(0.42, 0.29, 0.18) : vec3(0.86, 0.83, 0.74);
  coat = mix(coat, mix(vec3(0.17, 0.2, 0.28), vec3(0.33, 0.35, 0.42), luck(id, 11u)), uWinter * 0.8);
  vec3 left = mix(vec3(0.15, 0.14, 0.09), vec3(0.22, 0.25, 0.34), uWinter);
  float old = uWinter * step(stop, ${KREMLIN.toFixed(1)});
  float alpha = mix(1.0, uShown * (1.0 - old * 0.82), gone * go);
  // Back in the ranks, only those who return are left.
  if (uBare > 0.5 && stop < ${SAFE}.0) alpha = 0.0;
  vSize = mix(max(0.55 * uField.z, 1.05 * uDense), uMap.w, go);
  vColor = vec4(mix(coat * (0.92 + 0.22 * wave * go), left, gone * go), 1.0) * alpha;
  gl_PointSize = vSize + 1.0;
  if (alpha < 0.004) gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
}`,
  fragment: `#version 300 es
precision highp float;
in vec4 vColor;
in float vSize;
out vec4 frag;
void main() {
  frag = vColor * clamp(vSize * 0.5 + 0.5 - length(gl_PointCoord - 0.5) * (vSize + 1.0), 0.0, 1.0);
}`,
};

/** Those seen up close: a shadow lying to the north, a body seen from the sky, a track in the snow. */
const FIGURES = {
  vertex: `${COMMON}
uniform vec4 uField;
uniform ivec4 uWindow;
uniform sampler2D uKept;
uniform int uPart, uPick, uOver;
uniform float uSun, uPace, uWinter;
out vec2 vUv, vSize;
flat out vec3 vLayer;
flat out float vRed, vLit, vSlide, vFar;
void main() {
  int n = gl_InstanceID, id = 0;
  bool there = true;
  if (uWindow.w == 1) id = int(texelFetch(uKept, ivec2(n % 100, n / 100), 0).r);
  else {
    int col = uWindow.x + n % uWindow.z, row = uWindow.y + n / uWindow.z, square = (row / ${RANKS}) * uGrid + col / ${FILES};
    there = col >= 0 && row >= 0 && col / ${FILES} < uGrid && square < ${SQUARES};
    id = square * 1000 + (row % ${RANKS}) * ${FILES} + col % ${FILES};
  }
  bool west = uWinter > 0.5;
  float own = west ? uPace * (0.86 + 0.28 * luck(id, 12u)) + luck(id, 13u) : uPace + luck(id, 13u) * 0.07;
  float turn = fract(own) * 16.0;
  vLayer = vec3(floor(turn), mod(floor(turn) + 1.0, 16.0), fract(turn));
  vLayer.xy += !west ? 0.0 : uPart == 0 && luck(id, 16u) < 0.5 ? 32.0 : 16.0;
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 low = uPart == 0 ? vec2(-1.3, -0.06 * uSun) : uPart == 1 ? vec2(-0.8, -0.75) : vec2(0.0, -0.3);
  vec2 high = uPart == 0 ? vec2(1.3, 2.54 * uSun) : uPart == 1 ? vec2(0.7, 0.75) : vec2(26.0, 0.3);
  // From very far, a man is only a line and a dot.
  vFar = smoothstep(9.0, 4.0, uField.z / uDense);
  vec2 local = mix(low, high, corner);
  if (west && uPart < 2) local.x = -local.x;
  float line = uDense / uField.z;
  if (uPart == 0) local = mix(local, vec2(corner.x - 0.5, corner.y * max(uSun * 1.75 / line, 2.0)) * line, vFar);
  if (uPart == 1) local = mix(local, (corner - 0.5) * 2.4 * line, vFar);
  vec2 p = (rank(id) + local - uField.xy) * uField.z;
  gl_Position = there ? spot(p) : vec4(2.0, 2.0, 0.0, 1.0);
  vUv = uPart == 2 ? local : vec2(corner.x, 1.0 - corner.y);
  vSize = vec2(uField.z, uSun);
  vRed = id == uPick ? 1.0 : 0.0;
  vLit = id == uOver ? 1.0 : 0.0;
  vSlide = luck(id, 13u);
}`,
  fragment: `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray uShade, uBody;
uniform int uPart;
uniform float uSlide, uSeen;
in vec2 vUv, vSize;
flat in vec3 vLayer;
flat in float vRed, vLit, vSlide, vFar;
out vec4 frag;
void main() {
  if (uPart == 0) {
    // The lower the sun, the farther the top of the shadow is from what casts it, and the more blurred it gets.
    float blur = (1.0 - vUv.y) * max(0.0, vSize.y - 0.8) * 0.34;
    float shade = mix(texture(uShade, vec3(vUv, vLayer.x), blur).r, texture(uShade, vec3(vUv, vLayer.y), blur).r, vLayer.z);
    frag = vec4(mix(shade, 0.62, vFar) * uSeen, 0.0, 0.0, 0.0);
  } else if (uPart == 1) {
    vec4 c = mix(texture(uBody, vec3(vUv, vLayer.x)), texture(uBody, vec3(vUv, vLayer.y)), vLayer.z);
    float light = dot(c.rgb, vec3(0.3, 0.59, 0.11));
    c.rgb = mix(c.rgb, vec3(0.86, 0.13, 0.09) * (c.a * 0.72 + light * 0.9), vRed);
    c.rgb = mix(c.rgb, vec3(c.a), vLit * (1.0 - vRed) * 0.5);
    vec3 dark = mix(vec3(0.13, 0.15, 0.2), vec3(0.83, 0.16, 0.12), vRed);
    frag = mix(c, vec4(dark, 1.0) * smoothstep(0.5, 0.3, length(vUv - 0.5)), vFar) * uSeen;
  } else {
    // One step left, one step right.
    float walk = (vUv.x + uSlide) / 0.46 + vSlide * 9.0, step = floor(walk);
    vec2 foot = vec2((fract(walk) - 0.5) * 0.46, vUv.y - (mod(step, 2.0) - 0.5) * 0.24);
    float print = smoothstep(0.02, -0.02, length(foot * vec2(0.62, 1.0)) - 0.062);
    frag = vec4(0.0, 0.0, print * smoothstep(26.0, 6.0, vUv.x) * smoothstep(0.1, 0.4, vUv.x) * uSeen, 0.0);
  }
}`,
};

/** The ground the column has trampled, as wide as it is. */
const TRACK = {
  vertex: `${COMMON}
uniform vec4 uMap;
uniform int uColumn;
out vec2 vAt;
void main() {
  float d = float(gl_VertexID / 2) * ${STEP}.0 - ${BEFORE}.0, side = float(gl_VertexID & 1) * 2.0 - 1.0;
  vec4 at = road(d, uColumn);
  vec2 p = at.xy + vec2(-sin(at.w), cos(at.w)) * side * (at.z * 1.12 + 0.5) * (1.0 - 0.8 * strait(d, uColumn));
  gl_Position = spot((p - uMap.xy) * uMap.z);
  vAt = vec2(d, side);
}`,
  fragment: `#version 300 es
precision highp float;
precision highp int;
uniform vec3 uHead;
uniform int uColumn;
uniform float uSeen;
in vec2 vAt;
out vec4 frag;
void main() {
  float d = vAt.x;
  frag = vec4(0.0, smoothstep(uHead[uColumn], uHead[uColumn] - 14.0, d) * smoothstep(1.0, 0.8, abs(vAt.y)) * uSeen, 0.0, 0.0);
}`,
};

const FULL = "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }";
/** A matter that repeats without a seam: the height, its two slopes, and blades of grass. */
const GRAIN = `#version 300 es
precision highp float;
out vec4 frag;
float toss(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float cloth(vec2 p, vec2 turn) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(toss(mod(i, turn)), toss(mod(i + vec2(1, 0), turn)), f.x), mix(toss(mod(i + vec2(0, 1), turn)), toss(mod(i + vec2(1, 1), turn)), f.x), f.y);
}
float high(vec2 uv) {
  float sum = 0.0, part = 0.5;
  vec2 turn = vec2(5.0);
  for (int i = 0; i < 6; i++) { sum += part * cloth(uv * turn + float(i) * 0.37, turn); turn *= 2.0; part *= 0.52; }
  return sum;
}
void main() {
  vec2 uv = gl_FragCoord.xy / 512.0;
  float d = 1.0 / 512.0, h = high(uv);
  vec2 slope = vec2(high(uv + vec2(d, 0)) - h, high(uv + vec2(0, d)) - h) / d;
  float hair = max(cloth(uv * vec2(190, 60), vec2(190, 60)), max(cloth(uv * vec2(64, 170) + 0.4, vec2(64, 170)), cloth(uv * vec2(140, 140) + 0.7, vec2(140, 140)) * 0.94));
  frag = vec4(h, 0.5 + slope * 0.07, hair);
}`;
/** The distance to the nearest bank, for the whole country: it is computed only once. */
const [LAND_X, LAND_Y, LAND_W, LAND_H] = [-130, -200, 1100, 440];
const SHORES = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uCourse;
out vec4 frag;
void main() {
  vec2 p = gl_FragCoord.xy / vec2(1280.0, 512.0) * vec2(${LAND_W}.0, ${LAND_H}.0) + vec2(${LAND_X}.0, ${LAND_Y}.0);
  float best = 10.0;
  int last = textureSize(uCourse, 0).x - 1;
  for (int i = 0; i < last; i++) {
    vec3 a = texelFetch(uCourse, ivec2(i, 0), 0).xyz, b = texelFetch(uCourse, ivec2(i + 1, 0), 0).xyz;
    if (a.z < 0.0 || b.z < 0.0) continue;
    vec2 to = b.xy - a.xy, from = p - a.xy;
    best = min(best, length(from - to * clamp(dot(from, to) / dot(to, to), 0.0, 1.0)) - a.z);
  }
  frag = vec4((best + 2.0) / 12.0, 0.0, 0.0, 1.0);
}`;

/**
 * The ground, at every scale. Five layers of the same matter, each one four times larger than the one before: from a man to Russia,
 * the view moves away twenty thousand times without ever lacking detail. The sun is in the south, as at noon: a slope facing the bottom of the screen is light.
 */
const GROUND = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform sampler2D uMen, uMarks, uGrain, uLand;
uniform vec4 uLayer[5];
uniform vec2 uTurn[5];
uniform vec3 uTone[3];
uniform vec4 uView, uPlain;
uniform float uSnow, uDense, uRow, uEmpty, uTime, uSlide;
uniform vec4 uQuiet[2];
uniform float uHush, uCrop;
out vec4 frag;
float words(vec4 box) {
  vec2 off = abs(gl_FragCoord.xy - box.xy) - box.zw;
  return smoothstep(44.0 * uDense, -6.0 * uDense, max(off.x, off.y));
}
/** Plates of ice: zero at the edge, then inside; one in four is missing. */
float floes(vec2 p) {
  vec2 cell = floor(p), f = p - cell;
  float first = 9.0, second = 9.0, seed = 0.0;
  for (int i = 0; i < 9; i++) {
    vec2 o = vec2(float(i % 3), float(i / 3)) - 1.0, c = cell + o;
    vec2 at = fract(sin(vec2(dot(c, vec2(12.99, 78.23)), dot(c, vec2(39.35, 11.14)))) * 43758.55);
    float far = length(o + at - f);
    if (far < first) { second = first; first = far; seed = at.x; } else second = min(second, far);
  }
  return smoothstep(0.05, 0.2, second - first) * step(seed, 0.76);
}
void main() {
  // The men and the tracks are already drawn, on two sheets that reach below the frame.
  vec2 whole = uRes + vec2(0.0, uBelow), uv = (gl_FragCoord.xy + vec2(0.0, uBelow)) / whole, px = gl_FragCoord.xy - 0.5 * uRes;
  float high = 0.0, south = 0.0, hair = 0.0;
  for (int i = 0; i < 5; i++) {
    vec2 t = uTurn[i], q = px * uLayer[i].z;
    float w = uLayer[i].w;
    vec4 g = texture(uGrain, vec2(t.x * q.x - t.y * q.y, t.y * q.x + t.x * q.y) + uLayer[i].xy);
    high += (g.r - 0.5) * w * (i < 2 ? 0.22 : 0.36);
    south += dot(g.gb - 0.5, vec2(-t.y, t.x)) * w * (i < 2 ? 0.34 : 0.2);
    hair += i == 0 ? (g.a - 0.62) * w : i == 1 ? (g.a - 0.62) * (1.0 - uLayer[0].w) : 0.0;
  }
  // As on a map, the line breaks under the words.
  float hush = 1.0 - 0.86 * max(words(uQuiet[0]) * uHush, words(uQuiet[1]));
  float open = uCrop > 0.0 ? smoothstep(uCrop - 0.03 * uRes.x, uCrop + 0.03 * uRes.x, gl_FragCoord.x) : 1.0;
  vec4 marks = texture(uMarks, uv);
  marks.g *= open;
  vec2 km = px * uView.z + uView.xy;

  vec3 soil = high < 0.0 ? mix(uTone[1], uTone[0], min(-high * 2.4, 1.0)) : mix(uTone[1], uTone[2], min(high * 2.4, 1.0));
  // Woods, seen from very high.
  float wood = texture(uGrain, vec2(km.x * 0.83 - km.y * 0.55, km.x * 0.55 + km.y * 0.83) / 310.0 + 0.3).r * 0.6 + texture(uGrain, vec2(km.x * 0.4 + km.y * 0.92, km.y * 0.4 - km.x * 0.92) / 143.0).r * 0.4;
  wood = smoothstep(0.5, 0.56, wood + high * 0.22 + hair * 0.05) * uView.w;
  soil *= 1.0 - wood * vec3(0.17, 0.11, 0.17);
  float light = 1.0 + south + hair * 0.5;
  soil *= light;
  float fall = smoothstep(-0.08, 0.08, uSnow * 1.3 - 0.5 - high * 1.3) * smoothstep(0.0, 0.06, uSnow);
  vec3 snow = mix(vec3(0.78, 0.84, 0.91), vec3(0.965, 0.98, 0.995), clamp(0.76 + south * 1.7 + hair * 0.16 + high * 0.2, 0.0, 1.0));
  snow *= 1.0 - wood * vec3(0.11, 0.08, 0.055);

  soil = mix(soil, uTone[0] * 0.9 * light, marks.g * 0.42);
  snow = mix(snow, vec3(0.77, 0.79, 0.82) * (0.9 + 0.1 * light), marks.g * 0.75);

  // Up close: the grass trampled by each rank, and in the snow, the empty places.
  if (uPlain.w > 0.0) {
    vec2 m = px * uPlain.z + uPlain.xy;
    m.y = -m.y;
    vec2 cell = floor((m + 6.5) / vec2(${WIDTH}.0, ${HEIGHT}.0)), local = m - cell * vec2(${WIDTH}.0, ${HEIGHT}.0);
    float square = cell.y * uRow + cell.x;
    vec2 size = vec2(${((FILES - 1) * ACROSS).toFixed(2)}, ${((RANKS - 1) * DEEP).toFixed(2)});
    float inside = step(0.0, cell.x) * step(cell.x, uRow - 1.0) * step(0.0, cell.y) * step(square, ${SQUARES - 1}.5) * step(-0.8, local.x) * step(local.x, size.x + 0.8) * step(-0.8, local.y) * step(local.y, size.y + 0.8);
    vec2 place = clamp(round(local / vec2(${ACROSS}, ${DEEP})) * vec2(${ACROSS}, ${DEEP}), vec2(0.0), size);
    float off = abs(local.y - place.y), blur = uPlain.z;
    float worn = inside * uPlain.w * smoothstep(0.42 + blur, 0.12, off + high * 0.35);
    soil = mix(soil, uTone[0] * light * 0.94, worn * 0.5);
    // A few flowers, too small to be named: they tell that the troops are moving.
    vec2 bed = (vec2(m.x + uSlide, m.y)) / 1.15, plot = floor(bed);
    vec2 seed = fract(sin(vec2(dot(plot, vec2(12.99, 78.23)), dot(plot, vec2(39.35, 11.14)))) * 43758.55);
    float bloom = smoothstep(0.045 + blur * 0.6, 0.03, length((bed - plot - 0.15 - seed * 0.7) * 1.15)) * step(seed.x * 7.0 - floor(seed.x * 7.0), 0.5) * (1.0 - worn) * smoothstep(0.09, 0.04, blur);
    soil = mix(soil, seed.y < 0.7 ? vec3(0.97, 0.97, 0.9) : vec3(0.96, 0.83, 0.3), bloom * uPlain.w * 0.9);
    float ring = smoothstep(0.045 + blur, 0.0, abs(length(local - place) - 0.17)) * smoothstep(0.32, 0.05, blur);
    snow = mix(snow, vec3(0.52, 0.6, 0.71), inside * uEmpty * hush * max(ring * 0.75, 0.2 * smoothstep(0.05, 0.4, blur)));
    snow = mix(snow, vec3(0.62, 0.7, 0.81), marks.b * 0.85);
  }
  vec3 color = mix(soil, snow, fall);
  color *= mix(vec3(1.0), mix(vec3(0.3, 0.36, 0.28), vec3(0.55, 0.645, 0.785), fall), marks.r);

  if (uView.w > 0.0) {
    vec2 at = (km - vec2(${LAND_X}.0, ${LAND_Y}.0)) / vec2(${LAND_W}.0, ${LAND_H}.0);
    float soft = max(uView.z * 0.8, 0.05), wander = high * 0.3;
    float bank = texture(uLand, at).r * 12.0 - 2.0 + wander;
    float under = texture(uLand, at - vec2(0.0, uView.z * uDense * 2.2 / ${LAND_H}.0)).r * 12.0 - 2.0 + wander;
    float water = smoothstep(soft, -soft, bank) * uView.w * hush * open;
    vec3 wet = mix(vec3(0.24, 0.38, 0.39), vec3(0.4, 0.55, 0.55), clamp(0.5 + high * 1.6 + south * 2.0, 0.0, 1.0));
    // In late November, the Berezina is not frozen over: it carries ice.
    float ice = water * fall > 0.0 && uView.z < 0.2 ? mix(floes((km + high * 0.2) * 2.3 + vec2(0.0, uTime * 0.03)), 0.55, smoothstep(0.08, 0.2, uView.z)) : 0.55;
    wet = mix(wet, mix(vec3(0.3, 0.38, 0.45), vec3(0.8, 0.86, 0.91), ice), fall);
    wet *= 1.0 - 0.45 * smoothstep(-soft, soft, under);
    color = mix(color, wet, water);
  }
  vec4 men = texture(uMen, uv) * open;
  float thrown = texture(uMen, uv - vec2(0.0, 2.4 * uDense) / whole).a * open;
  color *= 1.0 - 0.34 * thrown * uView.w;
  frag = vec4(men.rgb + color * (1.0 - men.a), 1.0);
}`;

const TAU = Math.PI * 2;
type Pen = CanvasRenderingContext2D;
/** An arm or a leg, in two segments. Returns the wrist or the ankle. */
function limb(pen: Pen, x: number, y: number, a: number, b: number, long: number, wide: number): Dot {
  const [kneeX, kneeY] = [x + Math.sin(a) * long, y - Math.cos(a) * long];
  const end: Dot = [kneeX + Math.sin(b) * long, kneeY - Math.cos(b) * long];
  stroke(pen, wide, [x, y], [kneeX, kneeY]);
  stroke(pen, wide * 0.74, [kneeX, kneeY], end);
  return end;
}
function stroke(pen: Pen, wide: number, from: Dot, to: Dot, color?: string) {
  if (color) pen.strokeStyle = color;
  pen.lineWidth = wide;
  pen.beginPath();
  pen.moveTo(...from);
  pen.lineTo(...to);
  pen.stroke();
}
function oval(pen: Pen, x: number, y: number, wide: number, high: number, color?: string) {
  if (color) pen.fillStyle = color;
  pen.beginPath();
  pen.ellipse(x, y, wide, high, 0, 0, TAU);
  pen.fill();
}
function slabOf(pen: Pen, x: number, y: number, wide: number, high: number, round: number, color?: string) {
  if (color) pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, wide, high, round);
  pen.fill();
}
function patch(pen: Pen, points: readonly Dot[]) {
  pen.beginPath();
  points.forEach((at) => pen.lineTo(...at));
  pen.closePath();
  pen.fill();
}
/** The profile of a man walking, in meters, feet at zero: this is his shadow. `look`: in June, then in December, wearing a shako or a cloth. */
function profile(pen: Pen, step: number, look: number) {
  const worn = look > 0;
  const legs = [step, (step + 0.5) % 1].map((p) => {
    const a = (worn ? 0.4 : 0.44) * Math.cos(p * TAU) + (worn ? 0.04 : 0);
    const lift = p > 0.42 && p < 0.96 ? Math.sin(((p - 0.42) / 0.54) * Math.PI) * (worn ? 0.62 : 0.95) : 0.05;
    const heel = p < 0.1 ? 0.35 * (1 - p * 10) : p > 0.34 && p < 0.7 ? -0.75 * Math.sin(((p - 0.34) / 0.36) * Math.PI) : 0;
    return { a, b: a - lift, heel };
  });
  const hip = Math.max(...legs.map(({ a, b }) => (Math.cos(a) + Math.cos(b)) * 0.43)) + 0.05;
  for (const { a, b, heel } of legs) {
    const [x, y] = limb(pen, -0.01, hip, a, b, 0.43, worn ? 0.15 : 0.165);
    stroke(pen, worn ? 0.1 : 0.085, [x - 0.03, y], [x + Math.cos(heel) * 0.17, y + Math.sin(heel) * 0.17]);
  }
  const swing = Math.cos(step * TAU);
  pen.save();
  pen.translate(0, hip);
  pen.rotate(worn ? -0.2 : -0.05);
  pen.translate(0, -0.9);
  if (worn) {
    // A torn greatcoat, the head tucked in, a stick.
    patch(pen, [[0.03, 1.46], [0.15, 1.35], [0.19, 1.1], [0.16, 0.86], [0.25 + swing * 0.05, 0.5], [0.12, 0.57], [0.02, 0.46], [-0.08, 0.58], [-0.22 - swing * 0.05, 0.45], [-0.21, 0.84], [-0.23, 1.14], [-0.21, 1.35], [-0.1, 1.46]]);
    oval(pen, 0.07, 1.56, 0.095, 0.118);
    if (look === 1) patch(pen, [[0.16, 1.61], [0.24, 1.57], [0.17, 1.65], [0.15, 1.82], [-0.06, 1.78], [-0.03, 1.6]]);
    else {
      oval(pen, 0.05, 1.63, 0.135, 0.08);
      oval(pen, 0.02, 1.48, 0.14, 0.07);
    }
    pen.restore();
    stroke(pen, 0.075, [0.14, 1.28], [0.33, 1.06]);
    stroke(pen, 0.075, [0.33, 1.06], [0.46, 1.16]);
    stroke(pen, 0.036, [0.45, 1.32], [0.5 + swing * 0.14, 0.02]);
    return;
  }
  // The greatcoat, the pack with the blanket rolled on top, the cartridge pouch.
  patch(pen, [[0.03, 1.47], [0.13, 1.38], [0.165, 1.2], [0.12, 0.98], [0.2 + swing * 0.05, 0.6], [0.02, 0.63], [-0.2 - swing * 0.05, 0.57], [-0.125, 0.98], [-0.14, 1.3], [-0.09, 1.44]]);
  slabOf(pen, -0.35, 1.03, 0.2, 0.36, 0.04);
  oval(pen, -0.23, 1.45, 0.085, 0.075);
  slabOf(pen, -0.27, 0.8, 0.15, 0.12, 0.02);
  // The head, the shako and its pompom.
  oval(pen, 0.045, 1.575, 0.088, 0.115);
  patch(pen, [[0.128, 1.632], [0.225, 1.6], [0.15, 1.672], [0.172, 1.872], [-0.102, 1.866], [-0.066, 1.64]]);
  oval(pen, 0.075, 1.935, 0.034, 0.072);
  // The arm that swings, the one that holds the stock, the musket and its bayonet.
  limb(pen, 0, 1.38, -swing * 0.5, -swing * 0.5 + 0.35, 0.28, 0.095);
  limb(pen, 0.02, 1.36, 0.12, 1.75, 0.27, 0.095);
  stroke(pen, 0.075, [0.29, 1.03], [0.13, 1.27]);
  stroke(pen, 0.042, [0.16, 1.22], [-0.43, 2.1]);
  stroke(pen, 0.022, [-0.43, 2.1], [-0.65, 2.43]);
  pen.restore();
}
/** The same one, seen from high above. */
function above(pen: Pen, step: number, look: number) {
  const swing = Math.cos(step * TAU);
  oval(pen, 0.05 + swing * 0.24, -0.09, 0.13, 0.05, "#15161a");
  oval(pen, 0.05 - swing * 0.24, 0.09, 0.13, 0.05, "#15161a");
  if (look > 0) {
    oval(pen, -0.05, 0, 0.2, 0.27, "#3c3a3b");
    oval(pen, -0.03, -0.06, 0.16, 0.18, "#5f5b58");
    oval(pen, 0.09, 0, 0.13, 0.13, "#26262a");
    oval(pen, 0.1, -0.03, 0.09, 0.08, "#4c4b4f");
    stroke(pen, 0.075, [0.12, -0.22], [0.42, -0.2], "#4d4a49");
    return;
  }
  stroke(pen, 0.105, [0, -0.24], [0.03 - swing * 0.2, -0.27], "#2c3c66");
  oval(pen, -0.02, 0, 0.145, 0.245, "#26345a");
  oval(pen, 0, -0.09, 0.1, 0.13, "#3a4c7c");
  stroke(pen, 0.045, [-0.1, -0.16], [0.08, 0.1], "#efeadc");
  stroke(pen, 0.045, [-0.1, 0.16], [0.08, -0.1], "#d8d2c2");
  slabOf(pen, -0.34, -0.17, 0.18, 0.34, 0.03, "#4a3523");
  slabOf(pen, -0.33, -0.165, 0.16, 0.19, 0.03, "#7a5a39");
  slabOf(pen, -0.3, -0.2, 0.09, 0.4, 0.045, "#6f7280");
  slabOf(pen, -0.295, -0.2, 0.05, 0.38, 0.025, "#989caa");
  oval(pen, 0.18, 0, 0.07, 0.095, "#0b0c0e");
  oval(pen, 0.04, 0, 0.155, 0.155, "#0e0f12");
  oval(pen, 0.04, -0.012, 0.128, 0.128, "#d9d3c2");
  oval(pen, 0.04, -0.012, 0.112, 0.112, "#2b2d34");
  oval(pen, 0.045, -0.035, 0.07, 0.065, "#565a64");
  stroke(pen, 0.05, [0.17, 0.15], [-0.42, 0.2], "#6d4524");
  stroke(pen, 0.026, [-0.1, 0.17], [-0.45, 0.2], "#c9ced6");
  stroke(pen, 0.018, [-0.45, 0.2], [-0.66, 0.217], "#f5f8fc");
}

interface Tool {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}
function forge(gl: WebGL2RenderingContext, vertex: string, fragment: string): Tool | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const found = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at: (name) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name));
      return found.get(name) ?? null;
    },
  };
}
/** A table of numbers, read as is by the programs. */
function table(gl: WebGL2RenderingContext, data: Float32Array, width: number, height: number) {
  const texture = gl.createTexture();
  const wide = data.length === width * height * 4;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, wide ? gl.RGBA32F : gl.R32F, width, height, 0, wide ? gl.RGBA : gl.RED, gl.FLOAT, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  return texture;
}
interface Sheet {
  texture: WebGLTexture;
  frame: WebGLFramebuffer;
}
/** An image to draw into before the screen. */
function sheet(gl: WebGL2RenderingContext, width: number, height: number, single = false): Sheet {
  const [texture, frame] = [gl.createTexture(), gl.createFramebuffer()];
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, single ? gl.R8 : gl.RGBA8, width, height, 0, single ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, frame };
}
/** Sixteen moments of a step, then the same in December: the shadows in gray, the bodies in color. */
function parade(gl: WebGL2RenderingContext) {
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const paint = (size: number, looks: number, scale: number, left: number, top: number, single: boolean, draw: (pen: Pen, step: number, look: number) => void) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(size)) + 1, single ? gl.R8 : gl.RGBA8, size, size, looks * 16);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const pen = canvas.getContext("2d", { willReadFrequently: true });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (let layer = 0; pen && layer < looks * 16; layer++) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, size, size);
      // A shadow is drawn in white on black: its red channel is enough.
      if (single) slabOf(pen, 0, 0, size, size, 0, "#000");
      pen.setTransform(scale, 0, 0, -scale, left * scale, top * scale);
      pen.lineCap = pen.lineJoin = "round";
      pen.fillStyle = pen.strokeStyle = "#fff";
      draw(pen, (layer % 16) / 16, Math.floor(layer / 16));
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, size, size, 1, single ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // A December shadow is five times taller than it is wide: without this setting, it would lose its legs.
    if (sharp) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.CLAMP_TO_EDGE);
    return texture;
  };
  return { shade: paint(224, 3, 224 / 2.6, 1.3, 2.54, true, profile), body: paint(128, 2, 128 / 1.5, 0.8, 0.75, false, above) };
}

interface Kit {
  dots: Tool;
  figures: Tool;
  track: Tool;
  textures: [unit: number, target: number, texture: WebGLTexture][];
}
/** Everything that is prepared only once. */
function furnish(gl: WebGL2RenderingContext): Kit | null {
  const tools = [[DOTS.vertex, DOTS.fragment], [FIGURES.vertex, FIGURES.fragment], [TRACK.vertex, TRACK.fragment], [FULL, GRAIN], [FULL, SHORES]].map(([vertex = "", fragment = ""]) => forge(gl, vertex, fragment));
  const [dots, figures, track, grain, shores] = tools;
  if (!dots || !figures || !track || !grain || !shores) return null;

  const all = fates();
  const kept = new Float32Array(1e4);
  for (let id = 0, n = 0; id < ALL; id++) if (all[id] === SAFE) kept[n++] = id;
  const length = Math.max(...ROADS.map(({ spots }) => spots.length));
  const roads = new Float32Array(length * ROADS.length * 4);
  ROADS.forEach(({ spots }, column) => {
    for (let i = 0; i < length; i++) roads.set(spots[Math.min(i, spots.length - 1)] ?? [], (column * length + i) * 4);
  });
  const course = COURSES.flatMap(({ half, course: river }) => [...river.flatMap((at) => [...at, half, 0]), 0, 0, -1, 0]);

  // The matter of the ground and the banks, drawn once and for all by the graphics card.
  const once = (tool: Tool, width: number, height: number, source: WebGLTexture | null) => {
    const { texture, frame } = sheet(gl, width, height, source !== null);
    gl.bindTexture(gl.TEXTURE_2D, source);
    gl.viewport(0, 0, width, height);
    gl.useProgram(tool.program);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame);
    gl.deleteProgram(tool.program);
    return texture;
  };
  const empty = gl.createVertexArray();
  gl.bindVertexArray(empty);
  const cloth = once(grain, 512, 512, null);
  gl.bindTexture(gl.TEXTURE_2D, cloth);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.REPEAT);
  const lines = table(gl, new Float32Array(course), course.length / 4, 1);
  const land = once(shores, 1280, 512, lines);
  gl.deleteTexture(lines);
  gl.deleteVertexArray(empty);
  const { shade, body } = parade(gl);
  return {
    dots,
    figures,
    track,
    textures: [
      [2, gl.TEXTURE_2D, cloth],
      [3, gl.TEXTURE_2D, land],
      [4, gl.TEXTURE_2D, table(gl, all, SIDE, SIDE)],
      [5, gl.TEXTURE_2D, table(gl, roads, length, ROADS.length)],
      [6, gl.TEXTURE_2D, table(gl, kept, 100, 100)],
      [7, gl.TEXTURE_2D_ARRAY, shade],
      [8, gl.TEXTURE_2D_ARRAY, body],
    ],
  };
}

/** What the camera looks at on the map: reading position, center in kilometers, visible width. */
const EYES: readonly (readonly [at: number, x: number, y: number, wide: number])[] = [
  [1.55, -34, 4, 270], [1.98, 40, -8, 320], [2.12, 40, -8, 320], [2.95, 318, 14, 470], [3.12, 318, 14, 470], [3.95, 770, 58, 400], [4.12, 770, 58, 400], [4.9, 428, 4, 1000],
  [5.12, 428, 4, 1000], [5.92, 560, -14, 380], [6.1, 560, -14, 380], [6.92, 279.5, -67.5, 60], [7.1, 279.5, -67.5, 60], [7.5, 34, -52, 300],
];
/** Where the head of the Moscow column stands, and the length of the column. */
const HEADS: readonly (readonly [number, number])[] = [[1.55, 14], [1.98, WILNA], [2.12, WILNA], [2.95, WITEBSK], [3.12, WITEBSK], [3.95, KREMLIN], [5.12, KREMLIN], [5.92, BACK], [6.1, BACK], [6.92, BRIDGES + 24], [7.1, BRIDGES + 24], [7.5, HOME + 30]];
const LONG: readonly (readonly [number, number])[] = [[3.5, 150], [3.95, 30], [5.12, 30], [5.5, 130], [6.1, 120], [6.92, 52], [7.1, 52], [7.5, 70]];

/** The shadow of one meter, at noon, at the latitude of Kowno: on June 24, then on December 14. */
const noon = (tilt: number) => 1 / Math.tan(((90 - 54.9 + tilt) * Math.PI) / 180);
const [JUNE, DECEMBER] = [noon(23.4), noon(-23.2)];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** The color of the ground, hollows, flats and bumps, along the reading. */
const SOILS: readonly (readonly [at: number, tones: number[]])[] = [
  [2.3, ["#7f9a58", "#a3b87a", "#c3d19a"].flatMap(rgb)],
  [3.1, ["#a39a5a", "#c1b87c", "#dcd3a0"].flatMap(rgb)],
  [4, ["#b39a5e", "#d3bb80", "#e5d5a6"].flatMap(rgb)],
  [5, ["#8f7f64", "#b5a184", "#cfbfa5"].flatMap(rgb)],
  [6, ["#8a7862", "#ab9880", "#c6b7a2"].flatMap(rgb)],
];

/** The frame of one moment of reading, for a given screen: the ranks in meters, the map in kilometers. `edge` and `foot`: where the first text ends, and the longest of the next ones. */
function shoot(at: number, w: number, h: number, edge: number, foot: number, dense: number) {
  const tall = w < h;
  // A low screen: the text keeps the left, the picture moves to the right.
  const low = !tall && h < 620 * dense;
  const box = tall ? { x: 0, y: (foot + 1) / 2, w: 0.9, h: 0.94 - foot } : low ? { x: 0.205, y: 0.625, w: 0.53, h: 0.64 } : { x: 0, y: 0.735, w: 0.92, h: 0.42 };
  const grid = clamp(Math.round(Math.sqrt((SQUARES * box.w * w * HEIGHT) / (box.h * h * WIDTH))), 14, 60);
  const [full, deep] = [grid * WIDTH - (WIDTH - FILES * ACROSS), Math.ceil(SQUARES / grid) * HEIGHT - (HEIGHT - RANKS * DEEP)];
  const winter = at > 4.5;
  const near = w / (tall ? 15 : winter ? 34 : 40);
  const far = Math.min((box.w * w) / full, (box.h * h) / deep);
  const away = winter ? 1 - ramp(8.1, 8.94, at) : ramp(0.12, 0.94, at);
  const metre = near * (far / near) ** away;
  // The view moves away from a fixed point: it does not slide sideways while it pulls back.
  const pull = (1 / metre - 1 / near) / (1 / far - 1 / near);
  const x = FRONT * WIDTH + MIDDLE * ACROSS - (winter ? (box.x * w) / near : 0);
  // In height, the shadow of the marching men has to fit under the text.
  const y = (((winter && tall ? Math.max(edge, 0.73) : winter && low ? 0.42 : edge) - 0.5) * h) / near;
  const eye = (k: 1 | 2) => ease(EYES.map((one) => [one[0], one[k]] as const), at);
  const span = Math.exp(ease(EYES.map(([when, , , wide]) => [when, Math.log(wide * (tall && wide < 900 ? 0.58 * Math.max(1, (0.72 * w) / (box.h * h)) : 1))] as const), at));
  const km = (low ? 0.56 * w : w) / span;
  const fly = ramp(1.04, 1.6, at) - ramp(7.5, 7.98, at);
  const head = ease(HEADS, at);
  const long = ease(LONG, at);
  // Those from Polotzk wait, then join the road at Bobr, when the column goes through.
  const [camp, meet] = [mark(1, 5), mark(1, 6)];
  const second = head >= JUNCTION ? meet + head - JUNCTION : head > BACK ? camp + ((meet - camp) * (head - BACK)) / (JUNCTION - BACK) : ease([[1.55, 14], [1.98, mark(1, 2) + 16], [2.12, mark(1, 2) + 16], [2.9, camp]], at);
  const third = ease([[1.55, 14], [1.98, 62], [2.12, 62], [2.7, mark(2, 2)], [7.1, mark(2, 2)], [7.5, mark(2, -1) + 30]], at);
  /** A column that camps closes up, then takes back the length of the one it joins. */
  const camped = (from: number, to: number) => 150 - 126 * ramp(2.2, 2.9, at) + (long - 24) * ramp(from, to, at);
  return {
    tall,
    low,
    grid,
    winter,
    /** What the text hides on the left, in pixels, on a low screen. */
    crop: low ? 0.44 * w * ramp(0.2, 1, fly) : 0,
    field: [x + (full / 2 - (box.x * w) / far - x) * pull, y + (((box.y - 0.5) * h) / far - deep / 2 - y) * pull, metre] as const,
    map: [eye(1) - (box.x * w) / km, eye(2) + ((tall ? box.y - 0.5 : low ? 0.1 : 0.13) * h) / km, km] as const,
    fly,
    heads: [head, second, third] as const,
    longs: [long, camped(6.2, 6.6), camped(7.1, 7.5)] as const,
    snow: ease([[5.15, 0], [6, 0.74], [6.9, 1]], at),
    sun: winter ? DECEMBER : JUNE,
  };
}
type Shot = ReturnType<typeof shoot>;

/** The numbers of the map along the road, the two other columns included until they leave, and when they return. */
const CROWD = (() => {
  const main = MOSCOW.map(([, , band], i) => [mark(0, i), band] as const).slice(3, -1);
  return [[24, 422], [44, 400], [WILNA - 16, 400], [WILNA, 340], ...main, [HOME - 4, 4], [HOME, 10]] as const;
})();
const DATES: readonly (readonly [number, string])[] = [
  [-BEFORE, "June 24, 1812, on the Niemen"], [WILNA - 8, "June 28, Wilna"], [WITEBSK - 12, "July 28, Witebsk"], [SMOLENSK - 8, "August 18, Smolensk"], [MOSKOWA - 6, "September 7, Borodino"],
  [KREMLIN - 6, "September 14, Moscow"], [KREMLIN + 5, "October 19, leaving Moscow"], [mark(0, 19) - 12, "October 24, Malo-Jarosewli"], [mark(0, 22) - 10, "November 3, Wixma"], [BACK - 10, "November 14, Smolensk, −26 °C"],
  [BRIDGES - 12, "November 28, the Berezina, −25 °C"], [mark(0, 30) - 8, "December 6, Molodezno, −37 °C"], [HOME - 12, "December 14, on the Niemen"],
];
/** The towns, spelled as on the map, and the moments when their name is of use. */
const CITIES: readonly { name: string; at: [number, number]; seen: readonly (readonly [number, number])[]; under?: boolean; wide?: boolean; far?: number }[] = [
  { name: "Kowno", at: onMap(23.9, 54.9), seen: [[1.6, 2.5], [4.7, 5.4]], under: true },
  { name: "Wilna", at: onMap(25.3, 54.7), seen: [[1.8, 2.7]], under: true },
  { name: "Polotzk", at: onMap(28.7, 55.5), seen: [[2.7, 3.5]] },
  { name: "Witebsk", at: onMap(30.2, 55.3), seen: [[2.7, 3.5], [4.7, 5.4]] },
  { name: "Smolensk", at: onMap(32, 54.8), seen: [[3.3, 3.7], [4.7, 6.4]], wide: true },
  { name: "Borodino", at: onMap(35.35, 55.41), seen: [[3.6, 5.6]], under: true },
  { name: "Moscow", at: onMap(37.6, 55.8), seen: [[3.6, 5.6]] },
  { name: "Studienska", at: onMap(28.3, 54.3), seen: [[6.7, 7.3]], under: true, far: 10.4 },
];
/** How far the bands spread north and south of a town: its name is written beyond that. */
const clear = ([x, y]: readonly [number, number], under: boolean) =>
  Math.max(0, ...ROADS.flatMap(({ spots }) => spots.filter((spot) => Math.abs(spot[0] - x) < 9 && Math.abs(spot[1] - y) < 45).map(([, at, half]) => (under ? y - at : at - y) + half)));
/** `high`: on a low screen, the column covers this name. It only shows on the others. */
const STREAMS: readonly { name: string; at: [number, number]; seen: readonly [number, number]; high?: boolean }[] = [
  { name: "Niemen", at: [-72, 26], seen: [1.7, 2.4], high: true },
  { name: "Dvina", at: [352, 62], seen: [2.7, 3.4], high: true },
  { name: "Dnieper", at: [408, -88], seen: [5.8, 6.4] },
  { name: "Berezina", at: [290, -86], seen: [6.8, 7.3] },
];
const TOWNS = CITIES.map((city) => ({ ...city, far: city.far ?? clear(city.at, city.under ?? false) }));
/** The steps between which a man goes missing, column by column: place in the list, name. */
const STAGES: readonly (readonly (readonly [number, string])[])[] = [
  [[0, "Kowno"], [2, "Wilna"], [9, "Witebsk"], [10, "Smolensk"], [11, "Dorogobouge"], [12, "Chjat"], [15, "Mojaisk"], [16, "Moscow"], [19, "Malo-Jarosewli"], [22, "Wixma"], [23, "Dorogobouge"], [24, "Smolensk"], [25, "Orscha"], [26, "Bobr"], [28, "the Berezina"], [30, "Molodezno"], [31, "Smorgoni"], [34, "Kowno"]],
  [[0, "Kowno"], [2, "Wilna"], [5, "Polotzk"], [6, "Bobr"], [8, "the Berezina"], [10, "Molodezno"], [11, "Smorgoni"], [14, "Kowno"]],
];
const number = (n: number) => n.toLocaleString("en-US");
/** What the page drew by lot for this man. */
function lot(id: number) {
  const [stop = SAFE, column] = [fates()[id], columnOf(id)];
  const stages = STAGES[column];
  if (stop >= SAFE) return { stop, column, where: "" };
  if (!stages) return { stop, column, where: "north of Kowno" };
  const next = stages.findIndex(([i]) => mark(column, i) > stop);
  const [from, to] = [stages[next - 1]?.[1] ?? "Kowno", stages[next]?.[1] ?? "Kowno"];
  const back = column === 0 ? stop > KREMLIN : stop > mark(1, 5);
  return { stop, column, where: `between ${from} and ${to}, ${back ? "on the way back" : "on the way out"}` };
}
/** His place in the image, in pixels from the center: the same computation as for the dots. */
function whereIs(id: number, stop: number, shot: Shot): { x: number; y: number; gone: boolean } {
  const [square, i, column] = [Math.floor(id / 1000), id % 1000, columnOf(id)];
  const own = square - ([0, 340, 400][column] ?? 0);
  const x = (square % shot.grid) * WIDTH + (i % FILES) * ACROSS + (luck(id, 1) - 0.5) * 0.2;
  const y = -(Math.floor(square / shot.grid) * HEIGHT + Math.floor(i / FILES) * DEEP + (luck(id, 2) - 0.5) * 0.18);
  const [fieldX, fieldY, metre] = shot.field;
  const back = ((own % 20) + ((39 - (i % FILES)) / FILES) * 0.84) / 20;
  const walked = (shot.heads[column] ?? 0) - back * (shot.longs[column] ?? 0);
  const gone = ramp(0, 30, walked - stop);
  const base = Math.min(walked, stop);
  const loose = ramp(30, 620, base);
  const d = clamp((base + (luck(id, 3) - 0.5) * (1.2 + loose * 9) + BEFORE) / STEP, 0, (ROADS[column]?.spots.length ?? 2) - 2);
  const [a = [0, 0, 0, 0], b = a] = [ROADS[column]?.spots[Math.floor(d)], ROADS[column]?.spots[Math.floor(d) + 1]];
  const [atX = 0, atY = 0, half = 0, turn = 0] = a.map((n, k) => n + ((b[k] ?? n) - n) * (d % 1));
  const lanes = [17, 3, 1.1][column] ?? 1;
  const lane = 1 - (2 * (Math.floor(own / 20) + 0.08 + (Math.floor(i / FILES) / RANKS) * 0.84)) / lanes;
  const free = lane + (1 - 2 * luck(id, 4) - lane) * loose + (luck(id, 5) - 0.5) * 0.02;
  const tight = column < 2 ? strait(base - (column ? mark(1, 6) - JUNCTION : 0)) * (1 - gone) : 0;
  const side = (free + (Math.sign(free) * 0.74 - free * 0.74) * tight) * (1 - 0.9 * tight);
  const roadX = atX - Math.sin(turn) * side * half + gone * (luck(id, 6) + luck(id, 14) - 1) * 8;
  const roadY = atY + Math.cos(turn) * side * half + gone * (luck(id, 8) + luck(id, 15) - 1) * (3 + half * 0.5);
  const go = ramp(0, 1, shot.fly * 1.75 - (0.5 * (own % 20)) / 20 - 0.25 * luck(id, 9));
  const [mapX, mapY, km] = shot.map;
  return { x: (x - fieldX) * metre * (1 - go) + (roadX - mapX) * km * go, y: (y - fieldY) * metre * (1 - go) + (roadY - mapY) * km * go, gone: gone > 0.5 };
}
/** The man closest to a point of the image. His shadow points to him too. */
function nearest(x: number, y: number, shot: Shot) {
  const [fieldX, fieldY, metre] = shot.field;
  const [east, south] = [x / metre + fieldX, -(y / metre + fieldY) + 0.45];
  const [col, row] = [Math.floor((east + 6.5) / WIDTH), Math.floor((south + 6.5) / HEIGHT)];
  const [file, line] = [Math.round((east - col * WIDTH) / ACROSS), Math.round((south - row * HEIGHT) / DEEP)];
  const square = row * shot.grid + col;
  return col < 0 || col >= shot.grid || row < 0 || square >= SQUARES || file < 0 || file >= FILES || line < 0 || line >= RANKS ? -1 : square * 1000 + line * FILES + file;
}
/** Another man, at random among those in view. */
function someone(box: HTMLElement | null, now: { shot: Shot; dense: number } | null, last: number) {
  for (let tries = 0; box && now && now.shot.fly === 0 && tries < 60; tries++) {
    const seen = nearest((Math.random() - 0.5) * box.clientWidth * now.dense * 0.8, -(0.08 + Math.random() * 0.3) * box.clientHeight * now.dense, now.shot);
    if (seen >= 0 && seen !== last) return seen;
  }
  return Math.floor(Math.random() * ALL);
}
/** The five layers of the ground: shift, scale, weight, and the angle of each. A layer keeps its angle from one end of the journey to the other. */
function layers(metre: number, x: number, y: number, dense: number) {
  const zoom = Math.log2(metre * 420 * dense) / 2;
  const [first, fade] = [Math.floor(zoom), zoom - Math.floor(zoom)];
  return Array.from({ length: 5 }, (_, i) => {
    const [size, angle] = [4 ** (first + i), (first + i) * 2.4];
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const rest = (n: number) => n / size - Math.floor(n / size);
    return { layer: [rest(cos * x - sin * y), rest(sin * x + cos * y), metre / size, i === 0 ? 1 - fade : i === 4 ? fade : 1], turn: [cos, sin] };
  });
}

const FOCUS = "outline-offset-4 outline-(--ink) focus-visible:outline-3";
const TITLE = "landscape:[@media(max-height:620px)]:max-w-[38vw] text-[clamp(2.125rem,4.1vw,4.5rem)] leading-[0.98] font-medium tracking-[-0.035em] portrait:text-[clamp(1.875rem,8.6vw,4rem)]";
const TEXT = "mt-4 max-w-[31rem] landscape:[@media(max-height:620px)]:max-w-[38vw] text-[clamp(1.125rem,1.45vw,1.4375rem)] leading-[1.42]";
const BUTTON = `inline-flex min-h-12 items-center justify-center bg-(--ink) px-5 text-[1.125rem] leading-none font-medium text-[#fff] hover:bg-(--coat) ${FOCUS}`;

export function DataDocumentary() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const total = useRef<HTMLParagraphElement>(null);
  const date = useRef<HTMLParagraphElement>(null);
  const flag = useRef<HTMLDivElement>(null);
  const names = useRef(new Map<string, HTMLElement>());
  const kit = useRef<Kit | null>(null);
  const sheets = useRef<{ key: string; men: Sheet; marks: Sheet } | null>(null);
  const shown = useRef<{ shot: Shot; dense: number; at: number } | null>(null);
  const walk = useRef({ slide: 0, pace: 0 });
  const { read: reading } = useBeats(root);
  const [pick, setPick] = useState(FIRST);
  const [over, setOver] = useState(-1);
  const [away, setAway] = useState(false);
  const [fate, setFate] = useState<ReturnType<typeof lot> | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setFate(lot(pick)));
    return () => cancelAnimationFrame(frame);
  }, [pick]);

  const setup = useCallback((gl: WebGL2RenderingContext) => {
    kit.current = furnish(gl);
    sheets.current = null;
    return () => void (kit.current = null);
  }, []);

  const draw = ({ gl, uniform, width, height, below, dpr, time, delta, at, still }: Take) => {
    const tools = kit.current;
    const view = stage.current;
    if (!tools || !view) return false;
    const ground = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
    const edge = clamp(((intro.current?.offsetTop ?? 0) + (intro.current?.offsetHeight ?? 0) + 78) / view.clientHeight, 0.5, 0.78);
    const top = view.getBoundingClientRect().top;
    const texts = [...(root.current?.querySelectorAll<HTMLElement>("[data-beat] > div") ?? [])];
    const boxes = [...texts, total.current?.parentElement].map((el) => el?.getBoundingClientRect());
    const blocks = [boxes[Math.round(at)], boxes.at(-1)].map((box) => (box ? [(box.left + box.width / 2) * dpr, height - (box.top - top + box.height / 2) * dpr, (box.width / 2) * dpr, (box.height / 2) * dpr] : [0, 0, -1e4, -1e4]));
    const rests = texts.map((el) => parseFloat(getComputedStyle(el).top) || 0);
    const foot = Math.min(0.72, Math.max(...texts.slice(1, -1).map((_, i) => ((rests[i + 1] ?? 0) + (boxes[i + 1]?.height ?? 0)) / view.clientHeight)));
    const shot = shoot(at, width, height, edge, foot, dpr);
    const { grid, winter, field, map, fly, heads, longs, snow, sun } = shot;
    shown.current = { shot, dense: dpr, at };
    const metre = field[2];
    const pace = still ? 0 : delta / (winter ? 1.5 : 1.05);
    walk.current = { slide: walk.current.slide + pace * (winter ? -0.92 : 1.46), pace: walk.current.pace + pace };

    const key = `${width} ${height} ${below}`;
    if (sheets.current?.key !== key) {
      for (const old of sheets.current ? [sheets.current.men, sheets.current.marks] : []) {
        gl.deleteTexture(old.texture);
        gl.deleteFramebuffer(old.frame);
      }
      gl.activeTexture(gl.TEXTURE0);
      sheets.current = { key, men: sheet(gl, width, height + below), marks: sheet(gl, width, height + below) };
    }
    const { men, marks } = sheets.current;
    for (const [unit, target, texture] of tools.textures) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texture);
    }
    /** The settings shared by every drawing of men. */
    const begin = ({ program, at: find }: Tool) => {
      gl.useProgram(program);
      gl.uniform2f(find("uRes"), width, height);
      gl.uniform1f(find("uBelow"), below);
      gl.uniform1f(find("uDense"), dpr);
      gl.uniform1f(find("uTime"), time);
      gl.uniform1i(find("uGrid"), grid);
      gl.uniform1i(find("uFate"), 4);
      gl.uniform1i(find("uRoad"), 5);
      gl.uniform4f(find("uField"), ...field, 0);
      gl.uniform4f(find("uMap"), ...map, dpr * clamp(0.92 + (map[2] / dpr) * 0.14, 1.05, 3.4));
      gl.uniform3f(find("uHead"), ...heads);
      gl.uniform1f(find("uWinter"), fly > 0 ? snow : winter ? 1 : 0);
      return find;
    };
    const close = winter ? 1 : ramp(2.4, 4.2, metre / dpr);
    const figures = (part: number) => {
      const find = begin(tools.figures);
      gl.uniform1i(find("uPart"), part);
      gl.uniform1i(find("uKept"), 6);
      gl.uniform1i(find("uShade"), 7);
      gl.uniform1i(find("uBody"), 8);
      gl.uniform1i(find("uPick"), pick);
      gl.uniform1i(find("uOver"), over);
      gl.uniform1f(find("uSun"), sun);
      gl.uniform1f(find("uPace"), walk.current.pace);
      gl.uniform1f(find("uSlide"), walk.current.slide);
      gl.uniform1f(find("uSeen"), close);
      if (winter) {
        gl.uniform4i(find("uWindow"), 0, 0, 0, 1);
        return gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 10_000);
      }
      // Only those the frame shows.
      const from = (n: number, size: number, count: number, step: number) => Math.floor(n / size) * count + clamp(Math.floor((n - Math.floor(n / size) * size) / step), 0, count - 1);
      const [halfX, halfY] = [width / 2 / metre + 2, height / 2 / metre + 2.5];
      const [left, right] = [Math.max(0, from(field[0] - halfX, WIDTH, FILES, ACROSS)), Math.min(grid * FILES - 1, from(field[0] + halfX, WIDTH, FILES, ACROSS) + 1)];
      const [top, low] = [Math.max(0, from(-field[1] - halfY, HEIGHT, RANKS, DEEP)), from(-field[1] + halfY + below / metre, HEIGHT, RANKS, DEEP) + 1];
      const [across, down] = [right - left + 1, low - top + 1];
      if (across < 1 || down < 1) return;
      gl.uniform4i(find("uWindow"), left, top, across, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, across * down);
    };

    // First what marks the ground: the shadows, the tracks, the passage of the column.
    gl.enable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, marks.frame);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendEquation(gl.MAX);
    if (fly === 0 && close > 0) {
      figures(0);
      if (winter) figures(2);
    }
    if (fly > 0) {
      const find = begin(tools.track);
      gl.uniform1f(find("uSeen"), ramp(0.6, 1, fly));
      for (const column of [2, 1, 0]) {
        gl.uniform1i(find("uColumn"), column);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (ROADS[column]?.spots.length ?? 1) * 2);
      }
    }
    // Then the men, on a transparent sheet.
    gl.bindFramebuffer(gl.FRAMEBUFFER, men.frame);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (fly > 0 || (!winter && close < 1)) {
      const find = begin(tools.dots);
      gl.uniform3f(find("uLong"), ...longs);
      gl.uniform1f(find("uFly"), fly);
      gl.uniform1f(find("uShown"), clamp(0.34 + (map[2] / dpr) * 0.13, 0, 0.9));
      gl.uniform1f(find("uBare"), winter && at > 7.2 ? 1 : 0);
      gl.drawArrays(gl.POINTS, 0, ALL);
    }
    if (fly === 0 && close > 0) figures(1);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // The ground, on screen, with everything it bears.
    gl.useProgram(ground);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, men.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, marks.texture);
    ["uMen", "uMarks", "uGrain", "uLand"].forEach((name, unit) => gl.uniform1i(uniform(name), unit));
    const [plain, country] = [1 / metre, 1000 / map[2]];
    const scale = plain * (country / plain) ** ramp(0, 1, fly);
    const sheetsOfGround = layers(scale, map[0] * 1000 + field[0] + walk.current.slide, map[1] * 1000 + field[1], dpr);
    gl.uniform4fv(uniform("uLayer"), sheetsOfGround.flatMap((one) => one.layer));
    gl.uniform2fv(uniform("uTurn"), sheetsOfGround.flatMap((one) => one.turn));
    gl.uniform3fv(uniform("uTone"), Array.from({ length: 9 }, (_, i) => ease(SOILS.map(([when, tones]) => [when, tones[i] ?? 0] as const), at)));
    gl.uniform4f(uniform("uView"), map[0], map[1], 1 / map[2], ramp(0.45, 1, fly));
    gl.uniform4f(uniform("uPlain"), field[0], field[1], plain, 1 - ramp(0, 0.35, fly));
    gl.uniform1f(uniform("uSnow"), snow);
    gl.uniform4fv(uniform("uQuiet"), blocks.flat());
    gl.uniform1f(uniform("uCrop"), shot.crop);
    gl.uniform1f(uniform("uHush"), ramp(-0.48, -0.25, -Math.abs(at - Math.round(at))));
    gl.uniform1f(uniform("uDense"), dpr);
    gl.uniform1f(uniform("uSlide"), walk.current.slide % 1000);
    gl.uniform1f(uniform("uRow"), grid);
    gl.uniform1f(uniform("uEmpty"), winter ? 1 - ramp(0, 0.35, fly) : 0);

    // The words follow the picture. A text that arrives passes in front of the column: it only shows as it nears its place.
    const [w, h, size] = [view.clientWidth, view.clientHeight, dpr];
    texts.forEach((el, i) => {
      if (i > 0) el.style.opacity = String(ramp(-0.4, -0.12, ((rests[i] ?? 0) - (boxes[i]?.top ?? 0)) / h));
    });
    const crowd = at < 1.3 ? 422 : at > 7.6 ? 10 : read(CROWD.map(([d]) => d), CROWD.map(([, n]) => n), heads[0]);
    if (total.current && date.current) {
      const text = number(Math.round(crowd) * 1000);
      if (total.current.textContent !== text) total.current.textContent = text;
      total.current.style.fontSize = `${Math.max(15, (shot.tall ? w * 0.245 : Math.min(w * 0.132, h * (shot.low ? 0.17 : 0.27))) * Math.sqrt(crowd / 422))}px`;
      const day = DATES.findLast(([d]) => heads[0] >= d)?.[1] ?? "";
      if (date.current.textContent !== day) date.current.textContent = day;
      for (const el of [total.current, date.current]) el.style.opacity = String(ramp(0.4, 0.75, at));
    }
    const place = (el: HTMLElement, x: number, y: number, seen: number, letters = 0) => {
      const on = seen > 0.01 && x < width / 2 && x > shot.crop - width / 2 && Math.abs(y) < height / 2;
      el.style.visibility = on ? "visible" : "hidden";
      if (!on) return;
      el.style.transform = `translate(${w / 2 + x / size}px, ${h / 2 - y / size}px)`;
      el.style.opacity = String(seen);
      // At the edge of the screen, a name moves away from its point to stay whole.
      const room = Math.max(0, w / 2 - letters * 4.7 - 10);
      if (letters) el.style.setProperty("--shift", `${clamp(x / size, -room, room) - x / size}px`);
    };
    const span = ([from, to]: readonly [number, number]) => ramp(from, from + 0.12, at) * (1 - ramp(to - 0.12, to, at));
    for (const { name, at: [x, y], seen, wide, far } of TOWNS) {
      const el = names.current.get(name);
      if (!el) continue;
      place(el, (x - map[0]) * map[2], (y - map[1]) * map[2], wide && shot.tall && at > 4.5 && at < 5.5 ? 0 : Math.max(...seen.map(span)), name.length);
      el.style.setProperty("--far", `${(far * map[2]) / size + 12}px`);
    }
    for (const { name, at: [x, y], seen, high } of STREAMS) {
      const el = names.current.get(name);
      if (el) place(el, (x - map[0]) * map[2], (y - map[1]) * map[2], high && shot.low ? 0 : span(seen));
    }
    const { stop } = fate ?? { stop: SAFE };
    const me = whereIs(pick, stop, shot);
    if (flag.current) {
      place(flag.current, me.x, me.y, 1, 8);
      flag.current.style.setProperty("--ring", `${Math.max(16, ((1.9 * metre) / size) * (1 - fly))}px`);
    }
    if (me.gone !== away && fly === 1) setAway(me.gone);
    return true;
  };
  const status = useFilm(stage, { fragment: GROUND, maxDpr: 2, floor: 48, setup, read: reading, draw });

  const hit = (e: PointerEvent<HTMLElement>) => {
    const [box, now] = [stage.current?.getBoundingClientRect(), shown.current];
    if (!box || !now || now.shot.fly > 0) return -1;
    return nearest((e.clientX - box.left - box.width / 2) * now.dense, (box.top + box.height / 2 - e.clientY) * now.dense, now.shot);
  };
  const choose = (e: PointerEvent<HTMLElement>) => {
    const id = (e.target as HTMLElement).closest("button, a") ? -1 : hit(e);
    if (id >= 0) setPick(id);
  };
  const hover = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "touch") setOver((e.target as HTMLElement).closest("button, a, p, h1, h2") ? -1 : hit(e));
  };
  const another = () => setPick(someone(stage.current, shown.current, pick));
  const ranks = { onPointerUp: choose, onPointerMove: hover, onPointerLeave: () => setOver(-1) };
  const mine = fate && (fate.stop >= SAFE ? "He came home." : `He is missing from roll call ${fate.where}.`);

  return (
    <div ref={root} style={PALETTE} className="relative bg-(--meadow) font-[Newsreader_Variable,Newsreader,Georgia,serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--snow)">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 text-[1.125rem] font-medium sm:px-8 lg:px-[4vw]">
        <a href="#ranks" className={`flex items-center gap-2 text-[1.5rem] leading-none font-semibold tracking-[-0.03em] ${FOCUS}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6"><path d="M2 20 14 4" stroke="currentColor" strokeWidth="1.6" /><circle cx="15.5" cy="6" r="5" fill="var(--man)" /></svg> Legend
        </a>
        <nav aria-label="In this page" className="flex gap-6 sm:gap-8">
          <a href="#map" className={`inline-flex min-h-11 items-center underline decoration-1 underline-offset-5 ${FOCUS}`}>The map</a>
          <a href="#method" className={`inline-flex min-h-11 items-center underline decoration-1 underline-offset-5 ${FOCUS}`}>Method</a>
        </nav>
      </header>
      <main>
        <div className="relative">
          <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden" aria-hidden="true">
            <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-500 ${status === "ready" ? "" : "opacity-0"}`} />
            {CITIES.map(({ name, under }) => (
              <div key={name} ref={(el) => void (el ? names.current.set(name, el) : names.current.delete(name))} className="invisible absolute top-0 left-0">
                <i className="absolute -top-1 -left-1 size-2 rounded-full border-[1.5px] border-(--ink) bg-(--snow)" />
                <i className={`absolute left-[-0.5px] w-px bg-(--ink) ${under ? "top-1" : "bottom-1"}`} style={{ height: "var(--far)" }} />
                <span className="absolute left-(--shift) -translate-x-1/2 text-[1.125rem] leading-none font-medium whitespace-nowrap" style={{ [under ? "top" : "bottom"]: "calc(var(--far) + 0.5rem)" }}>{name}</span>
              </div>
            ))}
            {STREAMS.map(({ name }) => (
              <span key={name} ref={(el) => void (el ? names.current.set(name, el) : names.current.delete(name))} className="invisible absolute top-0 left-0 text-[1.0625rem] leading-none whitespace-nowrap text-[#1f4145]">{name}</span>
            ))}
            <div ref={flag} className="invisible absolute top-0 left-0">
              <i className="absolute rounded-full border-2 border-(--man)" style={{ width: "var(--ring)", height: "var(--ring)", left: "calc(var(--ring) / -2)", top: "calc(var(--ring) / -2)" }} />
              <span className="absolute left-(--shift) -translate-x-1/2 bg-(--man) px-1.5 pt-1.5 pb-1 text-[0.9375rem] leading-none font-medium whitespace-nowrap text-[#fff] tabular-nums" style={{ top: "calc(var(--ring) / 2 + 0.375rem)" }}>{`no.\u00a0${number(pick + 1)}`}</span>
            </div>
            <div className="absolute end-5 top-20 text-end sm:end-8 lg:end-[4vw] landscape:[@media(max-height:620px)]:top-5 portrait:top-[clamp(1.25rem,calc(100svh-42.5rem),5rem)]">
              <p ref={total} className="leading-[0.86] font-medium tracking-[-0.05em] opacity-0 tabular-nums">422 000</p>
              <p ref={date} className="mt-3 landscape:[@media(max-height:620px)]:mt-2 text-[clamp(1.0625rem,1.45vw,1.375rem)] leading-tight opacity-0">June 24, 1812, on the Niemen</p>
            </div>
          </div>
          <div className="relative -mt-[100lvh]">
            <section id="ranks" data-beat className="relative min-h-[118svh]" {...ranks}>
              <div ref={intro} className="absolute inset-x-5 top-22 grid gap-x-[5vw] gap-y-5 sm:inset-x-8 lg:inset-x-[4vw] landscape:grid-cols-[auto_minmax(0,27rem)] landscape:justify-between">
                <h1 className="text-[min(10.6vw,20svh)] leading-[0.84] font-medium tracking-[-0.055em] portrait:text-[min(19.5vw,10.5svh)]">One dot,<br />one man</h1>
                <div className="landscape:pt-[0.6vw]">
                  <p className="text-[clamp(1.125rem,1.45vw,1.4375rem)] leading-[1.4]">On June 24, 1812, the Grande Armée enters Russia. Here are its 422,000 men, seen from high above. Yours is no.&nbsp;{number(pick + 1)}. Follow him, or touch another one in the ranks.</p>
                  <button type="button" onClick={another} className={`${BUTTON} mt-4`}>Another man</button>
                </div>
              </div>
            </section>
            <Beat title="One square, a thousand men" ranks={ranks}>There are 422 squares: you can count them. That is the number that Charles-Joseph Minard, a retired engineer, writes on the bank of the Niemen in 1869, on a map that became famous.</Beat>
            <Beat title="A column as wide as its number">On the map, the fewer men are left, the narrower the band. At Wilna, 82,000 have already gone to hold the north. The other 340,000 take the road to Moscow.</Beat>
            <Beat title="July, with no major battle">A month of marching, and almost half of the column is missing. Smolensk is three weeks away, Borodino six. It is 28 to 30&nbsp;°C on the road, the bread doesn’t arrive, epidemics begin.</Beat>
            <Beat title="Moscow">They arrive on September 14. Out of every ten men who left Wilna, three remain. The dark patch behind them is Borodino: 27,000 men in a single day.</Beat>
            <Beat title="Winter did not do it all">240,000 men are already missing: more than half of all the losses. On the map, the thermometer only touches zero on October 18, the day before they leave.</Beat>
            <Beat title="Then comes the cold" high>Minus 26 degrees in mid-November, minus 37 in December. The column passes through Smolensk again, where it once numbered 145,000. They are 24,000.</Beat>
            <Beat title="The Berezina" high>30,000 men from Polotzk join it, and it is back up to 50,000. There are two bridges, and ice. On the other side, the map counts 28,000.</Beat>
            <Beat title="To each his place" ranks={ranks} high>Ten thousand come back, and take their place in the ranks again. Six thousand return from the north, where they had stayed. Of the 400,000 others, 4,000 come back: one in a hundred.</Beat>
            <Beat title="The same ranks, in December" ranks={ranks} last high>
              {`Yours was no.\u00a0${number(pick + 1)}. ${mine ?? ""} `}At the edge of his map, Minard noted: “The Cossacks cross the frozen Niemen at a gallop.” <span className="mt-5 block"><button type="button" onClick={another} className={BUTTON}>Another man</button></span>
            </Beat>
          </div>
        </div>
        <Chart />
      </main>
      <p aria-live="polite" className="sr-only">{away && mine ? `Man no. ${pick + 1}. ${mine}` : ""}</p>
      <footer className="bg-(--snow) px-5 pt-6 pb-24 text-[1.0625rem] leading-[1.45] sm:px-8 lg:px-[4vw]">Demonstration page. The newspaper Legend is imaginary; the map, its numbers and its sources are not.</footer>
    </div>
  );
}

/** One moment of the story: its text stays in place while the picture moves on. */
function Beat({ title, children, ranks, last, high }: { title: string; children: ReactNode; ranks?: Record<string, unknown>; last?: boolean; high?: boolean }) {
  return (
    <section data-beat className={`relative px-5 sm:px-8 lg:px-[4vw] ${last ? "min-h-[150svh]" : "min-h-[190svh] pb-[24svh]"}`} {...ranks}>
      <div className={`sticky top-22 max-w-[40rem] landscape:[@media(max-height:620px)]:top-5 landscape:max-w-[44vw] ${high ? "portrait:top-[clamp(6.5rem,calc(100svh-37.25rem),10.5rem)]" : "portrait:top-[calc(24.5vw+clamp(5.25rem,calc(100svh-38.5rem),9.5rem))]"}`}>
        <h2 className={TITLE}>{title}</h2>
        <p className={TEXT}>{children}</p>
      </div>
    </section>
  );
}

/** The map redrawn: one unit is worth one kilometer, north is up. */
const [CHART_X, CHART_Y, CHART_W, CHART_H] = [-48, -128, 964, 368];
function ribbon({ spots }: Road, from: number, to: number) {
  const part = spots.filter((_, i) => i * STEP - BEFORE >= from && i * STEP - BEFORE <= to);
  const edge = (way: number) => part.map(([x, y, half, turn]) => `${(x - Math.sin(turn) * half * way).toFixed(1)} ${(-y - Math.cos(turn) * half * way).toFixed(1)}`);
  return `M${edge(1).join("L")}L${edge(-1).reverse().join("L")}Z`;
}
const BANDS = [
  { back: false, path: [ribbon(MAIN, 0, KREMLIN), ribbon(SECOND, 0, mark(1, 5)), ribbon(THIRD, 0, mark(2, 2))].join("") },
  { back: true, path: [ribbon(MAIN, KREMLIN, HOME), ribbon(SECOND, mark(1, 5), mark(1, 6)), ribbon(THIRD, mark(2, 2), mark(2, -1))].join("") },
];
/** Every number written on the map, with its place. */
const NUMBERS = [MOSCOW, POLOTZK.slice(0, 6), NORTH].flatMap((stops, column) =>
  stops.map(([lon, lat, band], i) => {
    const stages = STAGES[column] ?? [[0, "Kowno"], [9, "the north"]];
    const back = column === 0 ? i >= TURN : column === 2 && i > 2;
    const after = stages.findIndex(([k]) => k >= i);
    const exact = stages[after]?.[0] === i;
    const name = column === 2 ? (back ? "Back from the north" : "To the north") : exact ? (stages[after]?.[1] ?? "") : `Between ${stages[after - 1]?.[1] ?? ""} and ${stages[after]?.[1] ?? ""}`;
    const [x, y] = onMap(lon, lat);
    return { key: `${column} ${i}`, name: name.slice(0, 1).toUpperCase() + name.slice(1), back, men: Math.round(band * 1000), x, y: -y };
  }),
);
/** The thermometer of the map, in degrees Réaumur: longitude, degrees, date. One degree Réaumur is worth 1.25 degrees Celsius. */
const COLD: readonly (readonly [lon: number, degrees: number, day: string])[] = [
  [37.6, 0, "October 18"], [36, 0, "October 24"], [33.2, -9, "November 9"], [32, -21, "November 14"], [29.2, -11, "November"], [28.5, -20, "November 28"], [27.2, -24, "December 1"], [26.7, -30, "December 6"], [25.3, -26, "December 7"],
];
const celsius = (degrees: number) => `${(degrees * 1.25).toLocaleString("en-US", { maximumFractionDigits: 1 }).replace("-", "−")} °C`;
const frost = (degrees: number) => 132 - degrees * 2.4;
/** The bottom of the return band, above a temperature. */
const under = (x: number) => {
  const [, y, half] = MAIN.spots.slice(Math.round((KREMLIN + BEFORE) / STEP)).reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
  return half - y;
};
/** The names, beside the bands: never on them. */
const LABELS: readonly (readonly [name: string, x: number, y: number, side: "start" | "middle" | "end"])[] = [
  ["Kowno", -7, 5, "end"], ["Wilna", 89, 74, "start"], ["Polotzk", 300, -77, "middle"], ["Witebsk", 396, -66, "middle"], ["Smolensk", 540, -9, "middle"], ["Mojaisk", 742, -87, "middle"],
  ["Moscow", 869, -114, "middle"], ["Malo-Jarosewli", 811, 8, "middle"], ["Studienska", 281, 92, "end"],
];
const START = { name: "On the Niemen", back: false, men: ALL, x: 0, y: 0 };

function Chart() {
  const [near, setNear] = useState<typeof START | null>(null);
  const { name, back, men } = near ?? START;
  const find = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = [CHART_X + ((e.clientX - box.left) / box.width) * CHART_W, CHART_Y + ((e.clientY - box.top) / box.height) * CHART_H];
    const far = (one: typeof START) => Math.hypot(one.x - x, one.y - y);
    const best = NUMBERS.reduce((a, b) => (far(b) < far(a) ? b : a));
    setNear(far(best) < 60 ? best : null);
  };
  const line = COLD.map(([lon, degrees]) => `${onMap(lon, 0)[0].toFixed(1)} ${frost(degrees)}`).join("L");
  return (
    <section id="map" className="bg-(--snow) px-5 pt-[14svh] sm:px-8 lg:px-[4vw]">
      <div className="grid gap-x-[4vw] gap-y-8 lg:grid-cols-[auto_1fr]">
        <div>
          <h2 className={TITLE}>The map, redrawn</h2>
          <p className={TEXT}>The same numbers, and Minard’s drawing: the width of the band is the number of men. In blue they advance, in black they return, and the cold is read below. Touch or hover over a band: its number is written at its own size.</p>
        </div>
        <p className="min-h-[calc(clamp(4.5rem,13.2vw,13rem)*0.86+2.5rem)] lg:text-end">
          <bdi className="block leading-[0.86] font-medium tracking-[-0.05em] tabular-nums" style={{ fontSize: `max(1.125rem, calc(clamp(4.5rem, 13.2vw, 13rem) * ${Math.sqrt(men / ALL).toFixed(3)}))` }}>{number(men)}</bdi>
          <span className="mt-3 block text-[clamp(1.0625rem,1.45vw,1.375rem)] leading-tight">{`${name}, ${back ? "on the way back" : "on the way out"}`}</span>
        </p>
      </div>
      <div tabIndex={0} role="region" aria-label="Map of the losses of the Grande Armée, scrollable" className={`-mx-5 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 ${FOCUS}`}>
        <svg viewBox={`${CHART_X} ${CHART_Y} ${CHART_W} ${CHART_H}`} role="img" aria-label="422,000 men cross the Niemen, 100,000 enter Moscow, 10,000 cross the Niemen again. The numbers are in the table." onPointerDown={find} onPointerMove={find} onPointerLeave={() => setNear(null)} className="w-full min-w-[62rem] text-[12px]">
          {COLD.map(([lon, degrees]) => <path key={lon} d={`M${onMap(lon, 0)[0]} ${under(onMap(lon, 0)[0]) + 3}V${frost(degrees)}`} stroke="var(--ink)" strokeWidth="0.4" opacity="0.6" />)}
          {BANDS.map(({ back: home, path }) => <path key={path} d={path} fill={home ? "var(--ink)" : "#6f86bd"} stroke={home ? "var(--snow)" : "none"} strokeWidth="1.6" paintOrder="stroke" />)}
          <path d={`M${line}`} fill="none" stroke="var(--ink)" strokeWidth="1.4" strokeLinejoin="round" />
          {COLD.map(([lon, degrees, day], i) => (
            <g key={lon} transform={`translate(${onMap(lon, 0)[0]} ${frost(degrees)})`} fill="var(--ink)">
              <circle r="2.6" stroke="var(--snow)" strokeWidth="1" />
              {i !== 4 && i !== 6 && <text textAnchor="middle" y="16"><tspan fontWeight="600">{celsius(degrees)}</tspan><tspan x="0" dy="13">{day}</tspan></text>}
            </g>
          ))}
          {LABELS.map(([city, x, y, side]) => <text key={city} x={x} y={y} textAnchor={side} fill="var(--ink)" fontWeight="500">{city}</text>)}
          {near && <circle cx={near.x} cy={near.y} r="5" fill="var(--snow)" stroke="var(--ink)" strokeWidth="2" />}
        </svg>
      </div>
      <details className="mt-8 max-w-[52rem] border-y border-(--ink) text-[1.125rem]">
        <summary className={`cursor-pointer py-4 font-medium ${FOCUS}`}>All the numbers on the map</summary>
        <div tabIndex={0} role="region" aria-label="Table of the numbers" className={`max-h-[60svh] overflow-auto pb-4 ${FOCUS}`}>
          <table className="w-full text-start tabular-nums">
            <thead><tr className="border-b border-(--ink) [&>th]:py-2 [&>th]:text-start [&>th]:font-medium"><th scope="col">Place</th><th scope="col">Direction</th><th scope="col" className="text-end!">Men</th></tr></thead>
            <tbody>
              {NUMBERS.map(({ key, name, back, men }) => (
                <tr key={key} className="border-b border-[#14160e33] [&>*]:py-1.5"><th scope="row" className="text-start font-normal">{name}</th><td>{back ? "Retreat" : "Advance"}</td><td className="text-end"><bdi>{number(men)}</bdi></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div id="method" className="grid gap-x-[5vw] gap-y-10 pt-[14svh] pb-[10svh] text-[1.1875rem] leading-[1.45] lg:grid-cols-3 [&_h3]:mb-3 [&_h3]:text-[1.625rem] [&_h3]:leading-tight [&_h3]:font-medium [&_h3]:tracking-[-0.02em]">
        <h2 className={`${TITLE} lg:col-span-3`}>Method</h2>
        <div>
          <h3>What comes from the map</h3>
          <p>The numbers, the places, their spelling (except for Moscow) and the temperatures, converted from Réaumur. Between two written numbers, the loss is spread along the road. The dates come from the Fondation Napoléon, the rivers from Natural Earth. The shadows are those of the noon sun: one meter for a man in June, eight in December.</p>
        </div>
        <div>
          <h3>What the page drew by lot</h3>
          <p>Which man stops where. The numbers, the ranks and the fate of each one are drawn by lot, in the proportions of the map. Nobody has ever known, man by man, what this page draws.</p>
        </div>
        <div>
          <h3>What the map does not say</h3>
          <p>Missing does not mean dead. Minard counts those present: a missing man may be dead, sick, captured or a deserter. He counts neither the Russians nor the civilians. And other historians give other totals.</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[1.0625rem] lg:col-span-3">
          {SOURCES.map(({ label, href }) => <li key={href}><a href={href} className={`inline-flex min-h-11 items-center underline decoration-1 underline-offset-4 ${FOCUS}`}>{label}</a></li>)}
        </ul>
      </div>
    </section>
  );
}
const SOURCES = [
  { label: "Minard’s map, 1869", href: "https://commons.wikimedia.org/wiki/File:Minard.png" },
  { label: "Its transcription, in HistData", href: "https://cran.r-project.org/package=HistData" },
  { label: "Timeline, Fondation Napoléon", href: "https://www.napoleon.org/histoire-des-2-empires/chronologies/chronologie-de-la-correspondance-generale-de-napoleon-bonaparte-tome-12-la-campagne-de-russie-1812/" },
  { label: "From the Niemen to Moscow, Fondation Napoléon", href: "https://www.napoleon.org/en/history-of-the-two-empires/timelines/napoleons-russian-campaign-from-the-niemen-to-moscow/" },
  { label: "Rivers, Natural Earth", href: "https://www.naturalearthdata.com/" },
];
