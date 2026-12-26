import { useState } from "react";
import { MemoryList, type Memory } from "@/agent-ui/memory-list";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const MEMORIES: Memory[] = [
  { id: "tone", text: "Vous tutoyez les clients, sauf dans le premier message.", source: "Dit par vous le 3 mars", href: "https://caldera.example/chats/218" },
  { id: "noon", text: "Vos devis doivent partir avant midi.", source: "Vu dans 14 envois sur 15", guessed: true },
  { id: "carrier", text: "Le lundi, les colis partent avec Transports Morel.", source: "Dit par vous le 12 mars", href: "https://caldera.example/chats/241" },
  { id: "place", text: "Votre atelier est à Lyon.", source: "Lu dans une adresse de livraison", guessed: true },
];
/** Remplacez cette attente par votre appel. Une promesse rejetée laisse la phrase comme elle était. */
const answer = (fails: boolean) => new Promise<void>((done, stop) => setTimeout(() => (fails ? stop(new Error("réseau")) : done()), 600));
// #endregion

function Kept({ fails }: { fails: boolean }) {
  const [memories, setMemories] = useState(MEMORIES);
  const [paused, setPaused] = useState(false);
  const change = async (next: (all: Memory[]) => Memory[]) => {
    await answer(fails);
    setMemories(next);
  };
  return (
    <MemoryList
      label="Ce que l’assistant retient de vous"
      items={memories}
      onForget={(id) => change((all) => all.filter((one) => one.id !== id))}
      onRestore={(memory) => change((all) => MEMORIES.filter((one) => one.id === memory.id || all.some((kept) => kept.id === one.id)).map((one) => all.find((kept) => kept.id === one.id) ?? memory))}
      onEdit={(id, text) => change((all) => all.map((one) => (one.id === id ? { ...one, text, source: "Écrit par vous aujourd’hui", href: undefined, guessed: false } : one)))}
      onConfirm={(id) => change((all) => all.map((one) => (one.id === id ? { ...one, source: "Confirmé par vous aujourd’hui", guessed: false } : one)))}
      paused={paused}
      onPausedChange={setPaused}
      className="max-w-xl"
    />
  );
}

export default defineDemo({
  controls: { fails: { kind: "toggle", label: "Le service ne répond pas", value: false } },
  presets: [
    { label: "Tout répond", set: { fails: false } },
    { label: "Rien ne répond", set: { fails: true } },
  ],
  render: ({ fails }) => <Kept key={String(fails)} fails={fails} />,
  act: async (hand) => {
    await hand.press(["button", 3]);
    await hand.wait(1300);
    await hand.press(["button", 2]);
    await hand.wait(1700);
    await hand.press(["li button", 0]);
    await hand.wait(1300);
  },
  usage: ({ fails }) => ({
    hooks: `const [memories, setMemories] = useState(MEMORIES);\nconst [paused, setPaused] = useState(false);\nconst change = async (next: (all: Memory[]) => Memory[]) => {\n  await answer(${fails});\n  setMemories(next);\n};`,
    jsx: tag("MemoryList", [
      'label="Ce que l’assistant retient de vous"',
      "items={memories}",
      "onForget={(id) => change((all) => all.filter((one) => one.id !== id))}",
      "onRestore={(memory) => change((all) => [...all, memory])}",
      "onEdit={(id, text) => change((all) => all.map((one) => (one.id === id ? { ...one, text, guessed: false } : one)))}",
      "onConfirm={(id) => change((all) => all.map((one) => (one.id === id ? { ...one, guessed: false } : one)))}",
      "paused={paused}",
      "onPausedChange={setPaused}",
      'className="max-w-xl"',
    ]),
  }),
});
