"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { usePassage } from "@/hooks/sillage/use-passage";

export interface Chapter {
  id: string;
  title: string;
  text: string;
  /** L'image ou la scène du chapitre. */
  scene: ReactNode;
}

export interface ChapterStackProps extends Omit<ComponentProps<"section">, "title"> {
  /** Trois à six chapitres, dans l'ordre. */
  chapters: readonly Chapter[];
  /**
   * Ce qui reste visible de chaque feuille couverte, en pixels. 0 : rien.
   * @default 14
   */
  peek?: number;
  /**
   * De combien une feuille recule quand la suivante la couvre, de 0 à 0,2.
   * @default 0.06
   */
  recede?: number;
  className?: string;
}

/** Des feuilles qui se posent l'une sur l'autre au défilement. La tranche de chacune reste visible, comme dans un dossier. */
export function ChapterStack({ chapters, peek = 14, recede = 0.06, className = "", style, ref, ...rest }: ChapterStackProps) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  usePassage(root, (_, el) => {
    const sheets = [...el.querySelectorAll<HTMLElement>(":scope > ol > li")];
    // Toutes les lectures d'abord, toutes les écritures ensuite : une seule mise en page par image.
    const boxes = sheets.map((sheet) => sheet.getBoundingClientRect());
    sheets.forEach((sheet, i) => {
      const [own, next] = [boxes[i], boxes[i + 1]];
      const covered = own && next ? Math.max(0, Math.min(1, 1 - (next.top - own.top - peek) / own.height)) : 0;
      sheet.style.setProperty("--covered", covered.toFixed(3));
    });
  });
  return (
    <section {...rest} ref={root} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) ${className}`} style={{ "--recede": recede, ...style } as CSSProperties}>
      <ol className="grid gap-6">
        {chapters.map((chapter, i) => (
          <li key={chapter.id} className="sticky" style={{ top: `calc(var(--stack-top, 1.5rem) + ${i * peek}px)`, height: `calc(var(--story-view, 100svh) - var(--stack-top, 1.5rem) * 2 - ${(chapters.length - 1) * peek}px)`, minHeight: "24rem" }}>
            {/* L'élément collant ne bouge pas : c'est son contenu qui recule, sinon la mesure suivante serait fausse. */}
            <article className="relative grid size-full origin-top overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) [grid-template:minmax(0,1fr)_auto/minmax(0,1fr)] [scale:calc(1_-_var(--covered,0)*var(--recede)*var(--sr-travel))] md:[grid-template:minmax(0,1fr)/minmax(0,1fr)_minmax(0,1.35fr)]">
              <div className="flex flex-col justify-end gap-3 p-6 max-md:row-start-2 sm:p-10">
                <h3 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight text-balance">{chapter.title}</h3>
                <p className="max-w-md text-(--sr-ink-2)">{chapter.text}</p>
              </div>
              <div className="relative min-h-0 overflow-hidden bg-(--sr-card)">{chapter.scene}</div>
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-(--sr-paper) [opacity:calc(var(--covered,0)*0.55)]" />
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
