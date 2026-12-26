/** Lecture du dépôt : composants, transitions, pages, skills. Les sites sont dans lib-sites.mjs. Aucune écriture ici. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const root = fileURLToPath(new URL("..", import.meta.url));
export const config = JSON.parse(readFileSync(join(root, "sillage.config.json"), "utf8"));
// Un fichier « .env » à la racine peut régler une construction sans toucher au dépôt. Ce que l'environnement dit déjà passe avant.
if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));
/** Le dépôt GitHub, « compte/nom » : une seule valeur, `githubRepo` dans sillage.config.json, dont partent tous les liens et toutes les commandes. */
export const githubRepo = process.env.SILLAGE_GITHUB_REPO || config.githubRepo;
/** Adresse des fiches installables une fois le dépôt en ligne : les fichiers bruts de GitHub suffisent, sans héberger le site. */
export const rawOrigin = `https://raw.githubusercontent.com/${githubRepo}/main/registry`;
/** Adresse du site. Pour une copie qui n'en a pas encore, une construction chez Cloudflare Pages emploie celle qu'il lui donne. */
export const siteOrigin = (process.env.SILLAGE_ORIGIN || (/localhost/.test(config.site) && process.env.CF_PAGES_URL) || config.site).replace(/\/$/, "");
/** Les dossiers de packages/ui. */
export const FAMILIES = ["sections", "cta", "effects", "agent-ui", "charts", "interactions"];

/** Ce que traverse chaque fichier lu, et chaque phrase écrite ici : rien, ou une traduction. */
let voice = { file: (_path, text) => text, say: (text) => text };
/** Relit le dépôt à travers une traduction : les mêmes fiches, avec d'autres textes. */
export function through(translation, run) {
  const before = voice;
  voice = translation;
  try {
    return run();
  } finally {
    voice = before;
  }
}
export const read = (path) => voice.file(path, readFileSync(join(root, path), "utf8"));
/** Une phrase écrite dans un script, dans la langue en cours. */
export const say = (text) => voice.say(text);
export const dirs = (path) =>
  existsSync(join(root, path))
    ? readdirSync(join(root, path), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
    : [];

/** Tous les fichiers d'un dossier, sous-dossiers compris, sans jamais entrer dans node_modules : les tests y écrivent et y effacent pendant qu'on lit. */
export function filesIn(folder, end = "") {
  return readdirSync(join(root, folder), { withFileTypes: true })
    .filter((entry) => entry.name !== "node_modules")
    .flatMap((entry) => (entry.isDirectory() ? filesIn(`${folder}/${entry.name}`, end) : entry.name.endsWith(end) ? [`${folder}/${entry.name}`] : []));
}

/** Frontmatter minimal : clés simples, valeurs sur une ligne, un niveau d'imbrication. */
export function frontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { data: {}, body: source };
  const data = {};
  let parent;
  for (const line of match[1].split("\n")) {
    const pair = line.match(/^(\s*)([\w-]+):\s*(.*)$/);
    if (!pair) continue;
    const [, indent, key, raw] = pair;
    const value = raw.replace(/^(["'])([\s\S]*)\1$/, "$2");
    if (indent && parent) data[parent][key] = value;
    else if (raw === "") {
      parent = key;
      data[key] = {};
    } else {
      parent = undefined;
      data[key] = value;
    }
  }
  return { data, body: source.slice(match[0].length) };
}

export const pascal = (name) => name.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("");

/** Ce que veulent dire partout les mêmes props. Un commentaire écrit dans le composant passe devant. */
export const COMMON = {
  className: "Classes ajoutées à l'élément racine. Pour la place et la taille, les vôtres l'emportent.",
  locale: "Langue des nombres et des dates.",
  title: "Titre affiché, et nom lu par un lecteur d'écran.",
  note: "Une ligne sous le tracé : la source, la période ou une réserve.",
  height: "Hauteur du tracé, en pixels.",
  format: "Écrit une valeur.",
  disabled: "Visible, mais sans effet.",
  required: "Un formulaire ne part pas tant que rien n'est saisi.",
  placeholder: "Texte montré tant que rien n'est saisi.",
  autoFocus: "Prend le focus à l'arrivée.",
  autoComplete: "Ce que le navigateur peut proposer, comme pour un champ natif.",
  min: "Plus petite valeur acceptée.",
  max: "Plus grande valeur acceptée.",
  step: "Écart entre deux valeurs.",
  currency: "Monnaie, en code de trois lettres.",
  open: "Vrai quand c'est ouvert.",
  onOpenChange: "Appelé quand la personne ouvre ou ferme.",
  children: "Le contenu.",
};

export const parse = (source, name) => ts.createSourceFile(`${name}.tsx`, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
/** Les déclarations d'un fichier, par nom : types, et constantes dont un type se déduit. */
export function declared(file) {
  const found = new Map();
  ts.forEachChild(file, (node) => {
    if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) found.set(node.name.text, node);
    if (ts.isVariableStatement(node)) for (const one of node.declarationList.declarations) if (ts.isIdentifier(one.name)) found.set(one.name.text, node);
  });
  return found;
}
export const literal = (statement, name) => {
  let value = statement.declarationList.declarations.find((d) => d.name.text === name)?.initializer;
  while (value && (ts.isAsExpression(value) || ts.isSatisfiesExpression(value))) value = value.expression;
  return value && ts.isObjectLiteralExpression(value) ? value : undefined;
};
/** « keyof typeof TONES » ne dit rien à qui n'a pas le fichier sous les yeux : ses valeurs, si. */
const readable = (type, known) =>
  type.replace(/keyof typeof (\w+)/g, (whole, name) => {
    const statement = known.get(name);
    const keys = statement && ts.isVariableStatement(statement) ? literal(statement, name)?.properties.map((p) => p.name?.text).filter(Boolean) : undefined;
    return keys?.length ? keys.map((key) => JSON.stringify(key)).join(" | ") : whole;
  });

/** Les types que citent les props d'un composant, et ceux que ces types citent, tels qu'écrits dans ses fichiers. */
export function readTypes(source, name, shared = []) {
  const known = new Map([...shared.flatMap((f) => [...declared(parse(f.content, f.path))]), ...declared(parse(source, name))]);
  const own = known.get(`${pascal(name)}Props`);
  const kept = new Map();
  const follow = (node, inside) => {
    const visit = (child) => {
      const cited = ts.isTypeReferenceNode(child) && ts.isIdentifier(child.typeName) ? child.typeName.text : ts.isTypeQueryNode(child) && ts.isIdentifier(child.exprName) ? child.exprName.text : undefined;
      // Une clé de table est déjà écrite en toutes lettres dans la prop.
      const listed = inside && ts.isTypeOperatorNode(child) && child.operator === ts.SyntaxKind.KeyOfKeyword && ts.isTypeQueryNode(child.type);
      if (listed) return;
      const target = cited && known.get(cited);
      if (target && target !== own && !kept.has(cited)) {
        kept.set(cited, target);
        if (!ts.isVariableStatement(target)) follow(target, false);
      }
      ts.forEachChild(child, visit);
    };
    ts.forEachChild(node, visit);
  };
  if (own) for (const member of own.members) if (member.type) follow(member, true);
  return [...kept].map(([type, node]) => ({ name: type, code: readable(node.getText().replace(/^export /, ""), known) }));
}

/** Props d'un composant, lues dans son interface `<Nom>Props` : type, valeur par défaut, description. */
export function readProps(source, name) {
  const file = parse(source, name);
  const known = declared(file);
  const props = [];
  ts.forEachChild(file, (node) => {
    if (!ts.isInterfaceDeclaration(node) || node.name.text !== `${pascal(name)}Props`) return;
    for (const member of node.members) {
      if (!ts.isPropertySignature(member)) continue;
      const doc = ts.getJSDocCommentsAndTags(member).find(ts.isJSDoc);
      const fallback = doc?.tags?.find((t) => t.tagName.text === "default");
      props.push({
        name: member.name.getText(file),
        type: readable(member.type?.getText(file).replace(/\s+/g, " ") ?? "unknown", known),
        required: !member.questionToken,
        default: fallback ? ts.getTextOfJSDocComment(fallback.comment)?.trim() : undefined,
        description: ts.getTextOfJSDocComment(doc?.comment)?.replace(/\s+/g, " ").trim() || voice.say(COMMON[member.name.getText(file)] ?? ""),
      });
    }
  });
  return props;
}

/** Fichiers partagés importés par un composant, récursivement. Les plus profonds d'abord. */
export function sharedFiles(path, source, seen = new Map()) {
  for (const [, target] of source.matchAll(/from "((?:\.\.?\/)+[\w/-]+)"/g)) {
    const at = normalize(join(dirname(path), target));
    const file = existsSync(join(root, `${at}.tsx`)) ? `${at}.tsx` : `${at}.ts`;
    if (seen.has(file)) continue;
    const content = read(file);
    sharedFiles(file, content, seen);
    seen.set(file, { path: file, content, type: file.includes("/lib/") ? "registry:lib" : "registry:hook" });
  }
  return [...seen.values()];
}

/** Données d'exemple d'une démo : la même région sert à la page et au code copié. */
const regionOf = (source) => source.match(/\/\/ #region exemple\n([\s\S]*?)\/\/ #endregion/)?.[1].trim() ?? "";

/** Une carte étroite réduit la scène qu'elle ne peut pas contenir : agrandir sans dire la largeur n'aurait aucun effet. */
function framed(mini, path) {
  if (mini?.zoom > 1 && !mini.width) throw new Error(`${path} : « zoom » au-dessus de 1 demande « width », la largeur naturelle de la scène`);
  return mini && { mini };
}

/** « three/examples/jsm/… » s'installe sous le nom « three ». */
export const packageOf = (path) => path.split("/").slice(0, path.startsWith("@") ? 2 : 1).join("/");

const uiTypes = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8")).devDependencies;
/** Les paquets qu'un code demande, React mis à part. */
export const packagesIn = (source) => [...source.matchAll(/(?:from |import\()"([^".][^"]*)"/g)].map((m) => m[1]).filter((d) => !/^react(-dom)?($|\/)/.test(d)).map(packageOf);
/** Un paquet sans ses types ne passe pas le typage strict de qui copie. */
export const typesOf = (packages) => packages.map((d) => `@types/${d}`).filter((d) => d in uiTypes);

export function readComponents() {
  return FAMILIES.flatMap((category) => {
    const folder = `packages/ui/${category}`;
    if (!existsSync(join(root, folder))) return [];
    return readdirSync(join(root, folder))
      .filter((f) => f.endsWith(".tsx"))
      .sort()
      .map((f) => {
        const name = basename(f, ".tsx");
        const path = `${folder}/${f}`;
        const source = read(path);
        const metaPath = `${folder}/${name}.meta.json`;
        if (!existsSync(join(root, metaPath))) throw new Error(`Fiche absente : ${metaPath}`);
        const meta = JSON.parse(read(metaPath));
        for (const tag of meta.tags ?? []) if (!config.tags[tag]) throw new Error(`${metaPath} : étiquette inconnue « ${tag} »`);
        if (!config.groups[category][meta.group]) throw new Error(`${metaPath} : groupe inconnu « ${meta.group} ». Au choix : ${Object.keys(config.groups[category]).join(", ")}`);
        if (category === "cta" && !(meta.ux?.note && /^https:\/\//.test(meta.ux.source?.href ?? ""))) throw new Error(`${metaPath} : un CTA a sa note UX, avec sa source`);
        const demoPath = `apps/showcase/src/demos/${name}.demo.tsx`;
        const demo = existsSync(join(root, demoPath)) ? read(demoPath) : null;
        const shared = sharedFiles(path, source);
        const external = [...new Set(packagesIn(source))];
        framed(meta.mini, metaPath);
        return {
          kind: "components",
          name,
          category,
          tags: [],
          ...meta,
          export: pascal(name),
          props: readProps(source, name),
          types: readTypes(source, name, shared),
          path,
          source,
          shared,
          dependencies: external,
          devDependencies: typesOf(external),
          lines: source.trimEnd().split("\n").length,
          demo: demo === null ? null : demoPath,
          exampleData: regionOf(demo ?? "").replaceAll("\\u00a0", " "),
        };
      });
  });
}

export function readTransitions() {
  return dirs("craft/transitions").map((name) => {
    const folder = `craft/transitions/${name}`;
    const css = read(`${folder}/transition.css`);
    const { data, body } = frontmatter(read(`${folder}/fiche.md`));
    if (!config.groups.transitions[data.group]) throw new Error(`${folder}/fiche.md : groupe inconnu « ${data.group} »`);
    return {
      kind: "transitions",
      name,
      category: "transitions",
      tags: ["css", ...(data.tags ? data.tags.split(",").map((t) => t.trim()) : [])],
      title: data.title,
      summary: data.question,
      line: data.line,
      group: data.group,
      rank: Number(data.rank ?? 999),
      ...(data.span && { span: Number(data.span) }),
      ...((data.width || data.fill || data.zoom) && framed({ ...(data.width && { width: Number(data.width) }), ...(data.zoom && { zoom: Number(data.zoom) }), ...(data.fill && { fill: true }) }, `${folder}/fiche.md`)),
      path: `${folder}/transition.css`,
      css,
      markup: read(`${folder}/markup.html`),
      notes: body.trim(),
      variables: [...(css.match(/:root[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? "").matchAll(/(--[\w-]+):\s*([^;]+);(?:\s*\/\*\s*([^*]+?)\s*\*\/)?/g)].map(
        ([, variable, value, comment]) => ({ name: variable, value: value.trim(), description: comment ?? "" }),
      ),
      lines: css.trimEnd().split("\n").length,
    };
  });
}

/** Une démo met en scène un composant du dépôt et explique pourquoi le geste fonctionne. */
export function readDemos() {
  const folder = "packages/demos";
  if (!existsSync(join(root, folder))) return [];
  return readdirSync(join(root, folder))
    .filter((f) => /^\d\d-.+\.json$/.test(f))
    .sort()
    .map((f) => {
      const [, number, name] = f.match(/^(\d\d)-(.+)\.json$/);
      const fiche = JSON.parse(read(`${folder}/${f}`));
      if (!config.groups.demos[fiche.group]) throw new Error(`${folder}/${f} : groupe inconnu « ${fiche.group} »`);
      return { kind: "demos", name, number, path: `${folder}/${f}`, ...fiche };
    });
}

/** Un moteur : sa fiche, et ses recettes dans des fichiers qui se lancent vraiment. La version vient de package.json, le poids de weights.json. */
export function readEngines() {
  const folder = "packages/motion-hub";
  if (!existsSync(join(root, folder, "package.json"))) return [];
  const pinned = JSON.parse(read(`${folder}/package.json`)).dependencies ?? {};
  const weights = JSON.parse(read(`${folder}/weights.json`));
  return dirs(folder)
    .filter((name) => existsSync(join(root, folder, name, "fiche.json")))
    .map((name) => {
      const at = `${folder}/${name}`;
      const fiche = JSON.parse(read(`${at}/fiche.json`));
      if (!config.groups.engines[fiche.group]) throw new Error(`${at}/fiche.json : groupe inconnu « ${fiche.group} »`);
      for (const { need } of fiche.fits) if (!config.engineNeeds[need]) throw new Error(`${at}/fiche.json : besoin inconnu « ${need} »`);
      if (fiche.package && !pinned[fiche.package]) throw new Error(`${at}/fiche.json : ${fiche.package} absent de package.json`);
      return {
        kind: "engines",
        name,
        folder: at,
        path: `${at}/fiche.json`,
        ...fiche,
        version: fiche.package ? pinned[fiche.package] : fiche.version,
        weight: weights[name],
        recipes: fiche.recipes.map((r) => ({
          ...r,
          path: `${at}/${r.file}`,
          code: read(`${at}/${r.file}`),
          with: (r.with ?? []).map((f) => ({ file: f, path: `${at}/${f}`, code: read(`${at}/${f}`) })),
        })),
      };
    })
    .sort((a, b) => a.rank - b.rank);
}

/** Un kit : une application entière, écrite avec les composants du dépôt. */
export function readKits() {
  const folder = "packages/saas-kits";
  return dirs(folder)
    .filter((name) => existsSync(join(root, folder, name, "kit.json")))
    .map((name) => {
      const base = `${folder}/${name}`;
      const files = readdirSync(join(root, base, "src"), { recursive: true })
        .filter((f) => /\.(tsx?|css)$/.test(f))
        .sort()
        .map((f) => ({ path: `${base}/src/${f}`, name: f, content: read(`${base}/src/${f}`) }));
      const used = [...new Set(files.flatMap((f) => [...f.content.matchAll(/from "@\/((?:sections|cta|effects|agent-ui|charts|interactions)\/[\w-]+)"/g)].map((m) => m[1])))].sort();
      // Ce qu'un écran prend directement dans la boîte à outils : aucun composant ne l'apporterait à sa place.
      const tools = files.flatMap((f) => [...f.content.matchAll(/from "@\/((?:lib|hooks)\/[\w-]+)"/g)].map((m) => `import {} from "./${m[1]}"`));
      return { kind: "kits", name, folder: base, path: `${base}/kit.json`, ...JSON.parse(read(`${base}/kit.json`)), files, shared: sharedFiles("packages/ui/kit.ts", tools.join("\n")), components: used };
    })
    .sort((a, b) => a.rank - b.rank);
}

/** Les polices des pages, par famille : le paquet qui les apporte, leurs fichiers et leur licence. */
export const readFonts = () => JSON.parse(readFileSync(join(root, "packages/pages/fonts.json"), "utf8"));

/** Une page entière : son fichier, sa fiche, les outils qu'elle partage avec les autres et les polices qu'elle demande. */
export function readPages() {
  const folder = "packages/pages";
  const known = readFonts();
  const groups = Object.keys(config.groups.pages);
  return dirs(folder)
    .filter((name) => existsSync(join(root, folder, name, "page.json")))
    .map((name) => {
      const path = `${folder}/${name}/page.tsx`;
      const sheet = `${folder}/${name}/page.json`;
      const meta = JSON.parse(read(sheet));
      if (!groups.includes(meta.group)) throw new Error(`${sheet} : groupe inconnu « ${meta.group} ». Au choix : ${groups.join(", ")}`);
      const fonts = meta.fonts.map((font) => {
        if (!known[font.family]) throw new Error(`${sheet} : police inconnue « ${font.family} ». L'ajouter dans ${folder}/fonts.json.`);
        return { ...font, ...known[font.family] };
      });
      const source = read(path);
      const shared = sharedFiles(path, source);
      const external = [...new Set([source, ...shared.map((f) => f.content)].flatMap(packagesIn))];
      return {
        kind: "pages",
        name,
        category: "pages",
        ...meta,
        fonts,
        export: pascal(name),
        path,
        source,
        shared,
        /** Les feuilles à importer : une par graisse ou par axe employé. */
        sheets: [...new Set(fonts.flatMap((f) => f.faces.map((face) => `${f.package}/${face.sheet}`)))],
        dependencies: [...external, ...fonts.map((f) => f.package)],
        devDependencies: typesOf(external),
        lines: source.trimEnd().split("\n").length,
      };
    })
    .sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.rank - b.rank);
}

export function readSkills() {
  return Object.keys(config.domains).flatMap((domain) =>
    dirs(`skills/${domain}`)
      .filter((name) => existsSync(join(root, `skills/${domain}/${name}/SKILL.md`)))
      .map((name) => {
        const folder = `skills/${domain}/${name}`;
        const source = read(`${folder}/SKILL.md`);
        const { data, body } = frontmatter(source);
        const extra = ["scripts", "assets", "references"].flatMap((d) =>
          existsSync(join(root, folder, d)) ? readdirSync(join(root, folder, d)).map((f) => `${d}/${f}`) : [],
        );
        return {
          kind: "skills",
          name,
          domain,
          title: body.match(/^#\s+(.+)$/m)?.[1] ?? name,
          description: data.description ?? "",
          data,
          path: `${folder}/SKILL.md`,
          folder,
          source,
          body,
          evals: existsSync(join(root, folder, "eval.json")) ? JSON.parse(read(`${folder}/eval.json`)) : null,
          files: extra.sort(),
        };
      }),
  );
}
