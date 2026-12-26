/** plot : le peu de calcul qu'un graphique demande. Tout est exprimé en pour cent de la zone tracée, donc rien n'est à mesurer. */

/**
 * À poser sur ce que l'encre du graphique dessine avec un fond : barre, point, case.
 * Sans cela, le navigateur l'efface à l'impression, et Windows en contraste élevé.
 */
export const INKED = "forced-color-adjust-none [print-color-adjust:exact]";

/**
 * Graduations rondes qui couvrent l'intervalle : 1, 2 ou 5 fois une puissance de dix, et 25, 250…
 * Jamais 2,5 : arrondies, 2,5 et 7,5 s'écriraient 3 et 8, des graduations fausses.
 * `least` est le plus petit pas permis : 1 pour des choses que l'on compte.
 */
export function ticksOf(low: number, high: number, least = 0): number[] {
  const span = high - low || Math.abs(high) || 1;
  const raw = Math.max(span / 4, least);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, power === 1 ? 5 : 2.5, 5, 10].find((m) => m * power >= raw * 0.999) ?? 10) * power;
  const first = Math.floor(low / step + 1e-9);
  const last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

/** Le plus petit pas qui ait un sens : l'unité si toutes les valeurs sont entières. */
export const leastOf = (values: readonly number[]) => (values.every(Number.isInteger) ? 1 : 0);

/** Un nombre en entier, comme cette langue l'écrit : c'est ce que l'on veut lire en visant un point. */
export function writerIn(locale: string, digits = 2): (value: number) => string {
  const full = new Intl.NumberFormat(locale, { maximumFractionDigits: digits });
  return (value) => full.format(value);
}

/** Une part de 0 à 1 : « 12 % » en français, « 12% » en anglais. */
export function percentIn(locale: string, digits = 0): (share: number) => string {
  const full = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits });
  return (share) => full.format(share);
}

export interface PlotScale {
  low: number;
  high: number;
  marks: { at: number; text: string }[];
  /** Marge à gauche, pour la plus longue graduation. */
  gutter: string;
}

/**
 * Graduations et leur écriture. Sans `format`, elles s'écrivent court tant que c'est exact : « 12,5 k », mais « 12 025 ».
 * Avec un `format` qui arrondit, le pas grandit jusqu'à ce que deux graduations ne s'écrivent plus pareil.
 */
export function scaleOf(values: readonly number[], locale: string, format?: (value: number) => string): PlotScale {
  const known = values.filter(Number.isFinite);
  const [min, max] = known.length ? [Math.min(...known), Math.max(...known)] : [0, 1];
  const full = writerIn(locale, 6);
  const short = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  let least = leastOf(known);
  for (let turn = 0; ; turn++) {
    const at = ticksOf(min, max, least);
    // Le plus grand donne l'unité : mille, million. Court seulement si aucune graduation n'y perd un chiffre.
    const unit = 10 ** (3 * Math.floor(Math.log10(Math.max(1, ...at.map(Math.abs))) / 3));
    const exact = unit > 1 && at.every((v) => Number.isInteger(Number(((v / unit) * 10).toPrecision(9))) && (v === 0 || Math.abs(v) >= unit));
    const texts = at.map(format ?? (exact ? (v) => short.format(v) : full));
    if (turn > 4 || new Set(texts).size === texts.length) {
      return { low: at[0] ?? 0, high: at.at(-1) ?? 1, marks: at.map((v, i) => ({ at: v, text: texts[i] ?? "" })), gutter: gutterOf(texts) };
    }
    least = ((at[1] ?? 1) - (at[0] ?? 0)) * 1.5;
  }
}

/**
 * Échelle où chaque pas multiplie : 100, 1 000, 10 000. Pour des prix ou des durées qui vont du simple au centuple.
 * Tout y est en puissance de dix : `heightOf(Math.log10(valeur), low, high)`.
 */
export function logScaleOf(values: readonly number[], locale: string, format?: (value: number) => string): PlotScale {
  const known = values.filter((v) => Number.isFinite(v) && v > 0);
  const [min, max] = known.length ? [Math.min(...known), Math.max(...known)] : [1, 10];
  const [from, to] = [Math.floor(Math.log10(min) + 1e-9), Math.ceil(Math.log10(max) - 1e-9)];
  // Cinq graduations environ : moins il y a de puissances, plus on en montre les parts.
  const span = Math.log10(max) - Math.log10(min);
  const steps = span <= 1.2 ? [1, 2, 5] : span <= 2.4 ? [1, 3] : [1];
  const all = Array.from({ length: Math.max(1, to - from) + 1 }, (_, i) => steps.map((m) => Number((m * 10 ** (from + i)).toPrecision(12)))).flat();
  const at = all.slice(all.findLastIndex((v) => v <= min * 1.0001), all.findIndex((v) => v >= max * 0.9999) + 1 || undefined);
  const shown = at.length > 1 ? at : all.slice(0, 2);
  const texts = shown.map(format ?? writerIn(locale, 6));
  return { low: Math.log10(shown[0] ?? 1), high: Math.log10(shown.at(-1) ?? 10), marks: shown.map((v, i) => ({ at: Math.log10(v), text: texts[i] ?? "" })), gutter: gutterOf(texts) };
}

/** Marge que demandent les graduations, d'après la plus longue : « 15 000 € » ne sort pas du cadre. */
export const gutterOf = (labels: readonly string[]) => `${Math.max(2.75, Math.max(0, ...labels.map((l) => l.length)) * 0.45 + 0.75)}rem`;

/** Place d'une valeur entre deux bornes, en pour cent depuis le haut. */
export const heightOf = (value: number, low: number, high: number) => 100 - ((value - low) / (high - low || 1)) * 100;

/** Place d'une valeur entre deux bornes, en pour cent depuis la gauche. */
export const acrossOf = (value: number, low: number, high: number) => ((value - low) / (high - low || 1)) * 100;

export type PlotPoint = readonly [x: number, y: number];

/**
 * Tracé d'une ligne brisée. Un point manquant coupe la ligne au lieu d'inventer une valeur.
 * Un point seul entre deux trous reste visible : un trait de longueur nulle, que des bouts arrondis dessinent en point.
 */
export function lineOf(points: readonly (PlotPoint | null)[]): string {
  return points
    .map((p, i) => {
      if (!p) return "";
      const place = `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
      return points[i - 1] ? `L${place}` : points[i + 1] ? `M${place}` : `M${place}h0`;
    })
    .join("");
}

/** Écarte des étiquettes trop proches, sans les sortir du cadre : chacune garde son rang, à `gap` pour cent au moins de la voisine. */
export function spreadOf(places: readonly number[], gap: number): number[] {
  const order = places.map((_, i) => i).sort((a, b) => (places[a] ?? 0) - (places[b] ?? 0));
  const put = [...places];
  order.forEach((i, rank) => {
    const above = order[rank - 1];
    if (above !== undefined) put[i] = Math.max(put[i] ?? 0, (put[above] ?? 0) + gap);
  });
  [...order].reverse().forEach((i, rank, back) => {
    const below = back[rank - 1];
    put[i] = Math.min(put[i] ?? 0, below === undefined ? 100 : (put[below] ?? 0) - gap);
  });
  return put;
}

/** Rangs écrits sous l'axe : le premier, le dernier, et celui du milieu. Sans doublon quand il y a peu de points. */
export const feetOf = (last: number, middle = Math.round(last / 2)) => [...new Set([0, middle, last])].filter((i) => i >= 0 && i <= last);

/** Surface comprise entre deux lignes de même longueur. */
export const bandOf = (top: readonly PlotPoint[], bottom: readonly PlotPoint[]) => `${lineOf(top)}${lineOf([...bottom].reverse()).replace("M", "L")}Z`;
