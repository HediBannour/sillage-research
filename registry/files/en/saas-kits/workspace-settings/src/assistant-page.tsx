import { useState } from "react";
import { ConnectorList, type ConnectorAccess } from "@/components/sillage/agent-ui/connector-list";
import { MemoryList } from "@/components/sillage/agent-ui/memory-list";
import type { PageProps } from "./desk";
import { Denied, Heading, Setting } from "./ui";

/** What the assistant can touch, and what it remembers. */
export function AssistantPage({ space, desk, keep, may }: PageProps) {
  // A restored memory goes back to its place.
  const [order] = useState(() => space.memories.map((m) => m.id));
  const setTool = (id: string, access: ConnectorAccess | null) => keep(desk.setTool(id, access), (s, tool) => ({ ...s, tools: s.tools.map((t) => (t.id === id ? tool : t)) }));
  const settle = (id: string, text: string, source: string) => keep(desk.editMemory(id, text), (s) => ({ ...s, memories: s.memories.map((m) => (m.id === id ? { ...m, text, source, guessed: false } : m)) }));
  return (
    <>
      <Heading title="Assistant">It only reads what you open to it, and you can correct everything it remembers.</Heading>
      {may("shape") ? (
        <>
          <Setting id="assistant/tools" title="Its tools" titled>
            <ConnectorList label="What it can read or change" items={space.tools} onConnect={(id) => setTool(id, "read")} onAccess={setTool} onDisconnect={(id) => setTool(id, null)} />
          </Setting>
          <Setting id="assistant/memory" title="Its memory" titled>
            <MemoryList
              label="What it remembers about the workspace"
              items={space.memories}
              paused={space.forgetful}
              onPausedChange={(forgetful) => keep(desk.save({ forgetful }), (s) => ({ ...s, forgetful }))}
              onForget={(id) => keep(desk.editMemory(id, null), (s) => ({ ...s, memories: s.memories.filter((m) => m.id !== id) }))}
              onRestore={(memory) => keep(desk.editMemory(memory.id, memory.text), (s) => ({ ...s, memories: [...s.memories, memory].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) }))}
              onEdit={(id, text) => settle(id, text, "Corrected today")}
              onConfirm={(id) => settle(id, space.memories.find((m) => m.id === id)?.text ?? "", "Confirmed today")}
            />
          </Setting>
        </>
      ) : (
        <Denied space={space} desk={desk} right="shape" title="The assistant’s tools are restricted" />
      )}
    </>
  );
}
