"use client";

import { useId, useMemo, type ComponentProps } from "react";
import { INKED, percentIn } from "@/lib/sillage/plot";

export interface BenchmarkScore {
  /** Critères satisfaits. */
  passed: number;
  /** Critères évalués. */
  total: number;
}
export interface BenchmarkRow {
  id: string;
  label: string;
  without: BenchmarkScore;
  with: BenchmarkScore;
}
export type BenchmarkView = "without" | "with";

export interface SkillBenchmarkChartProps extends Omit<ComponentProps<"figure">, "children" | "onChange" | "title"> {
  title: string;
  /** Mêmes tâches, mêmes critères, avec et sans le skill. */
  data: readonly BenchmarkRow[];
  /** Ce qui est montré. Passer à « with » déplace chaque point depuis son score de départ. */
  view: BenchmarkView;
  /** Appelé quand la personne passe de « sans » à « avec ». */
  onViewChange: (view: BenchmarkView) => void;
  /** Provenance obligatoire : modèle, date, nombre d'essais, qui a jugé. */
  note: string;
  /** Ligne mise en avant. */
  value?: string;
  /** Rend chaque ligne cliquable, par exemple vers les réponses brutes. */
  onChange?: (id: string) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  without: "Sans skill",
  with: "Avec skill",
  score: (passed: number, total: number) => `${passed} sur ${total}`,
  overall: "critères satisfaits",
  points: (gain: number) => `${gain > 0 ? "+" : "−"}${Math.abs(gain)} pts`,
  worse: "recul",
  same: "inchangé",
  empty: "Aucun résultat. Lancer un essai avec et sans skill pour remplir ce graphique.",
};

const rate = (s: BenchmarkScore) => (s.total === 0 ? 0 : s.passed / s.total);
const pool = (scores: BenchmarkScore[]): BenchmarkScore => ({
  passed: scores.reduce((n, s) => n + s.passed, 0),
  total: scores.reduce((n, s) => n + s.total, 0),
});

/** La même tâche, avec et sans le skill. Les reculs sont montrés comme les progrès. */
export function SkillBenchmarkChart({
  title,
  data,
  view,
  onViewChange,
  note,
  value,
  onChange,
  labels,
  locale = "fr-FR",
  className = "",
  ...rest
}: SkillBenchmarkChartProps) {
  const text = { ...LABELS, ...labels };
  const name = useId();
  const rows = useMemo(() => [...data].sort((a, b) => rate(b.with) - rate(b.without) - (rate(a.with) - rate(a.without))), [data]);
  const overall = pool(data.map((d) => d[view]));
  const percent = percentIn(locale);

  return (
    <figure {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) rtl:[--bench-dir:-1] ${className}`}>
      <figcaption className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
      {data.length === 0 ? (
        <p className="mt-3 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{text.empty}</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <p aria-live="polite">
              <bdi className="text-(length:--sr-text-xl)/[1.2] font-medium tabular-nums">{text.score(overall.passed, overall.total)}</bdi>{" "}
              <span className="text-(--sr-ink-2)">{text.overall}</span>
            </p>
            <fieldset className="flex rounded-(--sr-radius-control) bg-(--sr-card) p-0.5">
              <legend className="sr-only">{title}</legend>
              {(["without", "with"] as const).map((v) => (
                <label
                  key={v}
                  className={`flex min-h-9 cursor-pointer pointer-coarse:min-h-10 items-center gap-2 rounded-[calc(var(--sr-radius-control)-2px)] px-3.5 font-medium transition-colors duration-(--sr-dur-quick) has-focus-visible:outline-2 has-focus-visible:outline-(--sr-mark) ${
                    view === v ? "bg-(--sr-surface) text-(--sr-ink)" : "text-(--sr-ink-2) hover:text-(--sr-ink)"
                  }`}
                >
                  <input type="radio" name={name} checked={view === v} onChange={() => onViewChange(v)} className="sr-only" />
                  <span aria-hidden="true" className={`size-2.5 rounded-full ${INKED} ${v === "with" ? "bg-(--sr-series-2)" : "bg-(--sr-series-0)"}`} />
                  {text[v]}
                </label>
              ))}
            </fieldset>
          </div>

          <ul className="mt-5 overflow-x-clip">
            {rows.map((row) => {
              const from = rate(row.without);
              const to = rate(row.with);
              const shown = view === "with" ? to : from;
              const gain = Math.round((to - from) * 100);
              const Tag = onChange ? "button" : "div";
              return (
                <li key={row.id} className="border-t border-(--sr-rule)">
                  <Tag
                    {...(onChange && { type: "button" as const, onClick: () => onChange(row.id), "aria-pressed": value === row.id })}
                    className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-4 py-2.5 text-start @lg:grid-cols-[minmax(10rem,34%)_1fr_8.5rem] ${
                      onChange ? "px-2 -outline-offset-2 outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 aria-pressed:bg-(--sr-mark-wash)" : ""
                    }`}
                  >
                    <bdi className="min-w-0 text-pretty rtl:text-right">{row.label}</bdi>
                    <span className="text-end tabular-nums @lg:order-3">
                      <bdi className="font-medium">
                        {row[view].passed} / {row[view].total}
                      </bdi>
                      <span className={`ms-2 inline-block w-16 ${view === "with" && gain < 0 ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}`}>
                        <bdi>{view === "with" ? (gain === 0 ? text.same : text.points(gain)) : ""}</bdi>
                        {view === "with" && gain < 0 && <span className="sr-only"> ({text.worse})</span>}
                      </span>
                    </span>
                    <span aria-hidden="true" className="relative col-span-2 mx-2.5 h-6 @lg:order-2 @lg:col-span-1">
                      <span className="absolute inset-x-0 top-1/2 border-t border-(--sr-rule)" />
                      {/* Trait parcouru, du score de départ au score affiché */}
                      <span
                        className={`absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 ${INKED} transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) rtl:-scale-x-100 ${gain < 0 ? "bg-(--sr-bad)" : "bg-(--sr-series-2)"}`}
                        style={{ clipPath: `inset(0 ${100 - Math.max(from, shown) * 100}% 0 ${Math.min(from, shown) * 100}%)` }}
                      />
                      <span className={`absolute top-1/2 size-2.5 -translate-1/2 rounded-full bg-(--sr-series-0) ring-2 ring-(--sr-surface) rtl:translate-x-1/2 ${INKED}`} style={{ insetInlineStart: `${from * 100}%` }} />
                      {/* Piste pleine largeur translatée : on anime transform, pas une position */}
                      <span
                        className="absolute inset-0 transition-[transform,opacity] duration-(--sr-dur-scene) ease-(--sr-ease-move)"
                        style={{ transform: `translateX(calc(${shown * 100}% * var(--bench-dir, 1)))`, opacity: view === "with" ? 1 : 0 }}
                      >
                        <span className={`absolute start-0 top-1/2 size-3.5 -translate-1/2 rounded-full ring-2 ring-(--sr-surface) rtl:translate-x-1/2 ${INKED} ${gain < 0 ? "bg-(--sr-bad)" : "bg-(--sr-series-2)"}`} />
                      </span>
                    </span>
                  </Tag>
                </li>
              );
            })}
          </ul>
          <div aria-hidden="true" className={`hidden grid-cols-[minmax(10rem,34%)_1fr_8.5rem] gap-x-4 border-t border-(--sr-rule) pt-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) tabular-nums @lg:grid ${onChange ? "px-2" : ""}`}>
            <span />
            <span className="mx-2.5 flex justify-between">
              <bdi>{percent(0)}</bdi>
              <bdi>{percent(0.5)}</bdi>
              <bdi>{percent(1)}</bdi>
            </span>
            <span />
          </div>
        </>
      )}
      <p className="mt-3 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{note}</p>
    </figure>
  );
}
