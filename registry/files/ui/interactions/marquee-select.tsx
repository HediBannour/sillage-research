"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface MarqueeItem {
  id: string;
  /** Nom lu par les lecteurs d'écran, et cherché quand on tape ses premières lettres. */
  label: string;
}

export interface MarqueeSelectProps<Item extends MarqueeItem> extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Ce que contient la grille : « Photos du chantier ». */
  label: string;
  /** Les éléments, dans l'ordre de la grille. */
  items: readonly Item[];
  /** Les éléments pris. */
  value: readonly string[];
  /** Les éléments pris, toujours dans l'ordre de la grille. Appelé pendant le tracé aussi. */
  onChange: (value: string[]) => void;
  /** Dessine un élément. Rien de cliquable dedans : la grille entière sert à choisir. */
  children: (item: Item, taken: boolean) => ReactNode;
  /** Ce que l'on peut faire de la sélection. Affiché tant qu'elle n'est pas vide. */
  actions?: ReactNode;
  /**
   * Largeur minimale d'un élément, en pixels. La grille en met autant qu'elle peut.
   * @default 128
   */
  least?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  hint: "Tracez un cadre pour en prendre plusieurs.",
  taken: (count: number) => (count > 1 ? `${count} éléments pris` : "1 élément pris"),
  all: "Tout prendre",
  none: "Ne rien prendre",
};

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** Les éléments que touche le cadre, ajoutés à ceux d'avant. Avec `flip`, ceux que l'on touche changent d'état : on retire aussi en traçant. */
export function caught(places: readonly { id: string; box: Box }[], frame: Box, before: readonly string[], flip: boolean): string[] {
  const touched = (box: Box) => box.left < frame.right && box.right > frame.left && box.top < frame.bottom && box.bottom > frame.top;
  return places.filter(({ id, box }) => (touched(box) ? !(flip && before.includes(id)) : before.includes(id))).map(({ id }) => id);
}

/** Près du bord, la page défile pendant le tracé, ou le cadre qui contient la grille. */
const EDGE = 44;

/** Une grille où l'on prend plusieurs éléments d'un geste, comme sur un bureau : cadre à la souris, appuis au doigt, flèches au clavier. */
export function MarqueeSelect<Item extends MarqueeItem>({ label, items, value, onChange, children, actions, least = 128, labels, className = "", ref, ...rest }: MarqueeSelectProps<Item>) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const grid = useRef<HTMLDivElement>(null);
  /** Le dernier élément choisi seul : Majuscule va de lui au suivant. */
  const anchor = useRef(0);
  const [here, setHere] = useState(0);
  const [frame, setFrame] = useState<Box | null>(null);
  const stroke = useRef<{ x: number; y: number; before: readonly string[]; flip: boolean; drawn: boolean; px: number; py: number } | null>(null);
  /** Où le doigt s'est posé : au-delà de quelques pixels, c'était un glissement, pas un appui. */
  const landed = useRef<readonly [number, number]>([0, 0]);
  const latest = useRef({ items, value, onChange });
  useEffect(() => {
    latest.current = { items, value, onChange };
  });
  const cells = () => [...(grid.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
  const at = Math.min(here, items.length - 1);

  const give = (next: string[]) => {
    const { value: now, onChange: tell } = latest.current;
    if (next.join("\n") !== now.join("\n")) tell(next);
  };
  const between = (from: number, to: number) => items.slice(Math.min(from, to), Math.max(from, to) + 1).map((one) => one.id);
  const toggle = (index: number) => {
    const one = items[index];
    if (!one) return;
    anchor.current = index;
    give(items.filter((item) => (item.id === one.id ? !value.includes(item.id) : value.includes(item.id))).map((item) => item.id));
  };

  // Le tracé vit dans le repère de la grille : la page peut défiler sous lui.
  const redraw = () => {
    const [line, box] = [stroke.current, grid.current?.getBoundingClientRect()];
    if (!line || !box) return;
    const [x, y] = [line.px - box.left, line.py - box.top];
    if (!line.drawn && Math.hypot(x - line.x, y - line.y) < 5) return;
    line.drawn = true;
    const next = { left: Math.max(0, Math.min(x, line.x)), top: Math.max(0, Math.min(y, line.y)), right: Math.min(box.width, Math.max(x, line.x)), bottom: Math.min(box.height, Math.max(y, line.y)) };
    setFrame(next);
    const places = cells().map((el, i) => ({ id: latest.current.items[i]?.id ?? "", box: { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight } }));
    give(caught(places, next, line.before, line.flip));
  };
  const drawing = frame !== null;
  useEffect(() => {
    if (!drawing) return;
    let turn = 0;
    const port = grid.current && scrollPort(grid.current);
    const scroll = () => {
      const line = stroke.current;
      if (line) {
        const view = port?.getBoundingClientRect();
        const [top, bottom] = [Math.max(0, view?.top ?? 0) + EDGE, Math.min(innerHeight, view?.bottom ?? innerHeight) - EDGE];
        const by = line.py < top ? line.py - top : line.py > bottom ? line.py - bottom : 0;
        if (by) {
          (port ?? window).scrollBy(0, by / 3);
          redraw();
        }
      }
      turn = requestAnimationFrame(scroll);
    };
    turn = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(turn);
  });

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.isPrimary) landed.current = [event.clientX, event.clientY];
    // Au doigt, la grille défile et chaque appui prend ou retire : le cadre est un geste de souris.
    if (event.button !== 0 || !event.isPrimary || event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    const keep = event.shiftKey || event.ctrlKey || event.metaKey;
    stroke.current = { x: event.clientX - box.left, y: event.clientY - box.top, before: keep ? value : [], flip: event.ctrlKey || event.metaKey, drawn: false, px: event.clientX, py: event.clientY };
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    const line = stroke.current;
    if (!line) return;
    [line.px, line.py] = [event.clientX, event.clientY];
    redraw();
    if (line.drawn && !event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drop = (event: PointerEvent<HTMLElement>) => {
    const line = stroke.current;
    stroke.current = null;
    setFrame(null);
    if (line?.drawn || event.button !== 0) return;
    if (event.pointerType === "touch" && Math.hypot(event.clientX - landed.current[0], event.clientY - landed.current[1]) > 10) return;
    const index = cells().findIndex((el) => el.contains(event.target as Node));
    const one = items[index];
    if (!one) {
      // Un clic dans le vide lâche tout, comme sur un bureau.
      if (line && !line.before.length) give([]);
      return;
    }
    setHere(index);
    if (event.pointerType === "touch" || event.ctrlKey || event.metaKey) return toggle(index);
    if (event.shiftKey) {
      const taken = between(anchor.current, index);
      return give(items.filter((item) => taken.includes(item.id)).map((item) => item.id));
    }
    anchor.current = index;
    give([one.id]);
  };
  const abandon = () => {
    const line = stroke.current;
    stroke.current = null;
    setFrame(null);
    if (line?.drawn) give([...line.before]);
  };

  const go = (index: number, event: KeyboardEvent) => {
    event.preventDefault();
    const next = Math.max(0, Math.min(items.length - 1, index));
    setHere(next);
    cells()[next]?.focus();
    if (!event.shiftKey) return void (anchor.current = next);
    const taken = between(anchor.current, next);
    give(items.filter((item) => taken.includes(item.id)).map((item) => item.id));
  };
  const search = useRef({ text: "", time: 0 });
  const keys = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (stroke.current) return abandon();
      if (value.length) {
        event.preventDefault();
        event.stopPropagation();
        give([]);
      }
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      return give(items.map((one) => one.id));
    }
    const all = cells();
    // Le nombre de colonnes dépend de la largeur : on le compte sur la première ligne.
    const columns = Math.max(1, all.filter((el) => el.offsetTop === all[0]?.offsetTop).length);
    const way = grid.current && getComputedStyle(grid.current).direction === "rtl" ? -1 : 1;
    const to = { ArrowRight: at + way, ArrowLeft: at - way, ArrowDown: at + columns, ArrowUp: at - columns, Home: 0, End: items.length - 1 }[event.key];
    if (to !== undefined) return to >= 0 && to < items.length ? go(to, event) : event.preventDefault();
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      return toggle(at);
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    const now = Date.now();
    search.current = { text: (now - search.current.time < 700 ? search.current.text : "") + event.key.toLocaleLowerCase(), time: now };
    const found = items.findIndex((one) => one.label.toLocaleLowerCase().startsWith(search.current.text));
    if (found >= 0) go(found, event);
  };

  const some = value.length > 0;
  return (
    <div {...rest} ref={root} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 id={`${id}-label`} className="text-(length:--sr-text-base)/[1.55] font-medium">{label}</h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" className={some ? "tabular-nums" : "text-(--sr-ink-2)"}>{some ? <bdi>{words.taken(value.length)}</bdi> : <span className="pointer-coarse:hidden">{words.hint}</span>}</p>
          {some && actions}
          <button type="button" onClick={() => give(some ? [] : items.map((one) => one.id))} className="inline-flex min-h-8 items-center rounded-(--sr-radius-control) px-2.5 font-medium text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-11">{some ? words.none : words.all}</button>
        </div>
      </div>
      <div
        ref={grid}
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby={`${id}-label`}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={abandon}
        onLostPointerCapture={() => stroke.current?.drawn && abandon()}
        onKeyDown={keys}
        // Un tracé sélectionnerait aussi les noms, ou traînerait l'image du navigateur.
        onDragStart={(e) => e.preventDefault()}
        className="relative grid gap-3 select-none"
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${least}px, 100%), 1fr))` }}
      >
        {items.map((item, i) => {
          const taken = value.includes(item.id);
          return (
            <div
              key={item.id}
              role="option"
              aria-selected={taken}
              aria-label={item.label}
              tabIndex={i === at ? 0 : -1}
              onFocus={() => setHere(i)}
              className={`relative min-w-0 rounded-(--sr-radius-control) outline-(--sr-mark) outline-offset-2 transition-[background-color,box-shadow] duration-(--sr-dur-tap) focus-visible:outline-2 ${taken ? "bg-(--sr-mark-wash) shadow-[0_0_0_2px_var(--sr-mark)]" : "hover:bg-(--sr-lift)"}`}
            >
              {children(item, taken)}
              {taken && (
                <span aria-hidden="true" className="absolute end-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-(--sr-mark) text-(--sr-on-mark) forced-colors:outline">
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3.4 8.6 3 3 6.2-6.8" />
                  </svg>
                </span>
              )}
            </div>
          );
        })}
        {frame && <span aria-hidden="true" className="pointer-events-none absolute z-10 rounded-[2px] border border-(--sr-mark) bg-(--sr-mark)/12" style={{ left: frame.left, top: frame.top, width: frame.right - frame.left, height: frame.bottom - frame.top }} />}
      </div>
    </div>
  );
}
