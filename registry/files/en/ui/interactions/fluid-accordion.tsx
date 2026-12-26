"use client";

import type { ComponentProps, ReactNode } from "react";

export interface AccordionItem {
  id: string;
  title: string;
  /** Short detail, at the end of the title row. */
  aside?: string;
  content: ReactNode;
}

export interface FluidAccordionProps extends Omit<ComponentProps<"div">, "children"> {
  /** The questions and their answers, in order. */
  items: readonly AccordionItem[];
  /**
   * Name of the group: opening a row closes the others. Without a name, several rows stay open.
   */
  name?: string;
  /** Row open at the start. */
  defaultOpen?: string;
  /** Heading level of the rows, for a list of frequent questions. Without it, plain text. */
  level?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

/** Rows that open at the exact height of their content. No JavaScript: it is the browser's details element. */
export function FluidAccordion({ items, name, defaultOpen, level, className = "", ...rest }: FluidAccordionProps) {
  const Title = level ? (`h${level}` as const) : "span";
  return (
    <div {...rest} className={`border-t border-(--sr-rule) text-(--sr-ink) [interpolate-size:allow-keywords] ${className}`}>
      {items.map((item) => (
        <details
          key={item.id}
          name={name}
          open={item.id === defaultOpen}
          className="group/line border-b border-(--sr-rule) details-content:h-0 details-content:overflow-clip details-content:opacity-0 details-content:transition-[height,opacity,content-visibility] details-content:transition-discrete details-content:duration-(--sr-dur-slow) details-content:ease-(--sr-ease-enter) open:details-content:h-auto open:details-content:opacity-100"
        >
          <summary className="group/head flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-(--sr-radius-control) py-3 outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
            <Title className="min-w-0 flex-1 text-(length:--sr-text-base)/[1.55] font-medium text-balance decoration-(--sr-edge) underline-offset-4 group-hover/head:underline">{item.title}</Title>
            {item.aside && <span className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{item.aside}</span>}
            {/* A plus that becomes a minus: the vertical bar lies down. */}
            <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M3 8h10" />
              <path d="M8 3v10" className="origin-center transition-[rotate] duration-(--sr-dur-slow) ease-(--sr-ease-enter) group-open/line:rotate-90" />
            </svg>
          </summary>
          <div className="max-w-prose pe-8 pb-5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
