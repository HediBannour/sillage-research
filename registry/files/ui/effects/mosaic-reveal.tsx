"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface } from "@/lib/sillage/canvas-surface";
import { coverFit, IMAGE_GLSL, loadImage, uploadImage } from "@/lib/sillage/gl-image";

export type MosaicOrder = "luma" | "sweep" | "center" | "scatter";

export interface MosaicRevealProps extends Omit<ComponentProps<"div">, "aria-busy" | "children"> {
  /**
   * Image à montrer. Quand l'adresse change, l'ancienne se recompose en la nouvelle.
   * Venue d'un autre site qui n'autorise pas la lecture de ses pixels (CORS), elle s'affiche sans les carreaux.
   */
  src: string;
  /** Description de l'image. Vide si elle est purement décorative. */
  alt: string;
  /**
   * Ordre de résolution : zones sombres d'abord, balayage, depuis le centre, ou dispersé.
   * @default "luma"
   */
  order?: MosaicOrder;
  /**
   * Taille des plus gros carreaux, en pixels. Chacun se divise ensuite jusqu'à la netteté.
   * @default 44
   */
  tile?: number;
  /**
   * Durée totale, en millisecondes.
   * @default 1100
   */
  duration?: number;
  /** Appelé quand la nouvelle image est entièrement nette. */
  onRevealed?: () => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { failed: "Image indisponible" };

const ORDER: Record<MosaicOrder, number> = { luma: 0, sweep: 1, center: 2, scatter: 3 };

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uFrom, uTo;
uniform vec2 uRes, uFromFit, uToFit;
uniform float uTile, uProgress, uHasFrom;
uniform int uOrder;
out vec4 color;
${IMAGE_GLSL}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(p / uTile);
  vec2 mid = (cell + 0.5) * uTile / uRes;

  float rank;
  // Relatif à la moyenne de l'image : une photo claire ne fait pas attendre tout le monde.
  if (uOrder == 0) rank = 0.5 + 1.5 * (luma(average(uTo, mid, uToFit, uRes, uTile).rgb) - luma(textureLod(uTo, vec2(0.5), 20.0).rgb));
  else if (uOrder == 1) rank = mid.x;
  else if (uOrder == 2) rank = length((mid - 0.5) * uRes) / (0.5 * length(uRes));
  else rank = hash(cell);
  rank = clamp(rank * 0.86 + hash(cell + 7.0) * 0.14, 0.0, 1.0);

  const float spread = 0.42; // part de la durée pendant laquelle un carreau se résout
  float t = clamp((uProgress - rank * (1.0 - spread)) / spread, 0.0, 1.0);
  vec4 before = texture(uFrom, cover(p / uRes, uFromFit)) * uHasFrom;
  if (t <= 0.0) { color = before; return; }

  // Le carreau se divise : 1, 2, 4, 8 parts par côté, puis l'image nette.
  float depth = floor(t * 5.0);
  float size = uTile / exp2(depth);
  vec2 sub = (floor(p / size) + 0.5) * size / uRes;
  vec4 after = depth >= 4.0 ? texture(uTo, cover(p / uRes, uToFit)) : average(uTo, sub, uToFit, uRes, size);
  color = mix(before, vec4(after.rgb, 1.0), smoothstep(0.0, 0.16, t));
}`;

/**
 * Transition d'image : la nouvelle apparaît en carreaux qui se divisent jusqu'à la netteté.
 * Le canvas n'existe que pendant la transition ; au repos, il ne reste qu'une balise `img`.
 */
export function MosaicReveal({
  src,
  alt,
  order = "luma",
  tile = 44,
  duration = 1100,
  onRevealed,
  labels,
  className = "",
  ref,
  ...rest
}: MosaicRevealProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const image = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion(host);
  const [shown, setShown] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  /** Dernière image chargée sans droit de lecture : la carte graphique refuserait ses pixels. */
  const [closed, setClosed] = useState<string | null>(null);
  const options = useRef({ order, tile, duration, onRevealed });

  useEffect(() => {
    options.current = { order, tile, duration, onRevealed };
  }, [order, tile, duration, onRevealed]);

  useEffect(() => {
    if (src === shown) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    void loadImage(src).then((loaded) => {
      const el = host.current;
      if (cancelled || !el) return;
      if (!loaded) return setFailed(src);
      const { image: next, readable } = loaded;
      if (!readable) setClosed(src);
      const finish = () => {
        setFailed(null);
        setShown(src);
        options.current.onRevealed?.();
      };
      const previous = shown && shown !== closed ? image.current : null;
      const { order, tile, duration } = options.current;
      let elapsed = 0;
      // Sans droit de lecture, l'image s'affiche d'un coup.
      const surface = reduced || !readable
        ? null
        : mountGlSurface(el, {
            fragment: FRAGMENT,
            onLive: (live) => !live && finish(),
            setup: (gl) => {
              const textures = [uploadImage(gl, 0, previous), uploadImage(gl, 1, next)];
              return () => textures.forEach((texture) => gl.deleteTexture(texture));
            },
            draw: ({ gl, width, height, dpr, delta, uniform }) => {
              elapsed += delta * 1000;
              gl.uniform1i(uniform("uFrom"), 0);
              gl.uniform1i(uniform("uTo"), 1);
              gl.uniform1i(uniform("uOrder"), ORDER[order]);
              gl.uniform2f(uniform("uRes"), width, height);
              gl.uniform2f(uniform("uFromFit"), ...coverFit(previous, width, height));
              gl.uniform2f(uniform("uToFit"), ...coverFit(next, width, height));
              gl.uniform1f(uniform("uTile"), tile * dpr);
              gl.uniform1f(uniform("uHasFrom"), previous ? 1 : 0);
              gl.uniform1f(uniform("uProgress"), Math.min(1, elapsed / duration));
              if (elapsed >= duration) finish();
              return elapsed < duration;
            },
          });
      if (surface) stop = surface.destroy;
      else finish();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [src, shown, closed, reduced]);

  const broken = failed === src;
  return (
    <div {...rest} ref={host} className={`[:where(&)]:relative overflow-hidden bg-(--sr-card) ${className}`} aria-busy={src !== shown && !broken}>
      {shown && (
        <img
          key={reduced || shown === closed ? shown : "image"}
          ref={image}
          src={shown}
          alt={alt}
          decoding="sync"
          crossOrigin={shown === closed ? undefined : "anonymous"}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {broken && (
        <p role="alert" className="absolute inset-x-0 bottom-0 bg-(--sr-surface) px-3 py-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
          {labels?.failed ?? LABELS.failed}
        </p>
      )}
    </div>
  );
}
