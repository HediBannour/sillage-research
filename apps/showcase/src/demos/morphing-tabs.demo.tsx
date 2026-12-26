import { MorphingTabs } from "@/interactions/morphing-tabs";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const TABS = [
  {
    id: "suivi",
    label: "Suivi",
    content: (
      <ol className="space-y-4 p-6 text-sm">
        <li className="flex justify-between gap-6"><span>Préparée à l’atelier</span><time className="text-(--sr-ink-2)">Lundi, 9 h 12</time></li>
        <li className="flex justify-between gap-6"><span>Remise au transporteur</span><time className="text-(--sr-ink-2)">Lundi, 17 h 40</time></li>
        <li className="flex justify-between gap-6"><span>En agence, à Lille</span><time className="text-(--sr-ink-2)">Mardi, 6 h 05</time></li>
      </ol>
    ),
  },
  {
    id: "facture",
    label: "Facture",
    content: (
      <dl className="grid grid-cols-2 gap-y-3 p-6 text-sm">
        <dt className="text-(--sr-ink-2)">Total hors taxes</dt><dd className="text-end tabular-nums">218,00 €</dd>
        <dt className="text-(--sr-ink-2)">TVA</dt><dd className="text-end tabular-nums">43,60 €</dd>
      </dl>
    ),
  },
  { id: "notes", label: "Notes internes", content: <p className="max-w-prose p-6 text-sm text-(--sr-ink-2)">Appeler avant de livrer. L’interphone ne marche pas, passer par la cour.</p> },
];
// #endregion

export default defineDemo({
  controls: { defaultValue: { kind: "select", label: "Ouvert au départ", options: ["suivi", "facture", "notes"], value: "suivi" } },
  render: ({ defaultValue }) => <MorphingTabs key={defaultValue} label="Commande 20418" tabs={TABS} defaultValue={defaultValue} className="w-full max-w-lg" />,
  usage: ({ defaultValue }) => ({ jsx: tag("MorphingTabs", ['label="Commande 20418"', "tabs={TABS}", prop("defaultValue", defaultValue, "suivi"), 'className="w-full max-w-lg"']) }),
});
