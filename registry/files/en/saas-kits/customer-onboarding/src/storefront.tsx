import { useEffect, useRef, useState, type FormEvent } from "react";
import { hour, longDay, openDays, shortDay, type Page, type Taken } from "./slots";
import { Button, FOCUS, Problem, useAct } from "./ui";

export interface StorefrontProps {
  page: Page;
  /** The bookings and the calendar. Add each slot taken to it. */
  taken: readonly Taken[];
  /** The time at the workshop: a past slot is no longer offered. */
  now: string;
  /** Takes the slot. Without this function, the page can be looked at but does not respond. */
  onBook?: (start: string, name: string) => Promise<unknown>;
}

/** What customers see. The same piece serves as preview and as public page: one cannot lie about the other. */
export function Storefront({ page, taken, now, onBook }: StorefrontProps) {
  const days = openDays(page, taken, now);
  const [picked, setPicked] = useState("");
  const [slot, setSlot] = useState<string | null>(null);
  const [booked, setBooked] = useState<{ start: string; name: string } | null>(null);
  const root = useRef<HTMLElement>(null);
  const shown = days.find((d) => d.day === picked) ?? days[0];
  // The chosen slot may have gone, taken by someone else or removed by new hours.
  const held = slot && days.some((d) => d.slots.includes(slot)) ? slot : null;
  const step = booked ? "booked" : held ? "name" : "slot";
  const before = useRef(step);
  useEffect(() => {
    if (before.current === step) return;
    before.current = step;
    // Each step replaces the previous one: focus goes there, to the first name to write or to the good news.
    root.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
  }, [step]);
  return (
    <section ref={root} data-mode="light" aria-label="The booking page" className="rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-paper) p-6 text-(--sr-ink) sm:p-8">
      <h2 className={`text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight wrap-anywhere ${page.name.trim() ? "" : "text-(--sr-ink-3)"}`}><bdi>{page.name.trim() || "Your name here"}</bdi></h2>
      <p className="mt-1 text-(--sr-ink-2) first-letter:uppercase"><bdi>{page.service.trim() || "What people book"}</bdi>, {page.minutes} min</p>
      {booked ? (
        <div className="mt-8">
          <p data-first="" tabIndex={-1} className="text-(length:--sr-text-lg)/[1.4] font-medium outline-none">It’s booked, <bdi>{booked.name}</bdi>.</p>
          <p className="mt-1 text-(--sr-ink-2) first-letter:uppercase">{longDay(booked.start)} at {hour(booked.start)}.</p>
          <Button className="mt-5" onClick={() => { setBooked(null); setSlot(null); }}>Book something else</Button>
        </div>
      ) : held && onBook ? (
        <Naming key={held} start={held} onBack={() => setSlot(null)} onBook={async (name) => { await onBook(held, name); setBooked({ start: held, name }); }} />
      ) : shown ? (
        <>
          <div role="group" aria-label="Day" className="mt-8 grid grid-cols-5 gap-1.5">
            {days.map(({ day }) => (
              <button key={day} type="button" aria-pressed={day === shown.day} aria-label={longDay(day)} onClick={() => setPicked(day)} className={`min-h-11 rounded-(--sr-radius-control) px-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) aria-pressed:bg-(--sr-lift) aria-pressed:font-medium aria-pressed:text-(--sr-ink) ${FOCUS}`}>{shortDay(day)}</button>
            ))}
          </div>
          <ul aria-label={`Free times, ${longDay(shown.day)}`} className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-1.5">
            {shown.slots.map((start, i) => (
              <li key={start}>
                <button type="button" data-first={i === 0 ? "" : undefined} onClick={() => setSlot(start)} className={`min-h-11 w-full rounded-(--sr-radius-control) border border-(--sr-edge) text-(length:--sr-text-sm)/[1.45] tabular-nums transition-colors duration-(--sr-dur-quick) hover:border-(--sr-mark) hover:bg-(--sr-mark) hover:text-(--sr-on-mark) ${FOCUS}`}>{hour(start)}</button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-8 text-(--sr-ink-2)">No free slot for now.</p>
      )}
    </section>
  );
}

/** A single question: the first name. On your public page, also ask for a way to reach the person. */
function Naming({ start, onBack, onBook }: { start: string; onBack: () => void; onBook: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const { busy, problem, act } = useAct();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void act(() => (name.trim() ? onBook(name.trim()) : Promise.reject(new Error("Your first name is missing."))));
  };
  return (
    <form onSubmit={submit} className="mt-8">
      <p className="font-medium first-letter:uppercase">{longDay(start)} at {hour(start)}</p>
      <label className="mt-5 block text-(length:--sr-text-sm)/[1.45]">
        Your first name <input data-first="" dir={name ? "auto" : undefined} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} className={`mt-2 block h-11 w-full rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 pointer-coarse:text-(length:--sr-text-base)/[1.55] ${FOCUS}`} />
      </label>
      <Problem>{problem}</Problem>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button type="submit" look="main" aria-busy={busy}>{busy ? "One moment…" : "Reserve"}</Button>
        <Button look="quiet" onClick={onBack}>Change the time</Button>
      </div>
    </form>
  );
}
