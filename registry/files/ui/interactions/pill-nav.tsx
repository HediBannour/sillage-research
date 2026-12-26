"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";

export interface PillNavItem {
  id: string;
  label: string;
  href?: string;
  /** Contenu du panneau ouvert sous l'entrée. Sans lui, l'entrée est un simple lien. */
  panel?: ReactNode;
}

export interface PillNavProps extends Omit<ComponentProps<"nav">, "aria-label" | "children" | "onChange" | "onPointerEnter" | "onPointerLeave"> {
  /** Les destinations, trois à sept. */
  items: readonly PillNavItem[];
  /** Page ouverte. */
  value?: string;
  /** Appelé au choix d'une entrée sans panneau. */
  onChange?: (id: string) => void;
  /** Nom de la navigation, pour les lecteurs d'écran. À préciser quand la page en a deux. */
  label?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { main: "Navigation principale" };

interface Spot {
  x: number;
  width: number;
}

/** Une navigation dont la surbrillance glisse d'une entrée à l'autre, et dont le panneau change de taille sans se refermer. */
export function PillNav({ items, value, onChange, label, labels, className = "", ref, ...rest }: PillNavProps) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const list = useRef<HTMLUListElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const pill = useRef<HTMLLIElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  /** D'où entre le contenu : -1, 1, ou 0 à la première ouverture. */
  const [way, setWay] = useState(0);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);

  const lit = hot ?? open ?? value ?? null;
  const opened = items.find((i) => i.id === open && i.panel);
  const spotOf = (id: string | null): Spot | null => {
    const el = list.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id ?? "")}"]`);
    return el ? { x: el.offsetLeft, width: el.offsetWidth } : null;
  };

  useLayoutEffect(() => {
    const el = pill.current;
    const spot = spotOf(lit);
    if (!el) return;
    // Une surbrillance qui apparaît naît sur place : seul un passage d'une entrée à l'autre glisse.
    el.style.transitionProperty = el.style.width && spot ? "" : "none";
    el.style.width = spot ? `${spot.width}px` : "";
    el.style.translate = `${spot?.x ?? 0}px`;
  }, [lit, items]);

  useLayoutEffect(() => {
    const el = inner.current;
    const spot = spotOf(open);
    const line = list.current;
    const box = frame.current;
    if (!el || !spot || !line || !box) return;
    const [width, height] = [el.offsetWidth, el.offsetHeight];
    // Sous son entrée, sans dépasser la rangée si elle est plus large, ni jamais l'écran.
    const left = line.getBoundingClientRect().left;
    const inside = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
    const wish = line.offsetWidth < width ? spot.x + spot.width / 2 - width / 2 : inside(spot.x + spot.width / 2 - width / 2, 0, line.offsetWidth - width);
    const x = inside(wish, 8 - left, Math.max(8 - left, document.documentElement.clientWidth - 8 - left - width));
    // Le panneau déjà ouvert prend la taille du suivant ; celui qui s'ouvre l'a d'emblée.
    box.style.transitionProperty = box.style.width ? "" : "opacity";
    box.style.width = `${width + 2}px`;
    box.style.height = `${height + 2}px`;
    box.style.translate = `${x}px`;
  }, [open, items]);

  const show = (id: string | null) => {
    clearTimeout(leaving.current);
    setWay(0);
    if (id && open && id !== open) setWay(items.findIndex((i) => i.id === id) < items.findIndex((i) => i.id === open) ? -1 : 1);
    setOpen(id);
  };
  const fold = (back: boolean) => {
    if (back) list.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(open ?? "")}"]`)?.focus();
    show(null);
    setHot(null);
  };
  useDismiss(root, open !== null, (reason) => fold(reason === "escape"));
  // La souris a déjà ouvert le panneau en arrivant : son clic ne le referme pas. Le doigt et le clavier, si.
  const toggle = (id: string, e: MouseEvent) => {
    const mouse = e.detail > 0 && (e.nativeEvent as globalThis.PointerEvent).pointerType === "mouse";
    show(open === id && !mouse ? null : id);
  };

  return (
    <nav
      {...rest}
      ref={root}
      aria-label={label ?? labels?.main ?? LABELS.main}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setHot(null);
        // Le temps de couper un angle sans que tout se ferme.
        leaving.current = setTimeout(() => show(null), 160);
      }}
      onPointerEnter={() => clearTimeout(leaving.current)}
      className={`[:where(&)]:relative [:where(&)]:w-fit [:where(&)]:max-w-full ${className}`}
    >
      <ul ref={list} className="relative flex max-w-full overflow-x-auto rounded-full border border-(--sr-rule) bg-(--sr-card) p-1 [scrollbar-width:none]">
        <li ref={pill} aria-hidden="true" className="absolute inset-y-1 left-0 rounded-full bg-(--sr-lift) forced-colors:border transition-[translate,width] duration-(--sr-dur-base) ease-(--sr-ease-enter)" />
        {items.map((item) => {
          const face = `relative flex h-9 items-center gap-1.5 rounded-full px-4 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap outline-(--sr-mark) -outline-offset-2 transition-colors duration-(--sr-dur-quick) focus-visible:outline-2 ${lit === item.id ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`;
          const enter = (mouse: boolean) => {
            if (!mouse) return;
            setHot(item.id);
            show(item.panel ? item.id : null);
          };
          return (
            <li key={item.id} onPointerEnter={(e) => enter(e.pointerType === "mouse")}>
              {item.panel ? (
                <button type="button" data-item={item.id} aria-expanded={open === item.id} onClick={(e) => toggle(item.id, e)} className={face}>
                  {item.label}
                  <svg viewBox="0 0 12 12" className={`size-3 transition-[rotate] duration-(--sr-dur-base) ease-(--sr-ease-enter) ${open === item.id ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 4.5 6 7.5 9 4.5" />
                  </svg>
                </button>
              ) : item.href ? (
                <a data-item={item.id} href={item.href} aria-current={value === item.id ? "page" : undefined} onClick={() => onChange?.(item.id)} className={face}>
                  {item.label}
                </a>
              ) : (
                <button type="button" data-item={item.id} aria-current={value === item.id ? "page" : undefined} onClick={() => onChange?.(item.id)} className={face}>
                  {item.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {opened && (
        <div
          ref={frame}
          // Un lien suivi referme le panneau : dans une application, la page change sans que la barre soit redessinée.
          onClick={(e) => (e.target as Element).closest("a") && !e.metaKey && !e.ctrlKey && !e.shiftKey && fold(true)}
          className="absolute top-full left-0 z-20 mt-2 overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) shadow-(--sr-float) transition-[translate,width,height,opacity] duration-(--sr-dur-base) ease-(--sr-ease-enter) starting:opacity-0"
        >
          {/* Le contenu entre du côté d'où vient le pointeur : la direction dit où l'on va. */}
          <div
            key={opened.id}
            ref={inner}
            className="w-max max-w-[min(88vw,40rem)] [transition:opacity_var(--sr-dur-base),translate_var(--sr-dur-base)_var(--sr-ease-enter)] starting:translate-x-(--from) starting:opacity-0"
            style={{ ["--from" as string]: `calc(var(--sr-shift-4) * ${way})` }}
          >
            {opened.panel}
          </div>
        </div>
      )}
    </nav>
  );
}
