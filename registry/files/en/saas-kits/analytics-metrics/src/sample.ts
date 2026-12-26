import type { Cohort } from "@/components/sillage/charts/cohort-retention-chart";
import { arrivalsOf, measure, NOTHING, type Channel, type Club, type Day, type Load, type Plan } from "./source";

/**
 * Sample data: the fictional “Cadence” subscription, a running app. Delete it once your source is connected.
 * A whole year, day by day, by source and by plan. The draw is fixed: the same seed gives the same figures.
 */
function dice(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The last day of the sample. A real source would return today's date. */
const LAST = Date.UTC(2026, 10, 30);
const DAY = 86_400_000;
const VISITS: Record<Channel, number> = { search: 420, word: 160, ads: 310, partners: 90 };
const TRIAL: Record<Channel, number> = { search: 0.082, word: 0.171, ads: 0.046, partners: 0.128 };
const SHARE: Record<Plan, number> = { month: 0.62, year: 0.29, club: 0.09 };
const PAID: Record<Plan, number> = { month: 0.31, year: 0.38, club: 0.52 };
export const PRICE: Record<Plan, number> = { month: 8.9, year: 72, club: 240 };

export function sampleDays(): Day[] {
  const roll = dice(41);
  return Array.from({ length: 730 }, (_, i) => {
    const date = LAST - (729 - i) * DAY;
    const month = new Date(date).getUTCMonth();
    const weekday = new Date(date).getUTCDay();
    // People sign up in January and in spring, mostly on Mondays, and more and more.
    const season = [1.55, 1.2, 1.15, 1.25, 1.1, 0.95, 0.72, 0.66, 1.18, 1, 0.86, 0.78][month] ?? 1;
    const pace = season * (weekday === 1 ? 1.22 : weekday === 6 ? 0.84 : 1) * (0.62 + (i / 730) * 0.62);
    return (Object.keys(VISITS) as Channel[]).flatMap((channel) =>
      (Object.keys(SHARE) as Plan[]).map((plan) => {
        const wobble = 0.84 + roll() * 0.32;
        const visits = Math.round(VISITS[channel] * SHARE[plan] * pace * wobble);
        const trials = Math.round(visits * TRIAL[channel] * (0.9 + roll() * 0.2));
        const active = Math.round(trials * (0.68 + roll() * 0.08));
        const paid = Math.round(active * PAID[plan] * 1.6 * (0.9 + roll() * 0.2) + (roll() < 0.3 ? 0.6 : 0));
        const lost = Math.round(paid * (plan === "month" ? 0.42 : 0.16) * (0.7 + roll() * 0.7));
        return { date, channel, plan, visits, trials, active, paid, lost, revenue: paid * PRICE[plan] };
      }),
    );
  }).flat();
}

const KEEP: Record<Plan, number> = { month: 0.72, year: 0.9, club: 0.94 };
/** Share of newcomers still subscribed each month. Long plans lose fewer people. */
export function sampleCohorts(sizes: readonly { label: string; size: number }[], plans: readonly Plan[]): Cohort[] {
  const mix = plans.length ? plans : (Object.keys(SHARE) as Plan[]);
  const weight = mix.reduce((sum, p) => sum + SHARE[p], 0);
  const keep = mix.reduce((sum, p) => sum + KEEP[p] * SHARE[p], 0) / weight;
  const roll = dice(7);
  return sizes.map(({ label, size }, row) => {
    let left = size;
    const months = sizes.length - row;
    return { label, size, active: Array.from({ length: months }, (_, m) => (m === 0 ? size : (left = Math.round(left * Math.min(0.99, keep + m * 0.035 + (roll() - 0.5) * 0.04))))) };
  });
}

export const CLUBS: Club[] = [
  { id: "arcs", name: "Canal Arches", city: "Nantes", members: 184, revenue: 1_840, last: 1, trend: "up", since: "March 2024" },
  { id: "lighthouse", name: "Lighthouse Club", city: "Brest", members: 142, revenue: 1_420, last: 2, trend: "flat", since: "June 2024" },
  { id: "tamarisk", name: "Tamarisk Striders", city: "Toulon", members: 121, revenue: 1_210, last: 19, trend: "down", since: "January 2025" },
  { id: "market", name: "Market Hall Running", city: "Lille", members: 97, revenue: 970, last: 1, trend: "up", since: "May 2025" },
  { id: "hillside", name: "Hillside Runners", city: "Lyon", members: 88, revenue: 880, last: 4, trend: "flat", since: "September 2024" },
  { id: "company", name: "Verrier Workshops", city: "Paris", members: 76, revenue: 912, last: 27, trend: "down", since: "February 2025" },
  { id: "trail", name: "The Footpath", city: "Grenoble", members: 64, revenue: 640, last: 3, trend: "up", since: "April 2025" },
  { id: "docks", name: "Docks Athletics", city: "Le Havre", members: 52, revenue: 520, last: 11, trend: "flat", since: "October 2024" },
  { id: "scrubland", name: "Garrigue Trail", city: "Montpellier", members: 41, revenue: 410, last: 2, trend: "up", since: "August 2025" },
  { id: "ramparts", name: "Ramparts Loop", city: "Avignon", members: 33, revenue: 330, last: 34, trend: "down", since: "July 2024" },
];

export type Scene = "live" | "loading" | "empty" | "error";
/** A sample source, with its four situations. */
export function sampleLoad(scene: Scene): Load {
  let days: Day[] | undefined;
  return async (filters, signal) => {
    await new Promise<void>((done, stop) => {
      const timer = scene === "loading" ? undefined : setTimeout(done, 280);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        stop(new DOMException("Aborted", "AbortError"));
      });
    });
    if (scene === "error") throw new Error("The measuring service is not answering.");
    if (scene === "empty") return NOTHING;
    days ??= sampleDays();
    return { ...measure(days, filters), cohorts: sampleCohorts(arrivalsOf(days, filters), filters.plans), clubs: CLUBS };
  };
}
