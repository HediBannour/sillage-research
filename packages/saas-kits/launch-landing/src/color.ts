/** Rouge, vert, bleu, de 0 à 1, tels que l'écran les reçoit. */
export type Rgb = readonly [number, number, number];

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const cube = (t: number) => (t > 216 / 24_389 ? Math.cbrt(t) : (t * 24_389) / 27 / 116 + 16 / 116);

/** Couleur perçue (CIE Lab, blanc D65) : deux points proches s'y ressemblent vraiment à l'œil. */
export function labOf([red, green, blue]: Rgb): [number, number, number] {
  const [r, g, b] = [linear(red), linear(green), linear(blue)];
  const x = cube((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = cube(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = cube((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** Écart perçu (ΔE 1976). Sous 2, presque personne ne voit la différence. */
export function gapOf(a: Rgb, b: Rgb): number {
  const [p, q] = [labOf(a), labOf(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

// Un écran de bureau courant, réglé trop froid : le rouge s'éteint, le bleu déborde.
const GAIN: Rgb = [0.94, 0.98, 1];
const CURVE: Rgb = [1.12, 1.03, 0.88];
/** Réponse de l'écran pour une couche, et la même une fois corrigée à `fix` (de 0 à 1). */
export const responseOf = (value: number, layer: 0 | 1 | 2, fix = 0) => {
  const wrong = GAIN[layer] * value ** CURVE[layer];
  return wrong + (value - wrong) * fix;
};
/** Ce que l'écran affiche quand on lui demande une couleur. */
export const shownAs = ([r, g, b]: Rgb, fix = 0): Rgb => [responseOf(r, 0, fix), responseOf(g, 1, fix), responseOf(b, 2, fix)];
export const css = ([r, g, b]: Rgb) => `rgb(${(r * 255).toFixed(1)} ${(g * 255).toFixed(1)} ${(b * 255).toFixed(1)})`;

export function fromHsl(hue: number, saturation: number, light: number): Rgb {
  const a = saturation * Math.min(light, 1 - light);
  const at = (n: number) => {
    const k = (n + hue / 30) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [at(0), at(8), at(4)];
}

const HUES = [4, 38, 88, 158, 208, 286];
/** La mire : six teintes vives, six claires, six profondes, six gris. */
export const PATCHES: Rgb[] = [
  ...HUES.map((h) => fromHsl(h, 0.62, 0.5)),
  ...HUES.map((h) => fromHsl(h + 14, 0.38, 0.7)),
  ...HUES.map((h) => fromHsl(h, 0.46, 0.27)),
  ...[0.95, 0.78, 0.6, 0.43, 0.26, 0.1].map((v): Rgb => [v, v, v]),
];
export const meanGap = (fix: number) => PATCHES.reduce((sum, c) => sum + gapOf(c, shownAs(c, fix)), 0) / PATCHES.length;
/** Ce qu'il reste après correction : un capteur a sa propre marge d'erreur. */
export const RESIDUE = 0.93;
