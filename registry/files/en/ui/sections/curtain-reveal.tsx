"use client";

import { useImperativeHandle, useRef, type ComponentProps, type ReactNode } from "react";
import { usePassage } from "@/hooks/sillage/use-passage";

export interface CurtainRevealProps extends ComponentProps<"section"> {
  /** What lifts: the end of a page, an image, a chapter. */
  children: ReactNode;
  /** What was waiting beneath: a footer, an invitation, the next chapter. */
  under: ReactNode;
  /**
   * Rounding at the bottom of the curtain when it is up, in pixels.
   * @default 28
   */
  hem?: number;
  className?: string;
}

/** The end of a page lifts like a curtain, and uncovers what was waiting beneath. */
export function CurtainReveal({ children, under, hem = 28, className = "", ref, ...rest }: CurtainRevealProps) {
  const root = useRef<HTMLElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  usePassage(root, ({ view }, el) => {
    const [stage, box] = [floor.current, el.getBoundingClientRect()];
    if (!stage) return;
    const tall = stage.offsetHeight;
    // Taller than the frame, what lies beneath cannot wait as a whole: it simply follows the page.
    stage.dataset.held = String(tall <= view);
    const top = stage.getBoundingClientRect().bottom - tall;
    const shown = Math.max(0, Math.min(1, (stage.getBoundingClientRect().bottom - (box.bottom - tall)) / Math.max(1, tall)));
    el.style.setProperty("--shown", top > 0 || shown > 0 ? shown.toFixed(3) : "0");
  });
  return (
    <section {...rest} ref={root} className={`[:where(&)]:relative [:where(&)]:w-full isolate text-(--sr-ink) [clip-path:inset(0)] ${className}`}>
      <div className="relative z-10 overflow-hidden bg-(--sr-paper)" style={{ borderEndStartRadius: `calc(var(--shown, 0) * ${hem}px)`, borderEndEndRadius: `calc(var(--shown, 0) * ${hem}px)` }}>
        {children}
      </div>
      <div ref={floor} data-held="true" className="bottom-0 z-0 overflow-hidden data-[held=true]:sticky">
        {/* What lies beneath comes from close by, barely: it was there. */}
        <div className="[opacity:calc(0.35_+_var(--shown,0)*0.65)] [translate:0_calc((1_-_var(--shown,0))*var(--sr-shift-4)*-1)]">{under}</div>
      </div>
    </section>
  );
}
