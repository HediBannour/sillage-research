import { useRef, useState } from "react";
import { EmptyState, type EmptyFilter } from "@/interactions/empty-state";
import { defineDemo, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const INVOICES = [
  { id: "118", who: "Garage Morel", month: "juin", late: false },
  { id: "117", who: "Boulangerie Pons", month: "juin", late: false },
  { id: "116", who: "Garage Morel", month: "juin", late: false },
  { id: "109", who: "Atelier du Quai", month: "mai", late: true },
  { id: "104", who: "Garage Morel", month: "mai", late: true },
];
type Invoice = (typeof INVOICES)[number];
const TESTS: Record<string, { label: string; keep: (one: Invoice) => boolean }> = {
  late: { label: "En retard", keep: (one) => one.late },
  june: { label: "Mois de juin", keep: (one) => one.month === "juin" },
  morel: { label: "Garage Morel", keep: (one) => one.who === "Garage Morel" },
};
const matching = (on: readonly string[]) => INVOICES.filter((one) => on.every((id) => TESTS[id]?.keep(one)));
/** Pour chaque filtre posé : ce que la liste montrerait sans lui. */
const costs = (on: readonly string[]): EmptyFilter[] => on.map((id) => ({ id, label: TESTS[id]?.label ?? id, back: matching(on.filter((one) => one !== id)).length }));
/** Remplacez cette attente par votre appel. */
const wait = () => new Promise<void>((done) => setTimeout(done, 800));
// #endregion

const ALL = Object.keys(TESTS);
const Ghost = () => (
  <div className="divide-y divide-rule border-y border-rule">
    {[["w-28", "w-14"], ["w-36", "w-16"], ["w-24", "w-12"]].map(([a, b]) => (
      <div key={a} className="flex h-12 items-center justify-between">
        <span className={`h-2.5 rounded-inner bg-lift ${a}`} />
        <span className={`h-2.5 rounded-inner bg-lift ${b}`} />
      </div>
    ))}
  </div>
);

function Filtered() {
  const [on, setOn] = useState<readonly string[]>(ALL);
  const list = useRef<HTMLUListElement>(null);
  const rows = matching(on);
  const keep = (next: readonly string[]) => {
    setOn(next);
    requestAnimationFrame(() => list.current?.focus());
  };
  if (!rows.length) return <EmptyState kind="filtered" title="Aucune facture ne correspond" filters={costs(on)} onRemove={(id) => keep(on.filter((one) => one !== id))} action={{ label: "Tout effacer", onClick: () => keep([]) }} />;
  return (
    <div className="text-sm">
      <ul ref={list} tabIndex={-1} aria-label="Factures" className="divide-y divide-rule border-y border-rule outline-mark outline-offset-4 focus-visible:outline-2">
        {rows.map((one) => (
          <li key={one.id} className="flex h-12 items-center justify-between gap-4">
            <span className="truncate font-medium">{one.who}</span>
            <span className="text-ink-2">{one.late ? "En retard" : `Facture ${one.id}`}</span>
          </li>
        ))}
      </ul>
      <Button look="quiet" className="mt-3 -ms-3" onClick={() => setOn(ALL)}>Reposer les trois filtres</Button>
    </div>
  );
}

const KINDS = { "Rien encore": "first", "Trop de filtres": "filtered", "Accès fermé": "denied", "Chargement raté": "failed" } as const;

export default defineDemo({
  controls: { why: { kind: "select", label: "Pourquoi c’est vide", options: ["Rien encore", "Trop de filtres", "Accès fermé", "Chargement raté"], value: "Trop de filtres" } },
  presets: [
    { label: "Trop de filtres", set: { why: "Trop de filtres" } },
    { label: "Rien encore", set: { why: "Rien encore" } },
    { label: "Accès fermé", set: { why: "Accès fermé" } },
    { label: "Chargement raté", set: { why: "Chargement raté" } },
  ],
  render: ({ why }) => (
    <div key={why} className="w-[28rem] max-w-full">
      {why === "Trop de filtres" ? (
        <Filtered />
      ) : why === "Rien encore" ? (
        <EmptyState kind="first" title="Aucune facture pour l’instant" action={{ label: "Créer une facture", onClick: wait }} other={{ label: "Importer un fichier", onClick: wait }} preview={<Ghost />}>
          Elles s’affichent ici dès la première, avec ce qui reste à payer.
        </EmptyState>
      ) : why === "Accès fermé" ? (
        <EmptyState kind="denied" title="Ces factures sont réservées à la comptabilité" action={{ label: "Demander l’accès à Nora", onClick: wait, done: "Demande envoyée à Nora" }}>
          Nora Belkacem gère cet espace, et recevra votre nom avec cette page.
        </EmptyState>
      ) : (
        <EmptyState kind="failed" title="Les factures ne se sont pas chargées" action={{ label: "Réessayer", onClick: () => wait().then(() => Promise.reject(new Error("réseau"))) }}>
          Rien n’est perdu. Le service met trop de temps à répondre.
        </EmptyState>
      )}
    </div>
  ),
  act: async (hand) => {
    await hand.press(["button", 1]);
    await hand.wait(1400);
    await hand.press(["button", -1]);
    await hand.wait(700);
    await hand.press(["button", 0]);
    await hand.wait(1400);
  },
  usage: ({ why }) => {
    const kind = KINDS[why];
    if (kind === "filtered")
      return {
        hooks: 'const [on, setOn] = useState<readonly string[]>(["late", "june", "morel"]);\nconst rows = matching(on);',
        jsx: `<div className="w-[28rem] max-w-full">\n  {rows.length ? (\n    <ul>{rows.map((one) => <li key={one.id}>{one.who}</li>)}</ul>\n  ) : (\n    ${tag("EmptyState", ['kind="filtered"', 'title="Aucune facture ne correspond"', "filters={costs(on)}", "onRemove={(id) => setOn(on.filter((one) => one !== id))}", 'action={{ label: "Tout effacer", onClick: () => setOn([]) }}']).replace(/\n/g, "\n    ")}\n  )}\n</div>`,
      };
    if (kind === "first")
      return { jsx: tag("EmptyState", ['kind="first"', 'title="Aucune facture pour l’instant"', 'action={{ label: "Créer une facture", onClick: wait }}', 'other={{ label: "Importer un fichier", onClick: wait }}'], "Elles s’affichent ici dès la première, avec ce qui reste à payer.") };
    if (kind === "denied")
      return { jsx: tag("EmptyState", ['kind="denied"', 'title="Ces factures sont réservées à la comptabilité"', 'action={{ label: "Demander l’accès à Nora", onClick: wait, done: "Demande envoyée à Nora" }}'], "Nora Belkacem gère cet espace, et recevra votre nom avec cette page.") };
    return { jsx: tag("EmptyState", ['kind="failed"', 'title="Les factures ne se sont pas chargées"', 'action={{ label: "Réessayer", onClick: wait }}'], "Rien n’est perdu. Le service met trop de temps à répondre.") };
  },
});
