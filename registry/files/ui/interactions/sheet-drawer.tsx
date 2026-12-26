"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { openDialog } from "@/lib/sillage/open-dialog";
import { spring } from "@/lib/sillage/spring";

export interface SheetDrawerProps extends Omit<ComponentProps<"dialog">, "aria-label" | "children" | "onCancel" | "onKeyDown" | "open" | "tabIndex"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Titre de la feuille, lu à l'ouverture. */
  label: string;
  children: ReactNode;
  /**
   * Hauteurs où la feuille se pose, en part de l'écran, de la plus basse à la plus haute.
   * @default [0.42, 0.92]
   */
  detents?: readonly number[];
  /**
   * Hauteur d'ouverture : un rang de `detents`.
   * @default 0
   */
  start?: number;
  /**
   * Raideur du ressort. Plus haut, la feuille répond plus sec.
   * @default 320
   */
  stiffness?: number;
  /** Reste dans le parent positionné au lieu de couvrir l'écran. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** Classes de la feuille elle-même : sa largeur, son fond. */
  className?: string;
}

const LABELS = { handle: "Changer la hauteur\u00a0: flèches haut et bas" };
const DETENTS = [0.42, 0.92] as const;
/** Hauteur de la poignée. */
const GRIP = "1.75rem";

/** Une feuille qui se tire du bas, se pose à plusieurs hauteurs et garde l'élan du doigt. */
export function SheetDrawer({ open, onOpenChange, label, children, detents = DETENTS, start = 0, stiffness = 320, contained = false, labels, className = "", ref, ...rest }: SheetDrawerProps) {
  const words = { ...LABELS, ...labels };
  const dialog = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => dialog.current as HTMLDialogElement, []);
  const sheet = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(dialog);
  usePageHold(open && !contained);
  // Hauteur visible, en pixels. Le geste écrit dans le style : aucun rendu React pendant le mouvement.
  const height = useRef(0);
  const at = useRef(start);
  const moving = useRef(false);
  const stop = useRef(() => {});
  const grip = useRef<{ y: number; from: number; last: number; time: number; speed: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const top = detents.at(-1) ?? 1;
  const room = () => dialog.current?.clientHeight ?? 0;
  const paint = (value: number) => {
    height.current = value;
    const full = room() * top;
    // Au-delà de la dernière hauteur, la feuille résiste comme un élastique.
    const shown = value > full ? full + (value - full) * 0.16 : value;
    if (sheet.current) sheet.current.style.transform = `translateY(calc(100% - ${shown.toFixed(1)}px))`;
    if (veil.current) veil.current.style.opacity = String(Math.min(1, Math.max(0, value / Math.max(1, full))));
  };
  /** Posée, la feuille ne fait défiler que sa part visible : la dernière ligne s'atteint à toute hauteur. En route, elle est pleine. */
  const fill = (share: number) => {
    if (body.current) body.current.style.height = `calc(${((share / top) * 100).toFixed(2)}% - ${GRIP})`;
  };
  const go = (to: number, velocity = 0, done?: () => void) => {
    stop.current();
    fill(top);
    const land = () => {
      moving.current = false;
      done?.();
    };
    if (reduced) {
      paint(to);
      return land();
    }
    moving.current = true;
    stop.current = spring({ from: height.current, to, velocity, stiffness, onFrame: paint, onRest: land });
  };
  const settle = (rank: number, velocity = 0) => {
    at.current = Math.max(0, Math.min(detents.length - 1, rank));
    sheet.current?.setAttribute("data-detent", String(at.current));
    const share = detents[at.current] ?? 0.5;
    go(room() * share, velocity, () => {
      // L'écran a pu tourner pendant le trajet.
      paint(room() * share);
      fill(share);
    });
  };
  const resize = () => {
    if (dialog.current?.open && !grip.current && !moving.current) paint(room() * (detents[at.current] ?? 0.5));
  };
  const actions = useRef({ go, settle, paint, resize });
  useEffect(() => {
    actions.current = { go, settle, paint, resize };
  });

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      openDialog(el, contained);
      // Le focus va à la feuille, pas à sa poignée : le titre est lu, et rien ne s'encadre à l'ouverture.
      el.focus({ preventScroll: true });
      actions.current.paint(0);
      actions.current.settle(start);
    } else if (open) {
      // Rouverte pendant qu'elle descendait : elle remonte.
      actions.current.settle(start);
    } else if (el.open) actions.current.go(0, 0, () => el.close());
  }, [open, contained, start]);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    // Rotation de l'écran, clavier virtuel : la feuille garde sa hauteur relative.
    const observer = new ResizeObserver(() => actions.current.resize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      stop.current();
    };
  }, []);

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop.current();
    moving.current = false;
    dragged.current = false;
    // Le pointeur est retenu par ce qu'il touche : un simple clic sur la poignée reste un clic.
    (e.target instanceof Element ? e.target : e.currentTarget).setPointerCapture(e.pointerId);
    grip.current = { y: e.clientY, from: height.current, last: e.clientY, time: e.timeStamp, speed: 0, moved: false };
  };
  const pull = (e: PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    if (!g.moved) {
      if (Math.abs(e.clientY - g.y) < 4) return;
      g.moved = dragged.current = true;
      fill(top);
    }
    const gap = Math.max(1, e.timeStamp - g.time);
    g.speed = (gap > 80 ? 0 : g.speed * 0.4) + ((g.last - e.clientY) / gap) * 1000 * 0.6;
    g.last = e.clientY;
    g.time = e.timeStamp;
    paint(Math.max(0, g.from + g.y - e.clientY));
  };
  const drop = (e: PointerEvent) => {
    const g = grip.current;
    grip.current = null;
    if (!g) return;
    if (!g.moved || e.type === "pointercancel") return settle(at.current);
    // Où la feuille irait si on la laissait filer : c'est ce point qui choisit la hauteur, pas la position du doigt.
    const speed = e.timeStamp - g.time > 80 ? 0 : g.speed;
    const aim = (height.current + speed * 0.18) / Math.max(1, room());
    const lowest = detents[0] ?? 0.4;
    if (aim < lowest * 0.55) {
      // Si le parent refuse la fermeture, la feuille revient d'elle-même à sa première hauteur.
      settle(0, speed);
      return onOpenChange(false);
    }
    const near = detents.reduce((best, d, i) => (Math.abs(d - aim) < Math.abs((detents[best] ?? 0) - aim) ? i : best), 0);
    settle(near, speed);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp") settle(at.current + 1);
    else if (e.key === "ArrowDown") {
      if (at.current === 0) onOpenChange(false);
      else settle(at.current - 1);
    } else return;
    e.preventDefault();
  };

  return (
    <dialog
      {...rest}
      ref={dialog}
      tabIndex={-1}
      aria-label={label}
      onCancel={(e) => {
        // Un sélecteur de fichiers annulé, dans la feuille, envoie le même évènement : il ne la ferme pas.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onOpenChange(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        onOpenChange(false);
      }}
      className={`${contained ? "absolute" : "fixed"} inset-0 z-40 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent p-0 text-(--sr-ink) outline-none backdrop:bg-transparent`}
    >
      <div ref={veil} aria-hidden="true" onClick={() => onOpenChange(false)} className="absolute inset-0 bg-(--sr-veil) opacity-0" />
      {/* En descendant, elle ne répond plus : un double appui ferait deux fois le même choix. */}
      <div ref={sheet} inert={!open} className={`absolute inset-x-0 bottom-0 mx-auto flex [:where(&)]:max-w-xl flex-col rounded-t-[1.25rem] border border-b-0 border-(--sr-rule-strong) bg-(--sr-card) will-change-transform ${className}`} style={{ height: `${top * 100}%`, transform: "translateY(100%)" }}>
        <div onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} className="shrink-0 cursor-grab touch-none active:cursor-grabbing">
          <button type="button" aria-label={words.handle} onKeyDown={keys} onClick={() => !dragged.current && settle(at.current === detents.length - 1 ? 0 : at.current + 1)} className="group mx-auto grid h-7 w-24 cursor-[inherit] place-items-center rounded-full outline-(--sr-mark) -outline-offset-4 focus-visible:outline-2">
            <span aria-hidden="true" className="h-1 w-9 rounded-full bg-(--sr-edge) transition-colors duration-(--sr-dur-quick) group-hover:bg-(--sr-ink-2) forced-colors:bg-[ButtonText]" />
          </button>
        </div>
        <div ref={body} className="min-h-0 shrink-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]" style={{ height: `calc(100% - ${GRIP})` }}>{children}</div>
      </div>
    </dialog>
  );
}
