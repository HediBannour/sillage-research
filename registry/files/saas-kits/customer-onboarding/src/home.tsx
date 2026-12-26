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
  /** Applique ce que le serveur vient d'accepter. */
  onSite: (next: (site: Site) => Site) => void;
  onEdit: () => void;
  /** Mène à la page, pour y prendre un premier rendez-vous comme un client. */
  onTry: () => void;
  onCancel: (booking: Booking) => Promise<void>;
}

/** Le bouton pressé est parti avec ce qu'il a retiré : la lecture reprend au titre des rendez-vous. */
const settle = () => keepFocus(() => document.getElementById("bookings"));

/** La page est en ligne : son adresse, ce qu'il reste à faire, et qui vient. */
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
        throw new Error("La copie n’a pas marché. Sélectionnez l’adresse à la main.");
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
      label="Vos premiers pas"
      steps={[
        { id: "online", title: "Mettre la page en ligne", done: true },
        { id: "tried", title: "Réserver, comme un client", why: "Vous verrez ce qu’il voit, et ce que vous recevez.", done: has("tried"), action: { label: "Essayer la page", onClick: onTry } },
        { id: "shared", title: "Copier le lien de la page", why: "Pour un message, votre vitrine ou le bas de vos mails.", done: has("shared"), action: { label: "Copier le lien", onClick: () => void share() } },
        { id: "linked", title: "Relier votre agenda", why: "Les moments où vous êtes déjà pris quittent la page.", done: has("linked"), optional: true, skipped: has("skipped"), action: { label: busy ? "Un instant…" : "Relier l’agenda", onClick: () => void link() } },
      ]}
      onSkip={(_, skipped) => void act(() => mark("skipped", skipped))}
      onClose={() => void act(() => mark("tidy")).then(settle)}
    >
      Votre page travaille seule. Vous recevrez un mail à chaque rendez-vous.
    </SetupChecklist>
  );
  const bookings = (
    <section aria-labelledby="bookings">
      <h2 id="bookings" tabIndex={-1} className="mb-3 font-medium outline-none">Rendez-vous</h2>
      {site.bookings.length === 0 ? (
        <EmptyState kind="first" title="Personne pour l’instant">Chaque rendez-vous arrive ici, et dans votre boîte mail.</EmptyState>
      ) : (
        <ul className="border-t border-(--sr-rule)">
          {[...site.bookings].sort((a, b) => a.start.localeCompare(b.start)).map((one) => <Row key={one.id} one={one} onCancel={onCancel} />)}
        </ul>
      )}
    </section>
  );
  // Le jour où quelqu'un réserve pour de vrai, c'est la première chose à lire.
  const visited = site.bookings.some((one) => !one.trial);
  return (
    <>
      <h1 data-start="" tabIndex={-1} className="text-(length:--sr-text-3xl)/[var(--sr-display-leading)] font-medium tracking-tight text-balance outline-none sm:text-4xl"><bdi>{site.page.name}</bdi> est en ligne</h1>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p dir="ltr" className="me-2 wrap-anywhere text-(--sr-ink-2) max-sm:mb-1 max-sm:basis-full rtl:text-right">{address}</p>
        <Button aria-label={copied ? "Copié" : "Copier l’adresse"} onClick={() => void share()}>{copied ? "Copié" : "Copier"}</Button>
        <Button look="quiet" onClick={onEdit}>Modifier la page</Button>
        <span role="status" className="sr-only">{copied ? "Adresse copiée." : ""}</span>
      </div>
      <Problem>{problem}</Problem>
      <div className="mt-10 grid gap-10">
        {visited ? bookings : steps}
        {visited ? steps : bookings}
      </div>
    </>
  );
}

/** Un rendez-vous. Décommandé, il laisse quelques secondes pour changer d'avis : rien n'est encore parti. */
function Row({ one, onCancel }: { one: Booking; onCancel: HomeProps["onCancel"] }) {
  const { problem, act } = useAct();
  const cancel = async () => {
    // Refusé : la ligne revient, avec la raison.
    if (!(await act(() => onCancel(one)))) throw new Error("refus");
    settle();
  };
  return (
    <li className="border-b border-(--sr-rule)">
      <UndoBar message={one.trial ? "Essai retiré." : `Rendez-vous décommandé. ${one.name} recevra un message.`} onCommit={cancel}>
        {(remove) => (
          <div className="py-3">
            <div className="flex items-center justify-between gap-4">
              <p className="min-w-0 wrap-anywhere">
                <span className="block font-medium"><bdi>{one.name}</bdi>{one.trial && <span className="font-normal text-(--sr-ink-2)"> (votre essai)</span>}</span>
                <span className="block text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) first-letter:uppercase">{longDay(one.start)}, à {hour(one.start)}</span>
              </p>
              <Button look="quiet" className="-me-5" aria-label={one.trial ? "Retirer l’essai" : `Décommander\u00a0: ${one.name}`} onClick={remove}>{one.trial ? "Retirer" : "Décommander"}</Button>
            </div>
            <Problem>{problem}</Problem>
          </div>
        )}
      </UndoBar>
    </li>
  );
}
