import raw from "~/generated/catalog.json";
import type { Demo } from "~/lib/demo";
import type { Pair } from "~/lib/palette";
import type { Hunk, Source } from "~/lib/snippet";

export type Kind = "components" | "transitions" | "skills";

export type Family = "sections" | "cta" | "effects" | "transitions" | "agent-ui" | "charts" | "interactions";
/** Les entrées de la barre latérale qui viennent du registre. */
export type Section = Family | "saas" | "pages" | "demos" | "kits" | "engines" | "skills";

export interface PropDoc {
  name: string;
  type: string;
  required: boolean;
  default?: string;
  description: string;
}
/** Ce qu'une pièce attend du navigateur ou de vous, au-delà du minimum commun. */
export interface Need {
  what: string;
  /** Premières versions qui le connaissent. */
  since?: string;
  /** Ce qui se passe quand il manque. */
  without: string;
}
export interface ComponentDetail extends Source {
  kind: "components";
  name: string;
  category: Family;
  tags: string[];
  summary: string;
  when: string;
  avoid: string;
  detail: string;
  a11y: string;
  /** Pourquoi ce geste, et qui l'a établi. Tous les CTA en ont une. */
  ux?: { note: string; source: { label: string; href: string } };
  keyboard: [string, string][];
  props: PropDoc[];
  /** Les types que citent les props, déjà colorés. Vide quand elles se suffisent. */
  typesHtml: string;
  /** Ko compressés, sans React : au chargement, puis à l'usage. Absent tant que la pièce n'est pas pesée. */
  weight?: { first: number; later?: number };
  needs: Need[];
  /** Vérifications jouées dans un navigateur, comptées dans les fichiers de contrôle. */
  proofs: number;
  path: string;
  shared: string[];
  /** Paquets npm à installer, en plus de React. */
  dependencies: string[];
  devDependencies: string[];
  bodyHtml: string;
  /** Les lignes qui changent quand les textes passent en anglais. Vide quand la pièce n'en a pas. */
  english: Hunk[];
}
export interface TransitionDetail {
  kind: "transitions";
  name: string;
  title: string;
  category: Family;
  tags: string[];
  summary: string;
  path: string;
  needs: Need[];
  lines: number;
  css: string;
  markup: string;
  markupHtml: string;
  notes: string;
  notesHtml: string;
  variables: { name: string; value: string; description: string }[];
}
export type PieceDetail = ComponentDetail | TransitionDetail;
export interface EvalCase {
  id: string;
  title: string;
  trap?: boolean;
  /** La demande, déjà mise en page. */
  html: string;
  criteria: { id: string; check: string }[];
}
export interface SkillDetail {
  kind: "skills";
  name: string;
  title: string;
  domain: string;
  description: string;
  path: string;
  folder: string;
  source: string;
  html: string;
  cases: EvalCase[];
  files: { path: string; content: string }[];
}
export interface Entry {
  name: string;
  title: string;
  category: Family;
  tags: string[];
  lines: number;
  /** Ce que fait la pièce, en une ligne courte. Ses phrases entières sont dans lib/texts.ts. */
  line: string;
  rank: number;
  span?: 2;
  /** Cadrage de l'aperçu, quand la démo sert de vignette. */
  mini?: { width?: number; zoom?: number; fill?: boolean };
  /** Le sous-groupe de sa famille : une clé de `groups`. */
  group: string;
}
/** Une démo commentée, telle que le menu et les cartes la montrent. */
export interface DemoEntry {
  name: string;
  number: string;
  title: string;
  group: string;
  component: string;
  path: string;
  line: string;
  /** Réglages de départ, quand ils diffèrent de ceux du composant. */
  values?: Record<string, string | number | boolean>;
}
/** La même, avec ce qui la rend bonne : lib/reasons.ts. */
export interface UxDemo extends DemoEntry {
  inspiration: string;
  why: string[];
  use: string;
  avoid: string;
}
/** Un site d'éditeur de logiciel, de quoi le nommer. */
export interface SiteName {
  name: string;
  title: string;
  group: string;
}
/** Une page web entière, écrite pour une niche, avec sa direction artistique. */
export interface PageEntry {
  name: string;
  title: string;
  line: string;
  niche: string;
  group: string;
  /** Sa couleur de fond, le temps que son affiche arrive. */
  back: string;
  fonts: string[];
}
export interface PageDetail extends Omit<PageEntry, "back" | "fonts"> {
  summary: string;
  direction: string;
  /** Ce qui fait la page, à garder. */
  craft: string[];
  /** Ce qu'il faut remplacer d'abord. */
  change: string[];
  palette: { role: string; value: string }[];
  fonts: { family: string; name: string; role: string; from: string; copyright: string }[];
  sources: { label: string; href: string }[];
  path: string;
  export: string;
  lines: number;
  dependencies: string[];
  devDependencies: string[];
}
/** La page et ses outils en un seul fichier, colorés. À part : c'est le plus lourd de la fiche, et il se lit tout en bas. */
export interface PageCode {
  html: string;
}
/** Un moteur, de quoi le nommer. Ce qui le compare aux autres est dans lib/engines.ts. */
export interface EngineName {
  name: string;
  title: string;
  line: string;
  group: string;
}
export interface EngineEntry extends EngineName {
  rank: number;
  summary: string;
  /** Où le moteur s'exécute. */
  runs: string;
  /** Paquet npm, quand le dépôt l'installe. */
  package?: string;
  version?: string;
  /** Date de la dernière version, relevée à l'écriture de la fiche. */
  released?: string;
  /** Mise en place, quand le moteur ne vient pas de npm. */
  setup?: string;
  license: string;
  /** Conditions à connaître quand la licence n'est pas libre. */
  terms?: string;
  repo: string;
  links?: { label: string; href: string }[];
  /** Ko compressés, mesurés par scripts/measure-engines.mjs. */
  weight?: number;
  strengths: string[];
  limits: string[];
  /** Réponses à la question « Quel outil choisir ? ». */
  fits: { need: string; best?: boolean; why: string }[];
  recipes: number;
  /** Image et film de la première recette, dans public/renders. */
  poster: string;
  film: string;
}
export interface Recipe {
  id: string;
  title: string;
  note: string;
  file: string;
  path: string;
  codeHtml: string;
  /** Fichiers que la recette importe. */
  with: { file: string; path: string; code: string }[];
  /** Vrai quand la recette tourne dans la page. */
  live?: boolean;
  /** Sinon : le film qu'elle rend, et la commande. */
  film?: string;
  run?: string;
  /** Ce qui reste à faire une fois la commande lancée. */
  after?: string;
}
export interface EngineDetail extends Omit<EngineEntry, "recipes" | "poster" | "film"> {
  path: string;
  prompt: string;
  recipes: Recipe[];
}
export interface KitEntry {
  name: string;
  title: string;
  line: string;
  components: string[];
  files: number;
}
/** Des pièces faites pour aller ensemble sur un même écran. */
export interface PieceSet {
  name: string;
  title: string;
  line: string;
  pieces: string[];
}
export interface KitDetail {
  title: string;
  summary: string;
  line: string;
  path: string;
  folder: string;
  launch: string[];
  /** Les situations à montrer. La première est l'état normal. */
  states: { id: string; label: string }[];
  components: string[];
  prompt: string;
  files: { path: string; name: string; html: string }[];
}
/** Les pages écrites en Markdown dans docs/guides. */
export type GuideName = "installer" | "blender" | "open-ui";
export interface Catalog {
  /** « compte/nom » du dépôt GitHub : `githubRepo`, dans sillage.config.json. */
  githubRepo: string;
  /** Adresse du site, choisie avec « pnpm catalog --site ». */
  site: string;
  /** Les logos de Claude et de ChatGPT sur « Try MCP ». Leurs propriétaires demandent un accord : `agentLogos` à `false`, dans sillage.config.json, les retire. */
  agentLogos: boolean;
  summary: string;
  /** Qui publie cette copie du site. Rempli dans sillage.config.json ; vide, la page des mentions le dit. `anonymous` : la personne a choisi de ne pas se nommer. `xHandle` : son compte X, sans l'arobase. */
  publisher: Record<"name" | "address" | "contact" | "xHandle" | "host", string> & { anonymous: boolean };
  guides: Record<GuideName, { title: string; summary: string }>;
  /** Les navigateurs que tout le catalogue suppose. */
  browsers: string;
  /** Les gris et la couleur d'action d'origine, en clair et en sombre : ce qu'une marque peut reprendre. */
  palette: Record<string, Pair>;
  /** Comptés dans registry/index.json par le générateur. Aucun chiffre n'est écrit ailleurs. */
  counts: Record<Section | "components" | "evalCases" | "recipes", number>;
  categories: Record<Section, { label: string; line: string }>;
  domains: Record<string, string>;
  /** Dans chaque famille, les sous-groupes et leur ordre. */
  groups: Record<Family | "saas" | "pages" | "demos" | "engines", Record<string, string>>;
  /** Comment un site SaaS s'ouvre, et ce qui s'en dégage : de quoi filtrer la galerie. */
  heroes: Record<string, string>;
  moods: Record<string, string>;
  /** Les questions de la matrice, et ce qui se fait sans moteur. */
  engineNeeds: Record<string, { label: string; first: string; href?: string }>;
  tags: Record<string, string>;
  components: Entry[];
  transitions: Entry[];
  /** De quoi nommer les cent sites. Leurs cartes sont dans lib/saas.ts. */
  saas: SiteName[];
  pages: PageEntry[];
  demos: DemoEntry[];
  engines: EngineName[];
  sets: PieceSet[];
  kits: KitEntry[];
  skills: { name: string; title: string; domain: string; cases: number; script: boolean }[];
}

export const catalog = raw as unknown as Catalog;

/** L'adresse où le site répond. Une page écrite d'avance, elle, ne connaît que celle de sillage.config.json. */
export const origin = typeof location === "undefined" ? catalog.site : location.origin;

/** Un fichier du dépôt sur GitHub. */
export const sourceOf = (path: string) => `https://github.com/${catalog.githubRepo}/blob/main/${path}`;
/** Le formulaire de signalement, avec le nom de la pièce déjà écrit. */
export const reportOf = (name: string) => `https://github.com/${catalog.githubRepo}/issues/new?template=defaut.yml&piece=${encodeURIComponent(name)}`;

/** Faux tant que le dépôt n'a pas d'adresse publique : le site sert alors lui-même les fiches installables. */
export const published = !catalog.githubRepo.startsWith("VOTRE-COMPTE/");

const details = import.meta.glob("../generated/items/*.json", { import: "default" });
const demos = import.meta.glob<Demo>(["../demos/*.demo.tsx", "../demos/transitions/*.demo.tsx"], { import: "default" });

/** React lit ces deux champs : une fiche déjà chargée s'affiche dans le même rendu, sans passer par l'attente. */
export function mark<T>(promise: Promise<T>): Promise<T> {
  const seen = promise as Promise<T> & { status?: string; value?: T };
  promise.then(
    (value) => Object.assign(seen, { status: "fulfilled", value }),
    () => undefined,
  );
  return promise;
}

/** Une même promesse par entrée : revenir sur une page déjà vue ne repasse pas par l'attente. */
const cache = new Map<string, Promise<unknown>>();
export function once<T>(key: string, load: (() => Promise<unknown>) | undefined): Promise<T> | null {
  if (!load) return null;
  const known = cache.get(key) ?? mark(load());
  cache.set(key, known);
  return known as Promise<T>;
}

export function loadDetail<T>(kind: Kind | "pages" | "code" | "kits" | "engines", name: string): Promise<T> | null {
  const key = `../generated/items/${kind}.${name}.json`;
  return once<T>(key, details[key]);
}
export interface Doc {
  title: string;
  /** Chapeau d'un guide, déjà en HTML. */
  summary?: string;
  prompt?: string;
  text: string;
  html: string;
}
const docs = import.meta.glob("../generated/docs/*.json", { import: "default" });
export function loadDoc(name: "motion" | "anti-slop" | GuideName): Promise<Doc> {
  const key = `../generated/docs/${name}.json`;
  return once<Doc>(key, docs[key]) ?? Promise.reject(new Error(`Document absent\u00a0: ${name}`));
}
export function loadDemo(kind: Kind, name: string): Promise<Demo> | null {
  const key = kind === "transitions" ? `../demos/transitions/${name}.demo.tsx` : `../demos/${name}.demo.tsx`;
  return once<Demo>(key, demos[key]);
}
