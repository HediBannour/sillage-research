"use client";

import { useId, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { heightOf, INKED, scaleOf, writerIn } from "@/lib/sillage/plot";

export interface BarDatum {
  label: string;
  value: number;
}

export interface BarChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  /** Ce que montre le graphique, écrit comme une phrase. */
  title: string;
  /** Une valeur par colonne, dans l'ordre d'affichage. */
  data: readonly BarDatum[];
  /** Ligne de repère : un objectif, une moyenne. */
  target?: { value: number; label: string };
  /** Colonne mise en avant au repos, par son nom. Par défaut, aucune ne l'est. */
  highlight?: string;
  /** Écrit les valeurs et les graduations. Par défaut, le nombre comme la langue l'écrit. */
  format?: (value: number) => string;
  /**
   * Hauteur de la zone tracée, en pixels.
   * @default 220
   */
  height?: number;
  /** Origine des données. */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Parcourir les colonnes\u00a0: ${title}`,
  empty: "Aucune mesure sur cette période.",
};

/** Des colonnes posées sur zéro. Celle que l'on vise écrit sa valeur au-dessus d'elle, les autres s'effacent. */
export function BarChart({ title, data, target, highlight, format, height = 220, note, labels, locale = "fr-FR", className = "", ...rest }: BarChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const write = format ?? writerIn(locale);
  const { at, bind } = useProbe({ count: data.length, bands: true, label: words.browse(title), read: (i) => `${data[i]?.label ?? ""}\u00a0: ${write(data[i]?.value ?? 0)}` });
  // L'axe part toujours de zéro : une colonne se lit à sa longueur.
  const { low, high, marks, gutter } = scaleOf([0, ...data.map((d) => d.value), ...(target ? [target.value] : [])], locale, format);
  const y = (v: number) => heightOf(v, low, high);
  const pinned = data.findIndex((d) => d.label === highlight);
  const lit = at ?? (pinned < 0 ? null : pinned);
  // Au-delà d'une douzaine, un nom sur deux, sur trois… mais toujours le premier.
  const every = Math.ceil(data.length / 12);
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{title}</figcaption>
      {data.length === 0 ? (
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      ) : (
        <div dir="ltr" className={`mt-8 ${target ? "pe-16" : ""}`} style={{ paddingInlineStart: gutter }}>
          <div {...bind} className="relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2" style={{ height }}>
            {marks.map((t) => (
              <span key={t.at} aria-hidden="true" className={`absolute inset-x-0 border-t ${t.at === 0 ? "border-(--sr-edge)" : "border-(--sr-rule)"}`} style={{ top: `${y(t.at)}%` }}>
                <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
              </span>
            ))}
            <div className="absolute inset-0 flex">
              {data.map((d, i) => {
                const [top, bottom] = d.value >= 0 ? [y(d.value), y(0)] : [y(0), y(d.value)];
                return (
                  <span key={i} className="relative flex-1">
                    <span
                      className={`absolute inset-x-[max(1px,14%)] transition-[opacity,scale] duration-(--sr-dur-slow) ease-(--sr-ease-enter) starting:scale-y-0 ${d.value >= 0 ? "origin-bottom rounded-t-(--sr-radius-inner)" : "origin-top rounded-b-(--sr-radius-inner)"} bg-(--sr-series-1) ${INKED} ${lit === null || lit === i ? "" : "opacity-35"}`}
                      style={{ top: `${top}%`, height: `${bottom - top}%` }}
                    />
                    {lit === i && <span className="absolute inset-x-0 z-10 flex justify-center" style={{ top: `${top}%` }}><span className="absolute bottom-1.5 rounded-(--sr-radius-inner) bg-(--sr-paper) px-1.5 font-medium whitespace-nowrap tabular-nums">{write(d.value)}</span></span>}
                  </span>
                );
              })}
            </div>
            {target && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-dashed border-(--sr-ink-2)" style={{ top: `${y(target.value)}%` }}>
                <span className="absolute start-full -translate-y-1/2 ps-2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2)">{target.label}</span>
              </span>
            )}
          </div>
          <div aria-hidden="true" className="mt-2 flex text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
            {data.map((d, i) => <span key={i} className={`flex-1 text-center whitespace-nowrap ${lit === i ? "text-(--sr-ink)" : ""}`}>{i % every === 0 ? <span className="inline-block -mx-4">{d.label}</span> : ""}</span>)}
          </div>
        </div>
      )}
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
