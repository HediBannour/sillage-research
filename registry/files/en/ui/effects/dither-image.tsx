"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Rgba, type Surface } from "@/lib/sillage/canvas-surface";
import { coverFit, IMAGE_GLSL, loadImage, uploadImage } from "@/lib/sillage/gl-image";

export type DitherLook = "dot" | "grain" | "line" | "glyph";

export interface DitherImageProps extends Omit<ComponentProps<"div">, "children"> {
  /** Image to print. If it comes from another site that does not allow its pixels to be read (CORS), it shows as it is. */
  src: string;
  /** Description of the image. Empty if it is purely decorative. */
  alt: string;
  /**
   * How to print: newspaper dots, square grain, engraved lines, or characters.
   * @default "dot"
   */
  look?: DitherLook;
  /**
   * Size of a cell, in pixels.
   * @default 6
   */
  cell?: number;
  /**
   * Contrast applied before printing. 1 keeps the contrast of the image.
   * @default 1.2
   */
  contrast?: number;
  /**
   * Radius of the lens under the pointer, in pixels: the image gets its colors back there. 0 removes it.
   * @default 96
   */
  lens?: number;
  /**
   * Gives the whole image back as it is, grain by grain: when a card is hovered, when a link has focus.
   * @default false
   */
  clear?: boolean;
  className?: string;
}

const LOOK: Record<DitherLook, number> = { dot: 0, grain: 1, line: 2, glyph: 3 };
/** The characters, in any order: they are sorted by the ink the font really puts into them. */
const SIGNS = [..." .,:;-~+=*?%#&$@8WMEFLtij|"];
/** Height of a character in the sheet, and its width relative to it. */
const TALL = 64;
const SLIM = 0.6;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uImage, uSigns;
uniform vec2 uRes, uFit, uAt;
uniform float uDpr, uCell, uContrast, uLens, uClear, uCount, uBright;
uniform int uLook;
uniform vec4 uInk;
out vec4 color;
${IMAGE_GLSL}
// Bayer matrix: 64 thresholds arranged so that two neighbors are always far apart.
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer8(vec2 a) { return bayer2(a * 0.25) * 0.0625 + bayer2(a * 0.5) * 0.25 + bayer2(a); }

/** Share of ink wanted at this point: light on a dark page, dark on a light page. */
float inkAt(vec2 p, float cells) {
  float light = luma(average(uImage, p / uRes, uFit, uRes, cells).rgb);
  // Exposed from its average: a photo taken at night keeps its midtones, as in a darkroom print.
  float middle = mix(0.5, luma(textureLod(uImage, vec2(0.5), 20.0).rgb), 0.5);
  light = clamp((light - middle) * uContrast + 0.5, 0.0, 1.0);
  // The eye sees half-covered paper as a gray much lighter than half.
  light = pow(light, 1.8);
  return uBright > 0.5 ? light : 1.0 - light;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float on;
  if (uLook == 0) {
    // The printers' screen, turned by 45 degrees: the eye follows its rows less. The dot grows, touches its neighbors, then leaves a hole.
    vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / uCell * 6.28318;
    float screen = 0.5 + 0.25 * (cos(q.x) + cos(q.y));
    float edge = 0.5 * fwidth(screen) + 1e-4;
    float ink = inkAt(p, uCell * 0.7);
    on = smoothstep(1.0 - ink - edge, 1.0 - ink + edge, screen) * step(0.012, ink);
  } else if (uLook == 1) {
    float side = max(1.0, floor(uCell * 0.5));
    vec2 block = floor(p / side);
    on = step(bayer8(block) + 0.008, inkAt((block + 0.5) * side, side));
  } else if (uLook == 2) {
    // The line rises where the image is light: that is what gives an engraving its relief.
    float ink = inkAt(p, uCell * 0.8);
    float row = p.y / uCell + ink * 1.1;
    float away = abs(fract(row) - 0.5) * 2.0;
    float edge = fwidth(row) * 1.4 + 1e-4;
    on = (1.0 - smoothstep(ink * 0.94 - edge, ink * 0.94 + edge, away)) * smoothstep(0.01, 0.05, ink);
  } else {
    vec2 size = vec2(uCell * ${SLIM.toFixed(1)}, uCell);
    vec2 block = floor(p / size);
    float ink = inkAt((block + 0.5) * size, uCell * 0.8);
    vec2 inside = fract(p / size);
    float rank = floor(ink * (uCount - 1.0) + 0.5);
    vec2 step1 = vec2(float(textureSize(uSigns, 0).x) / uCount, float(textureSize(uSigns, 0).y)) / size;
    on = textureLod(uSigns, vec2((rank + inside.x) / uCount, inside.y), max(0.0, log2(step1.y) - 0.4)).a;
  }
  // The lens and the fully revealed image go through the same grain: the edge crumbles, it does not cut.
  float grain = bayer8(p / max(1.0, floor(1.5 * uDpr))) + 0.008;
  float seen = uLens > 0.5 ? 1.0 - smoothstep(uLens * 0.72, uLens, distance(p, uAt)) : 0.0;
  float shown = step(grain, max(seen, uClear));
  vec4 plain = texture(uImage, cover(p / uRes, uFit));
  color = mix(vec4(uInk.rgb, 1.0) * on, vec4(plain.rgb, 1.0), shown);
}`;

/** A row of characters, from the emptiest to the fullest, in the page's code font. */
function signSheet(host: HTMLElement): HTMLCanvasElement {
  const wide = Math.round(TALL * SLIM);
  const sheet = document.createElement("canvas");
  sheet.width = wide * SIGNS.length;
  sheet.height = TALL;
  const context = sheet.getContext("2d", { willReadFrequently: true });
  if (!context) return sheet;
  context.font = `600 ${TALL * 0.86}px ${getComputedStyle(host).getPropertyValue("--sr-font-code") || "monospace"}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const inks = SIGNS.map((sign) => {
    context.clearRect(0, 0, wide, TALL);
    context.fillText(sign, wide / 2, TALL / 2);
    const { data } = context.getImageData(0, 0, wide, TALL);
    let ink = 0;
    for (let i = 3; i < data.length; i += 4) ink += data[i] ?? 0;
    return { sign, ink };
  }).sort((a, b) => a.ink - b.ink);
  context.clearRect(0, 0, sheet.width, TALL);
  inks.forEach(({ sign }, i) => context.fillText(sign, (i + 0.5) * wide, TALL / 2));
  return sheet;
}

const brightness = ([r, g, b]: Rgba) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** An image printed with the ink of the page: dots, grain, lines or characters. The lens gives it its colors back. */
export function DitherImage({ src, alt, look = "dot", cell = 6, contrast = 1.2, lens = 96, clear = false, className = "", ref, ...rest }: DitherImageProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const reduced = useReducedMotion(host);
  const [live, setLive] = useState(false);
  const options = useRef({ look, cell, contrast, lens, clear });
  const surface = useRef<Surface | null>(null);

  useEffect(() => {
    options.current = { look, cell, contrast, lens, clear };
    surface.current?.invalidate();
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let gone = false;
    let handle: Surface | null = null;
    const glass = { x: 0, y: 0, tx: 0, ty: 0, size: 0, over: false };
    // The canvas starts with the photo as it is, then prints it: nothing flickers when they swap.
    let bare = 1;

    void loadImage(src).then((loaded) => {
      if (gone || !loaded?.readable) return;
      const { image } = loaded;
      handle = mountGlSurface(el, {
        fragment: FRAGMENT,
        colors: ["--sr-ink", "--sr-paper"],
        onLive: setLive,
        setup: (gl) => {
          const textures = [uploadImage(gl, 0, image), uploadImage(gl, 1, signSheet(el))];
          return () => textures.forEach((texture) => gl.deleteTexture(texture));
        },
        draw: ({ gl, width, height, dpr, delta, colors, uniform }) => {
          const now = options.current;
          const ink = colors[0] ?? [1, 1, 1, 1];
          const ease = (rate: number) => (reduced ? 1 : 1 - Math.exp(-delta * rate));
          glass.x += (glass.tx - glass.x) * ease(18);
          glass.y += (glass.ty - glass.y) * ease(18);
          const size = glass.over ? now.lens : 0;
          glass.size += (size - glass.size) * ease(11);
          bare += ((now.clear ? 1 : 0) - bare) * ease(7);
          const moving = Math.hypot(glass.tx - glass.x, glass.ty - glass.y) > 0.2 || Math.abs(size - glass.size) > 0.3 || Math.abs((now.clear ? 1 : 0) - bare) > 0.004;
          if (!moving) [glass.size, bare] = [size, now.clear ? 1 : 0];
          gl.uniform1i(uniform("uImage"), 0);
          gl.uniform1i(uniform("uSigns"), 1);
          gl.uniform1i(uniform("uLook"), LOOK[now.look]);
          gl.uniform2f(uniform("uRes"), width, height);
          gl.uniform2f(uniform("uFit"), ...coverFit(image, width, height));
          gl.uniform2f(uniform("uAt"), glass.x * dpr, glass.y * dpr);
          gl.uniform1f(uniform("uDpr"), dpr);
          gl.uniform1f(uniform("uCell"), Math.max(2, now.cell) * dpr);
          gl.uniform1f(uniform("uContrast"), now.contrast);
          gl.uniform1f(uniform("uLens"), glass.size * dpr);
          gl.uniform1f(uniform("uClear"), bare);
          gl.uniform1f(uniform("uCount"), SIGNS.length);
          gl.uniform1f(uniform("uBright"), brightness(ink) > brightness(colors[1] ?? [0, 0, 0, 1]) ? 1 : 0);
          gl.uniform4fv(uniform("uInk"), ink);
          return moving;
        },
      });
      surface.current = handle;
    });

    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      // An ancestor scaled up or down would throw off the aim.
      const scale = box.width / (el.offsetWidth || 1) || 1;
      [glass.tx, glass.ty] = [(e.clientX - box.left) / scale, (e.clientY - box.top) / scale];
      // The lens opens under the pointer, it does not travel in from the other end of the image.
      if (glass.size < 1) [glass.x, glass.y] = [glass.tx, glass.ty];
      glass.over = true;
      handle?.invalidate();
    };
    const leave = () => {
      glass.over = false;
      handle?.invalidate();
    };
    // A mouse that releases still hovers; a lifted finger is no longer there.
    const lift = (e: PointerEvent) => e.pointerType !== "mouse" && leave();
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("pointerup", lift);
    return () => {
      gone = true;
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("pointerup", lift);
      handle?.destroy();
      surface.current = null;
      setLive(false);
    };
  }, [src, reduced]);

  return (
    <div {...rest} ref={host} className={`[:where(&)]:relative overflow-hidden ${className}`}>
      {/* The real image stays under the print: it carries the description, and a right click saves it. */}
      <img src={src} alt={alt} draggable={false} className={`absolute inset-0 size-full object-cover ${live ? "opacity-0" : ""}`} />
    </div>
  );
}
