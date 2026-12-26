"use client";

import { useId, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { dayWriter } from "@/lib/sillage/day";
import { INKED } from "@/lib/sillage/plot";

export interface UptimeDay {
  /** The day, written “2026-03-14”. */
  date: string;
  /** Minutes of downtime. */
  down?: number;
  /** Minutes when the service answered, but badly. They show, without counting as downtime. */
  slow?: number;
  /** What happened, in one sentence. */
  note?: string;
  /** Nothing measured that day. It stays empty, and does not count in the rate. */
  unknown?: boolean;
}

export interface UptimeStripProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children"> {
  /** The service. */
  label: string;
  /** One day per entry, from the oldest to the most recent. */
  days: readonly UptimeDay[];
  /**
   * How the service is doing right now.
   * @default "up"
   */
  state?: "up" | "slow" | "down";
  /** What was promised, from 0 to 1: 0.999. The piece says how many minutes are left before the promise is broken. */
  target?: number;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  up: "Operational",
  slow: "Degraded",
  down: "Down",
  browse: (label: string) => `Browse the days: ${label}`,
  available: (share: string) => `${share} uptime`,
  quiet: "No downtime",
  stopped: (time: string) => `${time} down`,
  slowed: (time: string) => `${time} slow`,
  unknown: "Not measured",
  days: (count: number) => (count > 1 ? `${count} days` : "1 day"),
  left: (time: string, target: string) => `${time} left before dropping below ${target}`,
  broken: (time: string, target: string) => `${time} too many to keep ${target}`,
  empty: "No day measured.",
};

const DAY = 1440;
const minutes = (value: number | undefined) => Math.max(0, Math.min(DAY, value ?? 0));

/** The rate, the total downtime and the time measured. A day without a measurement counts neither for nor against. */
export function uptimeOf(days: readonly UptimeDay[]): { share: number; down: number; measured: number } {
  const seen = days.filter((day) => !day.unknown);
  const measured = seen.length * DAY;
  const down = seen.reduce((sum, day) => sum + minutes(day.down), 0);
  return { share: measured ? 1 - down / measured : 0, down, measured };
}

/** A rate rounded down: 99.996% is written “99.99%”. One hundred percent means no downtime, not one second. */
export function writeUptime(share: number, locale: string): string {
  const floor = Math.floor(share * 10_000 + 1e-7) / 10_000;
  return new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: floor === 1 ? 0 : 2, maximumFractionDigits: 2 }).format(floor);
}

/** “45 s”, “14 min”, “1 h 04 min”. */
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

/** The availability of a service, day by day. A quiet day stays silent; the longer an outage lasted, the more it shows. */
export function UptimeStrip({ label, days, state = "up", target, labels, locale = "en-US", className = "", ...rest }: UptimeStripProps) {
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
      return day ? `${long(day.date)}: ${said(day)}${day.note ? `. ${day.note}` : ""}` : "";
    },
  });
  const shown = at === null ? null : days[at];
  // What is left of the right to fail, over the period shown.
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
                // One minute already shows, a whole day fills the height: in between, each step multiplies.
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
          {/* The same line serves the summary and the day you point at: nothing jumps under the pointer. */}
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
