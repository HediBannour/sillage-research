/**
 * Fabrique `apps/showcase/public/models/molette.glb`, le modèle d'exemple de Model Stage.
 * Aucune forme n'est importée : tout est calculé ici, puis compressé avec Draco comme le ferait Blender.
 *
 *   node scripts/build-model.mjs
 */
import { mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, draco, prune, weld } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { createRequire } from "node:module";

const require = createRequire(new URL("../packages/ui/package.json", import.meta.url));
const THREE = await import(require.resolve("three").replace("three.cjs", "three.module.js"));

const out = join(import.meta.dirname, "../apps/showcase/public/models/molette.glb");
const doc = new Document();
doc.createBuffer();
const scene = doc.createScene("Molette");

const material = (name, [r, g, b], metal, rough, glow) => {
  const made = doc.createMaterial(name).setBaseColorFactor([r, g, b, 1]).setMetallicFactor(metal).setRoughnessFactor(rough);
  return glow ? made.setEmissiveFactor(glow) : made;
};
const alloy = material("Aluminium", [0.78, 0.79, 0.81], 1, 0.26);
const satin = material("Anodisé noir", [0.055, 0.056, 0.06], 0.9, 0.42);
const brushed = material("Face tournée", [0.62, 0.63, 0.66], 1, 0.36);
const signal = material("Repère", [1, 0.28, 0.08], 0, 0.5, [0.42, 0.05, 0]);

function add(name, geometry, paint, place = {}) {
  const flat = geometry.index ? geometry : geometry.clone();
  const read = (key) => new Float32Array(flat.attributes[key].array);
  const count = flat.attributes.position.count;
  const index = flat.index ? new Uint32Array(flat.index.array) : Uint32Array.from({ length: count }, (_, i) => i);
  const buffer = doc.getRoot().listBuffers()[0];
  const mesh = doc.createMesh(name).addPrimitive(
    doc
      .createPrimitive()
      .setMaterial(paint)
      .setIndices(doc.createAccessor().setType("SCALAR").setArray(index).setBuffer(buffer))
      .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(read("position")).setBuffer(buffer))
      .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(read("normal")).setBuffer(buffer)),
  );
  const node = doc.createNode(name).setMesh(mesh);
  if (place.at) node.setTranslation(place.at);
  if (place.turn) node.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(...place.turn)).toArray());
  scene.addChild(node);
}

/** Un profil tourné. Les arêtes sont dédoublées par un chanfrein : c'est lui qui accroche la lumière. */
const lathe = (points, segments = 160) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

// Le corps cannelé : un contour en vagues, extrudé avec un petit chanfrein.
const outline = new THREE.Shape();
const FLUTES = 48;
for (let i = 0; i <= FLUTES * 8; i++) {
  const a = (i / (FLUTES * 8)) * Math.PI * 2;
  const r = 1 - 0.032 * Math.pow(0.5 + 0.5 * Math.cos(a * FLUTES), 2.2);
  outline[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
}
const body = new THREE.ExtrudeGeometry(outline, { depth: 0.54, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 1 });
body.rotateX(-Math.PI / 2);
add("Corps", body, satin, { at: [0, 0.1, 0] });

// La collerette, la couronne polie et la face légèrement creuse.
add("Collerette", lathe([[0, -0.05], [1.19, -0.05], [1.215, -0.03], [1.215, 0.035], [1.19, 0.06], [1.04, 0.06], [1.03, 0.05], [0, 0.05]]), alloy);
add("Couronne", lathe([[0.86, 0.66], [0.93, 0.67], [0.952, 0.69], [0.945, 0.715], [0.915, 0.73], [0.885, 0.73], [0.865, 0.715], [0.855, 0.68]]), alloy);
add("Face", lathe([[0, 0.665], [0.2, 0.668], [0.45, 0.677], [0.7, 0.695], [0.855, 0.712]]), brushed);

// Le repère, puis soixante graduations sur la collerette, plus longues tous les cinq.
const bar = (w, h, d) => new THREE.ExtrudeGeometry(new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
add("Repère", bar(0.035, 0.3, 0.02), signal, { at: [0, 0.688, -0.63], turn: [-Math.PI / 2, 0, 0] });
for (let i = 0; i < 60; i++) {
  const a = (i / 60) * Math.PI * 2;
  const long = i % 5 === 0;
  const r = long ? 1.115 : 1.135;
  add(`Graduation ${i}`, bar(0.009, long ? 0.09 : 0.05, 0.003), i ? satin : signal, { at: [Math.sin(a) * r, 0.057, -Math.cos(a) * r], turn: [-Math.PI / 2, 0, -a] });
}

await doc.transform(dedup(), weld(), prune(), draco({ method: "edgebreaker", quantizePosition: 13, quantizeNormal: 10 }));
const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({ "draco3d.encoder": await draco3d.createEncoderModule() });
mkdirSync(dirname(out), { recursive: true });
await io.write(out, doc);
console.log(`${out.split("/").slice(-1)[0]} : ${(statSync(out).size / 1024).toFixed(0)} ko, ${doc.getRoot().listMeshes().length} maillages`);
