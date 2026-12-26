import type { PricingPlan } from "@/components/sillage/interactions/pricing-switcher";
import type { StackDatum } from "@/components/sillage/charts/stacked-bar-chart";

/** Une offre : un forfait, puis un prix au-delà. `yearly` est le prix d'un mois, payé à l'année. */
export interface Plan extends PricingPlan {
  included: number;
  /** Euros par millier d'appels au-delà du forfait. Absent : les appels s'arrêtent. */
  extra?: number;
}
export const PLANS: Plan[] = [
  { id: "trial", name: "Essai", audience: "Pour brancher l’API et vérifier qu’elle convient.", monthly: 0, yearly: 0, included: 5_000, action: "Passer à Essai", features: ["5 000 appels", "Journal de trois jours", "Aide par la documentation"] },
  { id: "workshop", name: "Atelier", audience: "Pour un service en ligne, avec un trafic régulier.", monthly: 39, yearly: 32.5, included: 150_000, extra: 0.8, action: "Passer à Atelier", features: ["150 000 appels", "0,80 € le millier au-delà", "Journal de trente jours", "Réponse sous un jour"] },
  { id: "dock", name: "Quai", audience: "Pour un entrepôt qui expédie tous les jours.", monthly: 149, yearly: 124, included: 900_000, extra: 0.22, action: "Passer à Quai", features: ["900 000 appels", "0,22 € le millier au-delà", "Journal d’un an", "Réponse sous une heure"] },
];

/** Prix du mois pour un nombre d'appels. Null si l'offre ne permet pas d'aller jusque-là. */
export function costOf(plan: Plan, calls: number): number | null {
  const over = Math.max(0, calls - plan.included);
  if (over > 0 && plan.extra === undefined) return null;
  return plan.monthly + (over / 1000) * (plan.extra ?? 0);
}
/** L'offre la moins chère pour ce volume. */
export function bestPlan(calls: number): Plan | undefined {
  return PLANS.map((plan) => ({ plan, cost: costOf(plan, calls) }))
    .filter((p): p is { plan: Plan; cost: number } => p.cost !== null)
    .sort((a, b) => a.cost - b.cost)[0]?.plan;
}
/** Les points d'accès comptés, dans l'ordre des couleurs du graphique. */
export const ENDPOINTS = ["Étiquettes", "Suivi", "Tarifs"];
export interface Usage {
  /** Premier jour du mois facturé, « 2026-12-01 ». */
  from: string;
  /** Appels de chaque jour, par point d'accès dans l'ordre d'`ENDPOINTS`. Le dernier est aujourd'hui, encore incomplet. */
  days: readonly (readonly number[])[];
}
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** Le mois entier, au rythme des jours finis. Aujourd'hui compte pour un jour ordinaire, ou pour ce qu'il a déjà donné. */
export function projected(days: readonly number[], length: number): number {
  const today = days.at(-1) ?? 0;
  const closed = days.slice(0, -1);
  const usual = closed.length ? sum(closed) / closed.length : today;
  return Math.round(sum(closed) + Math.max(today, usual) + usual * (length - Math.max(1, days.length)));
}

/** Ce que la page d'usage affiche : le mois, ses jours, et les appels arrivés depuis l'ouverture ajoutés à aujourd'hui. */
export function monthOf({ from, days }: Usage, billed: Readonly<Record<string, number>>) {
  const start = new Date(`${from}T00:00:00Z`);
  const next = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  const say = (date: Date, format: Intl.DateTimeFormatOptions) => date.toLocaleDateString("fr-FR", { ...format, timeZone: "UTC" });
  const rows: StackDatum[] = days.map((values, i) => ({
    label: say(new Date(start.getTime() + i * 86_400_000), { day: "numeric", month: "short" }),
    values: i === days.length - 1 ? values.map((n, k) => n + (billed[ENDPOINTS[k] ?? ""] ?? 0)) : [...values],
  }));
  const perDay = rows.map((r) => sum(r.values));
  return { name: say(start, { month: "long" }), next: `1er ${say(next, { month: "long" })}`, rows, used: sum(perDay), total: projected(perDay, Math.round((next.getTime() - start.getTime()) / 86_400_000)) };
}

export const euro = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: value % 1 ? 2 : 0 });
export const count = (value: number) => value.toLocaleString("fr-FR");
