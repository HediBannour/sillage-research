"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export type ButtonPhase = "idle" | "loading" | "success" | "error";

export interface StateButtonProps extends Omit<ComponentProps<"span">, "children"> {
  /** Le travail à faire. Le bouton attend la fin de la promesse, et montre l'échec si elle est rejetée. */
  onAction: () => Promise<unknown>;
  /** Revient en arrière. Sans cette fonction, aucune annulation n'est proposée. */
  onUndo?: () => void;
  /** Le verbe de chaque état : « Envoyer », « Envoi », « Envoyé », « Réessayer ». */
  labels: { idle: string; loading: string; success: string; error: string; undo?: string };
  /**
   * Temps laissé pour annuler, en millisecondes.
   * @default 5000
   */
  undoFor?: number;
  className?: string;
}

const LABELS = { undo: "Annuler" };

/** Un bouton qui raconte son action : prêt, en cours, fait, puis annulable. Sa largeur suit ses mots. */
export function StateButton({ onAction, onUndo, labels, undoFor = 5000, className = "", ...rest }: StateButtonProps) {
  const words = { ...LABELS, ...labels };
  const [phase, setPhase] = useState<ButtonPhase>("idle");
  const [round, setRound] = useState(0);
  const shell = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion(shell);
  const width = useRef(0);
  const alive = useRef(true);
  const reversible = onUndo !== undefined;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // La largeur passe d'un mot à l'autre : le bouton reste un seul objet. Elle vient du texte, donc rien n'est à mesurer s'il est caché.
  const word = words[phase];
  useLayoutEffect(() => {
    const el = shell.current;
    if (!el) return;
    const [from, to] = [width.current, el.offsetWidth];
    width.current = to;
    if (from && to && from !== to && !reduced) el.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 380, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" });
  }, [word, reduced]);

  useEffect(() => {
    if (phase !== "success") return;
    const timer = setTimeout(() => setPhase("idle"), reversible ? undoFor : 1800);
    return () => clearTimeout(timer);
  }, [phase, round, undoFor, reversible]);

  const run = () => {
    if (phase === "loading" || phase === "success") return;
    setPhase("loading");
    setRound(round + 1);
    onAction().then(
      () => alive.current && setPhase("success"),
      () => alive.current && setPhase("error"),
    );
  };

  return (
    <span {...rest} className={`inline-flex items-center gap-2 ${className}`}>
      <button
        ref={shell}
        type="button"
        onClick={run}
        aria-disabled={phase === "loading" || phase === "success"}
        data-phase={phase}
        className={`inline-flex h-11 items-center justify-center overflow-hidden rounded-(--sr-radius-control) px-5 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap outline-(--sr-mark) outline-offset-2 [transition:background-color_var(--sr-dur-base),color_var(--sr-dur-base),scale_var(--sr-dur-tap)] focus-visible:outline-2 active:not-aria-disabled:scale-(--sr-press) aria-disabled:cursor-default forced-colors:border ${
          phase === "error" ? "bg-(--sr-bad-wash) text-(--sr-bad)" : phase === "success" ? "bg-(--sr-good-wash) text-(--sr-good)" : "bg-(--sr-mark) text-(--sr-on-mark) hover:not-aria-disabled:bg-(--sr-mark-hover)"
        }`}
      >
        <span key={phase} className="flex shrink-0 items-center gap-2 [transition:opacity_var(--sr-dur-base),translate_var(--sr-dur-base)_var(--sr-ease-enter)] starting:translate-y-(--sr-shift-3) starting:opacity-0">
          <Glyph phase={phase} />
          {word}
        </span>
      </button>
      {phase === "success" && onUndo && (
        <button
          type="button"
          onClick={() => {
            onUndo();
            setPhase("idle");
            shell.current?.focus();
          }}
          className="flex h-11 items-center gap-2 rounded-(--sr-radius-control) px-3 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink-2) outline-(--sr-mark) [transition:opacity_var(--sr-dur-base),translate_var(--sr-dur-base)_var(--sr-ease-enter)] hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 starting:-translate-x-(--sr-shift-2) starting:opacity-0"
        >
          {/* L'anneau se vide : le temps qui reste se voit, sans compte à rebours à lire. */}
          <svg viewBox="0 0 20 20" className="size-4 -rotate-90" fill="none" strokeWidth="2" aria-hidden="true">
            <circle cx="10" cy="10" r="8" className="stroke-(--sr-rule-strong)" />
            <circle cx="10" cy="10" r="8" pathLength="1" className="stroke-(--sr-mark) [stroke-dasharray:1] [transition:stroke-dashoffset_var(--left)_linear] [stroke-dashoffset:1] starting:[stroke-dashoffset:0]" style={{ ["--left" as string]: `${undoFor}ms` }} />
          </svg>
          {words.undo}
        </button>
      )}
      <span role="status" className="sr-only">{phase === "idle" ? "" : word}</span>
    </span>
  );
}

function Glyph({ phase }: { phase: ButtonPhase }) {
  if (phase === "idle") return null;
  if (phase === "loading")
    return (
      <svg viewBox="0 0 16 16" className="size-4 animate-spin [animation-play-state:var(--sr-loop)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M8 2a6 6 0 0 1 6 6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path pathLength="1" d={phase === "success" ? "M3 8.5 6.5 12 13 4.5" : "M8 3.5v5.2M8 12v.1"} className="[stroke-dasharray:1] [stroke-dashoffset:0] [transition:stroke-dashoffset_var(--sr-dur-slow)_var(--sr-ease-enter)_80ms] starting:[stroke-dashoffset:1]" />
    </svg>
  );
}
