"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";
import { GRAIN, OKLAB } from "@/lib/sillage/glsl";

export interface MeshGradientProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /** Trois lumières, puis le fond qui les reçoit. Toute couleur CSS convient, variable comprise. Par défaut : braise, ambre, glace, sur la page. */
  colors?: readonly [light: string, light: string, light: string, ground: string];
  /**
   * Étendue des lumières. 0,2 : trois foyers. 1 : elles couvrent tout.
   * @default 0.4
   */
  spread?: number;
  /**
   * Torsion : à 0, des ronds ; à 1, des nappes qui s'étirent.
   * @default 0.6
   */
  warp?: number;
  /**
   * Force du grain, de 0 à 1.
   * @default 0.35
   */
  grain?: number;
  /**
   * Vitesse de dérive. 0 l'arrête, et plus rien n'est calculé.
   * @default 1
   */
  speed?: number;
  className?: string;
}

const COLORS = ["var(--sr-ember)", "var(--sr-amber)", "var(--sr-ice)", "var(--sr-paper)"] as const;
const SLOTS = ["--mesh-1", "--mesh-2", "--mesh-3", "--mesh-ground"] as const;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uSpread, uWarp, uGrain, uSpeed;
uniform vec3 uPointer;
uniform vec4 uOne, uTwo, uThree, uGround;
out vec4 color;
${OKLAB}
${GRAIN}

float near(vec2 p, vec2 at, float size) {
  vec2 d = p - at;
  return exp(-dot(d, d) / (size * size));
}

void main() {
  float t = uTime * uSpeed * 0.16;
  // Unité : la racine de la surface. Un bandeau et une page reçoivent autant de lumière.
  vec2 half2 = 0.5 * uRes / sqrt(uRes.x * uRes.y);
  vec2 p = (gl_FragCoord.xy / uRes * 2.0 - 1.0) * half2;
  vec2 q = p;
  // Trois plis de plus en plus fins : la nappe s'étire sans jamais se répéter à l'œil.
  for (float i = 1.0; i < 4.0; i++) {
    q += uWarp * 0.24 / i * vec2(sin(q.y * 3.2 * i + t * (1.1 + 0.3 * i) + i * 1.7), cos(q.x * 2.9 * i - t * (0.9 + 0.2 * i) + i * 4.1));
  }
  vec2 lean = uPointer.xy * half2 * uPointer.z;
  float size = mix(0.16, 0.78, clamp(uSpread, 0.0, 1.0));
  float a = near(q, half2 * vec2(-0.62 + 0.2 * sin(t), 0.44 + 0.3 * cos(t * 1.3)) + lean * 0.3, size);
  float b = near(q, half2 * vec2(0.55 + 0.24 * cos(t * 0.8), 0.1 + 0.4 * sin(t * 1.1)) + lean * 0.5, size * 0.86);
  float c = near(q, half2 * vec2(0.05 + 0.5 * sin(t * 0.7 + 2.0), -0.72 + 0.2 * cos(t * 0.9)) + lean * 0.2, size * 0.94);

  float sum = a + b + c;
  vec3 light = (toLab(uOne.rgb) * a + toLab(uTwo.rgb) * b + toLab(uThree.rgb) * c) / max(sum, 1e-4);
  vec3 lab = mix(toLab(uGround.rgb), light, smoothstep(0.02, 1.35, sum));
  vec3 rgb = fromLab(lab);
  // Le grain est plus présent dans les demi-tons, comme sur un tirage : ni le noir ni le blanc n'en portent.
  float mid = 1.0 - abs(2.0 * clamp(lab.x, 0.0, 1.0) - 1.0);
  rgb += speck(floor(gl_FragCoord.xy / uDpr) + 0.5) * (0.012 + uGrain * 0.34 * (0.25 + 0.75 * mid));
  color = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`;

/** Trois lumières qui se fondent sur un fond et dérivent lentement, avec un grain de papier photo. */
export function MeshGradient({ colors = COLORS, spread = 0.4, warp = 0.6, grain = 0.35, speed = 1, className = "", style, ref, ...rest }: MeshGradientProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: [...SLOTS],
    draw: ({ gl, uniform, colors: [one, two, three, ground] }) => {
      gl.uniform1f(uniform("uSpread"), spread);
      gl.uniform1f(uniform("uWarp"), warp);
      gl.uniform1f(uniform("uGrain"), grain);
      gl.uniform1f(uniform("uSpeed"), speed);
      gl.uniform4fv(uniform("uOne"), one ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uTwo"), two ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uThree"), three ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uGround"), ground ?? [0, 0, 0, 1]);
      return speed !== 0;
    },
  });
  const inks = Object.fromEntries(SLOTS.map((slot, i) => [slot, colors[i]])) as CSSProperties;
  return (
    <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden bg-(--mesh-ground) ${className}`} style={{ ...inks, ...style }}>
      {!live && <span className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,var(--mesh-1),transparent_45%),radial-gradient(circle_at_78%_45%,var(--mesh-2),transparent_42%),radial-gradient(circle_at_50%_90%,var(--mesh-3),transparent_45%)]" />}
    </div>
  );
}
