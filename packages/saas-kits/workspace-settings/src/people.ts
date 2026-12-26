export type Role = "owner" | "admin" | "editor" | "viewer";

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Jours écoulés depuis sa dernière visite. */
  away: number;
  /** Entre déjà en deux étapes. */
  twoStep: boolean;
  /** Pages à son nom. Si elle part, quelqu'un les reprend. */
  pages: number;
}
export interface Invite {
  id: string;
  email: string;
  role: Role;
  /** Jours écoulés depuis l'envoi. */
  sent: number;
}

export const ROLES: Record<Role, string> = { owner: "Propriétaire", admin: "Administration", editor: "Écriture", viewer: "Lecture" };
/** Les rôles que l'on donne. Le propriétaire, unique, se transmet. */
export const GIVEN: readonly Role[] = ["admin", "editor", "viewer"];

/** Ce qu'un rôle peut permettre, écrit pour entrer dans une phrase : « Leo pourra… ». */
export const RIGHTS = {
  edit: "modifier les pages",
  shape: "régler l’espace",
  people: "inviter et retirer des membres",
  secure: "fixer les règles de sécurité",
  pay: "voir et payer les factures",
  close: "fermer l’espace",
};
export type Right = keyof typeof RIGHTS;
/** Qui peut quoi. Votre serveur lit ce même tableau : l'écran prévient, lui seul refuse. */
const ALLOWED: Record<Role, readonly Right[]> = {
  owner: ["edit", "shape", "people", "secure", "pay", "close"],
  admin: ["edit", "shape", "people", "secure"],
  editor: ["edit"],
  viewer: [],
};
export const can = (role: Role, right: Right) => ALLOWED[role].includes(right);

export const firstName = (name: string) => name.split(" ")[0] ?? name;
/** « Nora, Inès et Leo », ou « Nora ou Inès ». */
export const listOf = (words: readonly string[], type: "conjunction" | "disjunction" = "conjunction") => new Intl.ListFormat("fr-FR", { type }).format(words);
/** Les prénoms de ceux qui ont ce droit : à qui s'adresser. */
export const holders = (people: readonly Person[], right: Right, type: "conjunction" | "disjunction" = "disjunction") => listOf(people.filter((p) => can(p.role, right)).map((p) => firstName(p.name)), type);

/** Ce que change un nouveau rôle, en phrases : d'abord ce qui se perd. */
export function effectOf({ name, role }: Pick<Person, "name" | "role">, next: Role): string[] {
  const lost = ALLOWED[role].filter((right) => !can(next, right)).map((right) => RIGHTS[right]);
  const won = ALLOWED[next].filter((right) => !can(role, right)).map((right) => RIGHTS[right]);
  return [
    ...(lost.length > 0 ? [`${firstName(name)} ne pourra plus ${listOf(lost, "disjunction")}.`] : []),
    ...(won.length > 0 ? [`${firstName(name)} pourra ${listOf(won)}.`] : []),
  ];
}

/** « aujourd'hui », « hier », « il y a 64 jours ». */
export const agoOf = (days: number) => new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" }).format(-days, "day");

/** Une adresse que l'on peut inviter, ou ce qui l'en empêche. */
export function refusalOf(email: string, people: readonly Person[], invites: readonly Invite[]): string | undefined {
  const mail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return "Il manque une partie de l’adresse.";
  const known = people.find((p) => p.email.toLowerCase() === mail);
  if (known) return `${known.name} est déjà membre.`;
  if (invites.some((i) => i.email.toLowerCase() === mail)) return "Cette adresse a déjà une invitation, sans réponse.";
  return undefined;
}
