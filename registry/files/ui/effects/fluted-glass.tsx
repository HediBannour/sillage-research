"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";
import { GRAIN, OKLAB } from "@/lib/sillage/glsl";

export interface FlutedGlassProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /** Deux lumières derrière le verre, puis le fond. Toute couleur CSS convient, variable comprise. Par défaut : ambre et braise, sur la page. */
  colors?: readonly [light: string, light: string, ground: string];
  /**
   * Largeur d'une cannelure, en pixels.
   * @default 44
   */
  flute?: number;
  /**
   * Ce que chaque cannelure dévie. 0 : une vitre plate.
   * @default 0.6
   */
  bend?: number;
  /**
   * Inclinaison des cannelures, en degrés.
   * @default 0
   */
  angle?: number;
  /**
   * Force du grain, de 0 à 1.
   * @default 0.2
   */
  grain?: number;
  /**
   * Vitesse des lumières. 0 les arrête.
   * @default 1
   */
  speed?: number;
  className?: string;
}

const COLORS = ["var(--sr-amber)", "var(--sr-ember)", "var(--sr-paper)"] as const;
const SLOTS = ["--flute-1", "--flute-2", "--flute-ground"] as const;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uFlute, uBend, uAngle, uGrain, uSpeed;
uniform vec3 uPointer;
uniform vec4 uOne, uTwo, uGround;
out vec4 color;
${OKLAB}
${GRAIN}

/** Ce qu'il y a derrière le verre : deux lumières qui se croisent, et une troisième sous le pointeur. */
vec3 behind(vec2 p, vec2 half2, float t) {
  vec2 a = p - half2 * vec2(0.62 * sin(t), 0.5 * cos(t * 0.8));
  vec2 b = p - half2 * vec2(-0.7 * cos(t * 0.7), 0.6 * sin(t * 1.1 + 1.0));
  float one = exp(-dot(a, a) * 5.5) + 0.7 * uPointer.z * exp(-dot(p - uPointer.xy * half2, p - uPointer.xy * half2) * 9.0);
  float two = exp(-dot(b, b) * 3.2);
  vec3 lab = mix(toLab(uGround.rgb), toLab(uTwo.rgb), smoothstep(0.05, 0.95, two));
  return mix(lab, toLab(uOne.rgb), smoothstep(0.1, 1.0, one));
}

void main() {
  float t = uTime * uSpeed * 0.28 + 0.6;
  float unit = sqrt(uRes.x * uRes.y);
  vec2 half2 = 0.5 * uRes / unit;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / unit;
  mat2 turn = mat2(cos(uAngle), sin(uAngle), -sin(uAngle), cos(uAngle));
  vec2 g = turn * p;
  float wide = max(uFlute * uDpr, 2.0) / unit;
  // De -1 à 1 d'un bord à l'autre de la cannelure : un demi-cylindre, dont la pente grandit vers les bords.
  float u = fract(g.x / wide) * 2.0 - 1.0;
  float slope = u / sqrt(1.0 - min(u * u, 0.96) * 0.92);
  vec3 lab = vec3(0.0);
  // Quatre rayons un peu différents : le verre disperse, le bord d'une lumière n'est jamais net.
  for (float i = 0.0; i < 4.0; i++) {
    vec2 bent = g;
    bent.x -= slope * wide * uBend * (1.6 + 0.35 * i);
    bent.y += (i - 1.5) * 0.012 * uBend;
    lab += behind(bent * turn, half2, t) * 0.25;
  }
  // Chaque arête prend un filet de lumière d'un côté, d'ombre de l'autre.
  float edge = abs(u);
  float lit = 0.12 + lab.x;
  lab.x += uBend * lit * (0.10 * smoothstep(0.35, 0.95, u) - 0.22 * smoothstep(0.4, 1.0, -u) - 0.10 * smoothstep(0.93, 1.0, edge));
  vec3 rgb = fromLab(lab);
  rgb += speck(floor(gl_FragCoord.xy / uDpr) + 0.5) * (0.012 + uGrain * 0.22);
  color = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`;

/** Deux lumières lentes vues à travers un verre cannelé. Le pointeur en porte une troisième. */
export function FlutedGlass({ colors = COLORS, flute = 44, bend = 0.6, angle = 0, grain = 0.2, speed = 1, className = "", style, ref, ...rest }: FlutedGlassProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: [...SLOTS],
    draw: ({ gl, uniform, colors: [one, two, ground] }) => {
      gl.uniform1f(uniform("uFlute"), flute);
      gl.uniform1f(uniform("uBend"), bend);
      gl.uniform1f(uniform("uAngle"), (angle * Math.PI) / 180);
      gl.uniform1f(uniform("uGrain"), grain);
      gl.uniform1f(uniform("uSpeed"), speed);
      gl.uniform4fv(uniform("uOne"), one ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uTwo"), two ?? [1, 1, 1, 1]);
      gl.uniform4fv(uniform("uGround"), ground ?? [0, 0, 0, 1]);
      return speed !== 0;
    },
  });
  const inks = { ...Object.fromEntries(SLOTS.map((slot, i) => [slot, colors[i]])), "--flute-width": `${flute}px` } as CSSProperties;
  return (
    <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden bg-(--flute-ground) ${className}`} style={{ ...inks, ...style }}>
      {!live && (
        <>
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,var(--flute-1),transparent_38%),radial-gradient(circle_at_28%_62%,var(--flute-2),transparent_48%)]" />
          <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_70%,var(--flute-ground)_100%)] bg-size-[var(--flute-width)_100%] opacity-40" />
        </>
      )}
    </div>
  );
}
