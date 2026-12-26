/** Deux classes Tailwind de la même sorte sur un élément : c'est l'ordre de la feuille de style qui tranche, pas celui où on les écrit. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { filesIn, root } from "../lib-catalog.mjs";

const COLOR = "(?:ink|mark|on-mark|good|bad|warn|paper|card|lift|surface|rule|edge|veil|transparent|current|white|black|inherit)(?:$|-|/)|\\(--|\\[#";
/** Chaque sorte ne règle qu'une propriété. `p-4 px-2` n'en est pas une : la feuille range toujours `px` après `p`. */
const KINDS = Object.entries({
  "-?m$1-": ["", "t", "r", "b", "l", "x", "y", "s", "e"],
  "p$1-": ["", "t", "r", "b", "l", "x", "y", "s", "e"],
  "$1-": ["w", "h", "min-w", "min-h", "max-w", "max-h", "size", "gap(?!-[xy])", "gap-x", "gap-y", "leading", "tracking", "items", "self", "z", "opacity", "grid-cols", "duration", "whitespace", "aspect"],
  "$1": [
    "text-(?:xs|sm|base|lg|\\dxl|xl|\\[(?:\\d|clamp|min|max|calc|length))", `text-(?:${COLOR})`, `bg-(?:${COLOR})`, `border-(?:${COLOR})`, "justify-(?!items|self)", "rounded(?:$|-(?![trblse]{1,2}(?:-|$)))",
    "font-(?:thin|light|normal|medium|semibold|bold|black|\\[?\\d)", "(?:static|fixed|absolute|relative|sticky)$", "(?:block|inline|flex|grid|inline-flex|inline-block|inline-grid|hidden|contents)$", "flex-(?:row|col)",
  ],
}).flatMap(([shape, names]) => names.map((name) => new RegExp(`^${shape.replace("$1", name)}`)));

/** « sm:hover:px-4 » : la condition, puis la classe. */
const cut = (one) => {
  const at = one.replace(/\[[^\]]*\]|\([^)]*\)/g, (inside) => "_".repeat(inside.length)).lastIndexOf(":");
  return [one.slice(0, at + 1), one.slice(at + 1)];
};
function clash(classes) {
  const seen = new Map();
  const found = [];
  for (const one of classes) {
    // Un « ! » dit que l'on tranche soi-même.
    if (one.endsWith("!")) continue;
    const [when, own] = cut(one);
    const kind = KINDS.findIndex((shape) => shape.test(own));
    if (kind < 0) continue;
    const before = seen.get(`${when} ${kind}`);
    if (before && before !== one) found.push(`${before} et ${one}`);
    seen.set(`${when} ${kind}`, one);
  }
  return found;
}

/** Les classes toujours présentes, et celles qui dépendent d'une condition, une liste par issue. */
function read(node, known, depth = 0) {
  const none = { always: [], either: [] };
  if (!node || depth > 5) return none;
  if (ts.isStringLiteralLike(node)) return { always: node.text.split(/\s+/).filter(Boolean), either: [] };
  if (ts.isParenthesizedExpression(node) || ts.isJsxExpression(node)) return read(node.expression, known, depth);
  if (ts.isIdentifier(node)) return read(known.get(node.text), known, depth + 1);
  if (ts.isConditionalExpression(node)) {
    const sides = [node.whenTrue, node.whenFalse].map((side) => read(side, known, depth));
    return { always: [], either: sides.flatMap((side) => [side.always, ...side.either.map((more) => [...side.always, ...more])]) };
  }
  if (!ts.isTemplateExpression(node)) return none;
  const all = { always: [], either: [] };
  let glued = false;
  for (const [i, text] of [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].entries()) {
    const words = text.split(/\s+/);
    // Un mot collé à une valeur, « bg-${tone} », n'est pas une classe entière.
    if (glued) words.shift();
    glued = !/\s$/.test(text) && text !== "";
    if (glued && i < node.templateSpans.length) words.pop();
    all.always.push(...words.filter(Boolean));
    const span = node.templateSpans[i];
    if (!span) continue;
    const inside = read(span.expression, known, depth);
    all.always.push(...inside.always);
    all.either.push(...inside.either);
  }
  return all;
}

const files = ["packages/ui", "packages/pages", "packages/saas-kits", "apps/showcase/src"].flatMap((folder) => filesIn(folder, ".tsx"));
test("aucun élément ne porte deux classes qui se contredisent", () => {
  assert.ok(files.length > 300, `${files.length} fichiers`);
  const wrong = [];
  for (const path of files) {
    const tree = ts.createSourceFile(path, readFileSync(join(root, path), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const known = new Map();
    const each = (node, act) => {
      act(node);
      ts.forEachChild(node, (child) => each(child, act));
    };
    each(tree, (node) => ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && !known.has(node.name.text) && known.set(node.name.text, node.initializer));
    each(tree, (node) => {
      if (!ts.isJsxAttribute(node) || node.name.getText() !== "className" || !node.initializer) return;
      const { always, either } = read(node.initializer, known);
      const found = new Set([always, ...either.map((more) => [...always, ...more])].flatMap(clash));
      if (found.size) wrong.push(`${path}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1} : ${[...found].join(", ")}`);
    });
  }
  assert.deepEqual(wrong, []);
});
test("la contradiction se voit, une classe qui s'impose passe", () => {
  assert.deepEqual(clash(["items-start", "items-center"]), ["items-start et items-center"]);
  for (const fine of [["text-sm", "text-ink", "sm:text-base"], ["p-4", "px-2", "[:where(&)]:w-80", "w-full"], ["py-2.5", "py-1.5!"]]) assert.deepEqual(clash(fine), []);
});
