import { useState } from "react";
import { ModalDialog } from "@/interactions/modal-dialog";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

function Closing({ light, start, mini }: { light: boolean; start: boolean; mini: boolean }) {
  const [open, setOpen] = useState(start);
  const close = () => setOpen(false);
  return (
    <div className={`relative grid h-80 w-[34rem] max-w-full content-end justify-items-start overflow-hidden rounded-panel ${mini ? "" : "border border-rule"} p-6`}>
      <Button onClick={() => setOpen(true)}>Clore l’exercice 2025</Button>
      <ModalDialog
        contained
        open={open}
        onOpenChange={setOpen}
        light={light}
        title="Clore l’exercice 2025&nbsp;?"
        description="Les 214 écritures deviennent définitives. Vous pourrez toujours les lire et les exporter."
        actions={
          <>
            <Button look="quiet" onClick={close}>Pas maintenant</Button>
            <Button look="primary" onClick={close}>Clore l’exercice</Button>
          </>
        }
      />
    </div>
  );
}

export default defineDemo({
  controls: { light: { kind: "toggle", label: "Un clic à côté ferme", value: true } },
  render: ({ light }, mini = false, live = false) => <Closing light={light} start={mini && !live} mini={mini} />,
  act: async (hand) => {
    await hand.press("button");
    await hand.wait(1300);
    await hand.press(["dialog button", 1]);
    await hand.wait(700);
    await hand.press("button");
    await hand.wait(1100);
    await hand.press(["dialog button", 2]);
    await hand.wait(800);
  },
  usage: ({ light }) => ({
    hooks: "const [open, setOpen] = useState(false);",
    jsx: `<div>\n  <button type="button" onClick={() => setOpen(true)} className="min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 text-sm font-medium">\n    Clore l’exercice 2025\n  </button>\n${tag("ModalDialog", ["open={open}", "onOpenChange={setOpen}", prop("light", light, true), 'title="Clore l’exercice 2025 ?"', 'description="Les 214 écritures deviennent définitives. Vous pourrez toujours les lire et les exporter."', 'actions={<button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 text-sm font-medium text-(--sr-on-mark)">Clore l’exercice</button>}']).replace(/^(?=.)/gm, "  ")}\n</div>`,
  }),
});
