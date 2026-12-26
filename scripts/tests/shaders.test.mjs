/**
 * Un shader écrit à la main demande la précision qu'il lui faut. Une carte graphique d'ordinateur l'ignore et calcule toujours au mieux :
 * une puce de téléphone, non. Des nombres y seraient faux sans que rien ne le montre ici.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { filesIn, root } from "../lib-catalog.mjs";

/** Les programmes complets d'un fichier, avec les morceaux partagés qu'ils reprennent. Three.js, lui, règle la précision des siens. */
function programs(source) {
  const parts = Object.fromEntries([...source.matchAll(/const (\w+) = (?:\/\* glsl \*\/ )?`([^`]*)`/g)].map(([, name, body]) => [name, body]));
  return [...source.matchAll(/`(#version 300 es[^`]*)`/g)].map(([, body]) => body.replace(/\$\{(\w+)\}/g, (hole, name) => parts[name] ?? hole));
}
function faults(source) {
  const numbers = /\b(?:RGBA|RG|R)(?:16|32)F\b/.test(source);
  return programs(source).flatMap((body) => [
    ...(!body.includes("gl_Position") && /\b(?:uint|uvec[234])\b/.test(body) && !body.includes("precision highp int;") ? ["de grands entiers, sans « precision highp int; »"] : []),
    ...(numbers && /texelFetch\(/.test(body) && /uniform sampler2D\b/.test(body) && !body.includes("precision highp sampler2D;") ? ["des nombres lus dans une texture, sans « precision highp sampler2D; »"] : []),
  ]);
}

test("chaque shader demande la précision qu'il lui faut sur un téléphone", () => {
  const files = ["packages/ui", "packages/pages", "packages/motion-hub"].flatMap((folder) => [...filesIn(folder, ".tsx"), ...filesIn(folder, ".ts")]);
  const read = files.map((path) => [path, readFileSync(join(root, path), "utf8")]);
  assert.ok(read.flatMap(([, source]) => programs(source)).length > 20, "aucun shader trouvé : le test ne lit plus rien");
  assert.deepEqual(read.flatMap(([path, source]) => faults(source).map((fault) => `${path} : ${fault}`)), []);
});
test("la précision oubliée se voit, un morceau partagé compte", () => {
  const hash = "const HASH = `uint mixed(uint n) { return n * 747796405u; }`;\n";
  assert.equal(faults(`${hash}const F = \`#version 300 es\nprecision highp float;\n\${HASH}\nvoid main() {}\`;`).length, 1);
  assert.equal(faults(`${hash}const F = \`#version 300 es\nprecision highp float;\nprecision highp int;\n\${HASH}\nvoid main() {}\`;`).length, 0);
  const table = (precision) => `const F = \`#version 300 es\n${precision}\nuniform sampler2D uData;\nvoid main() { texelFetch(uData, ivec2(0), 0); }\`;\ngl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 1, 1, 0, gl.RED, gl.FLOAT, data);`;
  assert.equal(faults(table("precision highp float;")).length, 1);
  assert.equal(faults(table("precision highp float;\nprecision highp sampler2D;")).length, 0);
});
