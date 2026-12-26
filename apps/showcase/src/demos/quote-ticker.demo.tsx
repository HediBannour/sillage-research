import { QuoteTicker, type TickerQuote } from "@/interactions/quote-ticker";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Citations inventées pour l’exemple. Ne publiez que des témoignages réels. */
const QUOTES: TickerQuote[] = [
  { text: "On a arrêté de se demander où en était chaque devis. C’est écrit, et c’est juste.", name: "Camille R.", role: "relieuse, exemple" },
  { text: "La première semaine, j’ai cherché le bouton Enregistrer. Depuis, je n’y pense plus.", name: "Samir D.", role: "imprimeur, exemple" },
  { text: "Mon comptable m’a demandé ce que j’avais changé. Rien\u00a0: l’export est arrivé propre.", name: "Odile V.", role: "éditrice, exemple" },
];
// #endregion

export default defineDemo({
  controls: { seconds: { kind: "range", label: "Temps minimal", min: 3, max: 12, step: 1, value: 6, unit: "s" } },
  render: ({ seconds }) => <QuoteTicker key={seconds} label="Témoignages d’exemple" quotes={QUOTES} seconds={seconds} className="w-[34rem] max-w-full" />,
  usage: ({ seconds }) => ({ jsx: tag("QuoteTicker", ['label="Ce qu’en disent les ateliers"', "quotes={QUOTES}", prop("seconds", seconds, 6), 'className="w-[34rem] max-w-full"']) }),
});
