import { useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type GlFrame, type GlSurfaceOptions, type Surface } from "@/lib/sillage/canvas-surface";
import { BLEED } from "@/lib/sillage/pages/beats";

/** `height` est celle du cadre où la page compose. Le dessin continue `below` pixels plus bas, sous la barre d'un navigateur de téléphone. */
export interface Take extends GlFrame {
  /** Position de lecture, amortie. En mouvement réduit : la section la plus proche, sans trajet. */
  at: number;
  /** Pointeur amorti, de -1 à 1 depuis le milieu de l'écran. */
  pointer: { x: number; y: number };
  /** Mouvement réduit : la scène ne bouge que si la personne change quelque chose. */
  still: boolean;
}
interface FilmOptions extends Pick<GlSurfaceOptions, "fragment" | "maxDpr" | "minDpr" | "floor" | "setup"> {
  /** Lit la position de lecture, avec `useBeats`. */
  read?: () => number;
  /** Pose les uniformes propres à la scène. Renvoie `false` quand plus rien ne bouge. */
  draw: (take: Take) => boolean;
}

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;

/** Le bas du cadre reste à zéro dans le shader, comme s'il n'y avait rien dessous : la suite du dessin a des hauteurs négatives. Un programme que la page compile elle-même passe aussi par là. */
export const framed = (fragment: string) => fragment.replaceAll("gl_FragCoord", "(gl_FragCoord - vec4(0, uBelow, 0, 0))").replace("precision highp float;", "precision highp float;\nuniform float uBelow;");

/** Un shader plein cadre dans `host`, au rythme de la lecture. Il reçoit `uRes`, `uTime`, `uAt` et `uPointer`. */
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
    // En capture : la page peut défiler dans un cadre qui n'est pas la fenêtre.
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
