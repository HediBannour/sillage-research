"use client";

import { useImperativeHandle, useRef, type ComponentProps, type ReactNode } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export type RibbonTone = "day" | "ember" | "ice";

export interface AuroraRibbonShaderProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Force de la lumière, de 0 à 1. Au-dessus de 0,5, un texte posé devant perd en lisibilité.
   * @default 0.3
   */
  opacity?: number;
  /**
   * Largeur du ruban déplié, de 0 à 1.
   * @default 0.6
   */
  spread?: number;
  /**
   * Combien de fois il se plie sur la largeur.
   * @default 2
   */
  folds?: number;
  /**
   * Vitesse. 0 le fige.
   * @default 1
   */
  speed?: number;
  /**
   * Teinte de la lumière : le jour, la braise ou la glace.
   * @default "day"
   */
  tone?: RibbonTone;
  /** Contenu posé devant le ruban. */
  children?: ReactNode;
  className?: string;
}

const EDGES: Record<RibbonTone, [string, string]> = { day: ["--sr-ink-3", "--sr-day"], ember: ["--sr-ember", "--sr-amber"], ice: ["--sr-depth-4", "--sr-ice"] };
const SLICES = 30;
/** Sur une page claire, la couleur est éclaircie : un texte sombre posé devant garde son contraste, même là où le ruban se plie. */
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
  // Un ruban est une pile de fils. Là où il se plie, les fils se rapprochent et la lumière s'additionne.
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
  // L'opacité vient du nombre de fils, jamais de la clarté de la couleur : une encre sombre se voit sur du blanc autant qu'une lumière sur du noir.
  float alpha = clamp(threads * 3.2 / float(${SLICES}) * smoothstep(0.0, 0.22, q.x) * smoothstep(1.0, 0.78, q.x) * uForce, 0.0, 1.0);
  vec3 hue = threads > 0.001 ? tint / threads : vec3(0.0);
  alpha = clamp(alpha + grain(gl_FragCoord.xy) / 200.0 * step(0.003, alpha), 0.0, 1.0);
  color = vec4(hue * alpha, alpha);
}`;

/** Le même ruban au trait et sans mouvement, pour un navigateur sans WebGL. Mêmes plis que dans le shader. */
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

/** Un ruban de lumière très sobre, qui se plie lentement. Fait pour vivre derrière un titre. */
export function AuroraRibbonShader({ opacity = 0.3, spread = 0.6, folds = 2, speed = 1, tone = "day", children, className = "", ref, style, ...rest }: AuroraRibbonShaderProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const clock = useRef(4);
  const [low, high] = EDGES[tone];
  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--ribbon-low", "--ribbon-high"],
    // Une lumière aussi douce n'a pas besoin de plus de définition.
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
