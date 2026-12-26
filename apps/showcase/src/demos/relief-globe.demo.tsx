import { ReliefGlobe, type GlobePoint } from "@/effects/relief-globe";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PORTS: GlobePoint[] = [
  { id: "agents", label: "Agents en cours", lat: 34, lon: -8 },
  { id: "traces", label: "Traces", lat: 8, lon: 38 },
  { id: "costs", label: "Coûts du mois", lat: -26, lon: 12 },
  { id: "approvals", label: "Demandes d’accord", lat: 46, lon: 62 },
  { id: "team", label: "Équipe", lat: -12, lon: -52 },
  { id: "log", label: "Journal", lat: 22, lon: 118 },
  { id: "keys", label: "Clés d’accès", lat: -34, lon: 160 },
  { id: "models", label: "Modèles", lat: 30, lon: -130 },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    spin: { kind: "range", label: "Rotation", min: 0, max: 24, step: 1, value: 6, unit: "°/s" },
    seed: { kind: "range", label: "Relief", min: 1, max: 40, step: 1, value: 7 },
  },
  presets: [
    { label: "Relief 7", set: { seed: 7 } },
    { label: "Relief 12", set: { seed: 12 } },
    { label: "Relief 23", set: { seed: 23 } },
    { label: "Relief 31", set: { seed: 31 } },
  ],
  render: ({ spin, seed }, mini) => <ReliefGlobe points={mini ? [] : PORTS} label="Accès rapides" spin={spin} seed={seed} className={mini ? "size-full" : "min-h-[30rem] w-full self-stretch"} />,
  usage: ({ spin, seed }) => ({
    jsx: tag("ReliefGlobe", ['label="Accès rapides"', "points={PORTS}", prop("spin", spin, 4), prop("seed", seed, 7), 'className="h-[36rem] w-full"']),
  }),
});
