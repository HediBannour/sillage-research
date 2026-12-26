import type { PageProps } from "./desk";
import { firstName, listOf } from "./people";
import { dayOf, euro, idleOf, SEAT, seatsOf } from "./plan";
import { BUTTON, Denied, Heading, LINK, Setting } from "./ui";

/** What you pay, why, and where you pay for nothing. */
export function PlanPage({ space, desk, may }: PageProps) {
  const { billing, people } = space;
  if (!may("pay") || !billing)
    return (
      <>
        <Heading title="Plan and invoices" />
        <Denied space={space} desk={desk} right="pay" title="The invoices are restricted" />
      </>
    );
  const seats = seatsOf(people);
  const idle = idleOf(people);
  return (
    <>
      <Heading title="Plan and invoices">{`${euro(SEAT)} per month and per person who writes. Reading is free.`}</Heading>
      <Setting id="plan/bill" title="Next invoice" help={`On ${dayOf(billing.next)}. An arrival or a departure is counted to the day.`}>
        <p className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">{euro(seats * SEAT)}</p>
        <p className="mt-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{`${seats} ${seats > 1 ? "seats" : "seat"} at ${euro(SEAT)}. ${billing.method}.`}</p>
        <a href={billing.manage} className={`${BUTTON} mt-4 border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)`}>Change card</a>
        {idle.length > 0 && (
          <p className="mt-6 max-w-prose rounded-(--sr-radius-control) bg-(--sr-card) px-4 py-3 text-(length:--sr-text-sm)/[1.45]">
            {idle.length > 1
              ? `${listOf(idle.map((p) => firstName(p.name)))} have not opened the workspace for two months. Changing their seats to viewer would save you ${euro(idle.length * SEAT)} per month.`
              : `${firstName(idle[0]?.name ?? "")} has not opened the workspace for ${idle[0]?.away} days. Changing their seat to viewer would save you ${euro(SEAT)} per month.`}{" "}
            <a href="#people/list" className={`font-medium ${LINK}`}>See the members</a>
          </p>
        )}
      </Setting>
      <Setting id="plan/invoices" title="Past invoices">
        <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {billing.invoices.map((invoice) => (
            <li key={invoice.id} className="flex min-h-12 items-center gap-6">
              <span className="flex-1">{dayOf(invoice.date, true)}</span>
              <span className="tabular-nums">{euro(invoice.amount)}</span>
              <a href={invoice.href} download className={`py-1 ${LINK}`} aria-label={`Download the invoice of ${dayOf(invoice.date, true)}`}>Download</a>
            </li>
          ))}
        </ul>
      </Setting>
    </>
  );
}
