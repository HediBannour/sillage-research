import { useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { renderOf } from "~/lib/lang";

/** La personne demande d'économiser ses données : les images fixes lui suffisent. */
export const sparing = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * Un film se charge quand il approche, joue quand il se voit et s'arrête dès qu'il sort. Arrêté à la main, il le reste.
 * Son adresse attend dans `data-film` : WebKit télécharge tout film qui a la sienne, même avec `preload="none"`.
 */
export function useScreening(ref: RefObject<HTMLVideoElement | null>, on: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on || sparing()) return;
    /** Une seule fois : redonner son adresse à un film couperait la lecture qui commence. */
    const load = () => {
      if (el.dataset.film && !el.src) el.src = renderOf(el.dataset.film);
      el.preload = "auto";
    };
    const near = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      load();
      near.disconnect();
    }, { rootMargin: "500px 0px" });
    let wanted = true;
    const seen = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        // Une carte déjà à l'écran peut se voir avant d'avoir approché : l'ordre des deux signaux n'est pas garanti.
        load();
        // Un navigateur peut refuser : batterie basse, onglet caché. L'affiche est toujours là.
        if (wanted) el.play().catch(() => {});
      } else {
        wanted = !el.paused || el.played.length === 0;
        el.pause();
      }
    }, { threshold: 0.3 });
    near.observe(el);
    seen.observe(el);
    return () => {
      near.disconnect();
      seen.disconnect();
      el.pause();
    };
  }, [ref, on]);
}

interface ClipProps {
  /** Le film, dans « renders ». */
  file: string;
  className?: string;
}

/**
 * Le film muet d'une carte, tourné par scripts/make-films.mjs et posé sur son affiche.
 * Mouvement réduit, économie de données ou film qui ne part pas : l'affiche reste.
 */
export function Clip({ file, className = "" }: ClipProps) {
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion(video);
  const [playing, setPlaying] = useState(false);
  useScreening(video, !reduced);
  return (
    <video
      ref={video}
      data-film={file}
      muted
      loop
      playsInline
      disablePictureInPicture
      preload="none"
      aria-hidden="true"
      onPlaying={() => setPlaying(true)}
      className={`pointer-events-none absolute inset-0 size-full object-cover object-top transition-opacity duration-(--sr-dur-slow) ${playing && !reduced ? "" : "opacity-0"} ${className}`}
    />
  );
}
