import { useState } from "react";
import { AgentInbox, type InboxItem } from "@/agent-ui/agent-inbox";
import { defineDemo } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const MESSAGES: InboxItem[] = [
  { id: "notes", agent: "Notes de version", kind: "done", title: "Le résumé de la version 3.2 est prêt", detail: "Onze changements, dont un qui demande une migration.", age: "2 min" },
  { id: "credit", agent: "Facturation", kind: "approval", title: "Émettre un avoir de 214 € à l’Imprimerie du Quai", detail: "La remise de février n’avait pas été appliquée. L’avoir partira par courriel, il ne pourra pas être repris.", age: "4 min", answers: ["Émettre l’avoir", "Refuser"] },
  { id: "tone", agent: "Traduction", kind: "question", title: "Tutoyer ou vouvoyer dans la version italienne\u00a0?", detail: "Le site français vouvoie. Les trois concurrents italiens tutoient.", age: "11 min", answers: ["Vouvoyer", "Tutoyer"] },
  { id: "tests", agent: "Tests", kind: "failed", title: "Deux tests échouent dans refunds.test.ts", detail: "L’arrondi a changé après la mise à jour de la bibliothèque de dates.", age: "18 min" },
];
// #endregion

function Desk() {
  const [items, setItems] = useState(MESSAGES);
  const drop = (id: string) => setItems((all) => all.filter((i) => i.id !== id));
  return (
    <div className="min-h-96 w-[31rem] max-w-full">
      <AgentInbox items={items} onAnswer={drop} onArchive={drop} />
      {items.length === 0 && <Button className="mt-4" onClick={() => setItems(MESSAGES)}>Remettre les messages</Button>}
    </div>
  );
}

export default defineDemo({
  controls: {},
  render: () => <Desk />,
  act: async (hand) => {
    for (const rank of [1, 1, 1]) {
      await hand.press(["ul button", rank]);
      await hand.wait(1000);
    }
  },
  usage: () => ({
    hooks: "const [items, setItems] = useState(MESSAGES);\nconst drop = (id: string) => setItems((all) => all.filter((i) => i.id !== id));",
    jsx: '<AgentInbox items={items} onAnswer={drop} onArchive={drop} className="w-[31rem] max-w-full" />',
  }),
});
