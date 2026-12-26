"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";

export interface GrainVeilProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Présence du grain, de 0 à 1. Au-delà de 0,5, il se lit comme un style.
   * @default 0.3
   */
  amount?: number;
  /**
   * Finesse : 1 pour une pellicule fine, 3 pour une photocopie.
   * @default 1
   */
  size?: number;
  /**
   * Fait vibrer le grain, douze fois par seconde, comme un film. Fixe, il se fait oublier.
   * @default false
   */
  live?: boolean;
  /** Le contenu : une image, un dégradé, une section entière. Le grain passe dessus et laisse passer les clics. */
  children?: ReactNode;
  className?: string;
}

/** Un carré de bruit, calculé une fois par le navigateur puis répété. `stitchTiles` raccorde les bords : la couture ne se voit pas. */
const TILE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.6" intercept="-.8"/><feFuncG type="linear" slope="2.6" intercept="-.8"/><feFuncB type="linear" slope="2.6" intercept="-.8"/><feFuncA type="discrete" tableValues="1"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}")`;

/** Un grain de pellicule posé sur ce que vous voulez, en CSS seul. Il casse les bandes d'un dégradé et donne une matière à un aplat. */
export function GrainVeil({ amount = 0.3, size = 1, live = false, children, className = "", style, ...rest }: GrainVeilProps) {
  return (
    <div {...rest} className={`[:where(&)]:relative isolate overflow-hidden ${className}`} style={style}>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[110px] bg-(image:--grain) mix-blend-overlay contrast-more:hidden ${live ? "animate-[sr-grain_1s_steps(1)_infinite] [animation-play-state:var(--sr-loop)]" : ""}`}
        style={{ "--grain": TILE, backgroundSize: `${220 * size}px`, opacity: amount } as CSSProperties}
      />
      {/* Overlay n'agit ni sur le noir ni sur le blanc : ce second passage, très faible, y laisse aussi une trace. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-(image:--grain) mix-blend-normal contrast-more:hidden" style={{ "--grain": TILE, backgroundSize: `${220 * size}px`, opacity: amount * 0.12 } as CSSProperties} />
      {live && <style href="sr-grain" precedence="default">{"@keyframes sr-grain{0%{translate:0 0}8%{translate:-62px 38px}17%{translate:44px -71px}25%{translate:-24px -52px}33%{translate:81px 26px}42%{translate:-90px -12px}50%{translate:33px 77px}58%{translate:-47px 63px}67%{translate:72px -40px}75%{translate:-15px 92px}83%{translate:95px -83px}92%{translate:-78px -66px}}"}</style>}
    </div>
  );
}
