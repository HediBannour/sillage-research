/** Poids réel de chaque moteur, tel que ses recettes l'importent : réduit, puis compressé en gzip. « --write » met à jour weights.json, que lisent les fiches. */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const { build } = await import(createRequire(join(root, "apps/showcase/package.json")).resolve("vite"));
const IMPORTS = {
  motion: 'import { animate, scroll } from "motion"; console.log(animate, scroll)',
  anime: 'import { animate, createTimeline, stagger, svg, splitText } from "animejs"; console.log(animate, createTimeline, stagger, svg, splitText)',
  ola: 'import Ola from "ola"; console.log(Ola)',
  shifty: 'import { tween, Tweenable } from "shifty"; console.log(tween, Tweenable)',
  konva: 'import Konva from "konva"; console.log(Konva)',
  two: 'import Two from "two.js"; console.log(Two)',
  lume: 'import { defineElements } from "lume"; defineElements()',
  lottie: 'import lottie from "lottie-web/build/player/lottie_light"; console.log(lottie)',
  gifenc: 'import { GIFEncoder, applyPalette, quantize } from "gifenc"; console.log(GIFEncoder, applyPalette, quantize)',
};
const size = (code) => Math.round((gzipSync(code).length / 1024) * 10) / 10;
const rows = await Promise.all(
  Object.entries(IMPORTS).map(async ([name, code]) => {
    const { output } = [
      await build({
        configFile: false,
        root: join(root, "packages/motion-hub"),
        logLevel: "silent",
        plugins: [{ name: "entry", resolveId: (id) => (id === "virtual:entry" ? join(root, "packages/motion-hub", `${name}.entry.js`) : null), load: (id) => (id.endsWith(`${name}.entry.js`) ? code : null) }],
        build: { write: false, rollupOptions: { input: "virtual:entry" } },
      }),
    ].flat()[0];
    return [name, size(output.filter((f) => f.type === "chunk").map((f) => f.code).join(""))];
  }),
);
rows.push(["tweenjs", size(readFileSync(join(root, "packages/motion-hub/node_modules/tweenjs/lib/tweenjs.min.js")))]);
for (const [name, kb] of rows.sort((a, b) => a[1] - b[1])) console.log(`${name.padEnd(8)} ${String(kb).replace(".", ",")} Ko`);
if (process.argv.includes("--write")) writeFileSync(join(root, "packages/motion-hub/weights.json"), `${JSON.stringify(Object.fromEntries(rows.sort((a, b) => a[0].localeCompare(b[0]))), null, 2)}\n`);
