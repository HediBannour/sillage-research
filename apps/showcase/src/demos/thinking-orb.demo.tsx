import { ThinkingOrb, type OrbState } from "@/effects/thinking-orb";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const STEP: Record<OrbState, string> = {
  idle: "En attente d’une consigne",
  listening: "Vous écoute",
  thinking: "Lit 14 fichiers de src/billing",
  responding: "Rédige la réponse",
  done: "3 corrections proposées",
  error: "Accès refusé à la base de test",
};
// #endregion

export default defineDemo({
  controls: {
    state: { kind: "select", label: "État", options: ["idle", "listening", "thinking", "responding", "done", "error"], value: "thinking" },
    size: { kind: "range", label: "Taille", min: 24, max: 440, step: 4, value: 320, unit: "px" },
    showLabel: { kind: "toggle", label: "Libellé visible", value: false },
  },
  presets: [
    { label: "idle", set: { state: "idle" } },
    { label: "listening", set: { state: "listening" } },
    { label: "thinking", set: { state: "thinking" } },
    { label: "responding", set: { state: "responding" } },
    { label: "done", set: { state: "done" } },
    { label: "error", set: { state: "error" } },
  ],
  render: ({ state, size, showLabel }) => <ThinkingOrb state={state} size={size} showLabel={showLabel} labels={STEP} className="flex-col" />,
  usage: ({ state, size, showLabel }) => ({
    jsx: tag("ThinkingOrb", [prop("state", state, "idle"), prop("size", size, 96), prop("showLabel", showLabel, false), "labels={STEP}", 'className="flex-col"']),
  }),
});
