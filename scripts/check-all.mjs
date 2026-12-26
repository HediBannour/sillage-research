#!/usr/bin/env node
/**
 * Lance tous les contrôles (en parallèle après le catalogue) et écrit le résultat réel dans docs/STATUS.json.
 * Usage : node scripts/check-all.mjs [--lot "nom du lot"] [--navigateur | --serie=nom,nom]
 * --navigateur : sert ensuite la version construite et y rejoue les parcours, les cartes, les composants, les situations limites, les pages futuristes, les sites, les kits,
 * les recettes et les effets, puis ceux du site anglais.
 * --serie : construit le site et ne joue que ces séries du navigateur, sans toucher au bilan. L'intégration continue en répartit une par machine.
 * GPU=1 devant la commande : rendu par la carte graphique, trois fois plus rapide, et la fluidité des pages mesurée à la fin.
 * Une série du navigateur qui échoue est rejouée une fois, seule, à la fin : le bilan dit alors qu'il a fallu deux passages, et ce que le premier avait vu.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const statusPath = `${root}docs/STATUS.json`;
const lot = process.argv.includes("--lot") ? process.argv[process.argv.indexOf("--lot") + 1] : undefined;
const wanted = process.argv.find((a) => a.startsWith("--serie="))?.slice(8).split(",");

/** Les contrôles dans un navigateur : le nom, le script, ses options. Les parcours ouvrent les pages les plus chargées : ils passent seuls. */
const FIRST = [["parcours", "check-portal.mjs", "parcours"]];
/** Puis deux files côte à côte : la visite des pages, et les séries minutées. */
const FILES = [
  [
    ["pages 1/2", "check-portal.mjs", "pages", "1/2"],
    ["pages 2/2", "check-portal.mjs", "pages", "2/2"],
    ["pages en anglais", "check-portal.mjs", "pages", "--langue=en"],
    ["sens", "check-rtl.mjs"],
    ["cartes", "check-alive.mjs"],
    ["cartes en anglais", "check-alive.mjs", "--langue=en"],
    ["situations 1/2", "check-cases.mjs", "1/2"],
    ["situations 2/2", "check-cases.mjs", "2/2"],
    ["situations au ralenti", "check-cases.mjs", "--lent"],
  ],
  [
    ["interactions", "check-interactions.mjs"],
    ["gestes", "check-gestures.mjs"],
    ["effets", "check-effects.mjs"],
    ["kits", "check-kits.mjs"],
    ["kits en anglais", "check-kits.mjs", "--langue=en"],
    ["pages futuristes 1/4", "check-futures.mjs", "--sans-fluidite", "--part=1/4"],
    ["pages futuristes 2/4", "check-futures.mjs", "--sans-fluidite", "--part=2/4"],
    ["pages futuristes 3/4", "check-futures.mjs", "--sans-fluidite", "--part=3/4"],
    ["pages futuristes 4/4", "check-futures.mjs", "--sans-fluidite", "--part=4/4"],
    ["pages futuristes en anglais 1/4", "check-futures.mjs", "--langue=en", "--sans-fluidite", "--part=1/4"],
    ["pages futuristes en anglais 2/4", "check-futures.mjs", "--langue=en", "--sans-fluidite", "--part=2/4"],
    ["pages futuristes en anglais 3/4", "check-futures.mjs", "--langue=en", "--sans-fluidite", "--part=3/4"],
    ["pages futuristes en anglais 4/4", "check-futures.mjs", "--langue=en", "--sans-fluidite", "--part=4/4"],
    ["sites 1/2", "check-sites.mjs", "--sans-fluidite", "--part=1/2"],
    ["sites 2/2", "check-sites.mjs", "--sans-fluidite", "--part=2/2"],
    ["sites en anglais", "check-sites.mjs", "--langue=en"],
    ["recettes", "check-recipes.mjs"],
    ["recettes en anglais", "check-recipes.mjs", "--langue=en"],
  ],
];
/** La fluidité ne se mesure que si rien d'autre ne tourne : elle passe seule, à la fin. Sans carte graphique, elle ne dirait rien. */
const LAST = process.env.GPU === "1" ? [["fluidité", "check-futures.mjs", "--fluidite"], ["fluidité des sites", "check-sites.mjs", "--fluidite"]] : [];
const SERIES = [...FIRST, ...FILES.flat(), ...LAST];
const lost = wanted?.filter((name) => name !== "copies" && !SERIES.some(([one]) => one === name)) ?? [];
if (lost.length) throw new Error(`Aucune série ne s'appelle ${lost.join(", ")}. Il y a : copies, ${SERIES.map(([one]) => one).join(", ")}.`);
const kept = (list) => list.filter(([name]) => !wanted || wanted.includes(name));
/** Le site construit ne sert qu'aux séries du navigateur : les copies, elles, se compilent seules. */
const browsing = wanted ? SERIES.some(([name]) => wanted.includes(name)) : process.argv.includes("--navigateur");

const run = (name, cmd, args) =>
  new Promise((done) => {
    const t = performance.now();
    const p = spawn(cmd, args, { cwd: root, env: { ...process.env, FORCE_COLOR: "0" } });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => done({ name, ok: code === 0, seconds: +((performance.now() - t) / 1000).toFixed(1), out }));
  });

/** La ligne de bilan du contrôle, quand il en écrit une : « 65 sur 65 », « # pass 65 ». */
const summary = (out) => out.trim().split("\n").filter((l) => /^# pass|\d+\s*(sur|\/)\s*\d+|\d+ (visite|skill|copie|composant|texte|effet|recette|situation)/i.test(l)).at(-1)?.replace(/^# pass/, "tests réussis :").trim();
const tail = (s, n) => s.trim().split("\n").slice(-n).join("\n");
const results = [await run("catalog", "node", ["scripts/build-catalog.mjs"])];
if (wanted && results[0].ok) {
  if (browsing) results.push(await run("build", "pnpm", ["--filter", "@sillage/showcase", "build"]));
  if (wanted.includes("copies")) results.push(await run("copies", "node", ["scripts/check-standalone.mjs"]));
} else if (results[0].ok) {
  const jobs = [
    ["build", "pnpm", ["--filter", "@sillage/showcase", "build"]],
    ["typecheck", "pnpm", ["typecheck"]],
    ["lint", "pnpm", ["exec", "eslint", ".", "--max-warnings", "0"]],
    ["copies", "node", ["scripts/check-standalone.mjs", ...(process.argv.includes("--navigateur") ? [] : ["--sans-navigateur"])]],
    ["tests", "pnpm", ["test"]],
    ["anglais", "node", ["scripts/check-english.mjs"]],
    ["typographie", "node", ["scripts/typo-fr.mjs"]],
    ["poids", "node", ["scripts/measure-pieces.mjs"]],
    ["skills", "node", ["scripts/check-skills.mjs"]],
    ["tokens", "node", ["scripts/check-tokens.mjs"]],
  ];
  /** Le bilan garde cet ordre, quel que soit celui des arrivées. */
  const order = ["catalog", ...jobs.flatMap(([name]) => (name === "build" ? [name, "pages écrites"] : [name]))];
  const lane = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const done = await run(...job);
      results.push(done);
      if (done.name === "build") results.push(done.ok ? await run("pages écrites", "node", ["scripts/check-pages.mjs"]) : { name: "pages écrites", ok: false, seconds: 0, out: "Rien à lire : la construction a échoué." });
    }
  };
  // Tous ensemble, ils demandent dix gigaoctets : une machine qui ne les a pas de libres les prend deux par deux.
  await Promise.all(Array.from({ length: process.availableMemory() > 10e9 ? jobs.length : 2 }, lane));
  results.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
}
if (browsing && results.every((r) => r.ok)) {
  const port = "4174";
  process.env.BASE = `http://localhost:${port}`;
  const started = performance.now();
  const server = spawn("pnpm", ["--filter", "@sillage/showcase", "exec", "vite", "preview", "--port", port, "--strictPort"], { cwd: root, detached: true, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  const answers = () => fetch(process.env.BASE).then((r) => r.ok, () => false);
  let up = false;
  for (let i = 0; i < 40 && !up && server.exitCode === null; i++) {
    up = await answers();
    if (!up) await new Promise((r) => setTimeout(r, 250));
  }
  // Sans serveur à nous (port pris, autre aperçu déjà ouvert), les contrôles suivants ne prouveraient rien.
  if (server.exitCode !== null || !up) results.push({ name: "serveur", ok: false, seconds: +((performance.now() - started) / 1000).toFixed(1), out: log || "Le serveur n'a pas répondu." });
  else {
    const inTurn = async (series) => {
      const done = [];
      for (const [name, file, ...args] of kept(series)) done.push(await run(name, "node", [`scripts/${file}`, ...args]));
      return done;
    };
    const played = [...(await inTurn(FIRST)), ...(await Promise.all(FILES.map(inTurn))).flat(), ...(await inTurn(LAST))];
    // Machine à court de mémoire : Chrome ferme un onglet, et la série rougit sans que le site y soit pour rien. Un vrai défaut, lui, revient au second passage.
    const red = played.filter((one) => !one.ok);
    if (red.length <= 3) {
      for (const one of red) {
        const [after] = await inTurn(SERIES.filter(([name]) => name === one.name));
        Object.assign(one, { ...after, first: one.out });
      }
    }
    results.push(...played);
  }
  if (server.exitCode === null) process.kill(-server.pid);
}

/** Les lignes en échec d'abord ; à défaut, la fin du journal. */
const faults = (out) => {
  const wrong = out.split("\n").filter((l) => /^(NON|ROUGE|ÉCHEC)|✗|^ {6}\S|^\s*Error:/.test(l) && !/^\s+at /.test(l));
  return wrong.length ? wrong.join("\n") : tail(out, 30);
};
for (const r of results) {
  console.log(`${r.ok ? "VERT " : "ROUGE"}  ${r.name.padEnd(20)} ${r.seconds}s${r.first ? ", au second passage. Le premier disait :" : ""}`);
  if (r.first) console.log(faults(r.first));
  if (r.first && !r.ok) console.log("Et le second :");
  if (!r.ok) console.log(faults(r.out));
}

// Une partie des séries ne dit pas l'état du dépôt : le bilan reste celui du dernier passage complet.
if (wanted) process.exit(results.every((r) => r.ok) ? 0 : 1);
const catalog = `${root}apps/showcase/src/generated/catalog.json`;
const counts = existsSync(catalog) ? JSON.parse(readFileSync(catalog, "utf8")).counts : {};
const previous = existsSync(statusPath) ? JSON.parse(readFileSync(statusPath, "utf8")) : {};
writeFileSync(
  statusPath,
  JSON.stringify(
    {
      ...previous,
      lot: lot ?? previous.lot,
      updatedAt: new Date().toISOString(),
      green: results.every((r) => r.ok),
      checks: Object.fromEntries(results.map((r) => [r.name, { ok: r.ok, seconds: r.seconds, bilan: summary(r.out), ...(r.first && { passages: 2, premier: faults(r.first).slice(0, 600) }) }])),
      counts,
    },
    null,
    2,
  ) + "\n",
);
process.exit(results.every((r) => r.ok) ? 0 : 1);
