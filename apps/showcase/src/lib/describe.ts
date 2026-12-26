import { catalog, type Section } from "~/lib/catalog";
import { headOf, type Head } from "~/lib/head";
import { bare } from "~/lib/lang";
import { demos, pieces } from "~/lib/pieces";
import { explained } from "~/lib/reasons";
import { sites } from "~/lib/saas";
import { firstOf, texts } from "~/lib/texts";

/** Un titre et sa description : de quoi présenter une page à un moteur ou à qui reçoit son lien. */
export interface FullHead extends Head {
  description: string;
}

const ended = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);
/** Des phrases entières, tant qu'elles tiennent dans ce qu'un moteur affiche. Une ligne trop courte prend toujours la suivante : il la coupera lui-même. */
const told = (...parts: (string | undefined)[]) => {
  const [first = "", ...rest] = parts.flatMap((part) => (part ? ended(part).split(/(?<=[.!?])\s+/) : []));
  return rest.reduce((text, next) => (text.length < 70 || text.length + next.length < 165 ? `${text} ${next}` : text), first);
};

const { counts, guides } = catalog;
/** Lues par scripts/build-pages.mjs, et par une page ouverte sans recharger. À part des titres : elles demandent les phrases entières du catalogue. */
const descriptions = new Map<string, string>([
  ["/", `L’alternative 100\u00a0% gratuite aux bibliothèques d’interface payantes\u00a0: ${counts.saas} sites SaaS, ${counts.components} composants React, ${counts.pages} pages WebGL, ${counts.skills} skills. MIT, serveur MCP intégré.`],
  ...(Object.keys(catalog.categories) as Section[]).map((s): [string, string] => [`/${s}`, catalog.categories[s].line]),
  ...pieces.map((p): [string, string] => [p.href, told(p.line, texts.pieces[p.name], p.family === "transitions" ? "Un fichier CSS à copier, licence MIT" : undefined)]),
  ...sites.map((s): [string, string] => [`/saas/${s.name}`, told(s.line, `${s.niche}. Inspiré de ${s.inspired}, code et prompt à copier, licence MIT`)]),
  ...catalog.pages.map((p): [string, string] => [`/pages/${p.name}`, told(p.line, `${p.niche}, code et prompt à copier, licence MIT`)]),
  ...demos.map((d): [string, string] => [d.href, told(d.line, ...(d.ux ? explained(d.ux).why : []))]),
  ...catalog.engines.map((e): [string, string] => [`/engines/${e.name}`, told(e.line, texts.engines[e.name])]),
  ...catalog.kits.map((k): [string, string] => [`/kits/${k.name}`, told(texts.kits[k.name])]),
  ...catalog.skills.map((s): [string, string] => [`/skills/${s.name}`, firstOf(texts.skills[s.name] ?? "")]),
  ["/guides/installer", guides.installer.summary],
  ["/guides/blender", guides.blender.summary],
  ["/open-ui", guides["open-ui"].summary],
  ["/principles", "Couleurs, tailles, rayons et durées de toutes les pièces, la grammaire du mouvement, et la liste de ce qui est refusé."],
  ["/selection", "Gardez plusieurs pièces, avec leurs réglages, et repartez avec un seul prompt. Des ensembles prêts pour commencer."],
  ["/mcp", "Branchez Claude, ChatGPT, Codex ou Cursor au catalogue\u00a0: votre agent cherche une pièce et prend son code. Une adresse, cinq outils, lecture seule."],
  ["/legal", "Qui publie ce site, ce qu’il garde sur votre appareil, ce qu’il compte, et comment tout effacer."],
]);

export const describe = (path: string): string => descriptions.get(bare(path)) ?? "Cette adresse ne mène à aucune page du catalogue.";
export const fullHeadOf = (path: string): FullHead => ({ ...headOf(path), description: describe(path) });
