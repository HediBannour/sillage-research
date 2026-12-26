import { useState, type FormEvent } from "react";
import { ModalDialog } from "@/interactions/modal-dialog";
import { FORM, PLANS, type Offer } from "./content";

export interface ReserveDialogProps {
  open: boolean;
  onClose: () => void;
  offer: Offer;
  /** Identifiant de l'offre choisie dans la grille. */
  plan: string | null;
  send: (email: string) => Promise<void>;
}

/** Une adresse, et la promesse de ce que l'on en fera. */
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
          <label className="grid gap-2 text-sm">
            {FORM.email}
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={FORM.example} aria-invalid={problem !== ""} className="min-h-11 rounded-control border border-edge bg-card px-3 placeholder:text-ink-3 max-sm:text-base" />
          </label>
          {problem && <p role="alert" className="text-sm text-bad">{problem}</p>}
          <button type="submit" aria-busy={phase === "sending"} className="min-h-11 rounded-control bg-mark px-5 text-sm font-medium text-on-mark transition-colors duration-(--sr-dur-quick) hover:bg-mark-hover">
            {phase === "sending" ? FORM.sending : offer.send}
          </button>
        </form>
      )}
    </ModalDialog>
  );
}
