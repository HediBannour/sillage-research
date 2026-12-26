"use client";

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";

export interface SplitSide {
  id: string;
  /** Pour qui : « Je loue mon studio ». Écrit à la première personne, on s'y reconnaît plus vite. */
  title: string;
  /** Ce qu'il y trouve, en une phrase. */
  text: string;
  /** Le verbe du lien. */
  action: string;
  href: string;
  /** Un dessin ou une image, derrière le texte. */
  scene?: ReactNode;
}

export interface SplitCtaProps extends Omit<ComponentProps<"section">, "children" | "aria-label"> {
  /** Deux publics, et deux seulement. */
  sides: readonly [SplitSide, SplitSide];
  /** Nom du choix, lu par un lecteur d'écran. */
  label: string;
  /** Une sortie pour qui ne se reconnaît dans aucun des deux. */
  other?: { label: string; href: string };
  /**
   * Pente de la couture, en pour cent de la largeur.
   * @default 8
   */
  slant?: number;
  className?: string;
}

/** Deux publics, deux chemins. La couture penche, et recule devant le côté que l'on approche. */
export function SplitCta({ sides, label, other, slant = 8, className = "", style, ...rest }: SplitCtaProps) {
  const [near, setNear] = useState<0 | 1 | null>(null);
  const seam = near === null ? 50 : near === 0 ? 56 : 44;
  return (
    // Le texte tient dans la plus petite largeur de chaque côté : la couture ne passe jamais dessus.
    <section {...rest} aria-label={label} className={`[:where(&)]:w-full text-(--sr-ink) @container ${className}`} style={{ "--seam": `${seam}%`, "--lean": `${slant / 2}%`, ...style } as CSSProperties}>
      <div className="relative isolate grid overflow-hidden rounded-(--sr-radius-panel) max-@2xl:grid-rows-2 @2xl:h-[28rem]" onPointerLeave={() => setNear(null)}>
        {sides.map((side, i) => (
          <a
            key={side.id}
            href={side.href}
            data-near={near === i}
            onPointerEnter={(event) => event.pointerType === "mouse" && setNear(i === 0 ? 0 : 1)}
            onFocus={() => setNear(i === 0 ? 0 : 1)}
            onBlur={() => setNear(null)}
            className={`group/side relative flex min-h-88 outline-none @2xl:absolute @2xl:inset-0 @2xl:transition-[clip-path] @2xl:duration-(--sr-dur-slow) @2xl:ease-(--sr-ease-enter) ${
              i === 0
                ? "bg-(--sr-mark) text-(--sr-on-mark) @2xl:z-10 @2xl:[clip-path:polygon(0_0,calc(var(--seam)_+_var(--lean))_0,calc(var(--seam)_-_var(--lean))_100%,0_100%)] rtl:@2xl:[clip-path:polygon(100%_0,calc(100%_-_var(--seam)_-_var(--lean))_0,calc(100%_-_var(--seam)_+_var(--lean))_100%,100%_100%)]"
                : "justify-end bg-(--sr-card)"
            }`}
          >
            {side.scene && <span aria-hidden="true" className={`absolute top-0 block h-1/2 w-full transition-[translate] duration-(--sr-dur-scene) ease-(--sr-ease-enter) @2xl:h-[48%] @2xl:w-1/2 ${i === 0 ? "start-0 group-data-[near=true]/side:translate-x-[4%]" : "end-0 group-data-[near=true]/side:-translate-x-[4%]"}`}>{side.scene}</span>}
            <span className={`relative flex w-full flex-col justify-end p-7 @2xl:w-[43%] @2xl:p-10 ${i === 0 ? "@2xl:pe-6" : "@2xl:ps-6"}`}>
              <span className="text-(length:--sr-text-2xl)/[1.08] leading-tight font-medium tracking-tight text-balance">{side.title}</span>
              <span className={`mt-2 max-w-sm text-pretty ${i === 0 ? "opacity-80" : "text-(--sr-ink-2)"}`}>{side.text}</span>
              {/* Le trait s'allonge sous le verbe : la zone entière est le lien, il en montre le bord. */}
              <span className="mt-6 grid w-fit font-medium group-focus-visible/side:rounded-(--sr-radius-inner) group-focus-visible/side:outline-2 group-focus-visible/side:outline-offset-4 group-focus-visible/side:outline-current">
                {side.action}
                <span aria-hidden="true" className="mt-1 h-0.5 origin-left scale-x-25 bg-current transition-[scale] duration-(--sr-dur-slow) ease-(--sr-ease-enter) group-data-[near=true]/side:scale-x-100 rtl:origin-right" />
              </span>
            </span>
          </a>
        ))}
      </div>
      {other && <p className="mt-4 text-center text-(length:--sr-text-sm)/[1.45]"><a href={other.href} className="inline-flex min-h-11 items-center text-(--sr-ink-2) underline decoration-(--sr-edge) underline-offset-4 outline-(--sr-mark) hover:text-(--sr-ink) hover:decoration-(--sr-ink) focus-visible:outline-2">{other.label}</a></p>}
    </section>
  );
}
