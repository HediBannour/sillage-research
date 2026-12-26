import { FunnelChart } from "@/charts/funnel-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const STEPS = {
  achat: [
    { label: "Voit un produit", value: 18420 },
    { label: "Ajoute au panier", value: 6310 },
    { label: "Choisit la livraison", value: 3890 },
    { label: "Paie", value: 3204 },
  ],
  recrutement: [
    { label: "Candidatures reçues", value: 412 },
    { label: "Dossiers retenus", value: 96 },
    { label: "Premiers entretiens", value: 41 },
    { label: "Mises en situation", value: 14 },
    { label: "Offres acceptées", value: 5 },
  ],
};
// #endregion
const TITLES = { achat: "Du produit au paiement, en novembre", recrutement: "Deux postes ouverts, depuis septembre" };

export default defineDemo({
  controls: {
    journey: { kind: "select", label: "Parcours", options: ["achat", "recrutement"], value: "achat" },
    defaultBase: { kind: "select", label: "Base au départ", options: ["previous", "start"], value: "previous" },
  },
  render: ({ journey, defaultBase }) => (
    <FunnelChart key={journey + defaultBase} className="w-full max-w-xl" title={TITLES[journey]} data={STEPS[journey]} defaultBase={defaultBase} note="Données d’exemple." />
  ),
  usage: ({ journey, defaultBase }) => ({
    jsx: tag("FunnelChart", [`title="${TITLES[journey]}"`, `data={STEPS.${journey}}`, prop("defaultBase", defaultBase, "previous"), 'className="w-full max-w-xl"']),
  }),
});
