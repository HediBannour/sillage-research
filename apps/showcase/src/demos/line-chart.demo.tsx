import { LineChart, type LineDatum } from "@/charts/line-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple : boutique, marchés, écoles.
const CHANNELS = ["Boutique", "Marchés", "Écoles"];
const WEEKS: LineDatum[] = [
  [820, 310, 140], [840, 325, 150], [835, 300, 138], [870, 340, 145], [905, 355, 160], [890, 390, 152], [930, 420, 158], [960, null, 149],
  [940, null, 95], [985, 470, 70], [1010, 510, 88], [1040, 540, 130], [1020, 590, 155], [1075, 620, 170], [1090, 660, 166], [1120, 705, 181],
].map((values, i) => ({ label: `sem. ${i + 1}`, values }));
const EVENTS = [{ at: 8, label: "Vacances" }];
// #endregion

export default defineDemo({
  controls: {
    indexed: { kind: "toggle", label: "Base 100", value: false },
    events: { kind: "toggle", label: "Évènement", value: true },
  },
  draws: true,
  render: ({ indexed, events }, mini) => <LineChart key={String(indexed)} title="Ventes par canal" series={CHANNELS} data={WEEKS} events={events ? EVENTS : []} defaultIndexed={indexed} height={mini ? 170 : undefined} note={mini ? undefined : "Données d’exemple. Deux semaines sans marché\u00a0: la ligne s’interrompt."} className="w-[46rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(1000);
    await hand.sweep("[role=slider]", [[0.06, 0.5], [0.96, 0.5]], 2600);
    // Au même départ, on compare des progressions, plus des tailles.
    await hand.press("label");
    await hand.wait(1000);
    await hand.sweep("[role=slider]", [[0.96, 0.4], [0.6, 0.5]], 1300);
    await hand.wait(700);
  },
  usage: ({ indexed, events }) => ({ jsx: tag("LineChart", ['title="Ventes par canal"', "series={CHANNELS}", "data={WEEKS}", events ? "events={EVENTS}" : "", prop("defaultIndexed", indexed, false), 'className="w-[46rem] max-w-full"']) }),
});
