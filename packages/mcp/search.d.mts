/** Ce qui départage deux pièces aussi proches, par famille. */
export const BOOST: Partial<Record<string, number>>;
export interface SearchEntry {
  /** Nom de la pièce dans le registre : c'est lui que citent les réponses choisies à la main. */
  name: string;
  /** Poids et texte, du plus parlant au moins parlant. Le premier est le nom affiché. */
  parts: readonly (readonly [weight: number, text: string])[];
  /** Multiplie la note : sous 1, la pièce passe derrière une autre aussi proche. */
  boost?: number;
}
export interface Found<Entry> {
  /** De la plus proche à la plus lointaine. */
  hits: Entry[];
  /** Les mots lus à la place de ceux qui étaient mal tapés. */
  corrected: string[];
  /** Les mots dont rien n'approche dans le catalogue : les réponses n'en tiennent pas compte. */
  missed: string[];
}
export const ASKED: Readonly<Record<string, string>>;
/** Sans accents, ni majuscules, ni apostrophes. */
export function plain(text: string): string;
export function createSearch<Entry extends SearchEntry>(entries: readonly Entry[]): (query: string) => Found<Entry>;
