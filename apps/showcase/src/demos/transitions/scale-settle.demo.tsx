import "@craft/transitions/scale-settle/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";

const LANES = ["À faire", "En cours", "Livré"];
const CARDS = ["Commander le papier", "Relire la maquette", "Caler les couleurs"];

function Board() {
  const [places, setPlaces] = useState([0, 0, 1]);
  const [dropped, setDropped] = useState<number | null>(null);
  const move = (card: number) => {
    setPlaces(places.map((p, i) => (i === card ? (p + 1) % 3 : p)));
    setDropped(card);
  };
  return (
    <div className="grid w-[36rem] max-w-full grid-cols-3 gap-3">
      {LANES.map((lane, l) => (
        <section key={lane} aria-label={lane} className="min-h-52 rounded-panel border border-rule bg-surface p-3">
          <h3 className="pb-3 text-sm text-ink-2">{lane}</h3>
          <ul className="grid gap-2">
            {CARDS.map((card, c) => places[c] === l && (
              <li key={card}>
                <button type="button" onClick={() => move(c)} aria-label={`${card}. Déposer dans ${LANES[(l + 1) % 3]}`} className={`block w-full rounded-control border border-rule bg-card p-3 text-start text-sm text-balance text-ink ${dropped === c ? "scale-settle" : ""}`}>{card}</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1000, 80),
    lift: { kind: "range", label: "Taille en main", min: 1, max: 1.3, step: 0.01, value: 1.06 },
    tilt: { kind: "range", label: "Inclinaison", min: 0, max: 8, step: 0.5, value: 1.5, unit: "°" },
  },
  presets: [
    { label: "Discret", set: { duration: 230, lift: 1.03, tilt: 0 } },
    { label: "Lourd", set: { duration: 620, lift: 1.14, tilt: 4 } },
  ],
  act: async (hand) => {
    for (const rank of [0, 2, 0, 1]) {
      await hand.press(["li button", rank]);
      await hand.wait(900);
    }
    await hand.wait(600);
  },
  render: (_, mini) => (
    <div className="flex max-w-full flex-col items-center gap-8">
      <Board />
      {!mini && <p className="text-sm text-ink-2">Touchez une carte pour la déposer dans la colonne suivante.</p>}
    </div>
  ),
  vars: (v) => ({ "--scale-settle-duration": `${v.duration}ms`, "--scale-settle-lift": String(v.lift), "--scale-settle-tilt": `${v.tilt}deg` }),
});
