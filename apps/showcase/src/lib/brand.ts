import { catalog } from "~/lib/catalog";
import { brandSheet, brandVars, fontOf, hexOf, inlineVars, isPlain, PLAIN, verdictOf, type Brand } from "~/lib/palette";
import { kept } from "~/lib/store";

let sheet: CSSStyleSheet | undefined;
const inlineOf = (brand: Brand) => inlineVars(brandVars(brand, catalog.palette));

const store = kept<Brand>("sillage-brand", {
  // Ce qui est relu passe par les mêmes règles que ce qui est tapé.
  read: (saved) => {
    const { color, tint, radius, font } = (saved ?? {}) as Partial<Record<keyof Brand, unknown>>;
    const round = Number(radius ?? PLAIN.radius);
    return {
      color: hexOf(String(color ?? "")),
      tint: tint === true,
      radius: Number.isFinite(round) ? Math.min(20, Math.max(0, Math.round(round))) : PLAIN.radius,
      font: fontOf(String(font ?? "")),
    };
  },
  write: (brand) => (isPlain(brand) ? null : brand),
  /** Les pièces portent la classe « branded » ; le site, lui, garde ses propres couleurs. Une police absente de l'appareil ne s'applique pas : la remplacer par une autre tromperait. */
  apply: (brand) => {
    const drawn = brand.font !== "" && hasFont(brand.font);
    const lines = Object.entries(inlineOf(brand)).filter(([name]) => drawn || name !== "--sr-font-sans").map(([name, value]) => `${name}:${value};`).join("");
    const text = lines ? `.branded{${lines}${drawn ? "font-family:var(--sr-font-sans)" : ""}}` : "";
    // index.html la pose avant le premier rendu : la page écrite d'avance s'affiche déjà à la bonne marque.
    sheet ??= document.adoptedStyleSheets[0];
    if (!sheet) document.adoptedStyleSheets.push((sheet = new CSSStyleSheet()));
    sheet.replaceSync(text);
    try {
      if (text) localStorage.setItem("sillage-brand-css", text);
      else localStorage.removeItem("sillage-brand-css");
    } catch {
      // Stockage refusé : la marque s'applique une demi-seconde plus tard.
    }
  },
});

export const useBrand = store.use;
export const setBrand = (patch: Partial<Brand>) => store.set({ ...store.get(), ...patch });

/** Une valeur par variable changée : ce qui remplace celles d'une pièce copiée. */
export const brandInline = () => inlineOf(store.get());
/** Le bloc à poser une fois dans un projet. Rien quand aucune marque n'est choisie. */
export const brandCss = () => (isPlain(store.get()) ? "" : brandSheet(brandVars(store.get(), catalog.palette)));
export const verdict = (of: Brand) => verdictOf(of, catalog.palette);

/** Vrai si l'appareil sait dessiner cette police : elle change la largeur d'au moins une des trois polices de repli. */
export function hasFont(name: string): boolean {
  const context = document.createElement("canvas").getContext("2d");
  if (!context || !name) return false;
  const width = (family: string) => {
    context.font = `72px ${family}`;
    return context.measureText("mmmmmmmmmmlli0O&@").width;
  };
  return ["monospace", "serif", "sans-serif"].some((fallback) => width(`"${name}", ${fallback}`) !== width(fallback));
}

/** Une police choisie dans un fichier. Elle reste dans la page : rien n'est envoyé, rien n'est gardé après la fermeture. */
export async function readFont(file: File): Promise<string> {
  const name = fontOf(file.name.replace(/\.[^.]+$/, "").replace(/\[[^\]]*\]/g, "").replace(/[-_ ]?(?:variable|regular|italic|bold|medium|light|roman|vf|webfont|latin|normal|wght|\d{3})(?=[-_ ]|$)/gi, "").replace(/[-_]+/g, " ")) || "Ma police";
  const face = new FontFace(name, await file.arrayBuffer());
  document.fonts.add(await face.load());
  return name;
}
