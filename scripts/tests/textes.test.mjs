/**
 * Tout texte montré ou lu à voix haute est dans une constante `LABELS` (ou `…_LABELS`) de son composant.
 * Sans cela, il ne se traduit ni avec la prop `labels`, ni dans la version anglaise.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { root } from "../lib-catalog.mjs";

const families = ["sections", "cta", "effects", "agent-ui", "charts", "interactions"];
/** Attributs dont la valeur se lit. */
const SPOKEN = new Set(["aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "alt", "placeholder", "title", "label"]);
const LETTERS = /\p{L}{2}/u;
/** Une phrase, un accent ou une apostrophe courbe : ce n'est ni une classe, ni une touche, ni un nom de variable. */
const PROSE = /[àâçéèêëîïôûùüœÀÂÇÉÈÊÎÔÛŒ’«»]|^\p{Lu}\p{Ll}+ \p{Ll}/u;
/** Écrits de la même façon dans toutes les langues de l'interface. */
const NEUTRAL = new Set(["Base UI", "Aa", "px"]);

function textsOutsideLabels(path) {
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.ES2023, true, ts.ScriptKind.TSX);
  const found = [];
  const note = (node, text) => found.push(`${relative(root, path)}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${JSON.stringify(text.trim().slice(0, 60))}`);
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && /(^|_)LABELS$/.test(node.name.text)) return;
    // Un shader est du code, commentaires compris.
    if (ts.isTemplateExpression(node) && node.head.text.startsWith("#version")) return;
    if (ts.isJsxText(node) && LETTERS.test(node.text) && !NEUTRAL.has(node.text.trim())) note(node, node.text);
    else if (ts.isJsxAttribute(node) && SPOKEN.has(node.name.getText()) && node.initializer && ts.isStringLiteral(node.initializer) && LETTERS.test(node.initializer.text)) note(node, node.initializer.text);
    else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) && LETTERS.test(node.text) && PROSE.test(node.text) && !NEUTRAL.has(node.text) && !node.text.startsWith("#version")) note(node, node.text);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

test("textes : aucun mot affiché hors de LABELS", () => {
  const found = families.flatMap((family) => {
    const folder = join(root, "packages/ui", family);
    return readdirSync(folder).filter((f) => f.endsWith(".tsx")).flatMap((f) => textsOutsideLabels(join(folder, f)));
  });
  assert.deepEqual(found, []);
});

test("langue : une date ou un nombre s'écrit dans la langue demandée, jamais dans une langue fixe", () => {
  const found = families.flatMap((family) => {
    const folder = join(root, "packages/ui", family);
    return readdirSync(folder).filter((f) => f.endsWith(".tsx")).flatMap((f) =>
      readFileSync(join(folder, f), "utf8").split("\n").flatMap((line, i) => (/"fr(-FR)?"/.test(line) && !/locale\??[:=\s]/.test(line) && !/@default/.test(line) ? [`${family}/${f}:${i + 1} ${line.trim().slice(0, 90)}`] : [])));
  });
  assert.deepEqual(found, []);
});
