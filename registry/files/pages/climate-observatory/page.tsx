"use client";

import "@fontsource-variable/public-sans/index.css";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { bake } from "@/lib/sillage/pages/bake";
import { along, between, clamp, isLying, ramp, stepBack, useBeats, useFreeBands } from "@/lib/sillage/pages/beats";
import { stencil } from "@/lib/sillage/pages/letters";
import { pin } from "@/lib/sillage/pages/pins";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions } from "@/lib/sillage/pages/studio";

const PALETTE = { "--sky": "#a9cfe3", "--salt": "#e9e9e8", "--ink": "#0d1d28", "--cold": "#12589c", "--warm": "#b3161f" } as CSSProperties;

/** L'écart de chaque année à la moyenne de 1951 à 1980, en centièmes de degré. NASA GISTEMP v4, terres et océans, lu le 23 décembre 2026. */
const SERIES: readonly number[] = [
  -17, -9, -11, -17, -29, -34, -32, -36, -18, -11, -36, -23, -28, -31, -31, -23, -11, -11, -28, -18, -9, -16, -29, -37, -47, -26, -22, -38, -42, -48, -43, -44, -37, -35, -16, -14, -36, -46, -30, -28, -27, -19, -29, -27, -27, -22, -11, -22, -20, -36, -16, -9, -16, -29, -13, -20, -15,
  -3, 0, -2, 12, 18, 6, 9, 20, 9, -7, -3, -11, -11, -17, -7, 1, 8, -13, -14, -19, 5, 6, 3, -2, 6, 3, 5, -20, -11, -6, -2, -8, 5, 3, -8, 1, 16, -7, -1, -10, 18, 7, 16, 26, 32, 14, 31, 16, 12, 18, 32, 39, 27, 45, 41, 22, 23, 31, 45, 33, 47, 61, 38, 39, 54, 63, 62, 54, 68, 64, 67, 55, 66, 73,
  61, 65, 68, 75, 90, 101, 92, 85, 98, 101, 85, 89, 117, 128, 119,
];
const FIRST = 1880;
const COUNT = SERIES.length;
const LAST = FIRST + COUNT - 1;
const SOURCE = "https://data.giss.nasa.gov/gistemp/";
const gap = (year: number) => (SERIES[year - FIRST] ?? 0) / 100;
const degrees = (value: number) => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, signDisplay: "exceptZero" }).format(value).replace("-", "−")} °C`;

/** Une lame : son pas dans la rangée, sa largeur, son épaisseur. La moyenne est à une unité du sol, un degré en vaut 0,9. */
const [STEP, WIDE, THICK, DEGREE] = [0.12, 0.62, 0.026, 0.9];
const place = (year: number) => (year - FIRST - (COUNT - 1) / 2) * STEP;

/** La croûte de sel : des polygones aux bords soulevés. Hauteur, puis ses deux pentes. */
const CRUST = `
varying vec2 vUv;
vec2 spot(vec2 p) { p = mod(p, 9.0); return 0.12 + 0.76 * fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float toss(vec2 p, float turn) { p = mod(p, turn); return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float soft(vec2 p, float turn) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(toss(i, turn), toss(i + vec2(1, 0), turn), f.x), mix(toss(i + vec2(0, 1), turn), toss(i + vec2(1, 1), turn), f.x), f.y);
}
float edge(vec2 x) {
  vec2 n = floor(x), f = fract(x), cell = vec2(0.0), to = vec2(0.0);
  float best = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), r = g + spot(n + g) - f;
    float d = dot(r, r);
    if (d < best) { best = d; to = r; cell = g; }
  }
  best = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = cell + vec2(i, j), r = g + spot(n + g) - f;
    if (dot(to - r, to - r) > 0.00001) best = min(best, dot(0.5 * (to + r), normalize(r - to)));
  }
  return best;
}
float high(vec2 uv) {
  vec2 x = uv * 9.0;
  x += (vec2(soft(x * 4.0, 36.0), soft(x * 4.0 + 5.0, 36.0)) - 0.5) * 0.16;
  float e = edge(x);
  return exp(-e * e * 1100.0) * (0.35 + 0.7 * soft(x * 9.0, 81.0)) * (0.7 + 0.5 * soft(x * 34.0, 306.0)) + 0.035 * soft(x * 22.0, 198.0) + 0.018 * soft(x * 60.0, 540.0);
}
void main() {
  float d = 1.0 / 1536.0, h = high(vUv);
  gl_FragColor = vec4(h, high(vUv + vec2(d, 0.0)) - h, high(vUv + vec2(0.0, d)) - h, 1.0);
}`;

/**
 * Toute l'image. Un rayon part de l'œil et traverse la rangée lame après lame : chacune retient sa part de couleur, renvoie un peu du ciel,
 * et montre sa tranche. Ce qui en sort éclaire le reste : le ciel, le titre, ou le sel, où un second rayon remonte vers le soleil à travers le même verre.
 */
const VIEW = {
  vertex: `
varying vec3 vRay;
varying vec2 vAt;
void main() {
  vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  vRay = (inverse(viewMatrix) * vec4(far.xyz / far.w, 0.0)).xyz;
  vAt = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,
  fragment: `
varying vec3 vRay;
varying vec2 vAt;
uniform sampler2D uRows, uCrust, uYears, uDecades, uTitle;
uniform vec4 uBox;
uniform vec3 uSun;
uniform float uDusk, uDeep, uWet, uStain, uPixel, uRing;
const float STEP = ${STEP}, WIDE = ${WIDE}, HALF = ${THICK / 2}, MID = ${(COUNT - 1) / 2}, CABLE = ${-(WIDE / 2 + 0.05)};

float chance(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(chance(i), chance(i + vec2(1, 0)), f.x), mix(chance(i + vec2(0, 1)), chance(i + vec2(1, 1)), f.x), f.y);
}
/* L'air près du sol : tout s'y fond au loin. */
vec3 haze() { return mix(vec3(0.78, 0.86, 0.88), vec3(0.98, 0.72, 0.5), uDusk); }
vec3 sky(vec3 d) {
  float h = max(d.y, 0.0), near = max(dot(d, uSun), 0.0);
  vec3 c = mix(haze(), mix(vec3(0.34, 0.6, 0.78), vec3(0.6, 0.62, 0.7), uDusk), smoothstep(0.0, 0.17, h));
  c = mix(c, mix(vec3(0.16, 0.38, 0.62), vec3(0.2, 0.34, 0.56), uDusk), smoothstep(0.1, 0.55, h));
  c = mix(c, vec3(0.03, 0.12, 0.29), uDeep * smoothstep(0.03, 0.2, h));
  c += mix(vec3(0.44, 0.42, 0.36), vec3(0.7, 0.36, 0.13), uDusk) * (0.09 * pow(near, 7.0) + 0.26 * pow(near, 160.0) + 1.2 * pow(near, 1400.0));
  float a = atan(d.x, -d.z) * 3.0;
  for (int i = 0; i < 2; i++) {
    float k = float(i), ridge = 0.034 - 0.014 * k + (0.036 - 0.016 * k) * (grain(vec2(a * (1.7 + k), k * 7.0)) - 0.42) + 0.007 * grain(vec2(a * 8.0, k + 3.0)) + 0.0024 * grain(vec2(a * 31.0, k + 5.0));
    vec3 rock = mix(vec3(0.2, 0.34, 0.5), vec3(0.42, 0.33, 0.46), uDusk) * (0.8 + 0.4 * grain(vec2(a * 14.0 + d.y * 160.0, d.y * 260.0 + k)));
    c = mix(c, mix(haze(), rock, (0.3 + 0.2 * k) * smoothstep(-0.004, ridge + 0.012, d.y)), smoothstep(ridge + 0.0009, ridge - 0.0009, d.y));
  }
  return c + vec3(3.2, 2.7, 2.0) * smoothstep(0.99984, 0.99993, near);
}

/* Ce qu'un bord couvre d'un point de l'image : \`foot\` est la taille de ce point, à cette distance. */
float cover(float inside, float foot) { return clamp(inside / foot + 0.5, 0.0, 1.0); }
float strip(float off, float size, float foot) { return clamp((size - abs(off)) / foot + 0.5, 0.0, min(1.0, 2.0 * size / foot)); }
/* Deux faces de verre traité : ce qu'elles renvoient, selon l'angle. */
float shine(float cosine) { float f = 0.02 + 0.98 * pow(1.0 - cosine, 5.0); return 2.0 * f / (1.0 + f); }

vec3 row(vec3 o, vec3 d, float gone, inout vec3 keep, inout float bent) {
  vec3 give = vec3(0.0), a = abs(d), way = vec3(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0, d.z < 0.0 ? -1.0 : 1.0);
  d = way * max(a, vec3(0.0001));
  vec3 one = (vec3(-MID * STEP - 0.05, 0.0, -WIDE * 0.5) - o) / d, two = (vec3(MID * STEP + 0.05, 2.2, WIDE * 0.5 + 0.62) - o) / d;
  vec3 low = min(one, two), top = max(one, two);
  float from = max(max(low.x, low.y), max(low.z, 0.0)), to = min(min(top.x, top.y), top.z);
  if (to <= from) return give;
  float i = floor((o.x + d.x * from) / STEP + MID + 0.5 - 0.2 * way.x), last = floor((o.x + d.x * to) / STEP + MID + 0.5 + 0.2 * way.x);
  float back = shine(a.x), slant = 1.0 / max(a.x, 0.28);
  vec3 around = d.y < 0.0 ? mix(vec3(0.7, 0.72, 0.74), haze(), 0.4) : sky(vec3(-d.x, d.y, d.z));
  vec3 behind = d.y < 0.0 ? vec3(0.74) + 0.5 * pow(max(dot(vec3(d.x, -d.y, d.z), uSun), 0.0), 12.0) : min(sky(d) * 0.75 + 0.3, vec3(2.2));
  for (int n = 0; n < ${COUNT}; n++) {
    if ((last - i) * way.x < -0.5 || max(keep.r, max(keep.g, keep.b)) < 0.004) break;
    if (i >= 0.0 && i < ${COUNT}.0) {
      vec4 dye = texelFetch(uRows, ivec2(int(i), 0), 0), rim = texelFetch(uRows, ivec2(int(i), 1), 0);
      float x = (i - MID) * STEP, high = dye.a, rung = uRing < 0.0 ? 0.0 : exp(-max(uRing - i, 0.0) * 0.3) * step(i, uRing);
      vec3 glass = rim.rgb * (1.0 + 1.6 * rung);
      // Le dessus, vu d'en haut.
      float t = (high - o.y) / d.y, foot = (gone + max(t, 0.0)) * uPixel;
      if (o.y > high && t > 0.0) {
        vec2 q = (o + d * t).xz;
        float part = strip(q.x - x, HALF, foot * length(vec2(1.0, d.x / d.y))) * cover(WIDE * 0.5 - abs(q.y - rim.a), foot / a.y);
        give += keep * part * (glass * 0.9 + 0.3 * around);
        keep *= 1.0 - part;
      }
      // Les deux tranches, celle de devant et celle de derrière, et la face entre les deux.
      for (int side = 0; side < 3; side++) {
        if (side == 1) {
          t = (x - o.x) / d.x;
          if (t <= 0.0) continue;
          foot = (gone + t) * uPixel;
          vec3 p = o + d * t;
          float part = cover(high - p.y, foot) * cover(p.y, foot) * cover(WIDE * 0.5 - abs(p.z - rim.a), foot / a.x);
          if (part <= 0.0) continue;
          // L'arête du dessus accroche la lumière.
          give += keep * part * strip(high - 0.005 - p.y, 0.005, foot) * (0.45 + 0.5 * glass);
          give += keep * keep * part * back * around + keep * part * rung * rim.rgb * 0.5;
          vec2 cell = vec2(way.x < 0.0 ? rim.a + WIDE * 0.5 - 0.045 - p.z : p.z - rim.a - WIDE * 0.5 + 0.265, p.y - 0.1) / vec2(0.22, 0.088);
          if (cell == clamp(cell, 0.0, 1.0)) {
            float mark = textureLod(uYears, (vec2(mod(i, 12.0), 12.0 - floor(i / 12.0)) + cell) / vec2(12.0, 13.0), max(0.0, log2(foot / a.x * 727.0))).a * part * exp(-max(bent - 0.2, 0.0) * 0.9);
            give += keep * mark * 0.7;
            keep *= 1.0 - mark * 0.8;
          }
          keep *= mix(vec3(1.0), exp(-dye.rgb * slant) * (1.0 - back), part);
          bent += part;
        } else {
          t = (rim.a - way.z * (1.0 - float(side)) * WIDE * 0.5 - o.z) / d.z;
          if (t <= 0.0) continue;
          foot = (gone + t) * uPixel;
          vec3 p = o + d * t;
          float part = strip(p.x - x, HALF, foot / a.z) * cover(high - p.y, foot) * cover(p.y, foot);
          if (part <= 0.0) continue;
          float u = abs(p.x - x) / HALF, up = clamp(p.y / high, 0.0, 1.0);
          // La lumière entre par l'arrière et file dans l'épaisseur : la tranche s'allume, plus claire vers le haut et sur ses deux chanfreins.
          vec3 c = glass * behind * (0.72 + 0.4 * up * up + 0.22 * grain(vec2(i * 3.1 + u * 2.0, p.y * 4.0)) - 0.3 * smoothstep(0.5, 0.72, u)) + around * (0.04 + 0.55 * smoothstep(0.76, 0.86, u));
          part *= side == 0 ? 0.97 : 0.6;
          give += keep * part * c;
          keep *= 1.0 - part;
        }
      }
    }
    i += way.x;
  }
  return give;
}

/* Ce que le soleil perd dans le verre avant de toucher le sel. Plus la lame est loin, plus son bord est flou. */
vec3 stained(vec3 g) {
  vec3 keep = vec3(1.0), s = uSun;
  s.x = (s.x < 0.0 ? -1.0 : 1.0) * max(abs(s.x), 0.02);
  float way = sign(s.x), first = (-WIDE * 0.5 - g.z) / s.z, second = (WIDE * 0.5 + 0.62 - g.z) / s.z;
  float from = max(min(first, second), 0.0), to = min(max(first, second), 2.3 / s.y);
  if (to <= from) return keep;
  float i = floor((g.x + s.x * from) / STEP + MID + 0.5 - 0.3 * way), last = floor((g.x + s.x * to) / STEP + MID + 0.5 + 0.3 * way), slant = 1.0 / max(abs(s.x), 0.17);
  for (int n = 0; n < 24; n++) {
    if ((last - i) * way < -0.5) break;
    if (i >= 0.0 && i < ${COUNT}.0) {
      vec4 dye = texelFetch(uRows, ivec2(int(i), 0), 0);
      float z = texelFetch(uRows, ivec2(int(i), 1), 0).a, x = (i - MID) * STEP;
      float t = (x - g.x) / s.x, blur = 0.006 + 0.011 * abs(t);
      vec3 p = g + s * t;
      float part = t > 0.0 ? cover(dye.a - p.y, blur) * cover(WIDE * 0.5 - abs(p.z - z), blur / abs(s.x)) : 0.0;
      keep *= mix(vec3(1.0), exp(-dye.rgb * slant * uStain) * (1.0 - 0.6 * shine(abs(s.x))), part);
      for (int side = -1; side < 2; side += 2) {
        t = (z + float(side) * WIDE * 0.5 - g.z) / s.z;
        blur = 0.006 + 0.011 * abs(t);
        p = g + s * t;
        part = t > 0.0 ? strip(p.x - x, HALF, blur / abs(s.z)) * cover(dye.a - p.y, blur) : 0.0;
        keep *= mix(vec3(1.0), exp(-dye.rgb * 2.4) * 0.88, part);
      }
    }
    i += way;
  }
  float t = (CABLE - g.z) / s.z;
  vec3 p = g + s * t;
  return t > 0.0 && abs(p.x) < MID * STEP + 0.36 ? keep * (1.0 - 0.75 * strip(p.y - 1.0, 0.008, 0.006 + 0.005 * t)) : keep;
}

/* Là où l'eau affleure, le sel devient miroir. */
float wet(vec2 p) { return smoothstep(0.5, 0.62, 0.66 * grain(p * 0.31 + 4.0) + 0.34 * grain(p * 0.9) + uWet); }

vec3 salt(vec3 g, vec3 d, float far) {
  vec3 v = -d;
  vec4 crust = texture2D(uCrust, g.xz / 7.4);
  float calm = wet(g.xz) * (1.0 - smoothstep(0.32, 0.6, crust.r)), near = exp(-far * 0.05);
  // Le sel reste clair quand le soleil descend : seules ses pentes changent de valeur.
  float lit = clamp(1.0 - dot(crust.gb, normalize(uSun.xz)) * 13.0 / (1.0 + cameraPosition.y * 0.1), 0.35, 1.5);
  vec3 light = mix(vec3(1.0, 0.98, 0.94), vec3(1.0, 0.85, 0.7), uDusk), shade = mix(vec3(0.72, 0.86, 1.0), vec3(0.6, 0.68, 0.95), uDusk);
  vec3 sun = far < 40.0 ? stained(g) : vec3(1.0);
  // Le pied d'une lame, pris dans le sel.
  float i = clamp(floor(g.x / STEP + MID + 0.5), 0.0, ${COUNT - 1}.0), z = texelFetch(uRows, ivec2(int(i), 1), 0).a;
  float foot = length(max(vec2(abs(g.x - (i - MID) * STEP) - HALF, abs(g.z - z) - WIDE * 0.5), 0.0));
  vec3 c = vec3(0.9) * (light * lit * 0.82 * sun + shade * 0.21 * (1.0 - 0.5 * exp(-foot * 40.0))) * (0.96 + 0.07 * grain(g.xz * 0.8));
  // Une décennie sur dix est peinte au sol, devant sa lame.
  vec2 spot = vec2((g.x / STEP + MID) / 10.0 + 0.5, (g.z - WIDE * 0.5 - 0.2) / 0.2);
  vec2 cell = vec2((fract(spot.x) - 0.5) * 1.2 / 0.5 + 0.5, 1.0 - spot.y);
  if (cell == clamp(cell, 0.0, 1.0) && spot.x > 0.0 && spot.x < 15.0) c *= 1.0 - 0.86 * textureLod(uDecades, vec2(cell.x, (14.0 - floor(spot.x) + cell.y) / 15.0), max(0.0, log2(far * uPixel / max(v.y, 0.05) * 420.0) - 0.6)).a * smoothstep(0.85, 0.4, crust.r);
  if (calm > 0.01) {
    vec3 r = reflect(d, normalize(vec3((grain(g.xz * 5.0) - 0.5) * 0.014, 1.0, (grain(g.xz * 5.0 + 9.0) - 0.5) * 0.014))), keep = vec3(1.0);
    float bent = 0.0;
    vec3 seen = row(g, r, far, keep, bent);
    c = mix(c * mix(1.0, 0.72, calm), seen + keep * sky(r), calm * (0.05 + 0.95 * pow(1.0 - v.y, 4.0)));
  }
  return mix(c, haze(), 1.0 - exp(-far * 0.028 / (1.0 + cameraPosition.y * 0.6)));
}

void main() {
  vec3 o = cameraPosition, d = normalize(vRay), keep = vec3(1.0);
  float bent = 0.0;
  vec3 c = row(o, d, 0.0, keep, bent);
  // Le câble de la moyenne passe derrière la rangée, entre deux mâts.
  float t = (CABLE - o.z) / d.z;
  if (t > 0.0) {
    vec3 p = o + d * t;
    float foot = t * uPixel, end = MID * STEP + 0.34;
    float line = strip(p.y - 1.0, 0.0055, foot) * cover(end - abs(p.x), foot), mast = strip(abs(p.x) - end, 0.013, foot / abs(d.z)) * cover(1.05 - p.y, foot) * cover(p.y, foot);
    keep *= 1.0 - 0.94 * max(line, mast);
  }
  if (max(keep.r, max(keep.g, keep.b)) > 0.004) {
    vec3 back = d.y < 0.0 ? salt(o - d * (o.y / d.y), d, -o.y / d.y) : sky(d);
    // Le titre se dresse dans le ciel, derrière le verre : chaque lame le teinte et le décale un peu.
    vec2 at = (vAt - vec2(bent * 0.0016, 0.0) - uBox.xy) / uBox.zw * 0.5 + 0.5;
    if (at == clamp(at, 0.0, 1.0)) back = mix(back, vec3(1.6), textureLod(uTitle, at, 0.0).a);
    c += keep * back;
  }
  gl_FragColor = vec4(c / (1.0 + max(c - 0.8, 0.0) * 0.9), 1.0);
  #include <colorspace_fragment>
}`,
};

type Triple = readonly [number, number, number];
const blend = (from: Triple, to: Triple, part: number): Triple => [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part, from[2] + (to[2] - from[2]) * part];
/** Ce que le verre retient de rouge, de vert et de bleu quand on le traverse : du bleu pour une année froide, puis du jaune, de l'orange et du rouge. */
function dye(value: number): Triple {
  const [cold, warm] = [clamp(-value / 0.48) ** 0.75, clamp(value / 1.28)];
  const [amber, red] = [ramp(0, 0.3, warm), warm ** 1.3];
  return [0.012 + 0.25 * cold + 0.004 * amber + 0.02 * red, 0.005 + 0.066 * cold + 0.03 * amber + 0.33 * red, 0.009 + 0.012 * cold + 0.15 * amber + 0.3 * red];
}
/** La couleur d'une tranche : le regard y prend le verre dans toute sa largeur. */
function rim(value: number): Triple {
  const [cold, warm] = [clamp(-value / 0.48), clamp(value / 1.28)];
  let color: Triple = blend([0.3, 0.46, 0.44], [0.015, 0.2, 0.62], ramp(0, 0.5, cold));
  color = blend(color, [0.98, 0.52, 0.06], ramp(0, 0.2, warm));
  color = blend(color, [0.94, 0.17, 0.035], ramp(0.18, 0.6, warm));
  return blend(color, [0.62, 0.012, 0.035], ramp(0.6, 1, warm));
}

/** Où se tient l'œil et ce qu'il regarde, section par section : écran large, puis téléphone. */
const EYES: readonly Triple[] = [[11, 0.62, 3.9], [place(1965), 1, 5.4], [place(1897), 0.72, 2.7], [place(1976.5), 1, 2.9], [place(2028), 0.42, 4.5], [0, 1.1, 3.6], [0.2, 11, 20.5]];
const AIMS: readonly Triple[] = [[3.4, 1.42, -0.3], [place(1965), 1, 0], [place(1916), 0.76, 0], [place(1976.5), 1, 0], [place(2017), 1.36, 0], [0, 1.1, 0], [0.2, 0, 3.4]];
const TALL_EYES: readonly Triple[] = [[10.9, 0.8, 4.2], [place(1965), 1.1, 5.2], [place(1897), 0.72, 2.8], [place(1976.5), 1.06, 3], [place(2028), 0.36, 3.3], [0, 1.15, 3.6], [6.6, 6, 15]];
const TALL_AIMS: readonly Triple[] = [[6.7, 1.5, -0.4], [place(1965), 1.2, 0], [place(1912), 0.9, 0], [place(1976.5), 1.15, 0], [place(2020), 1.7, 0], [0, 1.3, 0], [6, 0, 2.6]];
/** Le décalage du cadre, en part d'écran : le ciel reste libre pour le texte. */
const SLIDE: readonly Triple[] = [[0, 0.05, 0], [0, -0.05, 0], [0, -0.03, 0], [0, -0.1, 0], [0.2, -0.06, 0], [0.1, -0.16, 0], [0, 0.08, 0]];
const TALL_SLIDE: readonly Triple[] = [[0, 0.14, 0], [0, -0.13, 0], [0, -0.13, 0], [0, -0.13, 0], [0, -0.12, 0], [0, -0.2, 0], [0, 0, 0]];
/** Un téléphone couché n’a pas de place sous le titre : la rangée entière se tient à droite du texte, puis descend sous lui. */
const LYING_EYES = EYES.with(0, [13.6, 0.7, 4.4]).with(6, [0.3, 18.5, 33.8]);
const LYING_AIMS = AIMS.with(0, [3.7, 1.42, 2.9]);
const LYING_SLIDE: readonly Triple[] = [[0, 0.05, 0], [0, -0.12, 0], [0, -0.14, 0], [0, -0.17, 0], [0.28, -0.16, 0], [0.1, -0.38, 0], [0, 0.27, 0]];
const YOURS = 5;
/** Le soleil fait sa journée pendant la lecture : son angle sur la rangée et sa hauteur, en degrés. */
const TURN = [-44, 9, -9, 5, -12, 8, 11.5];
const RISE = [9.5, 33, 24, 30, 15, 24, 17];
/** Couché, le premier soleil suit la rangée : on le voit à travers le verre, pas entre deux lettres. */
const [LYING_TURN, LYING_RISE] = [TURN.with(0, -58), RISE.with(0, 4.8)];
/** La couleur du soir, la profondeur du ciel et l'eau qui affleure, de 0 à 1. */
const DUSK = [0.45, 0, 0.1, 0, 0.42, 0.2, 0.3];
const DEEP = [1, 0, 0, 0, 0.35, 0, 0];
const POOL = [0.12, -0.04, 0.02, -0.1, 0, -0.06, -0.6];
/** La force des ombres colorées. */
const STAIN = [0.95, 1.2, 1.2, 1.2, 1.2, 1.2, 1.9];

const STUDIO: StudioOptions = { lamps: [], lens: 30 };
interface Look {
  year: number;
  /** La lame que l'on entend, ou -9. */
  note: () => number;
  title: RefObject<HTMLElement | null>;
  /** Le texte de l'accueil : la rangée se tient au-dessus de lui. */
  lead: RefObject<HTMLElement | null>;
  label: RefObject<HTMLElement | null>;
  /** Le pointeur dans l'écran, de 0 à 1, ou -1 quand il n'y est pas. */
  hover: RefObject<{ x: number; y: number }>;
  show: (year: number) => void;
  /** Où commence le dernier texte, en pixels depuis le haut. */
  sill: number;
}

function installation({ THREE, scene, camera, renderer }: Stage) {
  const lettered = (width: number, height: number, texts: readonly string[], across: number, font: string) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [width * across, height * Math.ceil(texts.length / across)];
    const pen = canvas.getContext("2d");
    if (pen) {
      pen.font = `${font} "Public Sans Variable", "Public Sans", sans-serif`;
      pen.fillStyle = "#ffffff";
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      texts.forEach((text, i) => pen.fillText(text, ((i % across) + 0.5) * width, (Math.floor(i / across) + 0.55) * height));
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    return texture;
  };
  const rows = new THREE.DataTexture(new Float32Array(COUNT * 8), COUNT, 2, THREE.RGBAFormat, THREE.FloatType);
  const uniforms = {
    uRows: { value: rows },
    uCrust: { value: bake({ THREE, renderer }, 1536, CRUST) },
    uYears: { value: lettered(160, 64, SERIES.map((_, i) => String(FIRST + i)), 12, "600 58px") },
    uDecades: { value: lettered(320, 128, Array.from({ length: 15 }, (_, i) => String(FIRST + i * 10)), 1, "500 112px") },
    uTitle: { value: new THREE.CanvasTexture(document.createElement("canvas")) },
    uBox: { value: new THREE.Vector4(9, 9, 1, 1) },
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uDusk: { value: 0 },
    uDeep: { value: 0 },
    uWet: { value: 0 },
    uStain: { value: 1 },
    uPixel: { value: 0.001 },
    uRing: { value: -9 },
  };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: VIEW.vertex, fragmentShader: VIEW.fragment, depthTest: false, depthWrite: false }));
  sheet.frustumCulled = false;
  scene.add(sheet);

  // Le titre de la page, relevé tel qu'il est dessiné, suit le défilement comme s'il y était encore.
  let [cut, low, room] = ["", 0.6, 0.3];
  const hang = (title: HTMLElement, lead: HTMLElement | null, height: number) => {
    const [box, view] = [title.getBoundingClientRect(), renderer.domElement.getBoundingClientRect()];
    const size = `${Math.round(box.width)} ${Math.round(box.height)}`;
    if (cut !== size) {
      cut = size;
      uniforms.uTitle.value.dispose();
      uniforms.uTitle.value = new THREE.CanvasTexture(stencil(title, box).canvas);
      uniforms.uTitle.value.generateMipmaps = false;
      uniforms.uTitle.value.minFilter = THREE.LinearFilter;
    }
    if (lead) {
      const under = lead.getBoundingClientRect().top - box.top;
      [low, room] = [(under + title.offsetTop) / height, (under - box.height) / height];
    }
    const pad = Number.parseFloat(getComputedStyle(title).fontSize) * 0.35;
    const [w, h] = [(box.width + pad * 2) / view.width, (box.height + pad * 2) / view.height];
    uniforms.uBox.value.set(((box.left - pad - view.left) / view.width + w / 2) * 2 - 1, 1 - ((box.top - pad - view.top) / view.height + h / 2) * 2, w, h);
  };

  const [eye, aim, tip] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let [spot, begun, seen, lift, held, out] = [0, 0, -1, 0, 0, -1];
  return ({ width, height, dpr, at, aspect, delta, pointer, still }: Shot, { year, note, title, lead, label, hover, show, sill }: Look) => {
    begun = still ? 1 : Math.min(1, begun + delta / 2.6);
    if (title.current) hang(title.current, lead.current, height);
    const tall = clamp((1.15 - aspect) / 0.45);
    const lying = isLying(width, height);
    // Un téléphone court laisse moins de ciel : la rangée descend sous le texte.
    const squat = tall * clamp((aspect - 0.47) / 0.1);
    const wanted = place(year);
    spot += (wanted - spot) * (still ? 1 : 1 - Math.exp(-delta * 6));
    const own = ramp(YOURS - 0.75, YOURS - 0.15, at) * (1 - ramp(YOURS + 0.2, YOURS + 0.8, at));
    eye.set(...along(lying ? LYING_EYES : EYES, at)).lerp(tip.set(...along(TALL_EYES, at)), tall);
    aim.set(...along(lying ? LYING_AIMS : AIMS, at)).lerp(tip.set(...along(TALL_AIMS, at)), tall);
    eye.x += own * (spot + 0.95 * (1 - 0.35 * tall) - eye.x * own);
    aim.x += own * (spot - aim.x * own);
    // Vue d'en haut, la rangée entière tient dans l'image : on recule si l'écran est moins large.
    eye.multiplyScalar(1 + (clamp(1.6 / aspect, 1, 1.4) - 1) * (1 - tall) * ramp(5, 6, at));
    // Sur un téléphone, à l'accueil, on recule jusqu'à ce que la rangée tienne entre le titre et le texte.
    const dawn = 1 - ramp(0, 0.8, at);
    const back = 1 + (clamp(0.3 / Math.max(room, 0.1), 1, 1.8) - 1) * tall * dawn;
    // Couché et peu large, on recule là où la rangée se tient à côté du texte.
    const aside = lying ? 1 + (stepBack(aspect, true) - 1) * (dawn + ramp(3.2, 4, at) * (1 - ramp(4, 4.8, at))) : 1;
    [eye.x, eye.z] = [aim.x + (eye.x - aim.x) * back * aside, aim.z + (eye.z - aim.z) * back * aside];
    if (!still) {
      eye.x += pointer.x * 0.12;
      eye.y += pointer.y * 0.06;
    }
    // Sur un écran tenu droit, le ciel monte plus haut : le soleil de midi aussi, pour rester hors du texte. Vu de plus loin, il s'écarte du titre.
    // À la fin, sur un téléphone, un soleil haut raccourcit les ombres colorées : le texte commence juste dessous.
    const noon = tall * (16 * ramp(18, 24, between(RISE, at)) + 13 * clamp((700 - width) / 200) * ramp(5, 5.8, at));
    const [turn, rise] = [((between(lying ? LYING_TURN : TURN, at) + 14 * tall * dawn + 12 * (back - 1)) * Math.PI) / 180, ((between(lying ? LYING_RISE : RISE, at) + noon) * Math.PI) / 180];
    uniforms.uSun.value.set(Math.sin(turn) * Math.cos(rise), Math.sin(rise), -Math.cos(turn) * Math.cos(rise));
    const look = () => {
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.clearViewOffset();
      camera.updateMatrixWorld();
    };
    look();
    // Droit, la fin de la rangée se loge entre le haut de l'écran et le dernier texte : de la plus haute lame au bout de son ombre.
    const close = between([0, 0, 0, 0, 0, 0, 1], at);
    const span = () => {
      const { x, y, z } = uniforms.uSun.value;
      const [from, high] = [place(2024), 1 + DEGREE * gap(2024)];
      return [tip.set(from, high, -WIDE / 2), tip.clone().set(from - (x * high) / y, 0, WIDE / 2 - (z * high) / y)].map((at) => (1 - at.project(camera).y) / 2) as [number, number];
    };
    let seat = 0;
    if (tall > 0 && close > 0) {
      const [air, low] = [0.02, sill / height - 0.02];
      const [first, last] = span();
      eye.sub(aim).multiplyScalar(1 + (1 / clamp((low - air) / (last - first), 0.6, 1) - 1) * close * tall).add(aim);
      look();
      const [top, end] = span();
      seat = Math.max((top + end - air - low) / 2, end - low);
    }
    const [slide, tallSlide] = [along(lying ? LYING_SLIDE : SLIDE, at), along(TALL_SLIDE, at)];
    // Le pied des lames se pose juste au-dessus du texte.
    const feet = (1 - tip.set(place(2010), 0, WIDE / 2).project(camera).y) / 2;
    const stand = (feet - low + 0.03 - tallSlide[1]) * dawn + tallSlide[1] - 0.08 * squat * ramp(3, 4, at) * (1 - ramp(5, 6, at)) + seat * close;
    reframe(camera, slide[0] * (1 - tall), slide[1] + (stand - slide[1]) * tall);
    camera.updateMatrixWorld();
    uniforms.uPixel.value = (camera.fov * Math.PI) / 180 / (height * dpr);

    uniforms.uDusk.value = between(DUSK, at);
    uniforms.uDeep.value = between(DEEP, at);
    // Le texte de l'accueil se lit sur du sel sec : un reflet y ferait courir les années à l'envers.
    uniforms.uWet.value = between(POOL, at) - 0.2 * tall * dawn;
    uniforms.uStain.value = between(STAIN, at) * (1 - 0.3 * tall * dawn);

    // La lame sous le pointeur : la plus proche de lui à l'écran.
    let found = -1;
    const { x: overX, y: overY } = hover.current;
    if (overX >= 0 && own < 0.5) {
      let best = 0.02;
      for (let i = 0; i < COUNT; i++) {
        const top = tip.set((i - (COUNT - 1) / 2) * STEP, 1 + (DEGREE * (SERIES[i] ?? 0)) / 100, WIDE / 2).project(camera);
        const [x, y, z] = [(top.x + 1) / 2, (1 - top.y) / 2, top.z];
        const foot = (1 - tip.set((i - (COUNT - 1) / 2) * STEP, 0, WIDE / 2).project(camera).y) / 2;
        const off = Math.abs(x - overX);
        if (z < 1 && off < best && overY > y - 0.05 && overY < foot + 0.04) [best, found] = [off, FIRST + i];
      }
    }
    if (found !== seen) {
      seen = found;
      show(found);
    }
    const rung = note();
    uniforms.uRing.value = rung;
    // La lame désignée sort du rang ; celle d'avant y rentre d'abord.
    const shown = own >= 0.5 ? year : found;
    const goal = shown > 0 ? (own >= 0.5 ? 0.6 * own : 0.16) : 0;
    const quick = still ? 1 : 1 - Math.exp(-delta * 9);
    if (shown > 0 && own < 0.5 && held !== shown) [held, lift] = [shown, Math.min(lift, 0.03)];
    lift += (goal - lift) * quick;
    const near = own >= 0.5 ? spot / STEP + (COUNT - 1) / 2 : held - FIRST;
    const last = 0.42 * ramp(3.3, 4, at) * (1 - ramp(4.2, 4.9, at));
    const state = begun * 1e3 + lift + near * 7 + last * 13 + own * 17;
    if (state !== out) {
      out = state;
      const data = rows.image.data as Float32Array;
      SERIES.forEach((value, i) => {
        const grown = ramp(0, 1, begun * 2.5 - (1.5 * i) / (COUNT - 1));
        const mine = 1 - ramp(0, 1.4, Math.abs(i - near));
        const pale = 0.8 * own * (1 - mine);
        data.set([...blend(dye(value / 100), dye(0), pale), (1 + (DEGREE * value) / 100) * grown], i * 4);
        data.set([...blend(rim(value / 100), rim(0), pale), lift * mine + (i >= COUNT - 11 ? last : 0)], (COUNT + i) * 4);
      });
      rows.needsUpdate = true;
    }
    const marked = Math.max(found, FIRST);
    tip.set(place(marked), 1 + DEGREE * gap(marked) + 0.04, WIDE / 2 + lift);
    pin(label.current, tip, camera, found > 0 ? 1 : 0);
    return begun < 1 || rung >= 0 || Math.abs(goal - lift) > 0.001 || Math.abs(wanted - spot) > 0.001;
  };
}

/** Le la, c'est la moyenne de 1951 à 1980. Un demi-ton vaut un vingtième de degré : l'incertitude de la mesure. */
const [NOTE, PACE] = [440, 0.105];
const pitch = (value: number) => NOTE * 2 ** (Math.round(value / 5) / 12);

/** Une note de verre par année. Tout est écrit d'avance dans l'horloge du son : l'image n'a qu'à la lire. */
function useChime() {
  const playing = useRef<{ context: AudioContext; from: number } | null>(null);
  const [heard, setHeard] = useState(false);
  const stop = () => {
    void playing.current?.context.close();
    playing.current = null;
    setHeard(false);
  };
  const toggle = () => {
    if (playing.current) return stop();
    const context = new AudioContext();
    const from = context.currentTime + 0.25;
    const out = new GainNode(context, { gain: 1 });
    out.connect(new DynamicsCompressorNode(context, { threshold: -14, ratio: 5 })).connect(context.destination);
    const end = from + COUNT * PACE + 2.4;
    // Le la reste tenu, très bas : on entend l'écart se creuser.
    const hum = new GainNode(context, { gain: 0 });
    hum.gain.setValueAtTime(0, from);
    hum.gain.linearRampToValueAtTime(0.05, from + 1.5);
    hum.gain.setValueAtTime(0.05, end - 2);
    hum.gain.linearRampToValueAtTime(0, end);
    hum.connect(out);
    const drone = new OscillatorNode(context, { frequency: NOTE / 2 });
    drone.connect(hum);
    drone.start(from);
    drone.stop(end);
    drone.onended = () => playing.current?.context === context && stop();
    SERIES.forEach((value, i) => {
      const at = from + i * PACE;
      // Le verre sonne avec un second partiel, plus haut et plus bref.
      for (const [times, force, fall] of [[1, 0.2, i === COUNT - 1 ? 2.2 : 0.7], [2.76, 0.05, 0.16]] as const) {
        const tone = new OscillatorNode(context, { frequency: pitch(value) * times });
        const veil = new GainNode(context, { gain: 0 });
        veil.gain.setValueAtTime(0, at);
        veil.gain.linearRampToValueAtTime(force, at + 0.004);
        veil.gain.exponentialRampToValueAtTime(0.0001, at + fall);
        tone.connect(veil).connect(out);
        tone.start(at);
        tone.stop(at + fall);
      }
    });
    playing.current = { context, from };
    setHeard(true);
  };
  useEffect(() => () => void playing.current?.context.close(), []);
  const note = () => (playing.current ? (playing.current.context.currentTime - playing.current.from) / PACE : -9);
  return { heard, toggle, note };
}

/** La teinte d'une année à plat, pour la frise. */
const tint = (value: number) => {
  const mix = (from: string, to: string, part: number) => `color-mix(in oklab, ${to} ${Math.round(clamp(part) * 100)}%, ${from})`;
  if (value < 0) return mix("#b9c4c4", "#12589c", -value / 0.4);
  return value < 0.5 ? mix("#d8c9a4", "#ee8a1f", value / 0.5) : mix("#ee8a1f", "#b3161f", (value - 0.5) / 0.75);
};
const CSV = `annee;ecart_celsius\n${SERIES.map((value, i) => `${FIRST + i};${(value / 100).toFixed(2)}`).join("\n")}\n`;

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const TITLE = "text-[clamp(2.5rem,5.6vw,5.5rem)] leading-[0.98] font-extralight tracking-[-0.045em]";
const TEXT = "mt-5 max-w-[33rem] text-[1.125rem] leading-[1.5]";
const SHORT = "[@media(max-height:30rem)]:landscape:text-[1rem] [@media(max-height:30rem)]:landscape:leading-[1.4]";
const PLAIN = `inline-flex min-h-12 items-center border-b border-(--ink) text-[1.0625rem] font-medium transition-[border-width] duration-150 hover:border-b-2 ${FOCUS}`;

/** La page d'une installation imaginaire, plantée avec de vraies mesures : une lame de verre par année, de 1880 à 2025. */
export function ClimateObservatory() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const lead = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const hover = useRef({ x: -1, y: -1 });
  const [year, setYear] = useState(1987);
  const [near, show] = useState(-1);
  const [said, setSaid] = useState("");
  const { read } = useBeats(root);
  const sill = useFreeBands(root)[6]?.bottom ?? 0;
  const { heard, toggle, note } = useChime();
  const status = useStudio(stage, { ...STUDIO, read }, installation, { year, note, title, lead, label, hover, show, sill });

  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const free = e.pointerType !== "touch" && !(e.target instanceof Element && e.target.closest("a, button, input, summary, table"));
      hover.current = free ? { x: e.clientX / innerWidth, y: e.clientY / innerHeight } : { x: -1, y: -1 };
    };
    addEventListener("pointermove", follow, { passive: true });
    return () => removeEventListener("pointermove", follow);
  }, []);
  const copy = async () => {
    const done = await navigator.clipboard.writeText(CSV).then(() => true, () => false);
    setSaid(done ? "146 valeurs copiées." : "Le navigateur a refusé la copie\u00a0: ouvrez le tableau et sélectionnez-le.");
  };
  const section = "relative min-h-[160svh] px-5 pt-[43svh] sm:px-8 lg:px-[4vw]";
  const listen = (
    <button type="button" onClick={toggle} className={`inline-flex min-h-12 items-center rounded-full border border-(--ink) px-6 text-[1.0625rem] font-medium transition-colors duration-150 hover:bg-(--ink) hover:text-(--salt) ${FOCUS}`}>
      {heard ? "Arrêter" : "Écouter la série"}
    </button>
  );
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--salt) font-[Public_Sans_Variable,Public_Sans,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--salt)">
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 text-[1.0625rem] font-medium text-[#fff] sm:px-8 lg:px-[4vw]">
        <a href="#layers" className="text-[1.25rem] tracking-[-0.02em] max-[22rem]:text-[1.0625rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">Observatoire du sel</a>
        <a href="#measurements" className={`${PLAIN} border-current! max-[22rem]:text-[0.9375rem] focus-visible:outline-current`}>Les mesures</a>
      </header>
      <main>
        <div className="relative">
          <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden bg-[linear-gradient(#2c6592,#6ea4c6_34svh,var(--sky)_46svh,#f3e8da_56svh,var(--salt)_58svh)]">
            <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-svh">
              <p ref={label} style={{ opacity: 0 }} className="absolute w-max -translate-x-1/2 -translate-y-full bg-(--ink) px-3 py-1.5 text-[1rem] text-(--salt) tabular-nums">
                {near > 0 ? `${near}, ${degrees(gap(near))}` : ""}
              </p>
            </div>
          </div>
          <div className="relative -mt-[100lvh]">
            <section id="layers" data-beat className="relative flex min-h-svh flex-col justify-between px-5 pt-24 pb-20 sm:px-8 sm:pb-24 lg:px-[4vw] lg:[@media(max-height:46rem)]:pb-10 max-sm:portrait:pt-[clamp(5rem,calc(50svh-16rem),6rem)] max-sm:portrait:pb-[clamp(2rem,calc(100svh-40rem),5rem)] [@media(max-height:500px)]:pt-15 [@media(max-height:500px)]:pb-10">
              <h1 ref={title} className={`w-max text-[14.1vw] leading-[0.84] font-extralight tracking-[-0.06em] portrait:text-[23.4vw] ${status === "ready" ? "text-transparent" : "text-[#fff]"}`}>Une lame <br className="landscape:hidden" />par an</h1>
              <div ref={lead} className="max-w-[31rem] max-lg:landscape:max-w-[46vw] [@media(max-height:500px)]:pt-4 lg:[@media(max-height:46rem)]:max-w-[41rem]">
                <p className={`text-[1.125rem] leading-[1.5] max-[22rem]:text-[1.0625rem] max-[22rem]:leading-[1.4] ${SHORT}`}>146 lames de verre plantées dans le sel, de 1880 à 2025. Leur hauteur et leur teinte suivent la température moyenne du globe, mesurée par la NASA.</p>
                <p className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 max-[24rem]:gap-x-4 max-lg:landscape:flex-nowrap max-lg:landscape:gap-x-5 max-lg:landscape:whitespace-nowrap">
                  {listen}
                  <a href="#line" className={PLAIN}>Suivre la ligne</a>
                </p>
              </div>
            </section>
            <section id="line" data-beat className={section}>
              <h2 className={TITLE}>Le câble, c’est la normale</h2>
              <p className={TEXT}>Il est tendu à la température moyenne des années 1951 à 1980. Une lame qui le dépasse est une année plus chaude. Une lame qui ne l’atteint pas, une année plus froide.</p>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>Le verre bleu</h2>
              <p className={TEXT}>Avant 1938, aucune lame n’atteint le câble. La plus courte est celle de 1909, à −0,48&nbsp;°C.</p>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>1976, la dernière sous la ligne</h2>
              <p className={TEXT}>Cette année-là, il a manqué un dixième de degré. Les 49 lames suivantes sont toutes passées au-dessus.</p>
            </section>
            <section data-beat className={section}>
              <h2 className={`${TITLE} max-w-[7.2em] max-lg:landscape:max-w-[13em]`}>Les onze plus hautes sont les onze dernières</h2>
              <p className={`${TEXT} max-lg:landscape:max-w-[46vw]!`}>Aucune année d’avant 2015 ne les égale. La plus haute est 2024, à +1,28&nbsp;°C.</p>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>Et la vôtre&nbsp;?</h2>
              <label className="mt-6 block w-full max-w-[46rem] [@media(max-height:30rem)]:landscape:mt-3">
                <span className="flex items-baseline justify-between gap-6 text-[1.125rem]">
                  L’année de votre naissance <span className="text-[2.25rem] leading-none font-light tracking-[-0.03em] tabular-nums">{year}</span>
                </span>
                <svg viewBox={`0 0 ${COUNT} 44`} preserveAspectRatio="none" aria-hidden="true" className="mt-4 block h-20 w-full [@media(max-height:30rem)]:landscape:mt-2 [@media(max-height:30rem)]:landscape:h-12">
                  {SERIES.map((value, i) => <rect key={i} x={i + 0.14} width="0.72" y={Math.min(30, 30 - value * 0.22)} height={Math.max(0.8, Math.abs(value) * 0.22)} fill={FIRST + i === year ? "var(--ink)" : tint(value / 100)} />)}
                  <line x1="0" x2={COUNT} y1="30" y2="30" stroke="var(--ink)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                </svg>
                <input type="range" min={FIRST} max={LAST} value={year} aria-valuetext={`${year}, ${degrees(gap(year))}`} onChange={(e) => setYear(clamp(e.target.valueAsNumber, FIRST, LAST))} className={`h-9 w-full cursor-ew-resize accent-(--ink) ${FOCUS}`} />
              </label>
              <p aria-live="polite" className="mt-3 max-w-[46rem] text-[1.125rem] leading-[1.5] [@media(max-height:30rem)]:landscape:mt-0">
                {year === LAST ? `C’est la dernière lame plantée\u00a0: ${degrees(gap(year))}.` : `En ${year}, ${degrees(gap(year))}. L’année ${LAST} est ${gap(LAST) >= gap(year) ? "plus chaude" : "plus froide"} de ${degrees(Math.abs(gap(LAST) - gap(year))).replace("+", "")}.`}
              </p>
            </section>
            <section id="measurements" data-beat className="relative flex min-h-svh flex-col justify-end px-5 pt-[42svh] pb-20 sm:px-8 lg:px-[4vw] [@media(max-height:30rem)]:landscape:pt-0 [@media(max-height:30rem)]:landscape:pb-4">
              <h2 className={TITLE}>D’où viennent ces chiffres</h2>
              <p className={`${TEXT} ${SHORT} max-w-[38rem]! [@media(max-height:30rem)]:landscape:mt-3 [@media(max-height:30rem)]:landscape:max-w-[44rem]!`}>De GISTEMP v4, l’analyse de l’institut Goddard de la NASA&nbsp;: des stations au sol et des relevés de la surface des mers. L’incertitude d’une année récente est d’environ 0,05&nbsp;°C, et les dernières valeurs peuvent encore être corrigées. À l’écoute, le la est la moyenne de 1951 à 1980, et un demi-ton vaut 0,05&nbsp;°C.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 [@media(max-height:30rem)]:landscape:mt-3 [@media(max-height:30rem)]:landscape:gap-x-3">
                <button type="button" onClick={copy} className={`inline-flex min-h-12 items-center rounded-full bg-(--ink) px-6 text-[1.0625rem] font-medium text-(--salt) transition-colors duration-150 hover:bg-(--cold) ${FOCUS}`}>Copier les 146 valeurs</button>
                {listen}
                <a href={SOURCE} className={PLAIN}>La source, à la NASA</a>
              </div>
              <p aria-live="polite" className="mt-3 min-h-6 text-[1rem] [@media(max-height:30rem)]:landscape:mt-1">{said}</p>
            </section>
          </div>
        </div>
        <details className="px-5 pb-10 sm:px-8 lg:px-[4vw]">
          <summary className={`w-fit cursor-pointer py-3 text-[1.0625rem] font-medium ${FOCUS}`}>Le tableau, année par année</summary>
          <div role="region" aria-label="Écart de chaque année à la moyenne de 1951 à 1980" tabIndex={0} className={`mt-2 max-h-[24rem] max-w-[34rem] overflow-y-auto ${FOCUS}`}>
            <table className="w-full border-collapse text-start text-[1rem] tabular-nums">
              <thead><tr>{["Année", "Écart à la moyenne de 1951 à 1980"].map((name) => <th key={name} scope="col" className="sticky top-0 bg-(--salt) py-2 pe-6 text-start font-medium">{name}</th>)}</tr></thead>
              <tbody>
                {SERIES.map((value, i) => (
                  <tr key={i} className="border-t border-[color-mix(in_srgb,var(--ink)_18%,transparent)]">
                    <th scope="row" className="py-1.5 pe-6 text-start font-normal">{FIRST + i}</th>
                    <td className="py-1.5">{degrees(value / 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </main>
      <footer className="px-5 pt-4 pb-10 text-[1rem] sm:px-8 lg:px-[4vw]">Page de démonstration. L’installation, son lieu et l’observatoire sont imaginaires&nbsp;; les mesures sont réelles.</footer>
    </div>
  );
}
