"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d, type Rgba, type Surface } from "@/lib/sillage/canvas-surface";

export interface BorderBeamProps extends Omit<ComponentProps<"span">, "aria-hidden" | "children"> {
  /**
   * Allume le trait. À l'extinction il s'efface, il ne se coupe pas.
   * @default true
   */
  active?: boolean;
  /** Avancement de 0 à 1. S'il est fourni, le trait mesure au lieu de tourner. */
  value?: number;
  /**
   * Vitesse en pixels par seconde : identique sur un bouton et sur un grand panneau.
   * @default 170
   */
  speed?: number;
  /**
   * Longueur de la traînée, en pixels.
   * @default 150
   */
  length?: number;
  /**
   * Épaisseur du trait, en pixels.
   * @default 1.5
   */
  thickness?: number;
  /**
   * Couleur de la traînée. La tête est toujours plus chaude : elle tire vers le jour.
   * @default "amber"
   */
  tone?: keyof typeof TONES;
}

const TONES = {
  amber: "--sr-amber",
  ember: "--sr-ember",
  ice: "--sr-ice",
  ink: "--sr-ink",
  good: "--sr-good",
  warn: "--sr-warn",
  bad: "--sr-bad",
} as const;

/** Une part entre 0 et 1. Un avancement sans total, 0 sur 0, compte zéro. */
const shareOf = (value: number) => (value > 0 ? Math.min(1, value) : 0);

/** Point à l'abscisse curviligne `s` d'un rectangle arrondi, dans le sens horaire depuis le haut. */
function pointAt(s: number, w: number, h: number, r: number): [number, number] {
  const arc = (Math.PI / 2) * r;
  const sides: [number, (d: number) => [number, number]][] = [
    [w - 2 * r, (d) => [r + d, 0]],
    [arc, (d) => [w - r + r * Math.sin(d / r), r - r * Math.cos(d / r)]],
    [h - 2 * r, (d) => [w, r + d]],
    [arc, (d) => [w - r + r * Math.cos(d / r), h - r + r * Math.sin(d / r)]],
    [w - 2 * r, (d) => [w - r - d, h]],
    [arc, (d) => [r - r * Math.sin(d / r), h - r + r * Math.cos(d / r)]],
    [h - 2 * r, (d) => [0, h - r - d]],
    [arc, (d) => [r - r * Math.cos(d / r), r - r * Math.sin(d / r)]],
  ];
  for (const [size, place] of sides) {
    if (s <= size) return place(s);
    s -= size;
  }
  return [r, 0];
}

/**
 * Trait de lumière qui suit exactement la bordure de son parent (positionné, rayon compris).
 * À poser en dernier enfant. Purement visuel : l'état doit aussi être écrit dans l'interface.
 */
export function BorderBeam({
  active = true,
  value,
  speed = 170,
  length = 150,
  thickness = 1.5,
  tone = "amber",
  ref,
  className = "",
  style,
  ...rest
}: BorderBeamProps) {
  const host = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLSpanElement, []);
  const surface = useRef<Surface | null>(null);
  const reduced = useReducedMotion(host);
  const props = useRef({ active, value, speed, length, thickness, reduced });

  useEffect(() => {
    props.current = { active, value, speed, length, thickness, reduced };
    surface.current?.invalidate();
  }, [active, value, speed, length, thickness, reduced]);

  useEffect(() => {
    const el = host.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    let parentRadius = 0;
    let asked = 0;
    // La bordure du parent est hors de sa zone de positionnement : on la recouvre exactement. Relue deux fois par seconde : un thème change les arrondis.
    const measure = () => {
      const frame = getComputedStyle(parent);
      el.style.inset = `-${frame.borderTopWidth}`;
      parentRadius = parseFloat(frame.borderTopLeftRadius) || 0;
    };
    measure();

    let head = 0;
    let level = 0;
    let shown = shareOf(props.current.value ?? 0);
    const handle = mountCanvas2d(el, {
      colors: ["--beam", "--sr-day"],
      draw: (ctx, { width, height, dpr, delta, colors }) => {
        const { active, value, speed, length, thickness, reduced } = props.current;
        if (asked++ % 30 === 0) measure();
        const goal = active ? 1 : 0;
        level = reduced ? goal : level + (goal - level) * (1 - Math.exp(-delta * 9));
        if (Math.abs(goal - level) < 0.01) level = goal;
        if (level === 0) return false;

        const half = thickness / 2;
        const w = width / dpr - thickness;
        const h = height / dpr - thickness;
        const r = Math.max(0.01, Math.min(parentRadius - half, w / 2, h / 2));
        const perimeter = 2 * (w + h) - 8 * r + 2 * Math.PI * r;
        const tail: Rgba = colors[0] ?? [0, 0, 0, 1];
        const hot = colors[1] ?? tail;
        /** Couleur à `heat` de la tête : 1 au front, 0 au bout de la traînée. */
        const tint = (heat: number) => `rgb(${tail.slice(0, 3).map((c, i) => Math.round((c + ((hot[i] ?? c) - c) * heat) * 255)).join(" ")})`;
        ctx.setTransform(dpr, 0, 0, dpr, half * dpr, half * dpr);
        ctx.lineWidth = thickness;
        ctx.lineCap = "round";
        ctx.strokeStyle = tint(0);

        const trace = (from: number, to: number) => {
          const steps = Math.max(1, Math.ceil((to - from) / 3));
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const s = from + ((to - from) * i) / steps;
            ctx.lineTo(...pointAt(((s % perimeter) + perimeter) % perimeter, w, h, r));
          }
          ctx.stroke();
        };

        if (value !== undefined) {
          const target = shareOf(value);
          shown = reduced ? target : shown + (target - shown) * (1 - Math.exp(-delta * 10));
          if (Math.abs(target - shown) < 0.001) shown = target;
          ctx.globalAlpha = level;
          if (shown > 0) trace(0, shown * perimeter * 0.9999);
          return shown !== target || level !== goal;
        }
        if (reduced) {
          ctx.globalAlpha = 0.75;
          trace(0, perimeter * 0.9999);
          return false;
        }
        head = (head + speed * delta) % perimeter;
        const reach = Math.min(length, perimeter * 0.45);
        const pieces = Math.ceil(reach / 4);
        ctx.lineCap = "butt";
        for (let i = 0; i < pieces; i++) {
          const near = i / pieces;
          ctx.globalAlpha = level * (1 - near) ** 1.6;
          ctx.strokeStyle = tint((1 - near) ** 5);
          trace(head - reach * ((i + 1) / pieces), head - reach * near + 0.3);
        }
        return true;
      },
    });
    surface.current = handle;
    return () => {
      handle?.destroy();
      surface.current = null;
    };
  }, []);

  return (
    <span
      {...rest}
      ref={host}
      aria-hidden="true"
      className={`pointer-events-none [:where(&)]:absolute [:where(&)]:inset-0 ${className}`}
      style={{ ["--beam" as string]: `var(${TONES[tone]})`, ...style }}
    />
  );
}
