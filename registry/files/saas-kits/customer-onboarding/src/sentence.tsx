import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { change, clockOf, closings, hour, LENGTHS, longDay, missingIn, openDays, OPENINGS, perWeek, WEEK, type Page, type Taken } from "./slots";
import { Button, Problem, useAct } from "./ui";

export interface SentenceProps {
  title: string;
  page: Page;
  onChange: (page: Page) => void;
  taken: readonly Taken[];
  now: string;
  /** Le bouton, et ce qu'il fait une fois la phrase complète. */
  go: string;
  onGo: () => Promise<unknown>;
  /** Ce qui n'a pas marché juste avant de revenir ici. */
  failed?: string;
  /** Un second bouton, plus discret. */
  other?: ReactNode;
  /** Ce qui va se passer, dit avant le geste. */
  children?: ReactNode;
}

/** La phrase qui fait la page. Tout ce qui est souligné se change, et l'aperçu suit à chaque lettre. */
export function Sentence({ title, page, onChange, taken, now, go, onGo, failed = "", other, children }: SentenceProps) {
  const form = useRef<HTMLFormElement>(null);
  const [asked, setAsked] = useState(false);
  const { busy, problem, act } = useAct();
  const lack = missingIn(page);
  const set = (next: Partial<Page>) => onChange(change(page, next));
  const first = openDays(page, taken, now, 1)[0]?.slots[0];
  // Le bouton n'est jamais gris : pressé trop tôt, il mène au mot qui manque.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAsked(true);
    if (lack) form.current?.querySelector<HTMLElement>(`[name="${lack.at}"]`)?.focus();
    else void act(onGo);
  };
  return (
    <form ref={form} onSubmit={submit} noValidate>
      <h1 data-start="" tabIndex={-1} className="text-(--sr-ink-2) outline-none">{title}</h1>
      <p className="mt-4 text-(length:--sr-text-xl)/[1.2] leading-[2.1] font-medium tracking-tight sm:mt-6 sm:text-[2.125rem] sm:leading-[1.95]">
        Ma page s’appelle <Fill name="name" label="Nom de la page" value={page.name} placeholder="Atelier Pignon" onChange={(name) => set({ name })} />. On y réserve <Fill name="service" label="Ce que l’on réserve" value={page.service} placeholder="une révision de vélo" onChange={(service) => set({ service })} /> en{" "}
        <Pick label="Durée d’un rendez-vous" value={page.minutes} options={LENGTHS} write={(minutes) => `${minutes} min`} onChange={(minutes) => set({ minutes })} />. J’ouvre le <Days value={page.days} onChange={(days) => set({ days })} /> à partir de{" "}
        <Pick label="Ouverture" value={page.from} options={OPENINGS} write={hourAt} onChange={(from) => set({ from })} /> et jusqu’à <Pick label="Fermeture" value={page.to} options={closings(page)} write={hourAt} onChange={(to) => set({ to })} />.
      </p>
      <p role="status" className="mt-6 text-(--sr-ink-2) sm:mt-8">{first ? `${perWeek(page)} créneaux par semaine. Le premier\u00a0: ${longDay(first)}, à ${hour(first)}.` : "Aucun créneau libre avec ces horaires."}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" look="main" aria-busy={busy}>{busy ? "Un instant…" : go}</Button>
        {other}
      </div>
      <Problem>{(asked && lack?.why) || problem || failed}</Problem>
      {children && <div className="mt-4 max-w-md text-(length:--sr-text-sm)/[1.45] text-pretty text-(--sr-ink-2)">{children}</div>}
    </form>
  );
}
const hourAt = (minute: number) => hour(`2027-01-04T${clockOf(minute)}`);

/** Un mot à changer dans la phrase : souligné, à la taille du texte. */
const WORD = "absolute inset-0 size-full appearance-none rounded-none border-0 border-b-2 border-(--sr-edge) bg-transparent p-0 leading-[1.3] outline-none hover:border-(--sr-ink-2) focus:border-(--sr-mark) pointer-coarse:text-[length:max(1rem,1em)]";
/** Le même texte, invisible, tient la place : le mot grandit lettre à lettre, et le point le suit. */
function Blank({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="relative inline-grid max-w-full grid-cols-[minmax(0,1fr)] align-baseline">
      <span aria-hidden="true" className="invisible overflow-clip border-b-2 leading-[1.3] whitespace-pre">{text}</span>
      {children}
    </span>
  );
}

function Fill({ name, label, value, placeholder, onChange }: { name: string; label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <Blank text={value || placeholder}>
      <input name={name} aria-label={label} dir={value ? "auto" : undefined} maxLength={60} autoComplete="off" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`placeholder:text-(--sr-ink-3) ${WORD}`} />
    </Blank>
  );
}
/** La liste du navigateur, à la taille de la phrase : elle s'ouvre bien partout, au doigt comme au clavier. */
function Pick({ label, value, options, write, onChange }: { label: string; value: number; options: readonly number[]; write: (value: number) => string; onChange: (value: number) => void }) {
  return (
    <Blank text={write(value)}>
      <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))} className={`cursor-pointer ${WORD}`}>
        {options.map((one) => <option key={one} value={one} className="bg-(--sr-card) text-(length:--sr-text-base)/[1.55] text-(--sr-ink)">{write(one)}</option>)}
      </select>
    </Blank>
  );
}
function Days({ value, onChange }: { value: readonly number[]; onChange: (days: number[]) => void }) {
  return (
    <span role="group" aria-label="Jours d’ouverture" className="mx-0.5 inline-flex gap-1 align-middle text-(length:--sr-text-base)/[1.55] leading-none tracking-normal">
      {WEEK.map(({ id, letter, name }) => (
        <label key={id} className="relative grid size-9 place-items-center rounded-(--sr-radius-control) bg-(--sr-card) text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) has-checked:bg-(--sr-mark) has-checked:text-(--sr-on-mark) has-focus-visible:outline-2">
          <input type="checkbox" name="days" aria-label={name} checked={value.includes(id)} onChange={(e) => onChange(WEEK.map((d) => d.id).filter((d) => (d === id ? e.target.checked : value.includes(d))))} className="absolute inset-0 cursor-pointer opacity-0" />
          <span aria-hidden="true">{letter}</span>
        </label>
      ))}
    </span>
  );
}
