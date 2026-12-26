"use client";

import "@fontsource-variable/big-shoulders/index.css";
import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
  const lost = contrast(look.tint, look.ink) < 3;
  const { round = 16, press = 10, weight = 600, track = -0.02, lead = 1.08, size = 3.25, wide = 76, air = 8 } = look;
  return {
    ...SOURCES,
    "--page-lamp": lost ? look.paper : look.tint,
    "--page-on-lamp": lost ? look.ink : look.onTint,
    "--page-ink-soft": softest(look.paper, look.ink),
    "--page-tint-soft": softest(look.onTint, look.tint),
    "--paper": look.paper,
    "--card": look.card,
    "--ink": look.ink,
    "--soft": look.soft,
    "--line": look.line,
    "--tint": look.tint,
    "--on-tint": look.onTint,
    "--display": look.display,
    "--round": `${round}px`,
    "--press": `${press}px`,
    "--title-weight": weight,
    "--title-track": `${track}em`,
    "--title-lead": lead,
    "--title-size": `clamp(${Math.min(2, size * 0.68).toFixed(2)}rem, ${(size * 1.55).toFixed(2)}vw, ${size}rem)`,
    "--wide": `${wide}rem`,
    "--air": `clamp(${(air * 0.55).toFixed(2)}rem, ${(air * 1.25).toFixed(1)}vw, ${air}rem)`,
    colorScheme: look.dark ? "dark" : "light",
    fontFamily: look.text,
    lineHeight: 1.5,
    background: look.paper,
    color: look.ink,
  } as CSSProperties;
}

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
type Tone = "paper" | "card" | "ink" | "tint";
const mixed = (a: string, part: number, b: string) => `color-mix(in oklab, var(${a}) ${part}%, var(${b}))`;
const swap = (paper: string, ink: string, soft: string, tint: string, onTint: string) =>
  ({
    "--paper": `var(${paper})`,
    "--ink": `var(${ink})`,
    "--card": mixed(ink, SURFACE, paper),
    "--soft": `var(${soft})`,
    "--line": mixed(ink, 26, paper),
    "--tint": `var(${tint})`,
    "--on-tint": `var(${onTint})`,
  }) as CSSProperties;
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
  if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
  style.overflow = "hidden";
}
function release() {
  holds--;
  if (holds > 0) return;
  const { style } = document.documentElement;
  style.overflow = before.overflow;
  style.scrollbarGutter = before.gutter;
}

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
function Part({ name, id, tone = "paper", className, inner, children }: { name: string; id?: string; tone?: Tone; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} data-part={name} style={TONES[tone]} className={join("scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12", className)}>
      <div className={join("mx-auto max-w-(--wide)", inner)}>{children}</div>
    </section>
  );
}

const TITLE = "font-(family-name:--display) text-(length:--title-size) leading-(--title-lead) font-(--title-weight) tracking-(--title-track) text-balance";
function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h2 className={join(TITLE, className)}>{children}</h2>;
}
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
function Lead({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={join("max-w-[38em] text-[1.0625rem] leading-relaxed text-(--soft) sm:text-[1.125rem]", className)}>{children}</p>;
}

type PressKind = "solid" | "line" | "bare";
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

const DRAWN = {
  check: "M4 12.5l5 5L20 6.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cross: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
} as const;
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
  );
}

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
function Crest({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const turn = (seed >> 4) % 4;
  const shapes = [
    <path key="a" d="M4 20V4h8a8 8 0 010 16z" />,
    <path key="b" d="M12 3l9 9-9 9-9-9zM12 8.5L8.5 12l3.5 3.5 3.5-3.5z" fillRule="evenodd" />,
    <path key="c" d="M3 12a9 9 0 0118 0zM7 14h10v3H7zM9 18.5h6V21H9z" />,
    <path key="d" d="M3 3h8v8H3zM13 13h8v8h-8zM21 3v8a8 8 0 01-8-8zM3 21v-8a8 8 0 018 8z" />,
    <path key="e" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10z" fillRule="evenodd" />,
    <path key="f" d="M3 6h18v3H3zM6 11h12v3H6zM9 16h6v3H9z" />,
  ];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.35em] shrink-0 fill-current", className)}>
      <g transform={`rotate(${turn * 90} 12 12)`}>{shapes[seed % shapes.length]}</g>
    </svg>
  );
}

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
  mark?: ReactNode;
  links: readonly Way[];
  act: Way;
}

function Brand({ name, mark, className }: Pick<NavProps, "name" | "mark"> & { className?: string }) {
  return (
    <a href="#haut" className={join(RING, "inline-flex min-h-11 items-center gap-2.5 rounded-(--press) font-(family-name:--display) text-[1.25rem] font-(--title-weight) tracking-(--title-track)", className)}>
      {mark}
      {name}
    </a>
  );
}

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  usePageHold(open);
  const shut = () => {
    if (box.current) box.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    const menu = box.current;
    if (!open || !menu) return;
    const ears = new AbortController();
    const { signal } = ears;
    const keys = (event: globalThis.KeyboardEvent) => {
      const stops = [...menu.querySelectorAll<HTMLElement>("summary, a")];
      if (event.key === "Escape") {
        shut();
        stops[0]?.focus();
      }
      const at = stops.findIndex((stop) => stop === document.activeElement);
      if (event.key !== "Tab" || (at >= 0 && at !== (event.shiftKey ? 0 : stops.length - 1))) return;
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
    const fit = () => menu.getClientRects().length === 0 && shut();
    window.addEventListener("keydown", keys, { signal });
    window.addEventListener("pointerdown", away, { signal });
    window.addEventListener("resize", fit, { signal });
    return () => ears.abort();
  }, [open]);
  return (
    <details ref={box} onToggle={(event) => setOpen(event.currentTarget.open)} onClick={({ target }) => target instanceof Element && target.closest("a") && shut()} className={join("group", className)}>
      {children}
    </details>
  );
}

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
    </footer>
  );
}

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
 */
function useReducedMotion(ref?: RefObject<Element | null>): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(QUERY);
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-motion"],
    });
    return () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }, []);

  const read = useCallback(() => {
    if (window.matchMedia(QUERY).matches) return true;
    const from = ref?.current ?? document.documentElement;
    return from.closest('[data-motion="reduce"]') !== null;
  }, [ref]);

  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Crée les ressources propres à la scène. Rappelée si le contexte revient après une perte. La fonction renvoyée les libère. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Pose les uniformes. Renvoie true pour demander l'image suivante. */
  draw: (frame: GlFrame) => boolean;
  /** `true` à la première image dessinée : le repli peut partir, le canvas a pris sa place. `false` si le navigateur reprend le contexte, ou refuse le shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Lance la compilation, sans demander si elle a réussi : la réponse ferait attendre. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // libéré avec le programme
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Monte un fragment shader plein cadre dans `host`, qui doit être positionné.
 * Renvoie null si WebGL2 est indisponible : l'appelant garde son repli statique.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Contexte perdu en route : `webglcontextrestored` reprendra tout.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // Une extension meurt avec son contexte : elle se redemande à chaque construction.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Sans cela, le navigateur ne rend jamais le contexte.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
 */
function useTour(host: RefObject<HTMLElement | null>, beats: readonly Beat[], part = 0.4): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(beats);
  const leave = useRef(() => {});
  useEffect(() => {
    latest.current = beats;
  });
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    const scene = el.closest("section") ?? el;
    let at = 0;
    let timer = 0;
    let seen = false;
    let over = false;
    let finger: PointerEvent | null = null;
    const next = () => {
      window.clearTimeout(timer);
      const beat = latest.current[at];
      if (over || finger || !seen || !beat) return;
      timer = window.setTimeout(() => {
        at++;
        latest.current[at - 1]?.[1]();
        next();
      }, beat[0]);
    };
    const end = () => {
      over = true;
      window.clearTimeout(timer);
    };
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLInputElement && event.target.type === "range") stop(event);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false;
        if (now === seen) return;
        seen = now;
        next();
      },
      { threshold: enough(el, part) },
    );
    watch.observe(el);
    leave.current = end;
    const ears = new AbortController();
    const { signal } = ears;
    for (const gesture of ["click", "keydown", "input"]) scene.addEventListener(gesture, stop, { signal });
    scene.addEventListener("pointerdown", press, { signal });
    scene.addEventListener("pointerup", lift, { signal });
    scene.addEventListener("pointercancel", lift, { signal });
    el.addEventListener("pointermove", hover, { signal });
    return () => {
      end();
      watch.disconnect();
      ears.abort();
    };
  }, [host, reduced, part]);
  return () => leave.current();
}

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;
/** Un shader plein cadre dans `host`. Il reçoit `uRes`, `uTime` et `uPointer`, de 0 à 1 depuis le coin bas gauche ; `pose` ajoute les siens. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
