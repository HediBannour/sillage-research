"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";

export interface GrainVeilProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Presence of the grain, from 0 to 1. Beyond 0.5, it reads as a style.
   * @default 0.3
   */
  amount?: number;
  /**
   * Fineness: 1 for fine film, 3 for a photocopy.
   * @default 1
   */
  size?: number;
  /**
   * Makes the grain shimmer, twelve times a second, like a film. Still, it goes unnoticed.
   * @default false
   */
  live?: boolean;
  /** The content: an image, a gradient, a whole section. The grain goes over it and lets clicks through. */
  children?: ReactNode;
  className?: string;
}

/** A square of noise, computed once by the browser then repeated. `stitchTiles` joins the edges: the seam does not show. */
const TILE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.6" intercept="-.8"/><feFuncG type="linear" slope="2.6" intercept="-.8"/><feFuncB type="linear" slope="2.6" intercept="-.8"/><feFuncA type="discrete" tableValues="1"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}")`;

/** Film grain laid over whatever you want, in CSS alone. It breaks the bands of a gradient and gives texture to a flat color. */
export function GrainVeil({ amount = 0.3, size = 1, live = false, children, className = "", style, ...rest }: GrainVeilProps) {
  return (
    <div {...rest} className={`[:where(&)]:relative isolate overflow-hidden ${className}`} style={style}>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[110px] bg-(image:--grain) mix-blend-overlay contrast-more:hidden ${live ? "animate-[sr-grain_1s_steps(1)_infinite] [animation-play-state:var(--sr-loop)]" : ""}`}
        style={{ "--grain": TILE, backgroundSize: `${220 * size}px`, opacity: amount } as CSSProperties}
      />
      {/* Overlay acts on neither black nor white: this second pass, very faint, leaves a trace there too. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-(image:--grain) mix-blend-normal contrast-more:hidden" style={{ "--grain": TILE, backgroundSize: `${220 * size}px`, opacity: amount * 0.12 } as CSSProperties} />
      {live && <style href="sr-grain" precedence="default">{"@keyframes sr-grain{0%{translate:0 0}8%{translate:-62px 38px}17%{translate:44px -71px}25%{translate:-24px -52px}33%{translate:81px 26px}42%{translate:-90px -12px}50%{translate:33px 77px}58%{translate:-47px 63px}67%{translate:72px -40px}75%{translate:-15px 92px}83%{translate:95px -83px}92%{translate:-78px -66px}}"}</style>}
    </div>
  );
}
