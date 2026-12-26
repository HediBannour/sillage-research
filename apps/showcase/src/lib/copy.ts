import { brandCss, brandInline } from "~/lib/brand";
import { catalog, loadDemo, loadDetail, origin, published, type ComponentDetail, type PageCode, type PageDetail, type PieceDetail, type SkillDetail, type TransitionDetail, type UxDemo } from "~/lib/catalog";
import { carries, initialValues, markupOf, settle, varsOf, type AnyValues, type Demo } from "~/lib/demo";
import { LANG } from "~/lib/lang";
import type { Piece } from "~/lib/pieces";
import { pieceOf, type Pick } from "~/lib/selection";
import { brandedBody, exampleOf, fileOf, inEnglish, plainOf, tunedCss } from "~/lib/snippet";
import { tongue } from "~/lib/tongue";

export type Mode = "dark" | "light";

/** L'écran porte la typographie française ; un prompt, des espaces et des apostrophes ordinaires. */
const plain = (text: string) => text.replaceAll("\u00a0", " ").replaceAll("\u2019", "'");
const fence = (lang: string, text: string) => `\`\`\`${lang}\n${text.trim()}\n\`\`\``;

/** Un composant ou un ensemble suit la langue choisie pour les textes. Le reste suit celle du site. */
const spoken = new Set([...catalog.components.map((c) => c.name), ...catalog.sets.map((s) => `set-${s.name}`)]);
const folderOf = (name: string) => ((spoken.has(name) ? tongue.get() : LANG) === "en" ? "en/" : "");
/** Avant la mise en ligne, le site sert lui-même les fiches ; ensuite, la CLI lit le dépôt : « compte/dépôt/nom ». */
const itemUrl = (name: string) => {
  const own = folderOf(name) + name;
  return published ? `${catalog.githubRepo}/${own}` : `${origin}/registry/r/${own}.json`;
};
/** Une commande prend autant de pièces que l'on veut. */
export const installOf = (...names: string[]) => `npx shadcn@latest add ${names.map(itemUrl).join(" ")}`;

const shotOf = (demo: Demo, values: AnyValues) => demo.usage?.(values) ?? { jsx: "" };

/** Le composant coloré, dans la langue et aux couleurs choisies. */
export const paintedBody = (item: ComponentDetail) => brandedBody(tongue.get() === "en" ? inEnglish(item.bodyHtml, item.english) : item.bodyHtml, brandInline());

/** Le fichier complet, aux réglages affichés et aux couleurs de la marque choisie. */
export function codeOf(item: PieceDetail, demo: Demo, values: AnyValues, mode: Mode = "dark"): string {
  if (item.kind === "components") return fileOf(item, plainOf(paintedBody(item)), shotOf(demo, values), mode);
  return `${tunedCss(item.css, varsOf(demo, values)).trim()}\n\n/* Structure attendue :\n${markupOf(item.markup, demo, values).replace(/<!--([\s\S]*?)-->/g, "$1").trim()}\n*/\n`;
}

/** Les réglages, un par ligne, avec leur libellé : l'agent sait ce qui a été choisi, pas seulement le résultat. */
function settingsOf(demo: Demo, values: AnyValues): string {
  return Object.entries(demo.controls)
    .filter(([key]) => carries(demo, values, key))
    .map(([key, control]) => `- ${key} (${plain(control.label).toLowerCase()}) : ${String(values[key] ?? control.value)}${control.kind === "range" && control.unit ? ` ${control.unit}` : ""}`)
    .join("\n");
}

/** Ce qui fait que le geste fonctionne : l'agent le garde même s'il adapte le style. */
const principlesOf = (ux: UxDemo) =>
  `## Principes UX à garder\nPrincipe observé : ${plain(ux.inspiration)} Le code est original, rien n'est repris de ces produits.\n${ux.why.map((w) => `- ${plain(w)}`).join("\n")}\nÀ utiliser : ${plain(ux.use)}\nÀ éviter : ${plain(ux.avoid)}`;

/** La marque ne se pose qu'une fois : l'agent vérifie d'abord qu'elle n'y est pas déjà. */
const brandSection = () => {
  const css = brandCss();
  return css && `## Marque\nPose ces variables une seule fois, dans la feuille de style principale du projet, si elles n'y sont pas déjà. Elles valent pour toutes les pièces Sillage Research, présentes et à venir.\n${fence("css", css)}`;
};

/** Le prompt ne parle de langue que si les textes copiés ne sont pas dans celle du site. */
const OTHER = LANG === "en" ? "French" : "anglais";
const inLanguage = () => (tongue.get() === LANG ? "" : `\n- Les textes d'interface de ces pièces sont en ${OTHER}. Écris dans la même langue ceux que tu ajoutes.`);
/** Une fiche donne la valeur de départ dans la langue du site ; la pièce copiée suit la langue choisie. */
export const inTongue = (value: string) => value.replace(/fr-FR|en-US/, tongue.get() === "en" ? "en-US" : "fr-FR");

function componentPrompt(item: ComponentDetail, demo: Demo, values: AnyValues, mode: Mode, ux?: UxDemo): string {
  const file = `components/${item.name}.tsx`;
  const settings = settingsOf(demo, values);
  return [
    `${ux ? `Reproduis le geste « ${ux.title} » avec le composant` : "Ajoute le composant"} ${item.export} (Sillage Research, licence MIT) ${ux ? "dans" : "à"} ce projet React 19 et Tailwind CSS v4.\n${plain(item.summary)}`,
    ux && principlesOf(ux),
    `## Ce que tu fais\n1. Crée \`${file}\` avec le code fourni à la fin, sans le réécrire. ${item.dependencies.length ? `Il demande un paquet : \`npm install ${item.dependencies.join(" ")}\`${item.devDependencies.length ? `, et \`npm install -D ${item.devDependencies.join(" ")}\` en TypeScript` : ""}` : "Il est autonome : aucun autre fichier, aucune dépendance"}.\n2. Place \`${item.export}\` là où je te le demande, avec les réglages ci-dessous.\n3. Remplace les données d'exemple par celles du projet. N'invente ni nom, ni chiffre. Retire la fonction \`Example\`.`,
    brandSection(),
    settings && `## Réglages choisis dans le Studio\n${settings}`,
    `## Emploi exact\n${fence("tsx", exampleOf(item, shotOf(demo, values), mode))}`,
    `## Props de ${item.export}\n${item.props.map((p) => `- \`${p.name}${p.required ? "" : "?"}: ${p.type}\`${p.default ? `, par défaut \`${inTongue(p.default)}\`` : ""}${p.description ? `. ${plain(p.description)}` : ""}`).join("\n")}`,
    `## À respecter\n- Employer quand : ${plain(item.when)}\n- Éviter quand : ${plain(item.avoid)}\n- Accessibilité : ${plain(item.a11y)}${item.ux ? `\n- Note UX : ${plain(item.ux.note)}` : ""}\n- Couleurs, durées et rayons viennent des variables --sr-*. Pour adapter le style, redéfinis-les sur :root ; n'écris aucune couleur en dur.\n- Garde le clavier, le focus visible et le repli en mouvement réduit.${inLanguage()}`,
    `## ${file}\n${fence("tsx", codeOf(item, demo, values, mode))}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function transitionPrompt(item: TransitionDetail, demo: Demo, values: AnyValues): string {
  const settings = settingsOf(demo, values);
  return [
    `Applique la transition CSS « ${item.title} » (Sillage Research, licence MIT) à l'élément concerné de ce projet.\nElle répond à cette question : ${plain(item.summary)}`,
    `## Ce que tu fais\n1. Ajoute \`${item.name}.css\` aux styles du projet. Aucune dépendance.\n2. Donne à l'élément la structure et les classes ci-dessous. Adapte les noms de classe si le projet a sa convention.\n3. Garde le bloc prefers-reduced-motion.`,
    /--sr-(?:mark|on-mark|radius|paper|side|surface|card|lift|ink|edge)/.test(item.css) && brandSection(),
    settings && `## Réglages choisis dans le Studio\n${settings}`,
    `## Structure\n${fence("html", markupOf(item.markup, demo, values))}`,
    `## ${item.name}.css\n${fence("css", tunedCss(item.css, varsOf(demo, values)))}`,
    `## Notes\n${plain(item.notes)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const promptOf = (item: PieceDetail, demo: Demo, values: AnyValues, mode: Mode = "dark", ux?: UxDemo) =>
  item.kind === "components" ? componentPrompt(item, demo, values, mode, ux) : transitionPrompt(item, demo, values);

/** Une pièce choisie, chargée, à ses réglages. */
export interface Chosen {
  item: PieceDetail;
  demo: Demo;
  values: AnyValues;
}
export async function loadChosen(picks: readonly Pick[]): Promise<Chosen[]> {
  const loaded = await Promise.all(
    picks.map(async ({ name, values }) => {
      const piece = pieceOf(name);
      const [item, demo] = piece ? await Promise.all([loadDetail<PieceDetail>(piece.kind, name), loadDemo(piece.kind, name)]) : [];
      return item && demo ? [{ item, demo, values: { ...initialValues(demo.controls), ...settle(demo, values) } }] : [];
    }),
  );
  return loaded.flat();
}

/** Où la pièce se trouve, selon la façon dont elle est arrivée dans le projet. */
const homeOf = (item: ComponentDetail, joined: boolean) => (joined ? `@/components/${item.name}` : `@/components/sillage/${item.category}/${item.name}`);

function chapter({ item, demo, values }: Chosen, rank: number, mode: Mode, joined: boolean): string {
  const settings = settingsOf(demo, values);
  const head = `## ${rank}. ${item.kind === "components" ? item.export : item.title}\n${plain(item.summary)}`;
  if (item.kind === "transitions")
    return [head, joined ? `- Fichier : \`${item.name}.css\`` : `- Fichier : \`sillage/transitions/${item.name}.css\``, settings && `Réglages choisis :\n${settings}`, `Structure :\n${fence("html", markupOf(item.markup, demo, values))}`].filter(Boolean).join("\n");
  return [
    head,
    `- Import : \`import { ${item.export} } from "${homeOf(item, joined)}"\``,
    `- Employer quand : ${plain(item.when)}\n- Éviter quand : ${plain(item.avoid)}\n- Accessibilité : ${plain(item.a11y)}`,
    settings && `Réglages choisis :\n${settings}`,
    `Emploi exact :\n${fence("tsx", exampleOf(item, shotOf(demo, values), mode))}`,
    `Props : ${item.props.map((p) => `\`${p.name}${p.required ? "" : "?"}: ${p.type}\``).join(", ")}`,
  ].filter(Boolean).join("\n");
}

/** Un seul prompt pour toutes les pièces choisies. `joined` : le code part avec, pour un agent qui n'a pas accès au registre. */
export function selectionPrompt(list: readonly Chosen[], { goal = "", joined = true, mode = "dark" }: { goal?: string; joined?: boolean; mode?: Mode } = {}): string {
  const components = list.flatMap(({ item }) => (item.kind === "components" ? [item] : []));
  const packages = [...new Set(components.flatMap((item) => item.dependencies))];
  const steps = [
    joined ? "Crée les fichiers fournis à la fin, sans les réécrire. Chacun est autonome." : `Installe les pièces :\n${fence("bash", installOf(...list.map(({ item }) => item.name)))}`,
    joined && packages.length > 0 && `Installe les paquets qu'elles demandent : \`npm install ${packages.join(" ")}\`.`,
    "Décide d'abord ce que la personne vient faire sur cet écran. Mets-le en premier, et donne aux autres pièces une place plus discrète.",
    "Relie les pièces aux données du projet. N'invente ni nom, ni chiffre. Les fonctions `Example` ne servent que de modèle.",
    "Vérifie l'écran à 320 px de large, au clavier, en clair et en sombre, avec des données vides et une erreur.",
  ].filter(Boolean);
  return [
    `Construis un écran avec ${list.length > 1 ? `ces ${list.length} pièces` : "cette pièce"} de Sillage Research (licence MIT), dans ce projet React 19 et Tailwind CSS v4.`,
    goal.trim() && `## Ce que je construis\n${goal.trim()}`,
    `## Ce que tu fais\n${steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}`,
    brandSection(),
    ...list.map((chosen, i) => chapter(chosen, i + 1, mode, joined)),
    `## À respecter\n- Couleurs, durées et rayons viennent des variables --sr-*. Pour adapter le style, redéfinis-les sur :root ; n'écris aucune couleur en dur.\n- Garde le clavier, le focus visible et le repli en mouvement réduit.\n- N'ajoute aucun effet décoratif que ces pièces n'ont pas.${inLanguage()}`,
    ...(joined ? list.map(({ item, demo, values }) => (item.kind === "components" ? `## components/${item.name}.tsx\n${fence("tsx", codeOf(item, demo, values, mode))}` : `## ${item.name}.css\n${fence("css", tunedCss(item.css, varsOf(demo, values)))}`)) : []),
  ]
    .filter(Boolean)
    .join("\n\n");
}

const lines = (list: readonly string[]) => list.map((one) => `- ${plain(one)}`).join("\n");
/** Une page entière : ce qui la fait, ce qu'il faut remplacer, puis son code. Un agent n'a besoin de rien d'autre. */
export function pagePrompt(page: PageDetail, code: string): string {
  const file = `components/${page.name}.tsx`;
  const types = page.devDependencies.length ? `, et \`npm install -D ${page.devDependencies.join(" ")}\` en TypeScript` : "";
  return [
    `Monte la page « ${page.title} » (Sillage Research, licence MIT) dans ce projet React 19 et Tailwind CSS v4.\n${plain(page.summary)}`,
    `## Ce que tu fais\n1. Crée \`${file}\` avec le code fourni à la fin, sans le réécrire. Installe ses paquets : \`npm install ${page.dependencies.join(" ")}\`${types}.\n2. Rends \`<${page.export} />\` seule sur sa route, sur toute la largeur, sans l'enfermer dans une mise en page.\n3. Remplace d'abord ce qui suit par mes contenus. S'il en manque, demande-les-moi : n'invente ni client, ni chiffre, ni prix.\n${lines(page.change)}`,
    `## Direction artistique\n${plain(page.direction)}\n- Palette : ${page.palette.map((c) => `${plain(c.role).toLowerCase()} ${c.value}`).join(", ")}\n- Polices : ${page.fonts.map((f) => `${f.name}, ${plain(f.role).toLowerCase()}`).join(" ; ")}`,
    `## Ce qui fait cette page, à garder\n${lines(page.craft)}`,
    "## À respecter\n- Garde le repli en mouvement réduit, l'arrêt des scènes hors de l'écran et la finesse de dessin plafonnée à 2.\n- Si tu changes une couleur, change-la dans PALETTE et vérifie que le texte reste lisible.\n- Vérifie la page à 320 px de large, au clavier et en mouvement réduit.",
    `## ${file}\n${fence("tsx", code)}`,
  ].join("\n\n");
}

export const skillPrompt = (item: SkillDetail) =>
  [
    `Installe le skill « ${item.name} » (Sillage Research, licence MIT), puis applique-le à ma prochaine demande.`,
    `Crée ces fichiers dans le dossier de skills du projet (par exemple .claude/skills/${item.name}/), sans les modifier.`,
    ...[{ path: "SKILL.md", content: item.source }, ...item.files.filter((f) => !f.path.endsWith(".test.mjs"))].map(
      // Quatre accents graves : le contenu contient déjà des blocs de code.
      (f) => `${item.name}/${f.path}\n\`\`\`\`\n${f.content.trimEnd()}\n\`\`\`\``,
    ),
  ].join("\n\n");

/** Code ou prompt d'une pièce, à ses réglages de départ : la copie en un clic depuis le catalogue. */
export async function fetchCopy(piece: Piece, what: "code" | "prompt"): Promise<string> {
  const [item, demo] = await Promise.all([loadDetail<PieceDetail>(piece.kind, piece.name), loadDemo(piece.kind, piece.name)]);
  if (!item || !demo) throw new Error(`Fiche absente\u00a0: ${piece.name}`);
  const values = { ...initialValues(demo.controls), ...piece.ux?.values };
  if (what === "code") return codeOf(item, demo, values);
  // Le prompt d'une démo dit aussi pourquoi son geste fonctionne : ce texte-là n'arrive que pour lui.
  return promptOf(item, demo, values, "dark", piece.ux && (await import("~/lib/reasons")).explained(piece.ux));
}

/** La même chose pour une page futuriste, sans ouvrir sa fiche. */
export async function fetchPage(name: string, what: "code" | "prompt"): Promise<string> {
  const [page, code] = await Promise.all([loadDetail<PageDetail>("pages", name), loadDetail<PageCode>("code", name)]);
  if (!page || !code) throw new Error(`Fiche absente\u00a0: ${name}`);
  return what === "code" ? plainOf(code.html) : pagePrompt(page, plainOf(code.html));
}

/** Écrit dans le presse-papiers. Une promesse est acceptée telle quelle : Safari exige que l'écriture parte dans le clic. */
export function copyText(text: string | Promise<string>): Promise<void> {
  if (typeof text === "string") return navigator.clipboard.writeText(text);
  if (typeof ClipboardItem === "undefined") return text.then((t) => navigator.clipboard.writeText(t));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
}
