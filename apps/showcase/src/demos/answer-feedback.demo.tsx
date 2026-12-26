import { useState } from "react";
import { AnswerFeedback, type Feedback } from "@/agent-ui/answer-feedback";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const REASONS = [
  { id: "wrong", label: "C’est faux" },
  { id: "partial", label: "Il en manque" },
  { id: "source", label: "D’où ça vient\u00a0?" },
  { id: "form", label: "Trop long" },
];
/** Remplacez cette attente par votre appel. Une promesse rejetée garde ce qui a été écrit. */
const save = (fails: boolean) => new Promise<void>((done, fail) => setTimeout(() => (fails ? fail(new Error("réseau")) : done()), 500));
// #endregion

function Exchange({ fails }: { fails: boolean }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  return (
    <div className="grid w-[32rem] max-w-full gap-4 text-sm leading-6">
      <p className="max-w-[85%] justify-self-end rounded-panel bg-card px-4 py-2.5">Quand part la commande 2041&nbsp;?</p>
      <p>Demain matin. Il manquait un abat-jour, il est rentré à 16&nbsp;h&nbsp;12 et le colis est fermé. Le transporteur passe entre 8&nbsp;h et 10&nbsp;h.</p>
      <AnswerFeedback reasons={REASONS} value={feedback} onChange={(next) => save(fails).then(() => setFeedback(next))} className="-mt-1 -ms-2.5" />
    </div>
  );
}

export default defineDemo({
  controls: { fails: { kind: "toggle", label: "Le serveur refuse", value: false } },
  presets: [
    { label: "L’avis part", set: { fails: false } },
    { label: "Le serveur refuse", set: { fails: true } },
  ],
  render: ({ fails }) => <Exchange key={String(fails)} fails={fails} />,
  act: async (hand) => {
    await hand.press(["button", 1]);
    await hand.wait(900);
    await hand.press(["label", 1]);
    await hand.wait(250);
    await hand.type("textarea", "Le nom du transporteur.", 55);
    await hand.wait(200);
    await hand.press("button[type=submit]");
    await hand.wait(1900);
  },
  usage: ({ fails }) => ({
    hooks: "const [feedback, setFeedback] = useState<Feedback | null>(null);",
    jsx: tag("AnswerFeedback", ["reasons={REASONS}", "value={feedback}", `onChange={(next) => save(${fails}).then(() => setFeedback(next))}`]),
  }),
});
