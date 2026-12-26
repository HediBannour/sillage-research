/** plot: the little calculation a chart needs. Everything is expressed as a percentage of the plotted area, so nothing has to be measured. */

/**
 * To be set on what the chart's ink draws with a background: bar, point, cell.
 * Without it, the browser erases it in print, and Windows in high contrast.
 */
export const INKED = "forced-color-adjust-none [print-color-adjust:exact]";

/**
 * Round ticks that cover the interval: 1, 2 or 5 times a power of ten, and 25, 250…
 * Never 2.5: rounded, 2.5 and 7.5 would be written 3 and 8, wrong ticks.
 * `least` is the smallest step allowed: 1 for things you count.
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

/** The smallest step that makes sense: the unit if every value is whole. */
export const leastOf = (values: readonly number[]) => (values.every(Number.isInteger) ? 1 : 0);

/** A number in full, as this language writes it: that is what you want to read when aiming at a point. */
export function writerIn(locale: string, digits = 2): (value: number) => string {
  const full = new Intl.NumberFormat(locale, { maximumFractionDigits: digits });
  return (value) => full.format(value);
}

/** A share from 0 to 1: “12 %” in French, “12%” in English. */
export function percentIn(locale: string, digits = 0): (share: number) => string {
  const full = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits });
  return (share) => full.format(share);
}

export interface PlotScale {
  low: number;
  high: number;
  marks: { at: number; text: string }[];
  /** Margin on the left, for the longest tick. */
  gutter: string;
}

/**
 * Ticks and how they are written. Without `format`, they are written short as long as that is exact: “12.5K”, but “12,025”.
 * With a `format` that rounds, the step grows until no two ticks are written the same.
 */
export function scaleOf(values: readonly number[], locale: string, format?: (value: number) => string): PlotScale {
  const known = values.filter(Number.isFinite);
  const [min, max] = known.length ? [Math.min(...known), Math.max(...known)] : [0, 1];
  const full = writerIn(locale, 6);
  const short = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  let least = leastOf(known);
  for (let turn = 0; ; turn++) {
    const at = ticksOf(min, max, least);
    // The largest gives the unit: thousand, million. Short only if no tick loses a digit.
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
 * Scale where each step multiplies: 100, 1,000, 10,000. For prices or durations that vary a hundredfold.
 * Everything in it is a power of ten: `heightOf(Math.log10(value), low, high)`.
 */
export function logScaleOf(values: readonly number[], locale: string, format?: (value: number) => string): PlotScale {
  const known = values.filter((v) => Number.isFinite(v) && v > 0);
  const [min, max] = known.length ? [Math.min(...known), Math.max(...known)] : [1, 10];
  const [from, to] = [Math.floor(Math.log10(min) + 1e-9), Math.ceil(Math.log10(max) - 1e-9)];
  // About five ticks: the fewer powers there are, the more of their parts are shown.
  const span = Math.log10(max) - Math.log10(min);
  const steps = span <= 1.2 ? [1, 2, 5] : span <= 2.4 ? [1, 3] : [1];
  const all = Array.from({ length: Math.max(1, to - from) + 1 }, (_, i) => steps.map((m) => Number((m * 10 ** (from + i)).toPrecision(12)))).flat();
  const at = all.slice(all.findLastIndex((v) => v <= min * 1.0001), all.findIndex((v) => v >= max * 0.9999) + 1 || undefined);
  const shown = at.length > 1 ? at : all.slice(0, 2);
  const texts = shown.map(format ?? writerIn(locale, 6));
  return { low: Math.log10(shown[0] ?? 1), high: Math.log10(shown.at(-1) ?? 10), marks: shown.map((v, i) => ({ at: Math.log10(v), text: texts[i] ?? "" })), gutter: gutterOf(texts) };
}

/** Margin the ticks need, from the longest one: “€15,000” does not leave the frame. */
export const gutterOf = (labels: readonly string[]) => `${Math.max(2.75, Math.max(0, ...labels.map((l) => l.length)) * 0.45 + 0.75)}rem`;

/** Place of a value between two bounds, as a percentage from the top. */
export const heightOf = (value: number, low: number, high: number) => 100 - ((value - low) / (high - low || 1)) * 100;

/** Place of a value between two bounds, as a percentage from the left. */
export const acrossOf = (value: number, low: number, high: number) => ((value - low) / (high - low || 1)) * 100;

export type PlotPoint = readonly [x: number, y: number];

/**
 * Path of a broken line. A missing point cuts the line instead of inventing a value.
 * A single point between two gaps stays visible: a stroke of zero length, which rounded ends draw as a dot.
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

/** Moves labels that are too close apart, without taking them out of the frame: each one keeps its rank, at least `gap` percent from its neighbor. */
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

/** Ranks written under the axis: the first, the last, and the middle one. Without duplicates when there are few points. */
export const feetOf = (last: number, middle = Math.round(last / 2)) => [...new Set([0, middle, last])].filter((i) => i >= 0 && i <= last);

/** Area between two lines of the same length. */
export const bandOf = (top: readonly PlotPoint[], bottom: readonly PlotPoint[]) => `${lineOf(top)}${lineOf([...bottom].reverse()).replace("M", "L")}Z`;
