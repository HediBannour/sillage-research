"use client";

import { useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";

export interface PageNavProps extends Omit<ComponentProps<"nav">, "aria-label" | "children" | "onChange"> {
  /** What is being browsed: “Pages of orders”. */
  label: string;
  /** The page shown. The first is 1. */
  page: number;
  /** Number of pages. */
  pages: number;
  /** Optional when `href` is enough. */
  onChange?: (page: number) => void;
  /** Address of a page. The numbers become links: they open in another tab and can be read without JavaScript. */
  href?: (page: number) => string;
  /**
   * Number of slots. It never changes from one page to the next: “next” stays under the finger.
   * @default 7
   */
  room?: 7 | 9 | 11;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  previous: "Previous page",
  next: "Next page",
  page: (page: number) => `Page ${page}`,
  jump: (from: number, to: number) => `Go to a page, from ${from} to ${to}`,
  of: (pages: number) => `of ${pages}`,
  shown: (page: number, pages: number) => `Page ${page} of ${pages}`,
};

/** The slots to show. `null`: hidden pages. Beyond `room` pages, there are always `room` of them. */
export function pagesOf(page: number, pages: number, room = 7): (number | null)[] {
  const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (pages <= room) return run(1, pages);
  const near = (room - 5) / 2;
  if (page <= room - 3) return [...run(1, room - 2), null, pages];
  if (page >= pages - (room - 4)) return [1, null, ...run(pages - room + 3, pages)];
  return [1, null, ...run(page - near, page + near), null, pages];
}

const BOX = "relative h-10 w-(--cell) shrink-0 rounded-(--sr-radius-control) font-medium tabular-nums outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2 pointer-coarse:h-11";
const CELL = `grid place-items-center ${BOX}`;

/** The pages of a long list. The ellipsis is a field: you type the number there, without clicking twenty times. */
export function PageNav({ label, page, pages, onChange, href, room = 7, labels, className = "", style, ...rest }: PageNavProps) {
  const words = { ...LABELS, ...labels };
  const cells = pagesOf(page, pages, room);
  const go = (to: number) => {
    const next = Math.max(1, Math.min(pages, to));
    if (next === page) return;
    if (onChange) onChange(next);
    else if (href) location.assign(href(next));
  };
  const press = (event: MouseEvent, to: number) => {
    // A click with Ctrl or Shift opens a tab: the browser takes care of it.
    if (href && (!onChange || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event.preventDefault();
    go(to);
  };
  const step = (by: -1 | 1) => {
    const to = page + by;
    const ended = to < 1 || to > pages;
    const shared = {
      "aria-label": by < 0 ? words.previous : words.next,
      // At the end, the button stays in place and keeps the focus. It no longer does anything.
      "aria-disabled": ended || undefined,
      onClick: (e: MouseEvent) => (ended ? e.preventDefault() : press(e, to)),
      className: `${CELL} ${ended ? "cursor-default text-(--sr-ink-3) opacity-50" : "cursor-pointer text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)"}`,
      children: <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={by < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} /></svg>,
    };
    return href && !ended ? <a {...shared} href={href(to)} rel={by < 0 ? "prev" : "next"} /> : <button {...shared} type="button" />;
  };
  // Narrow: the number and the total. Wide: the slots.
  const [small, wide] = room === 7 ? ["@md:hidden", "@max-md:hidden"] : room === 9 ? ["@lg:hidden", "@max-lg:hidden"] : ["@xl:hidden", "@max-xl:hidden"];
  return (
    <nav {...rest} aria-label={label} className={`@container [:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} style={{ ["--cell" as string]: `max(2.75rem, ${String(pages).length}ch + 1.5rem)`, ...style }}>
      <div className="flex items-center justify-center gap-1">
        {step(-1)}
        <div className={`flex items-center gap-2 px-2 ${small}`}>
          <Jump page={page} from={1} to={pages} words={words} onGo={go} />
          <span className="text-(--sr-ink-2) tabular-nums">{words.of(pages)}</span>
        </div>
        <ol className={`relative flex ${wide}`}>
          <li aria-hidden="true" className="absolute inset-y-0 start-0 w-(--cell) rounded-(--sr-radius-control) bg-(--sr-mark) transition-[translate] duration-(--sr-dur-base) ease-(--sr-ease-enter) [--way:1] motion-reduce:transition-none rtl:[--way:-1] forced-colors:bg-[Highlight]" style={{ translate: `calc(${cells.indexOf(page)} * var(--way) * 100%)` }} />
          {cells.map((cell, i) => {
            if (cell === null) return <li key={`gap-${i}`}><Jump from={(cells[i - 1] ?? 1) + 1} to={(cells[i + 1] ?? pages) - 1} words={words} onGo={go} /></li>;
            const on = cell === page;
            const shared = {
              "aria-label": words.page(cell),
              "aria-current": on ? ("page" as const) : undefined,
              onClick: (e: MouseEvent) => press(e, cell),
              className: `${CELL} cursor-pointer transition-colors duration-(--sr-dur-base) ${on ? "text-(--sr-on-mark) forced-colors:text-[HighlightText]" : "text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)"}`,
              children: cell,
            };
            return <li key={cell}>{href ? <a {...shared} href={href(cell)} /> : <button {...shared} type="button" />}</li>;
          })}
        </ol>
        {step(1)}
      </div>
      <span role="status" className="sr-only">{words.shown(page, pages)}</span>
    </nav>
  );
}

/** A field the size of a slot. At rest: the page shown, or an ellipsis. */
function Jump({ page, from, to, words, onGo }: { page?: number; from: number; to: number; words: typeof LABELS; onGo: (page: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const send = () => {
    const wanted = Number.parseInt(typed ?? "", 10);
    setTyped(null);
    if (Number.isFinite(wanted)) onGo(wanted);
  };
  return (
    <input
      type="text"
      inputMode="numeric"
      enterKeyHint="go"
      autoComplete="off"
      aria-label={words.jump(from, to)}
      title={words.jump(from, to)}
      placeholder={page === undefined ? "…" : String(page)}
      value={typed ?? (page === undefined ? "" : String(page))}
      onFocus={(e) => page !== undefined && e.currentTarget.select()}
      onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, String(to).length + 1))}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
          e.preventDefault();
          send();
        } else if (e.key === "Escape" && typed !== null) {
          e.stopPropagation();
          setTyped(null);
        }
      }}
      // The iPhone keyboard has no Enter for numbers: leaving the field goes there too, except for another slot.
      onBlur={(e: FocusEvent<HTMLInputElement>) => (e.relatedTarget instanceof Node && e.currentTarget.closest("nav")?.contains(e.relatedTarget) ? setTyped(null) : send())}
      className={`${BOX} cursor-pointer bg-transparent text-center placeholder:text-(--sr-ink-2) hover:bg-(--sr-lift) focus:cursor-text focus:bg-(--sr-card) pointer-coarse:text-(length:--sr-text-base)/[1.55] ${page === undefined ? "" : "border border-(--sr-edge)"}`}
    />
  );
}
