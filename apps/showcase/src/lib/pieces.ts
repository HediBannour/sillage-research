import { catalog, type DemoEntry, type Entry, type Family, type Kind } from "~/lib/catalog";
import { EFFECTS } from "~/lib/stage";

export interface Piece extends Entry {
  kind: Exclude<Kind, "skills">;
  family: Family;
  href: string;
  /** La démo commentée, quand la pièce est montrée comme telle. */
  ux?: DemoEntry;
}

export const FAMILIES: { id: Family; short: string }[] = [
  { id: "sections", short: "Sections" },
  { id: "cta", short: "CTA" },
  { id: "effects", short: "Effets" },
  { id: "transitions", short: "Transitions" },
  { id: "agent-ui", short: "Agent UI" },
  { id: "charts", short: "Graphiques" },
  { id: "interactions", short: "Interactions" },
];

const entriesOf = (family: Family) => (family === "transitions" ? catalog.transitions : catalog.components.filter((c) => c.category === family));
const place = (family: Family, group: string) => Object.keys(catalog.groups[family]).indexOf(group);

/** Famille par famille, groupe par groupe. Dans chacun, le rang de la fiche décide : la pièce la plus parlante ouvre la marche. */
export const pieces: Piece[] = FAMILIES.flatMap(({ id: family }) =>
  entriesOf(family)
    .toSorted((a, b) => place(family, a.group) - place(family, b.group) || a.rank - b.rank || a.title.localeCompare(b.title))
    .map((entry) => ({ ...entry, family, kind: family === "transitions" ? ("transitions" as const) : ("components" as const), href: `/${family}/${entry.name}` })),
);

/** Tout le catalogue mêlé, selon le rang : la première de chaque famille, puis la deuxième… */
export const mixed: Piece[] = FAMILIES.flatMap(({ id }) => pieces.filter((p) => p.family === id).toSorted((a, b) => a.rank - b.rank || a.title.localeCompare(b.title)).map((piece, turn) => ({ piece, turn })))
  .toSorted((a, b) => a.turn - b.turn)
  .map(({ piece }) => piece);

/** Les démos commentées : un composant du catalogue, le geste qu'il illustre, et pourquoi il fonctionne. */
export const demos: Piece[] = catalog.demos.flatMap((ux) => {
  const piece = pieces.find((p) => p.kind === "components" && p.name === ux.component);
  return piece ? [{ ...piece, title: ux.title, line: ux.line, href: `/demos/${ux.name}`, span: undefined, ux }] : [];
});

/** Les effets qui tiennent seuls au milieu du noir : ils passent sur la grande scène de l'accueil, après les pages. */
export const stars: Piece[] = EFFECTS.flatMap((name) => pieces.find((p) => p.name === name) ?? []);
