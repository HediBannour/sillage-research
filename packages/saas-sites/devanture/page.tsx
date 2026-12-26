"use client";

import { useEffect, useRef, useState } from "react";
import { EndPoster, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useGlide, useShader, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#1b1d3a",
  card: "#262a50",
  ink: "#fdf3df",
  soft: "#b9bcdd",
  line: "#3c4176",
  tint: "#ffbe5c",
  onTint: "#221300",
  display: "'Big Shoulders Variable', 'Big Shoulders', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  dark: true,
  round: 8,
  press: 6,
  weight: 800,
  track: -0.012,
  lead: 1.06,
  size: 4.5,
};
const euros = (cents: number) => (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

interface Good {
  name: string;
  cents: number;
  /** Couleur et contour, dans un carré de 100 : la vitrine et l'étagère se servent du même dessin. */
  shapes: readonly (readonly [string, string])[];
}
const TEAPOT: Good = { name: "Théière", cents: 4200, shapes: [["#1f5c63", "M80 46c15-5 22 6 18 20-3 11-13 17-23 15l3-8c6 1 10-2 12-9 2-7-1-13-10-10z"], ["#2f8a92", "M30 78C13 74 14 53 3 47l7-8c14 4 16 17 26 21zM18 66c0-20 15-32 34-32s34 12 34 32c0 14-7 25-16 32H34c-9-7-16-18-16-32z"], ["#7cc9c6", "M28 62c1-11 8-18 17-20-7 6-11 12-11 21z"], ["#1f5c63", "M36 37c3-9 29-9 32 0zM47 25a5 5 0 1110 0 5 5 0 01-10 0z"]] };
const LAMP: Good = { name: "Lampe", cents: 8900, shapes: [["#3a2a22", "M47 46h6v46h-6zM30 91h40v9H30z"], ["#ffe6a3", "M34 6h32l18 42H16z"], ["#fff6d8", "M40 6h8L38 48H24z"]] };
const SETS = {
  the: [
    TEAPOT,
    { name: "Boîte à thé", cents: 900, shapes: [["#c98f2c", "M26 38h48v62H26z"], ["#8a5a18", "M24 26h52v13H24zM43 19h14v8H43z"], ["#fbf0d9", "M33 52h34v30H33z"], ["#8a5a18", "M40 60h20v3H40zM40 68h20v3H40zM45 76h10v2H45z"], ["#e9c06a", "M29 40h4v58h-4z"]] },
    { name: "Tasse", cents: 1400, shapes: [["#f5e6cd", "M8 95h72c-4 4-10 5-16 5H24c-6 0-12-1-16-5z"], ["#b63a27", "M64 58h9c8 0 13 5 13 12s-6 13-14 13h-9l3-7h6c4 0 7-2 7-6s-3-6-7-6h-8z"], ["#e2543a", "M20 52h48v20c0 13-9 22-24 22S20 85 20 72z"], ["#f59a80", "M26 57h6v16c0 6 2 11 5 15-7-3-11-9-11-17z"]] },
  ],
  lecture: [
    LAMP,
    { name: "Fauteuil", cents: 24000, shapes: [["#3a2a22", "M15 86h6l-2 14h-4zM79 86h6v14h-4z"], ["#9c4327", "M22 34c0-20 56-20 56 0v36H22z"], ["#b9573a", "M18 62h64v24H18z"], ["#7f3520", "M6 54c0-10 17-10 17 0v33H6zM77 54c0-10 17-10 17 0v33H77z"]] },
    { name: "Pile de romans", cents: 3600, shapes: [["#f5e9d2", "M80 86h9v12h-9zM76 71h8v11h-8zM74 57h8v10h-8z"], ["#b43a2e", "M14 84h68v16H14z"], ["#2c5f8a", "M20 69h58v15H20z"], ["#2f7d55", "M12 55h64v14H12z"], ["#d8a13a", "M26 43h48v12H26z"], ["#fbf0d9", "M22 89h12v3H22zM28 74h16v3H28zM20 60h10v3H20zM56 47h12v3H56z"]] },
  ],
  jardin: [
    { name: "Arrosoir", cents: 3400, shapes: [["#2c5d60", "M38 50c-4-34 42-38 50-6 3 14-2 24-10 31l-5-6c6-6 8-13 6-22-6-22-36-20-33 3z"], ["#4f9294", "M32 88L12 52l-7 3 1-12 14-5-1 8 24 30zM36 48h40l6 52H30z"], ["#9fd0cd", "M42 52h6l-3 44h-7z"]] },
    { name: "Géranium", cents: 1800, shapes: [["#3f7d46", "M50 60C28 58 22 42 28 30c12 4 20 14 22 30zM52 60c0-20 10-30 24-30 1 17-8 29-24 30zM48 60V28h5v32z"], ["#e2543a", "M42 20a8.5 8.5 0 1117 0 8.5 8.5 0 01-17 0zM20 26a7 7 0 1114 0 7 7 0 01-14 0zM68 26a7 7 0 1114 0 7 7 0 01-14 0z"], ["#ffd58a", "M48 20a2.6 2.6 0 115 0 2.6 2.6 0 01-5 0z"], ["#a84d2a", "M24 58h52v11H24z"], ["#c4623a", "M29 69h42l-6 31H35z"]] },
    { name: "Paire de bottes", cents: 4900, shapes: [["#1c4a35", "M46 6h24v56c0 8 20 9 22 24v10H46z"], ["#2f6b4f", "M18 10h24v56c0 8 22 8 24 22v8H18z"], ["#7fb497", "M22 14h4v50h-4z"], ["#e8dcc0", "M16 94h52v6H16zM70 94h24v6H70z"]] },
  ],
} satisfies Record<string, readonly Good[]>;
type SetKey = keyof typeof SETS;
const GOODS: readonly Good[] = Object.values(SETS).flat();
/** La toile du store, et le bois peint qui va avec. */
const CLOTHS = [["Rouge", "#cf3a2e", "#5b1a1d"], ["Vert", "#2f8058", "#143a2a"], ["Bleu", "#2f66cf", "#162c5e"], ["Moutarde", "#dd9d1e", "#54370d"]] as const;

/** Tout ce qui se tient debout, dessiné une fois par réglage. Le shader s'en sert comme d'une photo : il la pose, puis la renverse dans l'eau. */
function facade(c: CanvasRenderingContext2D, w: number, box: { x: number; y: number; wide: number }, sign: string, [, cloth, wood]: (typeof CLOTHS)[number], goods: readonly Good[]) {
  const u = box.wide / 100;
  const [left, right, top, foot] = [-box.x / u, (w - box.x) / u, -box.y / u, 66.6];
  let seed = 11;
  const some = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (fill: string | CanvasGradient, x: number, y: number, wide: number, tall: number) => {
    c.fillStyle = fill;
    c.fillRect(x, y, wide, tall);
  };
  const shape = (fill: string | CanvasGradient, ...points: number[]) => {
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
    c.fill();
  };
  const down = (from: number, to: number, ...tones: string[]) => {
    const g = c.createLinearGradient(0, from, 0, to);
    tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone));
    return g;
  };
  const glow = (x: number, y: number, r: number, force: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgb(255 208 132 / ${force})`);
    g.addColorStop(1, "rgb(255 190 92 / 0)");
    c.globalCompositeOperation = "lighter";
    rect(g, x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = "source-over";
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, box.y + foot * u);
  c.setTransform(u, 0, 0, u, box.x, box.y);
  // Les toits d'en face, sur deux rangs. Aucune fenêtre allumée près du sol : le texte de l'accueil passe devant.
  for (const [tone, low, more] of [["#41437c", 20, 15], ["#282a55", 8, 15]] as const) {
    for (let x = left - 3; x < -7; ) {
      const [wide, y] = [8 + some() * 8, foot - low - some() * more];
      rect(tone, x, y, wide + 0.2, foot - y);
      shape(tone, x - 0.5, y, x + wide * 0.18, y - 4, x + wide * 0.82, y - 4, x + wide + 0.5, y);
      rect(tone, x + wide * 0.24, y - 7.5, 1.4, 5);
      for (let fy = y + 2.5; fy < foot - 15; fy += 5) for (let fx = x + 1.4; fx < x + wide - 1.8; fx += 3) if (some() > 0.8) rect(`rgb(255 200 120 / ${0.25 + some() * 0.6})`, fx, fy, 1.1, 2);
      x += wide;
    }
  }
  // La maison : ses assises de pierre, ses fenêtres d'étage.
  rect(down(top, foot, "#34376e", "#3c3f7a", "#2a2c58"), -7, top, right + 7, foot - top);
  for (let y = foot, row = 0; y > top; y -= 5.6, row++) {
    rect("rgb(14 15 40 / 0.32)", -7, y, right + 7, 0.2);
    for (let x = -7 + (row % 2) * 6; x < right; x += 12) rect("rgb(14 15 40 / 0.22)", x, y - 5.6, 0.2, 5.6);
  }
  rect("rgb(255 255 255 / 0.07)", -7, top, 0.7, foot - top);
  [9, 43, 77, 111].forEach((x, i) => {
    rect("#1c1e44", x - 0.8, -44, 15.6, 33);
    rect(i === 1 ? down(-43, -12, "#ffd793", "#dc9145") : down(-43, -12, "#7f8bd0", "#34396f"), x, -43, 14, 31);
    for (const at of [x + 6.6, x - 0.8, x + 14]) rect("#1f2149", at, -44, 0.8, 33);
    for (const at of [-34, -23]) rect("#1f2149", x, at, 14, 0.7);
    for (const s of [x - 7, x + 15.4]) {
      rect("#4c5199", s, -44, 6, 33);
      for (let l = -42.5; l < -13; l += 1.5) rect("rgb(14 15 40 / 0.4)", s + 0.7, l, 4.6, 0.5);
    }
    rect("#585da6", x - 1.8, -11.4, 17.6, 1.3);
  });
  // L'enseigne, et les trois cols-de-cygne qui l'éclairent.
  rect("#4f549d", -2.6, -2.4, 105.2, 2.4);
  rect(wood, -1.5, 0, 103, 67);
  rect("rgb(255 255 255 / 0.16)", -1.5, 0, 103, 0.3);
  c.font = "800 10px 'Big Shoulders Variable', sans-serif";
  const tall = Math.min(10.5, 860 / Math.max(1, c.measureText(sign).width));
  c.font = `800 ${tall}px 'Big Shoulders Variable', sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.shadowColor = "#ff9f2e";
  for (const blur of [5, 2, 0.6]) {
    c.shadowBlur = blur * u;
    c.fillStyle = "#fff0cd";
    c.fillText(sign, 50, 7);
  }
  c.shadowBlur = 0;
  for (const x of [16, 50, 84]) {
    rect("#12132c", x - 0.25, -8.5, 0.5, 5);
    shape("#12132c", x - 1.1, -5.6, x + 1.1, -5.6, x + 2.8, -2.6, x - 2.8, -2.6);
    glow(x, -2.4, 17, 0.55);
    glow(x, -2.4, 4, 0.9);
  }
  // La vitrine, et ce que l'on y a mis.
  c.save();
  c.beginPath();
  c.rect(3, 20, 63, 36);
  c.clip();
  rect(down(20, 56, "#ffedbd", "#ffd486", "#d98d42"), 3, 20, 63, 36);
  for (let x = 6; x < 66; x += 3) rect("rgb(150 80 20 / 0.13)", x, 20, 0.22, 33);
  rect("rgb(122 66 24 / 0.5)", 3, 36, 63, 0.8);
  for (let x = 4; x < 64; ) {
    const [wide, high] = [1.4 + some() * 2, 2 + some() * 4.5];
    if (some() > 0.25) rect("rgb(122 66 24 / 0.34)", x, 36 - high, wide, high);
    x += wide + 0.5;
  }
  goods.forEach((_, i) => {
    const x = 13.5 + i * 21;
    rect("#6b3c18", x - 0.1, 20, 0.2, 9);
    glow(x, 29, 15, 0.8);
    c.fillStyle = "#fffdf0";
    c.beginPath();
    c.arc(x, 29.4, 1, 0, 7);
    c.fill();
  });
  rect(down(52, 56, "#a5622d", "#6b3c18"), 3, 52, 63, 4);
  rect("rgb(255 232 180 / 0.7)", 3, 52, 63, 0.35);
  goods.forEach(({ shapes }, i) => {
    c.fillStyle = "rgb(80 36 8 / 0.4)";
    c.beginPath();
    c.ellipse(13.5 + i * 21, 53, 8.5, 1, 0, 0, 7);
    c.fill();
    c.save();
    c.translate(3.5 + i * 21, 33);
    c.scale(0.2, 0.2);
    for (const [fill, d] of shapes) {
      c.fillStyle = fill;
      c.fill(new Path2D(d));
    }
    c.restore();
  });
  for (const x of [8, 30, 51]) shape("rgb(255 255 255 / 0.11)", x + 9, 20, x + 13, 20, x - 3, 56, x - 7, 56);
  c.restore();
  // La porte est fermée, la lumière reste derrière.
  rect("#12132c", 70.5, 22, 25, 44);
  rect(down(24, 54, "#ffe3a6", "#cf8640"), 73, 25, 20, 29);
  rect("rgb(122 66 24 / 0.32)", 75, 34, 16, 20);
  rect(wood, 82.4, 25, 1, 29);
  rect("#fff4dc", 77.5, 36, 11, 4.6);
  c.font = "800 3.6px 'Big Shoulders Variable', sans-serif";
  c.fillStyle = wood;
  c.fillText("FERMÉ", 83, 38.5);
  rect("#ffd486", 91, 46, 0.7, 6);
  // Le bois : montants, soubassement, moulures.
  for (const x of [2, 23.5, 44.5, 65.5]) rect(wood, x, 20, 1.2, 37);
  rect(wood, 2, 55.6, 65, 1.4);
  c.lineWidth = 0.3;
  for (const [x, y, wide, high] of [[4, 59, 19, 5.5], [25, 59, 19, 5.5], [46, 59, 19, 5.5], [73, 56, 20, 8.5]] as const) {
    c.strokeStyle = "rgb(255 255 255 / 0.2)";
    c.strokeRect(x, y, wide, high);
    rect("rgb(0 0 0 / 0.16)", x + 0.6, y + 0.6, wide - 1.2, high - 1.2);
  }
  // Le store : la lumière passe au travers, en bas.
  const strips = 17;
  const cut = () => {
    for (let i = 0; i < strips; i++) {
      const [a, b] = [i / strips, (i + 1) / strips];
      c.beginPath();
      c.moveTo(-1 + a * 102, 13);
      c.lineTo(-1 + b * 102, 13);
      c.lineTo(-4.5 + b * 109, 23.5);
      c.arc(-4.5 + ((a + b) / 2) * 109, 23.5, 54.5 / strips, 0, Math.PI);
      c.fillStyle = i % 2 ? "#f8edd6" : cloth;
      c.fill();
      c.fillStyle = down(13, 27, "rgb(20 20 58 / 0.62)", "rgb(20 20 58 / 0.3)", "rgb(255 190 92 / 0.12)");
      c.fill();
    }
  };
  rect("rgb(40 18 8 / 0.42)", 2, 23, 65, 4);
  cut();
  rect("rgb(20 20 58 / 0.4)", -4.5, 23.3, 109, 0.35);
  // Le seuil, deux lauriers en pot, et le chat du quartier.
  rect("#565b9e", 69, 65, 28, 1.6);
  for (const x of [-4, 101]) {
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 3 ? "#1d4038" : i % 2 ? "#2f6a4c" : "#173430";
      c.beginPath();
      c.arc(x + (some() - 0.5) * 7, 51 + (some() - 0.5) * 9, 1.3 + some() * 1.2, 0, 7);
      c.fill();
    }
    shape(down(56, 66.6, "#8d4a34", "#4a2430"), x - 3.4, 56, x + 3.4, 56, x + 2.4, 66.6, x - 2.4, 66.6);
  }
  c.save();
  c.translate(62, 53.6);
  c.scale(0.13, 0.13);
  c.fillStyle = "#14152f";
  c.fill(new Path2D("M30 100c-14 0-20-8-18-22 2-16 14-22 18-34 1-5-2-9-1-16L26 10l10 7h12l10-7-2 18c0 9-6 14-6 20 0 14 10 24 8 44 14 2 22-6 20-20l7-2c4 20-8 30-24 30z"));
  c.restore();
}

const STREET = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uBase;
uniform sampler2D uPhoto;
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .3 + noise(p * 4.3 + 7.) * .2; }
// L'heure bleue : encore un peu de rose au ras des toits.
vec3 dusk(float y) { vec3 c = mix(vec3(.86, .52, .46), vec3(.33, .33, .63), smoothstep(.05, .5, y)); return mix(c, vec3(.1, .11, .27), smoothstep(.34, 1.02, y)); }
vec4 photo(vec2 uv, float soft) { return textureLod(uPhoto, vec2(uv.x, (uv.y - uBase) / (1. - uBase)), soft); }
vec3 street(vec2 uv, float soft) { vec4 t = photo(uv, soft); return dusk((uv.y - uBase) / (1. - uBase)) * (1. - t.a) + t.rgb; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float k = uRes.x / uRes.y, d = uBase - uv.y;
  vec3 c;
  if (d < 0.) {
    float up = -d / (1. - uBase), open = 1. - photo(uv, 0.).a;
    c = street(uv, 0.);
    c += open * smoothstep(.46, .8, cloud(vec2(uv.x * k * 1.9 - uTime * .012, up * 6.))) * vec3(.2, .12, .13) * (1.15 - up);
    vec3 halo = photo(uv, 5.5).rgb;
    c += halo * halo * .38;
  } else {
    // Le sol fuit vers un horizon placé au-dessus du pied des murs : les dalles rapetissent en s'éloignant.
    float t = d + .3, px = 1. / (uRes.y * t);
    vec2 g = vec2((uv.x - .5) * k, 1.2) / t, slab = g * 1.35;
    slab.x += mod(floor(slab.y), 2.) * .5;
    vec2 edge = .5 - abs(fract(slab) - .5);
    float joint = max(smoothstep(.012 + px * 2., .004, edge.x), smoothstep(.012 + px * 2.4 / t, .004, edge.y));
    float wet = smoothstep(.4, .6, cloud(g * vec2(.9, 1.1) + 2.)), rough = mix(1., .1, wet);
    vec2 drop = vec2(0.);
    for (int i = 0; i < 3; i++) {
      vec2 q = g * (2. + float(i) * .8) + float(i) * 5.7, id = floor(q), f = fract(q) - .5;
      float r = hash(id + float(i) * 17.), age = fract(uTime * .42 + r * 9.);
      f -= (vec2(hash(id + 3.1), hash(id + 8.7)) - .5) * .5;
      float far = length(f), ring = far - age * .4;
      drop += f / (far + .001) * sin(ring * 60.) * smoothstep(.08, 0., abs(ring)) * (1. - age) * step(.3, r);
    }
    vec2 wave = (vec2(noise(g * 6. + uTime * .18), noise(g * 6. + 20. - uTime * .14)) - .5) * (.005 + rough * .022) + drop * (.15 + wet) * .007;
    vec3 back = vec3(0.);
    for (int i = 0; i < 9; i++) {
      float s = (float(i) - 4.) / 4.;
      back += street(vec2(uv.x + wave.x + s * rough * .006, uBase + d * (1. + s * .3 * rough) + abs(wave.y) * 1.6 * (.3 + d * 4.)), 1. + 3.4 * rough);
    }
    vec3 spill = photo(vec2(uv.x, uBase + .1), 6.).rgb;
    vec3 stone = vec3(.2, .21, .36) * (.72 + .5 * hash(floor(slab))) * (.85 + .3 * noise(g * 60.));
    c = stone * (.34 + spill * 1.9 * exp(-d * 5.)) + back / 9. * mix(.42, .92, wet) * mix(.62, 1., .3 / t);
    c *= 1. - joint * (.5 - wet * .3);
  }
  // La bruine ne se voit que dans la lumière.
  vec3 air = photo(vec2(uv.x, max(uv.y, uBase + .04)), 5.).rgb;
  for (int i = 0; i < 2; i++) {
    float n = float(i);
    vec2 q = vec2((uv.x * k + uv.y * .05) * (55. + n * 35.), uv.y * (2.2 + n) + uTime * (2.6 + n * .9));
    q.y += hash(vec2(floor(q.x), n)) * 9.;
    c += air * step(.9, hash(floor(q) + n * 31.)) * smoothstep(.2, 0., abs(fract(q.x) - .5)) * smoothstep(0., .5, fract(q.y)) * smoothstep(1., .9, fract(q.y)) * .2;
  }
  c *= 1. - .42 * pow(length((uv - vec2(.56, .52)) * vec2(1., .9)), 2.2);
  color = vec4(c + (hash(gl_FragCoord.xy + floor(uTime * 12.)) - .5) * .022, 1.);
}`;

function Boutique() {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const shop = useRef<HTMLDivElement>(null);
  const print = useRef<{ card?: HTMLCanvasElement; texture?: WebGLTexture; key: string }>({ key: "" });
  const [sign, setSign] = useState("Chez Marthe");
  const [cloth, setCloth] = useState(0);
  const [set, setSet] = useState<SetKey>("the");
  const [basket, setBasket] = useState<Good[]>([]);
  const [paid, setPaid] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [inked, setInked] = useState(false);
  const goods: readonly Good[] = SETS[set];
  const paint = CLOTHS[cloth] ?? CLOTHS[0];
  const lit = (paid && thanks ? "Merci\u00a0!" : sign.trim() || "À louer").toLocaleUpperCase("fr");
  const sum = basket.reduce((all, good) => all + good.cents, 0);
  const post = sum === 0 || sum >= 6000 ? 0 : 490;
  const shown = useGlide(sum + post);
  useEffect(() => {
    let on = true;
    // Un canvas n'attend pas les polices : on redessine l'enseigne quand la sienne est là.
    void document.fonts.load("800 40px 'Big Shoulders Variable'").then(() => on && setInked(true));
    return () => {
      on = false;
    };
  }, []);
  useShader(scene, STREET, ({ gl, uniform, width, height }) => {
    if (!shop.current || !scene.current) return;
    const k = width / scene.current.clientWidth;
    const box = { x: shop.current.offsetLeft * k, y: shop.current.offsetTop * k, wide: shop.current.offsetWidth * k };
    const tall = Math.round(box.y + box.wide * 0.666);
    const key = [width, height, box.x, tall, lit, cloth, set, inked].join();
    const { card = document.createElement("canvas"), texture } = print.current;
    if (print.current.key !== key || !gl.isTexture(texture ?? null)) {
      card.width = width;
      card.height = tall;
      const c = card.getContext("2d");
      if (c) facade(c, width, box, lit, paint, goods);
      const made = gl.isTexture(texture ?? null) ? texture : gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made ?? null);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, card);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      // Sans ce réglage, les niveaux flous se lisent texel par texel : les halos seraient en carreaux.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      print.current = { card, texture: made, key };
    }
    gl.uniform1f(uniform("uBase"), 1 - tall / height);
  }, 1.25);
  useEffect(() => {
    if (!thanks) return undefined;
    // L'enseigne dit merci, puis reprend son nom.
    const back = setTimeout(() => setThanks(false), 4500);
    return () => clearTimeout(back);
  }, [thanks]);
  const pay = () => {
    setPaid(true);
    setThanks(true);
  };
  /** Une commande partie ne revient pas : le geste suivant ouvre un panier neuf. */
  const reopen = () => {
    if (paid) setBasket([]);
    setPaid(false);
  };
  const take = (good: Good) => {
    reopen();
    setBasket((all) => [...all, good]);
  };
  const dress = (next: SetKey) => {
    reopen();
    setSet(next);
  };
  useTour(host, [
    [1900, () => take(TEAPOT)],
    [1300, () => setCloth(2)],
    [1300, () => dress("lecture")],
    [1300, () => setSign("La Lampe bleue")],
    [1200, () => take(LAMP)],
    [1700, pay],
  ], 0.3);
  return (
    <section ref={host} data-part="hero">
      <div data-part="demo" id="demo" className="relative">
        <div className="relative isolate overflow-hidden px-5 pt-24 pb-48 sm:px-8 lg:h-[max(100svh,51rem)] lg:px-12 lg:pt-26 lg:pb-0">
          <div ref={scene} aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(#1a1c45,#55508f_60%,#1b1d3a_60%)]" />
          <div className="mx-auto max-w-(--wide)">
            <div className="lg:w-[43%]">
              <h1 className="font-(family-name:--display) text-[clamp(3.75rem,8.5vw,8.5rem)] leading-[0.98] font-(--title-weight) tracking-[-0.015em]">Porte fermée, vitrine allumée</h1>
              <Lead className="mt-5 max-w-[27em]! text-(--ink)!">Une enseigne, une vitrine, une caisse&nbsp;: votre boutique en ligne reste ouverte. Les passants de minuit achètent, et vous dormez.</Lead>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Allumer ma vitrine</Go><Go kind="bare" href="#tarifs">Voir les loyers</Go></p>
            </div>
          </div>
          <div ref={shop} className="relative mx-auto mt-40 aspect-[100/66.6] w-[93%] max-w-[44rem] lg:absolute lg:end-[max(5vw,calc(50vw-37rem))] lg:bottom-[36%] lg:mt-0 lg:w-[min(45vw,47rem)]">
            {goods.map((good, i) => (
              <button key={good.name} type="button" onClick={() => take(good)} className={join(RING, "group absolute top-[42%] h-[53%] w-[20.5%] cursor-pointer rounded-(--press)")} style={{ insetInlineStart: `${3.3 + i * 21}%` }}>
                <span className="sr-only">Mettre au panier&nbsp;: {good.name}, </span>
                <span key={basket.filter((one) => one === good).length} className="absolute bottom-0 left-1/2 -translate-x-1/2 rotate-[-2deg] animate-[devanture-prise_0.45s_ease-out] rounded-[3px] bg-[#fff4dc] px-2 py-0.5 text-[0.875rem] font-semibold whitespace-nowrap text-[#3a1f08] shadow-[0_3px_8px_rgb(0_0_0/0.45)] transition-[background-color] group-hover:bg-(--tint) motion-reduce:animate-none sm:text-[1rem]">{euros(good.cents).replace(",00", "")}</span>
              </button>
            ))}
          </div>
        </div>
        <style href="devanture" precedence="low">{"@keyframes devanture-prise{40%{translate:-50% -60%;scale:1.25}}"}</style>
        <div className="border-t border-(--line) bg-[#15172f] px-5 py-5 sm:px-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-[#15172f]/85 lg:px-12 lg:py-4 lg:backdrop-blur-[6px]">
          <div className="mx-auto grid max-w-(--wide) gap-x-9 gap-y-5 md:grid-cols-2 lg:grid-cols-[12.5rem_auto_auto_1fr]">
            <label className="text-[0.9375rem] text-(--soft)">Enseigne<input value={sign} maxLength={18} autoComplete="off" onChange={(e) => { reopen(); setSign(e.currentTarget.value); }} className={join(RING, "mt-1.5 block h-11 w-full rounded-(--press) border border-(--line) bg-(--paper) px-3 text-[1rem] text-(--ink)")} /></label>
            <fieldset>
              <legend className="text-[0.9375rem] text-(--soft)">Store</legend>
              <div className="mt-1.5 flex gap-2.5">
                {CLOTHS.map(([name, tone], i) => (
                  <label key={name} className={join("relative size-11 cursor-pointer rounded-(--press) border-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)", i === cloth ? "border-(--ink)" : "border-transparent")} style={{ background: `repeating-linear-gradient(90deg, ${tone} 0 8px, #f8edd6 8px 16px)` }}>
                    <input type="radio" name="devanture-store" checked={i === cloth} onChange={() => setCloth(i)} aria-label={name} className="absolute inset-0 cursor-pointer appearance-none outline-none" />
                  </label>
                ))}
              </div>
            </fieldset>
            <div><p aria-hidden className="mb-1.5 text-[0.9375rem] text-(--soft)">En vitrine</p><Choice label="En vitrine" options={[["the", "Thé"], ["lecture", "Lecture"], ["jardin", "Jardin"]]} value={set} onChange={dress} /></div>
            <div className="flex items-center justify-between gap-5 max-lg:border-t max-lg:border-(--line) max-lg:pt-4 lg:border-s lg:border-(--line) lg:ps-8">
              <p aria-live="polite" className="text-[0.9375rem] leading-snug text-(--soft)">
                {paid ? <><b className="text-[1.125rem] font-semibold text-(--ink)">Commande partie</b><br />Rien n’a été débité, c’est un essai.</> : basket.length === 0 ? <><b className="text-[1.125rem] font-semibold text-(--ink)">Panier vide</b><br />Touchez un objet de la vitrine.</> : <><b className="text-[1.125rem] font-semibold text-(--ink)">{basket.length === 1 ? basket[0]?.name : `${basket.length} objets`}</b><br />{post ? `Port ${euros(post)}, offert dès 60\u00a0€` : "Port offert"}<br />dont {euros(Math.round((sum + post) / 6))} de TVA</>}
              </p>
              <Act disabled={basket.length === 0 || paid} onClick={pay} className="min-w-28 shrink-0 whitespace-nowrap tabular-nums disabled:cursor-default disabled:opacity-45">{basket.length === 0 || paid ? "Payer" : `Payer ${euros(Math.round(shown))}`}</Act>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const Pot = ({ className }: { className?: string }) => <svg viewBox="0 0 100 100" aria-hidden className={className}>{TEAPOT.shapes.map(([fill, d]) => <path key={d} fill={fill} d={d} />)}</svg>;
const COUNTERS = ["Sur le site", "Au magasin", "Au marché"] as const;
/** Une étagère de douze théières, vendues de trois côtés à la fois. */
function Shelf() {
  const [sold, setSold] = useState<number[]>([0, 1, 0]);
  const left = 12 - sold.length;
  return (
    <div>
      <ul aria-label="L’étagère" className="grid grid-cols-4 gap-y-6 sm:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => {
          const by = COUNTERS[sold[i] ?? -1];
          return (
            <li key={i} className="relative border-b-[10px] border-[#8a5126] px-1 shadow-[0_10px_14px_-8px_rgb(0_0_0/0.6)]">
              <Pot className={join("mx-auto w-[min(100%,6.5rem)] transition-[opacity,translate] duration-300 motion-reduce:transition-none", by && "-translate-y-6 opacity-0")} />
              {by && <span className="absolute inset-x-1 bottom-2 rounded-[3px] bg-(--tint) py-1 text-center text-[0.8125rem] leading-tight font-semibold text-(--on-tint)">{by}</span>}
            </li>
          );
        })}
      </ul>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {COUNTERS.map((name, i) => (
          <button key={name} type="button" disabled={left === 0} onClick={() => setSold([...sold, i])} className={join(RING, "cursor-pointer rounded-(--round) border border-(--line) bg-(--card) px-5 py-4 text-start transition-colors duration-150 hover:border-(--tint) disabled:cursor-default disabled:hover:border-(--line)")}>
            <span className="block text-(--soft)">{name}</span>
            <span className="mt-1 block font-(family-name:--display) text-[2rem] leading-none font-(--title-weight) tabular-nums">{left ? `Reste ${left}` : "Épuisée"}</span>
            <span className="mt-2 block text-[0.9375rem] text-(--tint)">{left ? "En vendre une" : "Depuis le même instant"}</span>
          </button>
        ))}
      </div>
      {left < 9 && <Act kind="bare" className="mt-3" onClick={() => setSold([])}>Remplir l’étagère</Act>}
    </div>
  );
}

/** Une journée d'exemple : le nombre de ventes, heure par heure. */
const SALES = [3, 2, 1, 0, 1, 2, 4, 7, 9, 8, 10, 12, 14, 11, 9, 10, 11, 13, 15, 19, 23, 21, 14, 7];
function Night() {
  const [close, setClose] = useState(19);
  const shut = (hour: number) => hour < 10 || hour >= close;
  const share = SALES.reduce((sum, n, hour) => sum + (shut(hour) ? n : 0), 0) / SALES.reduce((sum, n) => sum + n, 0);
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-6">
      <div aria-hidden className="flex h-40 items-end gap-[3px]">{SALES.map((n, hour) => <span key={hour} className={join("flex-1 rounded-t-[2px] transition-colors duration-200", shut(hour) ? "bg-(--tint)" : "bg-[#565b9e]")} style={{ height: `${4 + n * 4}%` }} />)}</div>
      <p aria-hidden className="mt-2 flex justify-between text-[0.8125rem] text-(--soft)"><span>0&nbsp;h</span><span>6&nbsp;h</span><span>12&nbsp;h</span><span>18&nbsp;h</span><span>24&nbsp;h</span></p>
      <Dial className="mt-5" label="Ouvert de 10&nbsp;h à" shown={`${close}\u00a0h`} value={close} min={15} max={23} onChange={setClose} />
      <p aria-live="polite" className="text-(--soft)"><b className="font-semibold text-(--ink)">{Math.round(share * 100)} ventes sur 100</b> faites porte fermée, ce jour-là.</p>
    </div>
  );
}
const MARKS = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
/** Un vrai code EAN-13. Les numéros en 2 sont réservés à l'usage interne des magasins : celui-ci n'appartient à personne. */
function barcode(n: number) {
  const body = `2${String(n).padStart(11, "0")}`;
  const digits = body + ((10 - ([...body].reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10)) % 10);
  const turned = (bits: string) => [...bits].map((bit) => (bit === "1" ? "0" : "1")).join("");
  const sign = (at: number) => MARKS[Number(digits[at])] ?? "";
  const half = [..."LLGGLG"].map((kind, i) => (kind === "L" ? sign(i + 1) : [...turned(sign(i + 1))].reverse().join(""))).join("");
  return { digits, bits: `101${half}01010${[7, 8, 9, 10, 11, 12].map((at) => turned(sign(at))).join("")}101` };
}
function Tag() {
  const [n, setN] = useState(481);
  const { digits, bits } = barcode(n);
  const good = GOODS[(n - 481) % GOODS.length] ?? TEAPOT;
  return (
    <div className="flex flex-wrap items-center gap-6 rounded-(--round) border border-(--line) bg-(--card) p-6">
      <div className="w-64 max-w-full rotate-[-2deg] rounded-[4px] bg-[#fffaf0] p-5 text-[#1b1d3a] shadow-[0_18px_30px_-14px_rgb(0_0_0/0.8)]">
        <p className="flex items-baseline justify-between font-semibold">{good.name} <span className="font-(family-name:--display) text-[2rem] leading-none font-(--title-weight)">{`${good.cents / 100}\u00a0€`}</span></p>
        <svg viewBox="0 0 95 40" role="img" aria-label={`Code-barres ${digits}`} className="mt-3 w-full"><path d={[...bits].map((bit, i) => (bit === "1" ? `M${i} 0h1v40h-1z` : "")).join("")} /></svg>
        <p className="mt-1 text-center text-[0.9375rem] tracking-[0.18em] tabular-nums">{digits}</p>
      </div>
      <Act kind="line" onClick={() => setN(n + 1)}>Objet suivant</Act>
    </div>
  );
}

export function DevanturePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M3 4h18l2 7a3 3 0 01-6 0 3 3 0 01-5 0 3 3 0 01-5 0 3 3 0 01-6 0z" className="fill-(--tint)" /><path d="M4 15v6h16v-6" className="fill-none stroke-(--ink) stroke-2" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Devanture" mark={mark} links={[["La vitrine", "#demo"], ["Porte fermée", "#fonctions"], ["Les loyers", "#tarifs"], ["Questions", "#questions"]]} act={["Allumer ma vitrine", "#debut"]} />
      <main>
        <Boutique />
        <Part name="extra" tone="card" inner="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div>
            <Title>Douze théières, trois comptoirs, une seule étagère</Title>
            <Lead className="mt-6">Le site, le magasin et le stand du samedi vendent la même chose au même moment. Devanture tient le compte pour les trois&nbsp;: la douzième théière ne se vend pas deux fois.</Lead>
          </div>
          <Shelf />
        </Part>
        <Rows
          title="Pendant que vous dormez"
          items={[
            { title: "Les clés dans la poche, la caisse qui tourne", text: "Déplacez l’heure de fermeture. La part des ventes faites sans vous se recalcule, sur une journée d’exemple.", figure: <Night /> },
            { title: "Une étiquette que toutes les douchettes lisent", text: "Chaque objet reçoit son numéro et son code. Le prix change sur le site\u00a0? L’étiquette ressort, le magasin suit.", figure: <Tag /> },
          ]}
        />
        <ProofStories
          tone="tint"
          title="Trois portes fermées, trois boutiques ouvertes"
          stories={[
            { who: "Faïences Marthe", before: "Une rue en pente, onze passants les jours de pluie.", after: "Les bols partent maintenant de l’arrière-boutique, un carton après l’autre." },
            { who: "Cycles Ourcq", before: "Le téléphone sonnait pour des chambres à air, toujours à midi.", after: "On les commande la nuit. Le matin, l’atelier n’a plus qu’à emballer." },
            { who: "Graines Amadou", before: "Le marché du samedi, et rien les six autres jours.", after: "Un sachet sur deux se vend un autre jour que le samedi." },
          ]}
          note="Boutiques d’exemple&nbsp;: aucune n’existe."
        />
        <PlanLines
          title="Le loyer"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Étal", text: "Vingt objets, votre enseigne, une caisse qui marche.", prices: ["9\u00a0€", "90\u00a0€"] },
            { name: "Boutique", text: "Autant d’objets que d’étagères, le stock partagé avec le magasin, les étiquettes d’envoi.", prices: ["29\u00a0€", "290\u00a0€"] },
            { name: "Passage", text: "Plusieurs vitrines, plusieurs langues, et des droits pour chaque vendeur.", prices: ["79\u00a0€", "790\u00a0€"] },
          ]}
          act="Allumer ma vitrine"
          note="Rien n’est prélevé sur vos ventes. La banque de l’acheteur prend sa part, écrite sur chaque commande."
        />
        <FaqSplit
          tone="card"
          title="Avant d’ouvrir"
          items={[
            ["J’ai déjà un magasin. Faut-il tout ressaisir\u00a0?", "Non. Un tableau suffit, photos comprises. Ensuite, la caisse du magasin et le site lisent la même liste."],
            ["Qui s’occupe des colis\u00a0?", "Vous, ou le transporteur que vous aimez bien. L’étiquette s’imprime avec la commande\u00a0; il reste à trouver le scotch."],
            ["Puis-je fermer en août\u00a0?", "Oui. La vitrine reste allumée, les commandes attendent, et un mot donne la date du retour."],
            ["Et si je déménage ailleurs\u00a0?", "Vos objets, vos clients et vos commandes sortent en un fichier. L’adresse vous appartient depuis le début."],
          ]}
        />
        <EndPoster title="Laissez la lumière" act={["Allumer ma vitrine", "#haut"]} />
      </main>
      <FootGiant name="Devanture" letter={0.455} tone="tint" links={[["La vitrine", "#demo"], ["Porte fermée", "#fonctions"], ["Les loyers", "#tarifs"]]} note="Page de démonstration. Devanture, ses boutiques, ses objets et ses tarifs sont imaginaires. Le panier est vraiment calculé, avec une TVA de 20&nbsp;% sur tout, et aucun paiement n’a lieu. Le code-barres est un vrai EAN-13, pris dans les numéros réservés à l’usage interne des magasins." />
    </div>
  );
}
