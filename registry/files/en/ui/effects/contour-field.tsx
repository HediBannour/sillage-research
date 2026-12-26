"use client";

import { useImperativeHandle, useRef, type ComponentProps } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export interface ContourFieldProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /**
   * Number of contour lines between a hollow and a summit.
   * @default 14
   */
  levels?: number;
  /**
   * How tight the relief is: 1 for a few large hills, 4 for a whole range.
   * @default 1.7
   */
  scale?: number;
  /**
   * How fast the terrain changes shape. 0 stops it.
   * @default 1
   */
  drift?: number;
  /**
   * Height of the hill the pointer raises. Negative, it digs. 0: it does nothing.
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
/** The slope at one corner of the grid. It turns on itself: the terrain breathes, it does not scroll. */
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
  // One large ripple moves the hills before they are drawn: their edges stretch as on a real map.
  q += 0.55 * vec2(ground(q * 0.55 + 11.0, t), ground(q * 0.55 + 31.0, t));
  float height = ground(q, t) + 0.34 * ground(q * 2.1 + 5.2, t * 1.4) + 0.12 * ground(q * 4.3 + 9.1, t * 1.8);
  vec2 away = p - uPointer.xy * uRes / unit;
  height += uRise * uPointer.z * exp(-dot(away, away) * 6.0);

  float row = height * uLevels;
  float steep = length(vec2(dFdx(row), dFdy(row)));
  // Distance to the nearest contour line, in pixels: the stroke keeps the same thickness on a gentle slope and on a cliff.
  float d = abs(fract(row + 0.5) - 0.5) / max(steep, 1e-5);
  // One line in five is the index contour, thicker, as on a hiking map.
  float main5 = 1.0 - step(0.5, mod(floor(row + 0.5), 5.0));
  float wide = mix(0.45, 0.9, main5) * uDpr;
  float line = 1.0 - smoothstep(wide - 0.5, wide + 0.8, d);
  // A perfectly flat summit has no contour line: it would make a blot. Packed too tightly, they turn into gray.
  line *= smoothstep(0.004, 0.013, steep * uDpr);
  line = mix(line, 0.45, smoothstep(0.3, 0.55, steep));
  float high = clamp(0.5 + height * 0.75, 0.0, 1.0);
  float alpha = clamp(line * (0.14 + 0.52 * high * high + 0.24 * main5), 0.0, 1.0);
  color = vec4(uInk.rgb * alpha, alpha);
}`;

/** The contour lines of a terrain that breathes. The pointer raises a hill in it. */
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
