"use client";

import { useState, type ComponentProps } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface HandoffActor {
  id: string;
  name: string;
  /** Une personne, et non un agent : sa ligne est pleine. */
  human?: boolean;
}

export interface Handoff {
  id: string;
  /** Moment du passage, en minutes depuis le début. */
  at: number;
  to: string;
  /** Pourquoi la main passe. */
  reason: string;
  /** Ce qui est transmis avec la main. */
  carried?: readonly string[];
}

export interface HandoffTimelineProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "defaultValue"> {
  /** Les agents et les personnes, une ligne chacun, dans cet ordre. */
  actors: readonly HandoffActor[];
  /** Du premier au dernier. Le premier donne la main de départ. */
  handoffs: readonly Handoff[];
  /** Fin de la période, en minutes. */
  end: number;
  /** Passage détaillé au départ. Le dernier, par défaut. */
  defaultValue?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Passages de main",
  starts: (who: string, when: string) => `${who} commence, à ${when}`,
  passes: (from: string, to: string, when: string) => `${from} passe la main à ${to}, à ${when}`,
  carried: (what: string) => `Transmis\u00a0: ${what}`,
};
const LANE = 52;
/** Arrondi avant d'être découpé : 59,7 minutes donnent « 1 h 00 », pas « 60 min ». */
function minutes(n: number): string {
  const all = Math.round(n);
  return all < 60 ? `${all} min` : `${Math.floor(all / 60)} h ${String(all % 60).padStart(2, "0")}`;
}

/** Qui a tenu le travail, quand, et ce qui s'est transmis à chaque passage. */
export function HandoffTimeline({ actors, handoffs, end, defaultValue, labels, className = "", ...rest }: HandoffTimelineProps) {
  const words = { ...LABELS, ...labels };
  const [picked, setPicked] = useState(defaultValue);
  const selected = handoffs.some((h) => h.id === picked) ? picked : handoffs.at(-1)?.id;
  const lane = (actor: string) => Math.max(0, actors.findIndex((a) => a.id === actor));
  const x = (at: number) => (at / (end || 1)) * 100;
  const now = handoffs.find((h) => h.id === selected);
  const from = now && handoffs[handoffs.indexOf(now) - 1];
  const nameOf = (actor?: string) => actors.find((a) => a.id === actor)?.name ?? "";
  return (
    <section {...rest} aria-label={words.title} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4">
        <ul>
          {actors.map((a) => (
            <li key={a.id} className="flex items-center gap-2" style={{ height: LANE }}>
              <span aria-hidden="true" className={`size-2 shrink-0 bg-(--sr-ink) ${INKED} ${a.human ? "rounded-full" : "rounded-[2px]"}`} />
              <span className="truncate">{a.name}</span>
            </li>
          ))}
        </ul>
        <div className={`relative ${INKED}`} style={{ height: actors.length * LANE }}>
          {actors.map((a, i) => <span key={a.id} aria-hidden="true" className="absolute inset-x-0 h-px bg-(--sr-rule)" style={{ top: (i + 0.5) * LANE }} />)}
          {handoffs.map((h, i) => {
            const next = handoffs[i + 1]?.at ?? end;
            const active = h.id === selected;
            const human = actors[lane(h.to)]?.human;
            const previous = handoffs[i - 1];
            const [a, b] = previous ? [lane(previous.to), lane(h.to)] : [0, 0];
            return (
              <div key={h.id}>
                <span
                  aria-hidden="true"
                  className={`absolute h-2 rounded-full transition-colors duration-(--sr-dur-quick) ${active ? "bg-(--sr-ink)" : human ? "bg-(--sr-ink-2)" : "bg-(--sr-edge)"}`}
                  style={{ insetInlineStart: `${x(h.at)}%`, width: `calc(${x(next - h.at)}% - 3px)`, top: (lane(h.to) + 0.5) * LANE - 4 }}
                />
                {/* Le passage : un trait d'une ligne à l'autre, au moment exact. */}
                {previous && <span aria-hidden="true" className={`absolute w-px ${active ? "bg-(--sr-ink)" : "bg-(--sr-rule-strong)"}`} style={{ insetInlineStart: `${x(h.at)}%`, top: (Math.min(a, b) + 0.5) * LANE, height: Math.abs(b - a) * LANE }} />}
                <button
                  type="button"
                  aria-pressed={active}
                  aria-label={`${minutes(h.at)}, ${nameOf(h.to)}\u00a0: ${h.reason}`}
                  onClick={() => setPicked(h.id)}
                  className="group/pass absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-(--sr-mark) focus-visible:outline-2 rtl:translate-x-1/2"
                  style={{ insetInlineStart: `${x(h.at)}%`, top: (lane(h.to) + 0.5) * LANE }}
                >
                  <span className={`size-3.5 rounded-full border-2 border-(--sr-paper) transition-[scale,background-color] duration-(--sr-dur-base) ease-(--sr-ease-settle) group-hover/pass:scale-125 ${active ? "scale-125 bg-(--sr-ink)" : "bg-(--sr-ink-2)"}`} />
                </button>
              </div>
            );
          })}
        </div>
        <span />
        <p aria-hidden="true" className="flex justify-between border-t border-(--sr-rule) pt-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) tabular-nums">
          {[0, 0.25, 0.5, 0.75, 1].map((s) => <span key={s} className={s === 0.25 || s === 0.75 ? "max-@md:hidden" : ""}><bdi>{minutes(end * s)}</bdi></span>)}
        </p>
      </div>
      {now && (
        <div aria-live="polite" className="mt-6 min-h-24 border-s border-(--sr-edge) ps-4">
          <p className="text-(--sr-ink-2)"><bdi>{from ? words.passes(nameOf(from.to), nameOf(now.to), minutes(now.at)) : words.starts(nameOf(now.to), minutes(now.at))}</bdi></p>
          <p className="mt-1 font-medium">{now.reason}</p>
          {now.carried && now.carried.length > 0 && <p className="mt-1 text-(--sr-ink-2)">{words.carried(now.carried.join(", "))}</p>}
        </div>
      )}
    </section>
  );
}
