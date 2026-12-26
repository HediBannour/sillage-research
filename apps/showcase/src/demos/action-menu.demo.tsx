import { useState } from "react";
import { ActionMenu } from "@/interactions/action-menu";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const ACTIONS = (say: (what: string) => void) => [
  [
    { id: "rename", label: "Renommer", keys: "F2", onSelect: () => say("Renommer") },
    { id: "copy", label: "Dupliquer", keys: "Ctrl D", onSelect: () => say("Dupliquer") },
    { id: "move", label: "Déplacer vers…", onSelect: () => say("Déplacer") },
  ],
  [{ id: "share", label: "Copier le lien", keys: "Ctrl L", onSelect: () => say("Copier le lien") }],
  [{ id: "delete", label: "Supprimer le devis", danger: true, onSelect: () => say("Supprimer") }],
];
// #endregion

function Row({ align, open, contained = open }: { align: "start" | "end"; open: boolean; contained?: boolean }) {
  const [said, setSaid] = useState("");
  return (
    <div className="grid h-80 w-64 content-start gap-3">
      <div className={align === "end" ? "justify-self-end" : ""}>
        <ActionMenu groups={ACTIONS(setSaid)} align={align} defaultOpen={open} contained={contained}>
          Devis 2026-118
          <svg viewBox="0 0 16 16" className="size-4 text-ink-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
        </ActionMenu>
      </div>
      <p role="status" className="text-sm text-ink-2">{said && `Choisi\u00a0: ${said}`}</p>
    </div>
  );
}

export default defineDemo({
  controls: { align: { kind: "select", label: "Alignement", options: ["start", "end"], value: "start" } },
  render: ({ align }, mini = false, live = false) => <Row align={align} open={mini && !live} contained={mini} />,
  act: async (hand) => {
    // D'un trait : appuyer, descendre, relâcher sur l'action.
    await hand.drag("button", [[0.3, 1.8], [0.34, 2.65], [0.3, 3.5], [0.34, 2.65]], { from: [0.3, 0.6], ms: 420 });
    await hand.wait(1000);
    await hand.press("button", [0.4, 0.6]);
    await hand.wait(350);
    await hand.over(["[role=menuitem]", 1], [0.3, 0.5]);
    await hand.over(["[role=menuitem]", 3], [0.32, 0.5]);
    await hand.wait(200);
    await hand.press(["[role=menuitem]", 0], [0.3, 0.5]);
    await hand.wait(900);
  },
  usage: ({ align }) => ({ jsx: tag("ActionMenu", ["groups={ACTIONS(console.log)}", prop("align", align, "start")], "Devis 2026-118") }),
});
