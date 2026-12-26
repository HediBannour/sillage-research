"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";
import { addDays, addMonths, dayNow, daysBetween, dayWriter, monthOf, readDay, readSpan, weekOf, weekStart } from "@/lib/sillage/day";
import { composing } from "@/lib/sillage/keys";

export interface CalendarPreset {
  /** “Last 7 days”. */
  label: string;
  value: string;
  end?: string;
}

export interface CalendarPickerProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** What is being asked, visible. */
  label: string;
  /** The chosen day, “2026-12-22”, or the first of a period. */
  value: string | null;
  /** The last day. When given, even `null`, it makes the person choose a period. */
  end?: string | null;
  /** Called with the chosen day. The second argument is the end, when choosing a period. */
  onChange: (value: string | null, end: string | null) => void;
  /** First day allowed. */
  min?: string;
  /** Last day allowed. */
  max?: string;
  /** Why a day cannot be taken: “Closed”. `null`: it can. A period does not cross it. */
  off?: (day: string) => string | null;
  /** Written under the number: a price, a number of seats. */
  note?: (day: string) => string | null;
  /** Ready-made periods or days. */
  presets?: readonly CalendarPreset[];
  /** The calendar stays on screen, without a field. */
  inline?: boolean;
  /** Open at the start. */
  defaultOpen?: boolean;
  /** The calendar stays in its parent, instead of going above everything. */
  contained?: boolean;
  /** Identifier of the field. */
  id?: string;
  /** Name in a form. Sends “2026-12-22”, or “2026-12-22/2026-12-28” for a period. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /**
   * Language of the months, of the words understood and of the first day of the week.
   * @default "en-US"
   */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  placeholder: "“March 12”, “Monday”…",
  placeholderRange: "“March 12 to 18”…",
  open: "Open the calendar",
  previous: "Previous month",
  next: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  months: "Choose a month",
  today: "today",
  early: (day: string) => `Not before ${day}.`,
  late: (day: string) => `Not after ${day}.`,
  last: "Now choose the last day.",
  days: (count: number) => (count > 1 ? `${count} days` : "1 day"),
  across: (day: string, why: string) => `${day} is in the way: ${why}`,
  unread: (text: string) => `“${text}” is not a day I understand.`,
};

/** Past midnight, “today” changes cell, even in a page left open. */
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

/** A date typed the way you say it, or taken in a calendar whose weeks scroll instead of being replaced. */
export function CalendarPicker({ label, value, end, onChange, min, max, off, note, presets, inline = false, defaultOpen = false, contained = false, id, name, required = false, disabled = false, locale = "en-US", labels, className = "", ref, ...rest }: CalendarPickerProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const frame = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  // The server does not know what day it is where the person is: the page says it when it displays.
  const now = useSyncExternalStore(atMidnight, () => dayNow(), () => "");
  const range = end !== undefined;
  const last = end ?? null;
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<string | null>(null);
  const [fault, setFault] = useState("");
  /** The day designated, with the keyboard or by what is typed. It decides the month shown. */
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
  /** What prevents a period: one of its days is taken. */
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
    if (why) return setSaid(`${long(day)}: ${why}`);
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
  /** Takes what was typed. What is not understood stays in the field, and the field says so. */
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

  // The weeks form a single ribbon. Changing month scrolls it: the days common to both months stay the same, and move.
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
                            setSaid(why ? `${long(day)}: ${why}` : picking ? words.last : "");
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
            // The calendar goes to the day being written.
            const day = read(text);
            setSpot(day ? day[0] : null);
            const why = day && crossed(day[0], day[1] ?? day[0]);
            setSaid(day ? `${long(day[0])}${day[1] ? ` – ${long(day[1])}` : ""}${why ? `: ${why}` : ""}` : "");
          }}
          onClick={(e) => {
            // With a finger, opening the calendar on top of the on-screen keyboard would leave no room for anything.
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
