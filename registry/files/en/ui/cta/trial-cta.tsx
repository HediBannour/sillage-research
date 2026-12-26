"use client";

import { useId, useState, useSyncExternalStore, type ComponentProps, type CSSProperties } from "react";
import { addDays, dayNow, dayWriter } from "@/lib/sillage/day";

export type TrialPeriod = "month" | "year";

export interface TrialCtaProps extends Omit<ComponentProps<"div">, "children"> {
  /** Price of one seat, per month and per year. */
  price: { month: number; year: number };
  /**
   * Free days. 0: no trial, and the button states the amount due.
   * @default 14
   */
  trialDays?: number;
  /**
   * Days before the end of the trial when you write to the person. 0: no reminder, and none is promised.
   * @default 3
   */
  reminder?: number;
  /** Seats at the start. */
  defaultSeats?: number;
  /**
   * Highest number of seats.
   * @default 50
   */
  maxSeats?: number;
  /** Starts the trial or the purchase, with what was chosen. */
  onStart: (choice: { seats: number; period: TrialPeriod; total: number }) => void;
  /**
   * Currency, ISO code.
   * @default "EUR"
   */
  currency?: string;
  /**
   * Language of numbers and dates.
   * @default "en-US"
   */
  locale?: string;
  /** Today, in the “2026-12-25” format. By default, the person's date. */
  today?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  period: "Billing period",
  month: "Monthly",
  year: "Yearly",
  seats: "Seats",
  fewer: "One seat fewer",
  more: "One seat more",
  start: "Start the trial",
  buy: "Pay",
  now: (sum: string) => `${sum} today`,
  today: "Today",
  open: "Everything is open, and you pay nothing.",
  remind: "We write to tell you the trial is ending.",
  after: (days: number) => `Day ${days}`,
  first: (sum: string, period: "month" | "year") => `First payment: ${sum}, then every ${period}.`,
  cancel: "Until then, you can stop in one click.",
};
const never = () => () => {};

/** A pricing button that states the amount due today, then the date and amount of what follows. */
export function TrialCta({ price, trialDays = 14, reminder = 3, defaultSeats = 1, maxSeats = 50, onStart, currency = "EUR", locale = "en-US", today, labels, className = "", ...rest }: TrialCtaProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [seats, setSeats] = useState(defaultSeats);
  const [period, setPeriod] = useState<TrialPeriod>("month");
  /** Which way the price just moved: it arrives from that side. */
  const [way, setWay] = useState(1);
  // The person's date is not the server's: it is written once the page is on their side.
  const own = useSyncExternalStore(never, () => dayNow(), () => null);
  const start = today ?? own;
  const total = seats * price[period];
  const money = (value: number) => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(value);
  const when = (days: number) => (start ? dayWriter(locale, { day: "numeric", month: "long" })(addDays(start, days)) : words.after(days));
  const count = (next: number) => {
    const to = Math.max(1, Math.min(maxSeats, next));
    setWay(to > seats ? 1 : -1);
    setSeats(to);
  };
  const steps = trialDays
    ? [
        { at: 0, title: words.today, text: words.open },
        ...(reminder > 0 && reminder < trialDays ? [{ at: trialDays - reminder, title: when(trialDays - reminder), text: words.remind }] : []),
        { at: trialDays, title: when(trialDays), text: `${words.first(money(total), period)} ${words.cancel}` },
      ]
    : [];
  const step = "grid size-11 place-items-center rounded-(--sr-radius-control) outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-lift) focus-visible:outline-2 aria-disabled:text-(--sr-ink-3) aria-disabled:hover:bg-transparent";
  return (
    <div {...rest} className={`[:where(&)]:w-full [:where(&)]:max-w-md text-(--sr-ink) ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{words.period}</legend>
          <div className="flex rounded-(--sr-radius-control) bg-(--sr-card) p-1">
            {(["month", "year"] as const).map((one) => (
              <label key={one} className="relative cursor-pointer rounded-[calc(var(--sr-radius-control)-2px)] px-3.5 py-2 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) has-checked:bg-(--sr-paper) has-checked:text-(--sr-ink) has-checked:shadow-[0_0_0_1px_var(--sr-rule-strong)] has-focus-visible:outline-2 has-focus-visible:outline-(--sr-mark)">
                <input
                  type="radio"
                  name={id}
                  value={one}
                  checked={period === one}
                  onChange={() => {
                    setWay(price[one] > price[period] ? 1 : -1);
                    setPeriod(one);
                  }}
                  className="absolute inset-0 cursor-pointer appearance-none opacity-0"
                />
                {words[one]}
              </label>
            ))}
          </div>
        </fieldset>
        <div role="group" aria-labelledby={`${id}-seats`}>
          <p id={`${id}-seats`} className="mb-1.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{words.seats}</p>
          <div className="flex items-center rounded-(--sr-radius-control) bg-(--sr-card)">
            <button type="button" aria-label={words.fewer} aria-disabled={seats <= 1} onClick={() => count(seats - 1)} className={step}><svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8h9" /></svg></button>
            <output className="w-8 text-center font-medium tabular-nums">{seats}</output>
            <button type="button" aria-label={words.more} aria-disabled={seats >= maxSeats} onClick={() => count(seats + 1)} className={step}><svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9" /></svg></button>
          </div>
        </div>
      </div>
      <div className="group/trial mt-6">
        <button type="button" onClick={() => onStart({ seats, period, total })} aria-describedby={steps.length ? `${id}-steps` : undefined} className="flex min-h-14 w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-(--sr-radius-panel) bg-(--sr-mark) px-6 py-3 text-start font-medium text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 transition-[background-color,scale] duration-(--sr-dur-tap) hover:bg-(--sr-mark-hover) focus-visible:outline-2 active:scale-[0.99] forced-colors:border">
          <span>{trialDays ? words.start : words.buy}</span>
          <span className="overflow-hidden tabular-nums">
            <span key={trialDays ? 0 : total} className="block [transition:translate_var(--sr-dur-base)_var(--sr-ease-enter),opacity_var(--sr-dur-base)] starting:translate-y-(--from) starting:opacity-0" style={{ "--from": `calc(${way * 80}% * var(--sr-travel))` } as CSSProperties}><bdi>{words.now(money(trialDays ? 0 : total))}</bdi></span>
          </span>
        </button>
        {steps.length > 0 && (
          <ol id={`${id}-steps`} className="mt-6">
            {steps.map(({ at, title, text }, i) => (
              <li key={at} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0">
                {/* On button hover, the line runs down from one date to the next: you see what you are signing. */}
                {i < steps.length - 1 && (
                  <span aria-hidden="true" className="absolute start-[0.5625rem] top-4 -bottom-1 w-0.5 bg-(--sr-rule-strong)">
                    <span className="block size-full origin-top scale-y-0 bg-(--sr-mark) transition-[scale] duration-(--sr-dur-slow) ease-(--sr-ease-move) group-has-[button:hover]/trial:scale-y-100 group-has-[button:focus-visible]/trial:scale-y-100" style={{ transitionDelay: `calc(${i} * var(--sr-dur-slow))` }} />
                  </span>
                )}
                <span aria-hidden="true" className={`relative mx-auto mt-1 size-3 rounded-full border-2 transition-[background-color,border-color] duration-(--sr-dur-base) group-has-[button:hover]/trial:border-(--sr-mark) group-has-[button:hover]/trial:bg-(--sr-mark) group-has-[button:focus-visible]/trial:border-(--sr-mark) group-has-[button:focus-visible]/trial:bg-(--sr-mark) ${i === 0 ? "border-(--sr-mark) bg-(--sr-mark)" : "border-(--sr-edge) bg-(--sr-paper)"}`} style={{ transitionDelay: `calc(${i} * var(--sr-dur-slow))` }} />
                <p className="text-(length:--sr-text-sm)/[1.45]">
                  <span className="block font-medium"><bdi>{title}</bdi></span>
                  <span className="text-(--sr-ink-2)">{text}</span>
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
