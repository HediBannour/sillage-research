import "@craft/transitions/check-draw/transition.css";
import { defineDemo, ms } from "~/lib/demo";

const TASKS = ["Relire le contrat de bail", "Appeler l’assurance avant 17 h", "Envoyer les plans à Nadia", "Réserver le camion du 14"];

function Tasks() {
  return (
    <fieldset className="w-full max-w-sm">
      <legend className="mb-3 text-lg font-medium text-ink">Avant le déménagement</legend>
      {TASKS.map((task, i) => (
        <div key={task} className="border-t border-rule">
          <label className="check-draw min-h-12 w-full cursor-pointer text-ink">
            <input type="checkbox" defaultChecked={i === 0} />
            <svg viewBox="0 0 20 20" aria-hidden="true"><path pathLength="1" d="M5.5 10.4l3 3 6-6.8" /></svg>
            <span data-strike>{task}</span>
          </label>
        </div>
      ))}
    </fieldset>
  );
}

export default defineDemo({
  controls: {
    tick: ms("Tracé de la coche", 230, 900, 60),
    strike: ms("Rature", 380, 1200, 80),
  },
  presets: [
    { label: "Net", set: { tick: 130, strike: 180 } },
    { label: "À la main", set: { tick: 420, strike: 700 } },
  ],
  act: async (hand) => {
    for (const rank of [1, 2, 3]) {
      await hand.press(["label", rank], [0.3, 0.5]);
      await hand.wait(620);
    }
    await hand.wait(1200);
  },
  render: () => <Tasks />,
  vars: (v) => ({ "--check-draw-tick": `${v.tick}ms`, "--check-draw-strike": `${v.strike}ms` }),
});
