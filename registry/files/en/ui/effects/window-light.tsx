"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";
import { GRAIN, OKLAB } from "@/lib/sillage/glsl";

export interface WindowLightProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /**
   * The hour, from 0 to 24. It decides the slope of the light and its tint: cold in the morning, white at noon, amber in the evening.
   * @default 17
   */
  hour?: number;
  /**
   * Number of panes across.
   * @default 3
   */
  panes?: number;
  /**
   * Breeze in the foliage. 0 freezes it, and nothing is computed anymore.
   * @default 1
   */
  breeze?: number;
  /**
   * Foliage in front of the window, from 0 to 1.
   * @default 0.7
   */
  leaves?: number;
  /**
   * Strength of the grain, from 0 to 1.
   * @default 0.3
   */
  grain?: number;
  /** The wall. Any CSS color works, variables included. By default, the color of a card. */
  wall?: string;
  className?: string;
}

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uHour, uPanes, uBreeze, uLeaves, uGrain;
uniform vec3 uPointer;
uniform vec4 uWall, uCold, uNoon, uWarm;
out vec4 color;
${OKLAB}
${GRAIN}

float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }

/** A leaf: two arcs. The farther it is from the wall, the blurrier its shadow. */
float leaf(vec2 p, vec2 at, float turn, float size, float blur) {
  vec2 d = p - at;
  d = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d / size;
  float wide = 0.34 * (1.0 - d.x * d.x) * (1.0 - 0.35 * d.x);
  return smoothstep(blur, -blur, abs(d.y) - wide) * smoothstep(1.0 + blur, 1.0 - blur, abs(d.x));
}

void main() {
  float unit = min(uRes.x, uRes.y * 1.5);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / unit;
  // From morning to evening, the sun goes from one side to the other, and the light stretches when it is low.
  float day = clamp((uHour - 6.0) / 14.0, 0.0, 1.0);
  float side = day * 2.0 - 1.0;
  float low = side * side;
  vec2 q = p;
  q.y += side * (0.18 + 0.42 * low) * p.x;
  q.x += side * 0.26 * p.y;
  q -= vec2(side * -0.06, 0.02) + 0.018 * uPointer.xy * uPointer.z;

  // The window: panes, mullions. The blur grows away from the bottom, where the wall meets the floor.
  float soft = 0.010 + 0.020 * low + 0.02 * clamp(0.5 + q.y, 0.0, 1.0);
  vec2 half2 = vec2(0.36 + 0.06 * low, 0.27);
  vec2 cells = vec2(max(1.0, floor(uPanes + 0.5)), 2.0);
  vec2 in01 = (q + half2) / (2.0 * half2);
  vec2 cell = fract(in01 * cells) - 0.5;
  vec2 bar = (0.5 - abs(cell)) * 2.0 * half2 / cells;
  float inside = smoothstep(-soft, soft, half2.x - abs(q.x)) * smoothstep(-soft, soft, half2.y - abs(q.y));
  float panes = smoothstep(0.004 - soft * 0.4, 0.004 + soft * 0.9, bar.x) * smoothstep(0.004 - soft * 0.4, 0.004 + soft * 0.9, bar.y);
  float lit = inside * panes;

  // A branch passes in front. Each leaf has its own delay: the breeze travels through it.
  float t = uTime * uBreeze;
  float shade = 0.0;
  for (float i = 0.0; i < 15.0; i++) {
    float along = i / 14.0;
    float gust = sin(t * 0.7 - along * 2.6) * 0.5 + sin(t * 1.7 + i * 1.3) * 0.22;
    vec2 stem = vec2(0.52 - 0.86 * along, 0.34 - 0.30 * along * along + 0.022 * gust * (1.0 + along));
    float up = mod(i, 2.0) * 2.0 - 1.0;
    float turn = 2.7 + up * (0.75 + 0.3 * hash(i)) + 0.16 * gust;
    float size = 0.075 + 0.035 * hash(i + 7.0);
    shade = max(shade, leaf(q, stem + 0.055 * vec2(cos(turn), -sin(turn)), -turn, size, 0.10 + 0.16 * low + 0.1 * hash(i + 3.0)));
  }
  // The twig, between the leaves.
  float reach = clamp((0.52 - q.x) / 0.86, 0.0, 1.0);
  float twig = abs(q.y - (0.34 - 0.30 * reach * reach + 0.022 * (sin(t * 0.7 - reach * 2.6) * 0.5) * (1.0 + reach)));
  shade = max(shade, 0.8 * smoothstep(0.007 + soft * 0.5, 0.001, twig) * step(-0.35, q.x));
  lit *= 1.0 - shade * uLeaves * 0.92;
  // The patch is not a flat color: the sun hits harder on the side it comes from.
  lit *= 0.80 + 0.26 * smoothstep(-0.5, 0.5, dot(q, vec2(-side, 0.9)));

  vec3 sun = side < 0.0 ? mix(toLab(uNoon.rgb), toLab(uCold.rgb), low * 0.8) : mix(toLab(uNoon.rgb), toLab(uWarm.rgb), low);
  vec3 wall = toLab(uWall.rgb);
  // The wall also receives what the patch sends back: the shadow is never flat.
  float bounce = exp(-dot(q, q) * 4.5);
  float dark = step(wall.x, 0.55);
  vec3 lab = wall;
  lab.x = mix(lab.x * (0.86 + 0.06 * bounce), lab.x * 0.75 + 0.11 * bounce, dark);
  lab = mix(lab, vec3(mix(max(wall.x, sun.x), sun.x * 0.95, dark), sun.yz * mix(0.55, 0.9, dark)), lit * mix(0.95, 0.86, dark));
  lab.yz += sun.yz * bounce * mix(0.08, 0.2, dark);
  vec3 rgb = fromLab(lab);
  // The plaster, then the grain of the image.
  float plaster = speck(floor(gl_FragCoord.xy / uDpr / 3.0)) * 0.5 + speck(floor(gl_FragCoord.xy / uDpr / 7.0) + 31.0) * 0.5;
  rgb *= 1.0 + plaster * 0.035;
  rgb += speck(floor(gl_FragCoord.xy / uDpr) + 0.5) * (0.012 + uGrain * 0.15);
  color = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`;

/** The light of a window on a wall, with the shadow of a branch. The hour changes its slope and its tint. */
export function WindowLight({ hour = 17, panes = 3, breeze = 1, leaves = 0.7, grain = 0.3, wall = "var(--sr-card)", className = "", style, ref, ...rest }: WindowLightProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--window-wall", "--sr-ice", "--sr-day", "--sr-amber"],
    draw: ({ gl, uniform, colors: [paint, cold, noon, warm] }) => {
      gl.uniform1f(uniform("uHour"), hour);
      gl.uniform1f(uniform("uPanes"), panes);
      gl.uniform1f(uniform("uBreeze"), breeze);
      gl.uniform1f(uniform("uLeaves"), leaves);
      gl.uniform1f(uniform("uGrain"), grain);
      gl.uniform4fv(uniform("uWall"), paint ?? [0.07, 0.07, 0.08, 1]);
      gl.uniform4fv(uniform("uCold"), cold ?? [0.5, 0.8, 1, 1]);
      gl.uniform4fv(uniform("uNoon"), noon ?? [1, 0.95, 0.85, 1]);
      gl.uniform4fv(uniform("uWarm"), warm ?? [1, 0.7, 0.3, 1]);
      return breeze !== 0 && leaves > 0;
    },
  });
  return (
    <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden bg-(--window-wall) ${className}`} style={{ ["--window-wall" as string]: wall, ...style } as CSSProperties}>
      {!live && <span className="absolute inset-[18%_22%] skew-y-6 bg-[linear-gradient(90deg,var(--sr-amber)_0_31%,transparent_31%_34%,var(--sr-amber)_34%_65%,transparent_65%_69%,var(--sr-amber)_69%)] opacity-35 blur-sm" />}
    </div>
  );
}
