/** glsl : ce que plusieurs fonds partagent dans leur shader. À coller après les uniformes. */

/** Les couleurs se mélangent en OKLab : à mi-chemin entre deux teintes, on trouve une teinte, et non un gris boueux. */
export const OKLAB = /* glsl */ `
vec3 toLab(vec3 c) {
  c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  vec3 l = pow(mat3(0.4122, 0.2119, 0.0883, 0.5363, 0.6807, 0.2817, 0.0515, 0.1074, 0.6300) * c, vec3(1.0 / 3.0));
  return mat3(0.2105, 1.9780, 0.0259, 0.7936, -2.4286, 0.7828, -0.0041, 0.4506, -0.8087) * l;
}
vec3 fromLab(vec3 c) {
  vec3 l = mat3(1.0, 1.0, 1.0, 0.3963, -0.1056, -0.0895, 0.2158, -0.0639, -1.2915) * c;
  l = mat3(4.0767, -1.2685, -0.0042, -3.3077, 2.6098, -0.7034, 0.2310, -0.3413, 1.7076) * (l * l * l);
  l = clamp(l, 0.0, 1.0);
  return mix(l * 12.92, 1.055 * pow(l, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, l));
}`;

/** Un grain fixe, de la taille d'un pixel d'écran. Il casse les bandes que laisse un dégradé très doux. De -0,5 à 0,5. */
export const GRAIN = /* glsl */ `
float speck(vec2 at) {
  vec3 p = fract(vec3(at.xyx) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z) - 0.5;
}`;
