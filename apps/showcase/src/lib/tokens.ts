/** Les variables de craft/tokens.css, lues dans le fichier lui-même : la page des principes les montre, et les donne dans d'autres formes. */
export type Mode = "dark" | "light";
export interface Token {
  /** Sans son préfixe : « ink-2 ». */
  name: string;
  light: string;
  dark: string;
  /** Ce que le fichier en dit, sur la même ligne. */
  note?: string;
}

const PAIR = /light-dark\(((?:[^(),]|\([^()]*\))+),\s*((?:[^(),]|\([^()]*\))+)\)/g;
/** La valeur d'un seul mode : light-dark() en porte deux. */
const inMode = (value: string, mode: Mode) => value.replace(PAIR, (_, light: string, dark: string) => (mode === "light" ? light : dark).trim());

/** Les variables du premier bloc, dans l'ordre du fichier. Celui du mouvement réduit ne fait que les calmer. */
export function tokensOf(css: string): Token[] {
  const start = css.search(/:root\s*\{\s*(?:\/\*[^*]*\*\/\s*)?--sr-/);
  const block = css.slice(start, css.indexOf("\n}", start));
  return [...block.matchAll(/--sr-([\w-]+):\s*([^;]+);(?:[ \t]*\/\*\s*([\s\S]*?)\s*\*\/)?/g)].map(([, name = "", value = "", note]) => {
    const flat = value.replace(/\s+/g, " ").trim();
    return { name, light: inMode(flat, "light"), dark: inMode(flat, "dark"), ...(note && { note }) };
  });
}

/** Rouge, vert et bleu de 0 à 255, puis l'opacité. Rien quand ce n'est pas une couleur. */
function channels(color: string): [number, number, number, number] | undefined {
  const [, r, g, b] = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color) ?? [];
  if (r && g && b) return [parseInt(r, 16), parseInt(g, 16), parseInt(b, 16), 1];
  const [, R, G, B, a] = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(color) ?? [];
  return R && G && B && a ? [Number(R), Number(G), Number(B), Number(a)] : undefined;
}
const pair = (n: number) => Math.round(n).toString(16).padStart(2, "0");
/** La couleur en une seule écriture, que tout outil accepte : #rrggbb, ou #rrggbbaa si elle laisse voir ce qu'il y a dessous. */
export function hexOf(color: string): string {
  const found = channels(color);
  if (!found) return color;
  const [r, g, b, a] = found;
  return `#${pair(r)}${pair(g)}${pair(b)}${a < 1 ? pair(a * 255) : ""}`;
}

export type Json = string | number | boolean | Json[] | { [key: string]: Json };

const colorOf = (color: string): Json => {
  const [r, g, b, a] = channels(color) ?? [0, 0, 0, 1];
  return { colorSpace: "srgb", components: [r, g, b].map((n) => Math.round((n / 255) * 1e4) / 1e4), ...(a < 1 && { alpha: a }), hex: `#${pair(r)}${pair(g)}${pair(b)}` };
};
const sized = (text = "0"): Json => {
  const [, value = "0", unit = "px"] = /^(-?[\d.]+)(px|rem)?$/.exec(text) ?? [];
  return { value: Number(value), unit };
};
/** Une ombre CSS : décalages, flou, étendue, couleur. Les virgules entre parenthèses ne séparent rien. */
const shadowOf = (text: string): Json =>
  text.split(/,\s*(?![^(]*\))/).map((one) => {
    const [, sizes = "", color = ""] = /^([^r#]+)(.+)$/.exec(one.trim()) ?? [];
    const [offsetX, offsetY, blur, spread] = sizes.trim().split(/\s+/);
    return { color: colorOf(color.trim()), offsetX: sized(offsetX), offsetY: sized(offsetY), blur: sized(blur), spread: sized(spread) };
  });

/** Le groupe, le type et la valeur de chaque famille. Ce qui n'y est pas est une couleur. */
const SHAPES: [prefix: RegExp, group: string, type: string, value: (text: string) => Json | undefined][] = [
  [/^font-/, "font", "fontFamily", (text) => text.split(/,\s*/).map((name) => name.replaceAll('"', ""))],
  [/^text-/, "text", "dimension", (text) => sized(/^clamp\(.+,\s*([\d.]+rem)\)$/.exec(text)?.[1] ?? text)],
  [/^radius-/, "radius", "dimension", sized],
  [/^shift-/, "shift", "dimension", sized],
  [/^dur-/, "duration", "duration", (text) => ({ value: parseFloat(text), unit: "ms" })],
  // Un ressort écrit en linear() n'a pas d'équivalent dans ce format : il reste dans tokens.css.
  [/^ease-/, "ease", "cubicBezier", (text) => /^cubic-bezier\((.+)\)$/.exec(text)?.[1]?.split(",").map(Number)],
  [/^display-weight$/, "display", "fontWeight", Number],
  [/^display-/, "display", "number", parseFloat],
  [/^float$/, "shadow", "shadow", shadowOf],
];
/** Des réglages de comportement, pas des mesures. */
const INNER = /^(?:travel|loop|press)$/;

/** Les variables d'un mode, au format du Design Tokens Community Group, version 2025.10. Il ne connaît pas les modes : c'est un fichier pour chacun. */
export function designTokens(css: string, mode: Mode, description: string): Json {
  const groups: Record<string, Record<string, Json>> = {};
  for (const token of tokensOf(css)) {
    if (INNER.test(token.name)) continue;
    const [prefix, group, type, read] = SHAPES.find(([start]) => start.test(token.name)) ?? [/^/, "color", "color", colorOf];
    const text = token[mode];
    const value = read(text);
    if (value === undefined) continue;
    const name = group === "display" ? token.name.replace("display-", "") : token.name.replace(prefix, "") || token.name;
    const fluid = text.startsWith("clamp(") ? text : "";
    const note = [token.note, fluid].filter(Boolean).join(" ");
    (groups[group] ??= {})[name] = { $type: type, $value: value, ...(note && { $description: note }) };
  }
  return { $schema: "https://www.designtokens.org/schemas/2025.10/format.json", $description: description, ...groups };
}

export const ABOUT: Record<Mode, string> = {
  dark: "Sillage Research, variables du mode sombre. Licence MIT.",
  light: "Sillage Research, variables du mode clair. Licence MIT.",
};
/** Le même contenu à deux endroits : la page le montre, et « pnpm catalog » le publie dans craft/ sur le site. */
export const tokensJson = (css: string, mode: Mode, about = ABOUT[mode]) => `${JSON.stringify(designTokens(css, mode, about), null, 2)}\n`;
