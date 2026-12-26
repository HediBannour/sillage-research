import { FluidAccordion, type AccordionItem } from "@/interactions/fluid-accordion";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const QUESTIONS: AccordionItem[] = [
  { id: "time", title: "Combien de temps pour une reliure\u00a0?", content: "Trois semaines pour un volume seul, cinq pour une série. La date est écrite sur le devis, et nous prévenons si elle bouge." },
  { id: "paper", title: "Peut-on fournir son papier\u00a0?", content: "Oui, à partir de 90 g. Nous vérifions le sens des fibres avant de couper\u00a0: un papier pris à contre-fil gondole au bout d’un hiver." },
  { id: "redo", title: "Et si le résultat ne convient pas\u00a0?", content: "Nous reprenons l’ouvrage une fois, sans frais, dans les deux mois. Au-delà, un nouveau devis est établi." },
];
// #endregion

export default defineDemo({
  controls: { single: { kind: "toggle", label: "Une seule ligne à la fois", value: true } },
  render: ({ single }) => <FluidAccordion key={String(single)} name={single ? "questions" : undefined} items={QUESTIONS} defaultOpen="time" className="w-[34rem] max-w-full self-start" />,
  act: async (hand) => {
    for (const line of [1, 2, 0]) {
      await hand.press(["summary", line], [0.7, 0.5]);
      await hand.wait(1100);
    }
  },
  usage: ({ single }) => ({ jsx: tag("FluidAccordion", [single ? 'name="questions"' : "", "items={QUESTIONS}", 'defaultOpen="time"', 'className="w-[34rem] max-w-full"']) }),
});
