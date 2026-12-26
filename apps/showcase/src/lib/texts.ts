import raw from "~/generated/texts.json";

/**
 * Ce que dit chaque fiche d'elle-même, en phrases entières. À part du catalogue, que toutes les pages chargent :
 * seuls la recherche, les descriptions et la page des skills les lisent.
 */
export const texts = raw as Record<"pieces" | "engines" | "kits" | "skills", Record<string, string>>;

/** Première phrase : ce que fait la pièce. La suite dit quand l'employer. */
export const firstOf = (text: string) => text.match(/^.+?[.](?=\s)/)?.[0] ?? text;
