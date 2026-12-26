"use client";

import type { ComponentProps, ReactNode } from "react";

export interface AccordionItem {
  id: string;
  title: string;
  /** Précision courte, à droite du titre. */
  aside?: string;
  content: ReactNode;
}

export interface FluidAccordionProps extends Omit<ComponentProps<"div">, "children"> {
  /** Les questions et leurs réponses, dans l'ordre. */
  items: readonly AccordionItem[];
  /**
   * Nom du groupe : ouvrir une ligne ferme les autres. Sans nom, plusieurs lignes restent ouvertes.
   */
  name?: string;
  /** Ligne ouverte au départ. */
  defaultOpen?: string;
  /** Niveau de titre des lignes, pour une foire aux questions. Sans lui, un texte simple. */
  level?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

/** Des lignes qui s'ouvrent à la hauteur exacte de leur contenu. Aucun JavaScript : c'est l'élément details du navigateur. */
export function FluidAccordion({ items, name, defaultOpen, level, className = "", ...rest }: FluidAccordionProps) {
  const Title = level ? (`h${level}` as const) : "span";
  return (
    <div {...rest} className={`border-t border-(--sr-rule) text-(--sr-ink) [interpolate-size:allow-keywords] ${className}`}>
      {items.map((item) => (
        <details
          key={item.id}
          name={name}
          open={item.id === defaultOpen}
          className="group/line border-b border-(--sr-rule) details-content:h-0 details-content:overflow-clip details-content:opacity-0 details-content:transition-[height,opacity,content-visibility] details-content:transition-discrete details-content:duration-(--sr-dur-slow) details-content:ease-(--sr-ease-enter) open:details-content:h-auto open:details-content:opacity-100"
        >
          <summary className="group/head flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-(--sr-radius-control) py-3 outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
            <Title className="min-w-0 flex-1 text-(length:--sr-text-base)/[1.55] font-medium text-balance decoration-(--sr-edge) underline-offset-4 group-hover/head:underline">{item.title}</Title>
            {item.aside && <span className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{item.aside}</span>}
            {/* Un plus qui devient un moins : la barre verticale se couche. */}
            <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M3 8h10" />
              <path d="M8 3v10" className="origin-center transition-[rotate] duration-(--sr-dur-slow) ease-(--sr-ease-enter) group-open/line:rotate-90" />
            </svg>
          </summary>
          <div className="max-w-prose pe-8 pb-5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
