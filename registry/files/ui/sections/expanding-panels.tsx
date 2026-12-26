"use client";

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";

export interface ExpandingPanel {
  id: string;
  title: string;
  text: string;
  /** L'image ou la scène. Elle est cadrée pour le panneau ouvert, et ne se déforme pas quand il se ferme. */
  scene: ReactNode;
}

export interface ExpandingPanelsProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Trois à six panneaux. */
  panels: readonly ExpandingPanel[];
  /** Nom du groupe, lu par un lecteur d'écran. */
  label: string;
  /** Panneau ouvert, si vous le tenez vous-même. */
  value?: string;
  /** Panneau ouvert au départ. Par défaut, le premier. */
  defaultValue?: string;
  /** Appelé quand un panneau s'ouvre. */
  onChange?: (id: string) => void;
  /**
   * Largeur du panneau ouvert, comparée aux autres.
   * @default 5
   */
  weight?: number;
  className?: string;
}

/** Des panneaux côte à côte. Celui que l'on approche prend la place, les autres gardent leur titre debout. */
export function ExpandingPanels({ panels, label, value, defaultValue, onChange, weight = 5, className = "", style, ...rest }: ExpandingPanelsProps) {
  const [own, setOwn] = useState(defaultValue ?? panels[0]?.id);
  const open = value ?? own;
  const show = (id: string) => {
    if (id === open) return;
    setOwn(id);
    onChange?.(id);
  };
  const tracks = panels.map((p) => (p.id === open ? `${weight}fr` : "1fr")).join(" ");
  // La largeur du texte une fois le panneau ouvert, marges ôtées : connue d'avance, il ne se replie pas pendant l'ouverture.
  const shut = panels.length - 1;
  const text = `calc((100cqw - ${shut / 2}rem) * ${(weight / (weight + shut)).toFixed(4)} - 2.5rem)`;
  return (
    <div {...rest} role="group" aria-label={label} className={`@container text-(--sr-on-veil) [:where(&)]:h-[30rem] [:where(&)]:w-full ${className}`} style={{ "--tracks": tracks, "--text": text, ...style } as CSSProperties}>
      <div className="grid h-full gap-2 [grid-template-rows:var(--tracks)] transition-[grid-template-columns,grid-template-rows] duration-(--sr-dur-scene) ease-(--sr-ease-move) @2xl:[grid-template-columns:var(--tracks)] @2xl:[grid-template-rows:minmax(0,1fr)]">
        {panels.map((panel) => {
          const on = panel.id === open;
          return (
            <button
              key={panel.id}
              type="button"
              aria-expanded={on}
              // Au doigt, on touche pour ouvrir : le survol n'existe pas.
              onPointerEnter={(e) => e.pointerType === "mouse" && show(panel.id)}
              onClick={() => show(panel.id)}
              onFocus={() => show(panel.id)}
              className="relative min-h-11 min-w-0 overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) text-start outline-(--sr-mark) outline-offset-2 focus-visible:outline-2"
            >
              {/* La scène garde une largeur fixe et reste centrée : le panneau la découvre, il ne l'étire pas. */}
              <span aria-hidden="true" className={`absolute inset-y-0 left-1/2 block w-full min-w-[34rem] -translate-x-1/2 transition-[filter,scale] duration-(--sr-dur-scene) ease-(--sr-ease-enter) ${on ? "" : "scale-[1.06] grayscale"}`}>{panel.scene}</span>
              <span aria-hidden="true" className={`absolute inset-0 bg-linear-to-t from-(--sr-veil) to-transparent to-60% transition-opacity duration-(--sr-dur-slow) ${on ? "" : "opacity-80"}`} />
              <span className="absolute inset-x-0 bottom-0 flex min-w-max flex-col p-5 max-@2xl:py-3">
                <span className={`text-(length:--sr-text-lg)/[1.4] font-medium whitespace-nowrap transition-opacity duration-(--sr-dur-slow) ${on ? "" : "@2xl:opacity-0"}`}>{panel.title}</span>
                <span className={`w-[min(26rem,70cqw)] text-(length:--sr-text-sm)/[1.45] @2xl:w-[min(26rem,var(--text))] transition-opacity ${on ? "delay-(--sr-dur-base) duration-(--sr-dur-slow)" : "h-0 opacity-0 duration-(--sr-dur-tap)"}`}>{panel.text}</span>
              </span>
              {/* Fermé et étroit, le titre se lit debout. */}
              <span aria-hidden="true" className={`absolute bottom-5 left-1/2 hidden -translate-x-1/2 rotate-180 text-(length:--sr-text-base)/[1.55] font-medium whitespace-nowrap transition-opacity duration-(--sr-dur-base) [text-orientation:sideways] [writing-mode:vertical-rl] @2xl:block ${on ? "opacity-0" : "delay-(--sr-dur-base)"}`}>{panel.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
