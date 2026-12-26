import { useEffect, useRef, type RefObject } from "react";
import { scrollPort } from "@/lib/sillage/scroll-port";

/** Où en est un élément dans le cadre qui défile autour de lui. */
export interface Passage {
  /** Sa traversée : 0 quand il va entrer par le bas, 1 quand il vient de sortir par le haut. */
  cross: number;
  /** Sa tenue, s'il est plus haut que le cadre : 0 quand son haut arrive en haut, 1 quand son bas arrive en bas. */
  hold: number;
  /** Hauteur du cadre, en pixels. */
  view: number;
}

/**
 * Appelle `paint` quand le défilement déplace l'élément, une fois par image au plus.
 * Rien ne repasse par React : `paint` pose une variable CSS, et le navigateur fait le reste.
 */
export function usePassage(ref: RefObject<HTMLElement | null>, paint: (at: Passage, el: HTMLElement) => void) {
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const port = scrollPort(el);
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const top = port ? port.getBoundingClientRect().top : 0;
      const view = port ? port.clientHeight : window.innerHeight;
      const share = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 10_000) / 10_000;
      latest.current({ cross: share((top + view - box.top) / (view + box.height)), hold: share((top - box.top) / Math.max(1, box.height - view)), view }, el);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    const observer = new ResizeObserver(ask);
    observer.observe(el);
    if (port) observer.observe(port);
    // En capture, on entend la page comme n'importe quel cadre.
    window.addEventListener("scroll", ask, { capture: true, passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask, { capture: true });
      window.removeEventListener("resize", ask);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/** De 0 à 1 entre deux moments, avec un départ et une arrivée doux. */
export function between(at: number, from: number, to: number): number {
  const t = Math.max(0, Math.min(1, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
