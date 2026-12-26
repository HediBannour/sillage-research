"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type PointerEvent } from "react";
import { tick } from "@/lib/sillage/tick";

export interface ToggleSwitchProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** État enregistré. */
  checked: boolean;
  /** Reçoit l'état demandé. Une promesse montre l'attente ; si elle échoue, l'interrupteur revient seul. */
  onChange: (checked: boolean) => void | Promise<void>;
  /** Nom du réglage, lu et affiché. */
  label: string;
  /** Ce que le réglage change, en une phrase. Lue avec le nom. */
  hint?: string;
  /**
   * Un son bref à chaque bascule.
   * @default false
   */
  sound?: boolean;
  /** Identifiant du bouton. */
  id?: string;
  /** Nom du champ dans un formulaire. Allumé, il envoie `on` ; éteint, il n'envoie rien, comme une case à cocher. */
  name?: string;
  disabled?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { failure: "Le réglage n’a pas été enregistré." };

/** Un interrupteur qui se pousse du doigt, attend une vraie réponse, et revient en place si elle est non. */
export function ToggleSwitch({ checked, onChange, label, hint, sound = false, id, name, disabled = false, labels, className = "", ...rest }: ToggleSwitchProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const track = useRef<HTMLSpanElement>(null);
  const alive = useRef(true);
  const grip = useRef<{ x: number; moved: boolean } | null>(null);
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const pending = wanted !== null;
  const shown = wanted ?? checked;
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const ask = async (next: boolean) => {
    if (disabled || pending || next === checked) return;
    setFailed(false);
    if (sound) tick(next ? "on" : "off");
    const answer = onChange(next);
    if (!(answer instanceof Promise)) return;
    setWanted(next);
    try {
      await answer;
    } catch {
      if (alive.current) setFailed(true);
      if (sound) tick("end");
    }
    if (alive.current) setWanted(null);
  };

  const place = (share: number | null) => {
    if (share === null) track.current?.style.removeProperty("--at");
    else track.current?.style.setProperty("--at", String(share));
  };
  const pull = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    const box = track.current?.getBoundingClientRect();
    if (!g || !box) return;
    if (Math.abs(e.clientX - g.x) > 3) g.moved = true;
    if (!g.moved) return;
    const share = Math.max(0, Math.min(1, (e.clientX - box.left - 12) / (box.width - 24)));
    place(getComputedStyle(track.current as Element).direction === "rtl" ? 1 - share : share);
  };
  const drop = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    grip.current = null;
    const at = Number(track.current?.style.getPropertyValue("--at") || (shown ? 1 : 0));
    place(null);
    if (!g) return;
    const box = e.currentTarget.getBoundingClientRect();
    // Sorti par le haut ou par le bas avant de relâcher : on a changé d'avis, comme sur n'importe quel bouton.
    if (!g.moved && (e.clientY < box.top || e.clientY > box.bottom)) return;
    void ask(g.moved ? at > 0.5 : !shown);
  };

  return (
    <div {...rest} className={`text-(length:--sr-text-sm)/[1.45] ${className}`}>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={shown}
        aria-busy={pending || undefined}
        aria-labelledby={`${own}-label`}
        aria-describedby={hint ? `${own}-hint` : undefined}
        disabled={disabled}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          grip.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={pull}
        onPointerUp={drop}
        onPointerCancel={() => {
          grip.current = null;
          place(null);
        }}
        // Le doigt est traité plus haut. Ce clic-ci vient du clavier ou d'une aide technique.
        onClick={(e) => e.detail === 0 && void ask(!shown)}
        className="group/switch flex w-full touch-pan-y items-start justify-between gap-8 rounded-(--sr-radius-control) text-start outline-(--sr-mark) outline-offset-4 focus-visible:outline-2 disabled:opacity-45"
      >
        <span className="min-w-0">
          <span id={`${own}-label`} className="block leading-6 font-medium text-(--sr-ink)">{label}</span>
          {hint && <span id={`${own}-hint`} className="block text-(--sr-ink-2)">{hint}</span>}
        </span>
        {/* En contraste élevé, le fond ne suffit plus : le bord et le bouton prennent les couleurs du système. */}
        <span
          ref={track}
          aria-hidden="true"
          className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-(--sr-edge) outline outline-transparent -outline-offset-1 transition-colors duration-(--sr-dur-base) [--at:0] group-hover/switch:bg-(--sr-ink-3) group-aria-checked/switch:bg-(--sr-mark) group-hover/switch:group-aria-checked/switch:bg-(--sr-mark-hover) group-disabled/switch:bg-(--sr-edge) group-aria-checked/switch:[--at:1] forced-colors:group-aria-checked/switch:bg-[Highlight]"
        >
          {/* Sous le doigt, le bouton s'allonge vers l'autre côté : on sent où il va partir. */}
          <span className="absolute start-[calc(3px+var(--at)*(100%-6px-var(--w)))] top-[3px] h-4.5 w-(--w) rounded-full bg-(--sr-paper) group-aria-checked/switch:bg-(--sr-on-mark) transition-[inset-inline-start,width,background-color] duration-(--sr-dur-base) ease-(--sr-ease-enter) [--w:18px] group-active/switch:[--w:23px] forced-colors:bg-[ButtonText] forced-colors:group-aria-checked/switch:bg-[HighlightText]">
            {pending && (
              <svg viewBox="0 0 16 16" className="size-full animate-spin p-0.5 text-(--sr-ink) group-aria-checked/switch:text-(--sr-mark) [animation-play-state:var(--sr-loop)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M8 2.5A5.5 5.5 0 0 1 13.5 8" />
              </svg>
            )}
          </span>
        </span>
      </button>
      {name && shown && <input type="hidden" name={name} value="on" disabled={disabled} />}
      <p role="status" className="text-(--sr-bad) empty:sr-only">{failed ? words.failure : ""}</p>
    </div>
  );
}
