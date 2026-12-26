/** Les pages futuristes : leur fiche est complète, leurs polices sont là avec leur licence, et la copie n'a besoin de rien d'autre. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { config, filesIn, packageOf, readFonts, readPages, root } from "../lib-catalog.mjs";
import { readSites } from "../lib-sites.mjs";
import { convertClasses, wholePage } from "../lib-standalone.mjs";

const pages = readPages();
const fonts = readFonts();
const text = (path) => readFileSync(join(root, path), "utf8");
const hex = /^#[0-9a-f]{6}$/;

test("fiches : niche, direction, savoir-faire et contenus à remplacer sont écrits", () => {
  assert.ok(pages.length > 0);
  for (const p of pages) {
    for (const key of ["title", "line", "summary", "niche", "direction"]) assert.ok(p[key]?.length > 3, `${p.name} : ${key}`);
    assert.ok(p.group in config.groups.pages, `${p.name} : groupe ${p.group}`);
    assert.doesNotMatch(p.line, /\.$/, `${p.name} : la ligne finit par un point`);
    assert.ok(p.craft.length >= 3 && p.change.length >= 2, `${p.name} : savoir-faire ou contenus`);
    assert.ok(p.palette.length >= 3 && p.palette.every((c) => hex.test(c.value) && c.role), `${p.name} : palette`);
    for (const { label, href } of p.sources) assert.ok(label && href.startsWith("https://"), `${p.name} : source ${href}`);
  }
});
test("directions : aucune page ne reprend la police de titre et le fond d'une autre", () => {
  const seen = new Map();
  for (const p of pages) {
    const look = `${p.fonts[0]?.family} sur ${p.palette[0].value}`;
    assert.ok(!seen.has(look), `${p.name} et ${seen.get(look)} : ${look}`);
    seen.set(look, p.name);
  }
  const first = pages.map((p) => p.fonts[0]?.family);
  assert.equal(new Set(first).size, first.length, "deux pages ont la même police de titre");
});
test("palette : la fiche donne les couleurs de la page", () => {
  for (const p of pages) for (const { role, value } of p.palette) assert.ok(p.source.toLowerCase().includes(value), `${p.name} : ${role} ${value} n'est pas dans la page`);
});
test("polices : chaque fichier est là, et sa licence aussi ; aucune ne sert à rien", () => {
  const notices = text("apps/showcase/public/fonts/LICENSES.txt");
  // « bundled » : la police vient avec le code du site, par son paquet.
  const [ours, bundled] = [false, true].map((own) => Object.values(fonts).filter((font) => Boolean(font.bundled) === own));
  const files = ours.flatMap((font) => font.faces.map((face) => face.file));
  for (const font of bundled) assert.ok(text("apps/showcase/src/main.tsx").includes(`import "${font.package}";`), `${font.title} : le site ne la charge pas`);
  const worn = new Set([...pages, ...readSites()].flatMap((p) => p.fonts.map((f) => f.family)));
  for (const file of files) assert.ok(existsSync(join(root, "apps/showcase/public/fonts", file)), file);
  const packed = text("THIRD_PARTY_LICENSES.md");
  for (const [family, { copyright, title, bundled: own }] of Object.entries(fonts)) {
    assert.ok((own ? packed : notices).includes(copyright), `${title} : son copyright manque`);
    assert.ok(worn.has(family), `${title} : aucune page ne l'emploie`);
  }
  const sheets = text("apps/showcase/src/styles/fonts.css");
  for (const file of files) assert.ok(sheets.includes(file), `${file} n'est pas déclaré`);
  const known = new Set(files);
  const stray = readdirSync(join(root, "apps/showcase/public/fonts")).filter((f) => f.endsWith(".woff2") && !known.has(f) && !filesIn("apps/showcase", ".css").concat("apps/showcase/index.html").some((path) => text(path).includes(f)));
  assert.deepEqual(stray, [], "polices que rien n'emploie");
});
test("copie : un seul fichier, qui n'importe que React et les paquets annoncés", () => {
  for (const p of pages) {
    const code = wholePage(p);
    assert.ok(code.startsWith('"use client";\n'), p.name);
    for (const [, from] of code.matchAll(/^import (?:[^"]*? from )?"([^"]+)";$/gm)) assert.ok(["react", "react-dom"].includes(from) || p.dependencies.includes(packageOf(from)), `${p.name} importe ${from}`);
    for (const [, from] of code.matchAll(/import\("([^"]+)"\)/g)) assert.ok(p.dependencies.includes(packageOf(from)), `${p.name} charge ${from}`);
    // Une classe du thème du site ne voudrait rien dire ailleurs.
    assert.equal(convertClasses(p.source), p.source, `${p.name} emploie une classe du thème`);
    assert.doesNotMatch(p.source, /--sr-/, `${p.name} emploie une variable du site`);
  }
});
test("copie : elle garde le repli en mouvement réduit et la finesse plafonnée", () => {
  for (const p of pages) {
    const code = wholePage(p);
    assert.match(code, /prefers-reduced-motion|motion-reduce:/, `${p.name} : mouvement réduit`);
    if (/canvas/i.test(code)) assert.match(code, /Math\.min\([^)]*devicePixelRatio|devicePixelRatio[^;]*Math\.min|maxDpr/, `${p.name} : finesse de dessin`);
  }
});
