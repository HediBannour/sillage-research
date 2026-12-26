"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { BufferAttribute, BufferGeometry, Group, Material, Mesh, MeshBasicMaterial, MeshPhysicalMaterial } from "three";
import { clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { dice, flatUv, lathed, outline, painted, slab, turned } from "@/lib/sillage/pages/forms";
import { useStudio, type Build, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const INK = "#2a0d14";
const LAMP = "#ffd23a";
const PALETTE = { "--rose": "#e59a92", "--ink": INK, "--case": "#1d0a0f", "--lamp": LAMP, "--hp": "calc((100svh - 8rem) / 25.3)" } as CSSProperties;
const FACE = "Familjen Grotesk Variable";
/** Les cotes sont celles d'un vrai rack : une largeur de 1 fait 5,08 millimètres, et une façade en fait 25,3 de haut. */
const HIGH = 25.3;

interface Dial {
  key: string;
  name: string;
  x: number;
  y: number;
  /** Diamètre. Au-dessus de 5, un capot d'aluminium tourné ; en dessous, un bouton noir cannelé. */
  d: number;
  /** Le nom à droite du bouton, au lieu d'être dessous. */
  side?: boolean;
  say: (value: number) => string;
}
interface Socket {
  key: string;
  name: string;
  x: number;
  out?: boolean;
}
interface Rack {
  key: string;
  name: string;
  wide: number;
  dials: readonly Dial[];
  sockets: readonly Socket[];
}
const percent = (value: number) => `${Math.round(value * 100)} %`;
const seconds = (value: number) => `${value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} s`;
/** Une gamme de cinq notes : quel que soit le bouton tourné, la note tombe juste. */
const SCALE = [0, 3, 5, 7, 10];
const degree = (value: number) => {
  const i = Math.round(value * 12);
  return 12 * Math.floor(i / 5) + (SCALE[i % 5] ?? 0);
};
const bpm = (value: number) => 50 + 130 * value;
const fall = (value: number) => 0.05 * 50 ** value;
const wait = (value: number) => 0.06 + 0.7 * value * value;
const swells = (value: number) => 0.05 * 160 ** value;

const SOURCE: Rack = {
  key: "source", name: "Source", wide: 13,
  dials: [
    { key: "source.pitch", name: "Hauteur", x: 6.5, y: 8.1, d: 6.8, say: (v) => `${Math.round(v * 36)} demi-tons` },
    { key: "source.spread", name: "Désaccord", x: 3.1, y: 15.3, d: 2.9, side: true, say: percent },
  ],
  sockets: [{ key: "source.note", name: "Note", x: 2.5 }, { key: "source.saw", name: "Scie", x: 7.2, out: true }, { key: "source.round", name: "Rond", x: 10.5, out: true }],
};
const STEPS: Rack = {
  key: "steps", name: "Suite", wide: 13,
  dials: [
    ...Array.from({ length: 8 }, (_, i) => ({ key: `steps.${i}`, name: `Pas ${i + 1}`, x: 2.15 + (i % 4) * 2.9, y: i < 4 ? 5.6 : 11.3, d: 2.2, say: (v: number) => `${degree(v)} demi-tons` })),
    { key: "steps.tempo", name: "Tempo", x: 2.6, y: 21.2, d: 2.5, say: (v) => `${Math.round(bpm(v))} battements par minute` },
  ],
  sockets: [{ key: "steps.note", name: "Note", x: 7.2, out: true }, { key: "steps.hit", name: "Coup", x: 10.5, out: true }],
};
const FILTER: Rack = {
  key: "filter", name: "Filtre", wide: 13,
  dials: [
    { key: "filter.cutoff", name: "Coupure", x: 6.5, y: 8.1, d: 6.8, say: (v) => `${Math.round(60 * 2 ** (v * 7.4))} Hz` },
    { key: "filter.peak", name: "Résonance", x: 3.1, y: 15.3, d: 2.9, side: true, say: percent },
  ],
  sockets: [{ key: "filter.in", name: "Entrée", x: 2.5 }, { key: "filter.cutoff", name: "Coupure", x: 6.5 }, { key: "filter.out", name: "Sortie", x: 10.5, out: true }],
};
const SWELL: Rack = {
  key: "swell", name: "Houle", wide: 9,
  dials: [{ key: "swell.rate", name: "Vitesse", x: 4.5, y: 7.2, d: 3.8, say: (v) => `${swells(v).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} Hz` }],
  sockets: [{ key: "swell.wave", name: "Onde", x: 2.4, out: true }, { key: "swell.chance", name: "Hasard", x: 6.4, out: true }],
};
const GATE: Rack = {
  key: "gate", name: "Porte", wide: 11,
  dials: [{ key: "gate.fall", name: "Chute", x: 5.5, y: 7.2, d: 3.8, say: (v) => seconds(fall(v)) }],
  sockets: [{ key: "gate.in", name: "Entrée", x: 2.2 }, { key: "gate.hit", name: "Coup", x: 5.5 }, { key: "gate.out", name: "Sortie", x: 8.8, out: true }],
};
const ECHO: Rack = {
  key: "echo", name: "Écho", wide: 12,
  dials: [
    { key: "echo.time", name: "Temps", x: 3.35, y: 7.2, d: 3.2, say: (v) => seconds(wait(v)) },
    { key: "echo.back", name: "Retour", x: 8.65, y: 7.2, d: 3.2, say: percent },
  ],
  sockets: [{ key: "echo.in", name: "Entrée", x: 3.35 }, { key: "echo.out", name: "Sortie", x: 8.65, out: true }],
};
const OUTPUT: Rack = {
  key: "out", name: "Sortie", wide: 13,
  dials: [{ key: "out.level", name: "Volume", x: 3.4, y: 15.4, d: 3.4, side: true, say: percent }],
  sockets: [{ key: "out.in", name: "Entrée", x: 6.5 }],
};
const RACKS = [SOURCE, STEPS, FILTER, SWELL, GATE, ECHO, OUTPUT];
const REST: Socket = { key: "rest.in", name: "Repos", x: 0 };
const SOCKETS = new Map([...RACKS.flatMap((rack) => rack.sockets.map((one) => [one.key, { ...one, rack: rack.name }] as const)), [REST.key, { ...REST, rack: "Façade" }]]);
const JACK_Y = 21;

/** Le rack, de gauche à droite. Une façade de texte garde 20 rem pour se lire, sans jamais dépasser la largeur d'un téléphone. */
const ROW = [{ text: 26 }, SOURCE, STEPS, { text: 20 }, FILTER, SWELL, { text: 20 }, GATE, ECHO, { text: 23 }, OUTPUT, { text: 24 }];
const width = (slot: Rack | { text: number }) => ("text" in slot ? `min(max(${slot.text} * var(--hp), 20rem), 100vw - 1.5 * var(--hp) - 1.25rem)` : `${slot.wide} * var(--hp)`);
/** Où commence la énième façade. */
const reach = (count: number) => `calc(${["0px", ...ROW.slice(0, count).map(width)].join(" + ")})`;
/** Les façades où s'arrêtent les liens et la lecture. */
const STOPS = [0, 2, 4, 7, 10] as const;
const TRAVEL = `${reach(ROW.length)} + 3 * var(--hp) - 100vw`;

interface Cable {
  id: number;
  from: string;
  to: string;
}
interface Patch {
  name: string;
  cables: readonly (readonly [string, string])[];
  values: Record<string, number>;
}
const notes = (...list: number[]) => Object.fromEntries(list.map((value, i) => [`steps.${i}`, value / 12]));
const PATCHES: readonly Patch[] = [
  {
    name: "Basse ronde",
    cables: [["steps.note", "source.note"], ["steps.hit", "gate.hit"], ["source.saw", "filter.in"], ["swell.wave", "filter.cutoff"], ["filter.out", "gate.in"], ["gate.out", "echo.in"], ["echo.out", "out.in"]],
    values: { "source.pitch": 0.14, "source.spread": 0.3, ...notes(0, 0, 5, 0, 3, 2, 7, 5), "steps.tempo": 0.42, "filter.cutoff": 0.44, "filter.peak": 0.5, "swell.rate": 0.26, "gate.fall": 0.5, "echo.time": 0.62, "echo.back": 0.38, "out.level": 0.7 },
  },
  {
    name: "Pluie",
    cables: [["swell.chance", "source.note"], ["steps.hit", "gate.hit"], ["source.round", "gate.in"], ["swell.wave", "filter.cutoff"], ["echo.out", "filter.in"], ["gate.out", "echo.in"], ["filter.out", "out.in"]],
    values: { "source.pitch": 0.68, "source.spread": 0.1, ...notes(0, 5, 2, 7, 4, 9, 6, 10), "steps.tempo": 0.86, "filter.cutoff": 0.7, "filter.peak": 0.3, "swell.rate": 0.38, "gate.fall": 0.26, "echo.time": 0.72, "echo.back": 0.72, "out.level": 0.74 },
  },
  {
    name: "Corne de brume",
    cables: [["steps.note", "filter.cutoff"], ["swell.wave", "gate.hit"], ["source.saw", "filter.in"], ["steps.hit", "rest.in"], ["filter.out", "gate.in"], ["gate.out", "echo.in"], ["echo.out", "out.in"]],
    values: { "source.pitch": 0.08, "source.spread": 0.85, ...notes(0, 1, 3, 5, 6, 5, 3, 1), "steps.tempo": 0.18, "filter.cutoff": 0.24, "filter.peak": 0.68, "swell.rate": 0.2, "gate.fall": 0.6, "echo.time": 0.85, "echo.back": 0.6, "out.level": 0.72 },
  },
];
const lay = (patch: Patch): Cable[] => patch.cables.map(([from, to], id) => ({ id, from, to }));
/** Au départ, il manque un geste : le câble jaune attend sur la façade. */
const FIRST = lay(PATCHES[0] as Patch).map((one) => (one.id === 0 ? { ...one, to: REST.key } : one));
const HUES = ["#ffc414", "#d4122c", "#f6efe6", "#0f6350", "#191112", "#f4632a", "#3552d8"];

/** Le moteur : un nœud audio par prise. Brancher un câble, c'est relier deux nœuds. */
function engine() {
  const ctx = new AudioContext();
  const gain = (value: number, ...to: (AudioNode | AudioParam)[]) => {
    const node = ctx.createGain();
    node.gain.value = value;
    for (const next of to) if (next instanceof AudioParam) node.connect(next); else node.connect(next);
    return node;
  };
  const steady = (value: number) => {
    const node = ctx.createConstantSource();
    node.offset.value = value;
    node.start();
    return node;
  };
  const tone = (type: OscillatorType, ...to: AudioNode[]) => {
    const node = ctx.createOscillator();
    node.type = type;
    for (const next of to) node.connect(next);
    node.start();
    return node;
  };
  const glide = (param: AudioParam, value: number, pace = 0.03) => param.setTargetAtTime(value, ctx.currentTime, pace);
  /** Une entrée de son arrondit ce qui déborde : même une boucle sur elle-même reste écoutable. */
  const soft = (...to: AudioNode[]) => {
    const node = ctx.createWaveShaper();
    node.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2));
    for (const next of to) node.connect(next);
    return gain(0.5, node);
  };

  const [saw, round] = [gain(0.3), gain(0.75)];
  const [left, right, pure] = [tone("sawtooth", saw), tone("sawtooth", saw), tone("triangle", round)];
  const pitch = gain(1200, left.detune, right.detune, pure.detune);
  const [note, hit, chance] = [steady(0), steady(0), steady(0)];
  const slope = [ctx.createBiquadFilter(), ctx.createBiquadFilter()] as const;
  slope[0].connect(slope[1]);
  slope[0].Q.value = 0.3;
  const bend = gain(1900, slope[0].detune, slope[1].detune);
  const wave = gain(1);
  const swell = tone("sine", wave);
  const door = gain(1);
  const push = gain(0.5, door.gain);
  const echo = gain(1);
  const [line, dull, back] = [ctx.createDelay(1), ctx.createBiquadFilter(), gain(0.3)];
  dull.frequency.value = 2600;
  const loop = soft(dull);
  line.connect(loop);
  dull.connect(back).connect(line);
  dull.connect(gain(0.8, echo));
  const probe = ctx.createAnalyser();
  probe.fftSize = 2048;
  const master = gain(0, ctx.destination);
  const level = gain(0.5, probe, master);

  const outs: Record<string, AudioNode> = { "source.saw": saw, "source.round": round, "steps.note": note, "steps.hit": hit, "filter.out": slope[1], "swell.wave": wave, "swell.chance": chance, "gate.out": door, "echo.out": echo };
  const ins: Record<string, AudioNode> = { "source.note": pitch, "filter.in": soft(slope[0]), "filter.cutoff": bend, "gate.in": soft(door), "gate.hit": push, "echo.in": soft(echo, line), "out.in": soft(level) };

  let values: Record<string, number> = {};
  let steps: readonly boolean[] = [];
  /** Ce qui commande la porte : rien, la suite, ou une autre prise. */
  let key = "";
  const wired = new Map<string, () => void>();
  const beats: { step: number; at: number; on: boolean }[] = [];
  let next = 0;
  let step = 0;
  let timer = 0;
  let playing = false;
  const strike = (at: number) => {
    const on = steps[step] ?? false;
    beats.push({ step, at, on });
    if (beats.length > 12) beats.shift();
    if (on) {
      note.offset.setTargetAtTime(degree(values[`steps.${step}`] ?? 0) / 12, at, 0.006);
      chance.offset.setTargetAtTime(degree(Math.random()) / 12, at, 0.006);
      hit.offset.setTargetAtTime(1, at, 0.002);
      hit.offset.setTargetAtTime(0, at + 0.03, 0.09);
      if (key === "steps.hit") {
        door.gain.setTargetAtTime(1, at, 0.003);
        door.gain.setTargetAtTime(0, at + 0.03, fall(values["gate.fall"] ?? 0.4) / 3);
      }
    }
    step = (step + 1) % 8;
  };
  const run = () => {
    while (next < ctx.currentTime + 0.14) {
      strike(next);
      next += 30 / bpm(values["steps.tempo"] ?? 0.4);
    }
  };
  return {
    beats,
    probe,
    now: () => ctx.currentTime - (ctx.outputLatency || 0),
    set(all: Record<string, number>, flags: readonly boolean[]) {
      [values, steps] = [all, flags];
      const v = (name: string) => values[name] ?? 0;
      const root = 55 * 2 ** (Math.round(v("source.pitch") * 36) / 12);
      for (const one of [left, right, pure]) glide(one.frequency, root, 0.02);
      glide(right.detune, 45 * v("source.spread") ** 1.5);
      for (const one of slope) glide(one.frequency, 60 * 2 ** (v("filter.cutoff") * 7.4));
      glide(slope[1].Q, 20 * v("filter.peak") ** 1.4);
      glide(swell.frequency, swells(v("swell.rate")));
      glide(line.delayTime, wait(v("echo.time")), 0.12);
      glide(back.gain, 0.92 * v("echo.back"));
      glide(level.gain, v("out.level") ** 2);
    },
    patch(cables: readonly Cable[]) {
      const wanted = new Set(cables.map((one) => `${one.from}>${one.to}`));
      for (const [name, cut] of wired) if (!wanted.has(name)) {
        cut();
        wired.delete(name);
      }
      key = cables.find((one) => one.to === "gate.hit")?.from ?? "";
      door.gain.cancelScheduledValues(ctx.currentTime);
      glide(door.gain, key === "" ? 1 : key === "steps.hit" ? 0 : 0.5, 0.05);
      for (const { from, to } of cables) {
        const [a, b] = [outs[from], ins[to]];
        if (!a || !b || wired.has(`${from}>${to}`) || (from === "steps.hit" && to === "gate.hit")) continue;
        // Un câble est un retard nul : le navigateur accepte alors qu'il revienne sur lui-même.
        const cord = ctx.createDelay(0.1);
        a.connect(cord).connect(b);
        wired.set(`${from}>${to}`, () => {
          a.disconnect(cord);
          cord.disconnect();
        });
      }
    },
    /** Le petit bruit d'une fiche qui entre. */
    clack() {
      const buffer = ctx.createBuffer(1, 900, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 90);
      const [burst, tint] = [ctx.createBufferSource(), ctx.createBiquadFilter()];
      tint.type = "bandpass";
      tint.frequency.value = 1500;
      burst.buffer = buffer;
      burst.connect(tint).connect(gain(0.7, master));
      burst.start();
    },
    play() {
      playing = true;
      void ctx.resume();
      clearInterval(timer);
      [next, step] = [ctx.currentTime + 0.12, 0];
      timer = window.setInterval(run, 30);
      glide(master.gain, 0.8, 0.08);
    },
    hush() {
      playing = false;
      clearInterval(timer);
      glide(master.gain, 0, 0.04);
      window.setTimeout(() => !playing && void ctx.suspend(), 300);
    },
    close: () => {
      clearInterval(timer);
      void ctx.close();
    },
  };
}

/** Une grande boîte à lumière en haut à gauche, deux réglettes : l'aluminium brossé et la laque ne montrent rien d'autre. */
const STUDIO: StudioOptions = {
  exposure: 1,
  tone: "neutral",
  walls: "#8f6f6a",
  lamps: [
    { size: [34, 26], at: [-6, 7, 16], power: 1.4, tint: "#fff3ea", soft: 1 },
    { size: [2.6, 20], at: [13, 1, 8], power: 3.4, tint: "#ffffff", soft: 0.6 },
    { size: [16, 2.6], at: [-3, 14, 5], power: 4.4, tint: "#fff6ee", soft: 0.6 },
    { size: [20, 8], at: [3, -13, 9], power: 0.5, tint: "#ffb7a6", soft: 1 },
  ],
};
/** Ce que la main tient : un bout de câble, là où est le pointeur. */
interface Hand {
  id: number;
  end: 0 | 1;
  fixed: string;
  x: number;
  y: number;
}
interface Bench {
  trackRef: RefObject<HTMLDivElement | null>;
  soundRef: RefObject<ReturnType<typeof engine> | null>;
  handRef: RefObject<Hand | null>;
  /** Fait glisser le rack à la position de lecture, et la rend en pixels. */
  slide: () => number;
  values: Record<string, number>;
  flags: readonly boolean[];
  cables: readonly Cable[];
  on: boolean;
}

/** Un rectangle aux coins ronds, posé depuis son coin haut gauche. */
function plate(THREE: Three, x: number, y: number, w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  shape.absarc(x + w - r, y - r, r, Math.PI / 2, 0, true);
  shape.absarc(x + w - r, y - h + r, r, 0, -Math.PI / 2, true);
  shape.absarc(x + r, y - h + r, r, -Math.PI / 2, -Math.PI, true);
  shape.absarc(x + r, y - r, r, Math.PI, Math.PI / 2, true);
  shape.closePath();
  return shape;
}
/** Un disque cannelé : la prise d'un bouton, ou celle d'un écrou. */
const fluted = (THREE: Three, r: number, lobes: number, deep: number) =>
  outline(THREE, Array.from({ length: lobes * 8 }, (_, i) => {
    const a = (i / (lobes * 8)) * Math.PI * 2;
    const at = r - deep * (0.5 - 0.5 * Math.cos(a * lobes)) ** 2;
    return [Math.cos(a) * at, Math.sin(a) * at] as const;
  }));
/** Un rond de lumière, ou d'ombre, qui s'éteint vers son bord. */
const halo = (THREE: Three) =>
  painted(THREE, 64, (u, v) => {
    const s = clamp(1 - Math.hypot(u - 0.5, v - 0.5) * 2) ** 2;
    return [s, s, s];
  });
/** Les rayures du brossage : chaque ligne a la sienne, et la texture se raccorde. */
function brushed(THREE: Three) {
  const roll = dice(11);
  const rows = Array.from({ length: 512 }, () => [roll(), roll() * 6.28, roll() * 6.28, roll()] as const);
  return painted(THREE, 512, (u, v) => {
    const [a, b, c, d] = rows[Math.floor(v * 512)] ?? [0, 0, 0, 0];
    const s = 0.78 + 0.1 * (a - 0.5) + 0.07 * a * Math.sin(u * 6.283 + b) + 0.05 * d * Math.sin(u * 18.85 + c);
    return [s, s, s];
  });
}
/** La sérigraphie d'une façade, peinte une fois : noms, graduations, et un cartouche plein pour chaque sortie. */
function silk(THREE: Three, wide: number, print: (say: (text: string, x: number, y: number, size: number, options?: { bold?: boolean; left?: boolean; boxed?: boolean }) => void, tick: (x: number, y: number, a: number, from: number, to: number) => void) => void) {
  const scale = 56;
  const pen = document.createElement("canvas").getContext("2d");
  const canvas = pen?.canvas ?? document.createElement("canvas");
  canvas.width = Math.round(wide * scale);
  canvas.height = Math.round(HIGH * scale);
  if (pen) {
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = pen.strokeStyle = "#fff";
    pen.lineCap = "round";
    print(
      (text, x, y, size, { bold, left, boxed } = {}) => {
        pen.font = `${bold ? 700 : 600} ${size * scale}px "${FACE}", sans-serif`;
        pen.textAlign = left ? "left" : "center";
        if (boxed) {
          const half = pen.measureText(text).width / 2 + 0.34 * scale;
          pen.beginPath();
          pen.roundRect(x * scale - half, (y - size * 0.98) * scale, half * 2, size * 1.42 * scale, 0.3 * scale);
          pen.fill();
          pen.fillStyle = "#000";
        }
        pen.fillText(text, x * scale, y * scale);
        pen.fillStyle = "#fff";
      },
      (x, y, a, from, to) => {
        pen.lineWidth = 0.09 * scale;
        pen.beginPath();
        pen.moveTo((x + Math.sin(a) * from) * scale, (y - Math.cos(a) * from) * scale);
        pen.lineTo((x + Math.sin(a) * to) * scale, (y - Math.cos(a) * to) * scale);
        pen.stroke();
      },
    );
  }
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(wide, HIGH).translate(wide / 2, -HIGH / 2, 0.012),
    new THREE.MeshStandardMaterial({ color: INK, roughness: 0.75, alphaMap: map, transparent: true, depthWrite: false }),
  );
  sheet.receiveShadow = true;
  return sheet;
}
/** De 0 à 1 : trois quarts de tour, comme sur un vrai bouton. */
const sweep = (value: number) => (value - 0.5) * Math.PI * 1.5;

const COUNT = 30;
/** Les maillons raccourcissent près des fiches : c'est là qu'un câble plie. */
const LINKS = Array.from({ length: COUNT - 1 }, (_, i) => (Math.min(i, COUNT - 2 - i) < 6 ? 0.3 : 1));
const CHAIN = LINKS.reduce((sum, one) => sum + one, 0);
const RINGS = 72;
const SIDES = 10;
const THICK = 0.36;
/** Le retard de la lumière dans chaque câble : elle suit le trajet du son. */
const LAG: Record<string, number> = { "source.saw": 0.08, "source.round": 0.08, "filter.out": 0.18, "gate.out": 0.27, "echo.out": 0.36 };

const build: Build<Bench> = async ({ THREE, scene, camera, renderer }) => {
  await document.fonts.load(`700 90px "${FACE}"`, "Écho").catch(() => []);
  const grain = brushed(THREE);
  const spot = halo(THREE);
  const rose = new THREE.MeshPhysicalMaterial({ color: "#f9a49d", metalness: 0.55, roughness: 0.6, roughnessMap: grain, bumpMap: grain, bumpScale: 0.35, anisotropy: 0.5, anisotropyRotation: Math.PI / 2 });
  const steel = new THREE.MeshStandardMaterial({ color: "#d8d2cc", metalness: 1, roughness: 0.24 });
  const spun = new THREE.MeshPhysicalMaterial({ color: "#e6e1dc", metalness: 1, roughness: 0.3, anisotropy: 0.9, anisotropyMap: lathed(THREE) });
  const black = new THREE.MeshPhysicalMaterial({ color: "#160c0d", roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.22 });
  const coat = new THREE.MeshPhysicalMaterial({ color: "#1d0a0f", roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45 });
  const white = new THREE.MeshStandardMaterial({ color: "#fff6ee", roughness: 0.5 });
  const pit = new THREE.MeshBasicMaterial({ color: "#070304" });
  const dusk = new THREE.MeshBasicMaterial({ color: "#4a0f12", alphaMap: spot, transparent: true, opacity: 0.6, depthWrite: false });

  const mesh = <G extends BufferGeometry, M extends Material>(geometry: G, material: M, cast = true) => {
    const one = new THREE.Mesh(geometry, material);
    one.castShadow = cast;
    one.receiveShadow = true;
    return one;
  };
  const face = new THREE.Matrix4();
  const many = (geometry: BufferGeometry, material: Material, list: readonly (readonly [number, number, number?, number?])[], cast = true) => {
    const all = new THREE.InstancedMesh(geometry, material, list.length);
    for (const [i, [x, y, size = 1, turn = 0]] of list.entries()) all.setMatrixAt(i, face.makeRotationZ(turn).scale(new THREE.Vector3(size, size, 1)).setPosition(x, y, 0));
    all.castShadow = cast;
    all.receiveShadow = true;
    return all;
  };

  // Les pièces, une fois pour toutes : écrou, vis, boutons.
  const nut = slab(THREE, fluted(THREE, 0.9, 28, 0.07), 0.36, 0.05, 6);
  const ring = turned(THREE, [[0.36, 0.5], [0.5, 0.5], [0.56, 0.44], [0.56, 0.3]], 40);
  const hole = new THREE.CircleGeometry(0.37, 32).translate(0, 0, 0.42);
  const screw = turned(THREE, [[0, 0.24], [0.34, 0.24], [0.46, 0.17], [0.5, 0.08], [0.5, 0]], 36);
  const hex = new THREE.CircleGeometry(0.25, 6).translate(0, 0, 0.246);
  const shade = new THREE.PlaneGeometry(1, 1).translate(0, 0, 0.02);
  const skirt = slab(THREE, fluted(THREE, 1, 54, 0.028), 0.4, 0.035, 4);
  const cap = flatUv(turned(THREE, [[0, 0.655], [0.3, 0.66], [0.74, 0.7], [0.78, 0.7], [0.84, 0.66], [0.865, 0.42], [0.87, 0.3]], 128), 1.8);
  const notch = slab(THREE, plate(THREE, -0.022, 0.7, 0.044, 0.34, 0.02), 0.03, 0.005).translate(0, 0, 0.69);
  const body = new THREE.LatheGeometry([[1, 0], [1, 0.16], [0.97, 0.2], [0.93, 0.22], [0.86, 1.18], [0.845, 1.28], [0.81, 1.36], [0.75, 1.41], [0.68, 1.43], [0, 1.4]].map(([r = 0, z = 0]) => new THREE.Vector2(r, z)), 72).rotateX(Math.PI / 2);
  const line = slab(THREE, plate(THREE, -0.055, 0.8, 0.11, 0.6, 0.05), 0.05, 0.012).translate(0, 0, 1.4);
  const cube = slab(THREE, plate(THREE, -0.8, 0.8, 1.6, 1.6, 0.28), 0.46, 0.1);

  const rack = new THREE.Group();
  scene.add(rack);
  const dials: { key: string; knob: Group; value: number }[] = [];
  const lights: { material: MeshPhysicalMaterial; glow: Mesh; step: number }[] = [];
  const gleam = (x: number, y: number, size: number) => {
    const one = new THREE.Mesh(shade, new THREE.MeshBasicMaterial({ map: spot, color: LAMP, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    one.position.set(x, y, 0.6);
    one.scale.setScalar(size);
    return one;
  };
  const jacks = (list: readonly number[]) => [
    many(shade, dusk, list.map((x) => [x + 0.2, -JACK_Y - 0.25, 3.1] as const), false),
    many(nut, steel, list.map((x, i) => [x, -JACK_Y, 1, i * 0.4] as const)),
    many(ring, steel, list.map((x) => [x, -JACK_Y] as const)),
    many(hole, pit, list.map((x) => [x, -JACK_Y] as const), false),
  ];
  const corners = (wide: number) => {
    const list = [[0.95, -0.95], [wide - 0.95, -0.95], [0.95, 0.95 - HIGH], [wide - 0.95, 0.95 - HIGH]] as const;
    return [many(screw, steel, list), many(hex, pit, list.map(([x, y], i) => [x, y, 1, i * 0.7 + wide] as const), false)];
  };
  const blank = (wide: number) => {
    const one = mesh(flatUv(slab(THREE, plate(THREE, 0.035, 0, wide - 0.07, HIGH, 0.12), 0.4, 0.045), 21).translate(0, 0, -0.4), rose);
    // Deux façades ne sont jamais tout à fait d'aplomb : leurs reflets diffèrent.
    one.rotation.set(Math.sin(wide * 7.1) * 0.002, (Math.sin(wide * 3.7) * 0.07) / wide, 0);
    one.position.z = -0.08;
    return one;
  };

  const pilots: { key: string; material: MeshPhysicalMaterial; glow: Mesh }[] = [];
  const pen = document.createElement("canvas").getContext("2d");
  const trace = new THREE.CanvasTexture(pen?.canvas ?? document.createElement("canvas"));
  if (pen) [pen.canvas.width, pen.canvas.height] = [520, 320];
  trace.colorSpace = THREE.SRGBColorSpace;
  const modules = RACKS.map((one) => {
    const group = new THREE.Group();
    const front = blank(one.wide);
    group.add(front, ...corners(one.wide), ...jacks(one.sockets.map((jack) => jack.x)));
    front.add(silk(THREE, one.wide, (say, tick) => {
      say(one.name, 1.75, 1.5, 1.5, { bold: true, left: true });
      for (const { name, x, y, d, side } of one.dials) {
        const count = d > 5 ? 36 : d > 2.5 ? 10 : 1;
        for (let i = 0; i <= count; i++) tick(x, y, sweep(i / count), d / 2 + 0.36, d / 2 + (count === 1 ? 0.6 : d > 3 && i % (count / 2) === 0 ? 0.95 : 0.72));
        if (side) say(name, x + d / 2 + 1.15, y + 0.36, 1.05, { left: true });
        else if (y > 18) say(name, x, 18.75, 0.98);
        else if (d > 3) say(name, x, y + d / 2 + 1.9, 1.05);
      }
      for (const { name, x, out } of one.sockets) say(name, x, 18.75, 0.98, { boxed: out });
    }));
    group.add(many(shade, dusk, one.dials.map(({ x, y, d }) => [x + d * 0.06, -y - d * 0.08, d * 1.5] as const), false));
    for (const { key, x, y, d } of one.dials) {
      const knob = new THREE.Group();
      if (d > 5) knob.add(mesh(skirt, black), mesh(cap, spun), mesh(notch, black, false));
      else knob.add(mesh(body, black), mesh(line, white, false));
      knob.position.set(x, -y, 0);
      knob.scale.setScalar(d / 2);
      group.add(knob);
      dials.push({ key, knob, value: 0.5 });
    }
    if (one === STEPS) for (const [step, { x, y }] of one.dials.slice(0, 8).entries()) {
      const material = new THREE.MeshPhysicalMaterial({ color: "#f3dcc0", roughness: 0.55, clearcoat: 0.4, emissive: LAMP, emissiveIntensity: 0 });
      const key = mesh(cube, material);
      key.position.set(x, -y - 2.55, 0);
      const glow = gleam(x, -y - 2.55, 7);
      group.add(key, glow);
      lights.push({ material, glow, step });
    }
    if (one === SWELL || one === GATE || one === ECHO) {
      const x = one.wide / 2;
      const material = new THREE.MeshPhysicalMaterial({ color: "#f3dcc0", roughness: 0.3, clearcoat: 1, emissive: LAMP, emissiveIntensity: 0 });
      const dome = mesh(new THREE.SphereGeometry(0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.75), material);
      dome.position.set(x, -14, 0.1);
      const glow = gleam(x, -14, 7);
      group.add(dome, many(ring, steel, [[x, -14, 1.35]]), glow);
      pilots.push({ key: one.key, material, glow });
    }
    if (one === OUTPUT) {
      const frame = plate(THREE, 1.1, -3, 10.8, 7.4, 0.9);
      frame.holes.push(plate(THREE, 1.75, -3.65, 9.5, 6.1, 0.6));
      const glass = new THREE.PlaneGeometry(9.7, 6.3, 24, 16);
      const at = glass.getAttribute("position");
      for (let i = 0; i < at.count; i++) at.setZ(i, 0.42 * (1 - (at.getX(i) / 4.85) ** 2) * (1 - (at.getY(i) / 3.15) ** 2));
      glass.computeVertexNormals();
      const tube = new THREE.Mesh(glass, new THREE.MeshPhysicalMaterial({ color: "#14070a", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#ffffff", emissiveMap: trace }));
      tube.position.set(6.5, -6.7, 0.06);
      group.add(mesh(slab(THREE, frame, 0.62, 0.12), black), tube);
    }
    rack.add(group);
    return group;
  });

  // Ce qui dépend de la largeur de l'écran se refait quand elle change : façades de texte, touches, rails.
  const fitted = new THREE.Group();
  rack.add(fitted);
  const rail = new THREE.MeshStandardMaterial({ color: "#c9c2bc", metalness: 1, roughness: 0.42, roughnessMap: grain });
  const caps: { el: Element; node: Mesh; lit: boolean }[] = [];
  const spots = new Map<string, readonly [number, number]>();
  const view = { hp: 1, w: 1, h: 1, top: 0 };
  const frame = new THREE.Group();
  scene.add(frame);
  const measure = (track: HTMLElement, host: HTMLElement) => {
    const hp = track.offsetHeight / HIGH;
    Object.assign(view, { hp, w: host.clientWidth / hp, h: host.clientHeight / hp, top: track.offsetTop / hp });
    for (const old of [...fitted.children, ...frame.children]) {
      (old as Mesh).geometry.dispose();
      old.removeFromParent();
    }
    caps.length = 0;
    let count = 0;
    const panels = [...track.children] as HTMLElement[];
    for (const [i, slot] of ROW.entries()) {
      const el = panels[i];
      if (!el) continue;
      const [x, wide] = [el.offsetLeft / hp, el.offsetWidth / hp];
      if ("text" in slot) {
        const parts = [blank(wide), ...corners(wide)];
        for (const part of parts) part.position.x += x;
        fitted.add(...parts);
        // Sur une façade basse ou étroite, le texte occupe la place de la grille.
        if (i === 0 && wide > 20 && hp > 14) {
          const dots = Array.from({ length: 6 * 25 }, (_, n) => [x + 1.75 + (n % 25) * 0.62 + (Math.floor(n / 25) % 2) * 0.31, -18.9 - Math.floor(n / 25) * 0.62] as const);
          fitted.add(many(new THREE.CircleGeometry(0.185, 20).translate(0, 0, 0.03), pit, dots, false));
        }
        if (i === 0) {
          const at = x + wide - 3.2;
          spots.set(REST.key, [at, -JACK_Y]);
          fitted.add(...jacks([at]));
        }
      } else {
        modules[count++]?.position.setX(x);
        for (const jack of slot.sockets) spots.set(jack.key, [x + jack.x, -JACK_Y]);
      }
    }
    const from = track.getBoundingClientRect();
    for (const el of track.querySelectorAll("[data-cap]")) {
      const box = el.getBoundingClientRect();
      const node = mesh(slab(THREE, plate(THREE, (box.left - from.left) / hp, (from.top - box.top) / hp, box.width / hp, box.height / hp, 0.34), 0.5, 0.1).translate(0, 0, -0.2), black.clone());
      node.material.emissive.set(el.hasAttribute("data-lamp") ? LAMP : "#ff7d6e");
      node.material.emissiveIntensity = 0;
      fitted.add(node);
      caps.push({ el, node, lit: el.hasAttribute("data-lamp") });
    }
    const long = track.offsetWidth / hp;
    for (const y of [0.32, -HIGH - 0.32]) {
      fitted.add(mesh(new THREE.BoxGeometry(long, 1.5, 0.6).translate(long / 2, y, -0.55), rail));
      fitted.add(many(new THREE.CircleGeometry(0.17, 16).translate(0, 0, -0.24), pit, Array.from({ length: Math.floor(long) }, (_, i) => [i + 0.5, y] as const), false));
    }
    for (const x of [0, long - 1.5]) fitted.add(mesh(slab(THREE, plate(THREE, x, 3, 1.5, HIGH + 6, 0.1), 2.2, 0.16).translate(0, 0, -0.6), coat));
    fitted.add(mesh(new THREE.PlaneGeometry(long, HIGH + 4).translate(long / 2, -HIGH / 2, -1.2), pit, false));
    // Le coffret ne bouge pas : c'est le rack qui passe derrière.
    const [high, low] = [view.top - 0.55, view.h - view.top - HIGH - 0.55];
    frame.add(mesh(slab(THREE, plate(THREE, -view.w / 2 - 6, view.h / 2 + 6, view.w + 12, high + 6, 0.2), 1.5, 0.16), coat), mesh(slab(THREE, plate(THREE, -view.w / 2 - 6, low - view.h / 2, view.w + 12, low + 6, 0.2), 1.5, 0.16), coat));
  };

  // Les câbles : une chaîne de points qui pend, et un tube autour.
  const boot = turned(THREE, [[THICK, 2.75], [0.44, 2.7], [0.5, 2.1], [0.66, 1.7], [0.7, 0.75], [0.66, 0.68], [0, 0.68]], 32);
  const collar = turned(THREE, [[0, 0.72], [0.56, 0.72], [0.56, 0.42], [0.36, 0.4], [0.33, 0.1]], 32);
  const index: number[] = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) {
    const [a, b] = [i * SIDES + j, i * SIDES + ((j + 1) % SIDES)];
    index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
  }
  const cord = (id: number) => {
    const material = new THREE.MeshPhysicalMaterial({ color: HUES[id % HUES.length], roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute float glow; varying float vGlow;\n${shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;")}`;
      shader.fragmentShader = `varying float vGlow;\n${shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * 1.1 + 0.12) * vGlow;")}`;
    };
    const geometry = new THREE.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["glow", 1]] as const) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array((RINGS + 1) * SIDES * size), size).setUsage(THREE.DynamicDrawUsage));
    geometry.setIndex(index);
    const tube = mesh(geometry, material);
    tube.frustumCulled = false;
    const plugs = [0, 1].map(() => {
      const plug = new THREE.Group();
      plug.add(mesh(boot, new THREE.MeshPhysicalMaterial({ color: material.color, roughness: 0.5, clearcoat: 0.3 })), mesh(collar, steel));
      return plug;
    });
    const points = Array.from({ length: COUNT }, () => new THREE.Vector3());
    const before = points.map(() => new THREE.Vector3());
    const ends = [0, 1].map(() => ({ key: "", x: 0, y: 0, lift: 0, from: [0, 0] as [number, number], t: 1 }));
    rack.add(tube, ...plugs);
    return { id, tube, plugs, points, before, ends, curve: new THREE.CatmullRomCurve3(points), span: 0, floor: 0.6 + (id % 4) * 0.8, loose: false, born: false };
  };
  type Cord = ReturnType<typeof cord>;
  const cords = new Map<number, Cord>();
  const [spare, way, side, up, last] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

  /** Avance un câble d'un pas : la pesanteur, l'élan, puis une longueur qui ne change pas. */
  const swing = (one: Cord, h: number, push: number) => {
    const { points, before, ends, span, floor } = one;
    const keep = 0.984;
    for (const [i, p] of points.entries()) {
      const q = before[i] as typeof p;
      spare.copy(p);
      p.x += (p.x - q.x) * keep + push * h * h;
      p.y += (p.y - q.y) * keep - 330 * h * h;
      p.z += (p.z - q.z) * keep * 0.94 + (one.loose ? 40 : (floor + 0.5 - p.z) * 46) * h * h;
      q.copy(spare);
    }
    for (let round = 0; round < 9; round++) {
      if (!one.loose) for (const [n, end] of ends.entries()) for (const deep of [0, 1]) {
        const p = points[n === 0 ? deep : COUNT - 1 - deep];
        p?.set(end.x, end.y, end.lift + 2.66 + (deep * 0.3 * span) / CHAIN);
      }
      for (let i = 1; i < COUNT; i++) {
        const [a, b] = [points[i - 1], points[i]];
        if (!a || !b) continue;
        spare.subVectors(b, a);
        const rest = ((LINKS[i - 1] ?? 1) * span) / CHAIN;
        const gap = spare.length() || 1;
        spare.multiplyScalar(((gap - rest) / gap) * 0.5);
        a.add(spare);
        b.sub(spare);
      }
      // Un peu de raideur : un câble ne plie pas à angle droit.
      for (let i = 1; i < COUNT - 1; i++) {
        const [a, p, b] = [points[i - 1], points[i], points[i + 1]];
        if (a && p && b) p.lerp(spare.addVectors(a, b).multiplyScalar(0.5), i < 7 || i > COUNT - 8 ? 0.3 : 0.12);
      }
      if (!one.loose) for (const p of points) if (p.z < floor) p.z = floor;
    }
  };
  /** Deux câbles qui se croisent passent l'un devant l'autre, sans se traverser. */
  const cross = (one: Cord, two: Cord) => {
    for (let i = 3; i < COUNT - 3; i++) for (let j = 3; j < COUNT - 3; j++) {
      const [p, a, b] = [one.points[i], two.points[j - 1], two.points[j]];
      if (!p || !a || !b) continue;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const s = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1));
      const near = Math.hypot(p.x - a.x - dx * s, p.y - a.y - dy * s) / (THICK * 3);
      const gap = THICK * 2.3 * Math.sqrt(Math.max(0, 1 - near * near)) - Math.abs(p.z - a.z - (b.z - a.z) * s);
      if (near >= 1 || gap <= 0) continue;
      const push = Math.sign(p.z - a.z - (b.z - a.z) * s || one.id - two.id) * gap * 0.25;
      p.z += push;
      a.z -= push * 0.5;
      b.z -= push * 0.5;
    }
  };
  /** Le tube suit la chaîne : un anneau tous les pas, sans torsion. */
  const wrap = (one: Cord, light: (s: number) => number) => {
    const { geometry } = one.tube;
    const [at, normal, glow] = ["position", "normal", "glow"].map((name) => geometry.getAttribute(name)) as [BufferAttribute, BufferAttribute, BufferAttribute];
    up.set(0, 1, 0);
    one.curve.getPoint(0, last);
    for (let i = 0; i <= RINGS; i++) {
      const s = i / RINGS;
      one.curve.getPoint(Math.min(1, s + 0.004), way).sub(one.curve.getPoint(Math.max(0, s - 0.004), last)).normalize();
      one.curve.getPoint(s, last);
      up.addScaledVector(way, -up.dot(way)).normalize();
      side.crossVectors(way, up);
      const shine = light(s);
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        spare.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
        const k = i * SIDES + j;
        normal.setXYZ(k, spare.x, spare.y, spare.z);
        at.setXYZ(k, last.x + spare.x * THICK, last.y + spare.y * THICK, last.z + spare.z * THICK);
        glow.setX(k, shine);
      }
    }
    for (const part of [at, normal, glow]) part.needsUpdate = true;
  };

  scene.environmentIntensity = 1.1;
  const sun = new THREE.DirectionalLight("#fff1e2", 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3.5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.position.set(-24, 34, 30);
  scene.add(sun, sun.target);

  const seen = { width: 0, height: 0, x: 0, v: 0, push: 0, open: false };
  return ({ width, height, time, delta, pointer, still }, { trackRef, soundRef, handRef, slide, values, flags, cables, on }) => {
    const track = trackRef.current;
    const host = renderer.domElement.parentElement;
    if (!track || !host) return false;
    const dt = Math.min(delta, 0.05);
    const x = slide();
    const fresh = width !== seen.width || height !== seen.height;
    if (fresh) {
      measure(track, host);
      const r = Math.hypot(view.w, view.h) / 2 + 4;
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 120 });
      sun.shadow.camera.updateProjectionMatrix();
      Object.assign(seen, { width, height, x });
    }
    const { hp, w, h, top } = view;
    // Une fenêtre sur le rack : le plan des façades reste collé au texte, seul ce qui dépasse bouge avec le pointeur.
    const [cx, cy, far] = [pointer.x * w * 0.2, pointer.y * h * 0.16, h * 2.1];
    camera.position.set(cx, cy, far);
    camera.projectionMatrix.makePerspective((-w / 2 - cx) / far, (w / 2 - cx) / far, (h / 2 - cy) / far, (-h / 2 - cy) / far, 1, far + 8);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    rack.position.set(-x / hp - w / 2, h / 2 - top, 0);
    for (const [i, group] of modules.entries()) {
      const left = group.position.x + rack.position.x;
      group.visible = left < w / 2 + 6 && left + (RACKS[i]?.wide ?? 0) > -w / 2 - 6;
    }

    // L'élan : le rack part, les câbles restent un instant en arrière.
    const v = dt > 0 ? (x - seen.x) / hp / dt : 0;
    seen.push += (clamp((v - seen.v) / Math.max(dt, 0.004) * 0.12, -420, 420) - seen.push) * 0.3;
    Object.assign(seen, { x, v });

    const sound = on ? soundRef.current : null;
    const now = sound?.now() ?? 0;
    const beat = sound?.beats.findLast((one) => one.at <= now);
    for (const dial of dials) {
      dial.value += ((values[dial.key] ?? 0.5) - dial.value) * (still || fresh ? 1 : 1 - Math.exp(-dt * 13));
      dial.knob.rotation.z = -sweep(dial.value);
    }
    for (const { material, glow, step } of lights) {
      const live = beat?.step === step ? Math.exp(-(now - beat.at) * 3) * 0.85 + 0.15 : 0;
      const power = flags[step] ? (on ? 0.22 : 0.08) + live * 1.5 : live * 0.25;
      material.emissiveIntensity = power;
      (glow.material as MeshBasicMaterial).opacity = Math.min(1, live) * (flags[step] ? 0.75 : 0.1);
    }
    // La porte s'éteint aussi vite que la note, et l'écho rappelle la sienne, de plus en plus bas.
    const since = beat ? now - (sound?.beats.findLast((one) => one.at <= now && one.on)?.at ?? -9) : 9;
    const [apart, again] = [wait(values["echo.time"] ?? 0), values["echo.back"] ?? 0];
    const shine: Record<string, number> = {
      swell: 0.5 + 0.5 * Math.sin(now * Math.PI * 2 * swells(values["swell.rate"] ?? 0)),
      gate: Math.exp((-since * 3) / fall(values["gate.fall"] ?? 0)),
      echo: again ** Math.floor(since / apart) * Math.exp(-(since % apart) * 9) * (since > apart ? 1 : 0.15),
    };
    for (const { key, material, glow } of pilots) {
      const power = on ? (shine[key] ?? 0) : 0;
      material.emissiveIntensity = power * 1.6;
      (glow.material as MeshBasicMaterial).opacity = power * 0.7;
    }
    for (const { el, node, lit } of caps) {
      const down = el.matches(":active") || (lit && on);
      node.position.z += ((down ? -0.22 : 0) - node.position.z) * (still ? 1 : 1 - Math.exp(-dt * 26));
      const material = node.material as MeshPhysicalMaterial;
      material.emissiveIntensity += ((lit && on ? 1 : el.matches(":hover") ? 0.09 : 0) - material.emissiveIntensity) * (still ? 1 : 1 - Math.exp(-dt * 12));
    }

    const hand = handRef.current;
    const wanted: Cable[] = [...cables];
    if (hand && !cables.some((one) => one.id === hand.id)) wanted.push({ id: hand.id, from: hand.end === 0 ? "" : hand.fixed, to: hand.end === 1 ? "" : hand.fixed });
    for (const one of cords.values()) one.loose = !wanted.some((cable) => cable.id === one.id);
    for (const cable of wanted) {
      let one = cords.get(cable.id);
      if (!one) cords.set(cable.id, (one = cord(cable.id)));
      const opening = !one.born && !still && !seen.open;
      if (opening) for (const [n, end] of one.ends.entries()) {
        const [gx] = spots.get(n === 0 ? cable.from : cable.to) ?? [0];
        Object.assign(end, { key: n === 0 ? cable.from : cable.to, from: [gx - 6, 12 + n * 3], x: gx - 6, y: 12 + n * 3, t: -0.6 - cable.id * 0.35 - n * 0.3 });
      }
      const quick = !opening && (!one.born || fresh);
      for (const [n, end] of one.ends.entries()) {
        const key = n === 0 ? cable.from : cable.to;
        const held = hand?.id === cable.id && hand.end === n;
        const [gx, gy] = held ? [hand.x, hand.y] : (spots.get(key) ?? [end.x, end.y]);
        if (key !== end.key) Object.assign(end, { key, from: [end.x, end.y], t: 0 });
        if (quick || still) Object.assign(end, { x: gx, y: gy, t: 1, lift: held ? 2.4 : 0 });
        else if (held) {
          end.x += (gx - end.x) * (1 - Math.exp(-dt * 30));
          end.y += (gy - end.y) * (1 - Math.exp(-dt * 30));
          end.lift += (2.4 - end.lift) * (1 - Math.exp(-dt * 18));
          end.t = 1;
        } else if (end.t < 1) {
          end.t = Math.min(1, end.t + dt / 0.55);
          const s = ramp(0.05, 0.9, end.t);
          [end.x, end.y] = [end.from[0] + (gx - end.from[0]) * s, end.from[1] + (gy - end.from[1]) * s];
          end.lift = 4.2 * Math.sin(Math.PI * clamp(end.t)) ** 0.7;
        } else {
          end.x += (gx - end.x) * (1 - Math.exp(-dt * 24));
          end.y += (gy - end.y) * (1 - Math.exp(-dt * 24));
          end.lift += (0 - end.lift) * (1 - Math.exp(-dt * 24));
        }
      }
      const [a, b] = one.ends as [Cord["ends"][number], Cord["ends"][number]];
      const gap = Math.hypot(a.x - b.x, a.y - b.y);
      const sag = clamp(gap * 0.3, 1.5, 2.3 + (cable.id % 3) * 0.45);
      const span = 1.4 + gap + (2.67 * sag * sag) / Math.max(gap, 2.5);
      one.span += (span - one.span) * (quick || opening || still ? 1 : 1 - Math.exp(-dt * 7));
      if (quick || opening) {
        for (const [i, p] of one.points.entries()) {
          const s = i / (COUNT - 1);
          p.set(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s - 4 * sag * s * (1 - s), 3);
          (one.before[i] as typeof p).copy(p);
        }
        one.born = true;
      }
      if (quick || still) for (let i = 0; i < 260; i++) swing(one, 1 / 120, 0);
    }
    seen.open = true;
    const count = still ? 0 : Math.min(4, Math.max(1, Math.round(dt * 120)));
    for (const one of cords.values()) {
      const [a, b] = one.ends as [Cord["ends"][number], Cord["ends"][number]];
      const [near, away] = [Math.min(a.x, b.x) + rack.position.x, Math.max(a.x, b.x) + rack.position.x];
      const shown = one.loose || (near < w / 2 + 3 && away > -w / 2 - 3);
      one.tube.visible = shown;
      for (const plug of one.plugs) plug.visible = shown;
      if (!shown) continue;
      for (let i = 0; i < count; i++) swing(one, dt / count, seen.push);
      if (!one.loose) for (const other of cords.values()) if (other.id < one.id && !other.loose && other.tube.visible) cross(one, other);
      for (const [n, plug] of one.plugs.entries()) {
        const end = one.ends[n];
        const tip = one.points[n === 0 ? 0 : COUNT - 1];
        if (!end || !tip) continue;
        if (one.loose) plug.position.set(tip.x, tip.y, tip.z - 2.66);
        else plug.position.set(end.x, end.y, end.lift);
      }
      const from = a.key;
      wrap(one, (s) => {
        if (!sound || one.loose) return 0;
        if (from === "swell.wave") return 0.7 * (0.5 + 0.5 * Math.sin(now * Math.PI * 2 * swells(values["swell.rate"] ?? 0) - s * 7)) ** 2;
        let sum = 0;
        for (const one of sound.beats) if (one.on) sum += Math.exp(-(((now - one.at - (LAG[from] ?? 0)) / 0.17 - s) ** 2) * 42);
        return Math.min(1, sum) * 1.25;
      });
      if (one.loose && Math.max(...one.points.map((p) => p.y)) < top - h - 8) {
        for (const part of [one.tube, ...one.plugs]) part.removeFromParent();
        one.tube.geometry.dispose();
        cords.delete(one.id);
      }
    }

    if (pen && modules[6]?.visible) {
      const [wide, high] = [pen.canvas.width, pen.canvas.height];
      pen.fillStyle = "#0c0405";
      pen.fillRect(0, 0, wide, high);
      pen.fillStyle = "#5a3527";
      for (let i = 1; i < 10; i++) for (let j = 1; j < 6; j++) pen.fillRect((i * wide) / 10 - 1, (j * high) / 6 - 1, 3, 3);
      const data = new Float32Array(1024);
      sound?.probe.getFloatTimeDomainData(data);
      pen.globalAlpha = sound ? 1 : 0;
      let start = 0;
      while (start < 460 && !((data[start] ?? 0) <= 0 && (data[start + 1] ?? 0) > 0)) start++;
      if (start >= 460) start = 0;
      pen.strokeStyle = LAMP;
      pen.lineWidth = 4;
      pen.lineJoin = "round";
      pen.shadowColor = LAMP;
      pen.shadowBlur = 14;
      pen.beginPath();
      for (let i = 0; i <= 260; i++) pen.lineTo((i / 260) * wide, high / 2 - Math.tanh((data[start + i * 2] ?? 0) * 2.6) * high * 0.4);
      pen.stroke();
      pen.shadowBlur = 0;
      pen.globalAlpha = 1;
      trace.needsUpdate = true;
    }
    return !still && time >= 0;
  };
};

const RING = "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const place = (x: number, y: number, d: number): CSSProperties => ({ left: `calc(${x - d / 2} * var(--hp))`, top: `calc(${y - d / 2} * var(--hp))`, width: `calc(${d} * var(--hp))`, height: `calc(${d} * var(--hp))` });

interface KnobProps {
  rack: Rack;
  dial: Dial;
  value: number;
  onTurn: (key: string, value: number) => void;
}
/** Un bouton que l'on tourne au doigt, à la souris ou au clavier. Son dessin est dans la scène : ici, sa place et sa valeur. */
function Knob({ rack, dial, value, onTurn }: KnobProps) {
  const grip = useRef({ x: 0, y: 0, value: 0 });
  const nudge = (e: KeyboardEvent) => {
    const step = { ArrowUp: 1 / 36, ArrowRight: 1 / 36, ArrowDown: -1 / 36, ArrowLeft: -1 / 36, PageUp: 1 / 6, PageDown: -1 / 6, Home: -1, End: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    onTurn(dial.key, clamp(value + step));
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={`${rack.name}, ${dial.name}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-valuetext={dial.say(value)}
      onKeyDown={nudge}
      onPointerDown={(e: PointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        grip.current = { x: e.clientX, y: e.clientY, value };
      }}
      onPointerMove={(e: PointerEvent) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        // Au doigt, seul l'horizontal tourne : le vertical continue de faire défiler la page.
        const way = e.clientX - grip.current.x - (e.pointerType === "touch" ? 0 : e.clientY - grip.current.y);
        onTurn(dial.key, clamp(grip.current.value + way / 240));
      }}
      style={place(dial.x, dial.y, dial.d + 0.5)}
      className={`absolute cursor-grab touch-pan-y rounded-full group-data-bare:border-2 active:cursor-grabbing ${RING}`}
    />
  );
}

interface RackPanelProps {
  rack: Rack;
  values: Record<string, number>;
  onTurn: (key: string, value: number) => void;
  socket: (one: Socket, x: string | number) => ReactNode;
  children?: ReactNode;
}
function RackPanel({ rack, values, onTurn, socket, children }: RackPanelProps) {
  return (
    <section aria-label={`Module ${rack.name}`} style={{ width: `calc(${width(rack)})` }} className="relative h-full shrink-0">
      <p aria-hidden="true" className="absolute top-[0.4em] left-[0.9em] hidden text-[calc(1.4*var(--hp))] font-bold group-data-bare:block">{rack.name}</p>
      {rack.dials.map((dial) => <Knob key={dial.key} rack={rack} dial={dial} value={values[dial.key] ?? 0} onTurn={onTurn} />)}
      {children}
      {rack.sockets.map((one) => socket(one, one.x))}
    </section>
  );
}

const TITLE = "text-[clamp(2.25rem,min(3.15*var(--hp),12vw),7rem)] [@media(max-height:30rem)]:landscape:text-[1.625rem] leading-[0.9] font-bold tracking-[-0.045em]";
const TEXT = "mt-[calc(0.8*var(--hp))] max-w-[21em] text-[clamp(1.0625rem,calc(0.8*var(--hp)),1.75rem)] [@media(max-height:30rem)]:landscape:text-[0.9375rem] leading-[1.35] font-medium";
const CAP = `inline-flex min-h-13 items-center justify-center rounded-[calc(0.34*var(--hp))] px-[1.2em] py-[0.6em] text-[clamp(1.125rem,calc(0.78*var(--hp)),1.625rem)] [@media(max-height:30rem)]:landscape:min-h-10 [@media(max-height:30rem)]:landscape:px-[0.85em] [@media(max-height:30rem)]:landscape:text-[0.9375rem] leading-none font-semibold text-[#fff6ee] group-data-bare:bg-(--ink) ${RING}`;
const BLANK = "relative h-full shrink-0 px-[clamp(1.25rem,calc(1.3*var(--hp)),3.5rem)] pt-[calc(2.1*var(--hp))]";

/** La page d'un synthétiseur à câbler. Elle est le rack : on le longe, on tourne ses boutons, on déplace ses câbles. */
export function ModularSynth() {
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const sound = useRef<ReturnType<typeof engine> | null>(null);
  const hand = useRef<Hand | null>(null);
  const count = useRef(FIRST.length);
  const moved = useRef(false);
  const [on, setOn] = useState(false);
  const [values, setValues] = useState<Record<string, number>>(PATCHES[0]?.values ?? {});
  const [flags, setFlags] = useState<readonly boolean[]>(() => Array.from({ length: 8 }, (_, i) => i !== 3));
  const [cables, setCables] = useState<readonly Cable[]>(FIRST);
  const [pick, setPick] = useState("");
  const [news, setNews] = useState("");
  const { read } = useBeats(root);

  // Le rack glisse d'un pixel par pixel lu. En mouvement réduit, il passe d'une façade à la suivante, sans trajet.
  const slide = useCallback(() => {
    const [frame, row] = [main.current, track.current];
    if (!frame || !row) return 0;
    const travel = Math.max(0, row.offsetWidth - frame.clientWidth);
    let x = clamp(-frame.getBoundingClientRect().top, 0, travel);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || row.closest('[data-motion="reduce"]')) {
      const steps = [...row.children].map((el) => Math.min((el as HTMLElement).offsetLeft, travel));
      x = steps.reduce((best, one) => (Math.abs(one - x) < Math.abs(best - x) ? one : best), 0);
    }
    row.style.transform = `translate3d(${-x}px,0,0)`;
    return x;
  }, []);
  useEffect(() => {
    document.addEventListener("scroll", slide, { passive: true, capture: true });
    addEventListener("resize", slide);
    slide();
    return () => {
      document.removeEventListener("scroll", slide, { capture: true });
      removeEventListener("resize", slide);
    };
  }, [slide]);

  useEffect(() => {
    sound.current?.set(values, flags);
    sound.current?.patch(cables);
  }, [values, flags, cables, on]);
  useEffect(() => {
    // Un onglet caché ne joue pas tout seul.
    const rest = () => document.hidden && setOn(false);
    document.addEventListener("visibilitychange", rest);
    return () => {
      document.removeEventListener("visibilitychange", rest);
      sound.current?.close();
      sound.current = null;
    };
  }, []);
  useEffect(() => {
    if (!on) sound.current?.hush();
  }, [on]);
  const power = () => {
    if (!on) {
      sound.current ??= engine();
      sound.current.set(values, flags);
      sound.current.patch(cables);
      sound.current.play();
    }
    setOn(!on);
  };

  const status = useStudio(stage, { ...STUDIO, read }, build, { trackRef: track, soundRef: sound, handRef: hand, slide, values, flags, cables, on });

  const turn = (key: string, value: number) => setValues((all) => ({ ...all, [key]: value }));
  const label = (key: string) => {
    const one = SOCKETS.get(key);
    return one ? `${one.rack}, ${one.name}` : "";
  };
  const isOut = (key: string) => SOCKETS.get(key)?.out ?? false;
  /** Branche deux prises. Une prise ne porte qu'un câble : celui qui l'occupait tombe. */
  const plug = (id: number, a: string, b: string) => {
    const [from, to] = isOut(a) ? [a, b] : [b, a];
    setCables((all) => [...all.filter((one) => one.id !== id && one.from !== from && one.to !== to), { id, from, to }]);
    setNews(`${label(from)} est branchée sur ${label(to)}.`);
    if (on) sound.current?.clack();
  };
  const choose = (key: string) => {
    if (pick === "") return setPick(key);
    setPick("");
    if (pick === key) return;
    const held = cables.find((one) => one.from === pick || one.to === pick);
    if (isOut(pick) !== isOut(key)) plug(held?.id ?? count.current++, pick, key);
    else if (held) plug(held.id, held.from === pick ? held.to : held.from, key);
  };
  const point = (e: PointerEvent) => {
    const [row, one] = [track.current, hand.current];
    if (!row || !one) return;
    const box = row.getBoundingClientRect();
    const hp = row.offsetHeight / HIGH;
    Object.assign(one, { x: (e.clientX - box.left) / hp, y: (box.top - e.clientY) / hp });
  };
  const socket = (one: Socket, x: string | number) => {
    const cable = cables.find((line) => line.from === one.key || line.to === one.key);
    const other = cable ? (cable.from === one.key ? cable.to : cable.from) : "";
    return (
      <button
        key={one.key}
        type="button"
        data-socket={one.key}
        aria-pressed={pick === one.key}
        aria-label={`${label(one.key)}. ${other ? `Reliée à ${label(other)}` : "Libre"}.`}
        onClick={() => !moved.current && choose(one.key)}
        onKeyDown={(e) => {
          if ((e.key !== "Delete" && e.key !== "Backspace") || !cable) return;
          setCables((all) => all.filter((line) => line !== cable));
          setNews(`${label(one.key)} est débranchée.`);
        }}
        onPointerDown={(e) => {
          moved.current = false;
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const end = cable ? (cable.from === one.key ? 0 : 1) : one.out ? 1 : 0;
          hand.current = { id: cable?.id ?? count.current, end, fixed: other || one.key, x: 0, y: 0 };
          point(e);
        }}
        onPointerMove={(e) => {
          if (!hand.current) return;
          if (Math.hypot(e.movementX, e.movementY) > 0) moved.current = true;
          point(e);
        }}
        onPointerUp={(e) => {
          const held = hand.current;
          hand.current = null;
          if (!held || !moved.current) return;
          const near = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest<HTMLElement>("[data-socket]")).find(Boolean)?.dataset.socket ?? "";
          if (near === one.key) return;
          if (near && isOut(near) !== isOut(held.fixed)) {
            if (!cable) count.current++;
            plug(held.id, held.fixed, near);
          } else if (cable) {
            setCables((all) => all.filter((line) => line !== cable));
            setNews(`${label(one.key)} est débranchée.`);
          } else count.current++;
        }}
        onPointerCancel={() => (hand.current = null)}
        style={{ left: typeof x === "string" ? x : `calc(${x - 1.25} * var(--hp))`, top: `calc(${JACK_Y - 1.25} * var(--hp))`, width: "calc(2.5 * var(--hp))", height: "calc(2.5 * var(--hp))" }}
        className={`absolute cursor-grab touch-none rounded-full group-data-bare:border-2 active:cursor-grabbing aria-pressed:outline-3 aria-pressed:outline-offset-2 aria-pressed:outline-(--ink) ${RING}`}
      />
    );
  };
  const panel = (rack: Rack, children?: ReactNode) => (
    <RackPanel rack={rack} values={values} onTurn={turn} socket={socket}>
      {children}
    </RackPanel>
  );
  const load = (patch: Patch) => {
    setValues(patch.values);
    setCables(lay(patch));
    setPick("");
    setNews(`${patch.name}\u00a0: les câbles sont en place.`);
    if (!on) power();
  };
  const sheet = (i: number) => ({ width: `calc(${width(ROW[i] ?? SOURCE)})` });
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--rose) font-[Familjen_Grotesk_Variable,Familjen_Grotesk,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--rose)">
      <main
        ref={main}
        style={{ height: `calc(100lvh + ${TRAVEL})` }}
        className="relative"
        onFocus={(e) => {
          // Une touche atteinte au clavier peut être loin sur le rack : on y va.
          const box = e.target.getBoundingClientRect();
          const [flag, frame] = [mark.current, main.current];
          if (!flag || !frame || !e.target.matches(":focus-visible") || (box.left > 24 && box.right < innerWidth - 24)) return;
          const goal = Math.max(0, -frame.getBoundingClientRect().top + box.left + box.width / 2 - innerWidth / 2);
          // Deux passes : la seconde rattrape la marge que le site garde peut-être sous son en-tête.
          for (const more of [() => 0, () => flag.getBoundingClientRect().top]) {
            flag.style.top = `${goal + more()}px`;
            flag.scrollIntoView({ block: "start", behavior: "instant" });
          }
        }}
      >
        <span ref={mark} aria-hidden="true" className="absolute left-0 h-svh w-px" />
        {STOPS.map((slot, i) => <span key={slot} id={i === STOPS.length - 1 ? "order" : undefined} data-beat aria-hidden="true" style={{ top: `min(${reach(slot)}, ${TRAVEL})` }} className="absolute left-0 h-svh w-px" />)}
        <div
          data-bare={status === "ready" ? undefined : ""}
          // Un geste vers le côté longe aussi le rack, au doigt comme au pavé tactile.
          onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && scrollBy(0, e.deltaX)}
          onPointerMove={(e) => e.pointerType === "touch" && !(e.target as Element).closest("[role=slider], [data-socket]") && scrollBy(0, -1.6 * e.movementX)}
          className="group sticky top-0 h-lvh touch-pan-y overflow-clip select-none"
        >
          <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
          <header className="absolute inset-x-0 top-0 z-10 flex h-12 items-center justify-between gap-4 px-5 text-(--rose) group-data-bare:bg-(--case) sm:px-8">
            <a href="#toron" className="rounded-sm text-[1.5rem] leading-none font-bold tracking-[-0.04em] outline-offset-4 outline-(--rose) focus-visible:outline-2">Toron</a>
            <nav className="flex items-center gap-[clamp(0.875rem,4vw,1.25rem)] text-[clamp(0.9375rem,4.2vw,1.0625rem)] font-semibold whitespace-nowrap sm:gap-8">
              <button type="button" onClick={power} aria-pressed={on} className="min-h-11 rounded-sm outline-offset-2 outline-(--rose) transition-colors duration-150 hover:text-[#fff6ee] focus-visible:outline-2">{on ? "Couper le son" : "Mettre le son"}</button>
              <a href="#order" className="flex min-h-11 items-center rounded-sm outline-offset-2 outline-(--rose) transition-colors duration-150 hover:text-[#fff6ee] focus-visible:outline-2">Commander</a>
            </nav>
          </header>
          <div ref={track} id="toron" className="absolute top-18 left-0 flex h-[calc(25.3*var(--hp))] w-max px-[calc(1.5*var(--hp))]">
            <section style={sheet(0)} className={BLANK}>
              <h1 className="text-[clamp(2.75rem,min(4.8*var(--hp),19vw),11rem)] [@media(max-height:30rem)]:landscape:text-[1.875rem] leading-[0.86] font-bold tracking-[-0.055em]">Le son suit le câble</h1>
              <p className={TEXT}>Toron est un synthétiseur à câbler&nbsp;: sept modules, seize prises, et rien d’interdit. Allumez, puis tirez le câble jaune jusqu’à la prise Note.</p>
              <p className="mt-[calc(1*var(--hp))]">
                <button type="button" data-cap="" data-lamp="" aria-pressed={on} onClick={power} className={`${CAP} transition-colors duration-150 aria-pressed:text-(--ink) group-data-bare:aria-pressed:bg-(--lamp)`}>{on ? "Éteindre" : "Allumer"}</button>
              </p>
              {socket(REST, `calc(100% - 4.45 * var(--hp))`)}
            </section>
            {panel(SOURCE)}
            {panel(STEPS, STEPS.dials.slice(0, 8).map(({ x, y, name }, i) => (
              <button key={name} type="button" aria-pressed={flags[i]} aria-label={`${name}, ${flags[i] ? "joué" : "silence"}`} onClick={() => setFlags((all) => all.map((flag, n) => (n === i ? !flag : flag)))} style={place(x, y + 2.55, 1.9)} className={`absolute rounded-[calc(0.3*var(--hp))] group-data-bare:border-2 group-data-bare:aria-pressed:bg-(--lamp) ${RING}`} />
            )))}
            <section style={sheet(3)} className={BLANK}>
              <h2 className={TITLE}>Huit notes, et ça tourne</h2>
              <p className={TEXT}>Chaque bouton de la suite choisit une note, toujours juste. Touchez un voyant pour y mettre un silence, puis réglez le pas avec Tempo.</p>
            </section>
            {panel(FILTER)}
            {panel(SWELL)}
            <section style={sheet(6)} className={BLANK}>
              <h2 className={TITLE}>Une vague ouvre le filtre</h2>
              <p className={TEXT}>La houle monte et descend toute seule. Branchée sur la coupure, elle fait respirer le son. Débranchez-la, et c’est votre main qui prend sa place.</p>
            </section>
            {panel(GATE)}
            {panel(ECHO)}
            <section style={sheet(9)} className={BLANK}>
              <h2 className={TITLE}>Trois points de départ</h2>
              <p className={TEXT}>Les câbles se déplacent sous vos yeux. Gardez ce qui vous plaît, changez le reste.</p>
              <div className="mt-[calc(0.9*var(--hp))] flex max-w-[34rem] flex-wrap gap-3 [@media(max-height:30rem)]:landscape:gap-2">
                {PATCHES.map((patch) => <button key={patch.name} type="button" data-cap="" onClick={() => load(patch)} className={CAP}>{patch.name}</button>)}
              </div>
            </section>
            {panel(OUTPUT)}
            <section style={sheet(11)} className={BLANK}>
              <h2 className={TITLE}>Douze câbles dans la boîte</h2>
              <p className={TEXT}>Toron arrive monté et réglé à l’oreille. Il tient dans tout coffret au format 3U, et se répare avec un tournevis.</p>
              <p className="mt-[calc(0.9*var(--hp))]">
                <a href="mailto:atelier@toron.example" data-cap="" className={CAP}>Commander le mien</a>
              </p>
            </section>
          </div>
          <p role="status" className="absolute inset-x-0 top-[calc(100svh-2.5rem)] z-10 flex h-10 items-center px-5 text-[1.0625rem] font-medium text-(--rose) sm:px-8">{pick ? `${label(pick)}\u00a0: choisissez l’autre prise.` : news}</p>
        </div>
      </main>
      <footer className="relative bg-(--case) px-5 py-8 text-[1rem] leading-normal font-medium text-(--rose) sm:px-8">Page de démonstration. Toron et ses modules sont inventés. Le son, lui, est calculé en direct par votre navigateur.</footer>
    </div>
  );
}
