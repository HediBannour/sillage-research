import { OrbitalRings, type OrbitalRing } from "@/effects/orbital-rings";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless, useBeat } from "~/vignettes/beat";

// #region exemple
const STAGES: Record<"work" | "blocked" | "finished", OrbitalRing[]> = {
  work: [
    { id: "read", label: "Lire le dépôt", value: 1, state: "done" },
    { id: "write", label: "Écrire le correctif", value: 0.64 },
    { id: "test", label: "Lancer les tests", value: 0.22 },
    { id: "review", label: "Préparer la revue", value: 0, state: "waiting" },
  ],
  blocked: [
    { id: "read", label: "Lire le dépôt", value: 1, state: "done" },
    { id: "write", label: "Écrire le correctif", value: 1, state: "done" },
    { id: "test", label: "Lancer les tests", value: 0.41, state: "error" },
    { id: "review", label: "Préparer la revue", value: 0, state: "waiting" },
  ],
  finished: [
    { id: "read", label: "Lire le dépôt", value: 1, state: "done" },
    { id: "write", label: "Écrire le correctif", value: 1, state: "done" },
    { id: "test", label: "Lancer les tests", value: 1, state: "done" },
    { id: "review", label: "Préparer la revue", value: 1, state: "done" },
  ],
};
// #endregion

/** Dans une carte, le travail avance : une tâche finie allume la suivante. `at` : l'avancement de chacune, de l'intérieur vers l'extérieur. */
const STEPS = [
  [0.45, 0, 0, 0],
  [1, 0.2, 0, 0],
  [1, 0.64, 0.22, 0],
  [1, 1, 0.55, 0],
  [1, 1, 1, 0.4],
  [1, 1, 1, 1],
];
function Progress({ seen, ...options }: { seen: boolean; spread: number; speed: number }) {
  const at = STEPS[useBeat(seen, [1500, 1500, 1500, 1500, 1500, 2600], 2)] ?? [];
  const rings = STAGES.work.map((ring, i): OrbitalRing => {
    const value = at[i] ?? 0;
    return { ...ring, value, state: value >= 1 ? "done" : value > 0 ? "running" : "waiting" };
  });
  return <OrbitalRings label="Avancement du correctif" rings={rings} {...options} className="-my-8 max-md:[&>ul]:sr-only" />;
}

export default defineDemo({
  controls: {
    stage: { kind: "select", label: "État", options: ["work", "blocked", "finished"], value: "work" },
    spread: { kind: "range", label: "Écart", min: 0, max: 1, step: 0.05, value: 0.6 },
    speed: { kind: "range", label: "Vitesse", min: 0, max: 3, step: 0.1, value: 1 },
  },
  presets: [
    { label: "En cours", set: { stage: "work" } },
    { label: "Bloqué", set: { stage: "blocked" } },
    { label: "Terminé", set: { stage: "finished" } },
  ],
  // Les anneaux penchent vers la main.
  act: endless((hand) => hand.trace("div > div", [[0.2, 0.5], [0.42, 0.16], [0.82, 0.3], [0.8, 0.76], [0.4, 0.84], [0.24, 0.4]], 6400)),
  render: ({ stage, spread, speed }, mini, _live, seen = false) => mini ? <Progress seen={seen} spread={spread} speed={speed * 1.6} /> : <OrbitalRings label="Avancement du correctif" rings={STAGES[stage]} spread={spread} speed={speed} />,
  usage: ({ stage, spread, speed }) => ({
    jsx: tag("OrbitalRings", ['label="Avancement du correctif"', `rings={STAGES.${stage}}`, prop("spread", spread, 0.6), prop("speed", speed, 1)]),
  }),
});
