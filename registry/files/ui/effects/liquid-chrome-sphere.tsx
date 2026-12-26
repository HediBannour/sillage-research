"use client";

import { useImperativeHandle, useRef, type ComponentProps } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export type ChromeTone = "steel" | "ember" | "ice";

export interface LiquidChromeSphereProps extends Omit<ComponentProps<"div">, "aria-hidden" | "aria-label" | "children" | "role"> {
  /**
   * Ce que le métal a de liquide, de 0 (bille parfaite) à 1 (goutte agitée).
   * @default 0.55
   */
  fluidity?: number;
  /**
   * Poli du métal : à 0 les lampes se reflètent nettes, à 1 elles se diffusent.
   * @default 0.15
   */
  roughness?: number;
  /**
   * Couleur des deux lampes de côté. La bille, elle, reste du métal.
   * @default "steel"
   */
  tone?: ChromeTone;
  /**
   * Vitesse des vagues. 0 fige la forme.
   * @default 1
   */
  speed?: number;
  /** Décrit la scène aux lecteurs d'écran. Sans texte, elle est ignorée : c'est un décor. */
  label?: string;
  className?: string;
}

const LAMPS: Record<ChromeTone, [string, string]> = { steel: ["--sr-day", "--sr-ice"], ember: ["--sr-ember", "--sr-amber"], ice: ["--sr-depth-4", "--sr-ice"] };

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uFluid, uRough, uClock;
uniform vec3 uPointer;
uniform vec4 uLeft, uRight;
out vec4 color;

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Deux houles qui se tordent l'une dans l'autre, plus une bosse sous le pointeur : le métal est attiré par lui.
float swell(vec3 p) {
  vec3 q = p * 1.5;
  q += 0.9 * sin(q.yzx * 1.4 + uClock * vec3(0.9, 1.1, 0.7));
  q += 0.6 * sin(q.zxy * 2.1 - uClock * vec3(0.6, 0.5, 0.8));
  float w = sin(q.x + uClock) * sin(q.y * 1.1 - uClock * 0.7) + 0.55 * sin(q.z * 1.9 + uClock * 0.6);
  vec3 to = normalize(vec3(uPointer.xy * 1.15, 0.75));
  return w * 0.7 + uPointer.z * 1.4 * exp(-(1.0 - dot(normalize(p), to)) * 8.0);
}
float field(vec3 p) { return length(p) - 1.0 - uFluid * 0.15 * swell(p); }
vec3 normal(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * field(p + e.xyy) + e.yyx * field(p + e.yyx) + e.yxy * field(p + e.yxy) + e.xxx * field(p + e.xxx));
}

float strip(float h, float at, float half_, float soft) { return smoothstep(-soft, soft, half_ - abs(h - at)); }
// Le studio que reflète le métal : des bandes de lumière étagées, une ligne d'horizon, un sol noir.
// Des bandes, et non des panneaux : tordues par la surface, elles coulent comme du chrome au lieu de dessiner des fenêtres.
vec3 studio(vec3 d) {
  d.yz *= turn(uPointer.y * 0.35 * uPointer.z);
  d.xz *= turn(uPointer.x * 0.55 * uPointer.z + uClock * 0.05);
  float soft = mix(0.012, 0.32, uRough), h = d.y + 0.10 * sin(d.x * 2.2 + 0.6) + 0.05 * d.z;
  float light = 0.55 * exp(-max(h, 0.0) * 16.0) * smoothstep(-soft, soft, h);
  light += 1.35 * strip(h, 0.46, 0.10, soft) * smoothstep(1.0, -0.3, d.x);
  light += 0.55 * strip(h, 0.72, 0.022, soft);
  light += 0.05 * strip(h, 0.97, 0.10, soft * 2.0);
  light += 0.10 * strip(h, -0.42, 0.05, soft + 0.06) + 0.025 * smoothstep(-0.6, -1.0, h);
  vec3 c = vec3(0.97, 0.985, 1.0) * (light + 0.006);
  c += uRight.rgb * 1.5 * strip(atan(d.x, d.z), 1.15, 0.13, soft + 0.02) * smoothstep(0.62, 0.05, abs(d.y - 0.02));
  c += uLeft.rgb * 1.3 * strip(atan(d.x, d.z), -1.45, 0.10, soft + 0.02) * smoothstep(0.7, 0.05, abs(d.y + 0.1));
  return c;
}

void main() {
  float unit = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / unit;
  vec3 eye = vec3(0.0, 0.0, 4.4), ray = normalize(vec3(uv, -3.1));
  float pixel = 2.0 / unit / 3.1;
  // Hors de la sphère qui contient tout, il n'y a rien à calculer.
  float reach = 1.0 + uFluid * 0.42;
  float b = dot(eye, ray), h = b * b - dot(eye, eye) + reach * reach;
  if (h < 0.0) { color = vec4(0.0); return; }
  float t = -b - sqrt(h), end = -b + sqrt(h);
  float gap = 1e3, best = t;
  for (int i = 0; i < 56; i++) {
    float d = field(eye + ray * t);
    float seen = d / (pixel * t);
    if (seen < gap) { gap = seen; best = t; }
    if (seen < 0.35 || t > end) break;
    t += d * 0.66;
  }
  float alpha = 1.0 - smoothstep(0.35, 1.6, gap);
  if (alpha <= 0.0) { color = vec4(0.0); return; }
  vec3 p = eye + ray * best, n = normal(p);
  float facing = clamp(dot(n, -ray), 0.0, 1.0);
  vec3 bounce = reflect(ray, n);
  vec3 c = studio(bounce);
  // Dans un creux, le métal se reflète lui-même : la lumière s'y perd.
  float open = clamp(field(p + bounce * 0.3) / 0.3 + 0.35, 0.0, 1.0);
  c *= mix(0.35, 1.0, open) * mix(vec3(0.80, 0.82, 0.86), vec3(1.0), pow(1.0 - facing, 4.0));
  c = pow(c / (1.0 + c * 0.55), vec3(1.0 / 2.2));
  color = vec4(c * alpha, alpha);
}`;

/** Une bille de chrome liquide, éclairée comme en studio. Elle se déforme vers le pointeur. */
export function LiquidChromeSphere({ fluidity = 0.55, roughness = 0.15, tone = "steel", speed = 1, label, className = "", ref, style, ...rest }: LiquidChromeSphereProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const clock = useRef(0);
  const [left, right] = LAMPS[tone];
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--lamp-left", "--lamp-right"],
    maxDpr: 1.5,
    draw: ({ gl, uniform, colors, delta, time, still }) => {
      clock.current += delta * speed * 0.8;
      gl.uniform1f(uniform("uClock"), still ? time : clock.current + 3);
      gl.uniform1f(uniform("uFluid"), Math.max(0, Math.min(1, fluidity)));
      gl.uniform1f(uniform("uRough"), Math.max(0, Math.min(1, roughness)));
      gl.uniform4fv(uniform("uLeft"), colors[0] ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uRight"), colors[1] ?? [1, 1, 1, 1]);
      return speed > 0;
    },
  });
  return (
    <div {...rest}
      ref={host}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`[:where(&)]:relative ${className}`}
      style={{ ["--lamp-left" as string]: `var(${left})`, ["--lamp-right" as string]: `var(${right})`, ...style }}
    >
      {!live && <span className="absolute inset-1/5 mask-[radial-gradient(circle_closest-side,#000_99%,transparent)] bg-[linear-gradient(170deg,var(--sr-ink)_12%,var(--sr-edge)_30%,var(--sr-paper)_52%,var(--sr-edge)_54%,var(--sr-card)_78%)]" />}
    </div>
  );
}
