import { useState } from "react";
import { ConnectorList, type ConnectorAccess } from "@/components/sillage/agent-ui/connector-list";
import { MemoryList } from "@/components/sillage/agent-ui/memory-list";
import type { PageProps } from "./desk";
import { Denied, Heading, Setting } from "./ui";

/** Ce que l'assistant peut toucher, et ce qu'il retient. */
export function AssistantPage({ space, desk, keep, may }: PageProps) {
  // Un souvenir remis retrouve sa place.
  const [order] = useState(() => space.memories.map((m) => m.id));
  const setTool = (id: string, access: ConnectorAccess | null) => keep(desk.setTool(id, access), (s, tool) => ({ ...s, tools: s.tools.map((t) => (t.id === id ? tool : t)) }));
  const settle = (id: string, text: string, source: string) => keep(desk.editMemory(id, text), (s) => ({ ...s, memories: s.memories.map((m) => (m.id === id ? { ...m, text, source, guessed: false } : m)) }));
  return (
    <>
      <Heading title="Assistant">Il ne lit que ce que vous lui ouvrez, et vous pouvez corriger tout ce qu’il retient.</Heading>
      {may("shape") ? (
        <>
          <Setting id="assistant/tools" title="Ses outils" titled>
            <ConnectorList label="Ce qu’il peut lire ou modifier" items={space.tools} onConnect={(id) => setTool(id, "read")} onAccess={setTool} onDisconnect={(id) => setTool(id, null)} />
          </Setting>
          <Setting id="assistant/memory" title="Sa mémoire" titled>
            <MemoryList
              label="Ce qu’il retient de l’espace"
              items={space.memories}
              paused={space.forgetful}
              onPausedChange={(forgetful) => keep(desk.save({ forgetful }), (s) => ({ ...s, forgetful }))}
              onForget={(id) => keep(desk.editMemory(id, null), (s) => ({ ...s, memories: s.memories.filter((m) => m.id !== id) }))}
              onRestore={(memory) => keep(desk.editMemory(memory.id, memory.text), (s) => ({ ...s, memories: [...s.memories, memory].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) }))}
              onEdit={(id, text) => settle(id, text, "Corrigé aujourd’hui")}
              onConfirm={(id) => settle(id, space.memories.find((m) => m.id === id)?.text ?? "", "Confirmé aujourd’hui")}
            />
          </Setting>
        </>
      ) : (
        <Denied space={space} desk={desk} right="shape" title="Les outils de l’assistant sont réservés" />
      )}
    </>
  );
}
