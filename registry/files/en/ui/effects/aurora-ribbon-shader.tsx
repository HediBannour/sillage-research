"use client";

import { useImperativeHandle, useRef, type ComponentProps, type ReactNode } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export type RibbonTone = "day" | "ember" | "ice";

export interface AuroraRibbonShaderProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Strength of the light, from 0 to 1. Above 0.5, a text placed in front loses legibility.
   * @default 0.3
   */
  opacity?: number;
  /**
   * Width of the unfolded ribbon, from 0 to 1.
   * @default 0.6
   */
  spread?: number;
  /**
   * How many times it folds across the width.
   * @default 2
   */
  folds?: number;
  /**
   * Speed. 0 freezes it.
   * @default 1
   */
  speed?: number;
  /**
   * Hue of the light: daylight, ember or ice.
   * @default "day"
   */
  tone?: RibbonTone;
  /** Content placed in front of the ribbon. */
  children?: ReactNode;
  className?: string;
}

const EDGES: Record<RibbonTone, [string, string]> = { day: ["--sr-ink-3", "--sr-day"], ember: ["--sr-ember", "--sr-amber"], ice: ["--sr-depth-4", "--sr-ice"] };
const SLICES = 30;
/** On a light page, the color is lightened: a dark text placed in front keeps its contrast, even where the ribbon folds. */
const thread = (name: string) => `light-dark(color-mix(in oklab, var(${name}) 50%, var(--sr-paper)), var(${name}))`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uClock, uForce, uSpread, uFolds;
uniform vec3 uPointer;
uniform vec4 uLow, uHigh;
out vec4 color;

float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

void main() {
  vec2 q = gl_FragCoord.xy / uRes;
  float x = q.x * uFolds * 3.1416, y = q.y - 0.5;
  // A ribbon is a stack of threads. Where it folds, the threads come closer and the light adds up.
  float spine = 0.13 * sin(x * 0.55 + uClock * 0.5) + 0.05 * sin(x * 1.25 - uClock * 0.83) + uPointer.y * uPointer.z * 0.06 * exp(-pow((q.x * 2.0 - 1.0 - uPointer.x) * 1.6, 2.0));
  float twist = 0.62 * sin(x + uClock * 0.42) + 0.38 * sin(x * 0.47 - uClock * 0.31 + 1.7);
  vec3 tint = vec3(0.0);
  float threads = 0.0;
  for (int i = 0; i < ${SLICES}; i++) {
    float s = (float(i) + 0.5) / float(${SLICES}) - 0.5;
    float curl = spine + s * uSpread * (twist + 0.22 * sin(x * 1.6 + s * 4.0 + uClock * 0.6));
    float wide = 0.013 + 0.016 * abs(s) + uSpread * 0.012;
    float d = (y - curl) / wide;
    float near = exp(-d * d);
    tint += mix(uLow.rgb, uHigh.rgb, s + 0.5) * near;
    threads += near;
  }
  // Opacity comes from the number of threads, never from how light the color is: a dark ink shows on white as much as a light does on black.
  float alpha = clamp(threads * 3.2 / float(${SLICES}) * smoothstep(0.0, 0.22, q.x) * smoothstep(1.0, 0.78, q.x) * uForce, 0.0, 1.0);
  vec3 hue = threads > 0.001 ? tint / threads : vec3(0.0);
  alpha = clamp(alpha + grain(gl_FragCoord.xy) / 200.0 * step(0.003, alpha), 0.0, 1.0);
  color = vec4(hue * alpha, alpha);
}`;

/** The same ribbon as a line and without movement, for a browser without WebGL. Same folds as in the shader. */
function Threads({ spread, folds, opacity }: Required<Pick<AuroraRibbonShaderProps, "spread" | "folds" | "opacity">>) {
  const line = (s: number) =>
    Array.from({ length: 49 }, (_, i) => {
      const x = (i / 48) * folds * Math.PI;
      const spine = 0.13 * Math.sin(x * 0.55 + 2) + 0.05 * Math.sin(x * 1.25 - 3.3);
      const twist = 0.62 * Math.sin(x + 1.7) + 0.38 * Math.sin(x * 0.47 + 0.5) + 0.22 * Math.sin(x * 1.6 + s * 4 + 2.4);
      return `${i ? "L" : "M"}${((i / 48) * 100).toFixed(1)} ${(50 - (spine + s * spread * twist) * 100).toFixed(1)}`;
    }).join("");
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full fill-none stroke-(--ribbon-high) [mask-image:linear-gradient(90deg,transparent,#000_22%_78%,transparent)]" style={{ opacity }}>
      {[-0.5, -0.36, -0.22, -0.08, 0.08, 0.22, 0.36, 0.5].map((s) => (
        <path key={s} d={line(s)} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

/** A very sober ribbon of light, which folds slowly. Made to live behind a title. */
export function AuroraRibbonShader({ opacity = 0.3, spread = 0.6, folds = 2, speed = 1, tone = "day", children, className = "", ref, style, ...rest }: AuroraRibbonShaderProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const clock = useRef(4);
  const [low, high] = EDGES[tone];
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--ribbon-low", "--ribbon-high"],
    // A light this soft needs no more definition.
    maxDpr: 1,
    draw: ({ gl, uniform, colors, delta }) => {
      clock.current += delta * speed * 0.7;
      gl.uniform1f(uniform("uClock"), clock.current);
      gl.uniform1f(uniform("uForce"), Math.max(0, Math.min(1, opacity)) * 1.6);
      gl.uniform1f(uniform("uSpread"), 0.08 + Math.max(0, Math.min(1, spread)) * 0.62);
      gl.uniform1f(uniform("uFolds"), folds);
      gl.uniform4fv(uniform("uLow"), colors[0] ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uHigh"), colors[1] ?? [1, 1, 1, 1]);
      return speed > 0;
    },
  });
  return (
    <div {...rest} ref={host} className={`[:where(&)]:relative isolate flex overflow-hidden ${className}`} style={{ ["--ribbon-low" as string]: thread(low), ["--ribbon-high" as string]: thread(high), ...style }}>
      {!live && <Threads spread={0.08 + Math.max(0, Math.min(1, spread)) * 0.62} folds={folds} opacity={Math.max(0, Math.min(1, opacity))} />}
      {children && <div className="relative z-10 min-w-0 flex-1">{children}</div>}
    </div>
  );
}
