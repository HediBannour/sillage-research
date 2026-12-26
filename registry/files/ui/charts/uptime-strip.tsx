"use client";

import { useId, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { dayWriter } from "@/lib/sillage/day";
import { INKED } from "@/lib/sillage/plot";

export interface UptimeDay {
  /** Le jour, écrit « 2026-03-14 ». */
  date: string;
  /** Minutes d'arrêt. */
  down?: number;
  /** Minutes où le service répondait, mais mal. Elles se voient, sans compter comme un arrêt. */
  slow?: number;
  /** Ce qui s'est passé, en une phrase. */
  note?: string;
  /** Aucune mesure ce jour-là. Il reste vide, et ne compte pas dans le taux. */
  unknown?: boolean;
}

export interface UptimeStripProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children"> {
  /** Le service. */
  label: string;
  /** Un jour par entrée, du plus ancien au plus récent. */
  days: readonly UptimeDay[];
  /**
   * Où en est le service maintenant.
   * @default "up"
   */
  state?: "up" | "slow" | "down";
  /** Ce qui a été promis, de 0 à 1 : 0.999. La pièce dit combien de minutes il reste avant de manquer à sa parole. */
  target?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  up: "En service",
  slow: "Perturbé",
  down: "En panne",
  browse: (label: string) => `Parcourir les jours\u00a0: ${label}`,
  available: (share: string) => `${share} de disponibilité`,
  quiet: "Aucun arrêt",
  stopped: (time: string) => `${time} d’arrêt`,
  slowed: (time: string) => `${time} de lenteur`,
  unknown: "Aucune mesure",
  days: (count: number) => (count > 1 ? `${count} jours` : "1 jour"),
  left: (time: string, target: string) => `Encore ${time} avant de passer sous ${target}`,
  broken: (time: string, target: string) => `${time} de trop pour tenir ${target}`,
  empty: "Aucun jour mesuré.",
};

const DAY = 1440;
const minutes = (value: number | undefined) => Math.max(0, Math.min(DAY, value ?? 0));

/** Le taux, l'arrêt total et le temps mesuré. Un jour sans mesure ne compte ni pour, ni contre. */
export function uptimeOf(days: readonly UptimeDay[]): { share: number; down: number; measured: number } {
  const seen = days.filter((day) => !day.unknown);
  const measured = seen.length * DAY;
  const down = seen.reduce((sum, day) => sum + minutes(day.down), 0);
  return { share: measured ? 1 - down / measured : 0, down, measured };
}

/** Un taux arrondi vers le bas : 99,996 % s'écrit « 99,99 % ». Cent pour cent veut dire aucun arrêt, pas une seconde. */
export function writeUptime(share: number, locale: string): string {
  const floor = Math.floor(share * 10_000 + 1e-7) / 10_000;
  return new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: floor === 1 ? 0 : 2, maximumFractionDigits: 2 }).format(floor);
}

/** « 45 s », « 14 min », « 1 h 04 min ». */
function lasting(value: number): string {
  if (value < 1) return `${Math.max(1, Math.round(value * 60))} s`;
  const whole = Math.round(value);
  return whole < 60 ? `${whole} min` : `${Math.floor(whole / 60)} h ${String(whole % 60).padStart(2, "0")} min`;
}

const STATE = {
  up: { text: "text-(--sr-good)", path: "m4.4 8.3 2.4 2.4 4.8-5.2" },
  slow: { text: "text-(--sr-warn)", path: "M8 4.6v4.2M8 11.3v.1" },
  down: { text: "text-(--sr-bad)", path: "m5.4 5.4 5.2 5.2M10.6 5.4l-5.2 5.2" },
} as const;

/** La disponibilité d'un service, jour par jour. Un jour calme se tait ; un arrêt se voit d'autant plus qu'il a duré. */
export function UptimeStrip({ label, days, state = "up", target, labels, locale = "fr-FR", className = "", ...rest }: UptimeStripProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const { share, down, measured } = uptimeOf(days);
  const long = dayWriter(locale, { weekday: "long", day: "numeric", month: "long" });
  const short = dayWriter(locale, { day: "numeric", month: "short" });
  const said = (day: UptimeDay) => {
    if (day.unknown) return words.unknown;
    const parts = [day.down ? words.stopped(lasting(minutes(day.down))) : "", day.slow ? words.slowed(lasting(minutes(day.slow))) : ""].filter(Boolean);
    return parts.join(", ") || words.quiet;
  };
  const { at, bind } = useProbe({
    count: days.length,
    bands: true,
    label: words.browse(label),
    read: (i) => {
      const day = days[i];
      return day ? `${long(day.date)}\u00a0: ${said(day)}${day.note ? `. ${day.note}` : ""}` : "";
    },
  });
  const shown = at === null ? null : days[at];
  // Ce qui reste du droit à l'erreur, sur la période affichée.
  const spare = target === undefined ? null : (1 - target) * measured - down;
  const goal = target === undefined ? "" : new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 3 }).format(target);

  return (
    <figure {...rest} aria-labelledby={`${id}-label`} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <figcaption id={`${id}-label`} className="text-(length:--sr-text-base)/[1.55] font-medium">{label}</figcaption>
        <p className="flex items-center gap-1.5">
          <svg viewBox="0 0 16 16" className={`size-4 ${STATE[state].text}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="8" cy="8" r="6.4" strokeWidth="1.2" />
            <path d={STATE[state].path} />
          </svg>
          <span className={state === "up" ? "text-(--sr-ink-2)" : STATE[state].text}>{words[state]}</span>
        </p>
      </div>
      {days.length === 0 || measured === 0 ? (
        <p className="mt-3 border-t border-(--sr-rule) py-5 text-(--sr-ink-2)">{words.empty}</p>
      ) : (
        <>
          <div {...bind} dir="ltr" className="mt-3 h-12 touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2">
            <div className={`flex size-full items-end transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(0)] starting:[clip-path:inset(0_100%_0_0)] ${INKED}`} style={{ gap: `max(1px, ${22 / days.length}%)` }}>
              {days.map((day, i) => {
                const [stop, lag] = [minutes(day.down), minutes(day.slow)];
                // Une minute se voit déjà, une journée entière remplit la hauteur : entre les deux, chaque pas multiplie.
                const tall = stop || lag ? 38 + 62 * (Math.log(1 + (stop || lag)) / Math.log(1 + DAY)) : 22;
                const tone = day.unknown ? "border border-dashed border-(--sr-edge)" : stop ? "bg-(--sr-bad)" : lag ? "bg-(--sr-warn)" : "bg-(--sr-edge)";
                return <span key={day.date} className={`min-w-0 flex-1 rounded-[1.5px] transition-opacity duration-(--sr-dur-quick) ${tone} ${at === null || at === i ? "" : "opacity-40"}`} style={{ height: `${tall}%` }} />;
              })}
            </div>
          </div>
          <div aria-hidden="true" dir="ltr" className="mt-1.5 flex justify-between text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">
            <span>{short(days[0]?.date ?? "")}</span>
            <span>{short(days.at(-1)?.date ?? "")}</span>
          </div>
          {/* La même ligne sert au résumé et au jour visé : rien ne saute sous le pointeur. */}
          <p className="mt-2 min-h-10 text-pretty text-(--sr-ink-2)">
            {shown ? (
              <>
                <bdi className="text-(--sr-ink)">{long(shown.date)}</bdi>, <bdi className={shown.unknown ? "" : shown.down ? "text-(--sr-bad)" : shown.slow ? "text-(--sr-warn)" : ""}>{said(shown)}</bdi>
                {shown.note && <span className="block">{shown.note}</span>}
              </>
            ) : (
              <>
                <bdi className="font-medium text-(--sr-ink) tabular-nums">{words.available(writeUptime(share, locale))}</bdi>, <bdi>{words.days(measured / DAY)}</bdi>
                {spare !== null && <span className={`block ${spare < 0 ? "text-(--sr-bad)" : ""}`}><bdi>{spare < 0 ? words.broken(lasting(-spare), goal) : words.left(lasting(spare), goal)}</bdi></span>}
              </>
            )}
          </p>
        </>
      )}
    </figure>
  );
}
