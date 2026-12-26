"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { writerIn } from "@/lib/sillage/plot";
import { spring } from "@/lib/sillage/spring";

export interface GaugeRange {
  low: number;
  high: number;
}

export interface GaugeMeterProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** What the gauge measures. */
  label: string;
  /** The measurement right now. */
  value: number;
  /**
   * Start of the dial.
   * @default 0
   */
  min?: number;
  /**
   * End of the dial.
   * @default 100
   */
  max?: number;
  /** Value from which to keep an eye on it. */
  warn?: number;
  /** Value from which it is serious. */
  bad?: number;
  /**
   * The good side of the scale: a load is better low, a reserve is better high.
   * @default "lower"
   */
  betterWhen?: "lower" | "higher";
  /** Extremes already reached, for example since this morning. Without them, the gauge remembers those it sees. */
  seen?: GaugeRange;
  /** Called when the person brings the marks back to the value, with the new extremes. Needed if `seen` is given. */
  onSeenChange?: (seen: GaugeRange) => void;
  /** Writes the value, the thresholds and the extremes. By default, the number as the language writes it. */
  format?: (value: number) => string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  calm: "Normal",
  warn: "Keep an eye on it",
  bad: "Critical",
  seen: (low: string, high: string) => `From ${low} to ${high}`,
  reset: "Reset the markers to the current value",
  read: (value: string, state: string, seen: string) => `${value}, ${state}. ${seen}`,
};

/** Half-opening of the dial, in degrees from the top. */
const OPEN = 116;
const [X, Y, R] = [110, 98, 78];
const SCALE = 1000;

const spot = (degrees: number, radius: number) => [X + radius * Math.sin((degrees * Math.PI) / 180), Y - radius * Math.cos((degrees * Math.PI) / 180)] as const;
const arc = (radius: number, from = -OPEN, to = OPEN) => {
  const [[a, b], [c, d]] = [spot(from, radius), spot(to, radius)];
  return `M${a.toFixed(2)} ${b.toFixed(2)}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${c.toFixed(2)} ${d.toFixed(2)}`;
};
const DIAL = arc(R);
const OUTER = arc(R + 10);

/** The state of a value against its thresholds. */
export function stateOf(value: number, warn?: number, bad?: number, betterWhen: "lower" | "higher" = "lower"): "calm" | "warn" | "bad" {
  const past = (limit?: number) => limit !== undefined && (betterWhen === "lower" ? value >= limit : value <= limit);
  return past(bad) ? "bad" : past(warn) ? "warn" : "calm";
}

const TONE = { calm: "text-(--sr-ink)", warn: "text-(--sr-warn)", bad: "text-(--sr-bad)" };
const ICON = { calm: "M3.5 8.5l3 3 6-7", warn: "M8 2.5l6 11H2zM8 6.8v3M8 11.6v.1", bad: "M8 2a6 6 0 100 12A6 6 0 008 2zM8 5v3.6M8 11v.1" };

/** A value and its thresholds. As on a minimum and maximum thermometer, two marks stay where it has been. */
export function GaugeMeter({ label, value, min = 0, max = 100, warn, bad, betterWhen = "lower", seen, onSeenChange, format, labels, locale = "en-US", className = "", ref, ...rest }: GaugeMeterProps) {
  const words = { ...LABELS, ...labels };
  const write = format ?? writerIn(locale);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const reduced = useReducedMotion(root);
  const [kept, setKept] = useState<GaugeRange>({ low: value, high: value });
  // The value pushes the marks; it never brings them back.
  if (value < kept.low || value > kept.high) setKept({ low: Math.min(kept.low, value), high: Math.max(kept.high, value) });
  const low = Math.min(value, seen?.low ?? kept.low);
  const high = Math.max(value, seen?.high ?? kept.high);
  const share = (v: number) => Math.max(0, Math.min(1, (v - min) / (max - min || 1)));
  const state = stateOf(value, warn, bad, betterWhen);
  const range = words.seen(write(low), write(high));

  const hand = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const first = useRef<SVGGElement>(null);
  const last = useRef<SVGGElement>(null);
  const now = useRef({ value: share(value), low: share(low), high: share(high) });
  const [to, from, end] = [share(value), share(low), share(high)];
  useLayoutEffect(() => {
    const start = { ...now.current };
    const paint = (v: number, a: number, b: number) => {
      now.current = { value: v, low: a, high: b };
      hand.current?.setAttribute("stroke-dasharray", `${v * SCALE} ${SCALE * 2}`);
      trail.current?.setAttribute("stroke-dasharray", `0 ${a * SCALE} ${(b - a) * SCALE} ${SCALE * 2}`);
      first.current?.setAttribute("transform", `rotate(${-OPEN + a * 2 * OPEN} ${X} ${Y})`);
      last.current?.setAttribute("transform", `rotate(${-OPEN + b * 2 * OPEN} ${X} ${Y})`);
    };
    if (reduced || (start.value === to && start.low === from && start.high === end)) return paint(to, from, end);
    // React has just written the end position: it would show for one frame, before the needle leaves the old value.
    paint(start.value, start.low, start.high);
    // No bounce: a mark keeps the farthest point reached, an overshoot would stay written there.
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    return spring({
      from: 0,
      to: SCALE,
      stiffness: 140,
      damping: 1,
      onFrame: (at) => {
        const t = at / SCALE;
        const v = mix(start.value, to, t);
        paint(v, from < start.low ? Math.min(start.low, v) : mix(start.low, from, t), end > start.high ? Math.max(start.high, v) : mix(start.high, end, t));
      },
      onRest: () => paint(to, from, end),
    });
  }, [to, from, end, reduced]);

  const turn = (v: number) => -OPEN + share(v) * 2 * OPEN;
  const limits = [warn, bad].filter((v): v is number => v !== undefined && v > min && v < max);
  /** From the threshold to the bad end of the scale. */
  const zone = (limit: number, until?: number) => (betterWhen === "lower" ? arc(R, turn(limit), turn(until ?? max)) : arc(R, turn(until ?? min), turn(limit)));
  /** On the sides, a text spreads toward the dial: it needs more room than at the top. */
  const place = (v: number, radius: number, away = 0) => {
    const [x, y] = spot(turn(v), radius + away * Math.abs(Math.sin((turn(v) * Math.PI) / 180)));
    return { left: `${(x / 220) * 100}%`, top: `${(y / 152) * 100}%` };
  };
  const moved = low !== value || high !== value;
  return (
    <div {...rest} ref={root} className={`[:where(&)]:w-full [:where(&)]:max-w-60 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <p className="text-center font-medium">{label}</p>
      <div role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.max(min, Math.min(max, value))} aria-valuetext={words.read(write(value), words[state], range)} dir="ltr" className="@container relative mt-2 aspect-[220/152]">
        <svg viewBox="0 0 220 152" aria-hidden="true" fill="none" className="absolute inset-0 size-full overflow-visible">
          <path d={DIAL} stroke="var(--sr-lift)" strokeWidth="11" />
          {warn !== undefined && limits.includes(warn) && <path d={zone(warn, bad)} stroke="var(--sr-warn)" strokeOpacity="0.28" strokeWidth="11" />}
          {bad !== undefined && limits.includes(bad) && <path d={zone(bad)} stroke="var(--sr-bad)" strokeOpacity="0.34" strokeWidth="11" />}
          <path ref={hand} d={DIAL} pathLength={SCALE} strokeDasharray={`${to * SCALE} ${SCALE * 2}`} strokeWidth="11" className={`transition-colors duration-(--sr-dur-slow) ${TONE[state]}`} stroke="currentColor" />
          {limits.map((v) => {
            const [[a, b], [c, d]] = [spot(turn(v), R - 7), spot(turn(v), R + 7)];
            return <path key={v} d={`M${a} ${b}L${c} ${d}`} stroke="var(--sr-paper)" strokeWidth="2.5" />;
          })}
          <path ref={trail} d={OUTER} pathLength={SCALE} strokeDasharray={`0 ${from * SCALE} ${(end - from) * SCALE} ${SCALE * 2}`} stroke="var(--sr-ink-3)" strokeWidth="1.25" />
          {([[first, from], [last, end]] as const).map(([mark, at], i) => (
            <g key={i} ref={mark} transform={`rotate(${-OPEN + at * 2 * OPEN} ${X} ${Y})`}>
              <path d={`M${X} ${Y - R - 6.5}l-4 -7h8z`} fill="var(--sr-ink)" stroke="var(--sr-paper)" strokeWidth="1" />
            </g>
          ))}
        </svg>
        {limits.map((v) => <span key={v} aria-hidden="true" className="absolute -translate-1/2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2) tabular-nums" style={place(v, R + 21, 12)}>{write(v)}</span>)}
        {[min, max].map((v) => <span key={v} aria-hidden="true" className="absolute top-full -translate-1/2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums" style={{ left: place(v, R).left, marginTop: "-0.25rem" }}>{write(v)}</span>)}
        <span aria-hidden="true" className="absolute inset-x-0 flex -translate-y-1/2 flex-col items-center" style={{ top: `${((Y + 2) / 152) * 100}%` }}>
          <span className="text-[clamp(1.5rem,18cqw,3.5rem)] leading-none font-medium"><bdi>{write(value)}</bdi></span>
          <span className={`mt-2 flex items-center gap-1.5 ${state === "calm" ? "text-(--sr-ink-2)" : TONE[state]}`}>
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[state]} /></svg>
            {words[state]}
          </span>
        </span>
      </div>
      {/* Only a change of state is said aloud, not every measurement. */}
      <span role="status" className="sr-only">{state === "calm" ? "" : `${label}: ${words[state]}`}</span>
      <p className="mt-4 flex min-h-8 items-center justify-center text-(--sr-ink-2) tabular-nums">
        {moved && (
          <span className="relative">
            <bdi>{range}</bdi>
            {(!seen || onSeenChange) && (
              <button
                type="button"
                aria-label={words.reset}
                title={words.reset}
                onClick={() => {
                  setKept({ low: value, high: value });
                  onSeenChange?.({ low: value, high: value });
                }}
                className="absolute start-full top-1/2 ms-1 grid size-8 -translate-y-1/2 place-items-center rounded-(--sr-radius-control) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2"
              >
                <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8a5 5 0 105-5H4.5M6.5 1L4.4 3l2.1 2" /></svg>
              </button>
            )}
          </span>
        )}
      </p>
    </div>
  );
}
