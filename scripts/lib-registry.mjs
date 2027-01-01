/**
 * Les fiches installables, au format shadcn, et les prompts qu'elles portent. Dans les deux langues : le français est à la source,
 * l'anglais est le même dépôt lu à travers les dictionnaires du dossier « en ».
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { COMMON, config, githubRepo, rawOrigin, read as open, readComponents, readDemos, readEngines, readKits, readPages, readSkills, readTransitions, root, through } from "./lib-catalog.mjs";
import { english, find } from "./lib-english.mjs";
import { BASE, needsOf, weightOf } from "./lib-needs.mjs";
import { readSites, ROLES, VOICES } from "./lib-sites.mjs";
import { importOf, inEnglish, pageFile, placeOf, published, tokenRules, wholePage } from "./lib-standalone.mjs";

/** L'adresse d'une fiche. Depuis GitHub, « compte/dépôt/nom » : la CLI lit registry.json à une version précise du dépôt. Depuis le site, un fichier. */
export const at = (origin, name) => (origin === rawOrigin ? `${githubRepo}/${name}` : `${origin}/r/${name}.json`);

/**
 * D'un skill, la méthode et les références s'écrivent en anglais à la main, dans « en/skills/<nom> ».
 * Ses scripts et ses fichiers d'exemple passent par le dictionnaire : le générateur les pose à côté.
 */
const BY_HAND = /^skills\/[^/]+\/(.+\/(?:SKILL\.md|references\/.+\.md))$/;
export const twinOf = (path) => `en/skills/${path.match(BY_HAND)[1]}`;
function skillIn(lang, s) {
  const folder = lang === "fr" ? s.folder : `en/skills/${s.name}`;
  // Les tests d'un script restent avec le français : c'est lui qu'on modifie.
  const files = s.files.filter((f) => lang === "fr" || !f.endsWith(".test.mjs"));
  return { ...s, folder, path: `${folder}/SKILL.md`, files: files.map((f) => ({ path: f, content: open(`${s.folder}/${f}`) })) };
}

/**
 * Le dépôt entier dans une langue. `folder` : où se rangent ses fiches. `texts` : ses composants aux textes d'interface anglais.
 * `missing` : ce qui n'a pas d'anglais, et reste donc en français.
 */
export function repository(lang = "fr") {
  const missing = [];
  const say = (text) => {
    if (lang === "fr" || !text) return text;
    const to = find(text);
    if (to === undefined) missing.push({ path: "scripts", line: 0, text });
    return to ?? text;
  };
  const read = () => {
    const components = readComponents().map((c) => ({
      ...c,
      needs: needsOf(c.name, c.source).map(({ what, since, without }) => ({ what: say(what), ...(since && { since: say(since) }), without: say(without) })),
      weight: weightOf(c.name),
    }));
    const texts = new Map(components.map((c) => [c.name, inEnglish(c)]));
    const demos = readDemos();
    for (const d of demos) if (!components.some((c) => c.name === d.component)) throw new Error(`${d.path} : composant inconnu « ${d.component} »`);
    const own = lang === "fr" ? config : JSON.parse(english("sillage.config.json", readFileSync(join(root, "sillage.config.json"), "utf8"), missing));
    const sets = own.sets.map((s) => ({ ...s, kind: "sets" }));
    for (const s of sets) for (const name of s.pieces) if (!components.some((c) => c.name === name)) throw new Error(`sillage.config.json, ensemble « ${s.title} » : composant inconnu « ${name} »`);
    return {
      lang,
      folder: lang === "fr" ? "" : `${lang}/`,
      config: own,
      browsers: say(BASE),
      // Une fiche anglaise décrit la pièce qu'elle fait installer : textes et valeurs de départ en anglais.
      components: lang === "fr" ? components : components.map((c) => ({ ...c, props: texts.get(c.name).props, types: texts.get(c.name).types })),
      texts,
      transitions: readTransitions().map((t) => ({ ...t, needs: needsOf(t.name, t.css).map(({ what, since, without }) => ({ what: say(what), ...(since && { since: say(since) }), without: say(without) })) })),
      skills: readSkills().map((s) => skillIn(lang, s)),
      demos,
      engines: readEngines(),
      pages: readPages(),
      sites: readSites(),
      // Un kit se montre, se copie et s'installe sous la même forme : celle qui marche dans un projet neuf.
      kits: readKits().map((k) => ({ ...k, files: k.files.map((f) => ({ ...f, content: published(f.path, f.content) })) })),
      sets,
      missing,
    };
  };
  const written = (path, text) => {
    if (!BY_HAND.test(path)) return english(path, text, missing);
    if (existsSync(join(root, twinOf(path)))) return readFileSync(join(root, twinOf(path)), "utf8");
    missing.push({ path, line: 1, text: `le fichier entier, à écrire dans ${twinOf(path)}` });
    return text;
  };
  // Cent sites lisent la même boîte à outils : un fichier ne se traduit qu'une fois.
  const told = new Map();
  const file = (path, text) => {
    if (!told.has(path)) told.set(path, written(path, text));
    return told.get(path);
  };
  return lang === "fr" ? read() : through({ file, say }, read);
}
/** Les phrases écrites dans les scripts, que les fiches reprennent : elles aussi ont leur anglais. */
export const SAID = [...Object.values(COMMON), BASE, ...Object.values(ROLES), ...Object.values(VOICES)];

/** Les documents montrés par le site. L'anglais de chacun est écrit à part, dans « en/<nom>.md ». */
export const DOCUMENTS = {
  motion: { source: "craft/motion.md" },
  "anti-slop": { source: "craft/anti-slop.md" },
  "guide-installer": { source: "docs/guides/installer.md" },
  "guide-blender": { source: "docs/guides/blender.md" },
  "guide-open-ui": { source: "docs/guides/open-ui.md" },
};
/** Le README de la racine, en français. GitHub ouvre « README.md » : c'est la porte d'entrée, et la plupart des gens y arrivent en anglais. */
export const FRONT = "README.fr.md";
/** Ceux que l'on lit dans le dépôt. À la racine, que GitHub montre en premier, le nom court est à l'anglais et le français finit en « .fr.md ». Ailleurs, l'anglais est à côté, en « .en.md ». */
export const BESIDE = [FRONT, "CONTRIBUTING.fr.md", "SECURITY.fr.md", "CODE_OF_CONDUCT.fr.md", "bench/README.md", "docs/guides/publier.md", ...["mcp", "telemetry", "saas-kits", "motion-hub"].map((p) => `packages/${p}/README.md`)];
export const besideOf = (path) => (path.endsWith(".fr.md") ? path.replace(/\.fr\.md$/, ".md") : path.replace(/\.md$/, ".en.md"));
/** L'adresse du dépôt, dans les commandes d'un guide. Le générateur y met celle de sillage.config.json. */
export const addressed = (text, repo = githubRepo) => text.replace(/(shadcn@latest add )[\w.-]+\/[\w.-]+\/(?=[\w<])/g, `$1${repo}/`);
/** Ce que « pnpm catalog » remplit dans un README, blocs et adresse, ne se traduit pas. */
const byHand = (text) => addressed(text, "").replace(/<!-- (\w+) -->\n[\s\S]*?<!-- \/\1 -->/g, "").replace(/https:\/\/github\.com\/\S+(?=[^\n]*<!-- depot -->)/g, "");
/** L'empreinte d'un texte français, quelle que soit l'adresse du dépôt. Son anglais la porte : un français retouché se voit aussitôt. */
export const printOf = (text) => createHash("sha256").update(byHand(text)).digest("hex").slice(0, 12);
/** Un document la porte à la fin ; un skill, dans son en-tête : « translated-from: "fr-…" ». */
export const stamp = (text) => `<!-- fr: ${printOf(text)} -->`;
/** Un document dans une langue, sans son empreinte. Tant que l'anglais n'est pas écrit, le français. */
export function documentIn(lang, name, missing = []) {
  const { source } = DOCUMENTS[name];
  const own = `en/${name}.md`;
  if (lang === "fr") return { path: source, text: readFileSync(join(root, source), "utf8") };
  if (existsSync(join(root, own))) return { path: own, text: readFileSync(join(root, own), "utf8").replace(/\n*<!-- fr: \w+ -->\s*$/, "\n") };
  missing.push({ path: source, line: 1, text: `le document entier, à écrire dans ${own}` });
  return { path: source, text: readFileSync(join(root, source), "utf8") };
}

// --- Ce que les fiches disent d'elles-mêmes -----------------------------------
const list = (lines) => lines.map((line) => `- ${line}`).join("\n");
/** Au milieu d'une phrase, sans sa majuscule. */
const inside = (text) => `${text[0].toLowerCase()}${text.slice(1)}`;
/** Les gabarits de prompt. {{reglages}} et {{recette}} attendent les valeurs choisies ; le site les remplit en direct. */
const WORDS = {
  fr: {
    original: "- ceux d'origine",
    pair: (name, value) => `- ${name} : ${value}`,
    html: "HTML attendu :",
    setDocs: (n) => `${n} pièces installées dans components/sillage. Chacune a son exemple sur sa fiche.`,
    setWhen: (n) => `Un écran qui réunit ${n} pièces faites pour aller ensemble.`,
    cssDocs: (file) => `Un fichier CSS, à importer une fois : ${file}. Le HTML attendu est à la fin.`,
    kitDocs: (entry) => `Point d'entrée : import App from "${entry}". Une page entière : la rendre seule, sans l'enfermer dans une mise en page.`,
    pageDocs: (x) => `import { ${x.export} } from "${importOf(x.path)}". Une page entière, avec sa palette et ses polices : la rendre seule, sur toute la largeur.`,
    pageWhen: (niche) => `Une page de présentation à forte identité. Écrite pour ce métier : ${niche.toLowerCase()}. Sa mise en scène se reprend pour un autre sujet.`,
    pageAvoid: "Un écran de travail, un formulaire ou une page que l'on consulte dix fois par jour : la mise en scène y ralentirait la personne.",
    siteDocs: (x) => `import { ${x.export} } from "${importOf(x.path)}". Un site entier, avec sa palette et ses polices : le rendre seul, sur toute la largeur.`,
    siteAvoid: "L'application elle-même : un site présente et vend. Pour l'écran où l'on travaille, prendre un kit.",
    siteUses: ([first, ...rest]) => [first, ...rest.map(inside)].join(" ; "),
    /** Un site : ce qui le compose, ses réglages, les principes à garder et ses règles de mouvement. `install` : la commande, ou rien quand le code suit le texte. */
    site: {
      parts: { nav: "Navigation", hero: "Hero", demo: "Démonstration", proof: "Preuve", features: "Fonctions", plans: "Tarifs", faq: "Questions", end: "Appel final", foot: "Pied de page", extra: "Section signature" },
      titled: (title) => `« ${title} »`,
      number: (value) => String(value).replace(".", ","),
      brief: (x, { hero, outline, look }, install) =>
        `Monte le site « ${x.title} » (Sillage Research, licence MIT) dans ce projet React 19 et Tailwind CSS v4. ${x.summary}

## Ce que tu fais
1. ${install ? `Installe-le : \`${install}\`. Il arrive avec ses polices, en un seul fichier : import { ${x.export} } from "${importOf(x.path)}".` : `Crée \`components/${x.name}.tsx\` avec le code fourni à la fin, sans le réécrire. Installe ses polices : \`npm install ${x.dependencies.join(" ")}\`.`}
2. Rends \`<${x.export} />\` seul sur sa route, sur toute la largeur, sans l'enfermer dans une mise en page.
3. Remplace le nom, les textes, les prix et les preuves par les miens. S'il en manque, demande-les-moi : n'invente ni client, ni chiffre, ni avis. Une fois les vrais contenus en place, retire les phrases qui disent que le site est imaginaire.

## Structure, de haut en bas
Hero : ${hero.toLowerCase()}.
${outline}

## Réglages, dans LOOK
- Couleurs : ${x.palette.map((c) => `${c.role.toLowerCase()} ${c.value}`).join(", ")}
- Polices : ${x.fonts.map((f) => `${f.title}, ${f.role.toLowerCase()}`).join(" ; ")}
- Titres : graisse ${look.weight}, approche ${look.track} em, interligne ${look.lead}, jusqu'à ${look.size} rem
- Coins : ${look.round} px pour les surfaces, ${look.press} px pour les boutons
- Contenu large de ${look.wide} rem au plus, sections espacées de ${look.air} rem au plus
Pour une autre marque, commence par LOOK : les sections n'ont aucune couleur à elles, et celles d'un dessin sont écrites dans ce dessin. Le texte garde un contraste de 7, le texte second et celui posé sur l'accent de 4,5.

## Principes à garder
${list(x.principles.map((p) => `${p.title}. ${p.text}`))}

## Mouvement
${x.motion}
- Une seule scène bouge d'elle-même, et s'arrête hors de l'écran. Le reste répond à un geste.
- En mouvement réduit, chaque scène s'affiche finie, et rien ne manque.

## À respecter
- Emploi conseillé : ${x.uses.map(inside).join(" ; ")}.
- ${x.inspired.name} n'a inspiré que ces principes. N'y prends ni texte, ni image, ni logo, ni code.
- Garde le clavier, le focus visible et les titres dans l'ordre. Vérifie le site à 320 px de large, au clavier et en mouvement réduit.`,
    },
    tokens: {
      title: "Sillage Tokens",
      description: "Toutes les variables --sr-* : couleurs, typographie, rayons et mouvement, en clair et en sombre, mouvement réduit compris. Facultatif : chaque pièce apporte déjà celles qu'elle emploie.",
      docs: "Pour changer une valeur, la reposer sur :root dans votre feuille : elle l'emporte, et une prochaine installation n'y touche pas.",
      line: "Couleurs, tailles, rayons et durées, en un endroit",
      when: "Écrire ses propres écrans avec les variables du dépôt.",
      avoid: "Une seule pièce : elle apporte déjà les siennes.",
      prompt: (install) => `Ajoute toutes les variables de Sillage Research à ce projet.\nInstallation : ${install}\nFichier : craft/tokens.css\nPour changer une valeur, repose-la sur :root dans la feuille du projet, sans modifier le fichier installé.`,
    },
    bridge: {
      title: "Sillage aux couleurs de shadcn",
      description: "Les pièces de Sillage Research prennent les couleurs et l'arrondi du projet : --background, --primary, --border, --radius…",
      docs: "Les effets, les états et les graphiques gardent leurs couleurs : elles portent un sens.",
      line: "Les pièces prennent le thème shadcn du projet",
      when: "Un projet shadcn qui a déjà ses couleurs et son arrondi.",
      avoid: "Un projet sans les variables de shadcn : les pièces n'auraient plus de couleurs.",
      prompt: (install) => `Relie les pièces de Sillage Research aux couleurs et à l'arrondi de ce projet shadcn.\nInstallation : ${install}\nVérifie ensuite une pièce en clair et en sombre.`,
    },
    prompt: {
      sets: (x, install, used) =>
        `Construis cet écran avec ${used.length} pièces de Sillage Research (licence MIT), dans ce projet React 19 et Tailwind v4 : ${x.title.toLowerCase()}. ${x.line}\nInstallation : ${install}\n${used.map((c) => `- ${c.export}, import { ${c.export} } from "${importOf(c.path)}". ${c.summary}`).join("\n")}\nDécide d'abord ce que la personne vient faire sur cet écran, et mets-le en premier. Remplace les données d'exemple par celles du projet, sans inventer ni nom ni chiffre. Vérifie l'écran à 320 px, au clavier, en clair et en sombre.`,
      skills: (x, install) => `Installe le skill « ${x.name} » (${x.path}) dans le dossier de skills de ce projet, puis applique-le à ma demande.\nInstallation : ${install}`,
      transitions: (x, install) =>
        `Applique la transition « ${x.title} » de Sillage Research à l'élément concerné. Elle répond à cette question : ${x.summary}\nFichier : ${x.path}\nInstallation : ${install}\nVariables : ${x.variables.map((v) => v.name).join(", ")}\nRéglages choisis :\n{{reglages}}\nGarde le bloc prefers-reduced-motion.`,
      demos: (x, install) => `Reproduis le geste « ${x.title} » avec le composant ${x.component} de Sillage Research.\nInstallation : ${install}\nPourquoi il fonctionne :\n${list(x.why)}\nÀ utiliser : ${x.use}\nÀ éviter : ${x.avoid}\nRéglages choisis :\n{{reglages}}`,
      kits: (x, install, entry) =>
        `Monte le kit « ${x.title} » (Sillage Research, licence MIT) dans ce projet React 19 et Tailwind v4. ${x.summary}\nInstallation : ${install}\nPoint d'entrée : import App from "${entry}"\nComposants employés : ${x.components.join(", ")}\nÉtat à soigner d'abord : {{reglages}}\nMise en route :\n${list(x.launch)}\nUne fois les vraies données branchées, supprime sample.ts. Garde les états vides, d'erreur et d'attente.`,
      pages: (x, install) =>
        `Monte la page « ${x.title} » (Sillage Research, licence MIT) dans ce projet React 19 et Tailwind v4. ${x.summary}\nInstallation : ${install}\nImport : import { ${x.export} } from "${importOf(x.path)}"\nDirection artistique : ${x.direction}\nPalette : ${x.palette.map((c) => `${c.role.toLowerCase()} ${c.value}`).join(", ")}\nPolices : ${x.fonts.map((f) => `${f.title}, ${f.role.toLowerCase()}`).join(" ; ")}\nCe qui fait cette page, à garder :\n${list(x.craft)}\nÀ remplacer d'abord :\n${list(x.change)}\nRends-la seule, sur toute la largeur, sans l'enfermer dans une mise en page. N'invente ni client, ni chiffre, ni prix : demande-les-moi. Garde le repli en mouvement réduit et l'arrêt des scènes hors de l'écran. Vérifie-la à 320 px de large, au clavier et en mouvement réduit.`,
      engines: (x) =>
        `Utilise ${x.title} (${x.license}, ${x.repo}) dans ce projet. ${x.summary}\n${x.package ? `Installation : npm install ${x.package}@${x.version}. Charge-le à la demande avec import(), jamais dans le premier fichier de la page.` : `Mise en place : ${x.setup}`}\n${x.terms ? `Conditions : ${x.terms}\n` : ""}À savoir :\n${list(x.limits)}\nRecette de départ : {{recette}}\nRespecte prefers-reduced-motion et arrête toute boucle quand l'élément quitte l'écran.`,
      components: (x, install) =>
        `Ajoute ${x.export} (Sillage Research) à ce projet React 19 et Tailwind v4. ${x.summary}\nFichier : ${x.path}\nInstallation : ${install}\nImport : import { ${x.export} } from "${importOf(x.path)}"\nProps : ${x.props.map((p) => `${p.name}${p.required ? "" : "?"}: ${p.type}`).join("; ")}\nRéglages choisis :\n{{reglages}}\nEmploi : ${x.when}\nÀ éviter : ${x.avoid}\nGarde le clavier, le focus visible et le repli en mouvement réduit.`,
    },
  },
  en: {
    original: "- the original ones",
    pair: (name, value) => `- ${name}: ${value}`,
    html: "Expected HTML:",
    setDocs: (n) => `${n} pieces installed in components/sillage. Each one has its example on its page.`,
    setWhen: (n) => `A screen that brings together ${n} pieces made to work side by side.`,
    cssDocs: (file) => `One CSS file, to import once: ${file}. The expected HTML is at the end.`,
    kitDocs: (entry) => `Entry point: import App from "${entry}". It is a whole page: render it on its own, not inside a layout.`,
    pageDocs: (x) => `import { ${x.export} } from "${importOf(x.path)}". A whole page, with its own palette and fonts: render it on its own, full width.`,
    pageWhen: (niche) => `A presentation page with a strong identity. Written for this trade: ${niche.toLowerCase()}. Its staging can be reused for another subject.`,
    pageAvoid: "A work screen, a form or a page people open ten times a day: the staging would slow them down.",
    siteDocs: (x) => `import { ${x.export} } from "${importOf(x.path)}". A whole site, with its own palette and fonts: render it on its own, full width.`,
    siteAvoid: "The application itself: a site presents and sells. For the screen people work on, take a kit.",
    siteUses: ([first, ...rest]) => [first, ...rest.map(inside)].join("; "),
    site: {
      parts: { nav: "Navigation", hero: "Hero", demo: "Demo", proof: "Proof", features: "Features", plans: "Pricing", faq: "Questions", end: "Final call", foot: "Footer", extra: "Signature section" },
      titled: (title) => `“${title}”`,
      number: (value) => String(value),
      brief: (x, { hero, outline, look }, install) =>
        `Set up the “${x.title}” site (Sillage Research, MIT license) in this React 19 and Tailwind CSS v4 project. ${x.summary}

## What you do
1. ${install ? `Install it: \`${install}\`. It comes with its fonts, in a single file: import { ${x.export} } from "${importOf(x.path)}".` : `Create \`components/${x.name}.tsx\` with the code given at the end, without rewriting it. Install its fonts: \`npm install ${x.dependencies.join(" ")}\`.`}
2. Render \`<${x.export} />\` on its own route, full width, not inside a layout.
3. Replace the name, the copy, the prices and the proof with mine. If something is missing, ask me for it: do not invent customers, figures or reviews. Once the real content is in place, remove the sentences saying the site is imaginary.

## Structure, from top to bottom
Hero: ${hero.toLowerCase()}.
${outline}

## Settings, in LOOK
- Colors: ${x.palette.map((c) => `${c.role.toLowerCase()} ${c.value}`).join(", ")}
- Fonts: ${x.fonts.map((f) => `${f.title}, ${f.role.toLowerCase()}`).join("; ")}
- Headings: weight ${look.weight}, tracking ${look.track} em, line height ${look.lead}, up to ${look.size} rem
- Corners: ${look.round} px for surfaces, ${look.press} px for buttons
- Content up to ${look.wide} rem wide, sections up to ${look.air} rem apart
For another brand, start with LOOK: the sections have no color of their own, and those of a drawing are written in that drawing. Text keeps a contrast of 7, secondary text and text on the accent 4.5.

## Principles to keep
${list(x.principles.map((p) => `${p.title}. ${p.text}`))}

## Motion
${x.motion}
- Only one scene moves on its own, and it stops off screen. Everything else answers a gesture.
- In reduced motion, each scene shows its finished state, and nothing is missing.

## Rules
- Best used for: ${x.uses.map(inside).join("; ")}.
- ${x.inspired.name} only inspired these principles. Take no text, image, logo or code from it.
- Keep the keyboard, the visible focus and the headings in order. Check the site at 320 px wide, with the keyboard and in reduced motion.`,
    },
    tokens: {
      title: "Sillage Tokens",
      description: "Every --sr-* variable: colors, type, radii and motion, in light and dark, reduced motion included. Optional: each piece already brings the ones it uses.",
      docs: "To change a value, set it again on :root in your own stylesheet: yours wins, and the next install leaves it alone.",
      line: "Colors, sizes, radii and durations in one place",
      when: "Writing your own screens with the variables of this repository.",
      avoid: "A single piece: it already brings its own.",
      prompt: (install) => `Add every Sillage Research variable to this project.\nInstall: ${install}\nFile: craft/tokens.css\nTo change a value, set it again on :root in the project's stylesheet, without editing the installed file.`,
    },
    bridge: {
      title: "Sillage in shadcn colors",
      description: "Sillage Research pieces take the colors and radius of the project: --background, --primary, --border, --radius…",
      docs: "Effects, states and charts keep their own colors: they carry meaning.",
      line: "The pieces take the project's shadcn theme",
      when: "A shadcn project that already has its colors and radius.",
      avoid: "A project without the shadcn variables: the pieces would lose their colors.",
      prompt: (install) => `Connect the Sillage Research pieces to the colors and radius of this shadcn project.\nInstall: ${install}\nThen check one piece in light and in dark.`,
    },
    prompt: {
      sets: (x, install, used) =>
        `Build this screen with ${used.length} pieces from Sillage Research (MIT license), in this React 19 and Tailwind v4 project: ${x.title.toLowerCase()}. ${x.line}\nInstall: ${install}\n${used.map((c) => `- ${c.export}, import { ${c.export} } from "${importOf(c.path)}". ${c.summary}`).join("\n")}\nFirst decide what the person comes to do on this screen, and put it first. Replace the sample data with the project's own, without inventing names or figures. Check the screen at 320 px, with the keyboard, in light and dark.`,
      skills: (x, install) => `Install the skill “${x.name}” (${x.path}) in this project's skills folder, then apply it to my request.\nInstall: ${install}`,
      transitions: (x, install) =>
        `Apply the Sillage Research transition “${x.title}” to the element concerned. It answers this question: ${x.summary}\nFile: ${x.path}\nInstall: ${install}\nVariables: ${x.variables.map((v) => v.name).join(", ")}\nChosen settings:\n{{reglages}}\nKeep the prefers-reduced-motion block.`,
      demos: (x, install) => `Recreate the “${x.title}” gesture with the ${x.component} component from Sillage Research.\nInstall: ${install}\nWhy it works:\n${list(x.why)}\nUse it for: ${x.use}\nAvoid it for: ${x.avoid}\nChosen settings:\n{{reglages}}`,
      kits: (x, install, entry) =>
        `Set up the “${x.title}” kit (Sillage Research, MIT license) in this React 19 and Tailwind v4 project. ${x.summary}\nInstall: ${install}\nEntry point: import App from "${entry}"\nComponents used: ${x.components.join(", ")}\nState to get right first: {{reglages}}\nGetting started:\n${list(x.launch)}\nOnce the real data is connected, delete sample.ts. Keep the empty, error and loading states.`,
      pages: (x, install) =>
        `Set up the “${x.title}” page (Sillage Research, MIT license) in this React 19 and Tailwind v4 project. ${x.summary}\nInstall: ${install}\nImport: import { ${x.export} } from "${importOf(x.path)}"\nArt direction: ${x.direction}\nPalette: ${x.palette.map((c) => `${c.role.toLowerCase()} ${c.value}`).join(", ")}\nFonts: ${x.fonts.map((f) => `${f.title}, ${f.role.toLowerCase()}`).join("; ")}\nWhat makes this page, to keep:\n${list(x.craft)}\nReplace first:\n${list(x.change)}\nRender it on its own, full width, not inside a layout. Do not invent customers, figures or prices: ask me for them. Keep the reduced motion fallback and the scenes that stop off screen. Check it at 320 px wide, with the keyboard and in reduced motion.`,
      engines: (x) =>
        `Use ${x.title} (${x.license}, ${x.repo}) in this project. ${x.summary}\n${x.package ? `Install: npm install ${x.package}@${x.version}. Load it on demand with import(), never in the first file of the page.` : `Setup: ${x.setup}`}\n${x.terms ? `Terms: ${x.terms}\n` : ""}Good to know:\n${list(x.limits)}\nStarting recipe: {{recette}}\nRespect prefers-reduced-motion and stop every loop when the element leaves the screen.`,
      components: (x, install) =>
        `Add ${x.export} (Sillage Research) to this React 19 and Tailwind v4 project. ${x.summary}\nFile: ${x.path}\nInstall: ${install}\nImport: import { ${x.export} } from "${importOf(x.path)}"\nProps: ${x.props.map((p) => `${p.name}${p.required ? "" : "?"}: ${p.type}`).join("; ")}\nChosen settings:\n{{reglages}}\nUse it when: ${x.when}\nAvoid it when: ${x.avoid}\nKeep the keyboard, the visible focus and the reduced motion fallback.`,
    },
  },
};
const PREFIX = { saas: "saas-", pages: "page-", demos: "demo-", kits: "kit-", engines: "engine-", sets: "set-" };
/** Le nom sous lequel une pièce s'installe. */
export const itemName = (x) => `${PREFIX[x.kind] ?? ""}${x.name}`;

/** Ce qui remplace {{reglages}} ou {{recette}} quand personne n'a rien réglé : le serveur MCP et llms-full.txt s'en servent. */
function defaultsOf(x, { lang }) {
  const { pair, original } = WORDS[lang];
  if (x.kind === "kits") return x.states[0].label.toLowerCase();
  if (x.kind === "engines") return `${x.recipes[0].title} (${x.recipes[0].path})`;
  const lines = x.kind === "transitions" ? x.variables.map((v) => pair(v.name, v.value)) : x.kind === "components" ? x.props.filter((p) => p.default).map((p) => pair(p.name, p.default)) : [];
  return lines.join("\n") || original;
}
/** Ce que « dressed », dans la boîte à outils des sites, prend quand un réglage n'est pas écrit. */
const LOOK = { round: 16, press: 10, weight: 600, track: -0.02, lead: 1.08, size: 3.25, wide: 76, air: 8 };
/** Tout ce qu'un agent doit savoir d'un site avant d'y toucher. Sans `install`, le code suit le texte. */
export function siteBrief(x, { lang, config: names }, install) {
  const { parts, titled, number, brief } = WORDS[lang].site;
  const outline = x.outline.map(({ part, title, text }, i) => [`${i + 1}. ${parts[part]}.`, title && `${titled(title)}.`, text].filter(Boolean).join(" ")).join("\n");
  const look = Object.fromEntries(Object.entries({ ...LOOK, ...x.look }).filter(([, value]) => typeof value === "number").map(([key, value]) => [key, number(value)]));
  return brief(x, { hero: names.heroes[x.hero], outline, look }, install);
}
export function promptOf(x, repo, origin) {
  const install = `npx shadcn@latest add ${at(origin, `${repo.folder}${x.kind === "demos" ? x.component : itemName(x)}`)}`;
  if (x.kind === "saas") return siteBrief(x, repo, install);
  const more = x.kind === "sets" ? x.pieces.map((name) => repo.components.find((c) => c.name === name)) : x.kind === "kits" ? importOf(`${x.folder}/src/app.tsx`) : undefined;
  return WORDS[repo.lang].prompt[x.kind](x, install, more);
}

// --- Fiches --------------------------------------------------------------------
/** Un fichier de composant à sa place chez qui installe. La cible suit les alias de son components.json : « @components », « @lib », « @hooks ». */
const placed = (path, content, type) => ({ path, type, target: `@${placeOf(path)}`, content: published(path, content) });
/** Un site ne partage rien avec ce que le projet a déjà : il arrive en un seul fichier, sans la boîte à outils. */
const siteFile = (s) => ({ path: s.path, type: "registry:component", target: `@${placeOf(s.path)}`, content: wholePage(s) });
/** La page et ses outils. Elle a sa propre palette : aucune variable du dépôt ne l'accompagne. */
const pageFiles = (p) => [{ ...placed(p.path, p.source, "registry:component"), content: pageFile(p) }, ...p.shared.map((f) => placed(f.path, f.content, f.type))];
/** Un fichier sans alias shadcn. Sans « ~/ », la commande le range dans src/ quand le projet en a un. */
const loose = (path, target, content) => ({ path, type: "registry:file", target, content });
/** Les fichiers d'une fiche, et les variables qu'ils emploient : l'installation n'ajoute que celles-là. */
function withTokens(files) {
  const css = tokenRules(files.map((f) => f.content).join("\n"));
  return { files, ...(Object.keys(css["@layer base"][":where(:root)"]).length && { css }) };
}
/** Les composants du dépôt qu'un code importe s'installent avec lui. */
function withPieces(code, { folder }, origin) {
  const used = [...new Set([...code.matchAll(/from "@\/(?:sections|cta|effects|agent-ui|charts|interactions)\/([\w-]+)"/g)].map((m) => m[1]))];
  return used.length ? { registryDependencies: used.map((name) => at(origin, folder + name)) } : {};
}
/** Les variables du dépôt, tirées de celles que shadcn pose déjà : les pièces prennent les couleurs et l'arrondi du projet. */
const BRIDGE = {
  "--sr-paper": "var(--background)",
  "--sr-side": "var(--sidebar, var(--background))",
  "--sr-surface": "var(--card)",
  "--sr-card": "var(--muted)",
  "--sr-lift": "var(--accent)",
  "--sr-ink": "var(--foreground)",
  "--sr-ink-2": "var(--muted-foreground)",
  "--sr-ink-3": "var(--muted-foreground)",
  "--sr-rule": "var(--border)",
  "--sr-rule-strong": "color-mix(in oklab, var(--foreground) 24%, transparent)",
  "--sr-edge": "color-mix(in oklab, var(--foreground) 48%, var(--background))",
  "--sr-mark": "var(--primary)",
  "--sr-mark-hover": "color-mix(in oklab, var(--primary) 88%, var(--background))",
  "--sr-on-mark": "var(--primary-foreground)",
  "--sr-mark-wash": "color-mix(in oklab, var(--primary) 12%, var(--background))",
  "--sr-radius-inner": "calc(var(--radius) * 0.4)",
  "--sr-radius-control": "calc(var(--radius) * 0.8)",
  "--sr-radius-panel": "calc(var(--radius) * 1.4)",
};
const foundation = (name, file, css, { title, description, docs, prompt, ...said }, { folder }, origin) => ({
  name,
  type: "registry:style",
  title,
  description,
  categories: ["foundation"],
  css,
  docs,
  meta: { family: "foundation", file, ...said, prompt: prompt(`npx shadcn@latest add ${at(origin, folder + name)}`) },
});

/** Toutes les fiches du dépôt dans sa langue. En anglais, `interface` choisit celle des textes que les composants affichent. */
export function itemsFor(repo, origin) {
  const { config: names, folder, lang } = repo;
  const words = WORDS[lang];
  const from = (x) => ({ prompt: promptOf(x, repo, origin), defaults: defaultsOf(x, repo) });
  // Une fiche « en/ » parle anglais de bout en bout : ses commentaires, et ce que le composant affiche.
  const components = lang === "fr" ? repo.components : repo.components.map((c) => repo.texts.get(c.name));
  return [
    foundation("sillage-tokens", "craft/tokens.css", tokenRules(), words.tokens, repo, origin),
    foundation("sillage-shadcn", `registry/r/${folder}sillage-shadcn.json`, { "@layer base": { "html, .light, .dark": BRIDGE } }, words.bridge, repo, origin),
    ...components.map((c) => ({
      name: c.name,
      type: "registry:component",
      title: c.title,
      description: c.summary,
      categories: [c.category, ...c.tags],
      dependencies: c.dependencies,
      ...(c.devDependencies.length && { devDependencies: c.devDependencies }),
      ...withTokens([placed(c.path, c.source, "registry:component"), ...c.shared.map((f) => placed(f.path, f.content, f.type))]),
      meta: { family: c.category, group: names.groups[c.category][c.group], file: c.path, export: c.export, line: c.line, when: c.when, avoid: c.avoid, ux: c.ux, weight: c.weight, needs: c.needs, props: c.props, types: c.types, usage: c.usage, ...from(c) },
    })),
    ...repo.transitions.map((t) => ({
      name: t.name,
      type: "registry:item",
      title: t.title,
      description: t.summary,
      categories: ["transitions", ...t.tags],
      files: [loose(t.path, `sillage/transitions/${t.name}.css`, `${t.css.trimEnd()}\n\n/* ${words.html}\n\n${t.markup.trim()}\n*/\n`)],
      docs: words.cssDocs(`sillage/transitions/${t.name}.css`),
      meta: { family: "transitions", group: names.groups.transitions[t.group], file: t.path, line: t.line, needs: t.needs, variables: t.variables, usage: t.markup.trim(), ...from(t) },
    })),
    ...repo.sites.map((s) => ({
      name: itemName(s),
      type: "registry:block",
      title: s.title,
      description: s.summary,
      categories: ["saas", s.group, ...s.moods],
      dependencies: s.dependencies,
      ...(s.devDependencies.length && { devDependencies: s.devDependencies }),
      files: [siteFile(s)],
      docs: words.siteDocs(s),
      meta: {
        family: "saas", group: names.groups.saas[s.group], file: s.path, export: s.export, line: s.line, niche: s.niche, hero: names.heroes[s.hero], moods: s.moods.map((mood) => names.moods[mood]), inspired: s.inspired,
        principles: s.principles.map(({ title, text }) => ({ title, text })), direction: s.mood, motion: s.motion, when: words.siteUses(s.uses), avoid: words.siteAvoid,
        outline: s.outline.map(({ part, title, text }) => [words.site.parts[part], title, text]), palette: s.palette, fonts: s.fonts.map(({ title, role }) => `${title}, ${role.toLowerCase()}`), ...from(s),
      },
    })),
    ...repo.pages.map((p) => ({
      name: itemName(p),
      type: "registry:block",
      title: p.title,
      description: p.summary,
      categories: ["pages", p.group],
      dependencies: p.dependencies,
      ...(p.devDependencies.length && { devDependencies: p.devDependencies }),
      files: pageFiles(p),
      docs: words.pageDocs(p),
      meta: { family: "pages", group: names.groups.pages[p.group], file: p.path, export: p.export, line: p.line, niche: p.niche, direction: p.direction, when: words.pageWhen(p.niche), avoid: words.pageAvoid, craft: p.craft, change: p.change, palette: p.palette, fonts: p.fonts.map(({ title, role }) => `${title}, ${role.toLowerCase()}`), ...(p.sources.length && { sources: p.sources }), ...from(p) },
    })),
    ...repo.demos.map((d) => ({
      name: itemName(d),
      type: "registry:item",
      title: d.title,
      description: d.line,
      categories: ["demos", d.group],
      registryDependencies: [at(origin, folder + d.component)],
      meta: { family: "demos", group: names.groups.demos[d.group], file: d.path, component: d.component, inspiration: d.inspiration, why: d.why, when: d.use, avoid: d.avoid, ...from(d) },
    })),
    ...repo.sets.map((s) => ({
      name: itemName(s),
      type: "registry:block",
      title: s.title,
      description: s.line,
      categories: ["sets"],
      registryDependencies: s.pieces.map((name) => at(origin, folder + name)),
      docs: words.setDocs(s.pieces.length),
      meta: { family: "sets", file: "sillage.config.json", line: s.line, pieces: s.pieces, when: words.setWhen(s.pieces.length), ...from(s) },
    })),
    ...repo.kits.map((k) => ({
      name: itemName(k),
      type: "registry:block",
      title: k.title,
      description: k.summary,
      categories: ["kits"],
      registryDependencies: k.components.map((c) => at(origin, folder + c.split("/")[1])),
      ...withTokens([
        ...k.files.map((f) => ({ path: f.path, type: f.name.endsWith(".tsx") ? "registry:component" : "registry:lib", target: `@${placeOf(f.path)}`, content: f.content })),
        ...k.shared.map((f) => placed(f.path, f.content, f.type)),
      ]),
      docs: words.kitDocs(importOf(`${k.folder}/src/app.tsx`)),
      meta: { family: "kits", file: k.path, line: k.line, components: k.components, states: k.states.map((s) => s.label), launch: k.launch, ...from(k) },
    })),
    ...repo.engines.map((e) => ({
      name: itemName(e),
      type: "registry:item",
      title: e.title,
      description: e.summary,
      categories: ["engines", e.group],
      ...(e.package && { dependencies: [e.package] }),
      ...withPieces(e.recipes.map((r) => r.code).join("\n"), repo, origin),
      ...withTokens([...new Map(e.recipes.flatMap((r) => [r, ...r.with]).map((f) => [f.path, f])).values()].map((f) => loose(f.path, `sillage/recipes/${e.name}/${f.file}`, /\.tsx?$/.test(f.file) ? published(f.path, f.code) : f.code))),
      meta: { family: "engines", group: names.groups.engines[e.group], file: e.path, homepage: e.repo, license: e.license, version: e.version, line: e.line, limits: e.limits, recipes: e.recipes.map((r) => r.title), ...from(e) },
    })),
    ...repo.skills.map((s) => ({
      name: s.name,
      type: "registry:item",
      title: s.title,
      description: s.description,
      categories: ["skills", s.domain],
      files: [{ path: "SKILL.md", content: s.source }, ...s.files.filter((f) => !f.path.endsWith(".test.mjs"))].map(({ path, content }) => ({ path: `${s.folder}/${path}`, type: "registry:file", target: `~/.claude/skills/${s.name}/${path}`, content })),
      meta: { family: "skills", group: names.domains[s.domain], domain: s.domain, file: s.path, evals: `skills/${s.domain}/${s.name}/eval.json`, cases: s.evals?.cases?.length ?? 0, prompt: promptOf(s, repo, origin) },
    })),
  ];
}
