"use client";

import { useId, useState, useSyncExternalStore, type ComponentProps, type CSSProperties } from "react";
import { addDays, dayNow, dayWriter } from "@/lib/sillage/day";

export type TrialPeriod = "month" | "year";

export interface TrialCtaProps extends Omit<ComponentProps<"div">, "children"> {
  /** Prix d'une place, par mois et par an. */
  price: { month: number; year: number };
  /**
   * Jours gratuits. 0 : pas d'essai, et le bouton annonce la somme due.
   * @default 14
   */
  trialDays?: number;
  /**
   * Jours avant la fin de l'essai où vous écrivez à la personne. 0 : pas de rappel, et aucun n'est promis.
   * @default 3
   */
  reminder?: number;
  /** Places au départ. */
  defaultSeats?: number;
  /**
   * Nombre de places le plus grand.
   * @default 50
   */
  maxSeats?: number;
  /** Lance l'essai ou l'achat, avec ce qui a été choisi. */
  onStart: (choice: { seats: number; period: TrialPeriod; total: number }) => void;
  /**
   * Monnaie, code ISO.
   * @default "EUR"
   */
  currency?: string;
  /**
   * Langue des nombres et des dates.
   * @default "fr-FR"
   */
  locale?: string;
  /** Aujourd'hui, au format « 2026-12-25 ». Par défaut, la date de la personne. */
  today?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  period: "Rythme de paiement",
  month: "Par mois",
  year: "Par an",
  seats: "Places",
  fewer: "Une place de moins",
  more: "Une place de plus",
  start: "Commencer l’essai",
  buy: "Payer",
  now: (sum: string) => `${sum} aujourd’hui`,
  today: "Aujourd’hui",
  open: "Tout est ouvert, sans rien payer.",
  remind: "On vous écrit que l’essai se termine.",
  after: (days: number) => `Jour ${days}`,
  first: (sum: string, period: TrialPeriod) => `Premier paiement\u00a0: ${sum}, puis chaque ${period === "month" ? "mois" : "année"}.`,
  cancel: "D’ici là, vous arrêtez en un clic.",
};
const never = () => () => {};

/** Un bouton de prix qui dit la somme due aujourd'hui, puis la date et le montant de la suite. */
export function TrialCta({ price, trialDays = 14, reminder = 3, defaultSeats = 1, maxSeats = 50, onStart, currency = "EUR", locale = "fr-FR", today, labels, className = "", ...rest }: TrialCtaProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [seats, setSeats] = useState(defaultSeats);
  const [period, setPeriod] = useState<TrialPeriod>("month");
  /** Vers où le prix vient de bouger : il arrive de ce côté. */
  const [way, setWay] = useState(1);
  // La date de la personne n'est pas celle du serveur : elle s'écrit une fois la page chez elle.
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
                {/* Au survol du bouton, le trait descend d'une date à l'autre : on voit ce que l'on signe. */}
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
