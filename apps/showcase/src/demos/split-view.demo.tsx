import { SplitView } from "@/interactions/split-view";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const TASKS = [["Relire le contrat de cession", true], ["Demander la photo de couverture", true], ["Caler la date avec l’imprimeur", false], ["Envoyer le bon à tirer", false]] as const;

const Plan = () => (
  <div className="p-5">
    <h2 className="font-medium">Tâches</h2>
    <ul className="mt-4 grid gap-1 text-sm">
      {TASKS.map(([task, done]) => (
        <li key={task} className="flex gap-3 py-2">
          <span aria-hidden="true" className={`mt-0.5 size-4 shrink-0 rounded-(--sr-radius-inner) border ${done ? "border-(--sr-ink) bg-(--sr-ink)" : "border-(--sr-edge)"}`} />
          <span className={done ? "text-(--sr-ink-2) line-through" : ""}>{task}</span>
        </li>
      ))}
    </ul>
  </div>
);
const Notes = () => (
  <article className="max-w-prose p-5">
    <h2 className="text-xl font-medium tracking-tight">Le catalogue du Moulin</h2>
    <p className="mt-3 text-sm text-(--sr-ink-2)">L’imprimeur ferme du 24 au 2. Le bon à tirer doit donc partir avant le 19, sinon la livraison glisse après la première représentation.</p>
    <p className="mt-3 text-sm text-(--sr-ink-2)">La couverture attend toujours la photo de la salle vide. Sans elle, on garde la gravure de l’an dernier&nbsp;: elle est libre de droits et déjà au bon format.</p>
  </article>
);
// #endregion

export default defineDemo({
  controls: {
    start: { kind: "range", label: "Part de départ", min: 0.2, max: 0.8, step: 0.05, value: 0.4 },
    orientation: { kind: "select", label: "Sens", options: ["horizontal", "vertical"], value: "horizontal" },
  },
  render: ({ start, orientation }, mini) => (
    <SplitView key={`${start}${orientation}`} label="Place des tâches" start={start} orientation={orientation} className={`${mini ? "h-[17.5rem]" : "h-[26rem]"} w-[44rem] max-w-full rounded-panel border border-rule bg-surface`}>
      <Plan />
      <Notes />
    </SplitView>
  ),
  act: async (hand) => {
    const on = (scene: HTMLElement) => scene.querySelector("[role=separator]")?.parentElement;
    await hand.drag("[role=separator]", [[0.66, 0.5], [0.51, 0.55]], { on, ms: 800 });
    await hand.wait(500);
    await hand.drag("[role=separator]", [0.03, 0.5], { on, ms: 900 });
    await hand.wait(800);
    await hand.drag("[role=separator]", [0.4, 0.55], { on, ms: 800 });
    await hand.wait(600);
  },
  usage: ({ start, orientation }) => ({
    jsx: tag("SplitView", ['label="Place des tâches"', prop("start", start, 0.4), prop("orientation", orientation, "horizontal"), 'className="h-[26rem] w-[44rem] max-w-full rounded-(--sr-radius-panel) border border-(--sr-rule)"'], "<Plan />\n<Notes />"),
  }),
});
