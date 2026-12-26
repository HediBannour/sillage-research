/** Une couleur, un arrondi, une police : les variables d'une marque, en clair et en sombre. Les contrastes sont calculés, jamais supposés. */

export interface Brand {
  /** #rrggbb, ou rien : le noir et blanc d'origine. */
  color: string;
  /** Les gris prennent un peu de la couleur. */
  tint: boolean;
  /** Arrondi d'un bouton ou d'un champ, en pixels. */
  radius: number;
  /** Nom de la police, comme le projet la déclare. */
  font: string;
}
/** Une valeur pour le clair, une pour le sombre. */
export type Pair = readonly [light: string, dark: string];
export type Vars = Record<string, string | Pair>;
type Lch = readonly [l: number, c: number, h: number];

export const PLAIN: Brand = { color: "", tint: false, radius: 8, font: "" };
export const isPlain = (b: Brand) => !b.color && b.radius === PLAIN.radius && !b.font;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

// --- Couleur : sRGB et OKLCH ------------------------------------------------
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const channels = (hex: string) => [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];

/** Rend #rrggbb pour « 2563eb », « #25E » ou « #2563EB » ; rien pour le reste. */
export function hexOf(text: string): string {
  const raw = text.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(raw)) return `#${[...raw].map((c) => c + c).join("")}`;
  return /^[0-9a-f]{6}$/.test(raw) ? `#${raw}` : "";
}

export function lchOf(hex: string): Lch {
  const [r, g, b] = channels(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const [a, c] = [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, c), Math.atan2(c, a)];
}

function rgbOf([l, c, h]: Lch): number[] {
  const [a, b] = [c * Math.cos(h), c * Math.sin(h)];
  const [x, y, z] = [(l + 0.3963377774 * a + 0.2158037573 * b) ** 3, (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, (l - 0.0894841775 * a - 1.291485548 * b) ** 3];
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
}
/** La couleur la plus vive de cette teinte et de cette clarté qu'un écran sRGB sait montrer. */
export function hexFrom([l, c, h]: Lch): string {
  const inside = (chroma: number) => rgbOf([l, chroma, h]).every((v) => v >= -0.0005 && v <= 1.0005);
  let [low, high] = [0, c];
  if (!inside(c)) for (let i = 0; i < 18; i++) if (inside((low + high) / 2)) low = (low + high) / 2; else high = (low + high) / 2;
  return `#${rgbOf([l, inside(c) ? c : low, h]).map((v) => Math.round(clamp(gamma(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Contraste WCAG, de 1 à 21. */
export function ratio(a: string, b: string): number {
  const light = (hex: string) => channels(hex).reduce((sum, v, i) => sum + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0) + 0.05;
  const [x, y] = [light(a), light(b)];
  return Math.max(x, y) / Math.min(x, y);
}

/** La même teinte, éclaircie ou foncée jusqu'à se détacher assez de chaque fond. */
function apart([l, c, h]: Lch, floors: string[], least: number, way: 1 | -1): string {
  let at = l;
  let hex = hexFrom([at, c, h]);
  while (floors.some((f) => ratio(hex, f) < least) && at > 0 && at < 1) {
    at = clamp(at + way * 0.004, 0, 1);
    hex = hexFrom([at, c, h]);
  }
  return hex;
}

// --- Marque -----------------------------------------------------------------
const GREYS = ["paper", "side", "surface", "card", "lift", "ink", "ink-2", "ink-3", "edge"];
const FLOORS = ["paper", "surface", "card"];
/** Ce que chaque encre doit garder comme contraste sur ces fonds. */
const LEAST: Record<string, number> = { ink: 4.5, "ink-2": 4.5, "ink-3": 4.5, edge: 3 };
const SIDES = [0, 1] as const;
const ON = ["#ffffff", "#050505"] as const;

/**
 * Les variables que la marque change, et elles seules. `base` : les gris d'origine, par nom.
 * Un bouton, un anneau de focus ou une case cochée doivent se voir (3:1) dans les deux modes, et leur texte se lire (4,5:1).
 */
export function brandVars(brand: Brand, base: Record<string, Pair>): Vars {
  const vars: Vars = {};
  const set = (name: string, pair: (side: 0 | 1) => string) => (vars[`--sr-${name}`] = [pair(0), pair(1)]);
  const read = (name: string, side: 0 | 1) => {
    const own = vars[`--sr-${name}`] ?? base[name];
    if (!own || typeof own === "string") throw new Error(`Gris inconnu\u00a0: ${name}`);
    return own[side];
  };
  const color = hexOf(brand.color);
  if (color) {
    const [l, c, h] = lchOf(color);
    const grey = c < 0.03;
    if (brand.tint && !grey) {
      for (const name of GREYS) {
        set(name, (side) => {
          const [own] = lchOf(read(name, side));
          const tinted: Lch = [own, LEAST[name] ? 0.02 : side ? 0.014 : 0.008, h];
          return LEAST[name] ? apart(tinted, FLOORS.map((f) => read(f, side)), LEAST[name], side ? 1 : -1) : hexFrom(tinted);
        });
      }
    }
    // Un noir ou un blanc de marque s'inverse d'un mode à l'autre ; une couleur garde sa teinte, seule sa clarté bouge.
    set("mark", (side) => apart([grey && (side ? l < 0.5 : l > 0.6) ? 1.08 - l : l, c, h], FLOORS.map((f) => read(f, side)), 3, side ? 1 : -1));
    set("on-mark", (side) => (ratio(ON[0], read("mark", side)) >= ratio(ON[1], read("mark", side)) ? ON[0] : ON[1]));
    set("mark-hover", (side) => {
      const [at, chroma, hue] = lchOf(read("mark", side));
      const on = read("on-mark", side);
      const shift = on === ON[0] ? (at < 0.3 ? 0.12 : -0.06) : at > 0.92 ? -0.1 : 0.06;
      return hexFrom([clamp(at + shift, 0, 1), chroma, hue]);
    });
    set("mark-wash", (side) => {
      let [at] = lchOf(read("mark-wash", side));
      const wash = () => hexFrom([at, Math.min(c, side ? 0.05 : 0.035), h]);
      while (["ink", "ink-2"].some((ink) => ratio(read(ink, side), wash()) < 4.5) && at > 0 && at < 1) at += side ? -0.004 : 0.004;
      return wash();
    });
  }
  if (brand.radius !== PLAIN.radius) {
    vars["--sr-radius-inner"] = `${Math.round(brand.radius / 2)}px`;
    vars["--sr-radius-control"] = `${brand.radius}px`;
    vars["--sr-radius-panel"] = `${Math.round(brand.radius * 1.75)}px`;
  }
  const font = fontOf(brand.font);
  if (font) vars["--sr-font-sans"] = `"${font}", system-ui, sans-serif`;
  return vars;
}

/** Un nom de police, sans rien qui puisse sortir de ses guillemets. */
export const fontOf = (text: string) => text.replace(/[^\p{L}\p{N} _-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);

/** Une valeur par variable, là où light-dark() tient. */
export const inlineVars = (vars: Vars): Record<string, string> => Object.fromEntries(Object.entries(vars).map(([name, v]) => [name, typeof v === "string" ? v : `light-dark(${v[0]}, ${v[1]})`]));

/** Ce qui se pose dans la feuille d'un projet : chaque mode a ses valeurs écrites, light-dark() ne survit pas à tous les outils. */
export function brandSheet(vars: Vars): string {
  const lines = (side: 0 | 1) => Object.entries(vars).filter(([, v]) => side === 0 || typeof v !== "string").map(([name, v]) => `  ${name}: ${typeof v === "string" ? v : v[side]};`).join("\n");
  const dark = lines(1);
  return `/* Votre marque : à poser une fois, toutes les pièces Sillage Research la suivent. */\n:root {\n${lines(0)}\n}${dark ? `\n.dark,\n[data-mode="dark"] {\n${dark}\n}` : ""}\n`;
}

/** Les deux couleurs d'un bouton, et ce que la marque a dû céder pour rester visible. */
export function verdictOf(brand: Brand, base: Record<string, Pair>) {
  const vars = brandVars(brand, base);
  const pick = (name: string, side: 0 | 1) => {
    const own = vars[`--sr-${name}`] ?? base[name];
    return typeof own === "string" || !own ? "" : own[side];
  };
  return SIDES.map((side) => {
    const [mark, on] = [pick("mark", side), pick("on-mark", side)];
    const color = hexOf(brand.color);
    return { mark, on, paper: pick("paper", side), ratio: ratio(mark, on), moved: color !== "" && mark !== color };
  });
}
