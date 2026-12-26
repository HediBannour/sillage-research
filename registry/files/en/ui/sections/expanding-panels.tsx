"use client";

import { useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";

export interface ExpandingPanel {
  id: string;
  title: string;
  text: string;
  /** The image or the scene. It is framed for the open panel, and does not distort when the panel closes. */
  scene: ReactNode;
}

export interface ExpandingPanelsProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Three to six panels. */
  panels: readonly ExpandingPanel[];
  /** Name of the group, read by a screen reader. */
  label: string;
  /** Open panel, if you hold it yourself. */
  value?: string;
  /** Panel open at the start. By default, the first. */
  defaultValue?: string;
  /** Called when a panel opens. */
  onChange?: (id: string) => void;
  /**
   * Width of the open panel, compared with the others.
   * @default 5
   */
  weight?: number;
  className?: string;
}

/** Panels side by side. The one you approach takes the space, the others keep their title upright. */
export function ExpandingPanels({ panels, label, value, defaultValue, onChange, weight = 5, className = "", style, ...rest }: ExpandingPanelsProps) {
  const [own, setOwn] = useState(defaultValue ?? panels[0]?.id);
  const open = value ?? own;
  const show = (id: string) => {
    if (id === open) return;
    setOwn(id);
    onChange?.(id);
  };
  const tracks = panels.map((p) => (p.id === open ? `${weight}fr` : "1fr")).join(" ");
  // The width of the text once the panel is open, padding removed: known in advance, so it does not rewrap while opening.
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
              // On touch, you tap to open: hover does not exist.
              onPointerEnter={(e) => e.pointerType === "mouse" && show(panel.id)}
              onClick={() => show(panel.id)}
              onFocus={() => show(panel.id)}
              className="relative min-h-11 min-w-0 overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) text-start outline-(--sr-mark) outline-offset-2 focus-visible:outline-2"
            >
              {/* The scene keeps a fixed width and stays centered: the panel uncovers it, it does not stretch it. */}
              <span aria-hidden="true" className={`absolute inset-y-0 left-1/2 block w-full min-w-[34rem] -translate-x-1/2 transition-[filter,scale] duration-(--sr-dur-scene) ease-(--sr-ease-enter) ${on ? "" : "scale-[1.06] grayscale"}`}>{panel.scene}</span>
              <span aria-hidden="true" className={`absolute inset-0 bg-linear-to-t from-(--sr-veil) to-transparent to-60% transition-opacity duration-(--sr-dur-slow) ${on ? "" : "opacity-80"}`} />
              <span className="absolute inset-x-0 bottom-0 flex min-w-max flex-col p-5 max-@2xl:py-3">
                <span className={`text-(length:--sr-text-lg)/[1.4] font-medium whitespace-nowrap transition-opacity duration-(--sr-dur-slow) ${on ? "" : "@2xl:opacity-0"}`}>{panel.title}</span>
                <span className={`w-[min(26rem,70cqw)] text-(length:--sr-text-sm)/[1.45] @2xl:w-[min(26rem,var(--text))] transition-opacity ${on ? "delay-(--sr-dur-base) duration-(--sr-dur-slow)" : "h-0 opacity-0 duration-(--sr-dur-tap)"}`}>{panel.text}</span>
              </span>
              {/* Closed and narrow, the title reads upright. */}
              <span aria-hidden="true" className={`absolute bottom-5 left-1/2 hidden -translate-x-1/2 rotate-180 text-(length:--sr-text-base)/[1.55] font-medium whitespace-nowrap transition-opacity duration-(--sr-dur-base) [text-orientation:sideways] [writing-mode:vertical-rl] @2xl:block ${on ? "opacity-0" : "delay-(--sr-dur-base)"}`}>{panel.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
