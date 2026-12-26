"use client";

import { useId, type ComponentProps } from "react";
import { INKED, writerIn } from "@/lib/sillage/plot";

export interface BulletDatum {
  label: string;
  /** Detail under the name: a unit, a period. */
  hint?: string;
  value: number;
  target: number;
  /** End of the weak zone, then of the fair zone. Beyond, it is good. */
  zones: readonly [number, number];
  /** End of the scale. */
  max: number;
  /**
   * The direction of progress.
   * @default "higher"
   */
  betterWhen?: "higher" | "lower";
  format?: (value: number) => string;
}

export interface BulletChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** One line per goal, each with its own scale. */
  data: readonly BulletDatum[];
  note?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  read: (value: string, target: string, met: boolean) => `${value}, target ${target}, ${met ? "met" : "not met"}`,
  exact: "right on target",
  met: "target met",
  short: (gap: string) => `${gap} short`,
  over: (gap: string) => `${gap} over`,
  empty: "No targets to track.",
};

/** Where you are, where you wanted to be, and whether it matters. Each row fits in the height of a sentence. */
export function BulletChart({ title, data, note, labels, locale = "en-US", className = "", ...rest }: BulletChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const plain = writerIn(locale, 1);
  return (
    <figure {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
      {data.length === 0 && <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>}
      <ul className="mt-5 grid gap-5 empty:hidden">
        {data.map(({ label, hint, value, target, zones, max, betterWhen = "higher", format = plain }) => {
          const met = betterWhen === "higher" ? value >= target : value <= target;
          const at = (v: number) => `${Math.max(0, Math.min(100, (v / (max || 1)) * 100))}%`;
          const gap = format(Math.abs(value - target));
          return (
            <li key={label} className="grid items-center gap-x-6 gap-y-2 @lg:grid-cols-[9rem_minmax(0,1fr)_9rem]">
              <p><span className="font-medium">{label}</span>{hint && <span className="block text-(--sr-ink-2)">{hint}</span>}</p>
              <div
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-valuenow={Math.max(0, Math.min(max, value))}
                aria-valuetext={words.read(format(value), format(target), met)}
                dir="ltr"
                className={`relative h-8 overflow-hidden rounded-(--sr-radius-inner) bg-(--sr-card) ${INKED}`}
              >
                {/* Three zones, from the darkest to the lightest: they situate, they do not judge with color. */}
                <span className="absolute inset-y-0 start-0 bg-(--sr-rule-strong)" style={{ width: at(zones[1]) }} />
                <span className="absolute inset-y-0 start-0 bg-(--sr-rule-strong)" style={{ width: at(zones[0]) }} />
                <span className="absolute start-0 top-1/2 h-2.5 -translate-y-1/2 rounded-e-(--sr-radius-inner) bg-(--sr-series-1) transition-[width] duration-(--sr-dur-scene) ease-(--sr-ease-move) starting:w-0!" style={{ width: at(value) }} />
                <span className="absolute inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-(--sr-ink) outline-2 outline-(--sr-paper)" style={{ left: at(target) }} />
              </div>
              <p className="tabular-nums @lg:text-end">
                <bdi className="font-medium">{format(value)}</bdi>
                <span className={`block @max-lg:inline @max-lg:ps-3 ${met ? "text-(--sr-ink-2)" : "text-(--sr-warn)"}`}><bdi>{value === target ? words.exact : met ? words.met : betterWhen === "higher" ? words.short(gap) : words.over(gap)}</bdi></span>
              </p>
            </li>
          );
        })}
      </ul>
      {note && <p className="mt-5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
