import type { Cohort } from "@/components/sillage/charts/cohort-retention-chart";

export type Channel = "search" | "word" | "ads" | "partners";
export type Plan = "month" | "year" | "club";
export type Period = 30 | 90 | 365;
export interface Filters {
  period: Period;
  /** Vide : toutes. */
  channels: Channel[];
  plans: Plan[];
}
/** Une journée, pour une origine et une formule. */
export interface Day {
  date: number;
  channel: Channel;
  plan: Plan;
  visits: number;
  trials: number;
  active: number;
  paid: number;
  lost: number;
  revenue: number;
}
export interface Club {
  id: string;
  name: string;
  city: string;
  members: number;
  revenue: number;
  /** Jours depuis la dernière sortie enregistrée. */
  last: number;
  trend: "up" | "flat" | "down";
  since: string;
}
/** Ce qui s'additionne d'un jour à l'autre. */
export type Totals = Pick<Day, "visits" | "trials" | "active" | "paid" | "lost" | "revenue">;
export interface Point {
  label: string;
  values: Record<MeasureId, number>;
}
/** Ce que la page affiche, et ce que `load()` doit rendre. */
export interface Metrics {
  points: Point[];
  /** Totaux de la période, et de celle d'avant. */
  now: Record<MeasureId, number>;
  before: Record<MeasureId, number>;
  funnel: { label: string; value: number }[];
  byChannel: { label: string; value: number }[];
  cohorts: Cohort[];
  runs: { date: string; value: number }[];
  clubs: Club[];
  covers: string;
}

export const CHANNELS: Record<Channel, string> = { search: "Recherche", word: "Bouche-à-oreille", ads: "Publicité", partners: "Partenaires" };
export const PLANS: Record<Plan, string> = { month: "Mensuel", year: "Annuel", club: "Club" };

const count = (v: number) => Math.round(v).toLocaleString("fr-FR");
export const money = (v: number) => v.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
interface Measure {
  label: string;
  /** Se calcule sur des totaux : un taux est un rapport de sommes, pas une moyenne de taux. */
  of: (totals: Totals) => number;
  format: (value: number) => string;
  betterWhen: "higher" | "lower";
  measure: "sum" | "mean";
}
/** Les indicateurs, dans l'ordre de la bande. Un de plus ici, et il est calculé, tracé et exporté. */
export const MEASURES = {
  revenue: { label: "Revenu encaissé", of: (t) => t.revenue, format: money, betterWhen: "higher", measure: "sum" },
  paid: { label: "Nouveaux abonnés", of: (t) => t.paid, format: count, betterWhen: "higher", measure: "sum" },
  rate: { label: "Essais convertis", of: (t) => (t.trials ? (t.paid / t.trials) * 100 : 0), format: (v) => `${v.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`, betterWhen: "higher", measure: "mean" },
  lost: { label: "Résiliations", of: (t) => t.lost, format: count, betterWhen: "lower", measure: "sum" },
} satisfies Record<string, Measure>;
export type MeasureId = keyof typeof MEASURES;
export const MEASURE_IDS = Object.keys(MEASURES) as MeasureId[];

const totalOf = (days: readonly Day[]): Totals => {
  const sum = (key: keyof Totals) => days.reduce((n, d) => n + d[key], 0);
  return { visits: sum("visits"), trials: sum("trials"), active: sum("active"), paid: sum("paid"), lost: sum("lost"), revenue: sum("revenue") };
};
/** Tous les indicateurs, à partir des mêmes totaux. */
export const valuesOf = (totals: Totals) => Object.fromEntries(MEASURE_IDS.map((id) => [id, MEASURES[id].of(totals)])) as Record<MeasureId, number>;

function group<T, K>(items: readonly T[], key: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const found = groups.get(key(item));
    if (found) found.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
}

const DAY = 86_400_000;
const dayName = (date: number) => new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const monthName = (date: number) => new Date(date).toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" }).replace(/^./, (c) => c.toUpperCase());

const keep = (days: readonly Day[], { channels, plans }: Filters) => days.filter((d) => (!channels.length || channels.includes(d.channel)) && (!plans.length || plans.includes(d.plan)));

/** Combien de personnes sont arrivées, mois par mois. La rétention part de là. */
export const arrivalsOf = (days: readonly Day[], filters: Filters) =>
  [...group(keep(days, filters), (d) => new Date(d.date).toISOString().slice(0, 7)).values()].slice(-9).map((month) => ({ label: monthName(month[0]?.date ?? 0), size: totalOf(month).paid }));

/**
 * Les mesures à partir des journées brutes. Mêmes jours, mêmes filtres, même réponse.
 * À appeler sur votre serveur, ou à remplacer par vos requêtes si votre base sait déjà compter.
 */
export function measure(all: readonly Day[], filters: Filters): Omit<Metrics, "cohorts" | "clubs"> {
  const kept = keep(all, filters);
  const last = Math.max(...all.map((d) => d.date));
  const from = last - (filters.period - 1) * DAY;
  const inside = kept.filter((d) => d.date >= from);
  const earlier = kept.filter((d) => d.date < from && d.date >= from - filters.period * DAY);
  // Un point par jour jusqu'à trois mois, un par semaine au-delà : 365 points ne se lisent pas.
  const width = filters.period > 90 ? 7 : filters.period > 30 ? 3 : 1;
  const groups = group(inside, (d) => Math.floor((last - d.date) / DAY / width));
  const points = [...groups.entries()]
    .filter(([, days]) => new Set(days.map((d) => d.date)).size === width)
    .sort(([a], [b]) => b - a)
    .map(([, days]) => ({ label: dayName(Math.min(...days.map((d) => d.date))), values: valuesOf(totalOf(days)) }));
  const sums = totalOf(inside);
  const active = group(kept.filter((d) => d.date > last - 365 * DAY), (d) => d.date);
  return {
    points,
    now: valuesOf(sums),
    before: valuesOf(totalOf(earlier)),
    funnel: [
      { label: "Voit le site", value: sums.visits },
      { label: "Démarre un essai", value: sums.trials },
      { label: "Enregistre une sortie", value: sums.active },
      { label: "S’abonne", value: sums.paid },
    ],
    byChannel: (Object.keys(CHANNELS) as Channel[]).filter((c) => !filters.channels.length || filters.channels.includes(c)).map((c) => ({ label: CHANNELS[c], value: totalOf(inside.filter((d) => d.channel === c)).paid })),
    runs: [...active.entries()].map(([date, days]) => ({ date: new Date(date).toISOString().slice(0, 10), value: totalOf(days).active })),
    covers: `Du ${dayName(from)} au ${dayName(last)}, comparé aux ${filters.period} jours d’avant`,
  };
}

/** La seule porte vers vos données : les filtres arrivent, les mesures repartent. `signal` abandonne une demande dépassée. */
export type Load = (filters: Filters, signal: AbortSignal) => Promise<Metrics>;
/** Un compte sans la moindre mesure. La page explique alors comment en recevoir. */
export const NOTHING: Metrics = { points: [], now: valuesOf(totalOf([])), before: valuesOf(totalOf([])), funnel: [], byChannel: [], cohorts: [], runs: [], clubs: [], covers: "" };
