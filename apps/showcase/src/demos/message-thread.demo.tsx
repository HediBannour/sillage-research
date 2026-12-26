import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageThread, type ThreadMessage } from "@/agent-ui/message-thread";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const HISTORY: ThreadMessage[] = [
  { id: "1", from: "user", text: "Pourquoi les remboursements ont-ils doublé en novembre\u00a0?", time: "09:41", day: "Aujourd’hui" },
  {
    id: "2",
    from: "agent",
    text: "Surtout à cause de la livraison. 184 dossiers sur 302 citent un retard, contre 61 en octobre.\n\nLe transporteur a changé le 4 novembre, et les retards commencent deux jours après.",
    time: "09:41",
  },
];
const ANSWER =
  "Je peux préparer trois choses, sans rien envoyer.\n\nUn message aux 38 clients dont le colis est encore en route, avec la nouvelle date prévue.\n\nUn geste commercial de 10 % pour les 12 commandes en retard de plus d’une semaine. Il coûterait 214 €.\n\nUne demande au transporteur\u00a0: son contrat prévoit une pénalité au-delà de cinq jours, et 96 colis sont dans ce cas.\n\nPar quoi voulez-vous commencer\u00a0?";

/** Un faux modèle : il répond par paquets de mots, puis s'arrête. */
function useConversation(start: readonly ThreadMessage[]) {
  const [messages, setMessages] = useState(start);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const answer = (before: readonly ThreadMessage[]) => {
    clearInterval(timer.current);
    const id = `a${before.length}`;
    const write = (text: string) => setMessages([...before, { id, from: "agent", text, time: "09:42", state: text === ANSWER ? "done" : "streaming" }]);
    let sent = 0;
    write("");
    timer.current = setInterval(() => {
      sent = Math.min(ANSWER.length, sent + 9);
      write(ANSWER.slice(0, sent));
      if (sent === ANSWER.length) clearInterval(timer.current);
    }, 60);
  };
  const ask = (text: string) => answer([...messages, { id: `u${messages.length}`, from: "user", text, time: "09:42" }]);
  const retry = (id: string) => answer(messages.slice(0, messages.findIndex((m) => m.id === id)));
  const edit = (id: string, text: string) => answer([...messages.slice(0, messages.findIndex((m) => m.id === id)), { id: `${id}b`, from: "user", text, time: "09:42" }]);
  return { messages, ask, retry, edit };
}

function Ask({ onAsk }: { onAsk: (text: string) => void }) {
  const [text, setText] = useState("");
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) onAsk(text.trim());
    setText("");
  };
  return (
    <form onSubmit={send} className="flex gap-2 border-t border-(--sr-rule) p-3">
      <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Votre message" placeholder="Et maintenant, que faire&nbsp;?" className="min-h-11 min-w-0 flex-1 rounded-(--sr-radius-control) bg-(--sr-card) px-4 outline-(--sr-mark) focus-visible:outline-2 pointer-coarse:text-base" />
      <button className="min-h-11 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 font-medium text-(--sr-on-mark)">Envoyer</button>
    </form>
  );
}
// #endregion

const NONE: ThreadMessage[] = [];
function Live({ history, mini }: { history: boolean; mini?: boolean }) {
  const { messages, ask, retry, edit } = useConversation(history ? HISTORY : NONE);
  return (
    <MessageThread
      label="Conversation avec l’agent"
      messages={messages}
      onRetry={retry}
      onEdit={edit}
      empty={<p className="text-(--sr-ink-2)">Posez une question sur vos commandes.</p>}
      footer={<Ask onAsk={ask} />}
      className={`${mini ? "h-[17rem] w-[43rem]" : "h-[30rem] w-[40rem]"} max-w-full rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface)`}
    />
  );
}

export default defineDemo({
  controls: { history: { kind: "toggle", label: "Déjà commencée", value: true } },
  render: ({ history }, mini) => <Live key={String(history)} history={history} mini={mini} />,
  act: async (hand) => {
    await hand.type("form input", "Que faire maintenant\u00a0?", 55);
    await hand.wait(250);
    await hand.press("form button");
    await hand.wait(1300);
    // La réponse passe sous le bord : on demande à la suivre.
    await hand.press("[role=log] + button");
    await hand.wait(3400);
  },
  usage: ({ history }) => ({
    hooks: `const { messages, ask, retry, edit } = useConversation(${history ? "HISTORY" : "[]"});`,
    jsx: tag("MessageThread", [
      prop("label", "Conversation avec l’agent"),
      "messages={messages}",
      "onRetry={retry}",
      "onEdit={edit}",
      "empty={<p>Posez une question sur vos commandes.</p>}",
      "footer={<Ask onAsk={ask} />}",
      'className="h-[30rem] w-[40rem] max-w-full rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface)"',
    ]),
  }),
});
