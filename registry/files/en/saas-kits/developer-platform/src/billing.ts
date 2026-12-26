import type { PricingPlan } from "@/components/sillage/interactions/pricing-switcher";
import type { StackDatum } from "@/components/sillage/charts/stacked-bar-chart";

/** A plan: an allowance, then a price beyond it. `yearly` is the price of one month, paid yearly. */
export interface Plan extends PricingPlan {
  included: number;
  /** Euros per thousand calls beyond the allowance. Absent: the calls stop. */
  extra?: number;
}
export const PLANS: Plan[] = [
  { id: "trial", name: "Trial", audience: "To connect the API and check that it fits.", monthly: 0, yearly: 0, included: 5_000, action: "Switch to Trial", features: ["5,000 calls", "Three-day log", "Help through the documentation"] },
  { id: "workshop", name: "Workshop", audience: "For an online service, with steady traffic.", monthly: 39, yearly: 32.5, included: 150_000, extra: 0.8, action: "Switch to Workshop", features: ["150,000 calls", "€0.80 per thousand beyond", "Thirty-day log", "Answer within a day"] },
  { id: "dock", name: "Dock", audience: "For a warehouse that ships every day.", monthly: 149, yearly: 124, included: 900_000, extra: 0.22, action: "Switch to Dock", features: ["900,000 calls", "€0.22 per thousand beyond", "One-year log", "Answer within an hour"] },
];

/** Price of the month for a number of calls. Null if the plan does not go that far. */
export function costOf(plan: Plan, calls: number): number | null {
  const over = Math.max(0, calls - plan.included);
  if (over > 0 && plan.extra === undefined) return null;
  return plan.monthly + (over / 1000) * (plan.extra ?? 0);
}
/** The cheapest plan for this volume. */
export function bestPlan(calls: number): Plan | undefined {
  return PLANS.map((plan) => ({ plan, cost: costOf(plan, calls) }))
    .filter((p): p is { plan: Plan; cost: number } => p.cost !== null)
    .sort((a, b) => a.cost - b.cost)[0]?.plan;
}
/** The endpoints counted, in the order of the chart colors. */
export const ENDPOINTS = ["Tags", "Tracking", "Pricing"];
export interface Usage {
  /** First day of the billed month, “2026-12-01”. */
  from: string;
  /** Calls for each day, by endpoint in the order of `ENDPOINTS`. The last one is today, still incomplete. */
  days: readonly (readonly number[])[];
}
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** The whole month, at the pace of the finished days. Today counts as an ordinary day, or for what it has already given. */
export function projected(days: readonly number[], length: number): number {
  const today = days.at(-1) ?? 0;
  const closed = days.slice(0, -1);
  const usual = closed.length ? sum(closed) / closed.length : today;
  return Math.round(sum(closed) + Math.max(today, usual) + usual * (length - Math.max(1, days.length)));
}

/** What the usage page shows: the month, its days, and the calls that arrived since opening added to today. */
export function monthOf({ from, days }: Usage, billed: Readonly<Record<string, number>>) {
  const start = new Date(`${from}T00:00:00Z`);
  const next = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  const say = (date: Date, format: Intl.DateTimeFormatOptions) => date.toLocaleDateString("en-US", { ...format, timeZone: "UTC" });
  const rows: StackDatum[] = days.map((values, i) => ({
    label: say(new Date(start.getTime() + i * 86_400_000), { day: "numeric", month: "short" }),
    values: i === days.length - 1 ? values.map((n, k) => n + (billed[ENDPOINTS[k] ?? ""] ?? 0)) : [...values],
  }));
  const perDay = rows.map((r) => sum(r.values));
  return { name: say(start, { month: "long" }), next: `1er ${say(next, { month: "long" })}`, rows, used: sum(perDay), total: projected(perDay, Math.round((next.getTime() - start.getTime()) / 86_400_000)) };
}

export const euro = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: value % 1 ? 2 : 0 });
export const count = (value: number) => value.toLocaleString("en-US");
