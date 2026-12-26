"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export interface SplitViewProps extends Omit<ComponentProps<"div">, "children"> {
  /** Deux panneaux, dans l'ordre de lecture. */
  children: [ReactNode, ReactNode];
  /** Ce que l'on redimensionne : « Largeur du plan ». */
  label: string;
  /**
   * Part du premier panneau au départ, de 0 à 1.
   * @default 0.4
   */
  start?: number;
  /**
   * Plus petite part de chaque panneau. En tirant plus loin, il se replie.
   * @default 0.22
   */
  min?: number;
  /**
   * Repères où la séparation s'arrête un instant.
   * @default [0.5]
   */
  snaps?: readonly number[];
  /**
   * Panneaux côte à côte, ou l'un sur l'autre.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical";
  /** Appelé quand la séparation se pose. Utile pour s'en souvenir. */
  onSettle?: (share: number) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  first: "Premier panneau",
  second: "Second panneau",
  firstFolded: "Premier panneau replié",
  secondFolded: "Second panneau replié",
  share: (percent: number) => `${percent} %`,
};

/** Deux panneaux séparés par une poignée : elle accroche ses repères, et replie un panneau poussé trop loin. */
export function SplitView({ children, label, start = 0.4, min = 0.22, snaps = [0.5], orientation = "horizontal", onSettle, labels, className = "", ref, style, ...rest }: SplitViewProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [share, setShare] = useState(start);
  const [held, setHeld] = useState(false);
  /** Place au moment de la prise : Échap et un geste interrompu y ramènent. */
  const origin = useRef(start);
  const [near, setNear] = useState<number | null>(null);
  const wide = orientation === "horizontal";
  const size = () => (wide ? root.current?.offsetWidth : root.current?.offsetHeight) ?? 1;

  // Un panneau qui défile se parcourt aussi au clavier. Tant que tout y tient, il n'ajoute pas d'arrêt.
  useEffect(() => {
    const panes = [...(root.current?.querySelectorAll<HTMLElement>(":scope > [role=group]") ?? [])];
    const watch = new ResizeObserver(() => {
      for (const pane of panes) {
        if (pane.scrollHeight > pane.clientHeight + 1 || pane.scrollWidth > pane.clientWidth + 1) pane.tabIndex = 0;
        else pane.removeAttribute("tabindex");
      }
    });
    for (const pane of panes) for (const el of [pane, ...pane.children]) watch.observe(el);
    return () => watch.disconnect();
  }, [children]);

  /** La place réelle pour une place voulue : repère, limite ou repli. */
  const fit = (wanted: number) => {
    const snap = snaps.find((s) => Math.abs(s - wanted) * size() < 12);
    setNear(snap ?? null);
    if (snap !== undefined) return snap;
    if (wanted < min * 0.55) return 0;
    if (wanted > 1 - min * 0.55) return 1;
    return Math.max(min, Math.min(1 - min, wanted));
  };
  const pull = (e: PointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    if (!held || !box) return;
    const rtl = root.current ? getComputedStyle(root.current).direction === "rtl" : false;
    const at = wide ? (e.clientX - box.left) / box.width : (e.clientY - box.top) / box.height;
    setShare(fit(wide && rtl ? 1 - at : at));
  };
  const drop = () => {
    if (!held) return;
    setHeld(false);
    setNear(null);
    onSettle?.(share);
  };
  const abandon = () => {
    setHeld(false);
    setNear(null);
    setShare(origin.current);
  };
  const put = (next: number) => {
    setNear(null);
    setShare(next);
    onSettle?.(next);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape" && held) {
      e.preventDefault();
      e.stopPropagation();
      return abandon();
    }
    const rtl = wide && root.current && getComputedStyle(root.current).direction === "rtl" ? -1 : 1;
    const moves: Record<string, number> = wide ? { ArrowLeft: -0.02 * rtl, ArrowRight: 0.02 * rtl } : { ArrowUp: -0.02, ArrowDown: 0.02 };
    const step = moves[e.key];
    if (step) put(Math.max(min, Math.min(1 - min, share + step)));
    else if (e.key === "Home") put(min);
    else if (e.key === "End") put(1 - min);
    else if (e.key === "Enter") put(share === 0 || share === 1 ? start : 0);
    else return;
    e.preventDefault();
  };

  const track = `minmax(0, ${share}fr) 9px minmax(0, ${1 - share}fr)`;
  const ease = held ? "" : "transition-[grid-template-columns,grid-template-rows] duration-(--sr-dur-base) ease-(--sr-ease-enter)";
  const pane = "min-h-0 min-w-0 overflow-auto outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2";
  return (
    <div {...rest} ref={root} className={`grid ${ease} ${className}`} style={{ ...(wide ? { gridTemplateColumns: track } : { gridTemplateRows: track }), ...style }}>
      <div id={id} role="group" aria-label={words.first} className={pane} inert={share === 0}>{children[0]}</div>
      <div
        role="separator"
        aria-label={label}
        aria-controls={id}
        aria-orientation={wide ? "vertical" : "horizontal"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        aria-valuetext={share === 0 ? words.firstFolded : share === 1 ? words.secondFolded : words.share(Math.round(share * 100))}
        tabIndex={0}
        onKeyDown={keys}
        onDoubleClick={() => put(start)}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          origin.current = share;
          setHeld(true);
        }}
        onPointerMove={pull}
        onPointerUp={drop}
        onPointerCancel={abandon}
        className={`group relative z-10 grid touch-none place-items-center outline-none ${wide ? "cursor-col-resize" : "cursor-row-resize"}`}
      >
        {/* Le trait s'épaissit sous la main ; à un repère, il devient plein. */}
        <span aria-hidden="true" className={`transition-[background-color,scale] duration-(--sr-dur-quick) ${wide ? "h-full w-px" : "h-px w-full"} ${near !== null || held ? "bg-(--sr-mark)" : "bg-(--sr-rule-strong) group-hover:bg-(--sr-edge)"} forced-colors:bg-[ButtonText] ${near !== null ? (wide ? "scale-x-300" : "scale-y-300") : ""} group-focus-visible:bg-(--sr-mark)`} />
        <span aria-hidden="true" className={`absolute rounded-full transition-colors duration-(--sr-dur-quick) ${wide ? "h-8 w-1.5" : "h-1.5 w-8"} ${held || near !== null ? "bg-(--sr-mark)" : "bg-(--sr-edge) group-hover:bg-(--sr-ink-2)"} forced-colors:bg-[ButtonText] group-focus-visible:bg-(--sr-mark) group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-(--sr-mark)`} />
      </div>
      <div role="group" aria-label={words.second} className={pane} inert={share === 1}>{children[1]}</div>
    </div>
  );
}
