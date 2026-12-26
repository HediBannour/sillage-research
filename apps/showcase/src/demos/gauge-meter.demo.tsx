import { useEffect, useState } from "react";
import { GaugeMeter, type GaugeRange } from "@/charts/gauge-meter";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple : une charge qui monte et retombe.
const LOADS = [42, 47, 58, 71, 78, 93, 81, 66, 54, 38, 33, 41];
const percent = (value: number) => `${value}\u00a0%`;
// #endregion

interface GaugeProps {
  warn: number;
  bad: number;
  held: number | null;
  day?: GaugeRange;
  pace?: number;
}
function Live({ warn, bad, held, day, pace = 1800 }: GaugeProps) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (held !== null) return;
    const timer = setInterval(() => setStep((n) => n + 1), pace);
    return () => clearInterval(timer);
  }, [held, pace]);
  return <GaugeMeter label="Processeur du serveur" value={held ?? LOADS[step % LOADS.length] ?? 0} warn={warn} bad={bad} seen={day} format={percent} className="w-60" />;
}

export default defineDemo({
  controls: {
    live: { kind: "toggle", label: "Valeur qui bouge", value: true },
    value: { kind: "range", label: "Valeur, à l’arrêt", min: 0, max: 100, step: 1, value: 62, unit: "%" },
    warn: { kind: "range", label: "À surveiller dès", min: 10, max: 95, step: 5, value: 75, unit: "%" },
    bad: { kind: "range", label: "Critique dès", min: 20, max: 100, step: 5, value: 90, unit: "%" },
  },
  render: ({ live, value, warn, bad }, mini, moves, seen) => {
    // Dans une carte immobile, la journée est déjà passée : les deux repères en gardent la trace.
    if (mini && !moves) return <Live warn={warn} bad={bad} held={78} day={{ low: 33, high: 93 }} />;
    return <Live warn={warn} bad={bad} held={live && (!mini || seen) ? null : mini ? 42 : value} pace={mini ? 1100 : undefined} />;
  },
  // La charge monte, retombe, et laisse ses deux repères. La main les ramène sur la valeur.
  act: async (hand) => {
    await hand.wait(7600);
    await hand.press("button");
    await hand.wait(2600);
  },
  usage: ({ live, value, warn, bad }) => ({
    hooks: live ? "const [load] = useState(62); // La charge, que votre surveillance met à jour." : undefined,
    jsx: tag("GaugeMeter", ['label="Processeur du serveur"', live ? "value={load}" : `value={${value}}`, `warn={${warn}}`, `bad={${bad}}`, "format={percent}", 'className="w-60"']),
  }),
});
