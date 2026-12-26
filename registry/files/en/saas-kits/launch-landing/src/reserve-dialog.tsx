import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/sillage/interactions/modal-dialog";
import { FORM, PLANS, type Offer } from "./content";

export interface ReserveDialogProps {
  open: boolean;
  onClose: () => void;
  offer: Offer;
  /** Identifier of the plan chosen in the grid. */
  plan: string | null;
  send: (email: string) => Promise<void>;
}

/** An address, and the promise of what will be done with it. */
export function ReserveDialog({ open, onClose, offer, plan, send }: ReserveDialogProps) {
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState<"idle" | "sending" | "done">("idle");
  const [problem, setProblem] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (phase === "sending") return;
    setPhase("sending");
    setProblem("");
    send(email).then(
      () => setPhase("done"),
      (error: unknown) => {
        setPhase("idle");
        setProblem(error instanceof Error ? error.message : FORM.failed);
      },
    );
  };
  return (
    <ModalDialog
      open={open}
      onOpenChange={onClose}
      title={phase === "done" ? FORM.done : offer.title}
      description={phase === "done" ? offer.sent(email) : offer.text(PLANS.find((p) => p.id === plan)?.name ?? null)}
    >
      {phase !== "done" && (
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-2 text-(length:--sr-text-sm)/[1.45]">
            {FORM.email}
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={FORM.example} aria-invalid={problem !== ""} className="min-h-11 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 placeholder:text-(--sr-ink-3) max-sm:text-(length:--sr-text-base)/[1.55]" />
          </label>
          {problem && <p role="alert" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
          <button type="submit" aria-busy={phase === "sending"} className="min-h-11 rounded-(--sr-radius-control) bg-(--sr-mark) px-5 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-on-mark) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-mark-hover)">
            {phase === "sending" ? FORM.sending : offer.send}
          </button>
        </form>
      )}
    </ModalDialog>
  );
}
