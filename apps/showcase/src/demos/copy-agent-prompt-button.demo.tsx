import { buildAgentPrompt, CopyAgentPromptButton } from "@/interactions/copy-agent-prompt-button";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PROMPT = buildAgentPrompt({
  task: "Ajoute un filtre de période au tableau de bord des ventes.",
  usage: '<FluidSegmentedControl label="Période" options={periods} value={period} onChange={setPeriod} />',
  rules: ["Ne change pas la requête existante, passe seulement la période en paramètre.", "Garde la sélection dans l’adresse de la page."],
});
// #endregion

export default defineDemo({
  controls: { preview: { kind: "toggle", label: "Aperçu", value: true } },
  render: ({ preview }) => <CopyAgentPromptButton prompt={PROMPT} preview={preview} />,
  usage: ({ preview }) => ({ jsx: tag("CopyAgentPromptButton", ["prompt={PROMPT}", prop("preview", preview, true)]) }),
});
