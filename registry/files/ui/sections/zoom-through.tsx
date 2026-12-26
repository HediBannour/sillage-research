"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { between, usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface ZoomThroughProps extends Omit<ComponentProps<"section">, "title"> {
  /** Le titre, en deux moitiés : elles s'écartent pour laisser passer l'image. */
  title: readonly [before: string, after: string];
  /** L'image, le film ou la scène. Elle est dessinée à sa taille finale, puis découpée : elle reste nette. */
  media: ReactNode;
  /** Ce qui s'affiche sur l'image une fois ouverte. */
  children?: ReactNode;
  /**
   * Part de la largeur occupée par la fenêtre au départ, de 0,1 à 1.
   * @default 0.3
   */
  opening?: number;
  /**
   * Longueur du passage, en hauteurs de fenêtre.
   * @default 1.4
   */
  length?: number;
  className?: string;
}

/** Une petite fenêtre s'ouvre entre les deux moitiés d'un titre, jusqu'à prendre tout l'écran. */
export function ZoomThrough({ title, media, children, opening = 0.3, length = 1.4, className = "", style, ref, ...rest }: ZoomThroughProps) {
  const track = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => track.current as HTMLElement, []);
  const reduced = useReducedMotion(track);
  usePassage(track, ({ hold }, el) => {
    el.style.setProperty("--open", String(reduced ? 1 : between(hold, 0, 0.72)));
    el.style.setProperty("--told", String(reduced ? 1 : between(hold, 0.66, 0.9)));
  });
  const [before, after] = title;
  if (reduced)
    return (
      <section {...rest} ref={track} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) ${className}`} style={style}>
        <h2 className="px-6 py-16 text-center text-(length:--sr-text-3xl)/[var(--sr-display-leading)] font-medium tracking-tight text-balance">{before} {after}</h2>
        <div className="relative h-[min(44rem,80svh)] overflow-hidden *:first:absolute *:first:inset-0">
          <div>{media}</div>
          <div className="relative grid h-full content-end">{children}</div>
        </div>
      </section>
    );
  // Le chemin se compte en `svh` : la barre du navigateur se replie sans décaler la suite de la page.
  return (
    <section {...rest} ref={track} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) [--open:0] [--told:0] ${className}`} style={{ height: `calc(${length + 1} * var(--story-view, 100svh))`, "--from": opening, ...style } as CSSProperties}>
      <div className="sticky top-0 grid place-items-center overflow-hidden [container-type:size]" style={{ height: "var(--story-view, 100dvh)" }}>
        {/* La fenêtre est une découpe : l'image ne change pas de taille, seule sa part visible grandit. */}
        <div className="absolute inset-0 overflow-hidden [clip-path:inset(calc((1_-_var(--open))_*_33%)_calc((1_-_var(--open))_*_(1_-_var(--from))_*_50%)_round_calc((1_-_var(--open))_*_var(--sr-radius-panel)))]">
          <div className="absolute inset-0 [scale:calc(1.3_-_0.3_*_var(--open))]">{media}</div>
        </div>
        <h2 className="pointer-events-none relative grid w-full grid-cols-2 items-center text-[clamp(1.75rem,7.4cqw,7.5rem)] leading-none font-medium tracking-tighter [gap:calc(var(--from)*100cqw_+_3cqw)] max-sm:grid-cols-1 max-sm:gap-[42cqh] max-sm:text-center">
          <span className="text-end max-sm:text-center max-sm:[translate:0_calc(var(--open)*-70cqh)] sm:[translate:calc(var(--open)*-75cqw)_0] sm:rtl:[translate:calc(var(--open)*75cqw)_0]">{before} </span>
          <span className="max-sm:[translate:0_calc(var(--open)*70cqh)] sm:[translate:calc(var(--open)*75cqw)_0] sm:rtl:[translate:calc(var(--open)*-75cqw)_0]">{after}</span>
        </h2>
        {children && <div className="absolute inset-x-0 bottom-0 [opacity:var(--told)] [translate:0_calc((1_-_var(--told))*var(--sr-shift-4))]">{children}</div>}
      </div>
    </section>
  );
}
