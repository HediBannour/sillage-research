import { useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type GlFrame, type GlSurfaceOptions, type Surface } from "@/lib/sillage/canvas-surface";
import { BLEED } from "@/lib/sillage/pages/beats";

/** `height` is that of the frame the page composes in. The drawing continues `below` pixels further down, under the bar of a phone browser. */
export interface Take extends GlFrame {
  /** Reading position, damped. With reduced motion: the closest section, with no path. */
  at: number;
  /** Damped pointer, from -1 to 1 from the middle of the screen. */
  pointer: { x: number; y: number };
  /** Reduced motion: the scene only moves if the person changes something. */
  still: boolean;
}
interface FilmOptions extends Pick<GlSurfaceOptions, "fragment" | "maxDpr" | "minDpr" | "floor" | "setup"> {
  /** Reads the reading position, with `useBeats`. */
  read?: () => number;
  /** Sets the uniforms specific to the scene. Returns `false` when nothing moves anymore. */
  draw: (take: Take) => boolean;
}

/** The moment shown with reduced motion: the scene has already formed there. */
const FROZEN = 6.4;

/** The bottom of the frame stays at zero in the shader, as if there were nothing below: the rest of the drawing has negative heights. A program that the page compiles itself goes through here too. */
export const framed = (fragment: string) => fragment.replaceAll("gl_FragCoord", "(gl_FragCoord - vec4(0, uBelow, 0, 0))").replace("precision highp float;", "precision highp float;\nuniform float uBelow;");

/** A full-frame shader in `host`, at the pace of the reading. It receives `uRes`, `uTime`, `uAt` and `uPointer`. */
export function useFilm(host: RefObject<HTMLElement | null>, { fragment, maxDpr, minDpr, floor = 40, setup, read, draw }: FilmOptions): "waiting" | "ready" | "unable" {
  const reduced = useReducedMotion(host);
  const [status, setStatus] = useState<"waiting" | "ready" | "unable">("waiting");
  const surface = useRef<Surface | null>(null);
  const latest = useRef({ setup, read, draw });
  useEffect(() => {
    latest.current = { setup, read, draw };
    surface.current?.invalidate();
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    let at = latest.current.read?.() ?? 0;
    const loop = mountGlSurface(el, {
      fragment: framed(fragment),
      bleed: BLEED,
      maxDpr,
      minDpr,
      floor,
      setup: (gl) => latest.current.setup?.(gl),
      onLive: (live) => setStatus(live ? "ready" : "waiting"),
      draw: (frame) => {
        const { gl, uniform, width, below, delta } = frame;
        const height = frame.height - below;
        const aim = latest.current.read?.() ?? 0;
        const ease = reduced ? 1 : 1 - Math.exp(-delta * 7);
        at += ((reduced ? Math.round(aim) : aim) - at) * ease;
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        const time = reduced ? FROZEN : frame.time;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uBelow"), below);
        gl.uniform1f(uniform("uTime"), time);
        gl.uniform1f(uniform("uAt"), at);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        const more = latest.current.draw({ ...frame, height, time, at, pointer, still: reduced });
        const moving = Math.abs(aim - at) > 0.0005 || Math.hypot(goal.x - pointer.x, goal.y - pointer.y) > 0.002;
        return !reduced && (more || moving);
      },
    });
    if (!loop) {
      queueMicrotask(() => setStatus("unable"));
      return;
    }
    surface.current = loop;
    const point = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "touch") return;
      goal.x = (e.clientX / innerWidth) * 2 - 1;
      goal.y = 1 - (e.clientY / innerHeight) * 2;
      loop.invalidate();
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    // In a capture, the page may scroll inside a frame that is not the window.
    document.addEventListener("scroll", loop.invalidate, { passive: true, capture: true });
    return () => {
      removeEventListener("pointermove", point);
      document.removeEventListener("scroll", loop.invalidate, { capture: true });
      loop.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, minDpr, floor, reduced]);

  return status;
}
