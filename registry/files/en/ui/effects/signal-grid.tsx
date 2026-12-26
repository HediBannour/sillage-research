"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";

export interface SignalGridProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /**
   * Real measurements, from left to right. Each column of marks tilts and lengthens according to its value.
   * Without data, the grid remains a neutral background.
   */
  values?: readonly number[];
  /** Bounds of the scale. By default, the minimum and the maximum of `values`. */
  domain?: readonly [number, number];
  /**
   * Pitch of the grid, in pixels.
   * @default 20
   */
  cell?: number;
  /**
   * Radius of influence of the pointer, in pixels. 0 turns the reaction off.
   * @default 130
   */
  reach?: number;
  className?: string;
}

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uRes, uPointer;
uniform float uDpr, uCell, uReach, uPresence, uCount;
uniform sampler2D uData;
uniform vec4 uRest, uNear;
out vec4 color;

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 size = uRes / uDpr;
  vec2 id = floor(p / uCell);
  vec2 center = (id + 0.5) * uCell;

  // Value of the column, interpolated between two measurements.
  float value = 0.0;
  if (uCount > 0.5) {
    float x = clamp(center.x / size.x, 0.0, 1.0) * (uCount - 1.0);
    float a = texelFetch(uData, ivec2(int(floor(x)), 0), 0).r;
    float b = texelFetch(uData, ivec2(int(min(floor(x) + 1.0, uCount - 1.0)), 0), 0).r;
    value = mix(a, b, fract(x));
  }

  // At rest, a vertical mark. The value tilts it, the pointer attracts it.
  vec2 toPointer = uPointer - center;
  float d = length(toPointer);
  float pull = uReach > 0.0 ? uPresence * exp(-(d * d) / (uReach * uReach * 0.42)) : 0.0;
  float angle = -1.12 * value;
  vec2 rest = vec2(-sin(angle), -cos(angle));
  vec2 aim = d > 0.5 ? toPointer / d : rest;
  aim *= dot(aim, rest) < 0.0 ? -1.0 : 1.0; // a mark has no direction, it takes the shortest way
  vec2 dir = normalize(mix(rest, aim, clamp(pull * 1.35, 0.0, 1.0)));

  float halfLength = uCell * (0.13 + 0.2 * value + 0.17 * pull);
  vec2 q = p - center;
  float along = clamp(dot(q, dir), -halfLength, halfLength);
  float dist = length(q - dir * along);
  float alpha = 1.0 - smoothstep(0.5, 0.5 + 1.0 / uDpr, dist);
  vec4 tint = mix(uRest, uNear, clamp(pull + value * 0.55, 0.0, 1.0));
  alpha *= tint.a;
  color = vec4(tint.rgb * alpha, alpha);
}`;

/** A measuring background: a grid of marks oriented by data, attracted by the pointer. */
export function SignalGrid({ values, domain, cell = 20, reach = 130, className = "", ref, ...rest }: SignalGridProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  // A key rather than the array: an array created again at every render does not remount the scene.
  const key = values?.join(",") ?? "";
  const low = domain?.[0];
  const high = domain?.[1];

  useEffect(() => {
    const el = host.current;
    const zone = el?.parentElement;
    if (!el || !zone) return;

    const raw = key ? key.split(",").map(Number) : [];
    const min = low ?? Math.min(...raw);
    const max = high ?? Math.max(...raw);
    const data = Float32Array.from(raw, (v) => (max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0.5));

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, presence: 0, goal: 0 };
    let surface: Surface | null = null;
    const handle = mountGlSurface(el, {
      fragment: FRAGMENT,
      colors: ["--sr-rule", "--sr-ink-3"],
      onLive: setLive,
      setup: (gl) => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, Math.max(1, data.length), 1, 0, gl.RED, gl.FLOAT, data.length ? data : new Float32Array(1));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        return () => gl.deleteTexture(texture);
      },
      draw: ({ gl, width, height, dpr, delta, colors, uniform }) => {
        const ease = 1 - Math.exp(-delta * 14);
        pointer.x += (pointer.tx - pointer.x) * ease;
        pointer.y += (pointer.ty - pointer.y) * ease;
        pointer.presence += (pointer.goal - pointer.presence) * (1 - Math.exp(-delta * 7));
        const settled =
          Math.hypot(pointer.tx - pointer.x, pointer.ty - pointer.y) < 0.2 &&
          Math.abs(pointer.goal - pointer.presence) < 0.004;
        if (settled) pointer.presence = pointer.goal;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        gl.uniform1f(uniform("uDpr"), dpr);
        gl.uniform1f(uniform("uCell"), cell);
        gl.uniform1f(uniform("uReach"), reduced ? 0 : reach);
        gl.uniform1f(uniform("uPresence"), pointer.presence);
        gl.uniform1f(uniform("uCount"), data.length);
        gl.uniform4fv(uniform("uRest"), colors[0] ?? [0, 0, 0, 1]);
        gl.uniform4fv(uniform("uNear"), colors[1] ?? [0, 0, 0, 1]);
        return !settled; // pointer still: no more frames
      },
    });
    surface = handle;

    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      pointer.tx = event.clientX - box.left;
      pointer.ty = event.clientY - box.top;
      if (pointer.goal === 0 && pointer.presence < 0.05) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.goal = 1;
      surface?.invalidate();
    };
    const leave = () => {
      pointer.goal = 0;
      surface?.invalidate();
    };
    const reactive = handle && !reduced && reach > 0;
    if (reactive) {
      zone.addEventListener("pointermove", move, { passive: true });
      zone.addEventListener("pointerleave", leave);
    }
    return () => {
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
      handle?.destroy();
      surface = null;
      setLive(false);
    };
  }, [key, low, high, cell, reach, reduced]);

  return (
    <div {...rest} ref={host} aria-hidden="true" className={`pointer-events-none [:where(&)]:absolute [:where(&)]:inset-0 overflow-hidden ${className}`}>
      {!live && (
        <div
          className="size-full bg-(--sr-rule)"
          style={{
            maskImage: `linear-gradient(90deg, transparent calc(50% - 0.5px), #000 0 calc(50% + 0.5px), transparent 0), linear-gradient(transparent 37%, #000 0 63%, transparent 0)`,
            maskSize: `${cell}px ${cell}px`,
            maskComposite: "intersect",
          }}
        />
      )}
    </div>
  );
}
