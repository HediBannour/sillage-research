import { useState } from "react";
import { DiffReview, type DiffHunk, type DiffVerdict } from "@/agent-ui/diff-review";
import { defineDemo } from "~/lib/demo";

// #region exemple
const HUNKS: DiffHunk[] = [
  {
    id: "cents",
    why: "Calculer en centimes, pour ne plus perdre un arrondi",
    start: 12,
    lines: [
      { kind: "same", text: "export function refund(invoice: Invoice, share: number) {" },
      { kind: "del", text: "  return invoice.total * share;" },
      { kind: "add", text: "  const cents = Math.round(invoice.total * 100 * share);" },
      { kind: "add", text: "  return cents / 100;" },
      { kind: "same", text: "}" },
    ],
  },
  {
    id: "guard",
    why: "Refuser un remboursement plus grand que la facture",
    start: 24,
    lines: [
      { kind: "same", text: "  const amount = refund(invoice, share);" },
      { kind: "add", text: "  if (amount > invoice.paid) throw new RefundError(\"montant\");" },
      { kind: "same", text: "  await ledger.credit(invoice.id, amount);" },
    ],
  },
];
// #endregion

function Review({ blank }: { blank?: boolean }) {
  const [verdicts, setVerdicts] = useState<Record<string, DiffVerdict | undefined>>(blank ? {} : { cents: "kept" });
  return <DiffReview file="src/billing/refunds.ts" hunks={HUNKS} verdicts={verdicts} onDecide={(id, v) => setVerdicts({ ...verdicts, [id]: v })} onApply={() => setVerdicts({})} className="w-[40rem] max-w-full" />;
}

export default defineDemo({
  controls: {},
  render: (_, __, live) => <Review blank={live} />,
  act: async (hand) => {
    await hand.press(["button", 0]);
    await hand.wait(600);
    await hand.press(["button", 3]);
    await hand.wait(800);
    await hand.press(["button", 2]);
    await hand.wait(600);
    await hand.press(["button", -1]);
    await hand.wait(1200);
  },
  usage: () => ({
    hooks: "const [verdicts, setVerdicts] = useState<Record<string, DiffVerdict | undefined>>({});",
    jsx: '<DiffReview\n  file="src/billing/refunds.ts"\n  hunks={HUNKS}\n  verdicts={verdicts}\n  onDecide={(id, verdict) => setVerdicts({ ...verdicts, [id]: verdict })}\n  onApply={() => console.log(verdicts)}\n  className="w-[40rem] max-w-full"\n/>',
  }),
});
