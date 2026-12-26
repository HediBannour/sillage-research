"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { openDialog } from "@/lib/sillage/open-dialog";

export interface ExpandingCardProps extends Omit<ComponentProps<"button">, "children" | "onClick" | "title" | "type"> {
  /** Image ou scène partagée par la carte et la fiche. Elle remplit son cadre. */
  media: ReactNode;
  /** Titre, posé sur l'image dans les deux états. */
  title: string;
  /** Une ligne au-dessus du titre : une date, une rubrique. */
  note?: string;
  /** Le contenu de la fiche, montré une fois la carte ouverte. */
  children: ReactNode;
  /**
   * Durée de l'ouverture, en millisecondes.
   * @default 460
   */
  duration?: number;
  /** Reste dans le parent positionné au lieu de couvrir l'écran. */
  contained?: boolean;
  /** Prévient à l'ouverture et à la fermeture. */
  onOpenChange?: (open: boolean) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { close: "Fermer" };

const EASE = "cubic-bezier(0.22, 1, 0.28, 1)";

/** Une carte qui devient la page : l'image et le titre ne quittent jamais l'écran. */
export function ExpandingCard({ media, title, note, children, duration = 460, contained = false, onOpenChange, labels, className = "", ref, style, ...rest }: ExpandingCardProps) {
  const words = { ...LABELS, ...labels };
  const card = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => card.current as HTMLButtonElement, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(card);
  const [open, setOpen] = useState(false);
  usePageHold(open && !contained);

  /** Joue le trajet entre la carte et la fiche. Interrompu, il repart d'où il en est. */
  const travel = (to: "open" | "closed", done?: () => void) => {
    const [from, el, frame, text] = [card.current, page.current, dialog.current, body.current];
    if (!from || !el || !frame || !text || reduced) return done?.();
    const now = el.getBoundingClientRect();
    const moving = el.getAnimations().length > 0;
    el.getAnimations().forEach((a) => a.cancel());
    const full = el.getBoundingClientRect();
    const base = frame.getBoundingClientRect();
    const small = from.getBoundingClientRect();
    const place = (r: DOMRect, radius: string) => ({ left: `${r.left - base.left}px`, top: `${r.top - base.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: radius });
    const closed = place(small, "14px");
    const opened = place(full, getComputedStyle(el).borderRadius);
    const start = moving ? place(now, "14px") : to === "open" ? closed : opened;
    const run = el.animate([start, to === "open" ? opened : closed], { duration: to === "open" ? duration : duration * 0.78, easing: EASE, fill: to === "open" ? "none" : "forwards" });
    text.animate({ opacity: to === "open" ? [0, 0, 1] : [1, 0, 0] }, { duration, easing: "linear" });
    run.finished.then(() => {
      done?.();
      run.cancel();
    }, () => undefined);
  };
  const latest = useRef(travel);
  useEffect(() => {
    latest.current = travel;
  });

  useEffect(() => {
    const el = dialog.current;
    if (!el || !open) return;
    openDialog(el, contained);
    el.focus({ preventScroll: true });
    latest.current("open");
  }, [open, contained]);
  const close = () =>
    travel("closed", () => {
      dialog.current?.close();
      setOpen(false);
      onOpenChange?.(false);
      card.current?.focus({ preventScroll: true });
    });

  const heading = (
    <span className="absolute inset-x-0 bottom-0 block bg-linear-to-t from-(--sr-veil) via-(--sr-veil) to-transparent p-5 pt-20 text-start text-(--sr-on-veil)">
      {note && <span className="block text-(length:--sr-text-sm)/[1.45] opacity-80">{note}</span>}
      <span className="mt-0.5 block text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight text-balance">{title}</span>
    </span>
  );
  return (
    <>
      <button
        {...rest}
        ref={card}
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          onOpenChange?.(true);
        }}
        style={{ ...style, visibility: open ? "hidden" : style?.visibility }}
        className={`[:where(&)]:relative block overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) outline-(--sr-mark) outline-offset-2 transition-[scale,box-shadow] duration-(--sr-dur-tap) hover:shadow-[0_0_0_2px_var(--sr-edge)] focus-visible:outline-2 active:scale-(--sr-press) ${className}`}
      >
        {media}
        {heading}
      </button>
      {open && (
        <dialog
          ref={dialog}
          tabIndex={-1}
          aria-label={title}
          onCancel={(e) => {
            // Un sélecteur de fichiers annulé dans la fiche envoie le même signal : il ne la ferme pas.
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
          className={`${contained ? "absolute" : "fixed"} inset-0 z-40 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent p-0 text-(--sr-ink) outline-none`}
        >
          <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-(--sr-veil) transition-opacity duration-(--sr-dur-slow) starting:opacity-0" />
          <div ref={page} className={`absolute inset-0 mx-auto flex max-w-2xl flex-col overflow-hidden bg-(--sr-card) ${contained ? "" : "sm:inset-y-10 sm:rounded-(--sr-radius-panel)"}`}>
            <div className="relative h-[46%] shrink-0 overflow-hidden">
              {media}
              {heading}
            </div>
            <div ref={body} className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">{children}</div>
            <button type="button" aria-label={words.close} onClick={close} className="absolute end-3 top-3 grid size-10 place-items-center rounded-full bg-(--sr-veil) text-(--sr-on-veil) outline-(--sr-on-veil) -outline-offset-4 focus-visible:outline-2">
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
