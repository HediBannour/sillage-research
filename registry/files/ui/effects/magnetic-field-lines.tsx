"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useGlScene } from "@/hooks/sillage/use-gl-scene";

export interface FieldPole {
  id: string;
  /** Position dans le cadre, de 0 à 100. */
  x: number;
  y: number;
  /** Charge : positive elle pousse, négative elle attire. De -3 à 3. */
  charge: number;
  /** Nom du pôle, lu et affiché sous le point. */
  label?: string;
}

export interface MagneticFieldLinesProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "role"> {
  /** De un à cinq pôles. Leur position est le point de départ : on peut ensuite les déplacer. */
  poles: readonly FieldPole[];
  /**
   * Nombre de lignes qui sortent d'une charge de 1.
   * @default 12
   */
  density?: number;
  /**
   * Vitesse de la lumière qui court le long des lignes. 0 l'arrête.
   * @default 1
   */
  flow?: number;
  /** Appelé à chaque déplacement d'un pôle. */
  onMove?: (id: string, x: number, y: number) => void;
  /** Nom du dessin, lu par les lecteurs d'écran. Par défaut, « Champ magnétique ». */
  label?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  field: "Champ magnétique",
  pole: (name: string, charge: string) => `${name}, charge ${charge}. Flèches pour déplacer.`,
};

const MAX = 5;
const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uLines, uFlow;
uniform vec3 uPole[${MAX}];
uniform int uCount;
uniform vec4 uInk, uOut, uIn;
out vec4 color;

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float unit = min(uRes.x, uRes.y);
  // Deux grandeurs suffisent : l'angle vu depuis chaque pôle dessine les lignes, la distance y fait courir la lumière.
  float stream = 0.0, potential = 0.0, away = 1e6;
  vec2 field = vec2(0.0);
  for (int i = 0; i < uCount; i++) {
    vec2 r = (p - uPole[i].xy) / unit;
    float d2 = max(dot(r, r), 1e-6), q = uPole[i].z;
    stream += q * atan(r.y, r.x);
    potential += q * 0.5 * log(d2);
    field += q * r / d2;
    away = min(away, sqrt(d2) * unit);
  }
  float strength = length(field);
  // Une charge entière garde un nombre entier de lignes : aucune couture autour du pôle.
  float phase = stream * uLines / 6.28318;
  float wide = strength * uLines / 6.28318 / unit;
  float line = 1.0 - smoothstep(0.35 * uDpr, 1.15 * uDpr, abs(fract(phase + 0.5) - 0.5) / max(wide, 1e-6));
  // Trop serrées pour être distinguées, les lignes deviennent un gris uni plutôt qu'un moiré.
  line = mix(line, 0.4, smoothstep(0.16, 0.34, wide));
  float row = floor(phase + 0.5);
  float beat = fract(potential * 0.55 - uTime * uFlow * 0.16 + fract(sin(row * 12.9898) * 43758.5453));
  float pulse = pow(beat, 7.0) * step(0.001, uFlow);
  float near = smoothstep(0.35, 5.0, strength);
  vec3 warm = mix(uIn.rgb, uOut.rgb, smoothstep(-0.9, 0.9, -potential));
  float alpha = line * (0.09 + 0.30 * near + pulse * 0.75) * smoothstep(10.0 * uDpr, 34.0 * uDpr, away);
  vec3 c = mix(uInk.rgb, warm, clamp(pulse * 1.3 + near * 0.35, 0.0, 1.0));
  alpha = clamp(alpha, 0.0, 1.0);
  color = vec4(c * alpha, alpha);
}`;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Les lignes de champ entre des pôles qu'on déplace, à la souris, au doigt ou aux flèches du clavier. */
export function MagneticFieldLines({ poles, density = 12, flow = 1, onMove, label, labels, className = "", ref, ...rest }: MagneticFieldLinesProps) {
  const words = { ...LABELS, ...labels };
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const [moved, setMoved] = useState<Record<string, { x: number; y: number }>>({});
  const placed = poles.slice(0, MAX).map((pole) => ({ ...pole, ...moved[pole.id] }));

  const live = useGlScene(host, {
    fragment: FRAGMENT,
    colors: ["--sr-ink", "--sr-ember", "--sr-ice"],
    draw: ({ gl, uniform, width, height, colors, still }) => {
      const flat = new Float32Array(MAX * 3);
      placed.forEach(({ x, y, charge }, i) => flat.set([(x / 100) * width, (y / 100) * height, clamp(Math.round(charge), -3, 3)], i * 3));
      gl.uniform3fv(uniform("uPole"), flat);
      gl.uniform1i(uniform("uCount"), placed.length);
      gl.uniform1f(uniform("uLines"), Math.round(density));
      gl.uniform1f(uniform("uFlow"), still ? 0 : flow);
      ["uInk", "uOut", "uIn"].forEach((name, i) => gl.uniform4fv(uniform(name), colors[i] ?? [1, 1, 1, 1]));
      return flow > 0;
    },
  });

  const place = (id: string, x: number, y: number) => {
    const to = { x: clamp(x, 4, 96), y: clamp(y, 6, 94) };
    setMoved((all) => ({ ...all, [id]: to }));
    onMove?.(id, to.x, to.y);
  };
  const drag = (id: string) => (e: PointerEvent) => {
    const box = host.current?.getBoundingClientRect();
    if (!box || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    place(id, ((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100);
  };
  const steer = ({ id, x, y }: FieldPole) => (e: KeyboardEvent) => {
    const by = e.shiftKey ? 8 : 2;
    const move = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
    if (!move) return;
    e.preventDefault();
    place(id, x + (move[0] ?? 0), y + (move[1] ?? 0));
  };

  return (
    <div {...rest} ref={host} role="group" aria-label={label ?? words.field} className={`[:where(&)]:relative isolate overflow-hidden ${className}`}>
      {placed.map((pole) => (
        <button
          key={pole.id}
          type="button"
          aria-label={words.pole(pole.label ?? pole.id, `${pole.charge > 0 ? "+" : ""}${pole.charge}`)}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={drag(pole.id)}
          onKeyDown={steer(pole)}
          style={{ left: `${pole.x}%`, top: `${pole.y}%` }}
          className="group absolute z-10 grid size-11 -translate-1/2 cursor-grab touch-none place-items-center rounded-full active:cursor-grabbing"
        >
          <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full border font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-none transition-[scale] duration-(--sr-dur-quick) group-hover:scale-125 group-active:scale-110 ${pole.charge < 0 ? "border-(--sr-ink-2) bg-(--sr-paper) text-(--sr-ink)" : "border-(--sr-ink) bg-(--sr-ink) text-(--sr-paper)"}`}>
            {pole.charge < 0 ? "−" : "+"}
          </span>
          {pole.label && (
            <span aria-hidden="true" className="absolute top-full -mt-1 rounded-(--sr-radius-control) bg-(--sr-paper)/80 px-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2)">
              {pole.label}
            </span>
          )}
        </button>
      ))}
      {!live && <span aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(90deg,var(--sr-rule)_0_1px,transparent_1px_28px)]" />}
    </div>
  );
}
