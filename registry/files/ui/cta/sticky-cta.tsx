"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface StickyCtaProps extends Omit<ComponentProps<"aside">, "children" | "aria-label"> {
  /** Le bouton principal de la page. La barre n'arrive que lorsqu'il est sorti par le haut. */
  watch: RefObject<HTMLElement | null>;
  /** Là où la barre s'efface : la grille des prix, le pied de page, partout où l'action est déjà sous les yeux. */
  until?: RefObject<HTMLElement | null>;
  /** Ce que l'on rappelle : un nom, un prix. Une ligne. */
  children: ReactNode;
  /** Le même verbe que le bouton principal. */
  action: { label: string; href?: string; onClick?: () => void };
  /** Appelé quand la personne ferme la barre. À vous de retenir son choix. */
  onDismiss?: () => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { region: "Rappel de l’offre", close: "Fermer ce rappel" };

/** Une barre qui rappelle l'action quand le bouton principal n'est plus à l'écran. Elle se retire dès qu'il revient. */
export function StickyCta({ watch, until, children, action, onDismiss, labels, className = "", ref, ...rest }: StickyCtaProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [gone, setGone] = useState(false);
  const [reached, setReached] = useState(false);
  const [closed, setClosed] = useState(false);
  const shown = gone && !reached && !closed;

  useEffect(() => {
    const [bar, main, end] = [root.current, watch.current, until?.current];
    if (!bar || !main) return;
    const port = scrollPort(bar);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Sorti par le haut : on l'a dépassé. Sorti par le bas : on ne l'a pas encore vu.
          const above = entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0);
          if (entry.target === main) setGone(!entry.isIntersecting && above);
          else setReached(entry.isIntersecting || above);
        }
      },
      { root: port },
    );
    observer.observe(main);
    if (end) observer.observe(end);
    return () => observer.disconnect();
  }, [watch, until]);
  useEffect(() => {
    const bar = root.current;
    if (!shown || !bar) return;
    // Un lien atteint au clavier ne doit pas se retrouver sous la barre : le cadre garde sa hauteur en réserve.
    const frame = scrollPort(bar) ?? document.documentElement;
    const before = frame.style.scrollPaddingBottom;
    frame.style.scrollPaddingBottom = `${bar.offsetHeight + 24}px`;
    return () => {
      frame.style.scrollPaddingBottom = before;
    };
  }, [shown]);

  const look = "inline-flex h-11 shrink-0 items-center rounded-(--sr-radius-control) bg-(--sr-mark) px-5 font-medium whitespace-nowrap text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 transition-[background-color,scale] duration-(--sr-dur-tap) hover:bg-(--sr-mark-hover) focus-visible:outline-2 active:scale-(--sr-press)";
  return (
    <aside {...rest} ref={root} aria-label={words.region} inert={!shown} className={`pointer-events-none inset-x-0 bottom-0 z-30 overflow-hidden px-3 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-(--sr-ink) [:where(&)]:fixed ${className}`}>
      <div className={`pointer-events-auto mx-auto flex w-full max-w-3xl items-center gap-3 rounded-(--sr-radius-panel) bg-(--sr-paper) p-2 ps-4 shadow-(--sr-float) sm:ps-5 ${shown ? "[transition:translate_var(--sr-dur-slow)_var(--sr-ease-settle),opacity_var(--sr-dur-quick)]" : "translate-y-[calc(100%+3rem)] opacity-0 [transition:translate_var(--sr-dur-base)_var(--sr-ease-exit),opacity_var(--sr-dur-base)]"}`}>
        <div className="line-clamp-2 min-w-0 flex-1 text-(length:--sr-text-sm)/[1.45] leading-snug sm:text-(length:--sr-text-base)/[1.55]">{children}</div>
        {action.href === undefined ? <button type="button" onClick={action.onClick} className={look}>{action.label}</button> : <a href={action.href} onClick={action.onClick} className={look}>{action.label}</a>}
        <button
          type="button"
          aria-label={words.close}
          onClick={() => {
            setClosed(true);
            onDismiss?.();
          }}
          className="grid size-11 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
        </button>
      </div>
    </aside>
  );
}
