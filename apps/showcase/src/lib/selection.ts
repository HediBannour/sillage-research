import type { AnyValues } from "~/lib/demo";
import { pieces, type Piece } from "~/lib/pieces";
import { kept } from "~/lib/store";

/** Une pièce gardée. Sans `values`, elle part à ses réglages d'origine. */
export interface Pick {
  name: string;
  values?: AnyValues;
}

const byName = new Map(pieces.map((p) => [p.name, p]));

const picks = kept<readonly Pick[]>("sillage-selection", {
  // Le stockage peut dater d'une version plus ancienne du catalogue : une pièce disparue s'en va, le reste demeure.
  read: (saved) =>
    !Array.isArray(saved)
      ? []
      : saved.flatMap((entry: unknown) => {
          const { name, values } = (entry ?? {}) as { name?: unknown; values?: unknown };
          if (typeof name !== "string" || !byName.has(name)) return [];
          const own = values && typeof values === "object" ? Object.fromEntries(Object.entries(values).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v))) : undefined;
          return [{ name, ...(own && { values: own as AnyValues }) }];
        }),
  write: (list) => (list.length ? list : null),
});

export const usePicks = picks.use;
export const pickOf = (name: string) => picks.get().find((p) => p.name === name);
export const pieceOf = (name: string): Piece | undefined => byName.get(name);
export const togglePick = (name: string, values?: AnyValues) => picks.set(pickOf(name) ? picks.get().filter((p) => p.name !== name) : [...picks.get(), { name, values }]);
/** Les réglages d'une pièce déjà choisie suivent le Studio. */
export const retune = (name: string, values: AnyValues) => pickOf(name) && picks.set(picks.get().map((p) => (p.name === name ? { name, values } : p)));
export const addPicks = (names: readonly string[]) => picks.set([...picks.get(), ...names.filter((name) => byName.has(name) && !pickOf(name)).map((name) => ({ name }))]);
export const clearPicks = () => picks.set([]);
