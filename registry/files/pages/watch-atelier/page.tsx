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

/** Le rouage, vu du fond : place de chaque mobile, nombre de dents de sa roue et de son pignon. */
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

/** Une roue dentée : dents en ogive, comme en horlogerie, et bras évidés dans la jante. */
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

/** Un pont : des disques reliés par des bras qui s'affinent. Les pièces se recouvrent à la même hauteur et n'en font qu'une. */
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

/** Le cadran : piste des minutes, index, petite seconde. Peint une fois, à la bonne taille. */
function dialFace(THREE: Three) {
  const size = 1536;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const c = size / 2;
  const random = dice(7);
  pen.fillStyle = "#dfe3dc";
  pen.fillRect(0, 0, size, size);
  // Le grené : un semis de points clairs et sombres, trop fin pour se voir, assez pour casser le reflet.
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
  // Les côtes de Genève : des bandes creusées en arc. La lumière glisse d'un bord à l'autre de chacune quand on bouge.
  const stripes = painted(THREE, 512, (u, v) => {
    const t = (u * 9 + v * 2) % 1;
    const fine = Math.sin((v + t * t * 0.02) * 900) * 0.03;
    return [0.5 + (t - 0.5) * 0.34, 0.5 + fine, 0.98];
  });
  // Le perlage : des ronds qui se chevauchent, chacun brossé autour de son centre.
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
  /** Un étage de la montre : `z` sa place, `lift` de combien il s'écarte quand elle s'ouvre. */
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

  // --- Côté cadran. L'avant de la montre regarde vers les z positifs.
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

  // --- La platine et le rouage, vus du fond : tout est retourné d'un bloc.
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

  // --- L'échappement : quinze dents en pied-de-biche, une ancre, deux palettes de rubis.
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

  // --- Le balancier, ses vis d'or, et son spiral qui respire.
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

  // --- Les ponts, au-dessus de tout, avec leurs rubis et leurs vis bleuies.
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

  // --- Le boîtier : une carrure tournée, des cornes, une couronne, deux verres.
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
  /** Le verre s'efface quand la montre s'ouvre : on ne verrait plus que son reflet. */
  const clear = (open: number) => {
    dome.visible = open < 0.02;
  };

  // --- La lumière rasante, et l'ombre sur le tapis d'établi.
  const sun = new THREE.DirectionalLight("#fff1da", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 14 });
  scene.add(sun, sun.target);
  // Sur le tapis, un simple dégradé : la lampe est grande, l'ombre portée de loin n'a pas de bord.
  const blur = painted(THREE, 128, (u, v) => {
    const far = Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2);
    const value = (1 - far * far) ** 2;
    return [value, value, value];
  });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ color: "#02110b", alphaMap: blur, transparent: true, opacity: 0.85, depthWrite: false }));
  shade.position.set(0.5, -0.6, -1.6);
  scene.add(shade);

  /** L'angle d'une roue, d'après celle qui l'entraîne : la dent de l'une tombe toujours dans le creux de l'autre. */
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
    // À vitesse réelle, l'heure de l'appareil. Au ralenti, le même mécanisme vingt fois plus lent.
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
    // Le balancier passe au milieu à chaque battement : c'est lui qui libère l'ancre.
    const swing = Math.sin((clock / BEAT) * Math.PI) * 2.3;
    balance.rotation.z = swing;
    breathe(still ? 0 : swing);
    lever.rotation.z = (beat % 2 === 0 ? 1 : -1) * (0.17 - 0.34 * ramp(0.86, 1, inside));
    hour.rotation.z = -(seconds / 43200) * TURN;
    minute.rotation.z = -(seconds / 3600) * TURN;
    second.rotation.z = -(seconds / 60) * TURN;
    crown.rotation.x = 0;

    // Six plans : le cadran, le dos, l'éclaté, l'échappement, les finitions, le départ.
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

/** Un tic : deux chocs très brefs, l'impulsion puis l'arrêt. */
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
  ["Roue de centre", "80 dents", "1 tour par heure"],
  ["Roue moyenne", "75 dents", "8 tours par heure"],
  ["Roue de seconde", "80 dents", "1 tour par minute"],
  ["Roue d’échappement", "15 dents", "10 tours par minute"],
];
const SPECS = [
  ["Calibre", "Remontage manuel, 31 mm"],
  ["Fréquence", "18 000 alternances par heure"],
  ["Rubis", "17"],
  ["Boîtier", "Acier, 38,5 mm"],
  ["Délai", "Quatorze mois"],
];

const BUTTON = "inline-flex min-h-12 items-center rounded-full border border-current px-6 text-[1.0625rem] transition-colors duration-200 hover:bg-(--paper) hover:text-(--deep) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--brass)";
const TITLE = "lg:max-w-[8em] text-[clamp(2.5rem,5.4vw,5.25rem)] leading-[0.98] font-medium tracking-[-0.03em]";
const TEXT = "mt-6 max-w-[34rem] lg:max-w-[min(34rem,38vw)] text-[1.0625rem] leading-[1.6] text-(--soft) sm:text-[1.125rem]";

/** La page d'un atelier d'horlogerie. Le mécanisme bat à l'heure de l'appareil, avec les vrais rapports de ses roues. */
export function WatchAtelier() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [slow, setSlow] = useState(false);
  const [lamp, setLamp] = useState(0.25);
  const { step, read } = useBeats(root);
  const status = useStudio(stage, { ...LIGHTS, read }, atelier, { slow: slow && step === 3, lamp });
  const { heard, toggle } = useTick();
  // Sur un téléphone, le texte arrive sur un voile qui monte avec lui : la montre reste entière au-dessus.
  const section = "relative flex min-h-svh flex-col justify-end px-6 pt-[62svh] pb-14 max-lg:landscape:w-[52%] max-lg:landscape:justify-center max-lg:landscape:pt-20 max-lg:landscape:pr-0 max-lg:landscape:pb-10 max-lg:portrait:bg-[linear-gradient(to_top,transparent,var(--deep)_6rem,var(--deep)_calc(100%_-_67svh),transparent_calc(100%_-_46svh))] sm:px-10 sm:pb-20 lg:w-[54%] lg:justify-center lg:py-0 xl:px-20";
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--mat) font-[Bodoni_Moda_Variable,Bodoni_Moda,Didot,serif] text-(--paper) text-balance antialiased selection:bg-(--brass) selection:text-(--deep)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div className="sticky top-0 h-lvh overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_68%_38%,#1c6048_0%,var(--mat)_52%,var(--deep)_100%)]" />
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-1000 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <header className="absolute inset-x-0 top-0 z-10 flex items-baseline justify-between px-6 py-6 sm:px-10 xl:px-20">
          <a href="#top" className="text-[1.5rem] font-semibold tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--brass)">Ondevel</a>
          <nav aria-label="Pages de l’atelier" className="flex gap-6 text-[1.0625rem]">
            <a href="#movement" className="underline-offset-6 hover:underline focus-visible:underline max-sm:hidden [@media(max-height:30rem)]:landscape:hidden">Le mouvement</a>
            <a href="#visit" className="underline-offset-6 hover:underline focus-visible:underline">Visiter</a>
          </nav>
        </header>
        <main className="relative -mt-[100lvh]">
          <section id="top" data-beat className={section}>
            <h1 className="text-[clamp(3.25rem,7.2vw,7.5rem)] max-lg:landscape:text-[min(6.2vw,13svh)] leading-[0.9] font-medium tracking-[-0.045em]">Une seconde dure cinq battements</h1>
            <p className={TEXT}>Ondevel fabrique des montres à remontage manuel, une personne par montre, du premier trait de lime au dernier réglage. Celle-ci est à votre heure.</p>
          </section>
          <section id="movement" data-beat className={section}>
            <h2 className={TITLE}>Le dos est la face que nous préférons</h2>
            <p className={TEXT}>Le fond est en saphir. Tout ce qui fait avancer les aiguilles se voit, et rien n’a été ajouté pour faire joli.</p>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>Soixante tours d’un côté, un seul de l’autre</h2>
            <p className={TEXT}>80 dents poussent un pignon de 10, puis 75 dents un autre pignon de 10. Huit fois sept et demi font soixante&nbsp;: la roue de centre donne les minutes, et deux roues plus loin on lit les secondes.</p>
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
            <h2 className={TITLE}>Une dent passe, puis tout s’arrête</h2>
            <p className={TEXT}>L’ancre retient la roue d’échappement, la libère, la retient. Deux palettes de rubis, cinq fois par seconde, 157 millions de fois par an. À l’œil nu, c’est flou.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)} className={BUTTON}>{slow ? "Revenir à la vitesse réelle" : "Ralentir vingt fois"}</button>
              <button type="button" aria-pressed={heard} onClick={toggle} className={BUTTON}>{heard ? "Couper le son" : "Écouter"}</button>
            </div>
          </section>
          <section data-beat className={section}>
            <h2 className={TITLE}>Des bandes tirées à la main, une par une</h2>
            <p className={`${TEXT} lg:max-w-[min(30rem,33vw)]!`}>Les côtes de Genève ne servent à rien d’autre qu’à attraper la lumière. Déplacez la lampe de l’établi, elles s’éveillent l’une après l’autre.</p>
            <label className="mt-8 grid max-w-[24rem] gap-3 text-[1.0625rem] max-lg:landscape:max-w-[38vw]">
              Lampe d’établi
              <input type="range" min={-1} max={1} step={0.01} value={lamp} onChange={(e) => setLamp(e.target.valueAsNumber)} className="h-8 w-full cursor-ew-resize accent-(--brass) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--brass)" />
            </label>
          </section>
          <section id="visit" data-beat className={section}>
            <h2 className={TITLE}>Douze montres par an, et votre poignet à mesurer</h2>
            <dl className="mt-8 max-w-[34rem] text-[1.0625rem] lg:max-w-[min(34rem,40vw)]">
              {SPECS.map(([name, value]) => (
                <div key={name} className="grid grid-cols-[9rem_1fr] border-t border-(--paper)/20 py-3">
                  <dt className="text-(--soft)">{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8">
              <a href="mailto:atelier@ondevel.example" className={`${BUTTON} bg-(--brass) text-(--deep)`}>Prendre rendez-vous à l’atelier</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative border-t border-(--paper)/20 bg-(--deep) px-6 py-8 text-[0.9375rem] text-(--soft) sm:px-10 xl:px-20">Page de démonstration. Marque, prix et mesures inventés.</footer>
    </div>
  );
}
