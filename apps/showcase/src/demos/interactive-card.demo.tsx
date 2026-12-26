import { InteractiveCard } from "@/interactions/interactive-card";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const FRONT = (
  <div className="flex h-full flex-col justify-between p-6 text-(--sr-ink)">
    <p className="text-lg font-medium">Bibliothèque de l’Horloge</p>
    <svg viewBox="0 0 120 60" className="ms-auto w-2/5 text-(--sr-amber)" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      {[8, 16, 24, 32, 40, 48].map((r) => <path key={r} d={`M${60 - r} 58a${r} ${r} 0 0 1 ${2 * r} 0`} />)}
      <path d="M60 58 84 22" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
    <div className="flex items-end justify-between text-sm">
      <span>Awa Diallo<span className="block text-(--sr-ink-2)">Carte annuelle</span></span>
      <bdi className="font-code text-(--sr-ink-2)">2026–2027</bdi>
    </div>
  </div>
);
const BACK = (
  <div className="flex h-full flex-col justify-between p-6 text-sm text-(--sr-ink)">
    <p className="max-w-[30ch] text-(--sr-ink-2)">Dix emprunts à la fois, trois semaines chacun. Retour jour et nuit par la trappe, rue des Lilas.</p>
    <div>
      <svg viewBox="0 0 120 22" preserveAspectRatio="none" className="h-10 w-full" fill="currentColor" aria-hidden="true">
        {[1, 2, 1, 3, 1, 1, 2, 1, 1, 3, 2, 1, 1, 2, 3, 1, 1, 1, 2, 1, 3, 1, 2, 1, 1, 2, 1, 3].map((w, i, all) => (
          <rect key={i} x={all.slice(0, i).reduce((a, b) => a + b + 2.6, 0)} width={w} height="22" />
        ))}
      </svg>
      <p className="mt-2 font-code">20418 0062 7</p>
    </div>
  </div>
);
// #endregion

export default defineDemo({
  controls: {
    thickness: { kind: "range", label: "Épaisseur", min: 0, max: 16, step: 1, value: 6, unit: "px" },
    tilt: { kind: "range", label: "Inclinaison", min: 0, max: 24, step: 1, value: 9, unit: "°" },
    sheen: { kind: "range", label: "Reflet", min: 0, max: 1, step: 0.05, value: 0.5 },
  },
  presets: [
    { label: "Carton", set: { thickness: 3, tilt: 7, sheen: 0.15 } },
    { label: "Plastique", set: { thickness: 6, tilt: 9, sheen: 0.5 } },
    { label: "Plaque", set: { thickness: 14, tilt: 14, sheen: 0.8 } },
  ],
  render: ({ thickness, tilt, sheen }) => (
    <InteractiveCard label="Carte de bibliothèque" front={FRONT} back={BACK} thickness={thickness} tilt={tilt} sheen={sheen} className="mb-10 aspect-[8/5] w-[min(26rem,76vw)]" />
  ),
  usage: ({ thickness, tilt, sheen }) => ({
    jsx: tag("InteractiveCard", [
      'label="Carte de bibliothèque"',
      "front={FRONT}",
      "back={BACK}",
      prop("thickness", thickness, 6),
      prop("tilt", tilt, 9),
      prop("sheen", sheen, 0.5),
      'className="aspect-[8/5] w-[min(26rem,76vw)]"',
    ]),
  }),
});
