import type { BenchmarkRow } from "@/charts/skill-benchmark-chart";
import raw from "~/generated/bench.json";
import { mark } from "~/lib/catalog";

export type Arm = "without" | "with";
export interface Answer {
  text: string;
  /** Rendu de la réponse. Nul si la réponse est elle-même une page HTML. */
  html: string | null;
  verdicts: { id: string; pass: boolean; evidence: string }[];
}
export interface BenchCase {
  skill: string;
  caseId: string;
  title: string;
  render?: "html";
  /** La demande envoyée, déjà mise en page. */
  asked: string;
  criteria: { id: string; check: string }[];
  runs: Record<Arm, Answer>[];
}
interface Summary {
  model: string;
  judge: string;
  date: string;
  runs: number;
  file: string;
  cases: { skill: string; caseId: string; title: string; total: number; without: number; with: number }[];
}

/** Scores d'essais réels, écrits par scripts/bench.mjs. Vide tant qu'aucun n'a tourné. */
export const bench = raw as Summary;

const byCase = import.meta.glob<BenchCase>("../generated/bench/*.json", { import: "default" });
const cache = new Map<string, Promise<BenchCase>>();
/** Demande, critères et réponses complètes d'un cas. */
export function loadBench(skill: string): Promise<BenchCase> | null {
  const load = byCase[`../generated/bench/${skill}.json`];
  if (!load) return null;
  const known = cache.get(skill) ?? mark(load());
  cache.set(skill, known);
  return known;
}

export const benchRows: BenchmarkRow[] = bench.cases.map((c) => ({
  id: c.skill,
  label: c.title,
  without: { passed: c.without, total: c.total },
  with: { passed: c.with, total: c.total },
}));

const total = (arm: Arm) => bench.cases.reduce((n, c) => n + c[arm], 0);
export const benchTotal = { without: total("without"), with: total("with"), of: bench.cases.reduce((n, c) => n + c.total, 0) };

export const benchSource = bench.runs
  ? `${bench.model}, ${new Date(bench.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}, ${bench.runs} essais par version, tous comptés. Jugé par ${bench.judge}, sans savoir quelle version il lit. Les critères sont ceux de l’auteur des skills.`
  : "Aucun essai enregistré. Lancer node scripts/bench.mjs.";
