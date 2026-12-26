/**
 * THIRD_PARTY_LICENSES.md, écrit d'après les paquets réellement installés, dépendances indirectes comprises.
 * Une version qui change, un paquet qui arrive : le fichier suit, et l'intégration continue refuse un fichier en retard.
 */
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { readEngines, readFonts, readPages, root } from "./lib-catalog.mjs";
import { readSites } from "./lib-sites.mjs";

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
/** Le dossier d'un paquet, vu depuis celui qui le demande. */
const folderOf = (name, from) => {
  for (let at = from; at !== dirname(at); at = dirname(at)) {
    const path = join(at, "node_modules", name);
    if (existsSync(join(path, "package.json"))) return realpathSync(path);
  }
  return null;
};
const site = (repository) => {
  const raw = (typeof repository === "string" ? repository : repository?.url) ?? "";
  const short = raw.replace(/^git\+/, "").replace(/^(ssh:\/\/)?git@github\.com[:/]/, "https://github.com/").replace(/^git:\/\//, "https://").replace(/^github:/, "https://github.com/").replace(/\.git$/, "");
  return /^[\w.-]+\/[\w.-]+$/.test(short) ? `https://github.com/${short}` : short;
};
const textOf = (folder) => {
  const file = readdirSync(folder).find((f) => /^(licen[cs]e|copying)/i.test(f));
  return file ? readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n").trim() : "";
};
/** Un paquet qui ne nomme personne, ni dans sa licence ni dans sa fiche : le nom vient de l'historique de son dépôt. */
const SIGNED = { "element-behaviors": "Joe Pea" };
/** Les lignes « Copyright … » du fichier de licence ; à défaut, l'auteur annoncé par le paquet. */
function holders(folder, pkg) {
  // La mention de la FSF en tête d'une LGPL protège le texte de la licence, pas le paquet.
  const lines = [...textOf(folder).matchAll(/^[\s*#>]*(copyright\s+(?:\(c\)|©|\d{4}).*)$/gim)].map((m) => m[1].trim().replace(/\s+/g, " ").replace(/ \(https?:.*?\).*$/, "").replace(/\.$/, "")).filter((l) => !/Free Software Foundation/.test(l));
  if (lines.length) return [...new Set(lines)].join(" ; ");
  const who = pkg.author ?? pkg.contributors?.[0];
  const author = (typeof who === "string" ? who : who?.name) ?? SIGNED[pkg.name];
  return author ? `Copyright ${author.replace(/\s*[<(].*$/, "")}` : "voir le dépôt du projet";
}
/** Un paquet et tout ce qu'il amène. */
function gather(names, from, into = new Map()) {
  for (const name of names) {
    const folder = folderOf(name, from);
    if (!folder) throw new Error(`${name} n'est pas installé : lancez pnpm install`);
    const pkg = json(join(folder, "package.json"));
    const key = `${pkg.name}@${pkg.version}`;
    if (into.has(key)) continue;
    into.set(key, { name: pkg.name, version: pkg.version.replace(/^v/, ""), license: pkg.license ?? "MIT", repo: site(pkg.repository), holder: holders(folder, pkg), text: textOf(folder) });
    gather(Object.keys(pkg.dependencies ?? {}), folder, into);
  }
  return into;
}
const outside = (workspace, kind = "dependencies") => Object.keys(json(join(root, workspace, "package.json"))[kind] ?? {}).filter((n) => !n.startsWith("@sillage"));
const rows = (map) => [...map.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, "en", { numeric: true })).map((p) => `| ${p.repo ? `[${p.name}](${p.repo})` : p.name} | ${p.version} | ${p.license} | ${p.holder.replaceAll("|", "\\|")} |`);
const table = (map) => ["| Paquet | Version | Licence | Mention |", "| --- | --- | --- | --- |", ...rows(map)].join("\n");
const licenceText = (name, from) => textOf(folderOf(name, from));
/** Les licences dont le texte change d'un projet à l'autre : chacune est donnée en entier. */
const SHARED = new Set(["MIT", "OFL-1.1", "Apache-2.0", "Unlicense"]);
const BSD2 = `Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;
const fence = "```";

const byName = ([a], [b]) => a.localeCompare(b);
const oflText = () => licenceText("@fontsource-variable/sofia-sans", join(root, "apps/showcase"));
/** Les polices servies par le site, chacune avec sa mention : la licence OFL demande qu'elles voyagent ensemble. */
export const fontNotices = () =>
  `${Object.entries(readFonts()).filter(([, f]) => !f.bundled).sort(byName).map(([, f]) => `${f.title} (${f.package} ${f.version})\n${f.faces.map((one) => one.file).join(", ")}\n${f.copyright}`).join("\n\n")}\n\n${oflText().replace(/^[\s\S]*?(?=This Font Software is licensed)/, "")}\n`;

export function thirdParty() {
  const showcase = join(root, "apps/showcase");
  const shipped = gather(outside("apps/showcase"), showcase);
  gather(outside("packages/motion-hub"), join(root, "packages/motion-hub"), shipped);
  const server = gather(outside("packages/mcp"), join(root, "packages/mcp"));
  const tools = new Map();
  for (const w of [".", "apps/showcase", "packages/telemetry"])
    for (const name of outside(w, "devDependencies")) {
      const pkg = json(join(folderOf(name, join(root, w)), "package.json"));
      tools.set(name, `[${name}](${site(pkg.repository)}) (${pkg.license})`);
    }
  const apart = readEngines().filter((e) => !e.package);
  const mit = licenceText("react", showcase).replace(/^[\s\S]*?(?=Permission is hereby granted)/, "");
  const ofl = oflText();
  const [pages, sites] = [readPages(), readSites()];
  const usedBy = (list, family) => list.filter((p) => p.fonts.some((f) => f.family === family)).map((p) => p.title).join(", ");
  const typefaces = Object.entries(readFonts()).sort(byName).map(([family, f]) => `| [${f.title}](https://www.npmjs.com/package/${f.package}) | ${f.version} | ${usedBy(pages, family)} | ${usedBy(sites, family)} | ${f.copyright.replaceAll("|", "\\|")} |`);
  const apache = licenceText("typescript", root);
  const own = [...shipped.values()].filter((p) => !SHARED.has(p.license)).sort((a, b) => a.name.localeCompare(b.name));
  for (const p of own) if (!p.text && p.license !== "BSD-2-Clause") throw new Error(`${p.name} (${p.license}) : texte de licence absent du paquet, à joindre à la main`);
  const copyleft = own.filter((p) => /GPL/.test(p.license));
  // Une licence plus exigeante ne doit jamais arriver sans que quelqu'un l'ait lue.
  for (const p of copyleft) if (p.name !== "element-behaviors") throw new Error(`${p.name} arrive sous ${p.license} : à examiner avant de publier`);

  return `# Licences des projets tiers

Le code de Sillage Research est sous licence MIT : voir [LICENSE](LICENSE). Ce fichier liste ce qui vient d'ailleurs, sous quelle licence, et où c'est employé.
Il est écrit par \`pnpm catalog\` d'après les paquets installés : ne le modifiez pas à la main.

## Ce qui ne demande rien

Les composants de \`packages/ui\`, les transitions de \`craft/transitions\` et les kits de \`packages/saas-kits\` ont été écrits pour ce dépôt. Copiés dans votre projet, ils n'amènent que React. Une exception : \`ModelStage\` demande à votre projet d'installer Three.js.

Les pages de \`packages/pages\` aussi ont été écrites pour ce dépôt : formes, matières, lumières et sons sont calculés, sans image ni modèle venus d'ailleurs. Copiées, elles demandent leurs polices, et Three.js quand leur scène est en volume.

Les sites de \`packages/saas-sites\` de même. Chacun cite le site dont il a étudié la composition, avec un lien. Il n'en reprend ni code, ni texte, ni image, ni logo : ses entreprises, ses chiffres et ses prix sont imaginaires, et il le dit. Copiés, ils ne demandent que leurs polices.

Les démonstrations citent parfois un produit dont le geste a été observé à l'usage. Aucun code, texte, image ni marque n'en est repris.

## Ce que le site emploie

Les paquets du site et des recettes, avec tout ce qu'ils amènent. Quelques-uns, comme ceux de Babel, ne servent qu'à fabriquer les autres et n'arrivent pas dans les pages.

${table(shipped)}

Three.js apporte aussi le décodeur [Draco](https://github.com/google/draco) (Copyright Google, licence Apache 2.0), servi tel quel pour lire les modèles 3D.

**\`element-behaviors\` est sous licence LGPL 3.0.** C'est le seul paquet de cette liste dont la licence est plus exigeante que MIT. Il vient avec Lume, et n'est chargé que par les deux recettes de ce moteur. Il est employé sans modification. Le code source complet du site est public et se reconstruit avec \`pnpm build\` : chacun peut donc le remplacer par une autre version, comme la licence le demande. Si vous adoptez Lume dans un produit fermé, lisez ce point avant.

## Polices des pages et des sites

Fichiers des paquets [Fontsource](https://github.com/fontsource/font-files), repris tels quels dans \`apps/showcase/public/fonts\`, jeu latin seul. Commit Mono, que le site emploie déjà pour son code, vient avec lui. Toutes sont sous licence SIL Open Font License 1.1, dont le texte est plus bas.

| Police | Version | Pages | Sites | Mention |
| --- | --- | --- | --- | --- |
${typefaces.join("\n")}

## Données

| Source | Emploi | Conditions |
| --- | --- | --- |
| [Natural Earth](https://www.naturalearthdata.com), carte au 1:50 000 000 | Les terres de \`LiveGlobe\`, réduites à une grille de points dans \`packages/ui/lib/land.ts\` | Domaine public |
| [world-atlas](https://github.com/topojson/world-atlas) 2.0.2 | Le fichier lu par \`scripts/build-land.mjs\` pour fabriquer cette grille. Il n'est pas dans le dépôt | ISC, Copyright 2013-2019 Michael Bostock |

Le modèle \`molette.glb\` est fabriqué par \`scripts/build-model.mjs\` : il fait partie du dépôt.

## Marques

Les logos de GitHub, de Claude et de ChatGPT, dans \`apps/showcase/src/ui/logos.tsx\`, ont le tracé de [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0 1.0). Ils restent les marques de GitHub, d'Anthropic et d'OpenAI. Le premier mène au dépôt, les deux autres disent avec quels agents le serveur MCP fonctionne. Sillage Research n'est lié à aucune de ces entreprises, et aucune ne le recommande.

Chacune fixe ses règles d'emploi : [GitHub](https://brand.github.com/foundations/logo), [Anthropic](https://www.anthropic.com/legal/trademark-guidelines), [OpenAI](https://openai.com/brand/). Dans \`sillage.config.json\`, \`agentLogos\` à \`false\` retire les logos de Claude et de ChatGPT de tout le site.

## Moteurs présentés, non inclus

Leur page explique comment les installer. Aucun de leurs fichiers n'est dans le dépôt : seules nos recettes y sont.

| Projet | Version essayée | Licence | Mention |
| --- | --- | --- | --- |
${apart.map((e) => `| [${e.title}](${e.repo}) | ${e.version ?? "sans version"} | ${e.license} | ${e.copyright} |`).join("\n")}

**Remotion n'est pas un logiciel libre.** ${apart.find((e) => e.name === "remotion").terms} Le texte qui fait foi est [le sien](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).

**affectui a deux offres.** Seules les pièces publiées dans son dépôt sont sous licence MIT. Nos deux recettes montrent la même idée avec nos propres composants.

## Serveur MCP

\`packages/mcp\` demande ces paquets à l'installation. Ils ne sont pas copiés dans le dépôt.

${table(server)}

## Outils de développement

Ils construisent et vérifient le dépôt, et ne partent pas avec le site : ${[...tools].sort(([a], [b]) => a.localeCompare(b)).map(([, text]) => text).join(", ")}. [Wrangler](https://github.com/cloudflare/workers-sdk) (MIT OR Apache-2.0) est lancé à la demande pour la télémétrie.

## Textes des licences

### MIT

La mention de chaque projet figure dans les tableaux ci-dessus. Le texte est le même pour tous :

\`\`\`text
${mit}
\`\`\`

${own.map((p) => `### ${p.license} (${p.name})\n\n${p.holder}\n\n${fence}text\n${p.text || BSD2}\n${fence}`).join("\n\n")}

La LGPL complète la GPL 3.0, dont le texte est dans [licenses/GPL-3.0.txt](licenses/GPL-3.0.txt).

### SIL Open Font License 1.1 (Sofia Sans, Commit Mono et les polices des pages et des sites)

\`\`\`text
${ofl}
\`\`\`

### Apache 2.0 (Draco)

\`\`\`text
${apache}
\`\`\`
`;
}
