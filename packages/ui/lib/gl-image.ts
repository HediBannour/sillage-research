/** gl-image : une image dans un shader. La charger avec le droit de lire ses pixels, l'envoyer à la carte graphique, la recadrer. */

export interface Loaded {
  image: HTMLImageElement;
  /** Faux si l'autre site refuse la lecture de ses pixels (CORS) : on peut montrer l'image, pas s'en servir dans un shader. */
  readable: boolean;
}

/** Charge et décode une image. Refusée avec droit de lecture, elle existe peut-être quand même : on la redemande sans. Rend `null` si elle est introuvable. */
export async function loadImage(src: string): Promise<Loaded | null> {
  for (const readable of [true, false]) {
    const image = new Image();
    if (readable) image.crossOrigin = "anonymous";
    image.src = src;
    if (await image.decode().then(() => true, () => false)) return { image, readable };
  }
  return null;
}

/** Envoie une image, ou un canvas, sur une unité de texture. Sans source, une texture transparente. */
export function uploadImage(gl: WebGL2RenderingContext, unit: number, source: TexImageSource | null): WebGLTexture | null {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/** Recadrage « cover » : la part visible de l'image sur chaque axe, de 0 à 1. */
export function coverFit(image: HTMLImageElement | null, width: number, height: number): [number, number] {
  if (!image) return [1, 1];
  const ratio = width / height / (image.naturalWidth / image.naturalHeight);
  return ratio > 1 ? [1, 1 / ratio] : [ratio, 1];
}

/** À coller en tête d'un shader : lire l'image recadrée, et sa moyenne sur une case de `cells` pixels. */
export const IMAGE_GLSL = /* glsl */ `
vec2 cover(vec2 uv, vec2 fit) { return (uv - 0.5) * fit + 0.5; }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec4 average(sampler2D image, vec2 uv, vec2 fit, vec2 frame, float cells) {
  vec2 texels = vec2(textureSize(image, 0)) * fit * cells / frame;
  return textureLod(image, cover(uv, fit), max(0.0, log2(max(texels.x, texels.y))));
}`;
