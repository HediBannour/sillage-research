"use client";

import "@fontsource/b612/index.css";
import "@fontsource/b612/700.css";
import "@fontsource/b612-mono/index.css";
import { useRef, useState, type CSSProperties } from "react";
import { between, clamp, ramp, useBeats, useFreeBands } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";

const PALETTE = { "--night": "#0a1428", "--white": "#f5f7fb", "--route": "#ff7ad9", "--dawn": "#ff9b5e" } as CSSProperties;

/** Le ciel, la Terre et la fusée. Les distances de l'air sont en kilomètres, celles de la fusée en mètres. */
const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes, uPointer;
uniform vec3 uPlace;
uniform vec3 uSun;
uniform float uTime, uAlt, uGain, uPitch, uShift, uRoll, uZoom, uTilt, uBurn, uSpread, uSplit, uShell, uWings, uMid, uDrift;
out vec4 color;

const float EARTH = 6371.0, TOP = 6471.0, AIR = 8.0, DUST = 1.2;
const vec3 BLUE = vec3(5.802, 13.558, 33.1) * 1e-3, HAZE = vec3(3.996e-3), OZONE = vec3(9.75, 28.2, 1.3) * 1e-3;

float hash(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  return float(v.x >> 8u) / 16777215.0;
}
float noise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  uvec3 u = uvec3(ivec3(i) + 65536);
  vec4 a = vec4(hash(u), hash(u + uvec3(1, 0, 0)), hash(u + uvec3(0, 1, 0)), hash(u + uvec3(1, 1, 0)));
  vec4 b = vec4(hash(u + uvec3(0, 0, 1)), hash(u + uvec3(1, 0, 1)), hash(u + uvec3(0, 1, 1)), hash(u + uvec3(1, 1, 1)));
  vec4 m = mix(a, b, f.z);
  vec2 n = mix(m.xz, m.yw, f.x);
  return mix(n.x, n.y, f.y);
}

vec2 ball(vec3 o, vec3 d, float r) {
  float b = dot(o, d), h = b * b - dot(o, o) + r * r;
  if (h < 0.0) return vec2(1e9, -1e9);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}
/* L'air traversé jusqu'à l'espace, sans boucle : la formule de Chapman tient compte de la courbure de la Terre. */
float chapman(float x, float c) {
  float k = sqrt(1.5707963 * x);
  if (c >= 0.0) return k / ((k - 1.0) * c + 1.0);
  float s = sqrt(max(1.0 - c * c, 0.0)) * x;
  return 2.0 * sqrt(1.5707963 * s) * exp(min(x - s, 40.0)) - k / (1.0 - c * (k - 1.0));
}
/* La lumière du soleil qui arrive en un point : rougie par l'air, bleuie par l'ozone, coupée par l'ombre de la Terre. */
vec3 sunlight(vec3 p) {
  float r = length(p), c = dot(p, uSun) / r, h = r - EARTH, off = r * sqrt(max(1.0 - c * c, 0.0));
  float lit = smoothstep(-2.0, 2.5, c < 0.0 ? off - EARTH : 9.0);
  if (lit <= 0.0) return vec3(0);
  float inside = 1.0 - smoothstep(12.0, 40.0, h), layer = EARTH + 25.0;
  float crossed = c >= 0.0 ? inside : off < layer ? 2.0 - inside : 0.0;
  float slant = sqrt(max(1.0 - off * off / (layer * layer), 5e-4));
  return lit * exp(-BLUE * AIR * exp(-h / AIR) * chapman(r / AIR, c) - HAZE * 1.11 * DUST * exp(-h / DUST) * chapman(r / DUST, c) - OZONE * crossed / slant);
}
/* Ce que l'air renvoie le long d'un regard, et ce qu'il laisse passer. */
vec3 sky(vec3 o, vec3 d, float far, float shift, float count, out vec3 through) {
  through = vec3(1);
  vec2 span = ball(o, d, TOP);
  float a = max(span.x, 0.0), b = min(span.y, far);
  if (b <= a) return vec3(0);
  float mu = dot(d, uSun), g = 0.78;
  float air = 0.0596831 * (1.0 + mu * mu), dust = 0.1193662 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  bool inside = span.x < 0.0;
  vec3 sum = vec3(0), depth = vec3(0);
  float last = a;
  for (float i = 1.0; i <= count; i++) {
    float q = i / count;
    float next = mix(a, b, inside ? q * q : q), size = next - last;
    vec3 p = o + d * (last + size * shift);
    last = next;
    float h = max(length(p) - EARTH, 0.0);
    vec3 thin = BLUE * exp(-h / AIR), thick = HAZE * exp(-h / DUST), half_ = (thin + thick * 1.11) * size * 0.5;
    depth += half_;
    sum += exp(-depth) * (sunlight(p) * (thin * air + thick * dust) + thin * vec3(0.25, 0.5, 1.0) * 5e-5) * size;
    depth += half_;
  }
  through = exp(-depth);
  return sum;
}
/* Les nuages, du front de mille kilomètres au moutonnement de cinq. */
float cover(vec3 q, float far) {
  q += 130.0 * (vec3(noise(q / 620.0), noise(q / 620.0 + 31.0), noise(q / 620.0 + 57.0)) - 0.5);
  float sum = 0.0, part = 0.5, wide = 840.0;
  for (int i = 0; i < 7; i++) {
    if (wide < far * 0.004) break;
    sum += part * noise(q / wide);
    part *= 0.56;
    wide *= 0.37;
  }
  return smoothstep(0.5, 0.78, sum);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float rod(vec3 p, float r, float low, float high) {
  vec2 d = vec2(length(p.xz) - r, abs(p.y - (low + high) * 0.5) - (high - low) * 0.5);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
float cone(vec3 p, float low, float high, float r1, float r2) {
  float t = clamp((p.y - low) / (high - low), 0.0, 1.0);
  return max((length(p.xz) - mix(r1, r2, t)) * 0.9, max(low - p.y, p.y - high));
}
float slab(vec3 p, vec3 b) { vec3 d = abs(p) - b; return min(max(d.x, max(d.y, d.z)), 0.0) + length(max(d, 0.0)); }
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
/* La fusée, debout, longue de dix-sept mètres. x : distance ; y : matière. */
vec2 ship(vec3 p) {
  vec2 best = vec2(1e5, 0);
  // Premier étage : il retombe en basculant.
  if (uSplit < 0.995) {
    vec3 q = p + vec3(uSplit * 7.0, uSplit * 26.0, 0);
    q.xy = turn(uSplit * 0.7) * q.xy;
    best = near(best, vec2(rod(q, 0.6, -8.2, 4.28) - 0.01, 1));
    best = near(best, vec2(cone(q, -9.0, -8.2, 0.46, 0.2), 3));
  }
  vec3 last = p + vec3(uWings * 0.8, uWings * 5.0, uWings * 5.0);
  best = near(best, vec2(rod(last, 0.58, 4.32, 5.48) - 0.02, 2));
  best = near(best, vec2(cone(last, 3.0, 4.3, 0.44, 0.1), 3));
  // La plateforme en mer et sa tour : elles restent en bas.
  if (uAlt < 0.06) {
    vec3 q = p + vec3(0, (uAlt - 0.012) * 1000.0, 0);
    float deck = slab(q - vec3(0.6, -9.75, 0), vec3(3.2, 0.35, 2.4)), legs = max(length(vec2(abs(q.x - 0.6) - 2.6, abs(q.z) - 1.8)) - 0.22, q.y + 9.8);
    vec3 m = q - vec3(2.1, 0, 0);
    vec2 post = abs(m.xz) - 0.5;
    float rung = abs(fract(m.y / 1.5) - 0.5) * 1.5, brace = abs(abs(fract(m.y / 3.0) - 0.5) * 2.0 - (m.x + 0.5)) * 0.8;
    float mast = min(length(post) - 0.06, max(min(rung, brace) - 0.04, max(abs(post.y) - 0.04, abs(m.x) - 0.5)));
    mast = max(mast, max(m.y - 5.6, -9.5 - m.y));
    float arm = slab(q - vec3(1.1, 4.9, 0), vec3(0.75, 0.1, 0.14));
    best = near(best, vec2(min(min(deck, legs), min(mast * 0.7, arm)), 7));
  }
  // La coiffe : deux coques qui s'écartent.
  if (uShell < 0.995)
    for (float side = -1.0; side < 2.0; side += 2.0) {
      vec3 q = p - vec3(side * uShell * 6.0, 5.5 - uShell * 5.0, 0);
      q.xy = turn(side * uShell * 1.3) * q.xy;
      vec3 e = vec3(0.68, 2.9, 0.68);
      vec3 l = vec3(q.x, max(q.y - 0.4, 0.0), q.z);
      float k = length(l / e), body = q.y < 0.4 ? length(q.xz) - 0.68 : k * (k - 1.0) / max(length(l / (e * e)), 1e-3);
      float shell = max(max(uShell > 0.002 ? abs(body + 0.03) - 0.03 : body, -q.y), -q.x * side);
      best = near(best, vec2(shell * 0.8, 1));
    }
  // Le satellite et ses deux ailes.
  if (uShell > 0.02) {
    vec3 q = p - vec3(0, 6.35 + uWings * 0.6, 0);
    q.xz = turn(uWings * 0.5) * q.xz;
    best = near(best, vec2(slab(q, vec3(0.3, 0.42, 0.3)) - 0.015, 4));
    best = near(best, vec2(cone(q, 0.44, 0.7, 0.05, 0.24), 5));
    float reach = 0.1 + uWings * 1.5;
    vec3 w = vec3(abs(q.x) - 0.42 - reach * 0.5, q.y, q.z);
    best = near(best, vec2(slab(w, vec3(reach * 0.5, 0.36, 0.012)), 6));
  }
  return best;
}
vec3 facing(vec3 p) {
  vec2 e = vec2(1, -1) * 0.002;
  return normalize(e.xyy * ship(p + e.xyy).x + e.yyx * ship(p + e.yyx).x + e.yxy * ship(p + e.yxy).x + e.xxx * ship(p + e.xxx).x);
}
/* Le panache : serré au sol, il s'ouvre quand il n'y a plus d'air pour le tenir. */
vec3 flame(vec3 d, vec3 base, vec3 down, float hit, vec3 light) {
  float b = dot(d, down), s = max((b * dot(d, base) - dot(down, base)) / max(1.0 - b * b, 1e-3), 0.0), t = dot(d, base + down * s);
  if (t < 0.0 || t > hit) return vec3(0);
  float wide = 0.3 + s * uSpread, x = length(d * t - base - down * s) / wide, open = smoothstep(0.04, 0.5, uSpread);
  float flicker = 0.9 + 0.1 * noise(vec3(s * 1.7 - uTime * 26.0, uTime * 9.0, 0));
  float core = exp(-x * x * 2.2) * exp(-s / mix(9.0, 3.0, open)) * (1.0 + (1.0 - open) * 0.7 * sin(s * 3.4) * exp(-s * 0.2)) * flicker;
  float veil = (exp(-pow((x - 0.86) / 0.2, 2.0)) * 0.9 + exp(-x * x * 1.6) * 0.5) * exp(-s / 34.0) / (1.0 + wide * 0.35);
  float wisps = 0.72 + 0.56 * noise(vec3(s * 0.45 - uTime * 5.0, x * 3.0, uTime * 0.4));
  vec3 fire = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.9, 0.7), exp(-x * x * 5.0) * exp(-s * 0.12));
  return uBurn * (fire * core * mix(5.0, 2.2, open) + open * veil * wisps * (light * 0.42 + vec3(0.015, 0.03, 0.06)));
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float weave = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 v = turn(uRoll) * uv * uZoom + vec2(0, uShift);
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 ahead = vec3(0, sp, -cp), above = vec3(0, cp, sp), d = normalize(ahead + vec3(v.x, 0, 0) + above * v.y);
  vec3 o = vec3(0, EARTH + uAlt, 0);

  // Le ciel et le sol.
  float ground = ball(o, d, EARTH).x;
  bool lands = ground > 0.0 && ground < 1e8;
  vec3 through, light = sky(o, d, lands ? ground : 1e8, 0.32 + 0.36 * weave, uAlt > 14.0 ? 20.0 : 16.0, through);
  if (lands) {
    vec3 p = o + d * ground, n = normalize(p), q = p;
    q.yz = turn(uDrift) * q.yz;
    vec3 bright = sunlight(p + n * 0.02) * max(dot(n, uSun) + 0.02, 0.0);
    vec3 water = vec3(0.012, 0.035, 0.075) * bright * 0.4;
    vec3 hop, r = reflect(d, n);
    if (uAlt < 14.0) {
      float fall = (uv.y * uZoom + uShift) * 260.0;
      r = normalize(r + vec3(0, 0.05 + 0.16 * noise(vec3(uv.x * 14.0, fall * 0.55, uTime * 0.5)) * noise(vec3(uv.x * 46.0, fall * 1.7, uTime * 0.9)), 0));
      float glance = 0.03 + 0.97 * pow(1.0 - max(dot(n, -d), 0.0), 5.0);
      water += sky(o, r, 1e8, 0.5, 7.0, hop) * glance * 0.8 * (1.0 - smoothstep(5.0, 14.0, uAlt));
    } else water += bright * pow(max(dot(r, uSun), 0.0), 90.0) * 0.5;
    float cloud = uAlt < 2.0 ? 0.0 : cover(q, ground) * smoothstep(2.0, 9.0, uAlt);
    // Un nuage a du relief : la même carte, lue un peu plus loin vers le soleil, donne son ombre.
    float shade = cloud > 0.01 ? clamp(0.75 + 1.6 * (cloud - cover(q + uSun * ground * 0.012, ground)), 0.25, 1.3) : 1.0;
    vec3 white = sunlight(p + n * 9.0) * (0.12 + 0.88 * smoothstep(-0.12, 0.3, dot(n, uSun))) * 0.3 * shade;
    light += through * mix(water, white, cloud * 0.9);
  } else {
    // Le disque du soleil, et l'éclat que lui donne l'objectif.
    float away = acos(clamp(dot(d, uSun), -1.0, 1.0));
    light += through * (smoothstep(0.0052, 0.0044, away) * 60.0) * step(0.0, 1e8 - ground);
  }
  float beam = acos(clamp(dot(d, uSun), -1.0, 1.0));
  vec3 seen = sunlight(o);
  light += seen * (0.00016 / (beam * beam + 0.00012) + 0.0006 * exp(-beam * 9.0) / (beam + 0.03)) * smoothstep(60.0, 260.0, uAlt);
  light *= uGain;

  // La fusée.
  vec3 lean = normalize(vec3(-sin(uTilt) * 0.94, cos(uTilt), -sin(uTilt) * 0.34)), side = normalize(cross(lean, vec3(0.3, 0.1, 1))), deep = cross(side, lean);
  vec3 at = (ahead + above * uShift) * uPlace.z + above * uPlace.y + (vec3(1, 0, 0) * cos(uRoll) + above * sin(uRoll)) * uPlace.x;
  mat3 own = mat3(side, lean, deep);
  vec3 ro = -at * own + vec3(0, uMid, 0), rd = d * own, sun = uSun * own;
  // On ne cherche la fusée que près de son axe : ailleurs, le ciel suffit.
  float slim = rd.x * rd.x + rd.z * rd.z, mid = -(ro.x * rd.x + ro.z * rd.z) / max(slim, 1e-5);
  float reach = 1.0 + 3.4 * step(uAlt, 0.06) + 7.0 * (uSplit < 0.99 ? uSplit : 0.0) + (uShell < 0.99 ? 6.5 * uShell : 0.0) + 2.2 * uWings, aside = length(ro.xz + rd.xz * mid);
  float t = 0.0, hit = 1e8, kind = 0.0, soft = 0.0;
  if (mid > 0.0 && aside < reach) {
    float half_ = sqrt((reach * reach - aside * aside) / max(slim, 1e-5)), stop_ = mid + half_, pixel = 2.0 * uZoom / min(uRes.x, uRes.y), least = 1.0, there = 0.0, what = 0.0;
    t = max(mid - half_, 0.1);
    for (int i = 0; i < 64; i++) {
      vec2 s = ship(ro + rd * t);
      float gap = s.x / (t * pixel);
      if (gap < 0.35) { hit = t; kind = s.y; soft = 1.0; break; }
      if (gap < least) { least = gap; there = t; what = s.y; }
      t += s.x;
      if (t > stop_) break;
    }
    // Un rayon qui frôle le bord compte pour une part de pixel : le contour reste net sans dessiner plus fin.
    if (hit > 1e7 && least < 1.0) { hit = there; kind = what; soft = 1.0 - least; }
  }
  vec3 day = sunlight(o) * uGain * 0.22;
  if (hit < 1e7) {
    vec3 p = ro + rd * hit, n = facing(p), keep;
    vec3 dome = sky(o, vec3(0, 1, 0), 1e8, 0.5, 6.0, keep) * uGain, edge = sky(o, normalize(vec3(uSun.x, 0.07, uSun.z)), 1e8, 0.5, 8.0, keep) * uGain;
    float up = dot(n, vec3(0, 1, 0) * own), toSun = dot(n, normalize(vec3(uSun.x, 0.1, uSun.z)) * own);
    // De nuit, tout vient de l'aube : le bord tourné vers elle s'allume, l'autre garde le bleu du ciel.
    vec3 round_ = dome * 1.5 * (0.55 + 0.45 * up) + edge * (0.03 + 1.5 * smoothstep(-0.55, 1.0, toSun)) + day * 0.03;
    vec3 paint = vec3(0.86);
    float rough = 24.0, gloss = 0.25;
    if (kind < 1.5) {
      // Des damiers noirs : les caméras au sol s'en servent pour lire le roulis.
      float a = atan(p.x, p.z);
      if (uSplit < 0.01 && ((p.y > 2.6 && p.y < 4.29) || (p.y < -6.6 && (sin(a * 2.0) > 0.0) == (p.y > -7.4)))) paint = vec3(0.035);
    } else if (kind < 2.5) paint = vec3(0.05);
    else if (kind < 3.5) { paint = vec3(0.16, 0.13, 0.12); gloss = 0.8; }
    else if (kind < 4.5) { paint = vec3(0.75, 0.56, 0.24); gloss = 1.0; rough = 60.0; }
    else if (kind > 6.5) { paint = vec3(0.09, 0.085, 0.09); gloss = 0.0; }
    else if (kind > 5.5) {
      vec2 cell = abs(fract(vec2(abs(p.x) * 5.5, p.y * 6.0)) - 0.5);
      paint = max(cell.x, cell.y) > 0.455 ? vec3(0.3) : vec3(0.012, 0.02, 0.07);
      gloss = 1.6; rough = 140.0;
    }
    float lit = max(dot(n, sun), 0.0), dark = 1.0;
    if (lit > 0.0) {
      float w = 0.06;
      for (int i = 0; i < 14; i++) { float s = ship(p + n * 0.01 + sun * w).x; dark = min(dark, 9.0 * s / w); w += clamp(s, 0.05, 0.9); if (dark < 0.02) break; }
      dark = clamp(dark, 0.0, 1.0);
    }
    vec3 h = normalize(sun - rd);
    float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    vec3 back = own * reflect(rd, n);
    float low = exp(-abs(back.y) * 5.0) * (0.12 + 0.88 * pow(max(dot(normalize(back.xz), normalize(uSun.xz)), 0.0), 3.0));
    vec3 body = paint * (round_ + day * 1.7 * lit * dark);
    body += day * dark * gloss * pow(max(dot(n, h), 0.0), rough) * 6.0 + mix(dome, edge, low) * fresnel * (kind < 1.5 ? 0.9 : 0.5);
    body += paint * uBurn * vec3(1.0, 0.5, 0.2) * max(0.35 - n.y, 0.0) * exp(-max(p.y + 8.6, 0.0) * 0.55) * 1.4 * (1.0 - uSplit);
    light = mix(light, body, soft);
  }
  float tail = uSplit > 0.5 ? 2.9 : -8.9;
  light += flame(d, at + lean * (tail - uMid), -lean, soft > 0.5 ? hit : 1e8, day);

  // Un film : les hautes lumières s'arrondissent, un grain fin efface les paliers du dégradé.
  light = 1.0 - exp(-light * 1.25);
  light = pow(light, vec3(1.0 / 2.2));
  color = vec4(light + (weave - 0.5) / 200.0, 1.0);
}`;

/** Une valeur par section : le décollage, l'effort, le soleil, la séparation, l'orbite, la vôtre. */
const CLIMB = [0, 11, 48, 112, 400] as const;
const SPEED = [0, 0.45, 1.6, 2.4] as const;
const RAD = Math.PI / 180;
const [GRAVITY, RADIUS] = [398600.4, 6371];
const orbitAt = (height: number) => {
  const speed = Math.sqrt(GRAVITY / (RADIUS + height));
  return { speed, minutes: (2 * Math.PI * (RADIUS + height)) / speed / 60, view: RADIUS * Math.acos(RADIUS / (RADIUS + height)) };
};
/** L'atmosphère standard : altitude de base, température, pente, part de la pression au sol. */
const LAYERS = [[0, 288.15, -6.5, 1], [11, 216.65, 0, 0.22336], [20, 216.65, 1, 0.054033], [32, 228.65, 2.8, 0.0085666], [47, 270.65, 0, 0.0010946], [51, 270.65, -2.8, 0.00066063], [71, 214.65, -2, 0.000039046]] as const;
function airAt(height: number) {
  const [base, warmth, slope, part] = [...LAYERS].reverse().find(([from]) => height >= from) ?? LAYERS[0];
  const up = Math.min(height, 86) - base;
  const left = slope ? part * (warmth / (warmth + slope * up)) ** (34.163 / slope) : part * Math.exp((-34.163 * up) / warmth);
  return height > 86 ? left * Math.exp(-(height - 86) / 7) : left;
}
const number = (value: number, digits: number) => value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const airText = (part: number) => (part < 1e-5 ? "le vide" : `${number(part * 100, part > 0.1 ? 0 : part > 0.001 ? 1 : 3)} %`);

/** Un kilomètre sur le ruban, en pixels. */
const STEP = 15;
/** Le champ de la caméra sur un écran tenu droit. */
const ZOOM = 0.42;
const TITLE = "max-w-[12em] max-lg:landscape:max-w-[min(12em,46vw)] text-[clamp(2rem,4vw,3.75rem)] max-[22rem]:text-[1.75rem] leading-[1.06] font-bold tracking-[-0.03em]";
const TEXT = "mt-5 max-w-[31rem] max-lg:landscape:max-w-[min(31rem,44vw)] text-[1.0625rem] leading-[1.6]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--route)";
/** Le feu du moteur passe derrière les instruments : un halo de nuit les garde lisibles. */
const HALO = "[text-shadow:0_0_3px_var(--night),0_0_5px_var(--night),0_0_14px_var(--night)]";

/** La page d'un lanceur de petits satellites. On monte avec la fusée ; le ciel est calculé à chaque altitude. */
export function OrbitalMission() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tape = useRef<HTMLDivElement>(null);
  const [height, air, pace] = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  const [orbit, setOrbit] = useState(550);
  const shown = useRef(orbit);
  const { read } = useBeats(root);
  const bands = useFreeBands(root);
  const mine = orbitAt(orbit);

  const status = useFilm(stage, {
    fragment: FRAGMENT,
    maxDpr: 1.25,
    read,
    draw: ({ gl, uniform, width, height: high, dpr, at, time, delta, pointer, still }: Take) => {
      shown.current += (orbit - shown.current) * (still ? 1 : 1 - Math.exp(-delta * 5));
      const km = between([...CLIMB, shown.current], at);
      const set = (name: string, value: number) => gl.uniform1f(uniform(name), value);
      const tall = width < high;
      const [rise, side] = [between([-6, -6, -5.6, -5.2, -17.6, 28], at) * RAD, between([0.86, 0.86, 1.05, 1.15, 0.5, 2.35], at)];
      gl.uniform3f(uniform("uSun"), Math.sin(side) * Math.cos(rise), Math.sin(rise), -Math.cos(side) * Math.cos(rise));
      const dip = Math.acos(RADIUS / (RADIUS + km));
      set("uAlt", km + 0.012);
      set("uGain", Math.exp(between([6.1, 5.9, 4.1, 3, 2.4, 2.2], at)));
      set("uPitch", pointer.y * 0.012 - dip);
      // Le cadre se décale au lieu de se pencher : la fusée reste d'aplomb.
      set("uShift", between([0.3, 0.3, 0.27, 0.25, 0.2, 0.24], at) * (tall ? 0.2 : 1));
      set("uRoll", between([0, 0, 0.05, 0.1, 0.2, 0.34], at) + pointer.x * 0.01);
      set("uZoom", tall ? ZOOM : 0.46);
      set("uTilt", between([0, 0.16, 0.66, 1.05, 0.5, 0.42], at));
      const burn = ramp(0.03, 0.12, at) * (1 - ramp(3.2, 3.45, at));
      set("uBurn", burn);
      set("uSpread", between([0.035, 0.05, 0.36, 0.62, 0.62, 0.62], at));
      set("uSplit", ramp(2.55, 3.3, at));
      set("uShell", ramp(2.8, 3.5, at));
      set("uWings", ramp(3.4, 3.95, at));
      set("uDrift", (time * 7.67) / RADIUS);
      set("uMid", between([0, 0, 0, 3.4, 6.7, 7], at));
      const far = between([25, 34, 58, 30, 9, 9.5], at) * (tall ? 1.35 : 1);
      const across = tall ? between([0, 0, 0.05, 0.05, 0, 0.04], at) : between([0.42, 0.4, 0.4, 0.36, 0.4, 0.46], at);
      // Au dernier écran d'un téléphone, le satellite se tient au-dessus du titre, aussi haut qu'il le faut.
      const over = high / 2 - ((bands[5]?.bottom ?? 0) - 18) * dpr + 0.16 * width;
      gl.uniform3f(uniform("uPlace"), across * far * 0.92, tall ? between([0.1, 0.1, 0.12, 0.16, 0.2, clamp((over / width) * 2 * ZOOM, 0.3, 0.62)], at) * far : 0, far);

      // Les instruments suivent la même altitude que l'image.
      if (tape.current) tape.current.style.transform = `translateY(${km * STEP}px)`;
      if (height.current) height.current.textContent = number(km, km < 100 ? 1 : 0);
      if (air.current) air.current.textContent = airText(airAt(km));
      if (pace.current) pace.current.textContent = `${number(between([...SPEED, orbitAt(400).speed, orbitAt(shown.current).speed], at), 2)} km/s`;
      return true;
    },
  });
  const text = "relative flex flex-col justify-center px-5 sm:px-10 lg:px-16 max-lg:justify-end";
  // Sur un téléphone, le texte arrive par le bas, sur un voile de nuit.
  const section = `${text} min-h-[150svh] max-lg:pb-[34svh] max-lg:bg-[linear-gradient(to_top,transparent_12svh,color-mix(in_srgb,var(--night)_72%,transparent)_30svh,color-mix(in_srgb,var(--night)_72%,transparent)_calc(100%_-_92svh),transparent_calc(100%_-_66svh))]`;
  /** La première et la dernière tiennent dans un écran : leur voile part du bas. */
  const end = `${text} min-h-svh max-lg:pb-24 max-lg:landscape:pb-8! max-lg:bg-[linear-gradient(to_top,color-mix(in_srgb,var(--night)_76%,transparent)_52svh,transparent_68svh)]`;
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--night) font-[B612,Verdana,sans-serif] text-(--white) text-balance antialiased selection:bg-(--route) selection:text-(--night)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div className="sticky top-0 h-lvh overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 bg-[linear-gradient(to_top,#1a1420,var(--dawn)_16%,#3a4a70_34%,var(--night)_80%)]" />
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-1000 ${status === "ready" ? "" : "opacity-0"}`} />
          <div className={`absolute end-0 top-0 h-svh w-[7.5rem] font-[B612_Mono,monospace] text-[0.8125rem] max-lg:w-[5.5rem] ${HALO}`}>
            <div className="absolute inset-y-[16%] end-0 w-full overflow-hidden max-lg:top-[9%] max-lg:bottom-[51%] mask-[linear-gradient(transparent,#000_18%,#000_82%,transparent)]">
              <div ref={tape} className="absolute end-0 bottom-1/2 w-full" style={{ height: 1210 * STEP }}>
                <div className="absolute inset-y-0 end-0 w-3 bg-[repeating-linear-gradient(to_top,var(--white)_0_1px,transparent_1px_30px)]" />
                {Array.from({ length: 122 }, (_, i) => i * 10).map((km) => (
                  <span key={km} className="absolute end-0 flex h-0 items-center gap-2 leading-none" style={{ bottom: km * STEP }}>
                    {km}
                    <i className="block h-px w-6 bg-(--white)" />
                  </span>
                ))}
                <i className="absolute end-0 block h-4 w-2 translate-y-1/2 bg-(--route)" style={{ bottom: orbit * STEP }} />
              </div>
            </div>
            <div className="absolute end-0 top-1/2 flex h-11 -translate-y-1/2 max-lg:top-[29%] items-center border border-e-0 border-(--white) bg-(--night) ps-3 pe-2 font-[B612,Verdana,sans-serif] text-[1.25rem] font-bold tabular-nums">
              <span ref={height}>0</span>
              <span className="ms-1.5 text-[0.8125rem] font-normal">km</span>
            </div>
          </div>
          <dl className={`absolute end-6 bottom-6 grid grid-cols-[auto_5.5rem] gap-x-4 gap-y-1 text-[0.875rem] max-lg:hidden ${HALO}`}>
            <dt className="text-end">Vitesse</dt>
            <dd className="text-end tabular-nums"><span ref={pace}>0,00 km/s</span></dd>
            <dt className="text-end">Air restant</dt>
            <dd className="text-end tabular-nums"><span ref={air}>100 %</span></dd>
          </dl>
        </div>
        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-6 sm:px-10 lg:px-16">
          <a href="#ground" className={`text-[1.375rem] font-bold tracking-[-0.03em] ${FOCUS}`}>Orsel</a>
          <a href="#orbit" className={`text-[1rem] underline decoration-(--route) decoration-2 underline-offset-6 ${FOCUS}`}>Choisir une orbite</a>
        </header>
        <main className="relative -mt-[100lvh]">
          <section id="ground" data-beat className={end}>
            <h1 className="max-w-[8.2em] text-[clamp(2.75rem,6.6vw,6.75rem)] [@media(max-height:30rem)]:landscape:max-w-[12em] [@media(max-height:30rem)]:landscape:text-[clamp(2.125rem,10svh,2.75rem)] leading-[0.98] font-bold tracking-[-0.045em]">Le jour se lève plus tôt là-haut</h1>
            <p className={TEXT}>Orsel met en orbite de petits satellites, jusqu’à 180&nbsp;kg à 400&nbsp;km. Nous décollons une demi-heure avant l’aube. Faites défiler pour monter.</p>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>À 11 km, l’air pousse le plus fort</h2>
            <p className={TEXT}>Plus bas, elle n’allait pas assez vite. Plus haut, il n’y aura plus assez d’air. Les moteurs baissent à 72&nbsp;% le temps de passer, puis remontent.</p>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>À 48 km, elle a rattrapé le soleil</h2>
            <p className={TEXT}>Au sol, il fait encore nuit. Elle, déjà, est en plein jour. Son panache s’ouvre, faute d’air pour le tenir, et se voit à près de 800&nbsp;km à la ronde.</p>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>À 112 km, elle se défait de tout ce qui ne sert plus</h2>
            <p className={TEXT}>Le premier étage retombe. La coiffe s’ouvre en deux coques&nbsp;: elle protégeait le satellite de l’air, et il n’y en a plus.</p>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>À 400 km, on tombe sans jamais toucher le sol</h2>
            <p className={TEXT}>À 7,67&nbsp;km/s, la chute suit la courbure de la Terre. Un tour prend 92 minutes&nbsp;: le soleil se lève quinze fois par jour.</p>
          </section>
          <section id="orbit" data-beat className={end}>
            <h2 className={TITLE}>À quelle hauteur voulez-vous tomber&nbsp;?</h2>
            <label className="mt-8 grid max-w-[31rem] gap-3 max-lg:landscape:mt-5 max-lg:landscape:max-w-[50vw] text-[1.0625rem]">
              <span className="flex items-baseline justify-between gap-4">
                Altitude <span className="text-[1.5rem] font-bold tabular-nums">{orbit}&nbsp;km</span>
              </span>
              <input type="range" min={300} max={1200} step={10} value={orbit} aria-valuetext={`${orbit} km`} onChange={(e) => setOrbit(clamp(e.target.valueAsNumber, 300, 1200))} className={`h-8 w-full cursor-ew-resize accent-(--route) ${FOCUS}`} />
            </label>
            <dl className="mt-6 grid max-w-[31rem] grid-cols-3 max-lg:landscape:mt-4 max-lg:landscape:max-w-[50vw] gap-x-5 text-[0.9375rem]">
              {[["Vitesse", `${number(mine.speed, 2)} km/s`], ["Un tour", `${Math.round(mine.minutes)} min`], ["Horizon", `${number(Math.round(mine.view / 10) * 10, 0)} km`]].map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd className="mt-1 text-[1.125rem] font-bold whitespace-nowrap tabular-nums sm:text-[1.25rem] max-lg:landscape:text-[1.125rem]">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-9 max-lg:landscape:mt-5">
              <a href="mailto:vols@orsel.example" className={`inline-flex min-h-12 items-center rounded-sm bg-(--white) px-6 text-[1.0625rem] font-bold text-(--night) transition-colors duration-200 hover:bg-(--route) ${FOCUS}`}>Demander une place à bord</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative bg-(--night) px-5 py-8 text-[0.9375rem] sm:px-10 lg:px-16">Page de démonstration. Lanceur inventé&nbsp;; le ciel, les vitesses et les durées d’orbite sont calculés.</footer>
    </div>
  );
}
