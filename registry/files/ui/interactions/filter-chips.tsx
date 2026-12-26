"use client";

import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface FilterChip {
  id: string;
  label: string;
  /** Résultats que ce filtre laisserait. */
  count?: number;
  icon?: ReactNode;
}

export interface FilterChipsProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onChange" | "role"> {
  /** Les filtres, avec le nombre de résultats que chacun laisserait. */
  options: readonly FilterChip[];
  /** Identifiants des filtres actifs. */
  value: readonly string[];
  /** Appelé avec les filtres actifs après le geste. */
  onChange: (value: string[]) => void;
  /** Ce que l'on filtre, pour les lecteurs d'écran. */
  label: string;
  /**
   * Attraction vers le pointeur, en pixels. 0 pour l'éteindre.
   * @default 4
   */
  pull?: number;
  /**
   * Range les filtres actifs en tête.
   * @default true
   */
  gather?: boolean;
  /** Nom du champ dans un formulaire. Chaque filtre actif part sous ce nom. */
  name?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { clear: "Tout effacer" };

/** Des filtres qui se rassemblent en tête quand on les active, et penchent vers le pointeur. */
export function FilterChips({ options, value, onChange, label, pull = 4, gather = true, name, labels, className = "", ref, ...rest }: FilterChipsProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const places = useRef(new Map<string, { x: number; y: number }>());
  const reduced = useReducedMotion(root);
  const on = (id: string) => value.includes(id);
  const sorted = gather ? [...options.filter((o) => on(o.id)), ...options.filter((o) => !on(o.id))] : options;

  // Une puce qui change de rang glisse jusqu'à sa nouvelle place, au lieu d'y apparaître.
  useLayoutEffect(() => {
    const base = root.current?.getBoundingClientRect();
    if (!base) return;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? []) {
      const key = el.dataset.chip ?? "";
      const now = { x: el.offsetLeft, y: el.offsetTop };
      const old = places.current.get(key);
      if (old && !reduced && (old.x !== now.x || old.y !== now.y))
        el.animate({ transform: [`translate(${old.x - now.x}px, ${old.y - now.y}px)`, "none"] }, { duration: 320, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" });
      places.current.set(key, now);
    }
  }, [value, options, gather, reduced]);

  const lean = (e: PointerEvent<HTMLElement>) => {
    if (reduced || pull === 0 || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.translate = `${(((e.clientX - box.left) / box.width - 0.5) * 2 * pull).toFixed(1)}px ${(((e.clientY - box.top) / box.height - 0.5) * 2 * pull).toFixed(1)}px`;
  };
  const straighten = (e: PointerEvent<HTMLElement>) => (e.currentTarget.style.translate = "");
  const clear = () => {
    // Le bouton disparaît avec le dernier filtre : le focus passe à la première puce, il ne se perd pas.
    root.current?.querySelector<HTMLElement>("[data-chip]")?.focus();
    onChange([]);
  };

  return (
    <div {...rest} ref={root} role="group" aria-label={label} className={`[:where(&)]:relative flex flex-wrap items-center gap-2 ${className}`}>
      {sorted.map((o) => (
        <button
          key={o.id}
          type="button"
          data-chip={o.id}
          aria-pressed={on(o.id)}
          onClick={() => onChange(on(o.id) ? value.filter((v) => v !== o.id) : [...value, o.id])}
          onPointerMove={lean}
          onPointerLeave={straighten}
          className="flex min-h-9 items-center gap-2 rounded-full border border-(--sr-rule-strong) px-3.5 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 [transition:translate_var(--sr-dur-base)_var(--sr-ease-enter),scale_var(--sr-dur-tap),background-color_var(--sr-dur-quick),color_var(--sr-dur-quick),border-color_var(--sr-dur-quick)] hover:border-(--sr-edge) hover:text-(--sr-ink) focus-visible:outline-2 active:scale-(--sr-press) aria-pressed:border-(--sr-mark) aria-pressed:bg-(--sr-mark) aria-pressed:text-(--sr-on-mark) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
        >
          {o.icon}
          {o.label}
          {o.count !== undefined && <span className="font-normal tabular-nums opacity-70">{o.count}</span>}
        </button>
      ))}
      {value.length > 0 && (
        <button type="button" onClick={clear} className="min-h-9 rounded-full px-2.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) underline decoration-(--sr-rule-strong) underline-offset-4 outline-(--sr-mark) [transition:opacity_var(--sr-dur-base)] hover:text-(--sr-ink) focus-visible:outline-2 starting:opacity-0">
          {words.clear}
        </button>
      )}
      {name && value.map((id) => <input key={id} type="hidden" name={name} value={id} />)}
    </div>
  );
}
