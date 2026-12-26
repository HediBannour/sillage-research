/**
 * La langue de cette construction du site. Le français est à la racine, l'anglais sous « /en » : le même code, deux sites complets.
 * Les textes s'écrivent en français ; scripts/vite-english.mjs les remplace, depuis le dossier « en » du dépôt.
 */
export type Lang = "fr" | "en";
export const LANG: Lang = import.meta.env.MODE === "en" ? "en" : "fr";
/** Ce qui n'existe qu'en français (une méthode, ses cas, les réponses mesurées) se signale comme tel sur le site anglais : un lecteur d'écran change de voix. */
export const FRENCH: Lang | undefined = LANG === "en" ? "fr" : undefined;
/** Ce qui précède chaque adresse du site dans cette langue. */
export const BASE = LANG === "en" ? "/en" : "";
/** Les films et les images des kits et des moteurs : ils montrent du texte, chaque langue a les siens. */
export const renderOf = (file: string): string => `/renders${BASE}/${file}`;

/** Une adresse sans sa langue ni sa barre finale : ce que connaissent le menu, les titres et les données. */
export const bare = (path: string): string => (path === BASE || path.startsWith(`${BASE}/`) ? path.slice(BASE.length) : path).replace(/(?<=.)\/$/, "") || "/";

/** La même page dans l'autre langue. En développement, une seule langue est servie. */
export const twinOf = (path: string): string => (LANG === "en" ? path : `/en${path}`);
export const TWIN: { lang: Lang; label: string } = LANG === "en" ? { lang: "fr", label: "Français" } : { lang: "en", label: "English" };
