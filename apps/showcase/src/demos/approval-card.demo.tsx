import { useState } from "react";
import { ApprovalCard, type ApprovalStatus } from "@/agent-ui/approval-card";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const SAFE = [
  { label: "Destinataires", value: "Garage Morel, Atelier du Quai, Boulangerie Pons" },
  { label: "Montant dû", value: "2 318,40 € en tout" },
  { label: "Modèle", value: "Première relance, ton courtois" },
];
const FINAL = [
  { label: "Table", value: "invoices, statut brouillon, avant le 1er janvier 2025" },
  { label: "Lignes", value: "412" },
  { label: "Sauvegarde", value: "Dernière copie\u00a0: hier, 23 h 10" },
];
// #endregion

function Request({ reversible }: { reversible: boolean }) {
  const [state, setState] = useState<{ status: ApprovalStatus; note: string }>({ status: "pending", note: "" });
  return (
    <div className="w-full max-w-lg">
      <ApprovalCard
        agent="L’agent facturation"
        title={reversible ? "Relancer 3 clients par e-mail" : "Supprimer 412 factures brouillon de 2024"}
        effects={reversible ? SAFE : FINAL}
        reversible={reversible}
        status={state.status}
        decidedNote={state.note}
        onApprove={(scope) => setState({ status: "approved", note: scope === "session" ? "pour toute la session" : "une seule fois" })}
        onDeny={(reason) => setState({ status: "denied", note: reason ? `Consigne transmise\u00a0: «\u00a0${reason}\u00a0»` : "sans consigne" })}
      />
      {state.status !== "pending" && (
        <Button look="quiet" className="mt-3" onClick={() => setState({ status: "pending", note: "" })}>Rejouer la demande</Button>
      )}
    </div>
  );
}

export default defineDemo({
  controls: { reversible: { kind: "toggle", label: "Action réversible", value: false } },
  presets: [
    { label: "Définitive", set: { reversible: false } },
    { label: "Réversible", set: { reversible: true } },
  ],
  render: ({ reversible }) => <Request key={String(reversible)} reversible={reversible} />,
  usage: ({ reversible }) => ({
    hooks: 'const [status, setStatus] = useState<ApprovalStatus>("pending");',
    jsx: tag("ApprovalCard", [
      'agent="L’agent facturation"',
      `title="${reversible ? "Relancer 3 clients par e-mail" : "Supprimer 412 factures brouillon de 2024"}"`,
      `effects={${reversible ? "SAFE" : "FINAL"}}`,
      prop("reversible", reversible, true),
      "status={status}",
      'onApprove={() => setStatus("approved")}',
      'onDeny={() => setStatus("denied")}',
      'className="w-full max-w-lg"',
    ]),
  }),
});
