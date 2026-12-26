import { later } from "~/lib/later";

/** Chaque page est un fichier à part, accueil compris : qui arrive par une fiche ne le charge pas. */
export const HomePage = later(() => import("~/pages/home").then((m) => m.HomePage));
export const CategoryPage = later(() => import("~/pages/category").then((m) => m.CategoryPage));
export const PiecePage = later(() => import("~/pages/piece").then((m) => m.PiecePage));
export const SitesPage = later(() => import("~/pages/saas").then((m) => m.SitesPage));
export const SitePage = later(() => import("~/pages/saas").then((m) => m.SitePage));
export const FuturesPage = later(() => import("~/pages/futures").then((m) => m.FuturesPage));
export const FuturePage = later(() => import("~/pages/futures").then((m) => m.FuturePage));
export const DemosPage = later(() => import("~/pages/demos").then((m) => m.DemosPage));
export const DemoPage = later(() => import("~/pages/demos").then((m) => m.DemoPage));
export const EnginesPage = later(() => import("~/pages/engines").then((m) => m.EnginesPage));
export const EnginePage = later(() => import("~/pages/engine").then((m) => m.EnginePage));
export const KitsPage = later(() => import("~/pages/kits").then((m) => m.KitsPage));
export const KitPage = later(() => import("~/pages/kits").then((m) => m.KitPage));
export const SkillsPage = later(() => import("~/pages/skills").then((m) => m.SkillsPage));
export const SkillPage = later(() => import("~/pages/skill").then((m) => m.SkillPage));
export const GuidePage = later(() => import("~/pages/guide").then((m) => m.GuidePage));
export const SelectionPage = later(() => import("~/pages/selection").then((m) => m.SelectionPage));
export const FoundationPage = later(() => import("~/pages/foundation").then((m) => m.FoundationPage));
export const McpPage = later(() => import("~/pages/mcp").then((m) => m.McpPage));
export const LegalPage = later(() => import("~/pages/legal").then((m) => m.LegalPage));
export const Isolated = later(() => import("~/pages/isolated").then((m) => m.Isolated));
export const IsolatedKit = later(() => import("~/pages/isolated").then((m) => m.IsolatedKit));
export const FullPage = later(() => import("~/pages/full-page").then((m) => m.FullPage));
export const FullSite = later(() => import("~/pages/full-site").then((m) => m.FullSite));
export const IsolatedRecipe = later(() => import("~/pages/isolated").then((m) => m.IsolatedRecipe));
export const ShareCard = later(() => import("~/pages/card").then((m) => m.ShareCard));

/** Pour chaque section : sa page, puis celle de ses fiches. */
const SECTIONS: Record<string, readonly { ready: () => Promise<unknown> }[]> = {
  "": [HomePage],
  saas: [SitesPage, SitePage],
  pages: [FuturesPage, FuturePage],
  demos: [DemosPage, DemoPage],
  engines: [EnginesPage, EnginePage],
  kits: [KitsPage, KitPage],
  skills: [SkillsPage, SkillPage],
  guides: [GuidePage],
  "open-ui": [GuidePage],
  principles: [FoundationPage],
  selection: [SelectionPage],
  legal: [LegalPage],
  mcp: [McpPage],
};
const SHELF = [CategoryPage, PiecePage];
/** Commence à charger la page d'une adresse. */
export function pageOf(section: string, name?: string): Promise<unknown> | null {
  const pages = SECTIONS[section] ?? SHELF;
  return (name && pages[1] ? pages[1] : pages[0])?.ready() ?? null;
}
