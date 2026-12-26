/** Les textes anglais des composants : complets, à leur place, et sans reste de français. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { readComponents, root } from "../lib-catalog.mjs";
import { english, figures, flat, shows, unitsOf } from "../lib-english.mjs";
import { hunksOf, inEnglish, translated } from "../lib-standalone.mjs";
import { load } from "./load-component.mjs";

const { inEnglish: swapped, plainOf } = await load("apps/showcase/src/lib/snippet.ts");
const components = readComponents();
/** Les tables de textes d'un fichier : leur clé dans labels.en.ts, et leurs entrées dans l'ordre. */
function tables({ name, path, source }) {
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  return tree.statements
    .filter(ts.isVariableStatement)
    .flatMap((s) => [...s.declarationList.declarations])
    .filter((d) => d.name.text?.endsWith("LABELS"))
    .map((d) => ({ key: d.name.text === "LABELS" ? name : `${name}/${d.name.text}`, names: d.initializer.properties.map((p) => p.name.text), text: d.initializer.getText(tree) }));
}

test("chaque table de textes a son anglais, avec les mêmes entrées dans le même ordre", () => {
  const known = components.flatMap(tables);
  assert.deepEqual([...translated].sort(), known.map((t) => t.key).sort(), "une table de trop, ou une pièce qui n'existe plus");
  for (const c of components) assert.deepEqual(tables(inEnglish(c)).map((t) => [t.key, t.names]), tables(c).map((t) => [t.key, t.names]), c.name);
});
test("aucun mot français ne reste dans une pièce anglaise", () => {
  const wrong = [];
  for (const c of components) {
    const own = inEnglish(c);
    if (own.source.includes("fr-FR")) wrong.push(`${c.name} : la langue des nombres est restée française`);
    if (/\\u00a0[:;!?]/.test(own.source)) wrong.push(`${c.name} : une espace française devant un signe`);
    for (const { key, text } of tables(own)) {
      const said = text.replace(/\/\*[\s\S]*?\*\//g, "");
      const found = said.match(/[éèàùçêôîâœ«»]|\b(?:une?|les?|des|du|dans|avec|sur|aucune?|votre|vos|cette|ligne|jour|mois)\b/i);
      if (found) wrong.push(`${key} : « ${said.slice(Math.max(0, found.index - 20), found.index + 30).replaceAll("\n", " ")} »`);
    }
  }
  assert.deepEqual(wrong, []);
});
test("aucune phrase française ne reste dans ce que le registre anglais fait copier", () => {
  const words = /(?<![\p{L}/.-])(?:une?|le|la|les|des|du|de|et|est|sont|par|aux?|ce|cette|il|elle|qui|que|dans|avec|pour|sur|sans|plus|chaque|puis|jamais)(?![\p{L}/-])|[«»]|(?<!\p{L})(?:l|d|qu|n|s|c|j)['’](?=[a-zéèêàâîôû])/giu;
  /** Ce site reconnaît la langue d'un texte : ses listes de mots, et la phrase qu'il essaie, restent dans leur langue. */
  const POLYGLOT = "packages/saas-sites/herbier/page.tsx";
  const spoken = (path, line) => path === POLYGLOT && /^\s*\["(?:French|Spanish|Italian|German|Portuguese|Dutch)", "|useState\("Il pleut sur la mer/.test(line);
  /** Un terme de droit français se cite en italique ; une adresse, un motif de recherche et un code de pays ne sont pas des mots. */
  const bare = (line) => line.replace(/\*[^*]+\*|https?:\S+|\/\^?[^/]*\\s[^/]*\/\w*|\b[A-Z]{2}\b/g, "");
  const french = (folder) =>
    readdirSync(join(root, folder))
      .filter((name) => name.endsWith(".json"))
      .flatMap((name) => (JSON.parse(readFileSync(join(root, folder, name), "utf8")).files ?? []).flatMap(({ path, content }) => content.split("\n").filter((line) => !spoken(path, line) && new Set(bare(line).toLowerCase().match(words)).size > 2).map((line) => `${path} : ${line.trim().slice(0, 120)}`)));
  assert.deepEqual([...new Set(french("registry/r/en"))], []);
  assert.ok(french("registry/r").length > 5000, "le même contrôle voit bien le français là où il est");
});
test("la fiche anglaise s'installe aux mêmes places que la française", () => {
  const read = (path) => JSON.parse(readFileSync(join(root, "registry/r", path), "utf8"));
  const places = (item) => (item.files ?? []).map((f) => f.target);
  for (const { name, path, source } of components) {
    const [fr, en] = [read(`${name}.json`), read(`en/${name}.json`)];
    assert.deepEqual(places(en), places(fr), name);
    assert.ok(en.meta.prompt.includes(`/en/${name}\n`), `${name} : le prompt anglais installe la version française`);
    if (source.includes("const LABELS")) assert.ok(en.files[0].content !== fr.files[0].content || inEnglish({ name, path, source, shared: [] }).source === source, `${name} : même contenu dans les deux langues`);
  }
  for (const file of readdirSync(join(root, "registry/r/en")).filter((f) => f.startsWith("set-")))
    for (const url of read(`en/${file}`).registryDependencies) assert.match(url, /^[\w.-]+\/[\w.-]+\/en\/[\w-]+$/, file);
});
test("le site : une pièce qui parle change bien de langue", () => {
  const folder = join(root, "apps/showcase/src/generated/items");
  let changed = 0;
  for (const file of readdirSync(folder).filter((f) => f.startsWith("components."))) {
    const { name, bodyHtml, english } = JSON.parse(readFileSync(join(folder, file), "utf8"));
    if (!english.length) continue;
    changed++;
    const own = plainOf(swapped(bodyHtml, english));
    assert.ok(own !== plainOf(bodyHtml) && !own.includes("fr-FR"), name);
  }
  assert.ok(changed > 80, `${changed} pièces changent`);
});
test("ce qui se lit est repéré, ce qui sert au code ne l'est pas", () => {
  for (const text of ["Adresse e-mail", "Devis 2026-118", "184 lignes", "Envoi", "déjà", "à", "Lit src/billing", 'label="Exemplaires"', "<b>Votre titre</b>"]) assert.ok(shows(text), text);
  for (const text of ["p-4 text-sm", "flex items-center gap-2", "pending", "/plates/caldeira.webp", "npx shadcn@latest add sillage", "#f4f1ea", "200ms ease-out", "image/webp", 'id="Suivi"', "3"]) assert.ok(!shows(text), text);
});
test("un mot français seul est repéré, même sans accent ni majuscule", () => {
  // « 129 composants » : le mot est à part de son nombre, et ressemble à une étiquette de code.
  for (const text of ["composants", "visiteurs", "moteurs"]) assert.ok(shows(text), text);
  for (const text of ["components", "visitors", "engines"]) assert.ok(!shows(text), text);
});
test("un texte est repéré là où le code le cache", () => {
  const keys = (path, source) => flat(unitsOf(path, source)).map((unit) => unit.key);
  const demo = 'const DATA = { achat: 1 };\nexport default defineDemo({ controls: { way: { options: ["achat", "aucune"] } } });';
  assert.deepEqual(keys("apps/showcase/src/demos/x.demo.tsx", demo), ["achat", "achat", "aucune"], "un choix affiché tel quel, et la clé qu'il ouvre");
  assert.deepEqual(keys("apps/showcase/src/ui/x.tsx", 'const a = <img loading="lazy" alt="Un lac" />; const b = { loading: "Envoi" }; const c = { id: "Envoi" };'), ["Un lac", "Envoi"]);
  assert.deepEqual(keys("apps/showcase/src/ui/x.tsx", "const a = `${n} sur ${total}`; const b = `${n} à ${m}`; const c = `${x}-${y}`;"), ["${n} sur ${total}", "${n} à ${m}"]);
  assert.deepEqual(keys("packages/ui/charts/x.meta.json", JSON.stringify({ name: "x", usage: '<X label="Ventes" id="Ventes" />' })), ["Ventes"]);
  assert.deepEqual(keys("packages/ui/lib/x.ts", "// eslint-disable-next-line no-console\n// Une phrase\n// en deux lignes.\nconst a = 1;"), ["Une phrase\nen deux lignes."]);
  const region = "// #region exemple\n// Vos commandes.\nconst A = 1;\n// #endregion\n// Une note pour nous.\n";
  assert.deepEqual(keys("apps/showcase/src/demos/x.demo.tsx", region), ["Vos commandes."], "seul ce qui se copie change de langue");
});
test("un commentaire est repéré même au tout début d'un gabarit", () => {
  const keys = (path, source) => unitsOf(path, source).map((unit) => unit.key);
  assert.deepEqual(keys("apps/showcase/src/lib/x.ts", "const a = `// Pièce ${title}. Licence libre.`;"), ["// Pièce ${title}. Licence libre."]);
  assert.deepEqual(keys("packages/pages/x/page.tsx", "const a = `// Une étoffe, vue de biais.\n  float x = ${n};`;"), ["Une étoffe, vue de biais."]);
  // Un chemin et une adresse ne se lisent pas.
  assert.deepEqual(keys("apps/showcase/src/lib/x.ts", "const a = `/registry/r/${name}.json`, b = `//cdn.example/${name} (${size})`;"), []);
});
test("un mot court prend le sens de la page où il se lit", () => {
  const word = (path) => english(path, 'const a = { label: "Entrée" };', []);
  assert.match(word("packages/pages/modular-synth/page.tsx"), /"Input"/, "une prise, sur le synthétiseur");
  assert.match(word("packages/pages/quant-fund/page.tsx"), /"Enter"/, "la touche, partout ailleurs");
  const jewels = (file) => english(`packages/pages/watch-atelier/${file}`, file.endsWith("json") ? '{ "role": "Rubis" }' : 'const a = ["Rubis"];', []);
  assert.match(jewels("page.tsx"), /"Jewels"/, "les pierres du mouvement");
  assert.match(jewels("page.json"), /"Ruby"/, "la couleur, dans la fiche de la même page");
});
test("un nombre s'écrit à l'anglaise, au milieu d'une phrase on n'y touche pas", () => {
  const cases = [['"1 240,50 €"', '"€1,240.50"'], ['"38 %"', '"38%"'], ['"-3,2 %"', '"-3.2%"'], ['"12 j"', '"12 d"'], ['"4 Mo"', '"4 MB"'], [">1 240 €<", ">€1,240<"], ["`${v} €`", "`€${v}`"], ["`${v} k€`", "`€${v}K`"], ["`${v} %`", "`${v}%`"], ['"218,00 € de port"', '"218,00 € de port"']];
  for (const [from, to] of cases) {
    assert.equal(figures(from), to);
    assert.equal(figures(from.replaceAll(" ", "\u00a0")), to.replaceAll(" ", to === from ? "\u00a0" : " "), "espace insécable");
  }
});
test("lignes à changer : appliquées, elles rendent toujours le second texte", () => {
  const cases = [["a\nb\nc\nd", "a\nB\nB2\nc\nd"], ["a\nb\nc", "a\nc"], ["", "x"], ["x\ny", ""], ["a\nb\na\nb\nc", "a\nb\nc"], ["même", "même"]];
  for (const [before, after] of cases) {
    const lines = before.split("\n");
    for (const [at, cut, put] of hunksOf(before, after).toReversed()) lines.splice(at, cut, ...put);
    assert.equal(lines.join("\n"), after, JSON.stringify(before));
  }
  assert.deepEqual(hunksOf("même", "même"), []);
});
