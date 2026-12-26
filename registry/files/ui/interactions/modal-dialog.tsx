"use client";

import { useEffect, useId, useImperativeHandle, useRef, type ComponentProps, type ReactNode } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { openDialog } from "@/lib/sillage/open-dialog";

export interface ModalDialogProps extends Omit<ComponentProps<"dialog">, "aria-describedby" | "aria-labelledby" | "children" | "onCancel" | "onClick" | "onClose" | "onKeyDown" | "onPointerDown" | "open" | "title"> {
  open: boolean;
  /** Échap, la croix ou un clic sur le fond demandent la fermeture. */
  onOpenChange: (open: boolean) => void;
  /** Titre de la fenêtre, lu à son ouverture. */
  title: string;
  /** Ce qui va se passer, avant les boutons. */
  description?: ReactNode;
  /** Le contenu, entre le titre et les boutons. */
  children?: ReactNode;
  /** Les boutons, du plus discret au plus important. */
  actions?: ReactNode;
  /**
   * Un clic à côté ferme. À couper quand une saisie serait perdue.
   * @default true
   */
  light?: boolean;
  /** Reste dans le parent positionné, sans bloquer la page. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { close: "Fermer" };

/** Une fenêtre qui naît du bouton qui l'ouvre et y retourne. Le reste de la page attend, sans bouger. */
export function ModalDialog({ open, onOpenChange, title, description, children, actions, light = true, contained = false, labels, className = "", ref, ...rest }: ModalDialogProps) {
  const words = { ...LABELS, ...labels };
  const dialog = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => dialog.current as HTMLDialogElement, []);
  const id = useId();
  const pressed = useRef(false);
  const close = () => onOpenChange(false);
  usePageHold(open && !contained);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!open) {
      if (el.open) el.close();
      // Le bouton d'origine a pu partir. Sans lui, le focus resterait dans une fenêtre qui s'efface, où Entrée referait le geste.
      if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return;
    }
    // Montrée dans une zone inerte, la fenêtre ne prend pas le focus : elle n'a rien à rendre.
    const source = el.closest("[inert]") ? null : document.activeElement;
    // Le point de départ : le centre du bouton, dans le repère de la fenêtre.
    const from = source instanceof HTMLElement && source !== document.body ? source.getBoundingClientRect() : null;
    openDialog(el, contained);
    const box = el.getBoundingClientRect();
    if (from) el.style.transformOrigin = `${from.x + from.width / 2 - box.x}px ${from.y + from.height / 2 - box.y}px`;
    return () => {
      if (source instanceof HTMLElement && source.isConnected) source.focus({ preventScroll: true });
    };
  }, [open, contained]);

  return (
    <dialog
      {...rest}
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-text` : undefined}
      onCancel={(e) => {
        // Un sélecteur de fichiers annulé, dans la fenêtre, envoie le même évènement : la saisie ne doit pas partir avec lui.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      // Un clic commencé dedans et relâché dehors, en sélectionnant du texte, ne ferme pas.
      onPointerDown={(e) => void (pressed.current = e.target === e.currentTarget)}
      onClick={(e) => light && pressed.current && e.target === e.currentTarget && close()}
      className={`${contained ? "absolute" : "fixed"} inset-0 m-auto [:where(&)]:h-fit [:where(&)]:max-h-[min(40rem,calc(100%-2rem))] [:where(&)]:w-[min(27rem,calc(100%-2rem))] scale-94 overflow-y-auto overscroll-contain rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) p-0 text-(--sr-ink) opacity-0 shadow-(--sr-float) transition-[opacity,scale,display,overlay] transition-discrete duration-(--sr-dur-base) ease-(--sr-ease-exit) backdrop:bg-(--sr-veil) backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-(--sr-dur-base) open:scale-100 open:opacity-100 open:duration-(--sr-dur-slow) open:ease-(--sr-ease-enter) open:backdrop:opacity-100 starting:open:scale-90 starting:open:opacity-0 starting:open:backdrop:opacity-0 [[data-motion=reduce]_&]:scale-100 motion-reduce:scale-100 ${className}`}
    >
      <div className="p-6">
        <header className="flex items-start justify-between gap-4">
          <h2 id={`${id}-title`} className="text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight text-balance">{title}</h2>
          <button type="button" aria-label={words.close} onClick={close} className="-me-2 -mt-1.5 grid size-10 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </header>
        {description && <div id={`${id}-text`} className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{description}</div>}
        {children && <div className="mt-5">{children}</div>}
        {actions && <footer className="mt-7 flex flex-wrap justify-end gap-2">{actions}</footer>}
      </div>
    </dialog>
  );
}
