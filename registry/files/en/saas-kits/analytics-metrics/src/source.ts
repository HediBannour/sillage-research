import type { Cohort } from "@/components/sillage/charts/cohort-retention-chart";

export type Channel = "search" | "word" | "ads" | "partners";
export type Plan = "month" | "year" | "club";
export type Period = 30 | 90 | 365;
export interface Filters {
  period: Period;
  /** Empty: all of them. */
  channels: Channel[];
  plans: Plan[];
}
/** One day, for one source and one plan. */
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
  /** Days since the last run recorded. */
  last: number;
  trend: "up" | "flat" | "down";
  since: string;
}
/** What adds up from one day to the next. */
export type Totals = Pick<Day, "visits" | "trials" | "active" | "paid" | "lost" | "revenue">;
export interface Point {
  label: string;
  values: Record<MeasureId, number>;
}
/** What the page shows, and what `load()` must return. */
export interface Metrics {
  points: Point[];
  /** Totals for the period, and for the one before. */
  now: Record<MeasureId, number>;
  before: Record<MeasureId, number>;
  funnel: { label: string; value: number }[];
  byChannel: { label: string; value: number }[];
  cohorts: Cohort[];
  runs: { date: string; value: number }[];
  clubs: Club[];
  covers: string;
}

export const CHANNELS: Record<Channel, string> = { search: "Search", word: "Word of mouth", ads: "Advertising", partners: "Partners" };
export const PLANS: Record<Plan, string> = { month: "Monthly", year: "Yearly", club: "Club" };

const count = (v: number) => Math.round(v).toLocaleString("en-US");
export const money = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
interface Measure {
  label: string;
  /** Calculated on totals: a rate is a ratio of sums, not an average of rates. */
  of: (totals: Totals) => number;
  format: (value: number) => string;
  betterWhen: "higher" | "lower";
  measure: "sum" | "mean";
}
/** The indicators, in the order of the strip. One more here, and it is calculated, plotted and exported. */
export const MEASURES = {
  revenue: { label: "Revenue collected", of: (t) => t.revenue, format: money, betterWhen: "higher", measure: "sum" },
  paid: { label: "New subscribers", of: (t) => t.paid, format: count, betterWhen: "higher", measure: "sum" },
  rate: { label: "Trials converted", of: (t) => (t.trials ? (t.paid / t.trials) * 100 : 0), format: (v) => `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`, betterWhen: "higher", measure: "mean" },
  lost: { label: "Cancellations", of: (t) => t.lost, format: count, betterWhen: "lower", measure: "sum" },
} satisfies Record<string, Measure>;
export type MeasureId = keyof typeof MEASURES;
export const MEASURE_IDS = Object.keys(MEASURES) as MeasureId[];

const totalOf = (days: readonly Day[]): Totals => {
  const sum = (key: keyof Totals) => days.reduce((n, d) => n + d[key], 0);
  return { visits: sum("visits"), trials: sum("trials"), active: sum("active"), paid: sum("paid"), lost: sum("lost"), revenue: sum("revenue") };
};
/** Every indicator, from the same totals. */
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
const dayName = (date: number) => new Date(date).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" });
const monthName = (date: number) => new Date(date).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }).replace(/^./, (c) => c.toUpperCase());

const keep = (days: readonly Day[], { channels, plans }: Filters) => days.filter((d) => (!channels.length || channels.includes(d.channel)) && (!plans.length || plans.includes(d.plan)));

/** How many people arrived, month after month. Retention starts from there. */
export const arrivalsOf = (days: readonly Day[], filters: Filters) =>
  [...group(keep(days, filters), (d) => new Date(d.date).toISOString().slice(0, 7)).values()].slice(-9).map((month) => ({ label: monthName(month[0]?.date ?? 0), size: totalOf(month).paid }));

/**
 * The measures from the raw days. Same days, same filters, same answer.
 * Call it on your server, or replace it with your queries if your database already knows how to count.
 */
export function measure(all: readonly Day[], filters: Filters): Omit<Metrics, "cohorts" | "clubs"> {
  const kept = keep(all, filters);
  const last = Math.max(...all.map((d) => d.date));
  const from = last - (filters.period - 1) * DAY;
  const inside = kept.filter((d) => d.date >= from);
  const earlier = kept.filter((d) => d.date < from && d.date >= from - filters.period * DAY);
  // One point per day up to three months, one per week beyond: 365 points cannot be read.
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
      { label: "Sees the site", value: sums.visits },
      { label: "Starts a trial", value: sums.trials },
      { label: "Records a run", value: sums.active },
      { label: "Subscribes", value: sums.paid },
    ],
    byChannel: (Object.keys(CHANNELS) as Channel[]).filter((c) => !filters.channels.length || filters.channels.includes(c)).map((c) => ({ label: CHANNELS[c], value: totalOf(inside.filter((d) => d.channel === c)).paid })),
    runs: [...active.entries()].map(([date, days]) => ({ date: new Date(date).toISOString().slice(0, 10), value: totalOf(days).active })),
    covers: `From ${dayName(from)} to ${dayName(last)}, compared with the ${filters.period} days before`,
  };
}

/** The only door to your data: the filters go in, the measures come back. `signal` drops a request that is out of date. */
export type Load = (filters: Filters, signal: AbortSignal) => Promise<Metrics>;
/** An account without a single measure. The page then explains how to receive some. */
export const NOTHING: Metrics = { points: [], now: valuesOf(totalOf([])), before: valuesOf(totalOf([])), funnel: [], byChannel: [], cohorts: [], runs: [], clubs: [], covers: "" };
