"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { concerns } from "@/lib/sillage/inert-zone";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface BoardColumn {
  id: string;
  title: string;
  /** Nombre de cartes permis. Les places libres se voient, et une colonne pleine refuse. */
  limit?: number;
}
export interface BoardMove {
  id: string;
  column: string;
  /** Rang dans la colonne d'arrivée, à partir de 0. */
  index: number;
}

export interface KanbanBoardProps<T extends { id: string; column: string }> extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Nom du tableau de cartes. */
  label: string;
  /** Les colonnes, dans l'ordre du travail. */
  columns: readonly BoardColumn[];
  /** Les cartes. Leur ordre ici est leur ordre dans la colonne. */
  items: readonly T[];
  /** La nouvelle liste, et ce qui a bougé, pour le serveur. */
  onChange: (items: T[], move: BoardMove) => void;
  /** Contenu d'une carte. */
  children: (item: T) => ReactNode;
  /** Nom d'une carte, pour la poignée et les annonces. */
  nameOf: (item: T) => string;
  /** Pourquoi cette carte ne va pas dans cette colonne, ou `null`. S'ajoute à la limite. */
  refuse?: (item: T, column: BoardColumn) => string | null;
  /** La carte tenue reste dans la page, au lieu de passer au-dessus de tout. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  move: (name: string) => `Déplacer ${name}`,
  hint: "Flèches haut et bas pour changer de rang, gauche et droite pour changer de colonne.",
  moved: (name: string, column: string, rank: number, count: number) => `${name}, ${column}, en position ${rank} sur ${count}`,
  count: (count: number, limit: number | undefined) => (limit === undefined ? String(count) : `${count} / ${limit}`),
  full: (limit: number) => `Plein\u00a0: ${limit} au plus`,
  refused: (name: string, column: string, why: string) => `${name} ne va pas dans ${column}. ${why}`,
};

/** Retire la carte, puis la pose au rang voulu de la colonne voulue. L'ordre des autres ne change pas. */
export function placeCard<T extends { id: string; column: string }>(items: readonly T[], { id, column, index }: BoardMove): T[] {
  const card = items.find((item) => item.id === id);
  if (!card) return [...items];
  const rest = items.filter((item) => item.id !== id);
  const mates = rest.filter((item) => item.column === column);
  const next = mates[index];
  const last = mates.at(-1);
  const at = next ? rest.indexOf(next) : last ? rest.indexOf(last) + 1 : rest.length;
  return [...rest.slice(0, at), { ...card, column }, ...rest.slice(at)];
}

interface Held {
  id: string;
  /** Sa place et sa taille quand on l'a prise. */
  box: { left: number; top: number; width: number; height: number };
  /** L'emplacement gardé pour elle. */
  column: string;
  index: number;
  /** La colonne survolée qui ne la prend pas. */
  denied: string | null;
}
const EDGE = 48;

/** Des cartes que l'on fait avancer. Une colonne limitée montre ses places libres, et refuse avant que l'on lâche. */
export function KanbanBoard<T extends { id: string; column: string }>({ label, columns, items, onChange, children, nameOf, refuse, contained = false, labels, className = "", ref, ...rest }: KanbanBoardProps<T>) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const ghost = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(root);
  const [held, setHeld] = useState<Held | null>(null);
  /** Un refus reste écrit en tête de colonne, le temps de le lire. */
  const [denial, setDenial] = useState<{ column: string; why: string } | null>(null);
  const [said, setSaid] = useState("");
  const now = useRef<Held | null>(null);
  const grip = useRef<{ x: number; y: number; at: [number, number]; frame: number; stop: AbortController } | null>(null);
  const before = useRef(new Map<string, DOMRect>());
  const put = (next: Held | null) => {
    now.current = next;
    setHeld(next);
  };

  const cards = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])];
  const remember = () => cards().forEach((card) => before.current.set(card.dataset.card ?? "", card.getBoundingClientRect()));
  // Les cartes glissent de l'endroit où l'œil les a laissées à leur vraie place.
  const order = `${items.map((item) => `${item.id}@${item.column}`).join()}|${held?.column ?? ""}|${held?.index ?? ""}`;
  useLayoutEffect(() => {
    for (const card of cards()) {
      const was = before.current.get(card.dataset.card ?? "");
      const is = card.getBoundingClientRect();
      const [x, y] = was ? [was.left - is.left, was.top - is.top] : [0, 0];
      if (!reduced && Math.abs(x) + Math.abs(y) > 1) card.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 230, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" });
    }
    before.current.clear();
  }, [order, reduced]);
  useEffect(() => {
    if (!denial) return;
    const timer = setTimeout(() => setDenial(null), 2600);
    return () => clearTimeout(timer);
  }, [denial]);

  const card = held && items.find((item) => item.id === held.id);
  const matesOf = (column: string, but?: string) => items.filter((item) => item.column === column && item.id !== but);
  const whyNot = (item: T, column: BoardColumn) => {
    if (item.column === column.id) return null;
    if (column.limit !== undefined && matesOf(column.id, item.id).length >= column.limit) return words.full(column.limit);
    return refuse?.(item, column) ?? null;
  };
  const commit = (item: T, column: BoardColumn, index: number) => {
    const move = { id: item.id, column: column.id, index };
    setSaid(words.moved(nameOf(item), column.title, index + 1, matesOf(column.id, item.id).length + 1));
    onChange(placeCard(items, move), move);
  };
  const deny = (item: T, column: BoardColumn, why: string) => {
    setDenial({ column: column.id, why });
    setSaid(words.refused(nameOf(item), column.title, why));
  };

  /** La colonne et le rang que vise la carte tenue. Tout se lit dans la mise en page, que les glissements en cours ne faussent pas. */
  const aim = () => {
    const g = grip.current;
    const was = now.current;
    const item = was && items.find((i) => i.id === was.id);
    if (!g || !was || !item || !root.current) return;
    const [x, y] = g.at;
    if (ghost.current) ghost.current.style.transform = `translate(${x - g.x}px, ${y - g.y}px)`;
    const list = [...root.current.querySelectorAll<HTMLElement>("[data-list]")].find((l) => {
      const box = l.getBoundingClientRect();
      return x >= box.left - 8 && x <= box.right + 8;
    });
    const column = columns.find((c) => c.id === list?.dataset.list);
    if (!list || !column) return void (was.denied && put({ ...was, denied: null }));
    if (whyNot(item, column)) return void (was.denied !== column.id && put({ ...was, denied: column.id }));
    const middle = was.box.top + y - g.y + was.box.height / 2 - list.getBoundingClientRect().top;
    const mates = [...list.querySelectorAll<HTMLElement>("[data-card]")].map((c) => c.offsetTop + c.offsetHeight / 2);
    let index = was.column === column.id ? was.index : mates.filter((m) => m < middle).length;
    while (index > 0 && middle < (mates[index - 1] ?? 0)) index--;
    while (index < mates.length && middle > (mates[index] ?? 0)) index++;
    if (was.column === column.id && was.index === index && !was.denied) return;
    remember();
    put({ ...was, column: column.id, index, denied: null });
  };
  const drop = (keep: boolean) => {
    const g = grip.current;
    const was = now.current;
    const item = was && items.find((i) => i.id === was.id);
    grip.current = null;
    g?.stop.abort();
    if (g) cancelAnimationFrame(g.frame);
    if (!was || !item) return;
    // La carte part de l'endroit où on la lâche, et rejoint sa place.
    remember();
    if (ghost.current) before.current.set(item.id, ghost.current.getBoundingClientRect());
    put(null);
    if (!keep) return;
    const denied = columns.find((c) => c.id === was.denied);
    const column = columns.find((c) => c.id === was.column);
    if (denied) deny(item, denied, whyNot(item, denied) ?? "");
    else if (column && (column.id !== item.column || was.index !== matesOf(item.column).indexOf(item))) commit(item, column, was.index);
  };
  const lift = (item: T, box: DOMRect) => {
    const g = grip.current;
    if (!g) return;
    setDenial(null);
    remember();
    put({ id: item.id, box: { left: box.left, top: box.top, width: box.width, height: box.height }, column: item.column, index: matesOf(item.column).indexOf(item), denied: null });
    // Près d'un bord, le tableau ou la page avance sous la carte.
    const board = root.current;
    const port = board && scrollPort(board);
    const place = () => `${board?.scrollLeft} ${port ? port.scrollTop : scrollY}`;
    const push = (value: number) => Math.max(-14, Math.min(14, value * 0.3));
    const drift = () => {
      if (grip.current !== g || !board) return;
      const [x, y] = g.at;
      const frame = board.getBoundingClientRect();
      const view = port?.getBoundingClientRect();
      const across = Math.max(0, x - (Math.min(innerWidth, frame.right) - EDGE)) - Math.max(0, Math.max(0, frame.left) + EDGE - x);
      const down = Math.max(0, y - (Math.min(innerHeight, view?.bottom ?? innerHeight) - EDGE)) - Math.max(0, Math.max(0, view?.top ?? 0) + EDGE - y);
      const was = place();
      if (across) board.scrollBy({ left: push(across), behavior: "instant" });
      if (down) (port ?? window).scrollBy({ top: push(down), behavior: "instant" });
      if (place() !== was) live.current.aim();
      g.frame = requestAnimationFrame(drift);
    };
    g.frame = requestAnimationFrame(drift);
  };
  const press = (event: PointerEvent<HTMLElement>, item: T) => {
    if (event.button !== 0 || !event.isPrimary || grip.current) return;
    const target = event.target as HTMLElement;
    const handle = target.closest("[data-handle]");
    // À la souris, toute la carte se prend. Au doigt, la poignée seule : ailleurs, on fait défiler.
    if (!handle && (event.pointerType !== "mouse" || target.closest("a, button, input, select, textarea, label"))) return;
    const box = event.currentTarget.getBoundingClientRect();
    const { pointerId, clientX: x, clientY: y } = event;
    const stop = new AbortController();
    grip.current = { x, y, at: [x, y], frame: 0, stop };
    // La carte tenue quitte sa liste : c'est la page qui suit le doigt, pas elle.
    const on = <K extends "pointermove" | "pointerup" | "pointercancel">(type: K, act: (e: globalThis.PointerEvent) => void) => window.addEventListener(type, (e) => e.pointerId === pointerId && act(e), { signal: stop.signal });
    on("pointermove", (e) => {
      if (!grip.current) return;
      grip.current.at = [e.clientX, e.clientY];
      if (!now.current && Math.hypot(e.clientX - x, e.clientY - y) > 4) lift(item, box);
      live.current.aim();
    });
    on("pointerup", () => live.current.drop(true));
    on("pointercancel", () => live.current.drop(false));
  };
  const live = useRef({ aim, drop });
  useEffect(() => {
    live.current = { aim, drop };
  });
  useEffect(() => () => grip.current?.stop.abort(), []);

  // La carte tenue vit au-dessus de la page entière : ni la colonne ni le tableau ne la coupent.
  const holding = held?.id;
  useLayoutEffect(() => {
    if (!holding) return;
    if (!contained) ghost.current?.showPopover();
    live.current.aim();
    const cancel = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || !concerns(event, root.current)) return;
      event.preventDefault();
      event.stopPropagation();
      live.current.drop(false);
    };
    document.addEventListener("keydown", cancel, true);
    return () => document.removeEventListener("keydown", cancel, true);
  }, [holding, contained]);

  const keys = (event: KeyboardEvent, item: T) => {
    const rtl = root.current !== null && getComputedStyle(root.current).direction === "rtl";
    const down = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    const side = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[event.key];
    if (!down && !side) return;
    event.preventDefault();
    const mates = matesOf(item.column);
    const rank = mates.indexOf(item);
    const at = columns.findIndex((c) => c.id === item.column);
    // Une colonne qui refuse se saute : elle ne barre pas la route à la suivante.
    const ahead = !side ? [columns[at]] : side > 0 ? columns.slice(at + 1) : columns.slice(0, at).reverse();
    const column = ahead.find((c) => c && !whyNot(item, c));
    const [first] = ahead;
    if (!column) {
      if (first) deny(item, first, whyNot(item, first) ?? "");
      return;
    }
    const index = side ? Math.min(rank, matesOf(column.id).length) : rank + (down ?? 0);
    if (index < 0 || (down && index >= mates.length)) return;
    setDenial(null);
    remember();
    commit(item, column, index);
    requestAnimationFrame(() => {
      const next = cards().find((c) => c.dataset.card === item.id);
      next?.querySelector<HTMLElement>("[data-handle]")?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "instant" : "smooth" });
    });
  };

  const face = "relative flex items-start gap-1 rounded-(--sr-radius-control) border border-(--sr-rule) bg-(--sr-card) py-3 ps-3.5 pe-1.5";
  const body = (item: T, floating = false) => (
    <>
      <div className="min-w-0 flex-1">{children(item)}</div>
      <button
        type="button"
        data-handle=""
        tabIndex={floating ? -1 : undefined}
        aria-label={words.move(nameOf(item))}
        aria-describedby={`${id}-hint`}
        onKeyDown={(e) => keys(e, item)}
        className="-my-1.5 grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-(--sr-radius-control) text-(--sr-ink-3) outline-(--sr-mark) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:w-9"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">{[4, 8, 12].flatMap((y) => [6, 10].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}</svg>
      </button>
    </>
  );
  return (
    <div {...rest} ref={root} role="group" aria-label={label} className={`[:where(&)]:relative [:where(&)]:w-full overflow-x-auto overscroll-x-contain text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${held ? "select-none" : "snap-x"} ${className}`}>
      <div className="grid auto-cols-[minmax(13.5rem,1fr)] grid-flow-col gap-3">
        {columns.map((column) => {
          const mates = matesOf(column.id, held?.id);
          const aimed = held?.column === column.id;
          const filled = mates.length + (aimed ? 1 : 0);
          const free = column.limit === undefined ? 0 : Math.max(0, column.limit - filled);
          const why = (held?.denied === column.id && card ? whyNot(card, column) : null) ?? (denial?.column === column.id ? denial.why : null);
          const rows: (T | null)[] = [...mates];
          if (held && aimed) rows.splice(held.index, 0, null);
          return (
            <section key={column.id} aria-label={column.title} className="flex min-w-0 snap-start flex-col gap-2">
              <h3 className="flex min-h-6 items-baseline justify-between gap-3 px-1">
                <span className="truncate font-medium">{column.title}</span>
                <bdi className={`shrink-0 tabular-nums ${why ? "font-medium text-(--sr-warn)" : "text-(--sr-ink-2)"}`}>{why ?? words.count(filled, column.limit)}</bdi>
              </h3>
              <ul data-list={column.id} className={`relative flex min-h-24 flex-1 flex-col gap-2 rounded-(--sr-radius-panel) p-1 transition-[background-color] duration-(--sr-dur-quick) ${why ? "bg-(--sr-warn-wash)" : aimed ? "bg-(--sr-surface)" : ""}`}>
                {rows.map((item) =>
                  item ? (
                    <li key={item.id} data-card={item.id} onPointerDown={(e) => press(e, item)} className={`${face} hover:border-(--sr-rule-strong) ${held ? "" : "pointer-fine:cursor-grab"}`}>
                      {body(item)}
                    </li>
                  ) : (
                    <li key="slot" aria-hidden="true" className="shrink-0 rounded-(--sr-radius-control) border border-dashed border-(--sr-ink-2) bg-(--sr-lift)" style={{ height: held?.box.height }} />
                  ),
                )}
                {/* Une place par carte encore permise. */}
                {Array.from({ length: Math.min(free, 4) }, (_, i) => <li key={`free-${i}`} aria-hidden="true" className="min-h-11 shrink-0 rounded-(--sr-radius-control) border border-dashed border-(--sr-rule-strong)" />)}
              </ul>
            </section>
          );
        })}
      </div>
      {held && card && (
        <div ref={ghost} popover={contained ? undefined : "manual"} aria-hidden="true" className="pointer-events-none fixed z-30 inset-auto m-0 overflow-visible bg-transparent p-0 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) will-change-transform" style={{ left: held.box.left, top: held.box.top, width: held.box.width }}>
          <div className={`${face} shadow-(--sr-float)`}>{body(card, true)}</div>
        </div>
      )}
      <span id={`${id}-hint`} hidden>{words.hint}</span>
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
