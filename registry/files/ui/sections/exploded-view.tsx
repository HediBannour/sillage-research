"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { between, usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface ExplodedLayer {
  id: string;
  title: string;
  /** Ce que cette couche apporte, en une phrase. */
  text: string;
  /** La couche elle-même, dessinée à plat dans un carré. Son fond transparent laisse voir celles du dessous. */
  scene: ReactNode;
}

export interface ExplodedViewProps extends Omit<ComponentProps<"section">, "title"> {
  /** Titre de la section. */
  title: string;
  /** Trois à six couches, de la plus basse à la plus haute. */
  layers: readonly ExplodedLayer[];
  /**
   * Écart entre deux couches une fois séparées, en part de leur largeur.
   * @default 0.2
   */
  gap?: number;
  /**
   * Longueur de défilement par couche, en hauteurs de fenêtre.
   * @default 0.5
   */
  length?: number;
  className?: string;
}

/** Un objet qui se démonte au défilement : ses couches s'écartent, et chacune se nomme quand vient son tour. */
export function ExplodedView({ title, layers, gap = 0.2, length = 0.5, className = "", style, ref, ...rest }: ExplodedViewProps) {
  const track = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => track.current as HTMLElement, []);
  const reduced = useReducedMotion(track);
  const [step, setStep] = useState(-1);
  const count = layers.length;
  usePassage(track, ({ hold }, el) => {
    // Démonté d'abord, nommé ensuite : à la fin, tout se referme et l'objet est de nouveau entier.
    el.style.setProperty("--apart", String(reduced ? 1 : between(hold, 0, 0.22) - between(hold, 0.9, 1)));
    setStep(reduced ? -1 : hold < 0.16 || hold > 0.93 ? -1 : Math.min(count - 1, Math.floor(((hold - 0.16) / 0.77) * count)));
  });
  return (
    <section
      {...rest}
      ref={track}
      className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) [--apart:0] ${className}`}
      style={{ ...(reduced ? {} : { height: `calc(${count * length + 1.4} * var(--story-view, 100svh))` }), ...style }}
    >
      <div className={`grid items-center gap-x-10 overflow-hidden p-6 @container sm:p-10 ${reduced ? "" : "sticky top-0 h-(--story-view,100dvh)"} [grid-template:auto_minmax(0,1fr)_auto/minmax(0,1fr)] md:[grid-template:auto_minmax(0,1fr)/minmax(0,1.5fr)_minmax(14rem,1fr)]`}>
        <h2 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight text-balance md:col-span-2">{title}</h2>
        <div aria-hidden="true" className="grid h-full min-h-48 place-items-center [--side:min(68cqw,60cqh)] [container-type:size] md:[--side:min(68cqw,74cqh)] [perspective:160cqmin]">
          <div className="relative aspect-square w-(--side) [transform-style:preserve-3d] [transform:rotateX(calc(18deg_+_40deg*var(--apart)))_rotateZ(calc(-38deg*var(--apart)))_scale(calc(1.1_-_0.28*var(--apart)))] rtl:[transform:rotateX(calc(18deg_+_40deg*var(--apart)))_rotateZ(calc(38deg*var(--apart)))_scale(calc(1.1_-_0.28*var(--apart)))]">
            {layers.map((layer, i) => (
              <div
                key={layer.id}
                className={`absolute inset-0 [transform-style:preserve-3d] [transform:translateZ(calc((var(--i)_-_var(--mid))*var(--gap)*var(--side)*var(--apart)))]`}
                style={{ "--i": i, "--mid": (count - 1) / 2, "--gap": gap } as CSSProperties}
              >
                <div className={`size-full transition-[opacity,filter,transform] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${step < 0 ? "" : i === step ? "[transform:translateZ(18px)]" : "opacity-40 grayscale"}`}>{layer.scene}</div>
              </div>
            ))}
          </div>
        </div>
        {/* De haut en bas comme les couches : la plus haute est nommée en premier à l'œil, la plus basse vient en premier dans l'histoire. */}
        <ol className="flex flex-col-reverse self-center">
          {layers.map((layer, i) => (
            <li key={layer.id} aria-current={i === step ? "step" : undefined} className={`border-t border-(--sr-rule) py-3 transition-colors duration-(--sr-dur-base) ${step < 0 || i === step ? "text-(--sr-ink)" : "text-(--sr-ink-3)"}`}>
              <h3 className="font-medium">{layer.title}</h3>
              <div className={`grid transition-[grid-template-rows,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${reduced || i === step ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0 md:opacity-100 md:grid-rows-[1fr]"}`}>
                <p className={`overflow-hidden text-(length:--sr-text-sm)/[1.45] ${i === step || step < 0 ? "text-(--sr-ink-2)" : ""}`}>{layer.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
