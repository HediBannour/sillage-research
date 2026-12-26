"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type RefObject } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface Crumb {
  id: string;
  label: string;
}

export interface MorphingBreadcrumbProps extends Omit<ComponentProps<"nav">, "aria-label" | "children"> {
  /** Du plus large au plus précis. Le dernier est la page ouverte. */
  path: readonly Crumb[];
  /** Les voisins d'un niveau : ils s'ouvrent dans un menu, sans remonter d'un cran. */
  siblings?: (crumb: Crumb, depth: number) => readonly Crumb[];
  /** Appelé avec le nouveau chemin, déjà coupé au bon endroit. */
  onNavigate: (path: Crumb[]) => void;
  /**
   * Nombre de niveaux visibles, trois au moins. Ceux du milieu passent dans un menu.
   * @default 4
   */
  max?: number;
  /** Le menu reste dans son parent, au lieu de passer au-dessus de tout. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  path: "Emplacement",
  hidden: (count: number) => (count > 1 ? `${count} niveaux masqués` : "Un niveau masqué"),
  siblings: (name: string) => `Voisins de ${name}`,
};

/** Un fil d'Ariane qui se déplace au lieu de se redessiner. Chaque niveau donne accès à ses voisins. */
export function MorphingBreadcrumb({ path, siblings, onNavigate, max = 4, contained = false, labels, className = "", ref, ...rest }: MorphingBreadcrumbProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const list = useRef<HTMLOListElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const places = useRef(new Map<string, DOMRect>());
  const reduced = useReducedMotion(root);
  const [open, setOpen] = useState<string | null>(null);
  useDismiss(root, open !== null, (reason) => {
    setOpen(null);
    if (reason === "escape") toggle.current?.focus();
  });

  const room = Math.max(3, max);
  const hidden = path.length > room ? path.slice(1, path.length - room + 2) : [];
  const shown: { crumb: Crumb | null; depth: number }[] = path.map((crumb, depth) => ({ crumb, depth }));
  if (hidden.length) shown.splice(1, hidden.length, { crumb: null, depth: 0 });

  // Chaque niveau connaît sa place d'avant : il y retourne d'un trait, puis glisse jusqu'à la nouvelle.
  useLayoutEffect(() => {
    const line = list.current;
    if (!line) return;
    const base = line.getBoundingClientRect();
    const rtl = getComputedStyle(line).direction === "rtl";
    const next = new Map<string, DOMRect>();
    for (const el of line.querySelectorAll<HTMLElement>("[data-crumb]")) {
      const key = el.dataset.crumb ?? "";
      const box = el.getBoundingClientRect();
      next.set(key, new DOMRect(box.x - base.x, box.y - base.y, box.width, box.height));
      if (reduced || places.current.size === 0) continue;
      const old = places.current.get(key);
      const timing = { duration: 260, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" };
      if (old) {
        const dx = old.x - (box.x - base.x);
        if (Math.abs(dx) > 0.5) el.animate({ transform: [`translateX(${dx}px)`, "none"] }, timing);
      } else el.animate({ opacity: [0, 1], transform: [`translateX(${rtl ? 10 : -10}px)`, "none"] }, timing);
    }
    places.current = next;
  }, [path, max, reduced]);

  const go = (to: Crumb[]) => {
    setOpen(null);
    onNavigate(to);
    // Le menu se ferme avec la ligne choisie : le focus passe à la page ouverte, il ne se perd pas.
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus());
  };
  const flip = (key: string, button: HTMLButtonElement) => {
    toggle.current = button;
    setOpen(open === key ? null : key);
  };

  const face = "flex min-h-8 items-center rounded-(--sr-radius-control) px-2 text-(length:--sr-text-sm)/[1.45] whitespace-nowrap outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2";
  return (
    <nav {...rest} ref={root} aria-label={words.path} className={className}>
      <ol ref={list} className="flex flex-wrap items-center">
        {shown.map(({ crumb, depth }, i) => {
          const last = i === shown.length - 1;
          const near = crumb ? (siblings?.(crumb, depth) ?? []) : [];
          const key = crumb?.id ?? "…";
          return (
            <li key={key} data-crumb={key} className="relative flex items-center">
              {i > 0 && <span aria-hidden="true" className="px-0.5 text-(--sr-ink-3) rtl:-scale-x-100">/</span>}
              {crumb ? (
                <button type="button" aria-current={last ? "page" : undefined} onClick={() => !last && onNavigate(path.slice(0, depth + 1))} className={`${face} ${last ? "font-medium text-(--sr-ink)" : "text-(--sr-ink-2) hover:text-(--sr-ink)"}`}>
                  {crumb.label}
                </button>
              ) : (
                <button type="button" aria-label={words.hidden(hidden.length)} aria-expanded={open === key} onClick={(e) => flip(key, e.currentTarget)} className={`${face} text-(--sr-ink-2) hover:text-(--sr-ink)`}>
                  …
                </button>
              )}
              {near.length > 1 && (
                <button type="button" aria-label={words.siblings(crumb?.label ?? "")} aria-expanded={open === key} onClick={(e) => flip(key, e.currentTarget)} className="-ms-1 grid h-8 w-6 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-3) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2">
                  <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 5 6 2.5 8.5 5M3.5 7 6 9.5 8.5 7" /></svg>
                </button>
              )}
              {open === key && !crumb && <Menu anchor={toggle} items={hidden} contained={contained} onPick={(item) => go(path.slice(0, path.findIndex((p) => p.id === item.id) + 1))} />}
              {open === key && crumb && <Menu anchor={toggle} items={near} current={crumb.id} contained={contained} onPick={(item) => go([...path.slice(0, depth), item])} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Menu({ anchor, items, current, contained, onPick }: { anchor: RefObject<HTMLElement | null>; items: readonly Crumb[]; current?: string; contained: boolean; onPick: (item: Crumb) => void }) {
  const panel = useRef<HTMLUListElement>(null);
  useFloat(anchor, panel, true);
  useEffect(() => {
    const el = panel.current;
    (el?.querySelector<HTMLElement>("[aria-current]") ?? el?.querySelector("button"))?.focus({ preventScroll: true });
  }, []);
  const roam = (e: KeyboardEvent<HTMLUListElement>) => {
    const all = [...e.currentTarget.querySelectorAll("button")];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[(to + all.length) % all.length]?.focus();
  };
  return (
    <ul
      ref={panel}
      popover={contained ? undefined : "manual"}
      onKeyDown={roam}
      className={`${contained ? "absolute start-0 top-full z-30 mt-1.5" : "fixed inset-auto m-0"} max-h-[calc(100dvh-1rem)] min-w-44 overflow-y-auto rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) p-1 text-(--sr-ink) shadow-(--sr-float) [transition:opacity_var(--sr-dur-quick),translate_var(--sr-dur-base)_var(--sr-ease-enter)] starting:-translate-y-1 starting:opacity-0`}
    >
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-current={item.id === current ? "true" : undefined}
            onClick={() => onPick(item)}
            className="flex min-h-9 w-full items-center justify-between gap-6 rounded-(--sr-radius-control) px-3 text-start text-(length:--sr-text-sm)/[1.45] whitespace-nowrap text-(--sr-ink-2) outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 aria-[current]:text-(--sr-ink)"
          >
            {item.label}
            {item.id === current && <span aria-hidden="true" className="size-1.5 rounded-full bg-(--sr-mark) forced-colors:bg-[ButtonText]" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
