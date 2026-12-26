"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { concerns, inertZone } from "@/lib/sillage/inert-zone";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";

export type MetalBrush = "turned" | "straight";
export type MetalTone = "steel" | "graphite" | "brass" | "blued";

export interface BrushedMetalProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Sens du brossage : `turned` tourne autour du centre, comme un bouton d'ampli ; `straight` file à l'horizontale.
   * @default "turned"
   */
  brush?: MetalBrush;
  /**
   * Métal.
   * @default "steel"
   */
  tone?: MetalTone;
  /**
   * Poli, de 0 (mat, reflet large) à 1 (reflet étroit et franc).
   * @default 0.5
   */
  polish?: number;
  /**
   * Profondeur des rayures, de 0 à 1.
   * @default 0.5
   */
  grain?: number;
  /** Contenu gravé sur la pièce. */
  children?: ReactNode;
  /** Taille et arrondi : la matière remplit l'élément et en épouse les coins. */
  className?: string;
}

/** Ombre, puis lumière. */
const METALS: Record<MetalTone, [string, string]> = {
  steel: ["--sr-edge", "--sr-ink"],
  graphite: ["--sr-lift", "--sr-ink-2"],
  brass: ["--sr-amber", "--sr-day"],
  blued: ["--sr-depth-3", "--sr-ice"],
};

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes, uLight;
uniform float uDpr, uTurned, uPolish, uGrain;
uniform vec4 uShade, uShine;
out vec4 color;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float streak(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
}

void main() {
  float unit = 0.5 * min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / unit;
  float r = length(p);

  // Une rayure garde sa teinte sur toute sa longueur. Trois finesses, mesurées en pixels d'écran.
  float lane = mix(gl_FragCoord.y, r * unit, uTurned) / uDpr;
  float turn = mix(gl_FragCoord.x / uDpr / 260.0, atan(p.y, p.x) * 0.7, uTurned);
  float lines = streak(lane * 0.9 + 17.0) * 0.5 + streak(lane * 0.31 + 5.0 + turn * 0.4) * 0.3 + streak(lane * 2.3) * 0.2 - 0.5;

  // Reflet anisotrope (Kajiya) : la lumière s'étale en travers des rayures, jamais le long.
  vec2 along = mix(vec2(1.0, 0.0), vec2(-p.y, p.x) / max(r, 1e-3), uTurned);
  along = normalize(along + vec2(-along.y, along.x) * lines * uGrain * 0.22);
  // Pile au-dessus d'une pièce tournée, une lampe l'éclairerait à plat : celle-ci garde toujours un peu de biais.
  float far = length(uLight);
  vec2 lamp = far > 1e-4 ? uLight * max(far, 0.45 * uTurned) / far : vec2(0.45 * uTurned, 0.0);
  vec3 toLight = normalize(vec3(lamp * 1.5 - p * mix(0.55, 0.12, uTurned), 0.62));
  vec3 mid = normalize(toLight + vec3(-p * 0.22, 1.35));
  float dotted = dot(vec3(along, 0.0), mid);
  float sheen = sqrt(max(1.0 - dotted * dotted, 0.0));
  float tight = mix(18.0, 150.0, uPolish * uPolish) * mix(2.6, 1.0, uTurned);
  float glint = pow(sheen, tight);
  float wide = pow(sheen, tight * 0.16);

  float tone = 0.07 + 0.26 * wide + 0.74 * glint;
  tone *= 1.0 + lines * uGrain * (0.5 + 0.7 * glint);
  // Le centre d'une pièce tournée a son téton, le bord sa retombée.
  tone *= mix(1.0, smoothstep(0.0, 0.035, r) * 0.6 + 0.4, uTurned);
  vec3 lit = mix(uShade.rgb * tone * 1.9, uShine.rgb, clamp(tone * tone * 1.15, 0.0, 1.0));
  color = vec4(clamp(lit, 0.0, 1.0), 1.0);
}`;

/** Métal brossé : le reflet tourne avec le pointeur, en travers des rayures. */
export function BrushedMetal({ brush = "turned", tone = "steel", polish = 0.5, grain = 0.5, children, className = "", ref, style, ...rest }: BrushedMetalProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const surface = useRef<Surface | null>(null);
  const settings = useRef({ brush, polish, grain });
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  const [shade, shine] = METALS[tone];

  useEffect(() => {
    settings.current = { brush, polish, grain };
    surface.current?.invalidate();
  }, [brush, polish, grain]);

  useEffect(() => {
    const el = host.current;
    if (reduced || !el) return;
    // À l'arrivée, la lumière vient se poser ; ensuite, elle n'obéit qu'au pointeur.
    const light = { x: -1.6, y: 0.2 };
    const aim = { x: -0.42, y: 0.55 };
    let turned = settings.current.brush === "turned" ? 1 : 0;
    const move = (event: PointerEvent) => {
      // Un geste joué dans une autre zone inerte n'est pas celui de la personne.
      if (inertZone(event.target) && !concerns(event, el)) return;
      const box = el.getBoundingClientRect();
      const reach = Math.max(box.width, box.height, 240);
      aim.x = Math.max(-1.4, Math.min(1.4, ((event.clientX - box.left - box.width / 2) / reach) * 1.8));
      aim.y = Math.max(-1.4, Math.min(1.4, (-(event.clientY - box.top - box.height / 2) / reach) * 1.8));
      surface.current?.invalidate();
    };
    const handle = mountGlSurface(el, {
      fragment: FRAGMENT,
      colors: ["--metal-shade", "--metal-shine"],
      onLive: setLive,
      draw: ({ gl, width, height, dpr, delta, colors, uniform }) => {
        const now = settings.current;
        const ease = 1 - Math.exp(-delta * 5.5);
        light.x += (aim.x - light.x) * ease;
        light.y += (aim.y - light.y) * ease;
        turned = now.brush === "turned" ? 1 : 0;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uDpr"), dpr);
        gl.uniform2f(uniform("uLight"), light.x, light.y);
        gl.uniform1f(uniform("uTurned"), turned);
        gl.uniform1f(uniform("uPolish"), Math.max(0, Math.min(1, now.polish)));
        gl.uniform1f(uniform("uGrain"), Math.max(0, Math.min(1, now.grain)));
        gl.uniform4fv(uniform("uShade"), colors[0] ?? [0.4, 0.4, 0.4, 1]);
        gl.uniform4fv(uniform("uShine"), colors[1] ?? [1, 1, 1, 1]);
        return Math.abs(aim.x - light.x) + Math.abs(aim.y - light.y) > 0.002;
      },
    });
    surface.current = handle;
    // La pièce répond avant d'être touchée : le pointeur est une lampe, pas un clic.
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      handle?.destroy();
      surface.current = null;
      setLive(false);
    };
  }, [reduced]);

  const still =
    brush === "turned"
      ? "conic-gradient(from 20deg, var(--metal-shade), var(--metal-shine) 8%, var(--metal-shade) 20%, var(--metal-shade) 42%, var(--metal-shine) 58%, var(--metal-shade) 70%)"
      : "linear-gradient(100deg, var(--metal-shade), var(--metal-shine) 45%, var(--metal-shade) 80%)";
  return (
    <div {...rest}
      ref={host}
      className={`[:where(&)]:relative isolate flex overflow-hidden ${className}`}
      style={{ ["--metal-shade" as string]: `var(${shade})`, ["--metal-shine" as string]: `var(${shine})`, background: live ? undefined : still, ...style }}
    >
      {children && <div className="relative z-10 min-w-0 flex-1">{children}</div>}
    </div>
  );
}
