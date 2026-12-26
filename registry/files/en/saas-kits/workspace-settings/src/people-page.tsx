import { useState, type FormEvent } from "react";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { TagTokenInput } from "@/components/sillage/interactions/tag-token-input";
import type { PageProps } from "./desk";
import { agoOf, effectOf, firstName, GIVEN, refusalOf, ROLES, type Invite, type Person, type Role } from "./people";
import { euro, IDLE, isPaid, SEAT, seatsOf, untilNext } from "./plan";
import { Ask, Button, Heading, Problem, ReadOnly, SELECT, Setting, useAct, type Question } from "./ui";

/** What each role gives, at the moment of choosing it. */
const GIVES: Record<Role, string> = {
  owner: "",
  admin: "Edits pages, sets up the workspace and manages members. Not the invoices.",
  editor: "Creates and edits pages.",
  viewer: "Reads and comments. Free, no limit on how many.",
};

/** On a phone: the name and the visit take the full width, then the role, with the remove button at the end. */
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 max-sm:[&>:nth-child(-n+2)]:col-span-2 sm:grid-cols-[minmax(0,1fr)_9rem_10rem_5.5rem]";

/** Who is here, what each person can do, and what an arrival or a departure costs. */
export function PeoplePage({ space, desk, keep, me, may }: PageProps) {
  const free = may("people");
  const seats = seatsOf(space.people);
  const [question, setQuestion] = useState<Question | null>(null);

  const askRole = (person: Person, role: Role) => {
    const [was, will] = [isPaid(person.role), isPaid(role)];
    setQuestion({
      home: "people/list",
      title: `Change ${firstName(person.name)} to ${ROLES[role].toLowerCase()}?`,
      effects: [...effectOf(person, role), ...(was === will ? [] : [will ? `Their seat will cost ${euro(SEAT)} per month.` : `Their seat is no longer billed: ${euro(SEAT)} less per month.`])],
      stay: "Change nothing",
      go: "Change the role",
      act: () => keep(desk.setRole(person.id, role), (s) => ({ ...s, people: s.people.map((p) => (p.id === person.id ? { ...p, role } : p)) })),
    });
  };
  return (
    <>
      <Heading title="Members">{`${space.people.length} people, ${seats} paid ${seats > 1 ? "seats" : "seat"}. Reading is free.`}</Heading>
      {free ? <Inviting space={space} desk={desk} keep={keep} me={me} may={may} /> : <ReadOnly space={space} right="people" />}
      <Setting id="people/list" title="Roles and rights" wide>
        <div aria-hidden="true" className={`${ROW} pb-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) max-sm:hidden`}>
          <span>Member</span>
          <span>Last visit</span>
          <span>Role</span>
        </div>
        <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {space.people.map((person) => {
            const self = person.id === me.id;
            const fixed = !free || self || person.role === "owner";
            return (
              <li key={person.id} className={`${ROW} items-center gap-y-2 py-3.5`}>
                <div className="min-w-0">
                  <p className="text-(length:--sr-text-base)/[1.55] font-medium">{person.name}{self && <span className="font-normal text-(--sr-ink-2)"> (you)</span>}</p>
                  <p className="truncate text-(--sr-ink-2)"><bdi>{person.email}</bdi></p>
                </div>
                <p className={person.away >= IDLE ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}><span className="sm:sr-only">Last visit </span>{agoOf(person.away)}</p>
                {fixed ? (
                  <p>{ROLES[person.role]}</p>
                ) : (
                  <select aria-label={`Role: ${person.name}`} value={person.role} onChange={(e) => askRole(person, e.target.value as Role)} className={`justify-self-start ${SELECT}`}>
                    {GIVEN.map((role) => <option key={role} value={role}>{ROLES[role]}</option>)}
                  </select>
                )}
                {!fixed && <Leaving person={person} heirs={space.people.filter((p) => p.id !== person.id && isPaid(p.role))} onAsk={setQuestion} desk={desk} keep={keep} />}
              </li>
            );
          })}
        </ul>
        {space.invites.length > 0 && <Waiting invites={space.invites} free={free} onCancel={(id) => keep(desk.cancelInvite(id), (s) => ({ ...s, invites: s.invites.filter((i) => i.id !== id) }))} />}
      </Setting>
      <Ask question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

function Inviting({ space, desk, keep }: PageProps) {
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<Role>("editor");
  const [sent, setSent] = useState("");
  const { busy, problem, act } = useAct("people/invite");
  const seats = isPaid(role) ? emails.length : 0;
  // The button is never grayed out: pressed too early, it says what is missing and takes you there.
  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (emails.length === 0) event.currentTarget.querySelector("input")?.focus();
    const done = await act(async () => {
      if (emails.length === 0) throw new Error("An address is missing.");
      await keep(desk.invite(emails, role), (s, invites) => ({ ...s, invites: [...invites, ...s.invites] }));
    });
    if (!done) return;
    setSent(emails.length > 1 ? `${emails.length} invitations sent.` : `Invitation sent to ${emails[0]}.`);
    setEmails([]);
  };
  return (
    <Setting id="people/invite" title="Invite someone" help={"Paste several addresses at once: they split on their own."}>
      <form onSubmit={(e) => void send(e)} className="grid gap-5">
        <TagTokenInput label="Email addresses" placeholder="name@example.com" value={emails} onChange={(next) => { setEmails(next); setSent(""); }} validate={(text) => refusalOf(text, space.people, space.invites)} />
        <div>
          <FluidSegmentedControl label="Role" value={role} onChange={setRole} options={GIVEN.map((value) => ({ value, label: ROLES[value] }))} />
          <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{GIVES[role]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" look="main" aria-busy={busy}>{busy ? "Sending…" : emails.length > 1 ? `Send ${emails.length} invitations` : "Send the invitation"}</Button>
          <p role="status" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
            {sent || (seats > 0 && space.billing ? `${euro(seats * SEAT)} more per month, including ${euro(untilNext(seats, space.billing))} until the next invoice. Nothing is due while the invitation is pending.` : "")}
          </p>
        </div>
      </form>
      <Problem>{problem}</Problem>
    </Setting>
  );
}

/** Removing someone: their access goes, their work stays, and someone takes it over. */
function Leaving({ person, heirs, onAsk, desk, keep }: Pick<PageProps, "desk" | "keep"> & { person: Person; heirs: readonly Person[]; onAsk: (question: Question) => void }) {
  const name = firstName(person.name);
  const ask = (heir: string) =>
    onAsk({
      home: "people/list",
      title: `Remove ${name}?`,
      effects: [`${name} loses access right away, on all their devices.`, ...(isPaid(person.role) ? [`Their seat is no longer billed: ${euro(SEAT)} less per month.`] : [])],
      stay: `Keep ${name}`,
      go: `Remove ${name}`,
      danger: true,
      more: person.pages > 0 && (
        <label className="grid gap-2 text-(length:--sr-text-sm)/[1.45]">
          {person.pages > 1 ? `Who takes over their ${person.pages} pages?` : "Who takes over their page?"}
          <select value={heir} onChange={(e) => ask(e.target.value)} className={SELECT}>
            {heirs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      ),
      act: () => keep(desk.removePerson(person.id, heir), (s) => ({ ...s, people: s.people.filter((p) => p.id !== person.id).map((p) => (p.id === heir ? { ...p, pages: p.pages + person.pages } : p)) })),
    });
  return <Button look="quiet" className="-me-4 justify-self-end" aria-label={`Remove ${person.name}`} onClick={() => ask(heirs[0]?.id ?? "")}>Remove</Button>;
}

function Waiting({ invites, free, onCancel }: { invites: readonly Invite[]; free: boolean; onCancel: (id: string) => Promise<void> }) {
  const { problem, act } = useAct("people/list");
  return (
    <>
      <h3 className="mt-10 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Invitations without an answer</h3>
      <ul className="mt-2 divide-y divide-(--sr-rule) border-y border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
        {invites.map((invite) => (
          <li key={invite.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
            <p className="min-w-0 truncate"><bdi>{invite.email}</bdi></p>
            <p className="ms-auto text-(--sr-ink-2)">{ROLES[invite.role]}, sent {agoOf(invite.sent)}</p>
            {free && <Button look="quiet" aria-label={`Remove the invitation sent to ${invite.email}`} onClick={() => void act(() => onCancel(invite.id))}>Remove</Button>}
          </li>
        ))}
      </ul>
      <Problem>{problem}</Problem>
    </>
  );
}
