import { LANG, type Lang } from "~/lib/lang";
import { kept } from "~/lib/store";

/** La langue des textes que portent les pièces copiées ou installées. Au départ, celle du site. */
export const tongue = kept<Lang>("sillage-labels", { read: (saved) => (saved === "en" || saved === "fr" ? saved : LANG), write: (value) => (value === LANG ? null : value) });
