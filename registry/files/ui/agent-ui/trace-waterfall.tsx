"use client";

import { useEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { formatDuration } from "@/lib/sillage/duration";
import { INKED } from "@/lib/sillage/plot";

export type SpanKind = "model" | "tool" | "human" | "wait";

export interface TraceSpan {
  id: string;
  parentId?: string;
  name: string;
  kind: SpanKind;
  /** Début, en millisecondes depuis le début de la trace. */
  start: number;
  /** Fin. Absente : l'étape est en cours. */
  end?: number;
  status?: "ok" | "error";
  /** Détail affiché quand l'étape est sélectionnée. */
  detail?: string;
}

export interface TraceWaterfallProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "title"> {
  /** Étapes de l'exécution, dans n'importe quel ordre. */
  spans: readonly TraceSpan[];
  /** Temps écoulé depuis le début, en millisecondes. Nécessaire si une étape est en cours. */
  now?: number;
  /**
   * Isole la suite d'étapes qui a fixé la durée totale : raccourcir les autres ne ferait rien gagner.
   * @default false
   */
  criticalPath?: boolean;
  /** Appelé quand le réglage « chemin critique » change. */
  onCriticalPathChange?: (on: boolean) => void;
  /** Titre de la trace. */
  title?: string;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Trace",
  model: "Modèle",
  tool: "Outil",
  human: "Humain",
  wait: "Attente",
  critical: "Chemin critique",
  running: "en cours",
  failed: "échec",
  empty: "Aucune étape enregistrée. La trace se remplit dès le premier appel de l’agent.",
  startsAt: "commence à",
};

const FILL: Record<SpanKind, string> = { model: "bg-(--sr-series-1)", tool: "bg-(--sr-series-3)", human: "bg-(--sr-series-2)", wait: "bg-(--sr-series-0)" };

/** Graduations rondes : 1, 2 ou 5 fois une puissance de dix, quatre intervalles au plus. */
export function ticks(total: number): number[] {
  if (total <= 0) return [0];
  const power = 10 ** Math.floor(Math.log10(total / 4));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => total / s <= 4.5) ?? total;
  return Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => i * step);
}

/**
 * Remonte depuis la fin : à chaque niveau, l'enfant terminé en dernier est celui qu'on attendait,
 * puis celui qui l'a précédé, et ainsi de suite.
 */
export function findCriticalPath(spans: readonly TraceSpan[], now: number): Set<string> {
  const path = new Set<string>();
  const endOf = (s: TraceSpan) => s.end ?? now;
  const walk = (parentId: string | undefined, cursor: number) => {
    const queue = spans.filter((s) => s.parentId === parentId).sort((a, b) => endOf(b) - endOf(a));
    for (const span of queue) {
      if (endOf(span) > cursor + 0.5) continue;
      path.add(span.id);
      walk(span.id, endOf(span));
      cursor = span.start;
    }
  };
  walk(undefined, Infinity);
  return path;
}

/** Une étape dont le parent n'est pas (encore) arrivé se range à la racine : rien de reçu ne reste invisible. */
export function adopt(spans: readonly TraceSpan[]): TraceSpan[] {
  const known = new Set(spans.map((s) => s.id));
  return spans.map((s) => (s.parentId === undefined || (known.has(s.parentId) && s.parentId !== s.id) ? s : { ...s, parentId: undefined }));
}

interface Row {
  span: TraceSpan;
  depth: number;
  kids: number;
}
function order(spans: readonly TraceSpan[], closed: Set<string>, parentId?: string, depth = 0): Row[] {
  return spans
    .filter((s) => s.parentId === parentId)
    .sort((a, b) => a.start - b.start)
    .flatMap((span) => [
      { span, depth, kids: spans.filter((s) => s.parentId === span.id).length },
      ...(closed.has(span.id) ? [] : order(spans, closed, span.id, depth + 1)),
    ]);
}

/** Déroulé d'une exécution d'agent : qui a pris du temps, et lequel comptait vraiment. */
export function TraceWaterfall({
  spans: received,
  now = 0,
  criticalPath = false,
  onCriticalPathChange,
  title,
  locale = "fr-FR",
  labels,
  className = "",
  ...rest
}: TraceWaterfallProps) {
  const text = { ...LABELS, ...labels };
  const duration = (ms: number) => formatDuration(ms, locale, ms < 10_000 ? 2 : 1);
  const spans = useMemo(() => adopt(received), [received]);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => order(spans, closed), [spans, closed]);
  const total = Math.max(1, ...spans.map((s) => s.end ?? now));
  const critical = useMemo(() => findCriticalPath(spans, now), [spans, now]);
  const active = rows.some((r) => r.span.id === cursor) ? cursor : (rows[0]?.span.id ?? null);
  const kinds = (Object.keys(FILL) as SpanKind[]).filter((k) => spans.some((s) => s.kind === k));
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current && active) body.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`)?.focus();
    moved.current = false;
  }, [active]);

  const toggle = (id: string) =>
    setClosed((all) => {
      const next = new Set(all);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const onKeyDown = (event: KeyboardEvent) => {
    const at = rows.findIndex((r) => r.span.id === active);
    const row = rows[at];
    if (!row) return;
    const rtl = body.current ? getComputedStyle(body.current).direction === "rtl" : false;
    const [inward, outward] = rtl ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    const go = (to: string | undefined) => {
      if (!to) return;
      moved.current = true;
      setCursor(to);
    };
    if (event.key === "ArrowDown") go(rows[at + 1]?.span.id);
    else if (event.key === "ArrowUp") go(rows[at - 1]?.span.id);
    else if (event.key === "Home") go(rows[0]?.span.id);
    else if (event.key === "End") go(rows.at(-1)?.span.id);
    else if (event.key === inward && row.kids > 0) {
      if (closed.has(row.span.id)) toggle(row.span.id);
      else go(rows[at + 1]?.span.id);
    } else if (event.key === outward) {
      if (row.kids > 0 && !closed.has(row.span.id)) toggle(row.span.id);
      else go(row.span.parentId);
    } else if (event.key === "Enter" || event.key === " ") setSelected((s) => (s === row.span.id ? null : row.span.id));
    else return;
    event.preventDefault();
  };

  return (
    <section {...rest} className={`@container rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-label={title ?? text.title}>
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 pt-3.5 pb-3">
        <h3 className="me-auto font-medium">
          <bdi>{title ?? text.title}</bdi>
          {spans.length > 0 && <span className="ms-2 font-normal text-(--sr-ink-2) tabular-nums"><bdi>{duration(total)}</bdi></span>}
        </h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
          {kinds.map((kind) => (
            <li key={kind} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2.5 rounded-[2px] ${INKED} ${FILL[kind]}`} />
              {text[kind]}
            </li>
          ))}
        </ul>
        {onCriticalPathChange && spans.length > 0 && (
          <label className="flex min-h-6 cursor-pointer items-center gap-2 text-(length:--sr-text-xs)/[1.4]">
            <input
              type="checkbox"
              checked={criticalPath}
              onChange={(e) => onCriticalPathChange(e.target.checked)}
              className="size-4 accent-(--sr-mark) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2"
            />
            {text.critical}
          </label>
        )}
      </header>

      {spans.length === 0 ? (
        <p className="border-t border-(--sr-rule) px-4 py-8 text-(--sr-ink-2)">{text.empty}</p>
      ) : (
        <div ref={body} role="tree" aria-label={title ?? text.title} onKeyDown={onKeyDown} className="border-t border-(--sr-rule) pb-1.5">
          <div aria-hidden="true" className="grid grid-cols-1 px-4 @lg:grid-cols-[minmax(11rem,34%)_1fr]">
            <div className="relative h-6 @lg:col-start-2">
              {ticks(total).map((t) => (
                <span
                  key={t}
                  className="absolute top-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums first:translate-x-0 not-first:-translate-x-1/2 rtl:not-first:translate-x-1/2"
                  style={{ insetInlineStart: `${(t / total) * 100}%` }}
                >
                  <bdi>{t === 0 ? "0" : duration(t)}</bdi>
                </span>
              ))}
            </div>
          </div>
          {rows.map(({ span, depth, kids }) => {
            const end = Math.max(span.start, span.end ?? now);
            const running = span.end === undefined;
            const failed = span.status === "error";
            const dim = criticalPath && !critical.has(span.id);
            const open = selected === span.id;
            const width = ((end - span.start) / total) * 100;
            const from = (span.start / total) * 100;
            // Barre qui remplit la ligne : plus de place à côté, sa durée monte près du nom.
            const full = from < 22 && from + width > 78;
            return (
              <div
                key={span.id}
                role="treeitem"
                data-id={span.id}
                aria-level={depth + 1}
                aria-expanded={kids > 0 ? !closed.has(span.id) : undefined}
                aria-selected={open}
                aria-label={`${span.name}, ${text[span.kind]}, ${duration(end - span.start)}${running ? `, ${text.running}` : ""}${failed ? `, ${text.failed}` : ""}, ${text.startsAt} ${duration(span.start)}`}
                tabIndex={span.id === active ? 0 : -1}
                onClick={() => {
                  setCursor(span.id);
                  setSelected(open ? null : span.id);
                }}
                className="cursor-pointer px-4 -outline-offset-2 outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 aria-selected:bg-(--sr-lift) forced-colors:aria-selected:outline-1"
              >
                <div className="grid grid-cols-1 items-center @lg:min-h-8 @lg:grid-cols-[minmax(11rem,34%)_1fr]">
                  <div className="flex min-w-0 items-center gap-1.5 pt-1.5 @lg:pt-0 @lg:pe-3" style={{ paddingInlineStart: `${depth * 0.9}rem` }}>
                    {kids > 0 ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(span.id);
                        }}
                        className="-ms-1 grid size-6 shrink-0 place-items-center text-(--sr-ink-3) hover:text-(--sr-ink)"
                      >
                        <svg viewBox="0 0 12 12" className={`size-3 transition-transform duration-(--sr-dur-base) ease-(--sr-ease-enter) ${closed.has(span.id) ? "rtl:rotate-180" : "rotate-90"}`} fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M4 2l4 4-4 4" />
                        </svg>
                      </button>
                    ) : (
                      <span className="w-5 shrink-0" />
                    )}
                    <bdi className={`truncate ${dim ? "text-(--sr-ink-3)" : ""} ${failed ? "text-(--sr-bad)" : ""}`}>{span.name}</bdi>
                    {failed && (
                      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-(--sr-bad)" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M4 4l8 8M12 4l-8 8" />
                      </svg>
                    )}
                    {full && <span className="ms-auto ps-2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2) tabular-nums"><bdi>{duration(end - span.start)}</bdi></span>}
                  </div>
                  <div className="relative h-7 @lg:h-8">
                    {ticks(total).map((t) => (
                      <span key={t} aria-hidden="true" className="absolute inset-y-0 border-s border-(--sr-rule)" style={{ insetInlineStart: `${(t / total) * 100}%` }} />
                    ))}
                    <span
                      className={`absolute top-1/2 h-3 min-w-[3px] -translate-y-1/2 rounded-e-[4px] transition-opacity duration-(--sr-dur-base) ${INKED} ${FILL[span.kind]} [--fade:to_right] rtl:[--fade:to_left] ${dim ? "opacity-20" : ""}`}
                      style={{
                        insetInlineStart: `${from}%`,
                        width: `${width}%`,
                        // En cours : la fin n'est pas nette, la durée n'est pas connue.
                        maskImage: running ? "linear-gradient(var(--fade), #000 calc(100% - 2.5rem), transparent)" : undefined,
                      }}
                    />
                    {!full && (
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap tabular-nums ${dim ? "text-(--sr-ink-3)" : "text-(--sr-ink-2)"}`}
                        style={
                          from + width > 78
                            ? { insetInlineEnd: `${100 - from}%`, paddingInlineEnd: "0.4rem" }
                            : { insetInlineStart: `${from + width}%`, paddingInlineStart: "0.4rem" }
                        }
                      >
                        <bdi>{duration(end - span.start)}</bdi>
                      </span>
                    )}
                  </div>
                </div>
                {open && span.detail && (
                  <p className="pt-1 pb-3 whitespace-pre-wrap text-(--sr-ink-2)" style={{ paddingInlineStart: `${depth * 0.9 + 1.6}rem` }}>
                    {span.detail}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
