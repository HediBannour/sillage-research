export type Role = "owner" | "admin" | "editor" | "viewer";

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Days since their last visit. */
  away: number;
  /** Already signs in with two steps. */
  twoStep: boolean;
  /** Pages in their name. If they leave, someone takes them over. */
  pages: number;
}
export interface Invite {
  id: string;
  email: string;
  role: Role;
  /** Days since it was sent. */
  sent: number;
}

export const ROLES: Record<Role, string> = { owner: "Owner", admin: "Admin", editor: "Editor", viewer: "Viewer" };
/** The roles you can give. The owner, unique, is handed over. */
export const GIVEN: readonly Role[] = ["admin", "editor", "viewer"];

/** What a role can allow, written to fit in a sentence: “Leo will be able to…”. */
export const RIGHTS = {
  edit: "edit pages",
  shape: "change the workspace settings",
  people: "invite and remove members",
  secure: "set the security rules",
  pay: "see and pay the invoices",
  close: "close the workspace",
};
export type Right = keyof typeof RIGHTS;
/** Who can do what. Your server reads this same table: the screen warns, the server alone refuses. */
const ALLOWED: Record<Role, readonly Right[]> = {
  owner: ["edit", "shape", "people", "secure", "pay", "close"],
  admin: ["edit", "shape", "people", "secure"],
  editor: ["edit"],
  viewer: [],
};
export const can = (role: Role, right: Right) => ALLOWED[role].includes(right);

export const firstName = (name: string) => name.split(" ")[0] ?? name;
/** “Nora, Ines, and Leo”, or “Nora or Ines”. */
export const listOf = (words: readonly string[], type: "conjunction" | "disjunction" = "conjunction") => new Intl.ListFormat("en-US", { type }).format(words);
/** The first names of those who have this right: whom to ask. */
export const holders = (people: readonly Person[], right: Right, type: "conjunction" | "disjunction" = "disjunction") => listOf(people.filter((p) => can(p.role, right)).map((p) => firstName(p.name)), type);

/** What a new role changes, in sentences: first what is lost. */
export function effectOf({ name, role }: Pick<Person, "name" | "role">, next: Role): string[] {
  const lost = ALLOWED[role].filter((right) => !can(next, right)).map((right) => RIGHTS[right]);
  const won = ALLOWED[next].filter((right) => !can(role, right)).map((right) => RIGHTS[right]);
  return [
    ...(lost.length > 0 ? [`${firstName(name)} will no longer be able to ${listOf(lost, "disjunction")}.`] : []),
    ...(won.length > 0 ? [`${firstName(name)} will be able to ${listOf(won)}.`] : []),
  ];
}

/** “today”, “yesterday”, “64 days ago”. */
export const agoOf = (days: number) => new Intl.RelativeTimeFormat("en-US", { numeric: "auto" }).format(-days, "day");

/** An address you can invite, or what prevents it. */
export function refusalOf(email: string, people: readonly Person[], invites: readonly Invite[]): string | undefined {
  const mail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return "Part of the address is missing.";
  const known = people.find((p) => p.email.toLowerCase() === mail);
  if (known) return `${known.name} is already a member.`;
  if (invites.some((i) => i.email.toLowerCase() === mail)) return "This address already has an invitation, not answered yet.";
  return undefined;
}
