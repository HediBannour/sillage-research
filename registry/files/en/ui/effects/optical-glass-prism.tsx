"use client";

import { useImperativeHandle, useMemo, useRef, type ComponentProps } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export type GlassShape = "prism" | "cube" | "gem";

export interface OpticalGlassPrismProps extends Omit<ComponentProps<"div">, "aria-hidden" | "aria-label" | "children" | "role"> {
  /**
   * Cut shape: laboratory prism, cube, or an eight-sided stone.
   * @default "prism"
   */
  shape?: GlassShape;
  /**
   * How strongly the glass separates the colors, from 0 to 1.
   * @default 0.45
   */
  dispersion?: number;
  /**
   * Refractive index. 1.33 for water, 1.52 for ordinary glass, 2.4 for diamond.
   * @default 1.52
   */
  ior?: number;
  /**
   * Rotation speed. 0 stops it; the pointer always tilts it.
   * @default 1
   */
  speed?: number;
  /** Describes the scene to screen readers. Without text, it is ignored. */
  label?: string;
  className?: string;
}

/** A convex solid is a list of faces: a normal and its distance to the center. */
const SOLIDS: Record<GlassShape, [number, number, number, number][]> = {
  prism: [...[90, 210, 330].map((a): [number, number, number, number] => [Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180), 0, 0.52]), [0, 0, 1, 0.92], [0, 0, -1, 0.92]],
  cube: [[1, 0, 0, 0.72], [-1, 0, 0, 0.72], [0, 1, 0, 0.72], [0, -1, 0, 0.72], [0, 0, 1, 0.72], [0, 0, -1, 0.72]],
  gem: [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): [number, number, number, number] => [x * 0.62, y * 0.48, z * 0.62, 0.66]))),
};

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uSpread, uIor;
uniform vec3 uPointer;
uniform mat3 uTurn;
uniform vec4 uFace[8];
uniform int uFaces;
uniform vec4 uInk;
out vec4 color;
const int WAVES = 7;

float panel(vec2 p, vec2 size, float soft) { vec2 d = abs(p) - size; return 1.0 - smoothstep(-soft, soft, max(d.x, d.y)); }
// What the glass bends: threads stretched behind it, lit in the center. Here, where the ray meets their plane, and how strongly.
vec2 reach(vec3 from, vec3 dir) {
  vec2 p = from.xy + dir.xy * ((-1.9 - from.z) / min(dir.z, -0.05));
  return vec2(p.y, dir.z > -0.05 ? 0.0 : exp(-dot(p * vec2(0.42, 0.62), p * vec2(0.42, 0.62))));
}
// A thread thinner than what a pixel covers becomes an average shade: kept sharp, it would crawl as soon as the glass turns.
float thread(float y, float cover) {
  float soft = 0.006 + cover * 0.6;
  float line = 1.0 - smoothstep(0.016 - soft, 0.016 + soft, abs(fract(y / 0.21 + 0.5) - 0.5) * 0.21);
  return mix(line, 0.15, smoothstep(0.05, 0.14, cover));
}
float lamps(vec3 d) {
  float c = 0.0;
  if (d.y > 0.05) c += 1.3 * panel(d.xz / d.y - vec2(-0.4, 0.5), vec2(0.7, 0.28), 0.42);
  if (d.x > 0.05) c += 0.7 * panel(d.zy / d.x - vec2(0.2, 0.1), vec2(0.14, 0.9), 0.30);
  if (d.x < -0.05) c += 0.35 * panel(d.zy / -d.x, vec2(0.5, 0.1), 0.3);
  return c + 0.03 * smoothstep(-0.3, 1.0, d.y);
}

void main() {
  float unit = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / unit;
  vec3 eye = vec3(0.0, 0.0, 4.6), ray = normalize(vec3(uv, -3.1));
  vec2 back = reach(eye, ray);
  float behind = thread(back.x, fwidth(back.x)) * back.y * 0.34;

  // Entering the solid: the last face crossed. The one before tells whether we are on an edge.
  vec3 o = uTurn * eye, d = uTurn * ray, n = vec3(0.0), m = n, b = n;
  float near = -1e3, far = 1e3, before = -1e3;
  for (int i = 0; i < uFaces; i++) {
    vec3 face = uFace[i].xyz;
    float slope = dot(face, d), s = (uFace[i].w - dot(face, o)) / slope;
    if (slope >= 0.0) { if (s < far) { far = s; b = face; } }
    else if (s > near) { before = near; m = n; near = s; n = face; }
    else if (s > before) { before = s; m = face; }
  }
  // Distance to the ridge and to the outline, in pixels: a ridge keeps the same width from every angle, without dashes.
  mat2x3 side = mat2x3(uTurn * vec3(1.0, 0.0, 0.0), uTurn * vec3(0.0, 1.0, 0.0)) * (2.0 / unit / length(vec3(uv, 3.1)));
  vec2 lean = near * (n * side) / dot(n, d);
  float gap = (far - near) / max(length(far * (b * side) / dot(b, d) - lean), 1e-5);
  float rim = before < -1e2 ? 1e3 : (near - before) / max(length(before * (m * side) / dot(m, d) - lean), 1e-5);
  if (near > far) { color = vec4(uInk.rgb * behind, behind); return; }

  vec3 at = o + d * near, seen = vec3(0.0), whole = vec3(0.0);
  float facing = clamp(dot(n, -d), 0.0, 1.0);
  // Seven wavelengths: each has its own index, and so its own path. Their sum gives white again.
  vec2 hit[WAVES];
  float glow[WAVES];
  for (int k = 0; k < WAVES; k++) {
    float index = uIor + (float(k) / float(WAVES - 1) - 0.5) * uSpread * 0.11;
    vec3 p = at, dir = refract(d, n, 1.0 / index);
    float kept = 1.0;
    for (int hop = 0; hop < 3; hop++) {
      float exit = 1e3; vec3 wall = vec3(0.0);
      for (int i = 0; i < uFaces; i++) {
        float slope = dot(uFace[i].xyz, dir);
        if (slope <= 1e-4) continue;
        float s = (uFace[i].w - dot(uFace[i].xyz, p)) / slope;
        if (s < exit) { exit = s; wall = uFace[i].xyz; }
      }
      p += dir * exit;
      vec3 gone = refract(dir, -wall, index);
      if (dot(gone, gone) > 0.0) { dir = gone; break; }
      dir = reflect(dir, wall);
      kept *= 0.8;
    }
    vec3 world = dir * uTurn;
    hit[k] = reach(p * uTurn, world) * vec2(1.0, kept);
    glow[k] = lamps(world) * 0.55 * kept;
  }
  for (int k = 0; k < WAVES; k++) {
    // The thread of each color spreads as far as its neighbors: the spectrum is continuous and no longer reads as stripes.
    float apart = 0.25 * abs(hit[min(k + 1, WAVES - 1)].x - hit[max(k - 1, 0)].x);
    float light = thread(hit[k].x, max(fwidth(hit[k].x), apart)) * hit[k].y + glow[k];
    vec3 hue = max(vec3(0.0), 1.0 - abs(float(k) / float(WAVES - 1) * 4.0 - vec3(0.7, 2.0, 3.3)) / vec3(1.5, 1.4, 1.5));
    seen += light * hue;
    whole += hue;
  }
  seen /= whole;
  float mirror = 0.045 + 0.955 * pow(1.0 - facing, 5.0);
  vec3 c = seen * (1.0 - mirror) + lamps(reflect(d, n) * uTurn) * mirror * 1.2 + 0.003;
  // Polished edges: a thread of light where two faces meet, and on the outline.
  float edge = max(1.0 - smoothstep(0.3, 1.7, rim), 1.0 - smoothstep(0.3, 1.9, gap));
  c += edge * 0.42;
  c = pow(c / (1.0 + c * 0.45), vec3(1.0 / 2.0));
  // On a light background, the glass is written in dark: the same light, removed instead of added.
  float day = step(uInk.g, 0.5);
  float alpha = mix(0.92, clamp(max(max(c.r, c.g), c.b) * 0.8 + 0.08, 0.0, 1.0), day);
  c = mix(c, (1.0 - c) * 0.55, day);
  // A ray grazing the outline barely crosses the glass: the edge blends into the background without jagged pixels.
  alpha *= smoothstep(0.0, 1.2, gap);
  color = vec4(clamp(c, 0.0, 1.0) * alpha + uInk.rgb * behind * (1.0 - alpha), alpha + behind * (1.0 - alpha));
}`;

/** A block of optical glass: it bends the threads stretched behind it and separates their colors. */
export function OpticalGlassPrism({ shape = "prism", dispersion = 0.45, ior = 1.52, speed = 1, label, className = "", ref, ...rest }: OpticalGlassPrismProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const angle = useRef(0.6);
  const faces = useMemo(() => {
    const flat = new Float32Array(32);
    SOLIDS[shape].forEach(([x, y, z, d], i) => {
      const length = Math.hypot(x, y, z);
      flat.set([x / length, y / length, z / length, d], i * 4);
    });
    return flat;
  }, [shape]);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--sr-ink"],
    maxDpr: 1.5,
    draw: ({ gl, uniform, colors, delta, still, pointer }) => {
      angle.current += delta * speed * 0.28;
      const yaw = (still ? 0.9 : angle.current) + pointer.x * 0.7;
      const pitch = 0.36 - pointer.y * 0.5;
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      // Rotation from the world to the solid, stored column by column.
      gl.uniformMatrix3fv(uniform("uTurn"), false, [cy, sy * sp, sy * cp, 0, cp, -sp, -sy, cy * sp, cy * cp]);
      gl.uniform4fv(uniform("uFace"), faces);
      gl.uniform1i(uniform("uFaces"), SOLIDS[shape].length);
      gl.uniform1f(uniform("uSpread"), Math.max(0, Math.min(1, dispersion)));
      gl.uniform1f(uniform("uIor"), Math.max(1.05, ior));
      gl.uniform4fv(uniform("uInk"), colors[0] ?? [1, 1, 1, 1]);
      return speed > 0;
    },
  });
  return (
    <div {...rest} ref={host} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`[:where(&)]:relative ${className}`}>
      {!live && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="0.6">
          <path d="M50 26 74 68H26ZM50 26l8 20L74 68M58 46 26 68" />
        </svg>
      )}
    </div>
  );
}
