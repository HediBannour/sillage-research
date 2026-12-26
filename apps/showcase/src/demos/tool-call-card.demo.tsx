import { useState } from "react";
import { ToolCallCard } from "@/agent-ui/tool-call-card";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const RESULT = `4 commandes en retard
CMD-20418   Lyon        prévue le 17/12   transporteur : aucune prise en charge
CMD-20433   Nantes      prévue le 18/12   transporteur : adresse incomplète
CMD-20440   Lille       prévue le 18/12   transporteur : en agence
CMD-20451   Marseille   prévue le 19/12   transporteur : aucune prise en charge`;
// #endregion

function Calls({ status, defaultOpen, alone }: { status: "queued" | "running" | "success" | "error"; defaultOpen: boolean; alone?: boolean }) {
  const [started, setStarted] = useState(() => Date.now());
  const [retried, setRetried] = useState(false);
  const live = status === "error" && retried ? "running" : status;
  return (
    <div className={`flex flex-col gap-2 ${alone ? "w-[32rem]" : "w-full max-w-xl"}`}>
      {!alone && <ToolCallCard name="read_file" status="success" args={{ path: "src/server/billing/workers/late-orders-notifier.ts" }} durationMs={38} result="184 lignes lues" />}
      <ToolCallCard
        key={`${status}${String(defaultOpen)}`}
        name="search_orders"
        status={live}
        args={{ status: "late", since: "2026-12-15", limit: 20 }}
        startedAt={started}
        durationMs={live === "success" ? 412 : live === "error" ? 5000 : undefined}
        result={live === "success" ? RESULT : undefined}
        error="La base de commandes n'a pas répondu en 5 s. Rien n'a été modifié."
        onRetry={() => {
          setStarted(Date.now());
          setRetried(true);
        }}
        defaultOpen={defaultOpen}
      />
    </div>
  );
}

export default defineDemo({
  controls: {
    status: { kind: "select", label: "État", options: ["queued", "running", "success", "error"], value: "success" },
    defaultOpen: { kind: "toggle", label: "Ouverte", value: true },
  },
  presets: [
    { label: "En file", set: { status: "queued", defaultOpen: true } },
    { label: "En cours", set: { status: "running", defaultOpen: true } },
    { label: "Réussi", set: { status: "success", defaultOpen: true } },
    { label: "Échoué", set: { status: "error", defaultOpen: true } },
  ],
  render: ({ status, defaultOpen }, mini) => <Calls key={status} status={status} defaultOpen={defaultOpen} alone={mini} />,
  usage: ({ status, defaultOpen }) => ({
    hooks: status === "running" ? "const [startedAt] = useState(() => Date.now());" : undefined,
    jsx: tag("ToolCallCard", [
      'name="search_orders"',
      prop("status", status),
      'args={{ status: "late", since: "2026-12-15", limit: 20 }}',
      ...(status === "success"
        ? ["durationMs={412}", "result={RESULT}"]
        : status === "error"
          ? ["durationMs={5000}", 'error="La base de commandes n’a pas répondu en 5 s. Rien n’a été modifié."', "onRetry={() => location.reload()}"]
          : status === "running"
            ? ["startedAt={startedAt}"]
            : []),
      prop("defaultOpen", defaultOpen, false),
      'className="w-full max-w-xl"',
    ]),
  }),
});
