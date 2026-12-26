import { StateButton } from "@/interactions/state-button";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const WORDS_OF_BUTTON = { idle: "Envoyer la facture", loading: "Envoi en cours", success: "Facture envoyée", error: "Échec, réessayer", undo: "Annuler" };
/** Remplacez cette attente par votre appel. Une promesse rejetée affiche l'échec. */
const send = (fails: boolean) => new Promise<void>((done, fail) => setTimeout(() => (fails ? fail(new Error("réseau")) : done()), 1400));
// #endregion

export default defineDemo({
  controls: {
    fails: { kind: "toggle", label: "Simuler un échec", value: false },
    undoFor: { kind: "range", label: "Temps pour annuler", min: 2000, max: 10000, step: 500, value: 5000, unit: "ms" },
  },
  presets: [
    { label: "Tout va bien", set: { fails: false } },
    { label: "Le réseau tombe", set: { fails: true } },
  ],
  render: ({ fails, undoFor }) => <StateButton key={String(fails)} labels={WORDS_OF_BUTTON} onAction={() => send(fails)} onUndo={() => undefined} undoFor={undoFor} />,
  act: async (hand) => {
    await hand.press("button");
    await hand.wait(2700);
    // Partie, et encore rattrapable.
    await hand.press(["button", -1]);
    await hand.wait(1100);
  },
  usage: ({ fails, undoFor }) => ({
    jsx: tag("StateButton", ["labels={WORDS_OF_BUTTON}", `onAction={() => send(${fails})}`, "onUndo={() => undefined}", prop("undoFor", undoFor, 5000)]),
  }),
});
