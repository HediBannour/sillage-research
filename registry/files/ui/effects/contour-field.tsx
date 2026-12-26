"use client";

import { useImperativeHandle, useRef, type ComponentProps } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export interface ContourFieldProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /**
   * Nombre de courbes entre un creux et un sommet.
   * @default 14
   */
  levels?: number;
  /**
   * Resserrement du relief : 1 pour quelques grandes collines, 4 pour un massif.
   * @default 1.7
   */
  scale?: number;
  /**
   * Vitesse à laquelle le terrain se déforme. 0 l'arrête.
   * @default 1
   */
  drift?: number;
  /**
   * Hauteur de la colline que le pointeur soulève. Négative, il creuse. 0 : il ne fait rien.
   * @default 0.6
   */
  rise?: number;
  className?: string;
}

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uLevels, uScale, uDrift, uRise;
uniform vec3 uPointer;
uniform vec4 uInk;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
/** La pente à un coin de la grille. Elle tourne sur elle-même : le terrain respire, il ne défile pas. */
vec2 slope(vec2 cell, float t) {
  float h = hash(cell);
  float a = 6.28318 * h + t * (0.7 + 0.6 * fract(h * 57.0));
  return vec2(cos(a), sin(a));
}
float ground(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(slope(i, t), f);
  float b = dot(slope(i + vec2(1, 0), t), f - vec2(1, 0));
  float c = dot(slope(i + vec2(0, 1), t), f - vec2(0, 1));
  float d = dot(slope(i + vec2(1, 1), t), f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  float unit = min(uRes.x, uRes.y);
  vec2 p = (2.0 * gl_FragCoord.xy - uRes) / unit;
  float t = uTime * uDrift * 0.22;
  vec2 q = p * uScale * 0.8 + vec2(3.7, 1.9);
  // Une grande ondulation déplace les collines avant de les dessiner : leurs bords s'étirent comme sur une vraie carte.
  q += 0.55 * vec2(ground(q * 0.55 + 11.0, t), ground(q * 0.55 + 31.0, t));
  float height = ground(q, t) + 0.34 * ground(q * 2.1 + 5.2, t * 1.4) + 0.12 * ground(q * 4.3 + 9.1, t * 1.8);
  vec2 away = p - uPointer.xy * uRes / unit;
  height += uRise * uPointer.z * exp(-dot(away, away) * 6.0);

  float row = height * uLevels;
  float steep = length(vec2(dFdx(row), dFdy(row)));
  // Distance à la courbe la plus proche, en pixels : le trait garde la même épaisseur sur une pente douce et sur une falaise.
  float d = abs(fract(row + 0.5) - 0.5) / max(steep, 1e-5);
  // Une courbe sur cinq est la maîtresse, plus épaisse, comme sur une carte de randonnée.
  float main5 = 1.0 - step(0.5, mod(floor(row + 0.5), 5.0));
  float wide = mix(0.45, 0.9, main5) * uDpr;
  float line = 1.0 - smoothstep(wide - 0.5, wide + 0.8, d);
  // Un sommet tout plat n'a pas de courbe : il ferait une tache. Trop serrées, elles deviennent un gris.
  line *= smoothstep(0.004, 0.013, steep * uDpr);
  line = mix(line, 0.45, smoothstep(0.3, 0.55, steep));
  float high = clamp(0.5 + height * 0.75, 0.0, 1.0);
  float alpha = clamp(line * (0.14 + 0.52 * high * high + 0.24 * main5), 0.0, 1.0);
  color = vec4(uInk.rgb * alpha, alpha);
}`;

/** Les courbes de niveau d'un terrain qui respire. Le pointeur y soulève une colline. */
export function ContourField({ levels = 14, scale = 1.7, drift = 1, rise = 0.6, className = "", ref, ...rest }: ContourFieldProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--sr-ink"],
    draw: ({ gl, uniform, colors }) => {
      gl.uniform1f(uniform("uLevels"), Math.max(2, levels));
      gl.uniform1f(uniform("uScale"), Math.max(0.2, scale));
      gl.uniform1f(uniform("uDrift"), drift);
      gl.uniform1f(uniform("uRise"), rise);
      gl.uniform4fv(uniform("uInk"), colors[0] ?? [1, 1, 1, 1]);
      return drift !== 0;
    },
  });
  return (
    <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden ${className}`}>
      {!live && <span className="absolute inset-0 bg-[repeating-radial-gradient(circle_at_34%_42%,var(--sr-rule)_0_1px,transparent_1px_26px)]" />}
    </div>
  );
}
