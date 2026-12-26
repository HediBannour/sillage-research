"use client";

import { useEffect, useId, useImperativeHandle, useRef, type ComponentProps, type ReactNode } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { openDialog } from "@/lib/sillage/open-dialog";

export interface ModalDialogProps extends Omit<ComponentProps<"dialog">, "aria-describedby" | "aria-labelledby" | "children" | "onCancel" | "onClick" | "onClose" | "onKeyDown" | "onPointerDown" | "open" | "title"> {
  open: boolean;
  /** Escape, the cross or a click on the backdrop ask for closing. */
  onOpenChange: (open: boolean) => void;
  /** Title of the dialog, read when it opens. */
  title: string;
  /** What is about to happen, before the buttons. */
  description?: ReactNode;
  /** The content, between the title and the buttons. */
  children?: ReactNode;
  /** The buttons, from the most discreet to the most important. */
  actions?: ReactNode;
  /**
   * A click outside closes. To be turned off when what was typed would be lost.
   * @default true
   */
  light?: boolean;
  /** Stays in the positioned parent, without blocking the page. */
  contained?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { close: "Close" };

/** A window born from the button that opens it, and that returns to it. The rest of the page waits, without moving. */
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
      // The button that opened it may be gone. Without this, focus would stay in a window that is fading out, where Enter would repeat the action.
      if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return;
    }
    // Shown in an inert zone, the dialog does not take the focus: it has none to give back.
    const source = el.closest("[inert]") ? null : document.activeElement;
    // The starting point: the center of the button, in the frame of the dialog.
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
        // A file picker canceled, inside the dialog, sends the same event: what was typed must not go away with it.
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
      // A click started inside and released outside, while selecting text, does not close.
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
