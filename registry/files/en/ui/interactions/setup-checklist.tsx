"use client";

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface SetupStep {
  id: string;
  /** A verb and its object: “Connect your payments”. */
  title: string;
  /** What the step unlocks, in one sentence. */
  why?: ReactNode;
  /** True as soon as it is done, according to your data. No one ticks it by hand. */
  done: boolean;
  /** What to do. With `href`, it is a link. */
  action?: { label: string; href?: string; onClick?: () => void };
  /** How long it takes, if that reassures: “2 min”. */
  takes?: string;
  /** Can be skipped. Once skipped, it leaves the total. */
  optional?: boolean;
  skipped?: boolean;
}

export interface SetupChecklistProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children"> {
  /** Title: “Get started with Caldera”. */
  label: string;
  /** Five steps at most, the most useful first. */
  steps: readonly SetupStep[];
  /** Skips an optional step, or takes it back. */
  onSkip?: (id: string, skipped: boolean) => void;
  /** What comes next, shown once everything is done. */
  children?: ReactNode;
  /** Puts the finished list away, for good. Without this function, it stays. */
  onClose?: () => void;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  progress: (done: number, total: number) => `${done} of ${total}`,
  done: "done",
  skipped: "skipped",
  optional: "optional",
  skip: "Skip this step",
  resume: "Take this step back",
  finished: "Everything is ready.",
  close: "Put this list away",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `inline-flex min-h-10 items-center rounded-(--sr-radius-control) px-4 font-medium pointer-coarse:min-h-11 ${FOCUS}`;

/** The first steps, ticked by what is actually done. The next step opens by itself. */
export function SetupChecklist({ label, steps, onSkip, children, onClose, labels, className = "", ref, ...rest }: SetupChecklistProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const counted = steps.filter((step) => step.done || !step.skipped);
  const done = counted.filter((step) => step.done).length;
  const finished = steps.length > 0 && done === counted.length;
  const next = steps.find((step) => !step.done && !step.skipped)?.id ?? null;
  /** The step opened by hand. It stays open as long as it does not move forward: a step done by a colleague does not close what you are reading. */
  const [held, setHeld] = useState<{ id: string | null; state: string } | null>(null);
  const stateOf = (which: string | null) => {
    const step = steps.find((one) => one.id === which);
    return step ? `${step.done}${step.skipped ?? false}` : "";
  };
  const open = held && stateOf(held.id) === held.state ? held.id : next;

  // The pressed button just left with its step: the focus moves to the next one, or to the end.
  const focus = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const was = focus.current;
    if (!was || (was.isConnected && !was.closest("[inert]"))) return;
    focus.current = null;
    const rows = [...(root.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [])];
    (rows.find((row) => row.dataset.step === open) ?? root.current?.querySelector<HTMLElement>("[data-end]"))?.focus({ preventScroll: true });
  }, [open]);

  return (
    <section {...rest} ref={root} aria-labelledby={`${id}-label`} className={`[:where(&)]:w-full rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-surface) p-5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 id={`${id}-label`} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{label}</h3>
        <p role="status" className="text-(--sr-ink-2) tabular-nums"><bdi>{words.progress(done, counted.length)}</bdi></p>
      </div>
      <div aria-hidden="true" className="mt-3 mb-2 flex gap-1">
        {counted.map((step, i) => (
          <span key={step.id} className={`h-1 flex-1 rounded-full transition-colors duration-(--sr-dur-slow) ${i < done ? "bg-(--sr-mark)" : "bg-(--sr-rule-strong)"}`} />
        ))}
      </div>

      <ol onFocus={(e) => (focus.current = e.target)} onBlur={() => (focus.current = null)} className="divide-y divide-(--sr-rule)">
        {steps.map((step) => {
          const shown = open === step.id;
          const past = step.done || step.skipped;
          const aside = step.done ? "" : step.skipped ? words.skipped : [step.optional && words.optional, step.takes].filter(Boolean).join(", ");
          return (
            <li key={step.id}>
              <h4>
                <button
                  type="button"
                  data-step={step.id}
                  aria-expanded={shown}
                  aria-controls={`${id}-${step.id}`}
                  onClick={() => setHeld({ id: shown ? null : step.id, state: shown ? "" : stateOf(step.id) })}
                  className="group/head flex min-h-12 w-full items-center gap-3 rounded-(--sr-radius-control) py-2.5 text-start outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2"
                >
                  {/* The tick is drawn when the step gets done. Already done on load, it is simply there. */}
                  <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-(--sr-dur-base) ${step.done ? "border-(--sr-mark) bg-(--sr-mark) text-(--sr-on-mark)" : step.id === next ? "border-(--sr-mark)" : "border-(--sr-edge) text-(--sr-ink-2)"}`}>
                    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path pathLength={1} strokeDasharray="1 2" d={step.skipped && !step.done ? "M4.5 8h7" : "m3.5 8.4 3 3 6-6.6"} className={`transition-[stroke-dashoffset] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${past ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1.2]"}`} />
                    </svg>
                  </span>
                  <span className={`min-w-0 flex-1 text-pretty decoration-(--sr-edge) underline-offset-4 group-hover/head:underline ${past ? "text-(--sr-ink-2)" : "font-medium"}`}>
                    {step.title}
                    {step.done && <span className="sr-only">, {words.done}</span>}
                  </span>
                  {aside && <bdi className="shrink-0 text-(--sr-ink-2)">{aside}</bdi>}
                </button>
              </h4>
              <div id={`${id}-${step.id}`} inert={!shown} className={`grid [transition:grid-template-rows_var(--sr-dur-slow)_var(--sr-ease-enter),opacity_var(--sr-dur-base)] ${shown ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}>
                <div className="min-h-0 overflow-hidden ps-8 pe-1">
                  {step.why && <div className="max-w-prose text-pretty text-(--sr-ink-2)">{step.why}</div>}
                  <div className="flex flex-wrap gap-2 pt-3 pb-4 empty:p-1.5">
                    {step.action && !past && (step.action.href ? <a href={step.action.href} onClick={step.action.onClick} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{step.action.label}</a> : <button type="button" onClick={step.action.onClick} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{step.action.label}</button>)}
                    {step.optional && !step.done && onSkip && (
                      <button type="button" onClick={() => onSkip(step.id, !step.skipped)} className={`${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)`}>{step.skipped ? words.resume : words.skip}</button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div role="status" data-end="" tabIndex={-1} className="outline-(--sr-mark) outline-offset-4 empty:sr-only focus-visible:outline-2">
        {finished && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--sr-rule) pt-4 [transition:opacity_var(--sr-dur-slow)] starting:opacity-0">
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-medium">{words.finished}</p>
              {children && <div className="text-pretty text-(--sr-ink-2)">{children}</div>}
            </div>
            {onClose && <button type="button" onClick={onClose} className={`${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>{words.close}</button>}
          </div>
        )}
      </div>
    </section>
  );
}
