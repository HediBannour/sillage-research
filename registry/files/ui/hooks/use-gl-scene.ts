import { useEffect, useRef, useState, type RefObject } from "react";
import { mountGlSurface, type GlFrame, type Surface } from "@/lib/sillage/canvas-surface";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface SceneFrame extends GlFrame {
  /** Vrai en mouvement réduit : la scène ne dessine qu'une image, au temps `STILL`. */
  still: boolean;
  /** Pointeur amorti, de -1 à 1 depuis le centre. `over` va de 0 (absent) à 1 (présent). */
  pointer: { x: number; y: number; over: number; speed: number };
}

interface SceneOptions {
  fragment: string;
  /** Quatre variables CSS au plus, lues comme couleurs. */
  colors?: string[];
  maxDpr?: number;
  /** Élément qui écoute le pointeur, si ce n'est pas `host` : une carte inclinée, par exemple. */
  area?: RefObject<HTMLElement | null>;
  /** Pose les uniformes propres à la scène. Renvoie false pour s'arrêter quand plus rien ne bouge. */
  draw: (frame: SceneFrame) => boolean;
}

/** L'instant choisi pour l'image fixe : la scène y est déjà formée. */
const STILL = 7.3;

/**
 * Monte un shader dans `host` et lui donne ce que toutes les scènes demandent :
 * `uRes`, `uDpr`, `uTime` et `uPointer` (x, y, présence). Rend `false` tant que rien n'est affiché.
 */
export function useGlScene(host: RefObject<HTMLElement | null>, { fragment, colors, maxDpr, area, draw }: SceneOptions): boolean {
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  const surface = useRef<Surface | null>(null);
  const latest = useRef(draw);
  const palette = colors?.join(" ") ?? "";

  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const zone = area?.current ?? el;
    const goal = { x: 0, y: 0, over: 0 };
    const pointer = { x: 0, y: 0, over: 0, speed: 0 };
    const handle = mountGlSurface(el, {
      fragment,
      maxDpr,
      colors: palette ? palette.split(" ") : [],
      onLive: setLive,
      draw: (frame) => {
        const { gl, uniform, width, height, dpr, delta } = frame;
        const ease = reduced ? 0 : 1 - Math.exp(-delta * 7);
        const step = { x: (goal.x - pointer.x) * ease, y: (goal.y - pointer.y) * ease };
        pointer.x += step.x;
        pointer.y += step.y;
        pointer.over += (goal.over - pointer.over) * ease;
        pointer.speed = Math.hypot(step.x, step.y) / Math.max(delta, 1e-3);
        const time = reduced ? STILL : frame.time;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uDpr"), dpr);
        gl.uniform1f(uniform("uTime"), time);
        gl.uniform3f(uniform("uPointer"), pointer.x, pointer.y, pointer.over);
        const more = latest.current({ ...frame, time, still: reduced, pointer });
        const settling = Math.abs(goal.over - pointer.over) + Math.hypot(goal.x - pointer.x, goal.y - pointer.y) > 0.004;
        return !reduced && (more || settling);
      },
    });
    surface.current = handle;
    const move = (e: globalThis.PointerEvent) => {
      const box = zone.getBoundingClientRect();
      goal.x = ((e.clientX - box.left) / box.width) * 2 - 1;
      goal.y = 1 - ((e.clientY - box.top) / box.height) * 2;
      goal.over = 1;
      handle?.invalidate();
    };
    const leave = () => {
      goal.over = goal.x = goal.y = 0;
      handle?.invalidate();
    };
    if (!reduced) {
      zone.addEventListener("pointermove", move);
      zone.addEventListener("pointerleave", leave);
    }
    return () => {
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
      handle?.destroy();
      surface.current = null;
      setLive(false);
    };
  }, [host, area, fragment, palette, maxDpr, reduced]);

  return live;
}
