"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";
import { addDays, addMonths, dayNow, daysBetween, dayWriter, monthOf, readDay, readSpan, weekOf, weekStart } from "@/lib/sillage/day";
import { composing } from "@/lib/sillage/keys";

export interface CalendarPreset {
  /** « 7 derniers jours ». */
  label: string;
  value: string;
  end?: string;
}

export interface CalendarPickerProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** Ce que l'on demande, visible. */
  label: string;
  /** Le jour choisi, « 2026-12-22 », ou le premier d'une période. */
  value: string | null;
  /** Le dernier jour. Donné, même `null`, il fait choisir une période. */
  end?: string | null;
  /** Appelé avec le jour choisi. Le second argument est la fin, quand on choisit une période. */
  onChange: (value: string | null, end: string | null) => void;
  /** Premier jour permis. */
  min?: string;
  /** Dernier jour permis. */
  max?: string;
  /** Pourquoi un jour ne se prend pas : « Fermé ». `null` : il se prend. Une période ne le traverse pas. */
  off?: (day: string) => string | null;
  /** Écrit sous le numéro : un prix, un nombre de places. */
  note?: (day: string) => string | null;
  /** Des périodes ou des jours tout prêts. */
  presets?: readonly CalendarPreset[];
  /** Le calendrier reste à l'écran, sans champ. */
  inline?: boolean;
  /** Ouvert au départ. */
  defaultOpen?: boolean;
  /** Le calendrier reste dans son parent, au lieu de passer au-dessus de tout. */
  contained?: boolean;
  /** Identifiant du champ. */
  id?: string;
  /** Nom dans un formulaire. Part « 2026-12-22 », ou « 2026-12-22/2026-12-28 » pour une période. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /**
   * Langue des mois, des mots compris et du premier jour de la semaine.
   * @default "fr-FR"
   */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  placeholder: "«\u00a012 mars\u00a0», «\u00a0lundi\u00a0»…",
  placeholderRange: "«\u00a012 au 18 mars\u00a0»…",
  open: "Ouvrir le calendrier",
  previous: "Mois précédent",
  next: "Mois suivant",
  previousYear: "Année précédente",
  nextYear: "Année suivante",
  months: "Choisir un mois",
  today: "aujourd’hui",
  early: (day: string) => `Pas avant le ${day}.`,
  late: (day: string) => `Pas après le ${day}.`,
  last: "Choisissez le dernier jour.",
  days: (count: number) => (count > 1 ? `${count} jours` : "1 jour"),
  across: (day: string, why: string) => `Le ${day} coupe cette période\u00a0: ${why}`,
  unread: (text: string) => `«\u00a0${text}\u00a0» n’est pas un jour que je comprends.`,
};

/** Minuit passé, « aujourd'hui » change de case, même dans une page restée ouverte. */
function atMidnight(notify: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => {
    const now = new Date();
    timer = setTimeout(() => {
      notify();
      wait();
    }, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime() + 50);
  };
  wait();
  return () => clearTimeout(timer);
}
const ROWS = 6;
const QUIET = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent pointer-coarse:size-11";

/** Une date se tape comme on la dit, ou se prend dans un calendrier dont les semaines défilent au lieu d'être remplacées. */
export function CalendarPicker({ label, value, end, onChange, min, max, off, note, presets, inline = false, defaultOpen = false, contained = false, id, name, required = false, disabled = false, locale = "fr-FR", labels, className = "", ref, ...rest }: CalendarPickerProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const frame = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  // Le serveur ne sait pas quel jour il est chez la personne : la page le dit en s'affichant.
  const now = useSyncExternalStore(atMidnight, () => dayNow(), () => "");
  const range = end !== undefined;
  const last = end ?? null;
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<string | null>(null);
  const [fault, setFault] = useState("");
  /** Le jour désigné, au clavier ou par ce que l'on tape. Il décide du mois montré. */
  const [spot, setSpot] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [pane, setPane] = useState<"days" | "months">("days");

  const start = weekStart(locale);
  const held = (day: string) => (min && day < min ? min : max && day > max ? max : day);
  const cursor = spot ?? value ?? held(now || max || min || "2026-01-01");
  const month = monthOf(cursor);
  const long = dayWriter(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const plain = dayWriter(locale, { day: "numeric", month: "long", year: "numeric" });
  const brief = dayWriter(locale, { day: "numeric", month: "long" });
  const title = dayWriter(locale, { month: "long", year: "numeric" });
  const single = dayWriter(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" });

  const whyNot = (day: string) => (min && day < min ? words.early(plain(min)) : max && day > max ? words.late(plain(max)) : (off?.(day) ?? null));
  /** Ce qui empêche une période : un de ses jours est pris. */
  const crossed = (from: string, to: string) => {
    for (let day = from, i = 0; day <= to && i < 800; day = addDays(day, 1), i++) {
      const why = whyNot(day);
      if (why) return day === from || day === to ? why : words.across(brief(day), why);
    }
    return null;
  };
  const picking = range && value !== null && last === null;
  const toward = picking ? (over ?? spot) : null;
  const [from, to] = !value ? [null, null] : toward ? (toward < value ? [toward, value] : [value, toward]) : [value, last ?? value];

  const close = (reason?: "outside" | "escape") => {
    const inside = panel.current?.contains(document.activeElement);
    setOpen(false);
    setPane("days");
    setOver(null);
    setSaid("");
    setSpot(null);
    if (inside && reason !== "outside") field.current?.focus();
  };
  useFloat(frame, panel, open && !inline);
  useDismiss(root, open && !inline, close);
  const toDay = (day: string) => requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus({ preventScroll: true }));

  const choose = (day: string) => {
    setSpot(day);
    const why = picking && value ? crossed(day < value ? day : value, day < value ? value : day) : whyNot(day);
    if (why) return setSaid(`${long(day)}\u00a0: ${why}`);
    setDraft(null);
    setFault("");
    if (range && !picking) {
      onChange(day, null);
      return setSaid(words.last);
    }
    const [a, b] = picking && value ? (day < value ? [day, value] : [value, day]) : [day, null];
    onChange(a, b);
    if (!inline) return close();
    setSaid(b ? words.days(daysBetween(a, b) + 1) : "");
  };
  const reading = { now, locale, min, max };
  const read = (text: string): [string, string | null] | null => {
    if (range) return readSpan(text, reading);
    const day = readDay(text, reading);
    return day ? [day, null] : null;
  };
  /** Prend ce qui a été tapé. Ce qui n'est pas compris reste dans le champ, et le champ le dit. */
  const take = (text: string): boolean => {
    if (!text.trim()) {
      if (value) onChange(null, null);
      setDraft(null);
      setFault("");
      return true;
    }
    const day = read(text);
    const why = day ? crossed(day[0], day[1] ?? day[0]) : words.unread(text.trim());
    if (!day || why) {
      setFault(why ?? "");
      return false;
    }
    onChange(day[0], day[1]);
    setDraft(null);
    setFault("");
    setSpot(day[0]);
    return true;
  };
  useEffect(() => field.current?.setCustomValidity(fault), [fault]);

  const written = !value ? "" : !range ? single(value) : last ? `${value.slice(0, 4) === last.slice(0, 4) ? brief(value) : plain(value)} – ${plain(last)}` : `${plain(value)} –`;
  const typing = (event: KeyboardEvent<HTMLInputElement>) => {
    if (composing(event)) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      toDay(cursor);
    } else if (event.key === "Enter" && draft !== null) {
      event.preventDefault();
      if (take(draft)) setOpen(false);
    }
  };
  const move = (day: string) => {
    const next = held(day);
    setSpot(next);
    setSaid(whyNot(next) ?? "");
    toDay(next);
  };
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    const way = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const step = { ArrowLeft: -way, ArrowRight: way, ArrowUp: -7, ArrowDown: 7 }[event.key];
    const page = { PageUp: -1, PageDown: 1 }[event.key];
    const next = step ? addDays(cursor, step) : page ? addMonths(cursor, page * (event.shiftKey ? 12 : 1)) : event.key === "Home" ? weekOf(cursor, start) : event.key === "End" ? addDays(weekOf(cursor, start), 6) : null;
    if (!next) return;
    event.preventDefault();
    move(next);
  };

  // Les semaines forment un seul ruban. Changer de mois le fait défiler : les jours communs aux deux mois restent les mêmes, et bougent.
  const first = weekOf(month, start);
  const [tape, setTape] = useState({ base: first, first, low: first, high: first });
  if (tape.first !== first) {
    const [low, high] = [first < tape.low ? first : tape.low, first > tape.high ? first : tape.high];
    const far = daysBetween(low, high) > 7 * 26;
    setTape(far ? { base: first, first, low: first, high: first } : { base: tape.base, first, low, high });
  }
  const rank = (week: string) => daysBetween(tape.base, week) / 7;
  const weeks = Array.from({ length: ROWS + daysBetween(tape.low, tape.high) / 7 }, (_, i) => addDays(tape.low, i * 7));
  const weekday = { short: dayWriter(locale, { weekday: "short" }), long: dayWriter(locale, { weekday: "long" }) };
  const monthName = { short: dayWriter(locale, { month: "short" }), long: dayWriter(locale, { month: "long" }) };

  const shift = (by: number) => {
    setSaid("");
    setSpot(held(addMonths(cursor, pane === "months" ? by * 12 : by)));
  };
  const edge = (by: number) => {
    const far = addMonths(month, pane === "months" ? by * 12 : by);
    if (pane === "months") return by < 0 ? Boolean(min && far.slice(0, 4) < min.slice(0, 4)) : Boolean(max && far.slice(0, 4) > max.slice(0, 4));
    return by < 0 ? Boolean(min && far < monthOf(min)) : Boolean(max && far > max);
  };

  const calendar = (
    <div className="p-3" style={{ ["--cell" as string]: note ? "3rem" : "2.5rem" }}>
      <div className="flex items-center gap-1 pb-2">
        <button type="button" onClick={() => { setPane(pane === "days" ? "months" : "days"); }} aria-expanded={pane === "months"} aria-label={`${title(month)}, ${words.months}`} className="me-auto min-h-9 cursor-pointer rounded-(--sr-radius-control) px-2.5 font-medium outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:min-h-11">
          <span className="inline-block first-letter:uppercase">{pane === "months" ? month.slice(0, 4) : title(month)}</span>
        </button>
        {([-1, 1] as const).map((by) => (
          <button key={by} type="button" disabled={disabled || edge(by)} aria-label={by < 0 ? (pane === "months" ? words.previousYear : words.previous) : pane === "months" ? words.nextYear : words.next} onClick={() => shift(by)} className={QUIET}>
            <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={by < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} /></svg>
          </button>
        ))}
      </div>
      {pane === "months" ? (
        <div className="grid h-[calc(var(--cell)*6+1.75rem)] grid-cols-3 gap-1">
          {Array.from({ length: 12 }, (_, i) => `${month.slice(0, 5)}${String(i + 1).padStart(2, "0")}-01`).map((m) => {
            const on = m === month;
            return (
              <button
                key={m}
                type="button"
                autoFocus={on}
                aria-pressed={on}
                aria-label={title(m)}
                disabled={Boolean((min && addMonths(m, 1) <= min) || (max && m > max))}
                onClick={() => {
                  setPane("days");
                  move(addMonths(cursor, Number(m.slice(5, 7)) - Number(month.slice(5, 7))));
                }}
                className="cursor-pointer rounded-(--sr-radius-control) outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 disabled:cursor-default disabled:text-(--sr-ink-3) disabled:opacity-50 aria-pressed:bg-(--sr-mark) aria-pressed:text-(--sr-on-mark) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
              >
                {monthName.short(m)}
              </button>
            );
          })}
        </div>
      ) : (
        <div ref={grid} role="grid" aria-label={title(month)} onKeyDown={keys} onPointerLeave={() => setOver(null)}>
          <div role="row" className="grid h-7 grid-cols-7 text-center text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
            {Array.from({ length: 7 }, (_, i) => addDays(first, i)).map((day) => <span key={weekday.long(day)} role="columnheader" aria-label={weekday.long(day)}><bdi>{weekday.short(day)}</bdi></span>)}
          </div>
          <div className="relative h-[calc(var(--cell)*6)] overflow-clip">
            <div
              key={tape.base}
              className="absolute inset-0 transition-[translate,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-enter) motion-reduce:transition-none starting:opacity-0"
              style={{ translate: `0 calc(${-rank(first)} * var(--cell))` }}
              onTransitionEnd={(e) => e.target === e.currentTarget && e.propertyName === "translate" && setTape({ ...tape, low: first, high: first })}
            >
              {weeks.map((week) => {
                const out = week < first || daysBetween(first, week) >= ROWS * 7;
                return (
                  <div key={week} role="row" inert={out} aria-hidden={out || undefined} className="absolute inset-x-0 grid h-(--cell) grid-cols-7" style={{ top: `calc(${rank(week)} * var(--cell))` }}>
                    {Array.from({ length: 7 }, (_, i) => addDays(week, i)).map((day) => {
                      const why = whyNot(day);
                      const mine = day.slice(0, 7) === month.slice(0, 7);
                      const picked = day === from || day === to;
                      const inside = from !== null && to !== null && day > from && day < to;
                      const joined = from !== to && (inside || picked);
                      const date = Number(day.slice(8));
                      const price = why ? null : note?.(day);
                      const under = price ?? (!mine && date === 1 ? monthName.short(day) : null);
                      return (
                        <button
                          key={day}
                          type="button"
                          role="gridcell"
                          data-day={day}
                          tabIndex={day === cursor ? 0 : -1}
                          disabled={disabled}
                          aria-selected={picked || inside}
                          aria-disabled={why ? true : undefined}
                          aria-current={day === now ? "date" : undefined}
                          aria-label={[long(day), day === now && words.today, price, why].filter(Boolean).join(", ")}
                          onClick={() => choose(day)}
                          onPointerEnter={(e: PointerEvent) => {
                            if (e.pointerType !== "mouse") return;
                            setOver(day);
                            setSaid(why ? `${long(day)}\u00a0: ${why}` : picking ? words.last : "");
                          }}
                          className="group/day relative grid cursor-pointer place-items-center text-center outline-none aria-disabled:cursor-not-allowed"
                        >
                          {joined && <span aria-hidden="true" className={`absolute inset-y-0.5 bg-(--sr-mark-wash) forced-colors:bg-[Highlight] ${day === from ? "start-1/2" : "start-0 group-first/day:rounded-s-(--sr-radius-control)"} ${day === to ? "end-1/2" : "end-0 group-last/day:rounded-e-(--sr-radius-control)"}`} />}
                          <span className={`relative grid h-[calc(var(--cell)-0.25rem)] w-full max-w-10 place-content-center rounded-(--sr-radius-control) leading-tight tabular-nums outline-(--sr-mark) -outline-offset-2 transition-[background-color,color] duration-(--sr-dur-tap) group-focus-visible/day:outline-2 ${picked ? "bg-(--sr-mark) font-medium text-(--sr-on-mark) forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : `${why ? "text-(--sr-ink-3) line-through decoration-(--sr-edge)" : mine ? "text-(--sr-ink)" : "text-(--sr-ink-3)"} ${why ? "" : "group-hover/day:bg-(--sr-lift)"} ${draft && day === spot ? "border border-dashed border-(--sr-mark)" : ""}`}`}>
                            {date}
                            {under && <span className={`block text-[0.6875rem] ${picked ? "text-(--sr-on-mark)" : "text-(--sr-ink-2)"}`}><bdi>{under}</bdi></span>}
                            {day === now && <span aria-hidden="true" className={`absolute inset-x-0 mx-auto size-1 rounded-full ${under ? "top-0.5" : "bottom-1"} ${picked ? "bg-(--sr-on-mark)" : "bg-(--sr-mark)"}`} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {presets && presets.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 border-t border-(--sr-rule) pt-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={disabled}
              aria-pressed={p.value === value && (p.end ?? null) === last}
              onClick={() => {
                onChange(p.value, p.end ?? null);
                setDraft(null);
                setFault("");
                setSpot(p.end ?? p.value);
                if (!inline) close();
              }}
              className="min-h-8 cursor-pointer rounded-(--sr-radius-control) px-2.5 text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 aria-pressed:bg-(--sr-lift) aria-pressed:text-(--sr-ink) pointer-coarse:min-h-11"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      <p role="status" className="min-h-5 px-2.5 pt-1.5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) first-letter:uppercase"><bdi>{said || (picking ? words.last : from && to && from !== to ? words.days(daysBetween(from, to) + 1) : "")}</bdi></p>
    </div>
  );

  const sent = name && <input type="hidden" name={name} disabled={disabled} value={range ? (value && last ? `${value}/${last}` : "") : (value ?? "")} />;
  if (inline) {
    return (
      <div {...rest} ref={root} role="group" aria-label={label} className={`[:where(&)]:w-80 [:where(&)]:max-w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${disabled ? "opacity-50" : ""} ${className}`}>
        {calendar}
        {sent}
      </div>
    );
  }
  return (
    <div {...rest} ref={root} className={`[:where(&)]:relative [:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${disabled ? "opacity-50" : ""} ${className}`}>
      <label htmlFor={id ?? own} className="mb-2 block font-medium">{label}</label>
      <div ref={frame} className={`flex h-11 items-center rounded-(--sr-radius-control) border bg-(--sr-card) pe-1 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--sr-mark) ${fault ? "border-(--sr-bad)" : "border-(--sr-edge)"}`}>
        <input
          ref={field}
          id={id ?? own}
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? `${own}-panel` : undefined}
          aria-invalid={fault ? true : undefined}
          aria-describedby={`${own}-fault`}
          autoComplete="off"
          spellCheck={false}
          required={required}
          disabled={disabled}
          placeholder={range ? words.placeholderRange : words.placeholder}
          value={draft ?? written}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            setFault("");
            setOpen(true);
            // Le calendrier va au jour que l'on est en train d'écrire.
            const day = read(text);
            setSpot(day ? day[0] : null);
            const why = day && crossed(day[0], day[1] ?? day[0]);
            setSaid(day ? `${long(day[0])}${day[1] ? ` – ${long(day[1])}` : ""}${why ? `\u00a0: ${why}` : ""}` : "");
          }}
          onClick={(e) => {
            // Au doigt, ouvrir le calendrier par-dessus le clavier de l'écran ne laisserait plus de place à rien.
            if (matchMedia("(pointer: fine)").matches && document.activeElement === e.currentTarget) setOpen(true);
          }}
          onKeyDown={typing}
          onBlur={() => draft !== null && take(draft)}
          className="h-full min-w-0 flex-1 bg-transparent ps-3 outline-none placeholder:text-(--sr-ink-3) pointer-coarse:text-(length:--sr-text-base)/[1.55]"
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={words.open}
          aria-expanded={open}
          onClick={() => {
            if (open) return close();
            setOpen(true);
            toDay(cursor);
          }}
          className={QUIET}
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 6.5h11M5 1.8v2.4M11 1.8v2.4M3.7 3h8.6c.7 0 1.2.5 1.2 1.2v8.1c0 .7-.5 1.2-1.2 1.2H3.7c-.7 0-1.2-.5-1.2-1.2V4.2C2.5 3.5 3 3 3.7 3Z" /></svg>
        </button>
      </div>
      <p id={`${own}-fault`} aria-live="polite" className="mt-1.5 min-h-5 text-(length:--sr-text-xs)/[1.4] text-(--sr-bad)">{fault}</p>
      {open && (
        <div ref={panel} id={`${own}-panel`} role="dialog" aria-label={label} popover={contained ? undefined : "manual"} className={`${contained ? "absolute start-0 top-[calc(100%-1rem)] z-30" : "fixed inset-auto m-0"} w-80 max-w-[calc(100vw-1rem)] rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) shadow-(--sr-float)`}>
          {calendar}
        </div>
      )}
      {sent}
    </div>
  );
}
