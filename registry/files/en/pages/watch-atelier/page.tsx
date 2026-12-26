"use client";

import "@fontsource-variable/bodoni-moda/opsz.css";
import { useRef, useState, type CSSProperties } from "react";
import type { Group, Mesh, MeshPhysicalMaterial, Object3D } from "three";
import { along, between, isLying, ramp, stepBack, useBeats } from "@/lib/sillage/pages/beats";
import { dice, flatUv, lathed, outline, painted, slab, turned } from "@/lib/sillage/pages/forms";
import { reframe, useStudio, type Shot, type Stage, type StudioOptions, type Three } from "@/lib/sillage/pages/studio";

const PALETTE = { "--mat": "#0f3d2e", "--deep": "#092a1f", "--paper": "#e6ecdf", "--soft": "#a9bfae", "--brass": "#d9b36a", "--ruby": "#e0466a" } as CSSProperties;

const LIGHTS: StudioOptions = {
  lens: 24,
  exposure: 1.05,
  tone: "filmic",
  walls: "#16382c",
  lamps: [
    { size: [9, 3], at: [-3, 6, 5], power: 9, soft: 0.7, tint: "#fff3df" },
    { size: [1.4, 9], at: [7, 1, 2], power: 7, soft: 0.6 },
    { size: [1.2, 8], at: [-7, -1, 1], power: 5, soft: 0.8, tint: "#d8ebff" },
    { size: [12, 5], at: [1, -8, 3], power: 1.6, soft: 1, tint: "#9fd0b6" },
    { size: [15, 11], at: [-2, 1, 11], power: 0.75, soft: 1, tint: "#fffaf0" },
  ],
};

/** The gear train, seen from the back: place of each wheel, number of teeth of its wheel and of its pinion. */
const TRAIN = {
  barrel: { at: [0.133, 0.497], teeth: 84, radius: 0.441 },
  center: { at: [0, 0], teeth: 80, leaves: 14, radius: 0.34 },
  third: { at: [0.26, -0.281], teeth: 75, leaves: 10, radius: 0.3 },
  fourth: { at: [0, -0.5], teeth: 80, leaves: 10, radius: 0.288 },
  escape: { at: [-0.31, -0.443], teeth: 15, leaves: 8, radius: 0.155 },
  pallet: { at: [-0.462, -0.302] },
  balance: { at: [-0.63, -0.146] },
} as const;
const [TURN, BEAT] = [Math.PI * 2, 1 / 5];

/** A gear: ogival teeth, as in watchmaking, and arms cut out of the rim. */
function gear(THREE: Three, teeth: number, radius: number, arms: number) {
  const unit = radius / teeth;
  const points: [number, number][] = [];
  for (let i = 0; i < teeth; i++)
    for (const [turn, out] of [[-0.5, -2.6], [-0.27, -2.4], [-0.23, 0], [-0.13, 1.7], [0, 2.5], [0.13, 1.7], [0.23, 0], [0.27, -2.4]] as const) {
      const angle = ((i + turn) / teeth) * TURN;
      points.push([Math.cos(angle) * (radius + out * unit), Math.sin(angle) * (radius + out * unit)]);
    }
  const shape = outline(THREE, points);
  const [inner, outer] = [radius * 0.24, radius * 0.82];
  for (let i = 0; i < arms; i++) {
    const [from, to] = [(i / arms) * TURN, ((i + 1) / arms) * TURN];
    const [a, b] = [0.034 * (radius / outer) * 0.9, 0.034 * (radius / inner) * 0.62];
    const hole = new THREE.Path();
    hole.absarc(0, 0, outer, from + a, to - a, false);
    hole.absarc(0, 0, inner, to - b, from + b, true);
    shape.holes.push(hole);
  }
  return shape;
}

/** A bridge: discs joined by tapering arms. The parts overlap at the same height and become one. */
function bridge(THREE: Three, stops: readonly (readonly [number, number, number])[], depth: number) {
  const group = new THREE.Group();
  const add = (shape: ReturnType<typeof outline>) => group.add(new THREE.Mesh(flatUv(slab(THREE, shape, depth, 0.012, 48), 1)));
  stops.forEach(([x, y, r], i) => {
    const disc = new THREE.Shape();
    disc.absarc(x, y, r, 0, TURN, false);
    add(disc);
    const next = stops[i + 1];
    if (!next) return;
    const [nx, ny, nr] = next;
    const [angle, far] = [Math.atan2(ny - y, nx - x), Math.hypot(nx - x, ny - y)];
    const lean = Math.acos((r - nr) / far);
    const on = (cx: number, cy: number, radius: number, a: number): [number, number] => [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
    add(outline(THREE, [on(x, y, r, angle + lean), on(x, y, r, angle - lean), on(nx, ny, nr, angle - lean), on(nx, ny, nr, angle + lean)]));
  });
  return group;
}

/** The dial: minute track, markers, small seconds. Painted once, at the right size. */
function dialFace(THREE: Three) {
  const size = 1536;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const c = size / 2;
  const random = dice(7);
  pen.fillStyle = "#dfe3dc";
  pen.fillRect(0, 0, size, size);
  // The grained finish: a scatter of light and dark dots, too fine to see, enough to break up the reflection.
  for (let i = 0; i < 90000; i++) {
    pen.fillStyle = random() > 0.5 ? "rgb(255 255 255 / 0.22)" : "rgb(60 74 66 / 0.1)";
    pen.fillRect(random() * size, random() * size, 1.6, 1.6);
  }
  const track = (x: number, y: number, r: number, count: number, long: number, short: number, every: number) => {
    pen.strokeStyle = "#17261f";
    for (let i = 0; i < count; i++) {
      const [angle, strong] = [(i / count) * TURN, i % every === 0];
      pen.lineWidth = strong ? 5 : 2.2;
      pen.beginPath();
      pen.moveTo(x + Math.sin(angle) * r, y - Math.cos(angle) * r);
      pen.lineTo(x + Math.sin(angle) * (r - (strong ? long : short)), y - Math.cos(angle) * (r - (strong ? long : short)));
      pen.stroke();
    }
    pen.lineWidth = 2.2;
    pen.beginPath();
    pen.arc(x, y, r, 0, TURN);
    pen.stroke();
  };
  track(c, c, c * 0.93, 60, 34, 26, 5);
  pen.fillStyle = "#d2d7cf";
  pen.beginPath();
  pen.arc(c, c * 1.5, c * 0.27, 0, TURN);
  pen.fill();
  track(c, c * 1.5, c * 0.255, 60, 22, 13, 5);
  pen.fillStyle = "#17261f";
  pen.textAlign = "center";
  pen.font = `600 ${size * 0.034}px "Bodoni Moda Variable", Didot, serif`;
  pen.fillText("Ondevel", c, c * 0.62);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

interface Input {
  slow: boolean;
  lamp: number;
}

async function atelier({ THREE, scene, camera }: Stage) {
  await document.fonts.load('600 40px "Bodoni Moda Variable"').catch(() => []);
  const turns = lathed(THREE);
  // Geneva stripes: bands hollowed into arcs. Light slides from one edge of each to the other as you move.
  const stripes = painted(THREE, 512, (u, v) => {
    const t = (u * 9 + v * 2) % 1;
    const fine = Math.sin((v + t * t * 0.02) * 900) * 0.03;
    return [0.5 + (t - 0.5) * 0.34, 0.5 + fine, 0.98];
  });
  // Perlage: overlapping circles, each one brushed around its center.
  const pearls = painted(THREE, 512, (u, v) => {
    const [x, y] = [u * 24, v * 24];
    let best = [0, 0, -1];
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const [cx, cy] = [Math.floor(x) + i + 0.5, Math.floor(y) + j + 0.5];
        const [dx, dy] = [x - cx, y - cy];
        const order = ((cx + 24) % 24) + ((cy + 24) % 24) * 64;
        if (Math.hypot(dx, dy) < 0.74 && order > (best[2] ?? 0)) best = [dx, dy, order];
      }
    const [dx = 0, dy = 0] = best;
    const far = Math.hypot(dx, dy) || 1;
    return [0.5 - (dy / far) * 0.5, 0.5 + (dx / far) * 0.5, 0.55 + far * 0.45];
  });
  const metal = (color: string, roughness: number, more: Partial<MeshPhysicalMaterial> = {}) =>
    new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more } as object);
  const steel = metal("#c3c8c9", 0.16);
  const rhodium = metal("#cdd1d0", 0.27, { normalMap: stripes, normalScale: new THREE.Vector2(0.9, 0.9) });
  const base = metal("#aeb4b0", 0.36, { anisotropy: 0.85, anisotropyMap: pearls });
  const brass = metal("#d8a95a", 0.3, { anisotropy: 0.75, anisotropyMap: turns });
  const polished = metal("#e3b767", 0.12);
  const blued = metal("#1d3f9c", 0.16);
  const ruby = new THREE.MeshPhysicalMaterial({ color: "#c0143c", roughness: 0.06, clearcoat: 1, emissive: "#5c0016", emissiveIntensity: 0.7, specularIntensity: 1 });

  const watch = new THREE.Group();
  scene.add(watch);
  /** One level of the watch: `z` its place, `lift` how far it moves away when the watch opens. */
  const floors: { group: Group; z: number; lift: number }[] = [];
  const floor = (z: number, lift: number) => {
    const group = new THREE.Group();
    watch.add(group);
    floors.push({ group, z, lift });
    return group;
  };
  const put = (parent: Object3D, geometry: Mesh["geometry"], material: Mesh["material"], x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const jewel = turned(THREE, [[0.008, 0.004], [0.022, 0.014], [0.036, 0.016], [0.04, 0.01], [0.04, -0.012], [0.008, -0.012], [0.008, 0.004]], 40);
  const chaton = turned(THREE, [[0.04, 0.002], [0.052, 0.008], [0.056, 0.002], [0.056, -0.012]], 40);
  const head = turned(THREE, [[0, 0.02], [0.026, 0.02], [0.031, 0.015], [0.031, -0.004]], 32);
  const slot = new THREE.BoxGeometry(0.066, 0.009, 0.012);
  const dark = metal("#0b1230", 0.5);
  const stone = (parent: Object3D, x: number, y: number, z: number) => {
    put(parent, jewel, ruby, x, y, z);
    put(parent, chaton, polished, x, y, z);
  };
  const screw = (parent: Object3D, x: number, y: number, z: number, turn: number) => {
    put(parent, head, blued, x, y, z);
    put(parent, slot, dark, x, y, z + 0.0165).rotation.z = turn;
  };

  // --- Dial side. The front of the watch faces positive z.
  const face = floor(0.05, 0.62);
  put(face, flatUv(turned(THREE, [[0, 0.02], [0.985, 0.02], [1, 0.012], [1, -0.01]], 128), 2), new THREE.MeshPhysicalMaterial({ map: dialFace(THREE), roughness: 0.5, metalness: 0.2, clearcoat: 0.12, clearcoatRoughness: 0.4 }));
  const baton = new THREE.Shape();
  baton.moveTo(-0.014, 0).lineTo(0.014, 0).lineTo(0.02, 0.15).lineTo(0, 0.17).lineTo(-0.02, 0.15).closePath();
  const index = slab(THREE, baton, 0.03, 0.008);
  for (let i = 0; i < 12; i++) {
    if (i === 6) continue;
    const mark = put(face, index, steel, Math.sin((i / 12) * TURN) * 0.68, Math.cos((i / 12) * TURN) * 0.68, 0.018);
    mark.rotation.z = -(i / 12) * TURN;
  }
  const hands = floor(0.1, 0.86);
  const leaf = (length: number, width: number, tail: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.012, -tail).bezierCurveTo(-width, length * 0.2, -width, length * 0.55, 0, length).bezierCurveTo(width, length * 0.55, width, length * 0.2, 0.012, -tail);
    return slab(THREE, shape, 0.014, 0.004, 40);
  };
  const hour = put(hands, leaf(0.56, 0.055, 0.1), blued, 0, 0, 0);
  const minute = put(hands, leaf(0.86, 0.042, 0.12), blued, 0, 0, 0.022);
  const second = put(hands, leaf(0.22, 0.009, 0.08), blued, 0, -0.5, -0.02);
  put(hands, turned(THREE, [[0, 0.05], [0.026, 0.05], [0.034, 0.042], [0.034, 0]], 40), polished);
  put(hands, turned(THREE, [[0, 0.02], [0.012, 0.02], [0.016, 0.014], [0.016, -0.02]], 32), polished, 0, -0.5, -0.02);

  // --- The main plate and the gear train, seen from the back: everything is flipped at once.
  const back = (z: number, lift: number) => {
    const group = floor(z, lift);
    group.rotation.y = Math.PI;
    return group;
  };
  const plate = back(-0.02, 0.2);
  put(plate, flatUv(turned(THREE, [[0, 0.03], [0.97, 0.03], [0.99, 0.018], [0.99, -0.03], [0, -0.03]], 128), 1), base);
  const wheels = back(-0.07, -0.12);
  const wheel = (teeth: number, radius: number, arms: number, z: number, [x, y]: readonly [number, number], leaves = 0, pinion = 0) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    put(group, flatUv(slab(THREE, gear(THREE, teeth, radius, arms), 0.024, 0.004, 12), radius * 2), brass);
    if (leaves) put(group, slab(THREE, gear(THREE, leaves, pinion, 0), 0.07, 0.004), steel, 0, 0, -0.035);
    put(group, turned(THREE, [[0, 0.03], [0.03, 0.03], [0.036, 0.024], [0.036, 0]], 32), polished);
    put(group, new THREE.CylinderGeometry(0.009, 0.011, 0.12, 16).rotateX(Math.PI / 2), steel, 0, 0, 0.03);
    wheels.add(group);
    return group;
  };
  const barrel = wheel(TRAIN.barrel.teeth, TRAIN.barrel.radius, 0, 0, TRAIN.barrel.at);
  put(barrel, flatUv(turned(THREE, [[0, 0.075], [0.33, 0.075], [0.345, 0.062], [0.345, 0]], 96), 0.7), brass);
  const center = wheel(TRAIN.center.teeth, TRAIN.center.radius, 5, 0.05, TRAIN.center.at, TRAIN.center.leaves, 0.0735);
  const third = wheel(TRAIN.third.teeth, TRAIN.third.radius, 5, 0.085, TRAIN.third.at, TRAIN.third.leaves, 0.0425);
  const fourth = wheel(TRAIN.fourth.teeth, TRAIN.fourth.radius, 4, 0.03, TRAIN.fourth.at, TRAIN.fourth.leaves, 0.04);

  // --- The escapement: fifteen club teeth, a pallet fork, two ruby pallets.
  const escapement = back(-0.1, -0.3);
  const club: [number, number][] = [];
  for (let i = 0; i < 15; i++)
    for (const [turn, r] of [[0, 0.112], [0.42, 0.115], [0.66, 0.148], [0.6, 0.156], [0.82, 0.163], [0.86, 0.152], [0.94, 0.12]] as const) club.push([Math.cos(((i + turn) / 15) * TURN) * r, Math.sin(((i + turn) / 15) * TURN) * r]);
  const clubs = outline(THREE, club);
  for (let i = 0; i < 4; i++) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.092, (i / 4) * TURN + 0.14, ((i + 1) / 4) * TURN - 0.14, false).absarc(0, 0, 0.04, ((i + 1) / 4) * TURN - 0.34, (i / 4) * TURN + 0.34, true);
    clubs.holes.push(hole);
  }
  const escape = new THREE.Group();
  escape.position.set(...TRAIN.escape.at, 0);
  put(escape, slab(THREE, clubs, 0.022, 0.003), steel);
  put(escape, slab(THREE, gear(THREE, 8, 0.0288, 0), 0.08, 0.003), steel, 0, 0, -0.06);
  escapement.add(escape);
  const lever = new THREE.Group();
  lever.position.set(...TRAIN.pallet.at, 0.004);
  const toBalance = Math.atan2(TRAIN.balance.at[1] - TRAIN.pallet.at[1], TRAIN.balance.at[0] - TRAIN.pallet.at[0]);
  const anchor = new THREE.Shape();
  anchor.moveTo(-0.02, 0.026).lineTo(0.13, 0.012).lineTo(0.165, 0.034).lineTo(0.17, 0.014).lineTo(0.152, 0).lineTo(0.17, -0.014).lineTo(0.165, -0.034).lineTo(0.13, -0.012).lineTo(-0.02, -0.026);
  anchor.bezierCurveTo(-0.05, -0.05, -0.05, -0.09, -0.1, -0.128).lineTo(-0.128, -0.112).bezierCurveTo(-0.08, -0.06, -0.09, 0.06, -0.128, 0.112).lineTo(-0.1, 0.128).bezierCurveTo(-0.05, 0.09, -0.05, 0.05, -0.02, 0.026);
  const fork = new THREE.Group();
  fork.rotation.z = toBalance;
  put(fork, slab(THREE, anchor, 0.024, 0.003), steel);
  for (const side of [-1, 1]) put(fork, new THREE.BoxGeometry(0.052, 0.02, 0.026), ruby, -0.133, side * 0.116, 0.012).rotation.z = side * 0.5;
  put(fork, new THREE.CylinderGeometry(0.014, 0.014, 0.08, 20).rotateX(Math.PI / 2), polished, 0, 0, 0.02);
  lever.add(fork);
  escapement.add(lever);

  // --- The balance, its gold screws, and its breathing hairspring.
  const heart = back(-0.18, -0.62);
  const balance = new THREE.Group();
  balance.position.set(...TRAIN.balance.at, 0);
  const rim = new THREE.Shape().absarc(0, 0, 0.3, 0, TURN, false);
  for (let i = 0; i < 3; i++) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.262, (i / 3) * TURN + 0.07, ((i + 1) / 3) * TURN - 0.07, false).absarc(0, 0, 0.05, ((i + 1) / 3) * TURN - 0.36, (i / 3) * TURN + 0.36, true);
    rim.holes.push(hole);
  }
  put(balance, flatUv(slab(THREE, rim, 0.034, 0.006, 96), 0.6), brass);
  const weight = turned(THREE, [[0, 0.03], [0.012, 0.03], [0.016, 0.025], [0.016, 0]], 20).rotateY(Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) / 12) * TURN;
    put(balance, weight, polished, Math.cos(angle) * 0.298, Math.sin(angle) * 0.298, 0.017).rotation.z = angle;
  }
  put(balance, new THREE.CylinderGeometry(0.02, 0.02, 0.1, 24).rotateX(Math.PI / 2), polished, 0, 0, 0.03);
  heart.add(balance);
  const COILS = 420;
  const coil = new THREE.BufferGeometry();
  const ribbon = new Float32Array(COILS * 6);
  coil.setAttribute("position", new THREE.BufferAttribute(ribbon, 3));
  coil.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(COILS * 6), 3));
  coil.setIndex(Array.from({ length: COILS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const spring = put(heart, coil, metal("#2b55c4", 0.2, { side: THREE.DoubleSide }), ...TRAIN.balance.at, 0.05);
  spring.frustumCulled = false;
  const breathe = (angle: number) => {
    const normal = coil.getAttribute("normal");
    for (let i = 0; i < COILS; i++) {
      const t = i / (COILS - 1);
      const [a, r] = [t * TURN * 9 + angle * (1 - t), 0.026 + 0.13 * t + Math.sin(t * Math.PI) * angle * 0.0035];
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      ribbon.set([x, y, 0, x, y, 0.018], i * 6);
      normal.setXYZ(i * 2, Math.cos(a), Math.sin(a), 0);
      normal.setXYZ(i * 2 + 1, Math.cos(a), Math.sin(a), 0);
    }
    coil.getAttribute("position").needsUpdate = normal.needsUpdate = true;
  };

  // --- The bridges, above everything, with their rubies and their blued screws.
  const bridges = back(-0.2, -0.86);
  const cover = (stops: readonly (readonly [number, number, number])[], parent: Object3D, z: number, depth: number) => {
    const group = bridge(THREE, stops, depth);
    group.position.z = z;
    group.traverse((node) => Object.assign(node, { material: rhodium, castShadow: true, receiveShadow: true }));
    parent.add(group);
  };
  cover([[0.72, 0.5, 0.1], [0.133, 0.497, 0.2], [-0.46, 0.66, 0.1]], bridges, 0, 0.055);
  cover([[-0.17, 0.2, 0.075], [0, 0, 0.12], [0.26, -0.281, 0.1], [0.62, -0.5, 0.09]], bridges, 0, 0.055);
  cover([[0.3, -0.78, 0.09], [0, -0.5, 0.095], [-0.31, -0.443, 0.085], [-0.42, -0.72, 0.085]], bridges, 0, 0.055);
  for (const { at } of [TRAIN.barrel, TRAIN.center, TRAIN.third, TRAIN.fourth, TRAIN.escape]) stone(bridges, at[0], at[1], 0.052);
  for (const [x, y, turn] of [[0.72, 0.5, 0.4], [-0.46, 0.66, 1.2], [-0.17, 0.2, 2.1], [0.62, -0.5, 0.9], [0.3, -0.78, 2.6], [-0.42, -0.72, 0.1]] as const) screw(bridges, x, y, 0.055, turn);
  const cock = back(-0.29, -1.12);
  cover([[-0.86, 0.3, 0.09], [-0.63, -0.146, 0.1]], cock, 0, 0.05);
  stone(cock, -0.63, -0.146, 0.048);
  screw(cock, -0.86, 0.3, 0.05, 0.7);

  // --- The case: a turned middle, lugs, a crown, two crystals.
  const shell = floor(0, 0);
  put(shell, turned(THREE, [[1.02, 0.17], [1.06, 0.2], [1.13, 0.17], [1.19, 0.09], [1.21, 0], [1.21, -0.2], [1.17, -0.31], [1.06, -0.35], [1.03, -0.34], [1.02, 0.17]], 160), steel);
  const horn = new THREE.Shape();
  horn.moveTo(-0.11, 0).lineTo(0.11, 0).lineTo(0.1, 0.3).bezierCurveTo(0.1, 0.44, -0.08, 0.44, -0.1, 0.3).closePath();
  for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) {
    const lug = put(shell, slab(THREE, horn, 0.2, 0.03), steel, x * 0.62, y * 0.98, -0.2);
    lug.rotation.z = y > 0 ? -x * 0.1 : Math.PI + x * 0.1;
  }
  const crown = put(shell, turned(THREE, Array.from({ length: 8 }, (_, i) => [[0.09, 0.02], [0.11, 0.04], [0.11, 0.16], [0.09, 0.18], [0, 0.185]][i] ?? [0, 0.185]) as [number, number][], 48).rotateY(Math.PI / 2), polished, 1.19, 0, -0.08);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const dome = floor(0.16, 1.1);
  const lens = put(dome, turned(THREE, Array.from({ length: 13 }, (_, i) => [1.03 * Math.sin((i / 12) * 0.5) / Math.sin(0.5), 0.09 * (Math.cos((i / 12) * (Math.PI / 2)))] as [number, number]), 96), glass);
  lens.castShadow = lens.receiveShadow = false;
  /** The glass fades when the watch opens: otherwise only its reflection would show. */
  const clear = (open: number) => {
    dome.visible = open < 0.02;
  };

  // --- The raking light, and the shadow on the bench mat.
  const sun = new THREE.DirectionalLight("#fff1da", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 14 });
  scene.add(sun, sun.target);
  // On the mat, a plain gradient: the lamp is large, a shadow cast from afar has no edge.
  const blur = painted(THREE, 128, (u, v) => {
    const far = Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2);
    const value = (1 - far * far) ** 2;
    return [value, value, value];
  });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ color: "#02110b", alphaMap: blur, transparent: true, opacity: 0.85, depthWrite: false }));
  shade.position.set(0.5, -0.6, -1.6);
  scene.add(shade);

  /** The angle of a wheel, from the one that drives it: the tooth of one always falls into the gap of the other. */
  const driven = (from: { at: readonly [number, number] }, to: { at: readonly [number, number] }, za: number, zb: number, angle: number) => {
    const way = Math.atan2(to.at[1] - from.at[1], to.at[0] - from.at[0]);
    return (way * (za + zb) + Math.PI * (zb - 1) - za * angle) / zb;
  };
  let clock = -1;
  const now = () => {
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
  };
  return ({ width, height, at, pointer, delta, aspect, still }: Shot, { slow, lamp }: Input) => {
    // At real speed, the time of the device. In slow motion, the same mechanism twenty times slower.
    clock = slow && clock >= 0 && !still ? clock + delta / 20 : now();
    const beat = Math.floor(clock / BEAT);
    const inside = clock / BEAT - beat;
    const steps = beat + ramp(0, slow ? 0.12 : 0.3, inside);
    const seconds = steps * BEAT;
    const angle = -(seconds / 3600) * TURN;
    const spin3 = driven(TRAIN.center, TRAIN.third, TRAIN.center.teeth, TRAIN.third.leaves, angle);
    const spin4 = driven(TRAIN.third, TRAIN.fourth, TRAIN.third.teeth, TRAIN.fourth.leaves, spin3);
    const spin5 = driven(TRAIN.fourth, TRAIN.escape, TRAIN.fourth.teeth, TRAIN.escape.leaves, spin4);
    barrel.rotation.z = -angle / 6;
    center.rotation.z = angle;
    third.rotation.z = spin3;
    fourth.rotation.z = spin4;
    escape.rotation.z = spin5;
    // The balance crosses the middle on every beat: it is what frees the pallet fork.
    const swing = Math.sin((clock / BEAT) * Math.PI) * 2.3;
    balance.rotation.z = swing;
    breathe(still ? 0 : swing);
    lever.rotation.z = (beat % 2 === 0 ? 1 : -1) * (0.17 - 0.34 * ramp(0.86, 1, inside));
    hour.rotation.z = -(seconds / 43200) * TURN;
    minute.rotation.z = -(seconds / 3600) * TURN;
    second.rotation.z = -(seconds / 60) * TURN;
    crown.rotation.x = 0;

    // Six shots: the dial, the back, the exploded view, the escapement, the finishing, the way out.
    const open = between([0, 0, 1, 0.16, 0, 0], at);
    for (const { group, z, lift } of floors) group.position.z = z + lift * open;
    clear(open);
    watch.rotation.set(between([-0.5, -0.28, -0.5, -0.32, -0.62, -0.72], at) - pointer.y * 0.05, between([-0.42, Math.PI + 0.3, Math.PI - 0.72, Math.PI + 0.16, Math.PI - 0.24, TURN + 0.34], at) + pointer.x * 0.07, between([0.16, 0.1, -0.12, 0.3, -0.35, -0.14], at));
    watch.position.set(...along([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0.62, 0.34, 0], [0.42, -0.12, 0], [0, 0, 0]], at));
    const tall = aspect < 1;
    camera.position.set(0, 0, between([6.1, 6.6, 8.6, 3.3, 3.4, 8], at) * (tall ? 1.12 : stepBack(aspect, isLying(width, height))));
    reframe(camera, tall ? 0 : between([0.25, 0.24, 0.25, 0.23, 0.265, 0.24], at), tall ? between([0.16, 0.16, 0.18, 0.2, 0.18, 0.2], at) : 0);
    const side = between([-0.5, -0.4, -0.3, -0.5, lamp, -0.6], at);
    sun.position.set(side * 5 + pointer.x, 3.4 + pointer.y, 4.2);
    scene.environmentRotation.set(0, 0, between([0, 0.2, 0.3, 0.5, 0.5 + lamp * 0.9, 0.1], at));
    return true;
  };
}

/** A tick: two very short knocks, the impulse then the stop. */
function useTick() {
  const audio = useRef<{ context: AudioContext; timer: number } | null>(null);
  const [heard, setHeard] = useState(false);
  const toggle = () => {
    if (audio.current) {
      clearInterval(audio.current.timer);
      void audio.current.context.close();
      audio.current = null;
      return setHeard(false);
    }
    const context = new AudioContext();
    const noise = context.createBuffer(1, 1200, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / 90);
    let next = context.currentTime + 0.05;
    const plan = () => {
      for (; next < context.currentTime + 0.3; next += BEAT)
        for (const [late, gain, tone] of [[0, 0.5, 5200], [0.012, 0.9, 3400]] as const) {
          const source = context.createBufferSource();
          const band = new BiquadFilterNode(context, { type: "bandpass", frequency: tone, Q: 2.4 });
          source.buffer = noise;
          source.connect(band).connect(new GainNode(context, { gain })).connect(context.destination);
          source.start(next + late);
        }
    };
    audio.current = { context, timer: window.setInterval(plan, 100) };
    setHeard(true);
  };
  return { heard, toggle };
}

const GEARS = [
  ["Center wheel", "80 teeth", "1 turn per hour"],
  ["Third wheel", "75 teeth", "8 turns per hour"],
  ["Seconds wheel", "80 teeth", "1 turn per minute"],
  ["Escape wheel", "15 teeth", "10 turns per minute"],
];
const SPECS = [
  ["Caliber", "Hand-wound, 31 mm"],
  ["Frequency", "18,000 vibrations per hour"],
  ["Jewels", "17"],
  ["Case", "Steel, 38.5 mm"],
  ["Lead time", "Fourteen months"],
];

const BUTTON = "inline-flex min-h-12 items-center rounded-full border border-current px-6 text-[1.0625rem] transition-colors duration-200 hover:bg-(--paper) hover:text-(--deep) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--brass)";
const TITLE = "lg:max-w-[8em] text-[clamp(2.5rem,5.4vw,5.25rem)] leading-[0.98] font-medium tracking-[-0.03em]";
const TEXT = "mt-6 max-w-[34rem] lg:max-w-[min(34rem,38vw)] text-[1.0625rem] leading-[1.6] text-(--soft) sm:text-[1.125rem]";

/** The page of a watchmaking workshop. The mechanism beats to the time of the device, with the real ratios of its wheels. */
export function WatchAtelier() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [slow, setSlow] = useState(false);
  const [lamp, setLamp] = useState(0.25);
  const { step, read } = useBeats(root);
  const status = useStudio(stage, { ...LIGHTS, read }, atelier, { slow: slow && step === 3, lamp });
  const { heard, toggle } = useTick();
  // On a phone, the text arrives on a veil that rises with it: the watch stays whole above.
  const section = "relative flex min-h-svh flex-col justify-end px-6 pt-[62svh] pb-14 max-lg:landscape:w-[52%] max-lg:landscape:justify-center max-lg:landscape:pt-20 max-lg:landscape:pr-0 max-lg:landscape:pb-10 max-lg:portrait:bg-[linear-gradient(to_top,transparent,var(--deep)_6rem,var(--deep)_calc(100%_-_67svh),transparent_calc(100%_-_46svh))] sm:px-10 sm:pb-20 lg:w-[54%] lg:justify-center lg:py-0 xl:px-20";
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--mat) font-[Bodoni_Moda_Variable,Bodoni_Moda,Didot,serif] text-(--paper) text-balance antialiased selection:bg-(--brass) selection:text-(--deep)">
      {/* The stage stops with the last section: the footer does not push the text up over it. */}
      <div>
        <div className="sticky top-0 h-lvh overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_68%_38%,#1c6048_0%,var(--mat)_52%,var(--deep)_100%)]" />
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-1000 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <header className="absolute inset-x-0 top-0 z-10 flex items-baseline justify-between px-6 py-6 sm:px-10 xl:px-20">
          <a href="#top" className="text-[1.5rem] font-semibold tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--brass)">Ondevel</a>
          <nav aria-label="Workshop pages" className="flex gap-6 text-[1.0625rem]">
            <a href="#movement" className="underline-offset-6 hover:underline focus-visible:underline max-sm:hidden [@media(max-height:30rem)]:landscape:hidden">The movement</a>
            <a href="#visit" className="underline-offset-6 hover:underline focus-visible:underline">Visit</a>
          </nav>
        </header>
        <main className="relative -mt-[100lvh]">
          <section id="top" data-beat className={section}>
            <h1 className="text-[clamp(3.25rem,7.2vw,7.5rem)] max-lg:landscape:text-[min(6.2vw,13svh)] leading-[0.9] font-medium tracking-[-0.045em]">One second lasts five beats</h1>
            <p className={TEXT}>Ondevel makes hand-wound watches, one person per watch, from the first stroke of the file to the last adjustment. This one is set to your time.</p>
          </section>
          <section id="movement" data-beat className={section}>
            <h2 className={TITLE}>The back is the side we like best</h2>
            <p className={TEXT}>The case back is sapphire. Everything that moves the hands is in plain sight, and nothing was added to look pretty.</p>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>Sixty turns on one side, just one on the other</h2>
            <p className={TEXT}>80 teeth drive a pinion of 10, then 75 teeth drive another pinion of 10. Eight times seven and a half is sixty: the center wheel gives the minutes, and two wheels further on you read the seconds.</p>
            <dl className="mt-8 max-w-[34rem] text-[1.0625rem] lg:max-w-[min(34rem,40vw)]">
              {GEARS.map(([name, teeth, pace]) => (
                <div key={name} className="grid grid-cols-[1.25fr_0.8fr_1.2fr] gap-4 max-xl:landscape:grid-cols-[1.6fr_0.68fr_1.55fr] max-xl:landscape:gap-2 lg:max-xl:grid-cols-[1.6fr_0.68fr_1.55fr] lg:max-xl:gap-2 border-t border-(--paper)/20 py-3">
                  <dt>{name}</dt>
                  <dd className="text-(--soft)">{teeth}</dd>
                  <dd className="text-end">{pace}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>One tooth passes, then everything stops</h2>
            <p className={TEXT}>The pallet fork holds the escape wheel, frees it, holds it again. Two ruby pallets, five times a second, 157 million times a year. To the naked eye, it is a blur.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)} className={BUTTON}>{slow ? "Back to real speed" : "Slow down twenty times"}</button>
              <button type="button" aria-pressed={heard} onClick={toggle} className={BUTTON}>{heard ? "Mute" : "Listen"}</button>
            </div>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>Stripes drawn by hand, one at a time</h2>
            <p className={`${TEXT} lg:max-w-[min(30rem,33vw)]!`}>Geneva stripes serve no purpose other than catching the light. Move the bench lamp and they wake up one after the other.</p>
            <label className="mt-8 grid max-w-[24rem] gap-3 text-[1.0625rem] max-lg:landscape:max-w-[38vw]">
              Bench lamp <input type="range" min={-1} max={1} step={0.01} value={lamp} onChange={(e) => setLamp(e.target.valueAsNumber)} className="h-8 w-full cursor-ew-resize accent-(--brass) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--brass)" />
            </label>
          </section>
          <section id="visit" data-beat className={section}>
            <h2 className={TITLE}>Twelve watches a year, and your wrist to measure</h2>
            <dl className="mt-8 max-w-[34rem] text-[1.0625rem] lg:max-w-[min(34rem,40vw)]">
              {SPECS.map(([name, value]) => (
                <div key={name} className="grid grid-cols-[9rem_1fr] border-t border-(--paper)/20 py-3">
                  <dt className="text-(--soft)">{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8">
              <a href="mailto:atelier@ondevel.example" className={`${BUTTON} bg-(--brass) text-(--deep)`}>Book a visit to the workshop</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative border-t border-(--paper)/20 bg-(--deep) px-6 py-8 text-[0.9375rem] text-(--soft) sm:px-10 xl:px-20">Demonstration page. The brand, prices and measurements are invented.</footer>
    </div>
  );
}
