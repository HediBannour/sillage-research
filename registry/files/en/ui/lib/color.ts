/** color: what it takes to choose a color and know whether it will be readable. Hue from 0 to 360, saturation and brightness from 0 to 1. */
export type Hsv = readonly [hue: number, saturation: number, bright: number];

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const write = (parts: readonly number[]) => `#${parts.map((p) => Math.round(clamp(p) * 255).toString(16).padStart(2, "0")).join("")}`;
const partsOf = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Reads “abc”, “#AABBCC” or “rgb(10 20 30)”, the way people paste them. Always returns the same writing, or `null`. */
export function readHex(text: string): string | null {
  const plain = text.trim().toLowerCase();
  const rgb = plain.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/);
  if (rgb) return write(rgb.slice(1, 4).map((n) => Number(n) / 255));
  const hex = plain.replace(/^#/, "");
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${[...hex].map((c) => c + c).join("")}`;
  return /^[0-9a-f]{6}$/.test(hex) ? `#${hex}` : null;
}

/** A gray has no hue: it keeps the one it is given, so that the slider does not jump to red. */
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

/** The light a color gives, from 0 to 1, as the accessibility rules count it. */
export function lightOf(hex: string): number {
  const [r, g, b] = partsOf(hex).map((p) => (p <= 0.04045 ? p / 12.92 : ((p + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast between two colors, from 1 to 21. It takes 4.5 for text, 3 for a large title or an icon. */
export function contrastOf(a: string, b: string): number {
  const [x, y] = [lightOf(a) + 0.05, lightOf(b) + 0.05];
  return Math.max(x, y) / Math.min(x, y);
}

export interface Edge {
  /** True: you must be lighter than the line. False: darker. */
  above: boolean;
  /** Saturation and brightness, from left to right. */
  points: [saturation: number, bright: number][];
}

/** Within a hue, the line where the contrast with `ground` is exactly `ratio`. None, one, or two on a medium background. */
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
      // At equal saturation, more brightness always gives more light: narrow it down.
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

/** The closest readable color, in the same hue. `null` if the hue has none. */
export function nearestLegible(from: Hsv, ground: string, ratio: number): Hsv | null {
  if (contrastOf(fromHsv(from), ground) >= ratio) return from;
  const [hue, saturation, bright] = from;
  let best: Hsv | null = null;
  let least = Infinity;
  for (const { above, points } of edgesOf(hue, ground, ratio, 100)) {
    for (const [s, v] of points) {
      // The line is exact, a color is not: it rounds to the nearest 255th. Move on until it really passes.
      let b = v;
      for (let turn = 0; turn < 12 && contrastOf(fromHsv([hue, s, b]), ground) < ratio; turn++) b = clamp(b + (above ? 1 : -1) / 255);
      const away = (s - saturation) ** 2 + (b - bright) ** 2;
      if (away < least && contrastOf(fromHsv([hue, s, b]), ground) >= ratio) [best, least] = [[hue, s, b], away];
    }
  }
  return best;
}
