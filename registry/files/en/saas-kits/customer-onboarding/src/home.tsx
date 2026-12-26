import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/sillage/interactions/empty-state";
import { SetupChecklist } from "@/components/sillage/interactions/setup-checklist";
import { UndoBar } from "@/components/sillage/interactions/undo-bar";
import { keepFocus } from "@/lib/sillage/keep-focus";
import type { Booking, Fact, Host, Site } from "./host";
import { hour, longDay } from "./slots";
import { Button, Problem, useAct } from "./ui";

export interface HomeProps {
  site: Site;
  host: Host;
  /** Applies what the server has just accepted. */
  onSite: (next: (site: Site) => Site) => void;
  onEdit: () => void;
  /** Leads to the page, to make a first booking there like a customer. */
  onTry: () => void;
  onCancel: (booking: Booking) => Promise<void>;
}

/** The button pressed has gone with what it removed: reading resumes at the title of the bookings. */
const settle = () => keepFocus(() => document.getElementById("bookings"));

/** The page is online: its address, what is left to do, and who is coming. */
export function Home({ site, host, onSite, onEdit, onTry, onCancel }: HomeProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { busy, problem, act } = useAct();
  const has = (fact: Fact) => site.facts.includes(fact);
  const mark = async (fact: Fact, on = true) => {
    await host.mark(fact, on);
    onSite((now) => ({ ...now, facts: [...now.facts.filter((f) => f !== fact), ...(on ? [fact] : [])] }));
  };
  const address = `${site.domain}/${site.address}`;
  const share = () =>
    act(async () => {
      try {
        await navigator.clipboard.writeText(`https://${address}`);
      } catch {
        throw new Error("The copy did not work. Select the address by hand.");
      }
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
      if (!has("shared")) await mark("shared");
    });
  const link = () =>
    act(async () => {
      const busy = await host.linkCalendar();
      onSite((now) => ({ ...now, busy, facts: [...now.facts, "linked"] }));
    });

  const steps = !has("tidy") && (
    <SetupChecklist
      label="Your first steps"
      steps={[
        { id: "online", title: "Put the page online", done: true },
        { id: "tried", title: "Book a time, like a customer", why: "You will see what they see, and what you receive.", done: has("tried"), action: { label: "Try the page", onClick: onTry } },
        { id: "shared", title: "Copy the link to the page", why: "For a message, your shop window or the bottom of your emails.", done: has("shared"), action: { label: "Copy the link", onClick: () => void share() } },
        { id: "linked", title: "Connect your calendar", why: "The times when you are already busy leave the page.", done: has("linked"), optional: true, skipped: has("skipped"), action: { label: busy ? "One moment…" : "Connect the calendar", onClick: () => void link() } },
      ]}
      onSkip={(_, skipped) => void act(() => mark("skipped", skipped))}
      onClose={() => void act(() => mark("tidy")).then(settle)}
    >
      Your page works on its own. You will get an email for each booking.
    </SetupChecklist>
  );
  const bookings = (
    <section aria-labelledby="bookings">
      <h2 id="bookings" tabIndex={-1} className="mb-3 font-medium outline-none">Bookings</h2>
      {site.bookings.length === 0 ? (
        <EmptyState kind="first" title="Nobody yet">Each booking arrives here, and in your inbox.</EmptyState>
      ) : (
        <ul className="border-t border-(--sr-rule)">
          {[...site.bookings].sort((a, b) => a.start.localeCompare(b.start)).map((one) => <Row key={one.id} one={one} onCancel={onCancel} />)}
        </ul>
      )}
    </section>
  );
  // The day someone books for real, it is the first thing to read.
  const visited = site.bookings.some((one) => !one.trial);
  return (
    <>
      <h1 data-start="" tabIndex={-1} className="text-(length:--sr-text-3xl)/[var(--sr-display-leading)] font-medium tracking-tight text-balance outline-none sm:text-4xl"><bdi>{site.page.name}</bdi> is online</h1>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p dir="ltr" className="me-2 wrap-anywhere text-(--sr-ink-2) max-sm:mb-1 max-sm:basis-full rtl:text-right">{address}</p>
        <Button aria-label={copied ? "Copied" : "Copy the address"} onClick={() => void share()}>{copied ? "Copied" : "Copy"}</Button>
        <Button look="quiet" onClick={onEdit}>Edit the page</Button>
        <span role="status" className="sr-only">{copied ? "Address copied." : ""}</span>
      </div>
      <Problem>{problem}</Problem>
      <div className="mt-10 grid gap-10">
        {visited ? bookings : steps}
        {visited ? steps : bookings}
      </div>
    </>
  );
}

/** A booking. Canceled, it leaves a few seconds to change your mind: nothing has gone out yet. */
function Row({ one, onCancel }: { one: Booking; onCancel: HomeProps["onCancel"] }) {
  const { problem, act } = useAct();
  const cancel = async () => {
    // Refused: the row comes back, with the reason.
    if (!(await act(() => onCancel(one)))) throw new Error("refused");
    settle();
  };
  return (
    <li className="border-b border-(--sr-rule)">
      <UndoBar message={one.trial ? "Trial booking removed." : `Booking canceled. ${one.name} will get a message.`} onCommit={cancel}>
        {(remove) => (
          <div className="py-3">
            <div className="flex items-center justify-between gap-4">
              <p className="min-w-0 wrap-anywhere">
                <span className="block font-medium"><bdi>{one.name}</bdi>{one.trial && <span className="font-normal text-(--sr-ink-2)"> (your trial)</span>}</span>
                <span className="block text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) first-letter:uppercase">{longDay(one.start)} at {hour(one.start)}</span>
              </p>
              <Button look="quiet" className="-me-5" aria-label={one.trial ? "Remove the trial booking" : `Cancel: ${one.name}`} onClick={remove}>{one.trial ? "Remove" : "Cancel"}</Button>
            </div>
            <Problem>{problem}</Problem>
          </div>
        )}
      </UndoBar>
    </li>
  );
}
