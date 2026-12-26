/**
 * Une pièce se branche comme une balise : `id`, `data-*`, `style`, `ref` et `className` vont à sa racine,
 * et ce que « className » demande pour la place ou la taille l'emporte sur les valeurs de départ.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { filesIn, root } from "../lib-catalog.mjs";

const treeOf = (path, source) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const pascal = (name) => name.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("");
const pieces = ["sections", "cta", "effects", "agent-ui", "charts", "interactions"].flatMap((family) =>
  readdirSync(join(root, "packages/ui", family))
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => {
      const path = `packages/ui/${family}/${f}`;
      const source = readFileSync(join(root, path), "utf8");
      const tree = treeOf(f, source);
      const main = tree.statements.find((s) => ts.isFunctionDeclaration(s) && s.name?.text === pascal(f.slice(0, -4)));
      return { path, source, tree, main };
    }),
);

/** Sa balise est la couche plein écran : « className » y va au panneau, la seule part que l'on voit. */
const LAYERED = new Set(["packages/ui/interactions/sheet-drawer.tsx"]);

/** Les balises rendues à la racine, une par issue du composant. */
function rootsOf({ main }) {
  const found = [];
  const open = (e) => {
    if (ts.isParenthesizedExpression(e)) return open(e.expression);
    if (ts.isConditionalExpression(e)) return void (open(e.whenTrue), open(e.whenFalse));
    if (e.kind === ts.SyntaxKind.NullKeyword) return;
    found.push(ts.isJsxElement(e) ? e.openingElement : e);
  };
  const visit = (node) => {
    if (ts.isFunctionLike(node)) return;
    if (ts.isReturnStatement(node) && node.expression) return open(node.expression);
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(main.body, visit);
  return found;
}

test("racine : chaque pièce y pose les attributs reçus et « className »", () => {
  const wrong = [];
  for (const piece of pieces) {
    assert.ok(piece.main, `${piece.path} : fonction exportée introuvable`);
    // Un fragment (une pièce et sa fenêtre) garde ces attributs sur la balise que l'on pose dans la page.
    const roots = rootsOf(piece).flatMap((r) => (ts.isJsxFragment(r) ? r.children.filter((c) => ts.isJsxElement(c) || ts.isJsxSelfClosingElement(c)).map((c) => (ts.isJsxElement(c) ? c.openingElement : c)).slice(0, 1) : [r]));
    for (const tag of roots) {
      const line = piece.tree.getLineAndCharacterOfPosition(tag.getStart()).line + 1;
      const props = tag.attributes?.properties ?? [];
      if (!props.some((a) => ts.isJsxSpreadAttribute(a) && /rest/.test(a.expression.getText()))) wrong.push(`${piece.path}:${line} sans {...rest}`);
      if (LAYERED.has(piece.path)) assert.match(piece.source, /\$\{className\}`/, piece.path);
      else if (!props.some((a) => ts.isJsxAttribute(a) && a.name.getText() === "className" && /className/.test(a.initializer?.getText() ?? ""))) wrong.push(`${piece.path}:${line} sans className`);
    }
  }
  assert.deepEqual(wrong, []);
});

test("racine : une place ou une taille de départ n'a pas de poids, pour que « className » l'emporte", () => {
  // Dans la feuille de Tailwind, « relative » vient après « absolute », et « w-fit » après « w-80 » : écrits seuls, ils gagneraient toujours.
  const heavy = /^(?:relative|absolute|fixed|sticky|static|size-\S+|[wh]-\S+|(?:min|max)-[wh]-\S+)$/;
  const wrong = [];
  for (const piece of pieces.filter((p) => !LAYERED.has(p.path)))
    for (const tag of rootsOf(piece)) {
      const attribute = tag.attributes?.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText() === "className");
      const literal = attribute?.initializer && ts.isJsxExpression(attribute.initializer) ? attribute.initializer.expression : undefined;
      if (!literal || !ts.isTemplateExpression(literal)) continue;
      const own = [literal.head.text, ...literal.templateSpans.map((s) => s.literal.text)].join(" ").split(/\s+/);
      for (const name of own.filter((c) => heavy.test(c))) wrong.push(`${piece.path} : écrire [:where(&)]:${name}`);
    }
  assert.deepEqual(wrong, []);
});

test("racine : le type accepte les attributs de la balise", () => {
  const wrong = pieces.filter(({ source, path }) => !new RegExp(`export interface ${pascal(path.split("/").at(-1).slice(0, -4))}Props(?:<.*>)? extends [^{]*ComponentProps<`).test(source)).map((p) => p.path);
  assert.deepEqual(wrong, []);
});

/** Les types où l'on n'écrit rien. */
const TEXTLESS = new Set(["hidden", "checkbox", "radio", "range", "file", "color"]);
/** Les types possibles d'un champ : écrits sur la balise, ou dans la constante qu'elle nomme. */
function typesOf(node, source) {
  const written = node.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText() === "type")?.initializer?.getText() ?? "";
  const named = /^\{(\w+)\}$/.exec(written)?.[1];
  const code = named ? (new RegExp(`const ${named} = ([^;]+);`).exec(source)?.[1] ?? "") : written;
  return [...code.matchAll(/"([\w-]+)"/g)].map(([, type]) => type);
}

test("saisie : au doigt, un champ ou une liste s'écrit en 16 px au moins, sinon l'iPhone agrandit la page", () => {
  const wrong = [];
  // Le site et les kits ont leurs propres champs. Une vignette, elle, vit dans une carte inerte : personne n'y écrit.
  const others = ["apps/showcase/src", "packages/saas-kits"].flatMap((folder) => filesIn(folder, ".tsx")).filter((path) => !path.includes("/vignettes/")).map((path) => {
    const source = readFileSync(join(root, path), "utf8");
    return { path, source, tree: treeOf(path, source) };
  });
  const beside = (path) => others.filter((o) => dirname(o.path) === dirname(path)).map((o) => o.source);
  for (const { path, source, tree } of [...pieces, ...others]) {
    const visit = (node) => {
      if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && /^(?:input|textarea|select)$/.test(node.tagName.getText())) {
        const types = typesOf(node, source);
        if (types.length > 0 && types.every((type) => TEXTLESS.has(type))) return ts.forEachChild(node, visit);
        const written = node.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText() === "className")?.initializer?.getText() ?? "";
        // Une classe partagée par deux champs est écrite dans une constante, ici ou dans un fichier voisin.
        const shared = [...written.matchAll(/^\{(\w+)\}$|\$\{(\w+)\}/g)].map(([, alone, name]) => [source, ...beside(path)].map((text) => new RegExp(`const ${alone ?? name} = (["\`])(.*?)\\1;`).exec(text)?.[2]).find(Boolean) ?? "");
        if (![written, ...shared].some((c) => /(?:^|[\s"`:])text-(?:(?:base|lg|xl|2xl)\b|\[length:max\(1rem,)/.test(c))) wrong.push(`${path}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
      }
      ts.forEachChild(node, visit);
    };
    visit(tree);
  }
  assert.deepEqual(wrong, []);
});
