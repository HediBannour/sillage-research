import { HandoffTimeline, type Handoff, type HandoffActor } from "@/agent-ui/handoff-timeline";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const ACTORS: HandoffActor[] = [
  { id: "triage", name: "Triage" },
  { id: "billing", name: "Facturation" },
  { id: "ines", name: "Inès", human: true },
];
const PASSES: Handoff[] = [
  { id: "start", at: 0, to: "triage", reason: "Un client conteste sa facture de février." },
  { id: "bill", at: 12, to: "billing", reason: "Le motif porte sur un montant, pas sur un délai.", carried: ["la facture 2026-118", "les trois derniers messages"] },
  { id: "human", at: 41, to: "ines", reason: "Un avoir de plus de 200 € demande une personne.", carried: ["l’écart calculé, 214 €", "la proposition d’avoir"] },
  { id: "back", at: 63, to: "billing", reason: "Avoir accordé. Reste à l’émettre et à prévenir le client.", carried: ["l’accord d’Inès"] },
];
// #endregion

export default defineDemo({
  controls: { selected: { kind: "select", label: "Passage ouvert", options: ["start", "bill", "human", "back"], value: "human" } },
  render: ({ selected }) => <HandoffTimeline key={selected} actors={ACTORS} handoffs={PASSES} end={95} defaultValue={selected} className="w-[42rem] max-w-full" />,
  act: async (hand) => {
    for (const rank of [0, 1, 2, 3]) {
      await hand.press(["button", rank]);
      await hand.wait(950);
    }
  },
  usage: ({ selected }) => ({ jsx: tag("HandoffTimeline", ["actors={ACTORS}", "handoffs={PASSES}", "end={95}", prop("defaultValue", selected, "back"), 'className="w-[42rem] max-w-full"']) }),
});
