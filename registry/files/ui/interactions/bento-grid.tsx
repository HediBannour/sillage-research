"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface BentoItem {
  id: string;
  title: string;
  text: string;
  /** Largeur souhaitée, en colonnes. La grille l'élargit s'il resterait un trou. */
  wide?: 1 | 2 | 3;
  /** Occupe deux rangées. */
  tall?: boolean;
  /** Ce que la case montre : un vrai morceau du produit, pas une icône. */
  scene?: ReactNode;
}

export interface BentoGridProps extends Omit<ComponentProps<"ul">, "children"> {
  /** Les cases, dans l'ordre de lecture. */
  items: readonly BentoItem[];
  /**
   * Hauteur d'une rangée, en pixels.
   * @default 260
   */
  row?: number;
  /**
   * Colonnes au plus. La grille en perd quand la place manque.
   * @default 3
   */
  columns?: 2 | 3 | 4;
  className?: string;
}

export interface BentoPlace {
  column: number;
  row: number;
  width: number;
  height: number;
}

/** Place les cases dans l'ordre, puis étire les voisines pour qu'aucun trou ne reste. */
export function packBento(wishes: readonly { wide?: number; tall?: boolean }[], columns: number): BentoPlace[] {
  const taken: number[][] = [];
  const at = (r: number, c: number) => taken[r]?.[c];
  const mark = (i: number, p: BentoPlace) => {
    for (let r = p.row; r < p.row + p.height; r++) for (let c = p.column; c < p.column + p.width; c++) (taken[r] ??= [])[c] = i;
  };
  const places = wishes.map((wish, i): BentoPlace => {
    const height = wish.tall && columns > 1 ? 2 : 1;
    for (let row = 0; ; row++)
      for (let column = 0; column < columns; column++) {
        let width = 0;
        while (width < Math.min(wish.wide ?? 1, columns) && column + width < columns && at(row, column + width) === undefined) width++;
        if (width === 0) continue;
        const place = { column, row, width, height };
        mark(i, place);
        return place;
      }
  });
  for (let row = 0; row < taken.length; row++)
    for (let column = 0; column < columns; column++) {
      if (at(row, column) !== undefined) continue;
      const left = at(row, column - 1);
      const above = at(row - 1, column);
      const grown = [left, above].some((i, way) => {
        const p = i === undefined ? undefined : places[i];
        if (i === undefined || !p) return false;
        const free = way === 0 ? Array.from({ length: p.height }, (_, k) => at(p.row + k, column)) : Array.from({ length: p.width }, (_, k) => at(row, p.column + k));
        if (free.some((x) => x !== undefined)) return false;
        if (way === 0) p.width++;
        else p.height++;
        mark(i, p);
        return true;
      });
      // La case de droite s'étend vers la gauche quand personne d'autre ne peut combler.
      const right = grown ? undefined : at(row, column + 1);
      const p = right === undefined ? undefined : places[right];
      if (right !== undefined && p && p.height === 1) {
        p.column--;
        p.width++;
        mark(right, p);
      }
    }
  return places;
}

/** Une grille de cases inégales, sans trou à aucune largeur. L'ordre de lecture reste celui de la liste. */
export function BentoGrid({ items, row = 260, columns = 3, className = "", ref, style, ...rest }: BentoGridProps) {
  const root = useRef<HTMLUListElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLUListElement, []);
  /** 0 tant que la largeur n'est pas connue : la page servie se lit déjà, sur autant de colonnes que la place le permet. */
  const [fit, setFit] = useState(0);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setFit(Math.max(1, Math.min(columns, Math.floor((el.clientWidth + 12) / 252))));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [columns]);
  const places = fit ? packBento(items, fit) : [];
  return (
    <ul {...rest} ref={root} className={`grid gap-3 text-(--sr-ink) ${className}`} style={{ gridTemplateColumns: `repeat(${fit || "auto-fit"}, minmax(${fit ? 0 : "min(100%, 240px)"}, 1fr))`, gridAutoRows: fit > 1 ? `${row}px` : "auto", ...style }}>
      {items.map((item, i) => {
        const p = places[i];
        return (
          <li
            key={item.id}
            className="relative flex min-w-0 flex-col justify-end overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface)"
            style={p && { gridColumn: `${p.column + 1} / span ${p.width}`, gridRow: `${p.row + 1} / span ${p.height}` }}
          >
            {item.scene && <div className={`relative flex-1 overflow-hidden ${fit > 1 ? "min-h-0" : "min-h-44"}`}>{item.scene}</div>}
            <div className="p-5">
              <h3 className="font-medium text-balance">{item.title}</h3>
              <p className="mt-1 max-w-prose text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{item.text}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
