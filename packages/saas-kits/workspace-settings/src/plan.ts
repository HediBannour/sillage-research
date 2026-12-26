import type { Person, Role } from "./people";

/** Prix d'une place, par mois, en euros. */
export const SEAT = 8;
/** La lecture est gratuite : montrer son travail ne doit rien coûter. */
export const isPaid = (role: Role) => role !== "viewer";
export const seatsOf = (people: readonly Person[]) => people.filter((p) => isPaid(p.role)).length;

export interface Invoice {
  id: string;
  /** « 2026-12-01 ». */
  date: string;
  amount: number;
  /** Où la télécharger. */
  href: string;
}
export interface Billing {
  /** Début du mois payé, aujourd'hui et prochaine facture, en « 2026-12-22 ». L'horloge du navigateur n'y est pour rien. */
  from: string;
  today: string;
  next: string;
  /** Le moyen de paiement, prêt à lire. */
  method: string;
  /** Là où il se change : la page de votre prestataire. */
  manage: string;
  invoices: readonly Invoice[];
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** Ce que coûtent des places prises aujourd'hui, jusqu'à la prochaine facture : les jours qui restent, celui-ci compris. */
export const untilNext = (seats: number, { from, today, next }: Pick<Billing, "from" | "today" | "next">) => Math.round((seats * SEAT * daysBetween(today, next) * 100) / daysBetween(from, next)) / 100;

/** Les places payées pour personne : soixante jours sans visite. */
export const IDLE = 60;
export const idleOf = (people: readonly Person[]) => people.filter((p) => isPaid(p.role) && p.role !== "owner" && p.away >= IDLE);

export const euro = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: value % 1 ? 2 : 0 });
/** « 1er janvier », ou « 1er janvier 2027 » avec `year`. */
export const dayOf = (date: string, year = false) => new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", ...(year && { year: "numeric" }), timeZone: "UTC" }).replace(/^1 /, "1er ");
