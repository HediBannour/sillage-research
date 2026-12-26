"use client";

import { useImperativeHandle, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { between, usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface ScreenShowcaseProps extends Omit<ComponentProps<"section">, "children"> {
  /** The page to show, in full: a long screenshot or real components. It scrolls inside the screen. */
  page: ReactNode;
  /** The same one on a phone. On a narrow screen, this is the one people see. */
  phone?: ReactNode;
  /** What the screens show, said in one sentence. */
  alt: string;
  /** The address shown at the top of the window. */
  address?: string;
  /**
   * Tilt of the screen before it straightens up, in degrees.
   * @default 48
   */
  recline?: number;
  /**
   * Scroll length, in window heights.
   * @default 2
   */
  length?: number;
  className?: string;
}

/** A tilted screen straightens up as you scroll, then the page it shows scrolls in turn. */
export function ScreenShowcase({ page, phone, alt, address, recline = 48, length = 2, className = "", style, ref, ...rest }: ScreenShowcaseProps) {
  const track = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => track.current as HTMLElement, []);
  const reduced = useReducedMotion(track);
  usePassage(track, ({ hold, cross, view }, el) => {
    // It straightens up while it arrives: when the section locks, it is already almost upright.
    const height = el.offsetHeight;
    const enter = (cross * (view + height)) / view;
    el.style.setProperty("--up", String(reduced ? 1 : between(enter, 0.35, 1.25)));
    el.style.setProperty("--run", String(reduced ? 0 : between(hold, 0.16, 0.94)));
  });
  /** The content goes down by what overflows the screen, no more, no less. */
  const glide = "[translate:0_calc(var(--run,0)*min(0px,100cqh_-_100%))]";
  return (
    <section {...rest} ref={track} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) ${className}`} style={{ "--recline": `${recline}deg`, ...(!reduced && { height: `calc(${length + 1} * var(--story-view, 100svh))` }), ...style } as CSSProperties}>
      <div role="img" aria-label={alt} className={`grid place-items-center overflow-hidden px-6 @container ${reduced ? "py-10" : "sticky top-0 h-(--story-view,100dvh)"}`}>
        <div inert className="relative grid h-[min(calc(var(--story-view,100svh)*0.8),40rem)] w-full max-w-5xl place-items-center [perspective:1600px]">
          <div className={`relative h-full w-full flex-col overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-paper) shadow-(--sr-float) [transform-origin:50%_100%] [transform:translateY(calc((1_-_var(--up,0))*6%))_rotateX(calc((1_-_var(--up,0))*var(--recline)))_scale(calc(0.86_+_var(--up,0)*0.14))] ${phone ? "hidden @2xl:flex" : "flex"}`}>
            <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-(--sr-rule) bg-(--sr-card) px-4">
              {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-(--sr-rule-strong)" />)}
              {address && <span className="mx-auto max-w-[60%] truncate rounded-(--sr-radius-control) bg-(--sr-paper) px-4 py-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)"><bdi>{address}</bdi></span>}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden [container-type:size]"><div className={glide}>{page}</div></div>
          </div>
          {phone && (
            <div className="relative aspect-[9/19] h-[92%] overflow-hidden rounded-[2.2rem] border-[6px] border-(--sr-lift) bg-(--sr-paper) shadow-(--sr-float) @2xl:absolute @2xl:end-[4%] @2xl:-bottom-[4%] @2xl:h-[74%] @2xl:[transform:translateY(calc((1_-_var(--up,0))*70%))]">
              <div className="size-full overflow-hidden [container-type:size]"><div className={glide}>{phone}</div></div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
