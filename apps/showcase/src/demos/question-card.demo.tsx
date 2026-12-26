import { useState } from "react";
import { QuestionCard, type AgentQuestion } from "@/agent-ui/question-card";
import { defineDemo, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const QUESTIONS: AgentQuestion[] = [
  {
    id: "twins",
    text: "Que faire des 38 articles déjà en boutique\u00a0?",
    why: "Le fichier du fournisseur leur donne un autre prix.",
    options: [
      { id: "keep", label: "Garder vos prix", hint: "Le fichier est ignoré pour ces articles." },
      { id: "replace", label: "Prendre ceux du fichier", hint: "Les anciens restent dans l’historique." },
      { id: "ask", label: "Me les montrer un par un", hint: "Comptez dix minutes." },
    ],
    suggested: "keep",
  },
  {
    id: "columns",
    text: "Quelles informations reprendre\u00a0?",
    options: [
      { id: "names", label: "Noms et descriptions" },
      { id: "photos", label: "Photos", hint: "612 images, 1,2 Go à copier." },
      { id: "sizes", label: "Poids et dimensions" },
    ],
    many: true,
  },
  {
    id: "when",
    text: "Quand les mettre en vente\u00a0?",
    options: [
      { id: "draft", label: "Plus tard, en brouillon d’abord" },
      { id: "now", label: "Dès la fin de l’import" },
      { id: "monday", label: "Lundi à 8 h" },
    ],
    suggested: "draft",
  },
];
/** Remplacez cette attente par la reprise de votre agent. Une promesse rejetée garde les réponses dans la carte. */
const resume = (fails: boolean) => new Promise<void>((done, stop) => setTimeout(() => (fails ? stop(new Error("réseau")) : done()), 700));
// #endregion

function Import({ count, fails }: { count: number; fails: boolean }) {
  const [turn, setTurn] = useState(0);
  const [over, setOver] = useState(false);
  const work = async () => {
    await resume(fails);
    setOver(true);
  };
  return (
    <div className="w-full max-w-lg">
      <QuestionCard key={turn} agent="L’agent catalogue" questions={QUESTIONS.slice(0, count)} onAnswer={work} onDefer={work} />
      {over && (
        <Button
          look="quiet"
          className="mt-3"
          onClick={() => {
            setTurn(turn + 1);
            setOver(false);
          }}
        >
          Reposer la question
        </Button>
      )}
    </div>
  );
}

export default defineDemo({
  controls: {
    count: { kind: "range", label: "Questions", min: 1, max: 3, step: 1, value: 3 },
    fails: { kind: "toggle", label: "L’envoi échoue", value: false },
  },
  presets: [
    { label: "Trois questions", set: { count: 3, fails: false } },
    { label: "Une seule", set: { count: 1, fails: false } },
  ],
  render: ({ count, fails }) => <Import key={`${count}${fails}`} count={count} fails={fails} />,
  act: async (hand) => {
    const pick = (rank: number) => hand.press(["[data-here] label", rank], [0.4, 0.5]);
    await pick(0);
    await hand.wait(350);
    await hand.press("button[type=submit]");
    await hand.wait(700);
    await pick(0);
    await pick(1);
    await hand.wait(250);
    await hand.press("button[type=submit]");
    await hand.wait(700);
    await pick(2);
    await hand.wait(250);
    await hand.press("button[type=submit]");
    await hand.wait(2200);
  },
  usage: ({ count, fails }) => ({
    jsx: tag("QuestionCard", ['agent="L’agent catalogue"', count === 3 ? "questions={QUESTIONS}" : `questions={QUESTIONS.slice(0, ${count})}`, `onAnswer={() => resume(${fails})}`, `onDefer={() => resume(${fails})}`, 'className="max-w-lg"']),
  }),
});
