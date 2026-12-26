import { useEffect, useState } from "react";
import { WindowLight } from "@/effects/window-light";
import { defineDemo, prop, tag } from "~/lib/demo";

/** Une journée en douze secondes : le soleil passe d'un bord du mur à l'autre. */
function Day({ seen }: { seen: boolean }) {
  const [hour, setHour] = useState(17.4);
  useEffect(() => {
    if (!seen) return;
    let frame = 0;
    let last = 0;
    let spent = 5400;
    const step = (now: number) => {
      spent += last ? Math.min(now - last, 60) : 0;
      last = now;
      setHour(13 + 6.2 * Math.sin((spent / 12_000) * Math.PI * 2));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen]);
  return <WindowLight hour={hour} breeze={1.4} className="min-h-80 w-full flex-1" />;
}

export default defineDemo({
  fill: true,
  controls: {
    hour: { kind: "range", label: "Heure", min: 6, max: 20, step: 0.5, value: 17, unit: "h" },
    panes: { kind: "range", label: "Carreaux", min: 1, max: 6, step: 1, value: 3 },
    leaves: { kind: "range", label: "Feuillage", min: 0, max: 1, step: 0.05, value: 0.7 },
    breeze: { kind: "range", label: "Souffle", min: 0, max: 4, step: 0.1, value: 1 },
    grain: { kind: "range", label: "Grain", min: 0, max: 1, step: 0.05, value: 0.3 },
  },
  presets: [
    { label: "Sept heures", set: { hour: 7, leaves: 0.5 } },
    { label: "Midi", set: { hour: 13, leaves: 0.7 } },
    { label: "Fin d’après-midi", set: { hour: 17, leaves: 0.7 } },
    { label: "Dernière lumière", set: { hour: 19.5, leaves: 0.9 } },
  ],
  render: (v, mini, _live, seen = false) => (mini ? <Day seen={seen} /> : <WindowLight {...v} className="min-h-80 w-full flex-1" />),
  usage: ({ hour, panes, leaves, breeze, grain }) => ({
    jsx: tag("WindowLight", [prop("hour", hour), prop("panes", panes, 3), prop("leaves", leaves, 0.7), prop("breeze", breeze, 1), prop("grain", grain, 0.3), 'className="h-[36rem] w-full"']),
  }),
});
