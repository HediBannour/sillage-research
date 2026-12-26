"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type ReactNode } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export type FoilPattern = "brushed" | "rings" | "grid";

export interface HoloCardTiltProps extends Omit<ComponentProps<"div">, "children"> {
  /** Ce que porte la carte. */
  children: ReactNode;
  /**
   * Gravure du film : traits droits, cercles, ou trame. C'est elle qui oriente le reflet.
   * @default "brushed"
   */
  pattern?: FoilPattern;
  /**
   * Inclinaison maximale, en degrés.
   * @default 11
   */
  tilt?: number;
  /**
   * Force de l'irisation, de 0 à 1. À 0, il ne reste qu'un reflet blanc.
   * @default 0.6
   */
  iridescence?: number;
  className?: string;
}

const PATTERN: Record<FoilPattern, number> = { brushed: 0, rings: 1, grid: 2 };
const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uForce;
uniform vec3 uPointer;
uniform int uPattern;
uniform vec4 uInk;
out vec4 color;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// Une couleur du spectre, de 0 (violet) à 1 (rouge), sans jamais saturer un canal seul.
vec3 spectrum(float w) { return smoothstep(0.0, 1.0, 1.0 - abs(w - vec3(0.78, 0.50, 0.22)) * 2.4); }

void main() {
  vec2 q = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  // Sens de la gravure en ce point. Le reflet s'étale en travers, jamais le long.
  vec2 groove = vec2(1.0, 0.0);
  if (uPattern == 1) { vec2 r = q - vec2(uRes.x / min(uRes.x, uRes.y), -1.0) * 0.55; groove = normalize(vec2(-r.y, r.x) + 1e-4); }
  if (uPattern == 2) { vec2 cell = floor(gl_FragCoord.xy / (7.0 * uDpr)); groove = mod(cell.x + cell.y, 2.0) < 1.0 ? vec2(1.0, 0.0) : vec2(0.0, 1.0); }
  vec3 tangent = normalize(vec3(groove, 0.0));
  float scratch = uPattern == 0 ? hash(floor(gl_FragCoord.y / uDpr)) - 0.5 : 0.0;

  // La lumière suit le pointeur ; l'œil est au-dessus de la carte.
  vec3 light = normalize(vec3(uPointer.xy * 1.5 - q * 0.75, 1.15)), eye = normalize(vec3(-q * 0.42, 1.5));
  float along = dot(tangent, light) + dot(tangent, eye) + scratch * 0.05;
  float across = dot(vec2(-groove.y, groove.x), light.xy + eye.xy) + scratch * 0.10;
  float sheen = exp(-along * along * 9.0);
  // Réseau de diffraction : la couleur dépend du seul écart de chemin entre deux sillons.
  float order = abs(across) * 2.3;
  vec3 rainbow = spectrum(fract(order)) * smoothstep(0.12, 0.5, order) * exp(-order * 0.45);
  rainbow = mix(vec3(dot(rainbow, vec3(0.33))), rainbow, 0.55); // un film réel ne sature jamais
  float core = exp(-across * across * 26.0);
  vec3 c = vec3(core * 0.34 + sheen * 0.07) + mix(vec3(dot(rainbow, vec3(0.33))) * 0.35, rainbow, uForce) * sheen * 0.62;
  c *= 0.38 + 0.62 * uPointer.z;
  float alpha = clamp(max(max(c.r, c.g), c.b), 0.0, 1.0);
  color = vec4(min(c, vec3(1.0)), alpha);
}`;

/** Une carte qui s'incline, gravée d'un film à diffraction : le reflet glisse en travers de la gravure. */
export function HoloCardTilt({ children, pattern = "brushed", tilt = 11, iridescence = 0.6, className = "", ref, ...rest }: HoloCardTiltProps) {
  const card = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => stage.current as HTMLDivElement, []);

  useGlScene(film, {
    fragment: FRAGMENT,
    area: stage,
    colors: ["--sr-ink"],
    maxDpr: 1.5,
    draw: ({ gl, uniform, pointer, still }) => {
      // Au repos, un reflet discret reste posé : la matière se devine avant le geste.
      gl.uniform3f(uniform("uPointer"), still ? -0.25 : pointer.x, still ? 0.35 : pointer.y, still ? 0.55 : pointer.over);
      gl.uniform1i(uniform("uPattern"), PATTERN[pattern]);
      gl.uniform1f(uniform("uForce"), Math.max(0, Math.min(1, iridescence)));
      return false;
    },
  });

  useEffect(() => {
    const area = stage.current;
    const el = card.current;
    if (!area || !el) return;
    const set = (x: number, y: number) => {
      el.style.setProperty("--tilt-x", `${(-y * tilt).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${(x * tilt).toFixed(2)}deg`);
    };
    const move = (e: PointerEvent) => {
      const box = area.getBoundingClientRect();
      set(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
    };
    const leave = () => set(0, 0);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    return () => {
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, [tilt]);

  return (
    <div {...rest} ref={stage} className={`[:where(&)]:relative perspective-[900px] ${className}`}>
      <div
        ref={card}
        className="relative isolate h-full overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) transition-transform duration-300 ease-out [transform:rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))] motion-reduce:transform-none in-data-[motion=reduce]:transform-none"
      >
        <div ref={film} aria-hidden="true" className="absolute inset-0 -z-10" />
        {children}
      </div>
    </div>
  );
}
