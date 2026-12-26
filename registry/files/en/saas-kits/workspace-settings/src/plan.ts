import type { Person, Role } from "./people";

/** Price of a seat, per month, in euros. */
export const SEAT = 8;
/** Reading is free: showing your work should cost nothing. */
export const isPaid = (role: Role) => role !== "viewer";
export const seatsOf = (people: readonly Person[]) => people.filter((p) => isPaid(p.role)).length;

export interface Invoice {
  id: string;
  /** « 2026-12-01 ». */
  date: string;
  amount: number;
  /** Where to download it. */
  href: string;
}
export interface Billing {
  /** Start of the paid month, today and the next invoice, as “2026-12-22”. The browser’s clock has no say in it. */
  from: string;
  today: string;
  next: string;
  /** The payment method, ready to read. */
  method: string;
  /** Where it can be changed: your provider’s page. */
  manage: string;
  invoices: readonly Invoice[];
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** What seats taken today cost until the next invoice: the days left, today included. */
export const untilNext = (seats: number, { from, today, next }: Pick<Billing, "from" | "today" | "next">) => Math.round((seats * SEAT * daysBetween(today, next) * 100) / daysBetween(from, next)) / 100;

/** Seats paid for nobody: sixty days without a visit. */
export const IDLE = 60;
export const idleOf = (people: readonly Person[]) => people.filter((p) => isPaid(p.role) && p.role !== "owner" && p.away >= IDLE);

export const euro = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "EUR", minimumFractionDigits: value % 1 ? 2 : 0 });
/** “January 1”, or “January 1, 2027” with `year`. */
export const dayOf = (date: string, year = false) => new Date(date).toLocaleDateString("en-US", { day: "numeric", month: "long", ...(year && { year: "numeric" }), timeZone: "UTC" }).replace(/^1 /, "1er ");
