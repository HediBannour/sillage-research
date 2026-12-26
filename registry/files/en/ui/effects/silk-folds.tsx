"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";
import { GRAIN, OKLAB } from "@/lib/sillage/glsl";

export interface SilkFoldsProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /** The hollow of the folds, then their light. Any CSS color works, variables included. By default, the page and the ink. */
  colors?: readonly [shade: string, sheen: string];
  /**
   * Number of folds: 0.5 for a loose drape, 3 for crumpled fabric.
   * @default 1
   */
  folds?: number;
  /**
   * Sheen: 0 for linen, 1 for satin.
   * @default 0.6
   */
  sheen?: number;
  /**
   * Strength of the weave, from 0 to 1.
   * @default 0.35
   */
  weave?: number;
  /**
   * Direction of the folds, in degrees.
   * @default 24
   */
  angle?: number;
  /**
   * Speed of the breath passing underneath. 0 stops it.
   * @default 1
   */
  speed?: number;
  className?: string;
}

const COLORS = ["var(--sr-paper)", "var(--sr-ink)"] as const;
const SLOTS = ["--silk-shade", "--silk-sheen"] as const;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uFolds, uSheen, uWeave, uAngle, uSpeed;
uniform vec3 uPointer;
uniform vec4 uShade, uLight;
out vec4 color;
${OKLAB}
${GRAIN}

/** Height of the fabric: folds that fold themselves. */
float cloth(vec2 p, float t) {
  float h = 0.0, amp = 0.5;
  for (float i = 1.0; i < 6.0; i++) {
    p += vec2(0.62 * sin(p.y * 0.72 + t * 0.5 + i * 1.9), 0.38 * sin(p.x * 0.85 - t * 0.4 + i * 2.6));
    // A crest pinched on one side, soft on the other: that is how cloth falls.
    float wave = sin(p.x * (0.75 + 0.42 * i) + p.y * 0.3 + t * (0.3 + 0.07 * i));
    h += amp * (wave + 0.32 * wave * wave);
    amp *= 0.62;
  }
  return h;
}

void main() {
  float unit = min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / unit;
  mat2 turn = mat2(cos(uAngle), sin(uAngle), -sin(uAngle), cos(uAngle));
  vec2 g = turn * p * (4.2 * uFolds);
  float t = uTime * uSpeed * 0.5;
  // The hand presses on the fabric: the folds move away from it.
  vec2 away = p - uPointer.xy * 0.5 * uRes / unit;
  g += turn * away * uPointer.z * 1.4 * exp(-dot(away, away) * 7.0);

  float e = 0.012 * uFolds + 0.004;
  float h = cloth(g, t);
  vec2 slope = vec2(cloth(g + vec2(e, 0.0), t) - h, cloth(g + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-slope * 0.95, 1.0));
  vec3 sun = normalize(vec3(-0.55, 0.5, 0.68));
  float facing = max(dot(n, sun), 0.0);
  float glance = pow(max(dot(n, normalize(sun + vec3(0.0, 0.0, 1.0))), 0.0), mix(8.0, 54.0, uSheen));
  // A second, grazing glow, at the edge of the folds: it is the one that says “silk” and not “plastic”.
  float rim = pow(1.0 - n.z, 2.4);
  // The hollow of a fold does not see the sky: it stays dark even when turned toward the light.
  float open = smoothstep(-1.3, 1.1, h);
  float light = 0.04 + open * ((0.62 - 0.12 * uSheen) * facing * facing + uSheen * (1.15 * glance + 0.42 * rim));

  // The thread: a very fine weave, visible only where light brushes it.
  vec2 thread = turn * gl_FragCoord.xy / uDpr;
  float woven = sin(thread.x * 2.1) * sin(thread.y * 2.1);
  light *= 1.0 + uWeave * 0.16 * woven;
  vec3 lab = mix(toLab(uShade.rgb), toLab(uLight.rgb), clamp(light, 0.0, 1.0));
  vec3 rgb = fromLab(lab) + speck(floor(gl_FragCoord.xy / uDpr) + 0.5) * (0.014 + 0.03 * uWeave);
  color = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`;

/** Draped fabric with a breath passing under it. The hand presses on it, the folds part. */
export function SilkFolds({ colors = COLORS, folds = 1, sheen = 0.6, weave = 0.35, angle = 24, speed = 1, className = "", style, ref, ...rest }: SilkFoldsProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: [...SLOTS],
    draw: ({ gl, uniform, colors: [shade, light] }) => {
      gl.uniform1f(uniform("uFolds"), Math.max(0.1, folds));
      gl.uniform1f(uniform("uSheen"), sheen);
      gl.uniform1f(uniform("uWeave"), weave);
      gl.uniform1f(uniform("uAngle"), (angle * Math.PI) / 180);
      gl.uniform1f(uniform("uSpeed"), speed);
      gl.uniform4fv(uniform("uShade"), shade ?? [0, 0, 0, 1]);
      gl.uniform4fv(uniform("uLight"), light ?? [1, 1, 1, 1]);
      return speed !== 0;
    },
  });
  const inks = Object.fromEntries(SLOTS.map((slot, i) => [slot, colors[i]])) as CSSProperties;
  return (
    <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden bg-(--silk-shade) ${className}`} style={{ ...inks, ...style }}>
      {!live && <span className="absolute inset-0 bg-[repeating-linear-gradient(114deg,transparent_0_9%,var(--silk-sheen)_15%,transparent_22%)] opacity-15" />}
    </div>
  );
}
