/** Combien de vérifications, dans un vrai navigateur, manipulent chaque composant. Compté dans les fichiers qui les jouent, jamais écrit à la main. */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { pascal, root } from "./lib-catalog.mjs";

const read = (path) => ts.createSourceFile(path, readFileSync(join(root, path), "utf8"), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.JS);
const walk = (node, see) => {
  see(node);
  ts.forEachChild(node, (child) => walk(child, see));
};
const isCall = (node, name) => ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === name;

/** Dans les scènes du banc, quels composants montre chaque scène : directement, ou par une fonction du même fichier. */
function shownBy(path) {
  const file = read(path);
  const imported = new Set();
  const local = new Map();
  ts.forEachChild(file, (node) => {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier.text.startsWith("@/")) for (const e of node.importClause?.namedBindings?.elements ?? []) if (!e.isTypeOnly) imported.add(e.name.text);
    if (ts.isFunctionDeclaration(node) && node.name) local.set(node.name.text, node);
    if (ts.isVariableStatement(node)) for (const d of node.declarationList.declarations) if (ts.isIdentifier(d.name)) local.set(d.name.text, d);
  });
  const used = (node, seen = new Set()) => {
    walk(node, (n) => {
      if (!ts.isIdentifier(n) || seen.has(n.text)) return;
      if (imported.has(n.text)) seen.add(n.text);
      else if (local.has(n.text) && local.get(n.text) !== node) {
        seen.add(n.text);
        used(local.get(n.text), seen);
      }
    });
    return seen;
  };
  const scenes = new Map();
  walk(file, (n) => {
    if (!ts.isPropertyAssignment(n) || !(ts.isArrowFunction(n.initializer) || ts.isIdentifier(n.initializer))) return;
    const table = n.parent.parent;
    if (ts.isVariableDeclaration(table) && table.type?.getText() === "Scenes") scenes.set(n.name.text, [...used(n.initializer)].filter((name) => imported.has(name)));
  });
  return scenes;
}

/** Les attentes d'un fichier de contrôles : « expect » dans chaque appel de `scene("nom", …)`, y compris par une fonction qui l'appelle pour nous. */
function expectedBy(path, add) {
  const file = read(path);
  const count = (node) => {
    let n = 0;
    walk(node, (c) => isCall(c, "expect") && n++);
    return n;
  };
  const helpers = new Map();
  walk(file, (n) => {
    if (!ts.isVariableDeclaration(n) || !ts.isIdentifier(n.name) || !n.initializer || !ts.isArrowFunction(n.initializer)) return;
    walk(n.initializer, (c) => isCall(c, "scene") && ts.isIdentifier(c.arguments[0]) && helpers.set(n.name.text, count(c)));
  });
  walk(file, (n) => {
    if (!ts.isCallExpression(n) || !ts.isIdentifier(n.expression) || !n.arguments[0] || !ts.isStringLiteralLike(n.arguments[0])) return;
    const name = n.arguments[0].text;
    if (n.expression.text === "scene" && !/kind: "/.test(n.arguments.at(-1).getText())) add(name, count(n));
    else if (helpers.has(n.expression.text)) add(name, helpers.get(n.expression.text));
  });
}

export async function readProofs(names) {
  const found = new Map(names.map((name) => [name, 0]));
  const byExport = new Map(names.map((name) => [pascal(name), name]));
  const add = (name, n) => found.has(name) && found.set(name, found.get(name) + n);

  const shown = new Map(readdirSync(join(root, "apps/showcase/cases")).filter((f) => f.endsWith(".tsx")).flatMap((f) => [...shownBy(`apps/showcase/cases/${f}`)]));
  for (const f of readdirSync(join(root, "scripts/cases"))) {
    const { cases } = await import(`./cases/${f}`);
    for (const [title, scene, act] of cases) {
      if (!shown.has(scene)) throw new Error(`${f} : aucune scène ne s'appelle « ${scene} » (${title})`);
      for (const used of shown.get(scene)) add(byExport.get(used), act.toString().match(/\bassert\b/g)?.length ?? 1);
    }
  }
  for (const f of ["check-interactions.mjs", "check-gestures.mjs"]) expectedBy(`scripts/${f}`, add);
  // Dix mesures par effet : mémoire rendue, repos, hors de l'écran, définition.
  for (const [, name] of readFileSync(join(root, "scripts/check-effects.mjs"), "utf8").matchAll(/^ {2}\{ name: "([\w-]+)"/gm)) add(name, 10);
  return found;
}
