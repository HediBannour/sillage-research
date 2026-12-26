"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export interface DitherGradientProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /** The ink of the dots. Any CSS color works, variables included. By default, the text color. */
  color?: string;
  /**
   * Side of a dot, in pixels.
   * @default 3
   */
  cell?: number;
  /**
   * Number of tones between nothing and full ink. 2: all or nothing.
   * @default 3
   */
  tones?: number;
  /**
   * Where the light comes from, in degrees. 0: from the bottom.
   * @default 0
   */
  angle?: number;
  /**
   * Height of the waves that bend the gradient, from 0 to 1.
   * @default 0.5
   */
  swell?: number;
  /**
   * Speed of the waves. 0 stops them.
   * @default 1
   */
  speed?: number;
  className?: string;
}

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uCell, uTones, uAngle, uSwell, uSpeed;
uniform vec3 uPointer;
uniform vec4 uInk;
out vec4 color;

/** An 8 × 8 Bayer matrix, computed: the order in which dots light up as the light rises. */
float bayer(vec2 at) {
  float n = 0.0, weight = 0.25;
  for (int i = 0; i < 3; i++) {
    vec2 b = mod(at, 2.0);
    n += weight * (2.0 * b.x + 3.0 * b.y - 4.0 * b.x * b.y);
    at = floor(at * 0.5);
    weight *= 0.25;
  }
  return n;
}

void main() {
  float side = max(1.0, floor(uCell * uDpr + 0.5));
  vec2 cell = floor(gl_FragCoord.xy / side);
  // Light is read at the center of the dot: it is a single tone, never cut.
  vec2 at = (cell + 0.5) * side / uRes;
  vec2 p = at * 2.0 - 1.0;
  float aspect = uRes.x / uRes.y;
  vec2 way = vec2(sin(uAngle), cos(uAngle));
  float along = dot(p, way), across = dot(p * vec2(aspect, 1.0), vec2(way.y, -way.x));
  float t = uTime * uSpeed * 0.5;
  float wave = sin(across * 1.7 + t) * 0.5 + sin(across * 3.1 - t * 1.4 + 1.3) * 0.27 + sin(across * 5.9 + t * 0.8 + along * 2.0) * 0.16;
  float light = 0.42 - along * 0.62 + wave * uSwell * 0.62;
  vec2 away = (p - uPointer.xy) * vec2(aspect, 1.0);
  light += 0.55 * uPointer.z * exp(-dot(away, away) * 3.2);
  light = clamp(light, 0.0, 1.0);
  float steps = max(uTones, 2.0) - 1.0;
  float tone = floor(light * steps + bayer(cell) + 1.0 / 128.0) / steps;
  float alpha = clamp(tone, 0.0, 1.0) * uInk.a;
  color = vec4(uInk.rgb * alpha, alpha);
}`;

/** A gradient that ripples, rendered in dots as on a two-color screen. */
export function DitherGradient({ color = "var(--sr-ink)", cell = 3, tones = 3, angle = 0, swell = 0.5, speed = 1, className = "", style, ref, ...rest }: DitherGradientProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--dither-ink"],
    draw: ({ gl, uniform, colors }) => {
      gl.uniform1f(uniform("uCell"), cell);
      gl.uniform1f(uniform("uTones"), tones);
      gl.uniform1f(uniform("uAngle"), (angle * Math.PI) / 180);
      gl.uniform1f(uniform("uSwell"), swell);
      gl.uniform1f(uniform("uSpeed"), speed);
      gl.uniform4fv(uniform("uInk"), colors[0] ?? [1, 1, 1, 1]);
      return speed !== 0;
    },
  });
  return (
    <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden ${className}`} style={{ ["--dither-ink" as string]: color, ...style } as CSSProperties}>
      {!live && <span className="absolute inset-0 bg-[radial-gradient(circle,var(--dither-ink)_1px,transparent_1.2px)] bg-size-[4px_4px] mask-t-from-20% mask-t-to-90%" />}
    </div>
  );
}
