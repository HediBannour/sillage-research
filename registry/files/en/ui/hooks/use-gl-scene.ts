import { useEffect, useRef, useState, type RefObject } from "react";
import { mountGlSurface, type GlFrame, type Surface } from "@/lib/sillage/canvas-surface";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface SceneFrame extends GlFrame {
  /** True in reduced motion: the scene draws a single frame, at time `STILL`. */
  still: boolean;
  /** Damped pointer, from -1 to 1 from the center. `over` goes from 0 (absent) to 1 (present). */
  pointer: { x: number; y: number; over: number; speed: number };
}

interface SceneOptions {
  fragment: string;
  /** Four CSS variables at most, read as colors. */
  colors?: string[];
  maxDpr?: number;
  /** Element that listens to the pointer, if it is not `host`: a tilted card, for example. */
  area?: RefObject<HTMLElement | null>;
  /** Sets the scene's own uniforms. Returns false to stop when nothing moves any more. */
  draw: (frame: SceneFrame) => boolean;
}

/** The moment chosen for the still image: the scene has already taken shape. */
const STILL = 7.3;

/**
 * Mounts a shader in `host` and gives it what every scene asks for:
 * `uRes`, `uDpr`, `uTime` and `uPointer` (x, y, presence). Returns `false` as long as nothing is displayed.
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
