/** color : de quoi choisir une couleur et savoir si elle se lira. Teinte de 0 à 360, saturation et éclat de 0 à 1. */
export type Hsv = readonly [hue: number, saturation: number, bright: number];

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const write = (parts: readonly number[]) => `#${parts.map((p) => Math.round(clamp(p) * 255).toString(16).padStart(2, "0")).join("")}`;
const partsOf = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Lit « abc », « #AABBCC » ou « rgb(10 20 30) », comme on les colle. Rend toujours la même écriture, ou `null`. */
export function readHex(text: string): string | null {
  const plain = text.trim().toLowerCase();
  const rgb = plain.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/);
  if (rgb) return write(rgb.slice(1, 4).map((n) => Number(n) / 255));
  const hex = plain.replace(/^#/, "");
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${[...hex].map((c) => c + c).join("")}`;
  return /^[0-9a-f]{6}$/.test(hex) ? `#${hex}` : null;
}

/** Un gris n'a pas de teinte : il garde celle qu'on lui donne, pour que le curseur ne saute pas au rouge. */
export function toHsv(hex: string, hue = 0): Hsv {
  const [r, g, b] = partsOf(hex);
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const span = high - low;
  if (!span) return [hue, 0, high];
  const turn = high === r ? ((g - b) / span + 6) % 6 : high === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return [turn * 60, span / high, high];
}

export function fromHsv([hue, saturation, bright]: Hsv): string {
  const part = (n: number) => {
    const k = (n + hue / 60) % 6;
    return bright * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return write([part(5), part(3), part(1)]);
}

/** La lumière que rend une couleur, de 0 à 1, telle que les règles d'accessibilité la comptent. */
export function lightOf(hex: string): number {
  const [r, g, b] = partsOf(hex).map((p) => (p <= 0.04045 ? p / 12.92 : ((p + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Le contraste entre deux couleurs, de 1 à 21. Il en faut 4,5 pour un texte, 3 pour un grand titre ou une icône. */
export function contrastOf(a: string, b: string): number {
  const [x, y] = [lightOf(a) + 0.05, lightOf(b) + 0.05];
  return Math.max(x, y) / Math.min(x, y);
}

export interface Edge {
  /** Vrai : il faut être plus clair que la ligne. Faux : plus sombre. */
  above: boolean;
  /** Saturation et éclat, de gauche à droite. */
  points: [saturation: number, bright: number][];
}

/** Dans une teinte, la ligne où le contraste avec `ground` vaut exactement `ratio`. Aucune, une, ou deux sur un fond moyen. */
export function edgesOf(hue: number, ground: string, ratio: number, steps = 32): Edge[] {
  const base = lightOf(ground) + 0.05;
  return [
    { above: true, light: base * ratio - 0.05 },
    { above: false, light: base / ratio - 0.05 },
  ].flatMap(({ above, light }) => {
    if (light < 0 || light > 1) return [];
    const points: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const saturation = i / steps;
      if (lightOf(fromHsv([hue, saturation, 1])) < light) break;
      // À saturation égale, plus d'éclat donne toujours plus de lumière : on encadre.
      let [low, high] = [0, 1];
      for (let turn = 0; turn < 18; turn++) {
        const half = (low + high) / 2;
        if (lightOf(fromHsv([hue, saturation, half])) < light) low = half;
        else high = half;
      }
      points.push([saturation, high]);
    }
    return points.length ? [{ above, points }] : [];
  });
}

/** La couleur lisible la plus proche, dans la même teinte. `null` si la teinte n'en a aucune. */
export function nearestLegible(from: Hsv, ground: string, ratio: number): Hsv | null {
  if (contrastOf(fromHsv(from), ground) >= ratio) return from;
  const [hue, saturation, bright] = from;
  let best: Hsv | null = null;
  let least = Infinity;
  for (const { above, points } of edgesOf(hue, ground, ratio, 100)) {
    for (const [s, v] of points) {
      // La ligne est exacte, une couleur ne l'est pas : elle s'arrondit au 255e. On avance jusqu'à passer vraiment.
      let b = v;
      for (let turn = 0; turn < 12 && contrastOf(fromHsv([hue, s, b]), ground) < ratio; turn++) b = clamp(b + (above ? 1 : -1) / 255);
      const away = (s - saturation) ** 2 + (b - bright) ** 2;
      if (away < least && contrastOf(fromHsv([hue, s, b]), ground) >= ratio) [best, least] = [[hue, s, b], away];
    }
  }
  return best;
}
