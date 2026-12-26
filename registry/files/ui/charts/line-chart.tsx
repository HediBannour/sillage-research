"use client";

import { useId, useState, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { feetOf, heightOf, INKED, lineOf, scaleOf, spreadOf, writerIn, type PlotPoint } from "@/lib/sillage/plot";

export interface LineDatum {
  /** Nom du repère : « sem. 12 ». */
  label: string;
  /** Une valeur par série, dans l'ordre. `null` quand elle manque : la ligne s'interrompt. */
  values: readonly (number | null)[];
}

export interface LineEvent {
  /** Rang du repère concerné. */
  at: number;
  label: string;
}

export interface LineChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** Nom des séries. Les trois premières ont une couleur, les suivantes restent grises, en toile de fond. */
  series: readonly string[];
  /** Un repère par ligne, du plus ancien au plus récent. */
  data: readonly LineDatum[];
  /** Ce qui s'est passé : une hausse de prix, une panne. */
  events?: readonly LineEvent[];
  /** Écrit les valeurs et les graduations. Par défaut, le nombre comme la langue l'écrit. */
  format?: (value: number) => string;
  /**
   * Ramène toutes les séries à 100 au départ : on compare des progressions, pas des tailles.
   * @default false
   */
  defaultIndexed?: boolean;
  /** @default 240 */
  height?: number;
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Parcourir les mesures\u00a0: ${title}`,
  indexed: "Même départ, base 100",
  missing: "sans mesure",
  empty: "Aucune mesure sur cette période.",
};

const LINE_PAINTS = ["var(--sr-series-1)", "var(--sr-series-2)", "var(--sr-series-3)"];
const paintOf = (rank: number) => LINE_PAINTS[rank] ?? "var(--sr-series-0)";

/** Plusieurs évolutions, nommées au bout de leur ligne. Un bouton les ramène à la même base pour comparer leur allure. */
export function LineChart({ title, series, data, events = [], format, defaultIndexed = false, height = 240, note, labels, locale = "fr-FR", className = "", ...rest }: LineChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [indexed, setIndexed] = useState(defaultIndexed);
  const write = format ?? writerIn(locale);
  const round = writerIn(locale, 0);
  const lines = series.map((name, s) => {
    const values = data.map((d) => d.values[s] ?? null);
    // La base est la première valeur qui n'est pas nulle : on ne compare pas une progression à zéro.
    const base = values.find((v) => v !== null && v !== 0) ?? 1;
    return { name, values: indexed ? values.map((v) => (v === null ? null : (v / base) * 100)) : values };
  });
  const flat = lines.flatMap((l) => l.values.filter((v) => v !== null));
  const { low, high, marks, gutter } = scaleOf(indexed ? [...flat, 100] : flat, locale, indexed ? undefined : format);
  const last = data.length - 1;
  const x = (i: number) => (last > 0 ? (i / last) * 100 : 50);
  const say = (v: number | null | undefined) => (v === null || v === undefined ? words.missing : indexed ? round(v) : write(v));
  const { at, bind } = useProbe({ count: data.length, label: words.browse(title), read: (i) => `${data[i]?.label ?? ""}\u00a0: ${lines.map((l) => `${l.name} ${say(l.values[i])}`).join(", ")}` });
  // Les noms au bout des lignes s'écartent s'ils se touchent : une ligne de texte entre deux.
  const ends = spreadOf(lines.map((l) => heightOf(l.values.findLast((v) => v !== null) ?? low, low, high)), (16 / height) * 100);
  const here = at === null ? null : events.find((e) => e.at === at);
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        {flat.length > 0 && (
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-(--sr-ink-2) hover:text-(--sr-ink) has-checked:text-(--sr-ink)">
            <input type="checkbox" checked={indexed} onChange={(e) => setIndexed(e.target.checked)} className="size-4 accent-(--sr-mark)" />
            {words.indexed}
          </label>
        )}
      </div>
      {flat.length === 0 ? (
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      ) : (
        <>
          <p aria-hidden="true" className="mt-1 h-6 truncate text-(--sr-ink-2)">
            {at !== null && (
              <>
                <bdi>{data[at]?.label}</bdi>
                {lines.map((l, i) => <span key={l.name} className="ps-4 tabular-nums"><span className={`me-1.5 inline-block size-2 rounded-full ${INKED}`} style={{ background: paintOf(i) }} /><bdi className="text-(--sr-ink)">{say(l.values[at])}</bdi></span>)}
                {here && <span className="ps-4">{here.label}</span>}
              </>
            )}
          </p>
          <div dir="ltr" className="mt-4 pe-24" style={{ paddingInlineStart: gutter }}>
            <div {...bind} className="relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2" style={{ height }}>
              {marks.map((t) => (
                <span key={t.at} aria-hidden="true" className={`absolute inset-x-0 border-t ${t.at === (indexed ? 100 : 0) ? "border-(--sr-edge)" : "border-(--sr-rule)"}`} style={{ top: `${heightOf(t.at, low, high)}%` }}>
                  <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
                </span>
              ))}
              {events.map((e) => (
                <span key={`${e.at}${e.label}`} aria-hidden="true" className="absolute inset-y-0 border-s border-dashed border-(--sr-edge)" style={{ left: `${x(e.at)}%` }}>
                  <span className={`absolute top-0.5 px-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap ${x(e.at) > 65 ? "end-0" : ""} ${at === e.at ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>{e.label}</span>
                </span>
              ))}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(-10%_-2%)] starting:[clip-path:inset(-10%_102%_-10%_-2%)]" fill="none">
                {/* Les grises d'abord : une ligne de fond ne passe jamais devant une ligne suivie. */}
                {lines.map((l, i) => ({ ...l, i })).reverse().map(({ name, values, i }) => (
                  <path key={name} d={lineOf(values.map((v, k): PlotPoint | null => (v === null ? null : [x(k), heightOf(v, low, high)])))} stroke={paintOf(i)} strokeWidth={i < LINE_PAINTS.length ? 2 : 1.25} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                ))}
              </svg>
              {at !== null && <span aria-hidden="true" className="absolute inset-y-0 w-px bg-(--sr-ink-3)" style={{ left: `${x(at)}%` }} />}
              {at !== null && lines.map((l, i) => {
                const v = l.values[at];
                return v === null || v === undefined ? null : <span key={l.name} aria-hidden="true" className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full outline-2 outline-(--sr-paper) ${INKED}`} style={{ left: `${x(at)}%`, top: `${heightOf(v, low, high)}%`, background: paintOf(i) }} />;
              })}
              {lines.map((l, i) => (
                <span key={l.name} className={`absolute start-full flex -translate-y-1/2 items-center gap-1.5 ps-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap ${i < LINE_PAINTS.length ? "" : "text-(--sr-ink-2)"}`} style={{ top: `${ends[i] ?? 0}%` }}>
                  <span aria-hidden="true" className={`h-0.5 w-2.5 rounded-full ${INKED}`} style={{ background: paintOf(i) }} />
                  {l.name}
                </span>
              ))}
            </div>
            <p aria-hidden="true" className="relative mt-2 h-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{feetOf(last).map((i) => <span key={i} className="absolute whitespace-nowrap" style={{ left: `${x(i)}%`, translate: `${-x(i)}%` }}>{data[i]?.label}</span>)}</p>
          </div>
        </>
      )}
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
