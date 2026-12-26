/** gl-image: an image in a shader. Load it with the right to read its pixels, send it to the graphics card, crop it. */

export interface Loaded {
  image: HTMLImageElement;
  /** False if the other site refuses to let its pixels be read (CORS): the image can be shown, not used in a shader. */
  readable: boolean;
}

/** Loads and decodes an image. Refused with read access, it may still exist: it is requested again without. Returns `null` if it cannot be found. */
export async function loadImage(src: string): Promise<Loaded | null> {
  for (const readable of [true, false]) {
    const image = new Image();
    if (readable) image.crossOrigin = "anonymous";
    image.src = src;
    if (await image.decode().then(() => true, () => false)) return { image, readable };
  }
  return null;
}

/** Sends an image, or a canvas, to a texture unit. Without a source, a transparent texture. */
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

/** “cover” cropping: the visible share of the image on each axis, from 0 to 1. */
export function coverFit(image: HTMLImageElement | null, width: number, height: number): [number, number] {
  if (!image) return [1, 1];
  const ratio = width / height / (image.naturalWidth / image.naturalHeight);
  return ratio > 1 ? [1, 1 / ratio] : [ratio, 1];
}

/** To paste at the top of a shader: reading the cropped image, and its average over a cell of `cells` pixels. */
export const IMAGE_GLSL = /* glsl */ `
vec2 cover(vec2 uv, vec2 fit) { return (uv - 0.5) * fit + 0.5; }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec4 average(sampler2D image, vec2 uv, vec2 fit, vec2 frame, float cells) {
  vec2 texels = vec2(textureSize(image, 0)) * fit * cells / frame;
  return textureLod(image, cover(uv, fit), max(0.0, log2(max(texels.x, texels.y))));
}`;
