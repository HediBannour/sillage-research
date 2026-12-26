"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d } from "@/lib/sillage/canvas-surface";

export interface KineticDotMatrixProps extends Omit<ComponentProps<"div">, "aria-hidden" | "children"> {
  /**
   * Écart entre deux points au premier plan, en pixels.
   * @default 26
   */
  gap?: number;
  /**
   * Force de la vague laissée par le pointeur. Plus il va vite, plus elle est haute.
   * @default 1
   */
  force?: number;
  /**
   * Temps que met l'eau à se calmer, de 0 (tout de suite) à 1 (longtemps).
   * @default 0.6
   */
  memory?: number;
  /**
   * Inclinaison de la nappe : 0 vue de dessus, 1 presque à plat.
   * @default 0.62
   */
  tilt?: number;
  /**
   * Houle de fond, quand personne ne touche. 0 pour une nappe immobile.
   * @default 0.35
   */
  swell?: number;
  className?: string;
}

const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** Au-delà, la nappe coûterait plus qu'elle ne montre : ses points s'écartent sur un très grand écran, elle le couvre toujours. */
const MOST_COLS = 220;
const MOST_ROWS = 110;
/** Pas de calcul de l'onde, en secondes : fixe, pour que la vague soit la même à 60 et à 120 images par seconde. */
const STEP = 1 / 60;

/** Une nappe de points en perspective. Le pointeur y laisse un sillage, comme un doigt dans l'eau. */
export function KineticDotMatrix({ gap = 26, force = 1, memory = 0.6, tilt = 0.62, swell = 0.35, className = "", ref, ...rest }: KineticDotMatrixProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const reduced = useReducedMotion(host);
  const options = useRef({ force, memory, swell });
  const wake = useRef<() => void>(undefined);

  useEffect(() => {
    options.current = { force, memory, swell };
    wake.current?.();
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cols = 0;
    let rows = 0;
    let now = new Float32Array(0);
    let before = new Float32Array(0);
    let pending = 0;
    let energy = 0;
    // Dernier passage du pointeur, en cases de la nappe.
    let touch: { x: number; y: number } | null = null;
    let view = { width: 1, height: 1, dpr: 1 };
    /** Écart des points, moitié de la largeur et première rangée, dans le repère de la nappe. Le dessin et le pointeur partagent les mêmes. */
    let mesh = { step: 1, half: 1, top: 0 };
    const flat = clamp(tilt) * 1.2;
    const [sin, cos] = [Math.sin(flat), Math.cos(flat)];
    const depth = 1.7;

    /** Case de la nappe sous un point de l'écran : la projection, à l'envers. */
    const cellAt = (px: number, py: number) => {
      const unit = view.width / 2;
      const sx = (px - view.width / 2) / unit;
      const sy = (py - view.height / 2) / unit;
      // Penchée dans un cadre haut, la nappe passe derrière l'horizon : au-delà, il n'y a plus de case à trouver.
      const y = (sy * depth) / Math.max(0.28, cos + sy * sin);
      const z = depth - y * sin;
      return { x: sx * z, y };
    };

    const surface = mountCanvas2d(el, {
      colors: ["--sr-ink"],
      draw: (context, { width, height, dpr, time, delta, colors }) => {
        view = { width, height, dpr };
        const reach = cellAt(0, 0);
        const near = cellAt(0, height);
        const side = Math.max(1, Math.abs(reach.x), Math.abs(near.x));
        const step = Math.max((gap * dpr * 2) / width, (side * 2) / (MOST_COLS - 3));
        const halfX = side + step;
        const bottom = near.y + step;
        // Trop de rangées : ce sont les plus lointaines qui manquent, jamais celles du premier plan.
        const top = Math.max(reach.y - step, bottom - MOST_ROWS * step);
        mesh = { step, half: halfX, top };
        const wantedCols = Math.min(MOST_COLS, Math.ceil((halfX * 2) / step) + 1);
        const wantedRows = Math.min(MOST_ROWS, Math.ceil((bottom - top) / step) + 1);
        if (wantedCols !== cols || wantedRows !== rows) {
          [cols, rows] = [wantedCols, wantedRows];
          [now, before] = [new Float32Array(cols * rows), new Float32Array(cols * rows)];
        }
        const { memory: keep, swell: breath } = options.current;
        const loss = 0.93 + clamp(keep) * 0.062;
        // L'équation d'onde sur la grille : chaque point suit la moyenne de ses voisins.
        for (pending = Math.min(pending + delta, 0.05); !reduced && pending >= STEP; pending -= STEP) {
          energy = 0;
          for (let y = 1; y < rows - 1; y++) {
            for (let x = 1; x < cols - 1; x++) {
              const i = y * cols + x;
              const around = (now[i - 1] ?? 0) + (now[i + 1] ?? 0) + (now[i - cols] ?? 0) + (now[i + cols] ?? 0);
              const value = (around / 2 - (before[i] ?? 0)) * loss * 0.94 + (now[i] ?? 0) * 0.06;
              before[i] = value;
              energy = Math.max(energy, Math.abs(value));
            }
          }
          [now, before] = [before, now];
        }

        context.clearRect(0, 0, width, height);
        const ink = colors[0] ?? [1, 1, 1, 1];
        context.fillStyle = `rgb(${ink.slice(0, 3).map((c) => Math.round(c * 255)).join(" ")})`;
        const unit = width / 2;
        const clock = reduced ? 2.4 : time;
        for (let row = 0; row < rows; row++) {
          const y = top + row * step;
          for (let col = 0; col < cols; col++) {
            const x = -halfX + col * step;
            const lift = (now[row * cols + col] ?? 0) + breath * 0.16 * (Math.sin(x * 3.1 + clock * 0.8 + y * 1.7) + Math.sin(y * 4.3 - clock * 0.6));
            // Rotation autour de l'axe horizontal, puis projection : le relief vient de là, pas d'une ombre.
            const rise = lift * 0.22;
            const py = y * cos - rise * sin;
            const pz = depth - y * sin - rise * cos;
            const scale = 1 / Math.max(0.25, pz);
            const sx = width / 2 + x * scale * unit;
            const sy = height / 2 + py * scale * unit;
            if (sx < -9 || sy < -9 || sx > width + 9 || sy > height + 9) continue;
            const crest = clamp(0.5 + lift * 1.35);
            const size = dpr * clamp(scale * depth * (0.55 + crest * 1.7), 0.4, 4.2);
            context.globalAlpha = clamp((0.16 + crest * crest * 1.7) * clamp(scale * depth * 1.2 - 0.36));
            // Un disque quand il se voit, un carré quand il ferait moins d'un pixel et demi.
            if (size < dpr) context.fillRect(sx - size, sy - size, size * 2, size * 2);
            else {
              context.beginPath();
              context.arc(sx, sy, size, 0, Math.PI * 2);
              context.fill();
            }
          }
        }
        context.globalAlpha = 1;
        return !reduced && (options.current.swell > 0 || energy > 0.004);
      },
    });
    wake.current = () => surface?.invalidate();

    const push = (e: PointerEvent) => {
      if (!cols) return;
      const box = el.getBoundingClientRect();
      const at = cellAt((e.clientX - box.left) * view.dpr, (e.clientY - box.top) * view.dpr);
      const to = { x: (at.x + mesh.half) / mesh.step, y: (at.y - mesh.top) / mesh.step };
      const from = touch ?? to;
      const travel = Math.hypot(to.x - from.x, to.y - from.y);
      const hits = Math.min(12, Math.max(1, Math.ceil(travel)));
      const power = clamp(0.12 + travel * 0.16, 0, 0.75) * options.current.force;
      for (let hit = 1; hit <= hits; hit++) {
        const cx = from.x + ((to.x - from.x) * hit) / hits;
        const cy = from.y + ((to.y - from.y) * hit) / hits;
        for (let y = Math.max(1, Math.floor(cy - 2)); y <= Math.min(rows - 2, cy + 2); y++) {
          for (let x = Math.max(1, Math.floor(cx - 2)); x <= Math.min(cols - 2, cx + 2); x++) {
            const near = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 1.6);
            const i = y * cols + x;
            now[i] = clamp((now[i] ?? 0) + near * power * 0.5, -1.2, 1.2);
          }
        }
      }
      touch = to;
      surface?.invalidate();
    };
    const lift = () => (touch = null);
    if (!reduced) {
      el.addEventListener("pointermove", push);
      el.addEventListener("pointerdown", push);
      el.addEventListener("pointerleave", lift);
    }
    return () => {
      el.removeEventListener("pointermove", push);
      el.removeEventListener("pointerdown", push);
      el.removeEventListener("pointerleave", lift);
      surface?.destroy();
    };
  }, [gap, tilt, reduced]);

  return <div {...rest} ref={host} aria-hidden="true" className={`[:where(&)]:relative overflow-hidden ${className}`} />;
}
