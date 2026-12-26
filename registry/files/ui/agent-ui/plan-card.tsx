"use client";

import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { composing } from "@/lib/sillage/keys";

export type PlanStepState = "todo" | "doing" | "done" | "skipped" | "failed";

export interface PlanStep {
  id: string;
  /** Ce que l'agent fera, en une phrase qui commence par un verbe. */
  title: string;
  /** Comment, ou sur quoi. */
  detail?: string;
  /** Avancement, une fois le plan lancé. `todo` par défaut. */
  state?: PlanStepState;
  /** L'agent s'arrêtera ici pour demander un accord. */
  needsApproval?: boolean;
}

export interface PlanCardProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "onChange" | "onPause"> {
  /** Le but, tel que l'agent l'a compris. */
  goal: string;
  /** Les étapes, dans l'ordre où l'agent les fera. */
  steps: readonly PlanStep[];
  /**
   * `draft` : le plan se corrige. `running`, `paused`, `done` : il se suit.
   * @default "draft"
   */
  status?: "draft" | "running" | "paused" | "done";
  /** Reçoit le plan corrigé : étape déplacée, réécrite ou retirée. Sans lui, le plan ne se modifie pas. */
  onChange?: (steps: PlanStep[]) => void;
  /** Lance le plan, ou le reprend. */
  onStart?: () => void;
  /** Appelé quand la personne arrête un plan en cours. Sans lui, pas de bouton. */
  onPause?: () => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  start: "Lancer le plan",
  resume: "Reprendre",
  pause: "Mettre en pause",
  approval: "Demandera votre accord",
  move: "Déplacer l’étape",
  remove: "Retirer l’étape",
  edit: "Modifier l’étape",
  restore: "Rétablir le plan proposé",
  changed: "Plan corrigé par vous",
  moved: (title: string, at: number, count: number) => `${title}, en position ${at} sur ${count}`,
  progress: (done: number, count: number) => `${done} sur ${count}`,
  empty: "Il ne reste aucune étape. Rétablissez le plan, ou demandez-en un autre.",
  states: { todo: "à faire", doing: "en cours", done: "fait", skipped: "passée", failed: "en échec" } satisfies Record<PlanStepState, string>,
};
const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const ICON = `grid size-8 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-3) hover:bg-(--sr-lift) hover:text-(--sr-ink) ${FOCUS}`;

/** Déplace un élément sans modifier la liste d'origine. Hors limites, la liste revient telle quelle. */
export function moveStep<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return next;
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Ce qui se corrige dans un plan : l'ordre et les titres. L'avancement n'en fait pas partie. */
const signOf = (steps: readonly PlanStep[]) => JSON.stringify(steps.map((s) => [s.id, s.title]));

/** Le plan d'un agent, avant qu'il n'agisse : on le lit, on le corrige, puis on le lance et on le suit. */
export function PlanCard({ goal, steps, status = "draft", onChange, onStart, onPause, labels, className = "", ...rest }: PlanCardProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const list = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion(list);
  /** Le dernier plan venu de l'agent, et le dernier corrigé ici. Un plan qui s'écrit étape par étape n'est pas une correction. */
  const [proposed, setProposed] = useState(steps);
  const [mine, setMine] = useState("");
  const now = signOf(steps);
  if (now !== mine && now !== signOf(proposed)) setProposed(steps);
  const emit = (next: PlanStep[]) => {
    setMine(signOf(next));
    onChange?.(next);
  };
  const [editing, setEditing] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const tops = useRef(new Map<string, number>());
  const draft = status === "draft" && onChange !== undefined;
  const changed = draft && now === mine && now !== signOf(proposed);
  const done = steps.filter((s) => s.state === "done" || s.state === "skipped").length;

  // Chaque ligne glisse de son ancienne place à la nouvelle : l'œil suit l'étape, pas la liste.
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    for (const row of list.current?.querySelectorAll<HTMLElement>("[data-step]") ?? []) {
      const key = row.dataset.step ?? "";
      const before = tops.current.get(key);
      next.set(key, row.offsetTop);
      if (reduced || before === undefined || before === row.offsetTop) continue;
      row.animate([{ transform: `translateY(${before - row.offsetTop}px)` }, { transform: "none" }], { duration: 230, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" });
    }
    tops.current = next;
  }, [steps, reduced]);

  const shift = (from: number, to: number) => {
    const step = steps[from];
    if (!step || to < 0 || to >= steps.length || from === to) return;
    emit(moveStep(steps, from, to));
    setSaid(text.moved(step.title, to + 1, steps.length));
  };
  const remove = (at: number) => {
    emit(steps.filter((_, i) => i !== at));
    // Le focus passe à la ligne qui prend la place, sinon il retomberait en haut de la page.
    requestAnimationFrame(() => {
      const rows = list.current?.querySelectorAll<HTMLElement>("[data-remove]");
      (rows?.[Math.min(at, (rows.length || 1) - 1)] ?? list.current)?.focus();
    });
  };

  /** Le champ laisse la place au titre : le focus y revient, sauf si la personne est déjà partie ailleurs. */
  const settle = (field: HTMLInputElement, step: PlanStep) => {
    field.blur();
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-step="${CSS.escape(step.id)}"] [data-title]`)?.focus());
  };
  /** Un geste interrompu, ou Échap : le plan reprend l'ordre d'avant la prise. */
  const origin = useRef<readonly PlanStep[] | null>(null);
  const abandon = () => {
    if (held === null) return;
    setHeld(null);
    if (origin.current && signOf(origin.current) !== now) emit([...origin.current]);
  };
  const onHandleKey = (event: KeyboardEvent, at: number) => {
    if (event.key === "Escape" && held !== null) {
      event.preventDefault();
      event.stopPropagation();
      return abandon();
    }
    const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: steps.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    shift(at, to);
  };
  const drag = (event: PointerEvent<HTMLOListElement>) => {
    if (held === null || !list.current) return;
    // La vraie place de chaque ligne, pas celle de son glissement en cours : un geste rapide tombe juste.
    const middles = [...list.current.querySelectorAll<HTMLElement>("[data-step]")].map((row) => row.offsetTop + row.offsetHeight / 2);
    const box = list.current.getBoundingClientRect();
    // Dans un parent réduit ou agrandi, le pointeur ne compte pas comme la liste.
    const y = (event.clientY - box.top) * (list.current.offsetHeight / box.height);
    const from = steps.findIndex((s) => s.id === held);
    // On échange quand le doigt a passé le milieu de la ligne voisine : pas d'aller-retour sur la limite.
    let to = from;
    while (y < (middles[to - 1] ?? -Infinity)) to--;
    while (y > (middles[to + 1] ?? Infinity)) to++;
    if (from >= 0) shift(from, to);
  };

  return (
    <section {...rest} aria-labelledby={id} className={`rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <header className="flex items-start justify-between gap-6 p-5 pb-4">
        <h3 id={id} className="text-(length:--sr-text-lg)/[1.4] font-medium text-balance">{goal}</h3>
        {status !== "draft" && <p className="shrink-0 pt-1 text-(--sr-ink-2) tabular-nums"><bdi>{text.progress(done, steps.length)}</bdi></p>}
      </header>

      {steps.length === 0 && <p className="border-t border-(--sr-rule) px-5 py-6 text-(--sr-ink-2)">{text.empty}</p>}
      <ol
        ref={list}
        tabIndex={-1}
        onPointerMove={drag}
        onPointerUp={() => setHeld(null)}
        onPointerCancel={abandon}
        className={`relative outline-none ${held === null ? "" : "cursor-grabbing"}`}
      >
        {steps.map((step, i) => {
          const state = step.state ?? "todo";
          const quiet = state === "skipped" || (state === "todo" && status !== "draft");
          return (
            <li key={step.id} data-step={step.id} className={`relative flex items-start gap-3 border-t border-(--sr-rule) px-5 py-3 ${held === step.id ? "z-10 bg-(--sr-lift)" : "bg-(--sr-surface)"}`}>
              {draft ? <span className="w-5 shrink-0 pt-1.5 text-end text-(--sr-ink-3) tabular-nums">{i + 1}</span> : <Mark state={state} />}
              <div className="min-w-0 flex-1 pt-1.5">
                {editing === step.id ? (
                  <input
                    autoFocus
                    defaultValue={step.title}
                    aria-label={`${text.edit}\u00a0: ${step.title}`}
                    onBlur={(e) => {
                      const title = e.target.value.trim();
                      if (title && title !== step.title) emit(steps.map((s) => (s.id === step.id ? { ...s, title } : s)));
                      setEditing(null);
                    }}
                    onKeyDown={(e) => {
                      if (composing(e) || (e.key !== "Enter" && e.key !== "Escape")) return;
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.key === "Escape") e.currentTarget.value = step.title;
                      settle(e.currentTarget, step);
                    }}
                    className={`-mx-2 -my-1 w-full rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-2 py-1 font-medium pointer-coarse:text-(length:--sr-text-base)/[1.55] ${FOCUS}`}
                  />
                ) : draft ? (
                  <button type="button" data-title="" onClick={() => setEditing(step.id)} className={`rounded-(--sr-radius-inner) text-start font-medium decoration-(--sr-rule-strong) underline-offset-4 hover:underline ${FOCUS}`}>
                    {step.title}
                    <span className="sr-only">, {text.edit.toLowerCase()}</span>
                  </button>
                ) : (
                  <p className={`font-medium ${quiet ? "text-(--sr-ink-2)" : ""} ${state === "skipped" ? "line-through" : ""}`}>
                    {step.title}
                    <span className="sr-only">, {text.states[state]}</span>
                  </p>
                )}
                {step.detail && <p className="mt-0.5 text-(--sr-ink-2)">{step.detail}</p>}
                {step.needsApproval && state !== "done" && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-(--sr-warn)">
                    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5.5 7.5V3.3a1.2 1.2 0 0 1 2.4 0V7m0-1.2a1.2 1.2 0 0 1 2.4 0V7.4a1.2 1.2 0 0 1 2.3.3v2.6A4.2 4.2 0 0 1 8.4 14.5c-2 0-3-.9-3.9-2.6L3 9.2c-.5-1 .9-1.8 1.6-1l.9 1.1Z" />
                    </svg>
                    {text.approval}
                  </p>
                )}
              </div>
              {draft && (
                <div className="flex shrink-0">
                  <button type="button" data-remove="" aria-label={`${text.remove}\u00a0: ${step.title}`} onClick={() => remove(i)} className={ICON}>
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={`${text.move}\u00a0: ${step.title}`}
                    onKeyDown={(e) => onHandleKey(e, i)}
                    onPointerDown={(e) => {
                      if (e.button !== 0 || !e.isPrimary) return;
                      origin.current = steps;
                      // La liste tient le pointeur : la ligne, elle, change de place dans la page et le perdrait.
                      list.current?.setPointerCapture(e.pointerId);
                      setHeld(step.id);
                    }}
                    className={`${ICON} cursor-grab touch-none active:cursor-grabbing`}
                  >
                    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
                      {[4, 8, 12].flatMap((y) => [6, 10].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}
                    </svg>
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {status !== "done" && (
        <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-(--sr-rule) px-5 py-4">
          {status === "running" ? (
            onPause && <button type="button" onClick={onPause} className={`min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 font-medium hover:bg-(--sr-lift) ${FOCUS}`}>{text.pause}</button>
          ) : (
            onStart && (
              <button type="button" disabled={steps.length === 0} onClick={onStart} className={`min-h-10 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 font-medium text-(--sr-on-mark) hover:bg-(--sr-mark-hover) disabled:opacity-40 ${FOCUS}`}>
                {status === "paused" ? text.resume : text.start}
              </button>
            )
          )}
          {changed && (
            <p className="flex flex-wrap items-center gap-x-3 text-(--sr-ink-2)">
              {text.changed}
              <button type="button" onClick={() => {
                  emit([...proposed]);
                  list.current?.focus({ preventScroll: true });
                }}
                className={`min-h-8 rounded-(--sr-radius-inner) underline underline-offset-4 hover:text-(--sr-ink) ${FOCUS}`}>{text.restore}</button>
            </p>
          )}
        </footer>
      )}
      <span role="status" className="sr-only">{said}</span>
    </section>
  );
}

/** La forme dit l'état : cercle vide, arc qui tourne, coche, tiret, croix. */
function Mark({ state }: { state: PlanStepState }) {
  const tone = { todo: "text-(--sr-ink-3)", doing: "text-(--sr-mark)", done: "text-(--sr-good)", skipped: "text-(--sr-ink-3)", failed: "text-(--sr-bad)" }[state];
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`mt-2 size-4 shrink-0 ${tone} ${state === "doing" ? "animate-spin [animation-duration:1.1s] [animation-play-state:var(--sr-loop)]" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {state === "todo" && <circle cx="8" cy="8" r="6" strokeDasharray="2.4 2.3" />}
      {state === "doing" && (
        <>
          <circle cx="8" cy="8" r="6" opacity="0.25" />
          <path d="M8 2a6 6 0 0 1 6 6" />
        </>
      )}
      {state === "done" && <path d="M3 8.5l3.5 3.5L13 4.5" />}
      {state === "skipped" && <path d="M4 8h8" />}
      {state === "failed" && <path d="M4 4l8 8M12 4l-8 8" />}
    </svg>
  );
}
