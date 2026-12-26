#!/usr/bin/env node
/**
 * Ce que « Copy Code » donne vraiment, dans un projet qui ne connaît pas Sillage Research.
 *
 *  1. chaque pièce est copiée par le code du site, aux réglages de départ, à chaque réglage prêt, puis avec ses textes anglais ;
 *  2. chaque fichier passe seul le typage strict du modèle React de Vite, sans import ni variable CSS manquants ;
 *  3. un projet neuf (React, Tailwind, rien d'autre) les affiche tous dans un navigateur, sans erreur.
 *
 * Usage : node scripts/check-standalone.mjs [--sans-navigateur] [pièce …]
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { packageOf, readFonts, root } from "./lib-catalog.mjs";
import { english } from "./lib-english.mjs";

const showcase = join(root, "apps/showcase");
const from = createRequire(join(showcase, "package.json"));
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const vite = await load("vite");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const problems = [];

// --- 1. Copier, avec le code du site ----------------------------------------
// Son propre cache : celui du site appartient au « pnpm dev » peut-être ouvert à côté, qui ne rendrait plus que des pages blanches.
const site = await vite.createServer({ root: showcase, configFile: join(showcase, "vite.config.ts"), cacheDir: join(showcase, "node_modules/.vite-copies"), server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, logLevel: "error" });
const { codeOf, fetchPage } = await site.ssrLoadModule("/src/lib/copy.ts");
const { fetchSite, loadSite } = await site.ssrLoadModule("/src/lib/saas.ts");
const { catalog, loadDemo, loadDetail } = await site.ssrLoadModule("/src/lib/catalog.ts");
const { initialValues } = await site.ssrLoadModule("/src/lib/demo.ts");
const { tongue } = await site.ssrLoadModule("/src/lib/tongue.ts");
const copies = [];
for (const kind of ["components", "transitions"])
  for (const { name } of catalog[kind]) {
    if (only.length && !only.includes(name)) continue;
    const [item, demo] = await Promise.all([loadDetail(kind, name), loadDemo(kind, name)]);
    if (!item || !demo) {
      problems.push(`${name} : ni fiche ni démo`);
      continue;
    }
    const start = initialValues(demo.controls);
    const shots = [["départ", start], ...(demo.presets ?? []).map((p) => [p.label, { ...start, ...p.set }]), ...(item.english?.length ? [["en anglais", start]] : [])];
    const seen = new Set();
    for (const [label, values] of shots) {
      tongue.set(label === "en anglais" ? "en" : "fr");
      const code = codeOf(item, demo, values);
      if (seen.has(code)) continue;
      seen.add(code);
      copies.push({ kind, name, label, id: `${name}-${seen.size}`, code, packages: item.dependencies ?? [] });
    }
  }
/** Une page entière, futuriste ou site SaaS : son fichier français, puis l'anglais. */
const whole = (kind, name, { dependencies, path }, code) => {
  for (const [label, text] of [["la page", code], ["en anglais", english(path, code)]]) copies.push({ kind, name, label, id: `${kind}-${name}${label === "la page" ? "" : "-en"}`, code: text, packages: dependencies });
};
const isWhole = ({ kind }) => kind === "pages" || kind === "saas";
for (const { name } of catalog.pages) if (!only.length || only.includes(name)) whole("pages", name, ...(await Promise.all([loadDetail("pages", name), fetchPage(name, "code")])));
for (const { name } of catalog.saas) if (!only.length || only.includes(name)) whole("saas", name, ...(await Promise.all([loadSite(name), fetchSite(name, "code")])));
await site.close();

// --- 2. Lire et typer --------------------------------------------------------
const app = join(showcase, "node_modules/.standalone");
rmSync(app, { recursive: true, force: true });
mkdirSync(join(app, "src"), { recursive: true });
const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
for (const { kind, name, label, id, code, packages } of copies) {
  const say = (text) => problems.push(`${name}, ${label} : ${text}`);
  const tidy = strip(code);
  const defined = new Set([...tidy.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  if (kind !== "transitions") {
    writeFileSync(join(app, "src", `${id}.tsx`), code);
    // Lus par TypeScript : un « import » écrit dans un exemple de code n'en est pas un.
    for (const { fileName: module } of ts.preProcessFile(code).importedFiles) if (module !== "react" && module !== "react-dom" && !packages.includes(packageOf(module))) say(`import ${module}, que la fiche n'annonce pas`);
    for (const [, token, dynamic] of tidy.matchAll(/(?:var\(|\()(--sr-[\w-]+)(\$\{)?/g))
      if (dynamic ? ![...defined].some((d) => d.startsWith(token)) : !defined.has(token)) say(`variable ${token} non fournie`);
    if (/["'(]\/[\w-]+\/[\w./-]+\.(?:webp|png|jpe?g|svg)/.test(code)) say("image locale au site");
  } else {
    writeFileSync(join(app, "src", `${id}.css`), code);
    for (const [, token] of tidy.matchAll(/var\((--[\w-]+)\s*\)/g)) if (!defined.has(token) && !/set by|posée/.test(code) && !new RegExp(`${token}[^;]*;?[^\\n]*`).test(code.replace(tidy, ""))) say(`variable ${token} non fournie`);
    if (!/prefers-reduced-motion/.test(code)) say("aucun repli en mouvement réduit");
  }
}
// Les types des paquets que la fiche demande d'installer : ici, ceux du dépôt.
const types = (name) => join(root, "packages/ui/node_modules/@types", name);
const shown = copies.filter((c) => c.kind !== "transitions");
writeFileSync(
  join(app, "tsconfig.json"),
  JSON.stringify({
    compilerOptions: {
      target: "ES2023", lib: ["ES2023", "DOM", "DOM.Iterable"], module: "ESNext", moduleResolution: "bundler", jsx: "react-jsx", types: ["vite/client"], skipLibCheck: true, noEmit: true,
      verbatimModuleSyntax: true, moduleDetection: "force", erasableSyntaxOnly: true, strict: true, paths: { three: [types("three")], "three/addons/*": [types("three/examples/jsm/*")] }, noUnusedLocals: true, noUnusedParameters: true, noFallthroughCasesInSwitch: true, noUncheckedSideEffectImports: true,
    },
    include: ["src"],
  }),
);
const typed = spawnSync(process.execPath, [createRequire(join(root, "package.json")).resolve("typescript/bin/tsc"), "-p", app], { encoding: "utf8", cwd: app });
if (typed.status) problems.push(...typed.stdout.trim().split("\n").filter((l) => /error TS/.test(l)));
console.log(`${copies.length} copies (${new Set(copies.map((c) => c.name)).size} pièces), typage ${typed.status ? "en défaut" : "strict conforme"}.`);

// --- 3. Afficher dans un projet neuf -----------------------------------------
if (!process.argv.includes("--sans-navigateur") && shown.length && !typed.status) {
  writeFileSync(join(app, "index.html"), `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Essai</title><link rel="icon" href="data:,"><div id="root"></div><script type="module" src="/main.tsx"></script></html>`);
  writeFileSync(join(app, "main.css"), `@import "tailwindcss" source(none);\n@source "./src";\n`);
  writeFileSync(
    join(app, "main.tsx"),
    `import "./main.css";\nimport { createRoot } from "react-dom/client";\nconst all = import.meta.glob("./src/*.tsx");\nconst found = await all["./src/" + location.pathname.slice(1) + ".tsx"]();\nconst Piece = found.default ?? Object.values(found)[0];\ncreateRoot(document.getElementById("root")).render(<Piece />);\n`,
  );
  const [{ default: react }, { default: tailwind }] = await Promise.all([load("@vitejs/plugin-react"), load("@tailwindcss/vite")]);
  // Les polices d'une page viennent de paquets que ce dépôt n'installe pas : leur feuille est remplacée par une feuille vide.
  const sheets = Object.fromEntries(Object.values(readFonts()).flatMap((font) => font.faces.map((face) => [`${font.package}/${face.sheet}`, join(app, "empty.css")])));
  writeFileSync(join(app, "empty.css"), "");
  const config = { root: app, configFile: false, resolve: { alias: sheets }, plugins: [react(), tailwind()], logLevel: "error", build: { target: "esnext", chunkSizeWarningLimit: 2000 } };
  await vite.build(config);
  const server = await vite.preview({ ...config, preview: { port: 4179 } });
  const base = server.resolvedUrls.local[0];
  const { lanes, launch, patience } = await import("./browser.mjs");
  const browser = await launch();
  /** Ouvre une copie et dit ce qui ne va pas, ou rien. */
  const visit = async (page, copy) => {
    const errors = [];
    const hear = {
      pageerror: (e) => errors.push(e.message),
      console: (m) => m.type() === "error" && errors.push(m.text()),
      request: (r) => /^https?:/.test(r.url()) && !r.url().startsWith(base) && errors.push(`requête externe ${r.url()}`),
    };
    for (const [event, on] of Object.entries(hear)) page.on(event, on);
    // Une page qui n'arrive pas à temps est un doute comme un autre : elle repasse seule, au lieu d'arrêter toute la série.
    await page.goto(base + copy.id, { waitUntil: "load", timeout: 30000 * patience }).catch((e) => errors.push(e.message.split("\n")[0]));
    await page.locator("#root > *").first().waitFor({ timeout: 5000 * patience }).catch(() => errors.push("rien ne s'affiche"));
    await page.waitForTimeout(350);
    const seen = await page.evaluate((whole) => {
      const stage = document.querySelector("#root > div");
      // Une page se mesure entière : son premier élément peut être une scène posée derrière elle, sans hauteur propre.
      const box = (whole ? stage : stage?.firstElementChild)?.getBoundingClientRect();
      return { back: stage && getComputedStyle(stage).backgroundColor, ink: stage && getComputedStyle(stage).color, width: box?.width ?? 0, height: box?.height ?? 0 };
    }, isWhole(copy));
    if (!isWhole(copy) && (seen.back !== "rgb(5, 5, 5)" || seen.ink !== "rgb(245, 245, 247)")) errors.push(`couleurs ${seen.back} et ${seen.ink}`);
    if (seen.width < 20 || seen.height < 20) errors.push(`pièce de ${seen.width} × ${seen.height}`);
    for (const [event, on] of Object.entries(hear)) page.off(event, on);
    return errors;
  };
  const open = () => browser.newPage({ viewport: { width: 1000, height: 720 } });
  const queue = [...shown];
  const doubtful = [];
  await Promise.all(
    Array.from({ length: lanes() }, async () => {
      const page = await open();
      for (let copy = queue.shift(); copy; copy = queue.shift()) if ((await visit(page, copy)).length) doubtful.push(copy);
      await page.close();
    }),
  );
  // Une machine chargée fait parfois attendre une page : celles qui ont failli repassent seules, et c'est ce passage qui juge.
  for (const copy of doubtful) {
    const page = await open();
    const [error] = await visit(page, copy);
    if (error) problems.push(`${copy.name}, ${copy.label} : ${error.slice(0, 200)}`);
    await page.close();
  }
  await browser.close();
  await new Promise((done) => server.httpServer.close(done));
  server.httpServer.closeAllConnections?.();
  console.log(`${shown.length} composants et pages copiés, affichés dans un projet neuf${doubtful.length ? `, dont ${doubtful.length} revus seuls` : ""}.`);
}
for (const p of problems) console.error(`NON ${p}`);
console.log(problems.length ? `${problems.length} défaut(s).` : "Tout ce qui se copie fonctionne seul.");
process.exit(problems.length ? 1 : 0);
