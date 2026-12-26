import { useState } from "react";
import { CommandPalette, type Command } from "@/interactions/command-palette";
import { defineDemo, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const ACTIONS: Omit<Command, "onSelect">[] = [
  { id: "new-invoice", label: "Créer une facture", group: "Actions", keywords: ["nouvelle", "facturer"], hint: "F" },
  { id: "remind", label: "Relancer un client", group: "Actions", keywords: ["impayé", "retard"] },
  { id: "export", label: "Exporter le grand livre", group: "Actions", keywords: ["comptable", "csv", "fec"] },
  { id: "clients", label: "Clients", group: "Aller à", keywords: ["contacts", "crm"] },
  { id: "quotes", label: "Devis en attente", group: "Aller à", keywords: ["propositions"] },
  { id: "vat", label: "Déclaration de TVA", group: "Aller à", keywords: ["impôts", "taxe"] },
  { id: "settings", label: "Réglages de l’entreprise", group: "Aller à", keywords: ["préférences", "logo", "siret"] },
];
// #endregion

function Palette() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const commands = ACTIONS.map((a) => ({ ...a, onSelect: () => setLast(a.label) }));
  return (
    <div className="flex flex-col items-center gap-5">
      <Button look="primary" onClick={() => setOpen(true)}>Ouvrir la palette</Button>
      <p aria-live="polite" className="text-sm text-ink-2">{last ? `Lancé\u00a0: ${last}` : "Essayer «\u00a0impaye\u00a0» ou «\u00a0gl\u00a0»"}</p>
      {/* Le site écoute déjà Ctrl + K : la démo n'ajoute pas un second écouteur. */}
      <CommandPalette open={open} onOpenChange={setOpen} commands={commands} hotkey={null} />
    </div>
  );
}

export default defineDemo({
  controls: {},
  render: () => <Palette />,
  usage: () => ({
    hooks: 'const [open, setOpen] = useState(false);\nconst [last, setLast] = useState("");\nconst commands = ACTIONS.map((a) => ({ ...a, onSelect: () => setLast(a.label) }));',
    jsx: `<button type="button" onClick={() => setOpen(true)} className="rounded-(--sr-radius-control) bg-(--sr-mark) px-4 py-2.5 text-sm font-medium text-(--sr-on-mark)">\n  {last || "Ouvrir la palette (Ctrl K)"}\n</button>\n${tag("CommandPalette", ["open={open}", "onOpenChange={setOpen}", "commands={commands}"])}`,
  }),
});
