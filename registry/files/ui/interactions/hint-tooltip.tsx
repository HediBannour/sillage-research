"use client";

import { cloneElement, useEffect, useId, useImperativeHandle, useRef, type ComponentProps, type FocusEvent, type PointerEvent, type ReactElement } from "react";
import { concerns } from "@/lib/sillage/inert-zone";

export interface HintTooltipProps extends Omit<ComponentProps<"span">, "children" | "onBlur" | "onFocus" | "onPointerDown" | "onPointerEnter" | "onPointerLeave"> {
  /** Le nom de l'action, en deux ou trois mots. */
  label: string;
  /** Raccourci clavier, écrit comme sur les touches. */
  keys?: readonly string[];
  /**
   * Côté préféré. L'aide passe de l'autre quand la place manque.
   * @default "top"
   */
  side?: "top" | "bottom";
  /** L'aide reste dans son parent, au lieu de passer au-dessus de tout. */
  contained?: boolean;
  /** L'élément expliqué : un seul bouton ou lien. */
  children: ReactElement<{ "aria-describedby"?: string }>;
  className?: string;
}

/** Délai avant la première aide. Juste après, les voisines s'ouvrent sans attendre. */
const FIRST = 500;
const WARM = 400;
let last = -Infinity;

/** L'aide au survol d'un bouton. La première attend, les suivantes viennent tout de suite : on parcourt une barre d'outils sans patienter. */
export function HintTooltip({ label, keys, side = "top", contained = false, children, className = "", ref, ...rest }: HintTooltipProps) {
  const id = useId();
  const tip = useRef<HTMLSpanElement>(null);
  const host = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLSpanElement, []);
  const timer = useRef(0);
  const off = useRef(() => {});
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      off.current();
    },
    [],
  );

  const shown = () => tip.current?.matches(contained ? "[open]" : ":popover-open") ?? false;
  const hide = () => {
    clearTimeout(timer.current);
    off.current();
    if (!shown()) return;
    last = performance.now();
    if (contained) tip.current?.removeAttribute("open");
    else tip.current?.hidePopover();
  };
  const show = (instant: boolean) => {
    const [el, from] = [tip.current, host.current?.firstElementChild?.getBoundingClientRect()];
    if (!el || !from) return;
    el.dataset.instant = String(instant);
    if (contained) {
      el.style.setProperty("--way", side === "top" ? "1" : "-1");
      el.setAttribute("open", "");
    } else {
      el.showPopover();
      const box = el.getBoundingClientRect();
      const room = document.documentElement.clientWidth - 8;
      // L'aide reste dans la fenêtre, et passe de l'autre côté s'il n'y a pas la place.
      const x = Math.max(8, Math.min(room - box.width, from.x + from.width / 2 - box.width / 2));
      const above = side === "top" ? from.top > box.height + 12 : from.bottom + box.height + 12 > innerHeight;
      el.style.left = `${x}px`;
      el.style.top = `${above ? from.top - box.height - 8 : from.bottom + 8}px`;
      el.style.setProperty("--way", above ? "1" : "-1");
    }
    // Échap efface l'aide sans bouger la souris, même si le focus est ailleurs.
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !concerns(e, el)) return;
      e.preventDefault();
      e.stopPropagation();
      hide();
    };
    off.current();
    document.addEventListener("keydown", key, true);
    off.current = () => document.removeEventListener("keydown", key, true);
  };
  const plan = () => {
    clearTimeout(timer.current);
    if (shown()) return;
    if (performance.now() - last < WARM) return show(true);
    timer.current = window.setTimeout(() => show(false), FIRST);
  };
  /** Un bref sursis : on peut amener la souris sur l'aide, pour la lire à la loupe par exemple. */
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(hide, shown() ? 90 : 0);
  };

  return (
    <span
      {...rest}
      ref={host}
      className={`${contained ? "relative " : ""}inline-flex ${className}`}
      onPointerEnter={(e: PointerEvent) => e.pointerType === "mouse" && plan()}
      onPointerLeave={leave}
      onPointerDown={hide}
      // Au clavier, l'aide vient tout de suite. Au clic, elle ne revient pas.
      onFocus={(e: FocusEvent) => e.target.matches(":focus-visible") && show(true)}
      onBlur={hide}
    >
      {cloneElement(children, { "aria-describedby": [children.props["aria-describedby"], id].filter(Boolean).join(" ") })}
      <span
        ref={tip}
        id={id}
        role="tooltip"
        popover={contained ? undefined : "manual"}
        className={`${contained ? `absolute left-1/2 z-30 hidden -translate-x-1/2 ${side === "top" ? "bottom-[calc(100%+0.5rem)]" : "top-[calc(100%+0.5rem)]"}` : "fixed inset-auto m-0"} rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-ink) px-2.5 py-1.5 text-(length:--sr-text-xs)/[1.4] font-medium whitespace-nowrap text-(--sr-paper) open:flex open:items-center open:gap-2 open:transition-[opacity,translate] open:duration-(--sr-dur-quick) open:ease-(--sr-ease-enter) starting:open:translate-y-[calc(var(--sr-shift-1)*var(--way,1))] starting:open:opacity-0 data-[instant=true]:open:transition-none`}
      >
        {label}
        {keys && <span className="flex gap-1 opacity-70">{keys.map((k) => <kbd key={k} className="[font-family:inherit]">{k}</kbd>)}</span>}
      </span>
    </span>
  );
}
