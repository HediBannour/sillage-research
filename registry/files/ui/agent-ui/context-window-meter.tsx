"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface ContextPart {
  id: string;
  /** Ce qui occupe la place : consignes, outils, fichiers, conversation. */
  label: string;
  /** Poids, en jetons. */
  tokens: number;
  /** Peut être retiré sans casser la conversation. */
  removable?: boolean;
}

export interface ContextWindowMeterProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "tabIndex"> {
  /** Du plus stable au plus récent : l'ordre dans lequel le modèle lit. */
  parts: readonly ContextPart[];
  /** Taille de la fenêtre, en jetons. */
  budget: number;
  /**
   * Part de la fenêtre au-delà de laquelle l'agent résume de lui-même.
   * @default 0.8
   */
  compactAt?: number;
  /** Appelé quand la personne libère une part de la mémoire. Sans lui, rien ne se retire. */
  onRemove?: (id: string) => void;
  /** Résume la conversation maintenant. */
  onCompact?: () => void;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Mémoire de l’agent",
  used: (budget: string) => `jetons sur ${budget}`,
  left: (tokens: string) => `${tokens} avant le résumé`,
  soon: "Résumé au prochain message",
  full: (percent: string) => `${percent} de la mémoire occupés`,
  remove: "Retirer",
  compact: "Résumer maintenant",
};
/** Quatre gris, du plus stable au plus vif : la conversation, qui grandit, est la plus claire. */
const STEPS = ["opacity-25", "opacity-45", "opacity-65", "opacity-100"];

/** Ce qui remplit la mémoire d'un agent, et la marge avant qu'il ne résume. */
export function ContextWindowMeter({ parts, budget, compactAt = 0.8, onRemove, onCompact, locale = "fr-FR", labels, className = "", ref, ...rest }: ContextWindowMeterProps) {
  const words = { ...LABELS, ...labels };
  const tokenCount = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [lit, setLit] = useState<string | null>(null);
  const used = parts.reduce((sum, p) => sum + p.tokens, 0);
  const limit = budget * compactAt;
  const left = limit - used;
  const past = left <= 0;
  const share = (n: number) => `${Math.min(100, (n / budget) * 100)}%`;
  const remove = (id: string, at: number) => {
    onRemove?.(id);
    // La ligne s'en va : le focus passe à la suivante qui se retire, sinon au panneau.
    requestAnimationFrame(() => {
      const all = [...(root.current?.querySelectorAll<HTMLElement>("[data-remove]") ?? [])];
      (all.find((el) => Number(el.dataset.remove) >= at) ?? all.at(-1) ?? root.current)?.focus({ preventScroll: true });
    });
  };
  return (
    <section {...rest} ref={root} tabIndex={-1} aria-label={words.title} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) outline-none ${className}`}>
      <p className="flex items-baseline justify-between gap-6">
        <bdi className="font-medium">{tokenCount.format(used)} <span className="font-normal text-(--sr-ink-2)">{words.used(tokenCount.format(budget))}</span></bdi>
        <bdi className={past ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}>{past ? words.soon : words.left(tokenCount.format(left))}</bdi>
      </p>
      <div className="relative mt-3">
        <div role="img" aria-label={words.full(new Intl.NumberFormat(locale, { style: "percent" }).format(used / budget))} className={`flex h-3 gap-0.5 overflow-hidden rounded-full bg-(--sr-lift) ${INKED}`}>
          {parts.map((p, i) => (
            <span
              key={p.id}
              onPointerEnter={() => setLit(p.id)}
              onPointerLeave={() => setLit(null)}
              className={`h-full bg-(--sr-ink) transition-[width,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${lit && lit !== p.id ? "opacity-15" : STEPS[Math.max(0, STEPS.length - parts.length + i)] ?? "opacity-25"}`}
              style={{ width: share(p.tokens) }}
            />
          ))}
        </div>
        {/* Le seuil est dessiné sur la barre : on voit la marge au lieu de la calculer. */}
        <span aria-hidden="true" className="absolute -inset-y-1.5 w-px bg-(--sr-warn)" style={{ insetInlineStart: share(limit) }} />
      </div>
      <ul className="mt-5">
        {parts.map((p, i) => (
          <li
            key={p.id}
            onPointerEnter={() => setLit(p.id)}
            onPointerLeave={() => setLit(null)}
            className={`flex min-h-10 items-center gap-3 border-t border-(--sr-rule) transition-opacity duration-(--sr-dur-quick) ${lit && lit !== p.id ? "opacity-50" : ""}`}
          >
            <span aria-hidden="true" className={`size-2.5 rounded-[3px] bg-(--sr-ink) ${INKED} ${STEPS[Math.max(0, STEPS.length - parts.length + i)] ?? "opacity-25"}`} />
            <span className="min-w-0 flex-1 truncate">{p.label}</span>
            {p.removable && onRemove && (
              <button type="button" data-remove={i} aria-label={`${words.remove}\u00a0: ${p.label}`} onClick={() => remove(p.id, i)} className="min-h-8 rounded-(--sr-radius-control) px-2 text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2">{words.remove}</button>
            )}
            <span className="w-14 text-end text-(--sr-ink-2) tabular-nums"><bdi>{tokenCount.format(p.tokens)}</bdi></span>
          </li>
        ))}
      </ul>
      {onCompact && (
        <button type="button" onClick={onCompact} className={`mt-4 min-h-10 rounded-(--sr-radius-control) px-4 font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 ${past ? "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)" : "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)"}`}>
          {words.compact}
        </button>
      )}
    </section>
  );
}
