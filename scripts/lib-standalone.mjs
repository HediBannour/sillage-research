/**
 * Ce qui sort du dépôt pour entrer dans un projet React 19 et Tailwind v4, sans rien y changer d'autre.
 *
 *  - les utilitaires du thème deviennent des utilitaires standards : `bg-surface` → `bg-(--sr-surface)`.
 *    Aucun @theme ne part : les tailles, les polices et les couleurs de Tailwind restent celles du projet ;
 *  - les variables portent :where(:root), dans @layer base : celles du projet, si elles existent, l'emportent toujours.
 *
 * Trois formes : `published`, un fichier du registre, à sa place dans un dossier « sillage » ;
 * `standalone`, un composant et ses outils en un seul fichier, avec les seules variables qu'il emploie ;
 * `wholePage`, une page ou un site entier en un seul fichier. Il a sa propre palette : aucune variable du dépôt ne part avec lui.
 */
import { readFileSync } from "node:fs";
import { basename, dirname, join, normalize } from "node:path";
import ts from "typescript";
import { readProps, readTypes, root } from "./lib-catalog.mjs";

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const tokensCss = strip(readFileSync(join(root, "craft/tokens.css"), "utf8"));
const themeCss = strip(readFileSync(join(root, "craft/theme.css"), "utf8"));

const declarations = (body) => [...body.matchAll(/(--sr-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].replace(/\s+/g, " ").trim()]);
/** Contenu de chaque bloc `sélecteur { … }` du fichier, media query comprise. */
const block = (re) => {
  const start = tokensCss.search(re);
  if (start < 0) throw new Error(`Bloc de tokens introuvable : ${re}`);
  const open = tokensCss.indexOf("{", tokensCss.indexOf("--sr-", start) - 80 > start ? start : start);
  return declarations(tokensCss.slice(open + 1, tokensCss.indexOf("}", tokensCss.indexOf("--sr-", open))));
};
const base = new Map(block(/:root\s*\{\s*--sr-/));
const calm = new Map(block(/\[data-motion="reduce"\]\s*\{/));
// Les polices du dépôt ne voyagent pas : ailleurs, ce sont celles du projet.
base.set("--sr-font-sans", "var(--font-sans, system-ui, sans-serif)");
base.set("--sr-font-code", "var(--font-mono, ui-monospace, monospace)");
/** Le mode sombre de shadcn est une classe, celui du dépôt un attribut. Sans poids : ce que le projet pose sur ces mêmes éléments l'emporte. */
const LIGHT = ':where(.light, [data-mode="light"])';
const DARK = ':where(.dark, [data-mode="dark"])';
const AUTO = ':where([data-mode="auto"])';
/** Les couleurs qu'une marque peut reprendre, avec leur valeur d'origine en clair et en sombre. */
export const paletteOf = (names) =>
  Object.fromEntries(names.map((name) => {
    const value = base.get(`--sr-${name}`);
    if (!value?.startsWith("light-dark(")) throw new Error(`--sr-${name} n'a pas deux valeurs`);
    return [name, [sideOf(value, false), sideOf(value, true)]];
  }));
/** Une valeur dans un seul mode : `light-dark(a, b)` rend a, ou b. */
export function sideOf(value, dark) {
  const at = value.indexOf("light-dark(");
  if (at < 0) return value;
  const from = at + "light-dark(".length;
  let depth = 0;
  let comma = -1;
  let end = from;
  for (; end < value.length && !(value[end] === ")" && depth === 0); end++) {
    if (value[end] === "(") depth++;
    else if (value[end] === ")") depth--;
    else if (value[end] === "," && depth === 0) comma = end;
  }
  return value.slice(0, at) + value.slice(...(dark ? [comma + 1, end] : [from, comma])).trim() + sideOf(value.slice(end + 1), dark);
}

// --- Utilitaires du thème --------------------------------------------------
const theme = Object.fromEntries([...themeCss.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const names = (prefix) => Object.keys(theme).filter((k) => k.startsWith(prefix) && !k.includes("--")).map((k) => k.slice(prefix.length));
const any = (list) => `(${list.sort((a, b) => b.length - a.length).join("|")})`;
const variable = (key) => theme[key].match(/^var\((--sr-[\w-]+)\)$/)?.[1];
const COLOR = new RegExp(`^(bg|text|border(?:-[xytrblse])?|outline|ring|fill|stroke|accent|caret|decoration|divide|placeholder|from|via|to|shadow)-${any(names("color-"))}(\\/.+)?$`);
const SIZE = new RegExp(`^text-${any(names("text-"))}(\\/.+)?$`);
const FONT = new RegExp(`^font-${any(names("font-"))}$`);
const RADIUS = new RegExp(`^(rounded(?:-[a-z]{1,2})?)-${any(names("radius-"))}$`);
const EASE = new RegExp(`^ease-${any(names("ease-"))}$`);

function utility(name) {
  let m;
  if ((m = name.match(COLOR))) return `${m[1]}-(${variable(`color-${m[2]}`)})${m[3] ?? ""}`;
  if ((m = name.match(SIZE))) return `text-(length:${variable(`text-${m[1]}`)})${m[2] ?? `/[${theme[`text-${m[1]}--line-height`]}]`}`;
  if ((m = name.match(FONT))) return `font-(family-name:${variable(`font-${m[1]}`)})`;
  if ((m = name.match(RADIUS))) return `${m[1]}-(${variable(`radius-${m[2]}`)})`;
  if ((m = name.match(EASE))) return `ease-(${variable(`ease-${m[1]}`)})`;
  if (name === "shadow-float") return "shadow-(--sr-float)";
  return name;
}
/** Une classe : variantes, puis nom, puis `!`. Les deux-points entre crochets ou parenthèses ne séparent rien. */
const klass = (token) => {
  let depth = 0;
  let cut = 0;
  for (let i = 0; i < token.length; i++) {
    if ("[(".includes(token[i])) depth++;
    else if ("])".includes(token[i])) depth--;
    else if (token[i] === ":" && depth === 0) cut = i + 1;
  }
  const bang = token.endsWith("!") ? "!" : "";
  return token.slice(0, cut) + utility(token.slice(cut, bang ? -1 : undefined)) + bang;
};
export const convertClasses = (text) => text.replace(/[^\s"'`]+/g, klass);

// --- Fichiers du registre --------------------------------------------------
/** Où chaque fichier arrive : toujours dans un dossier « sillage », pour ne jamais écraser celui du projet. */
const PLACES = [
  [/^packages\/ui\/(sections|cta|effects|agent-ui|charts|interactions)\//, "components/sillage/$1/"],
  [/^packages\/ui\/(lib|hooks)\//, "$1/sillage/"],
  [/^packages\/saas-kits\/([\w-]+)\/src\//, "components/sillage/kits/$1/"],
  [/^packages\/pages\/lib\//, "lib/sillage/pages/"],
  [/^packages\/pages\/([\w-]+)\/page\.tsx$/, "components/sillage/pages/$1.tsx"],
  [/^packages\/saas-sites\/([\w-]+)\/page\.tsx$/, "components/sillage/sites/$1.tsx"],
];
export function placeOf(path) {
  const found = PLACES.find(([from]) => from.test(path));
  if (!found) throw new Error(`${path} : aucune place prévue dans un projet`);
  return path.replace(...found);
}
/** L'import tel qu'il s'écrit une fois la pièce installée : `@/components/sillage/charts/bar-chart`. */
export const importOf = (path) => `@/${placeOf(path).replace(/\.tsx?$/, "")}`;

/** Un outil partagé sert à dix pièces : le lire une fois suffit. */
const remembered = (work) => {
  const known = new Map();
  return (path, source, ...rest) => {
    const key = `${path}\n${rest.join()}\n${source}`;
    if (!known.has(key)) known.set(key, work(path, source, ...rest));
    return known.get(key);
  };
};
/** Le fichier tel qu'il s'installe : classes standards, imports vers les places d'arrivée. */
export const published = remembered((path, source) => {
  const tree = parse(path, source);
  const edits = classEdits(tree);
  for (const node of tree.statements) {
    if (!(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) || !node.moduleSpecifier) continue;
    const from = node.moduleSpecifier.text;
    // Dans un kit, un fichier voisin reste voisin ; un composant du dépôt s'écrit « @/charts/… ».
    const target = from.startsWith("@/") ? join("packages/ui", from.slice(2)) : /^\.\.?\//.test(from) && /^packages\/(?:ui|pages)\//.test(path) ? normalize(join(dirname(path), from)) : null;
    if (target) edits.push([node.moduleSpecifier.getStart(tree), node.moduleSpecifier.getEnd(), `"${importOf(target)}"`]);
  }
  return apply(source, edits);
});

// --- Fusion ----------------------------------------------------------------
const parse = (path, source) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
/** Les noms que déclare une variable, même prise dans un tableau ou un objet : « const [X, Y] = … ». */
const bound = (name) => (ts.isIdentifier(name) ? [name.text] : name.elements.flatMap((e) => (ts.isBindingElement(e) ? bound(e.name) : [])));
const topNames = (tree) =>
  tree.statements.flatMap((s) =>
    ts.isVariableStatement(s)
      ? s.declarationList.declarations.flatMap((d) => bound(d.name))
      : "name" in s && s.name && ts.isIdentifier(s.name) ? [s.name.text] : [],
  );
const apply = (source, edits) => {
  let text = source;
  for (const [from, to, next] of edits.sort((a, b) => b[0] - a[0])) text = text.slice(0, from) + next + text.slice(to);
  return text;
};

// --- Textes anglais ----------------------------------------------------------
const ENGLISH = "packages/ui/labels.en.ts";
/** Les textes anglais de chaque pièce, tels qu'ils sont écrits : « approval-card », ou « copy-agent-prompt-button/PROMPT_LABELS ». */
const englishTexts = (() => {
  const source = readFileSync(join(root, ENGLISH), "utf8");
  const tree = parse(ENGLISH, source);
  const texts = new Map();
  const add = (key, node) => {
    const text = (ts.isSatisfiesExpression(node) ? node.expression : node).getText(tree);
    const margin = /\n( *)\S.*$/.exec(text)?.[1].length ?? 0;
    texts.set(key, text.replace(new RegExp(`\\n {${margin}}`, "g"), "\n"));
  };
  for (const { name, initializer } of tree.statements.filter(ts.isVariableStatement).flatMap((s) => [...s.declarationList.declarations]))
    if (name.text === "EN") for (const piece of initializer.properties) add(piece.name.text, piece.initializer);
    else if (name.text === "EN_PROMPT") add("copy-agent-prompt-button/PROMPT_LABELS", initializer);
  return texts;
})();
/** Les pièces que labels.en.ts traduit. */
export const translated = [...englishTexts.keys()];

/** Le code d'une pièce, avec ses textes d'interface anglais : ses mots, ses nombres, ses dates et sa ponctuation. */
export function labelsInEnglish(path, source) {
  const piece = basename(path).replace(/\.tsx?$/, "");
  const tree = parse(path, source);
  const edits = [];
  for (const { name, initializer } of tree.statements.filter(ts.isVariableStatement).flatMap((s) => [...s.declarationList.declarations])) {
    if (!ts.isIdentifier(name) || !name.text.endsWith("LABELS")) continue;
    const key = name.text === "LABELS" ? piece : `${piece}/${name.text}`;
    if (!englishTexts.has(key)) throw new Error(`${path} : ${name.text} n'a pas ses textes anglais. Les ajouter sous « ${key} » dans ${ENGLISH}.`);
    edits.push([initializer.getStart(tree), initializer.getEnd(), englishTexts.get(key)]);
  }
  // « Retirer : note.md » a une espace avant les deux-points, « Remove: note.md » n'en a pas.
  return apply(source, edits).replaceAll('"fr-FR"', '"en-US"').replaceAll("\\u00a0:", ":");
}
export function inEnglish(component) {
  const source = labelsInEnglish(component.path, component.source);
  return { ...component, source, props: readProps(source, component.name), types: readTypes(source, component.name, component.shared) };
}

/** Ce qui sépare deux versions d'un code, par groupes de lignes : [première ligne, combien partent, celles qui viennent]. */
export function hunksOf(before, after) {
  const [a, b] = [before.split("\n"), after.split("\n")];
  const hunks = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    // Les deux textes se rejoignent à la première suite de trois lignes communes, ou à la fin.
    let [p, q] = [a.length, b.length];
    search: for (let far = 1; far <= a.length - i + (b.length - j); far++)
      for (let x = Math.max(0, far - (b.length - j)); x <= Math.min(far, a.length - i); x++) {
        const y = far - x;
        if ([0, 1, 2].every((n) => a[i + x + n] === b[j + y + n])) {
          [p, q] = [i + x, j + y];
          break search;
        }
      }
    hunks.push([i, p - i, b.slice(j, q)]);
    [i, j] = [p, q];
  }
  return hunks;
}

/** Les textes du code dont les classes changent. Les imports n'en ont pas. */
function classEdits(tree) {
  const edits = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const raw = node.getText(tree);
      const next = convertClasses(raw);
      if (next !== raw) edits.push([node.getStart(tree), node.getEnd(), next]);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return edits;
}

/** Un fichier sans ses imports ni la directive "use client", classes réécrites, et ce qu'il importait. `inner` : fichier partagé, dont les exports deviennent locaux. */
const cleaned = remembered((path, source, inner) => {
  const tree = parse(path, source);
  const edits = classEdits(tree);
  const imports = [];
  for (const node of tree.statements) {
    // La directive ne vaut qu'en première ligne : le fichier assemblé porte la sienne.
    if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) edits.push([node.getFullStart(), node.getEnd(), ""]);
    else if (ts.isImportDeclaration(node)) {
      const from = node.moduleSpecifier.text;
      edits.push([node.getFullStart(), node.getEnd(), ""]);
      if (from.startsWith(".")) continue;
      const clause = node.importClause;
      if (clause?.name || !clause?.namedBindings || !ts.isNamedImports(clause.namedBindings)) throw new Error(`${path} : import nommé attendu depuis ${from}`);
      imports.push([from, clause.namedBindings.elements.map((e) => (clause.isTypeOnly || e.isTypeOnly ? "type " : "") + e.name.text)]);
    } else if (inner) {
      const mark = ts.canHaveModifiers(node) ? ts.getModifiers(node)?.find((m) => m.kind === ts.SyntaxKind.ExportKeyword) : undefined;
      if (mark) edits.push([mark.getStart(tree), mark.getEnd() + 1, ""]);
    }
  }
  return { text: apply(source, edits).trim(), imports };
});
/** Le même texte, ses imports ajoutés à ceux du fichier assemblé. */
function clean(path, source, imports, inner) {
  const file = cleaned(path, source, inner);
  for (const [from, names] of file.imports) imports.set(from, new Set([...(imports.get(from) ?? []), ...names]));
  return file.text;
}

/** Pose <Tokens /> dans chaque rendu du composant principal. */
function dress(source, name) {
  const tree = parse("c.tsx", source);
  const edits = [];
  const main = tree.statements.find((s) => ts.isFunctionDeclaration(s) && s.name?.text === name);
  if (!main?.body) throw new Error(`${name} : fonction exportée introuvable`);
  const visit = (node) => {
    if (ts.isFunctionLike(node)) return;
    if (ts.isReturnStatement(node) && node.expression && node.expression.kind !== ts.SyntaxKind.NullKeyword) {
      const inner = ts.isParenthesizedExpression(node.expression) ? node.expression.expression : node.expression;
      const jsx = ts.isJsxElement(inner) || ts.isJsxSelfClosingElement(inner) || ts.isJsxFragment(inner);
      const pad = " ".repeat(tree.getLineAndCharacterOfPosition(node.getStart(tree)).character);
      const text = inner.getText(tree).replaceAll("\n", "\n  ");
      edits.push([node.getStart(tree), node.getEnd(), `return (\n${pad}  <>\n${pad}    <Tokens />\n${pad}    ${jsx ? text : `{${text}}`}\n${pad}  </>\n${pad});`]);
      return;
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(main.body, visit);
  if (edits.length === 0) throw new Error(`${name} : aucun rendu`);
  return apply(source, edits);
}

/** Variables employées par un texte, avec celles dont elles dépendent. */
export function usedTokens(text) {
  const wanted = new Set();
  const add = (name) => {
    if (wanted.has(name) || !base.has(name)) return;
    wanted.add(name);
    for (const [, next] of base.get(name).matchAll(/var\((--sr-[\w-]+)/g)) add(next);
  };
  for (const [, name, dynamic] of text.matchAll(/(--sr-[\w-]+)(\$\{)?/g)) {
    if (!dynamic) add(name);
    // Nom construit à l'exécution (`--sr-depth-${n}`) : toute la série part avec.
    else for (const key of base.keys()) if (key.startsWith(name)) add(key);
  }
  return [...base.keys()].filter((k) => wanted.has(k));
}
const pick = (keys, of) => Object.fromEntries(keys.map((k) => [k, of(k)]));
/** Mouvement réduit. « html » passe devant :where(:root) quel que soit l'ordre des règles, et derrière :root, celui du projet. */
const calmRules = (keys) => {
  const slow = keys.filter((k) => calm.has(k));
  const values = pick(slow, (k) => calm.get(k));
  return slow.length ? { "@media (prefers-reduced-motion: reduce)": { html: values }, '[data-motion="reduce"]': values } : {};
};
/**
 * Les variables d'une fiche installable, au format « css » de shadcn. Chaque mode a ses valeurs écrites :
 * light-dark() ne survit pas à tous les outils qui traduisent le CSS d'un projet, un conteneur clair dans une page sombre non plus.
 */
export function tokenRules(text) {
  const keys = text === undefined ? [...base.keys()] : usedTokens(text);
  const paired = keys.filter((k) => base.get(k).includes("light-dark("));
  const flat = keys.filter((k) => !paired.includes(k));
  const side = (dark) => pick(paired, (k) => sideOf(base.get(k), dark));
  return {
    "@layer base": {
      ":where(:root)": { ...pick(flat, (k) => base.get(k)), ...side(false) },
      ...(paired.length && { [LIGHT]: { "color-scheme": "light", ...side(false) }, [DARK]: { "color-scheme": "dark", ...side(true) } }),
      ...(text === undefined || text.includes("data-mode") ? { [AUTO]: { "color-scheme": "light dark", ...side(false) }, "@media (prefers-color-scheme: dark)": { [AUTO]: side(true) } } : {}),
      ...calmRules(keys),
    },
  };
}
const write = (rules, pad) =>
  Object.entries(rules)
    .map(([key, value]) => (typeof value === "string" ? `${pad}${key}: ${value};` : `${pad}${key} {\n${write(value, `${pad}  `)}\n${pad}}`))
    .join("\n");
/** Les mêmes, dans un fichier copié : personne ne traduit ce CSS, light-dark() y tient en une ligne par couleur. */
export function tokenCss(text, pad = "  ") {
  const keys = usedTokens(text);
  const modes = text.includes("data-mode") ? { [LIGHT]: { "color-scheme": "light" }, [DARK]: { "color-scheme": "dark" }, [AUTO]: { "color-scheme": "light dark" } } : { ":where(.dark)": { "color-scheme": "dark" } };
  return write({ "@layer base": { ":where(:root)": pick(keys, (k) => base.get(k)), ...modes, ...calmRules(keys) } }, pad);
}

/** Le nom d'une propriété n'est pas un usage : « THREE.Shape » ne demande pas le type « Shape ». */
const key = (n) => (ts.isPropertyAccessExpression(n) || ts.isPropertyAssignment(n) || ts.isPropertySignature(n) || ts.isMethodDeclaration(n) || ts.isMethodSignature(n) || ts.isPropertyDeclaration(n) || ts.isJsxAttribute(n) ? n.name : ts.isQualifiedName(n) ? n.right : ts.isBindingElement(n) ? n.propertyName : undefined);
/** Les noms qu'un nœud déclare pour son propre usage : variables, paramètres, fonctions et types. */
const declared = (n) =>
  ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n) ? bound(n.name)
    : (ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isClassLike(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isTypeParameterDeclaration(n)) && n.name ? [n.name.text] : [];
/** Tous les noms écrits sous un nœud, déclaration comprise, sauf ceux que ses fonctions gardent pour elles : « const link » n'appelle pas l'outil « link ». */
const mentions = (node) => {
  const set = new Set();
  const own = new Set();
  const visit = (n, inside) => {
    if (ts.isIdentifier(n)) set.add(n.text);
    if (inside) for (const name of declared(n)) own.add(name);
    const skip = key(n);
    const within = inside || ts.isFunctionLike(n);
    ts.forEachChild(n, (child) => (child === skip && ts.isIdentifier(child) ? undefined : visit(child, within)));
  };
  visit(node, false);
  for (const name of own) set.delete(name);
  return set;
};
/** Un outil partagé dont la pièce ne se sert pas ne part pas avec elle : un projet strict refuse le code mort. */
function prune(source) {
  const tree = parse("p.tsx", source);
  const parts = tree.statements.map((node) => ({ node, names: ts.isVariableStatement(node) ? node.declarationList.declarations.flatMap((d) => bound(d.name)) : node.name ? [node.name.text] : [], uses: mentions(node), kept: false }));
  const keep = (part) => {
    if (part.kept) return;
    part.kept = true;
    for (const other of parts) if (other.names.some((n) => part.uses.has(n))) keep(other);
  };
  for (const part of parts) if (part.names.length === 0 || (ts.canHaveModifiers(part.node) && ts.getModifiers(part.node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))) keep(part);
  return apply(source, parts.filter((p) => !p.kept).map(({ node }) => [node.getFullStart(), node.getEnd(), ""])).trim();
}

/**
 * Une constante calculée au chargement du fichier ne peut pas lire un outil écrit plus bas : il monte juste au-dessus d'elle.
 * Tout le reste garde sa place, le composant en tête.
 */
function lift(source) {
  const tree = parse("l.tsx", source);
  /** Une fonction confiée à une autre, comme à « map », se joue tout de suite. React, lui, garde la sienne pour plus tard. */
  const played = (n) => ts.isCallExpression(n.parent) && n.parent.arguments.includes(n) && !/^(memo|forwardRef|lazy)$/.test(n.parent.expression.getText(tree));
  /** Ce qu'une instruction lit tout de suite : ni l'intérieur des fonctions qu'elle garde, ni ses types. */
  const eager = (node) => {
    const set = new Set();
    const visit = (n) => {
      if (ts.isFunctionLike(n) && played(n)) return mentions(n).forEach((name) => set.add(name));
      if (ts.isFunctionLike(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
      // Le nom d'une propriété n'est pas une lecture : « { plain: … } » ne demande pas l'outil « plain ».
      if (ts.isPropertyAssignment(n)) return visit(n.initializer);
      if (ts.isPropertyAccessExpression(n)) return visit(n.expression);
      if (ts.isIdentifier(n)) set.add(n.text);
      ts.forEachChild(n, visit);
    };
    visit(node);
    return set;
  };
  const parts = tree.statements.map((node, at) => ({ node, at, hoisted: ts.isFunctionDeclaration(node), names: ts.isVariableStatement(node) ? node.declarationList.declarations.flatMap((d) => bound(d.name)) : ts.isFunctionDeclaration(node) && node.name ? [node.name.text] : [] }));
  const moved = new Map();
  const raise = (uses, before, seen = new Set([before])) => {
    for (const part of parts) {
      if (seen.has(part) || !part.names.some((n) => uses.has(n))) continue;
      seen.add(part);
      // Une fonction se connaît partout, mais ce qu'elle lit doit exister quand on l'appelle : on suit donc aussi ses lectures.
      if (!part.hoisted && part.at > before.at && !moved.has(part)) moved.set(part, before);
      raise(mentions(part.node), before, seen);
    }
  };
  for (const part of parts) if (!moved.has(part)) raise(eager(part.node), part);
  const edits = [...moved.keys()].map(({ node }) => [node.getFullStart(), node.getEnd(), ""]);
  for (const target of new Set(moved.values())) {
    const texts = [...moved].filter(([, before]) => before === target).map(([{ node }]) => node).sort((a, b) => a.pos - b.pos).map((node) => node.getFullText(tree));
    edits.push([target.node.getFullStart(), target.node.getFullStart(), texts.join("")]);
  }
  return apply(source, edits);
}

/** Les noms que déclare un fichier. */
const namesOf = remembered((path, source) => topNames(parse(path, source)));

/** Un site et sa boîte à outils ont parfois choisi le même mot : celui de l'outil change, partout où il s'emploie. */
function apart(page) {
  const own = new Set(namesOf(page.path, page.source));
  const twins = new Map(page.shared.flatMap((f) => namesOf(f.path, f.content)).filter((name) => own.has(name)).map((name) => [name, `${/^[A-Z]/.test(name) ? "Kit" : "kit"}${name[0].toUpperCase()}${name.slice(1)}`]));
  if (twins.size === 0) return page.shared;
  return page.shared.map((f) => {
    const tree = parse(f.path, f.content);
    const edits = [];
    const visit = (node) => {
      const next = ts.isIdentifier(node) && key(node.parent) !== node ? twins.get(node.text) : undefined;
      // « { plan } » porte à la fois le nom de la propriété et celui de la valeur : le premier reste.
      const short = next && (ts.isShorthandPropertyAssignment(node.parent) || (ts.isBindingElement(node.parent) && !node.parent.propertyName && ts.isObjectBindingPattern(node.parent.parent)));
      if (next) edits.push([node.getStart(tree), node.getEnd(), short ? `${node.text}: ${next}` : next]);
      ts.forEachChild(node, visit);
    };
    visit(tree);
    return { ...f, content: apply(f.content, edits) };
  });
}

/** Ce qu'un fichier impose au fichier assemblé, et ce qu'il emploie sans l'avoir déclaré ni importé : des noms du navigateur. */
const borders = remembered((path, source) => {
  const tree = parse(path, source);
  const known = new Set();
  const brought = new Set(topNames(tree));
  const used = [];
  const visit = (node) => {
    for (const name of declared(node)) known.add(name);
    if (ts.isImportDeclaration(node)) {
      const bindings = node.importClause?.namedBindings;
      for (const { name } of bindings && ts.isNamedImports(bindings) ? bindings.elements : []) {
        known.add(name.text);
        if (!node.moduleSpecifier.text.startsWith(".")) brought.add(name.text);
      }
      return;
    }
    const label = ts.isJsxOpeningLikeElement(node.parent ?? node) || ts.isJsxClosingElement(node.parent ?? node) || (node.parent && ts.isNamedTupleMember(node.parent) && node.parent.name === node);
    if (ts.isIdentifier(node) && !label && key(node.parent) !== node) used.push([node.text, node.getStart(tree), node.getEnd(), ts.isShorthandPropertyAssignment(node.parent)]);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return { brought, free: used.filter(([name]) => !known.has(name)) };
});
/** React a son « PointerEvent », une page peut avoir son « Event » : réunis, ils cacheraient ceux du navigateur, dont un autre fichier se sert. Celui-là les écrit alors en entier. */
function inFull(files) {
  const taken = new Set(files.flatMap(({ path, source }) => [...borders(path, source).brought]));
  return files.map(({ path, source }) => {
    const hidden = borders(path, source).free.filter(([name]) => taken.has(name));
    return { path, source: apply(source, hidden.map(([name, from, to, short]) => [from, to, `${short ? `${name}: ` : ""}globalThis.${name}`])) };
  });
}

/** Deux fichiers réunis ne peuvent pas déclarer le même nom. */
function noTwins(parts, name, taken = []) {
  const seen = new Set(taken);
  for (const part of parts)
    for (const one of namesOf("p.tsx", part)) {
      if (seen.has(one)) throw new Error(`${name} : le nom « ${one} » existe déjà dans un fichier partagé`);
      seen.add(one);
    }
}
/** Les imports qui servent encore après le tri, module par module. */
function usedImports(imports, code) {
  const used = mentions(parse("p.tsx", code));
  return [...imports].map(([from, set]) => [from, [...set].filter((one) => used.has(one.replace(/^type /, ""))).sort((a, b) => a.replace(/^type /, "").localeCompare(b.replace(/^type /, "")))]);
}

/** Une page demande ses polices à leurs paquets : elles n'arrivent qu'avec elle, sans rien changer au CSS du projet. */
const fontLines = ({ sheets }) => sheets.map((sheet) => `import "${sheet}";\n`).join("");
/** La page telle qu'elle s'installe, ses outils à côté. */
export const pageFile = (page) => published(page.path, page.source).replace('"use client";\n\n', (start) => start + fontLines(page));
const wholes = new WeakMap();
/** La page et ses outils en un seul fichier : elle d'abord, puis ce dont elle se sert. Cent sites, trois demandes chacun : on ne l'assemble qu'une fois. */
export function wholePage(page) {
  if (!wholes.has(page)) wholes.set(page, gathered(page));
  return wholes.get(page);
}
function gathered(page) {
  const imports = new Map([["react", new Set()]]);
  const files = inFull([{ path: page.path, source: page.source }, ...apart(page).map((f) => ({ path: f.path, source: f.content }))]);
  const parts = files.map(({ path, source }, i) => clean(path, source, imports, i > 0));
  noTwins(parts, page.name);
  const code = lift(prune(parts.join("\n\n")));
  const lines = usedImports(imports, code).filter(([, names]) => names.length);
  // Un module dont seuls les types servent s'importe comme un type : il ne pèse rien.
  const line = ([from, names]) => (names.every((n) => n.startsWith("type ")) ? `import type { ${names.map((n) => n.slice(5)).join(", ")} } from "${from}";` : `import { ${names.join(", ")} } from "${from}";`);
  return `"use client";\n\n${fontLines(page)}${lines.map(line).join("\n")}\n\n${code}\n`;
}

const NOTE = {
  fr: "Variables du thème. Celles que votre projet pose sur :root l'emportent.",
  en: "Theme variables. The ones your project sets on :root win.",
};
/** Renvoie les noms importés, module par module, et le corps du fichier. `example` : texte de la démo, pour ses propres variables. */
export function standalone(component, example = "", lang = "fr") {
  const imports = new Map([["react", new Set()]]);
  // Le composant d'abord : c'est lui qu'on vient lire. Ses outils suivent.
  const parts = [dress(clean(component.path, component.source, imports, false), component.export), ...component.shared.map((f) => clean(f.path, f.content, imports, true))];
  noTwins(parts, component.name, ["Tokens", "Example"]);
  const code = lift(prune(parts.join("\n\n")));
  const tokens = `/** ${NOTE[lang]} */\nconst Tokens = () => (\n  <style href="sillage-${component.name}" precedence="low">{\`\n${tokenCss(`${code}\n${convertClasses(example)} --sr-paper --sr-ink`)}\n  \`}</style>\n);`;
  return { imports: Object.fromEntries(usedImports(imports, code)), body: `${code}\n\n${tokens}\n` };
}
