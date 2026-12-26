import type { PageProps } from "./desk";
import { firstName, listOf } from "./people";
import { dayOf, euro, idleOf, SEAT, seatsOf } from "./plan";
import { BUTTON, Denied, Heading, LINK, Setting } from "./ui";

/** Ce que l'on paie, pourquoi, et où l'on paie pour rien. */
export function PlanPage({ space, desk, may }: PageProps) {
  const { billing, people } = space;
  if (!may("pay") || !billing)
    return (
      <>
        <Heading title="Offre et factures" />
        <Denied space={space} desk={desk} right="pay" title="Les factures sont réservées" />
      </>
    );
  const seats = seatsOf(people);
  const idle = idleOf(people);
  return (
    <>
      <Heading title="Offre et factures">{`${euro(SEAT)} par mois et par personne qui écrit. Lire est gratuit.`}</Heading>
      <Setting id="plan/bill" title="Prochaine facture" help={`Le ${dayOf(billing.next)}. Un départ ou une arrivée se compte au jour près.`}>
        <p className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">{euro(seats * SEAT)}</p>
        <p className="mt-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{`${seats} ${seats > 1 ? "places" : "place"} à ${euro(SEAT)}. ${billing.method}.`}</p>
        <a href={billing.manage} className={`${BUTTON} mt-4 border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)`}>Changer de carte</a>
        {idle.length > 0 && (
          <p className="mt-6 max-w-prose rounded-(--sr-radius-control) bg-(--sr-card) px-4 py-3 text-(length:--sr-text-sm)/[1.45]">
            {idle.length > 1
              ? `${listOf(idle.map((p) => firstName(p.name)))} n’ouvrent plus l’espace depuis deux mois. Passer leurs places en lecture vous ferait économiser ${euro(idle.length * SEAT)} par mois.`
              : `${firstName(idle[0]?.name ?? "")} n’ouvre plus l’espace depuis ${idle[0]?.away} jours. Passer sa place en lecture vous ferait économiser ${euro(SEAT)} par mois.`}{" "}
            <a href="#people/list" className={`font-medium ${LINK}`}>Voir les membres</a>
          </p>
        )}
      </Setting>
      <Setting id="plan/invoices" title="Factures passées">
        <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {billing.invoices.map((invoice) => (
            <li key={invoice.id} className="flex min-h-12 items-center gap-6">
              <span className="flex-1">{dayOf(invoice.date, true)}</span>
              <span className="tabular-nums">{euro(invoice.amount)}</span>
              <a href={invoice.href} download className={`py-1 ${LINK}`} aria-label={`Télécharger la facture du ${dayOf(invoice.date, true)}`}>Télécharger</a>
            </li>
          ))}
        </ul>
      </Setting>
    </>
  );
}
