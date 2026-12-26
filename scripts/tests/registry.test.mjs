/** Les chiffres affichés, et les fiches que les gens installent. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { filesIn, githubRepo, root, siteOrigin } from "../lib-catalog.mjs";
import { weightOf } from "../lib-needs.mjs";
import { readProofs } from "../lib-proofs.mjs";

const json = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const { items } = json("registry/index.json");
const { counts } = json("apps/showcase/src/generated/catalog.json");

test("comptes : chaque chiffre du site est celui du registre, et celui des fichiers", () => {
  const family = (id) => items.filter((i) => i.meta?.family === id).length;
  for (const id of ["sections", "cta", "effects", "agent-ui", "charts", "interactions", "transitions", "pages", "demos", "engines", "kits", "skills"]) assert.equal(counts[id], family(id), id);
  assert.equal(counts.components, filesIn("packages/ui", ".meta.json").length);
  assert.equal(counts.transitions, filesIn("craft/transitions", "transition.css").length);
  assert.equal(counts.skills, filesIn("skills", "SKILL.md").length);
  assert.equal(counts.demos, filesIn("packages/demos", ".json").length);
  assert.equal(counts.kits, filesIn("packages/saas-kits", "kit.json").length);
  assert.equal(counts.pages, filesIn("packages/pages", "page.json").length);
});
test("comptes : aucun total n'est écrit à la main dans le site", () => {
  const totals = new Set([counts.components, counts.transitions, counts.skills, counts.evalCases].map(String));
  for (const f of filesIn("apps/showcase/src", ".tsx").filter((f) => !/demos|vignettes|generated/.test(f))) {
    const text = readFileSync(join(root, f), "utf8");
    for (const [, n] of text.matchAll(/\b(\d+) (?:composants|transitions|skills|cas d)/g)) assert.ok(!totals.has(n), `${f} écrit ${n} en dur`);
  }
});
test("fiches : chacune existe, son nom est unique et ses dépendances aussi", () => {
  assert.equal(new Set(items.map((i) => i.name)).size, items.length);
  const names = new Set(items.map((i) => i.name));
  for (const { name } of items) {
    assert.ok(existsSync(join(root, `registry/r/${name}.json`)), name);
    const item = json(`registry/r/${name}.json`);
    for (const need of item.registryDependencies ?? []) {
      const target = need.match(/^[\w.-]+\/[\w.-]+\/([\w-]+)$/)?.[1];
      assert.ok(target && names.has(target), `${name} demande ${need}`);
    }
    for (const file of item.files ?? []) assert.ok(file.content?.length > 0, `${name} : ${file.path} est vide`);
  }
});
test("fiches : chaque composant est pesé, manipulé dans un navigateur, et dit ce que l'on voit quand un moyen manque", async () => {
  const names = items.filter((i) => ["sections", "cta", "effects", "agent-ui", "charts", "interactions"].includes(i.meta?.family)).map((i) => i.name);
  const proofs = await readProofs(names);
  for (const name of names) {
    assert.ok(weightOf(name)?.first > 0, `${name} : à peser avec « pnpm weigh »`);
    assert.ok(proofs.get(name) > 0, `${name} : aucune vérification ne le manipule`);
    for (const need of json(`registry/r/${name}.json`).meta.needs ?? []) assert.ok(need.what && need.without, `${name} : ${need.what}`);
  }
});
test("fiches : une pièce exporte bien le nom que la consigne d'installation dit d'importer", () => {
  for (const { name, meta } of items.filter((i) => i.meta?.export)) assert.match(readFileSync(join(root, meta.file), "utf8"), new RegExp(`^export (?:const|function) ${meta.export}\\b`, "m"), name);
});
test("fiches : aucun chemin de machine ni adresse personnelle", () => {
  for (const { name } of items) {
    const text = readFileSync(join(root, `registry/r/${name}.json`), "utf8");
    assert.doesNotMatch(text, /\/home\/\w+|\/Users\/\w+/, name);
  }
});
test("fiches : chaque copie du registre ne renvoie qu'à sa propre adresse", () => {
  for (const [folder, start] of [["registry/r", `${githubRepo}/`], ["apps/showcase/public/registry/r", `${siteOrigin}/registry/r/`]]) {
    for (const { name } of items) for (const need of json(`${folder}/${name}.json`).registryDependencies ?? []) assert.ok(need.startsWith(start), `${folder}/${name} demande ${need}`);
  }
});
test("registry.json : la CLI y trouve chaque fiche, et des fichiers identiques à ceux du registre", () => {
  const source = json("registry.json");
  assert.ok(source.name && source.homepage);
  assert.equal(new Set(source.items.map((i) => i.name)).size, source.items.length);
  for (const item of source.items) {
    const own = json(`registry/r/${item.name}.json`);
    assert.deepEqual(item.registryDependencies, own.registryDependencies, item.name);
    assert.deepEqual(item.css, own.css, item.name);
    assert.deepEqual((item.files ?? []).map((f) => f.target), (own.files ?? []).map((f) => f.target), item.name);
    for (const [i, file] of (item.files ?? []).entries()) assert.equal(readFileSync(join(root, file.path), "utf8"), own.files[i].content, `${item.name} : ${file.path}`);
    for (const need of item.registryDependencies ?? []) assert.ok(source.items.some((x) => need === `${githubRepo}/${x.name}`), `${item.name} demande ${need}`);
  }
  for (const { name } of items) assert.ok(source.items.some((i) => i.name === name), `${name} manque dans registry.json`);
});
const settingOf = (name, env) => execFileSync(process.execPath, ["-e", `import("./scripts/lib-catalog.mjs").then((m) => console.log(m.${name}))`], { cwd: root, encoding: "utf8", env: { PATH: process.env.PATH, ...env } }).trim();
test("adresse du site : choisie, sinon celle que Cloudflare Pages donne à la construction", () => {
  assert.equal(settingOf("siteOrigin", { SILLAGE_ORIGIN: "https://sillage.example/" }), "https://sillage.example");
  const { site } = json("sillage.config.json");
  assert.equal(settingOf("siteOrigin", { CF_PAGES_URL: "https://a1b2.sillage.pages.dev" }), site.includes("localhost") ? "https://a1b2.sillage.pages.dev" : site);
});
test("adresse du dépôt : une seule valeur, que l'environnement peut remplacer le temps d'une construction", () => {
  assert.match(json("sillage.config.json").githubRepo, /^[\w.-]+\/[\w.-]+$/);
  assert.equal(settingOf("githubRepo", { SILLAGE_GITHUB_REPO: "essai/sillage" }), "essai/sillage");
  assert.equal(settingOf("rawOrigin", { SILLAGE_GITHUB_REPO: "essai/sillage" }), "https://raw.githubusercontent.com/essai/sillage/main/registry");
  assert.equal(settingOf("githubRepo", { SILLAGE_GITHUB_REPO: "" }), json("sillage.config.json").githubRepo);
});
