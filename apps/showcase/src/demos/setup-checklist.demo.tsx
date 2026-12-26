import { useState } from "react";
import { SetupChecklist, type SetupStep } from "@/interactions/setup-checklist";
import { defineDemo, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
/** Chaque étape regarde vos données. `facts` tient ici la place de ce que renvoie votre serveur. */
type Facts = Record<"products" | "payments" | "address" | "team" | "opened", boolean>;
const stepsOf = (facts: Facts, skipped: readonly string[], act: (id: keyof Facts) => void): SetupStep[] => [
  { id: "products", title: "Ajouter un premier article", why: "Une photo, un prix, un stock. Le reste attendra.", done: facts.products, takes: "2 min", action: { label: "Ajouter un article", onClick: () => act("products") } },
  { id: "payments", title: "Brancher vos paiements", why: "Sans cela, la boutique se visite mais n’encaisse rien.", done: facts.payments, takes: "5 min", action: { label: "Brancher un compte", onClick: () => act("payments") } },
  { id: "address", title: "Mettre votre propre adresse", why: "Elle remplace caldera.example. Vous pourrez le faire plus tard.", done: facts.address, optional: true, skipped: skipped.includes("address"), action: { label: "Ajouter une adresse", onClick: () => act("address") } },
  { id: "team", title: "Inviter quelqu’un", why: "Pour relire avant l’ouverture, ou préparer les colis à deux.", done: facts.team, optional: true, skipped: skipped.includes("team"), action: { label: "Inviter", onClick: () => act("team") } },
  { id: "opened", title: "Ouvrir la boutique", why: "Vous pourrez la refermer quand vous voulez.", done: facts.opened, action: { label: "Ouvrir", onClick: () => act("opened") } },
];
const START: Facts = { products: true, payments: false, address: false, team: false, opened: false };
// #endregion

const DONE: Facts = { products: true, payments: true, address: true, team: true, opened: false };

function FirstDay({ late }: { late: boolean }) {
  const start = late ? DONE : START;
  const [facts, setFacts] = useState(start);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [away, setAway] = useState(false);
  const act = (id: keyof Facts) => setFacts((all) => ({ ...all, [id]: true }));
  const changed = away || skipped.length > 0 || Object.values(facts).filter(Boolean).length > Object.values(start).filter(Boolean).length;
  return (
    <div className="w-[26rem] max-w-full">
      {!away && (
        <SetupChecklist label="Ouvrir votre boutique" steps={stepsOf(facts, skipped, act)} onSkip={(id, skip) => setSkipped((all) => (skip ? [...all, id] : all.filter((one) => one !== id)))} onClose={() => setAway(true)}>
          Votre première commande arrivera par mail.
        </SetupChecklist>
      )}
      <div className="mt-3 -ms-3 flex flex-wrap gap-x-1">
        {!facts.payments && <Button look="quiet" onClick={() => act("payments")}>Nadia branche les paiements de son côté</Button>}
        {changed && (
          <Button
            look="quiet"
            onClick={() => {
              setFacts(start);
              setSkipped([]);
              setAway(false);
            }}
          >
            Reprendre au début
          </Button>
        )}
      </div>
    </div>
  );
}

export default defineDemo({
  controls: { late: { kind: "toggle", label: "Presque fini", value: false } },
  presets: [
    { label: "Au début", set: { late: false } },
    { label: "Presque fini", set: { late: true } },
  ],
  render: ({ late }) => <FirstDay key={String(late)} late={late} />,
  act: async (hand) => {
    const doIt = async () => {
      // Le bouton de l'étape ouverte, pas les titres.
      await hand.press((scene) => [...scene.querySelectorAll<HTMLElement>("li button:not([aria-expanded])")].find((one) => one.getClientRects().length > 0 && !one.closest("[inert]:not([data-plate])")));
      await hand.wait(1300);
    };
    for (let step = 0; step < 4; step++) await doIt();
    await hand.wait(500);
  },
  usage: () => ({
    hooks: "const [facts, setFacts] = useState(START);\nconst [skipped, setSkipped] = useState<string[]>([]);\nconst steps = stepsOf(facts, skipped, (id) => setFacts({ ...facts, [id]: true }));",
    jsx: tag("SetupChecklist", ['label="Ouvrir votre boutique"', "steps={steps}", "onSkip={(id, skip) => setSkipped(skip ? [...skipped, id] : skipped.filter((one) => one !== id))}", 'className="max-w-[26rem]"'], "Votre première commande arrivera par mail."),
  }),
});
