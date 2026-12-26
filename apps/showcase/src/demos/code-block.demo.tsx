import { CodeBlock } from "@/agent-ui/code-block";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const SAMPLES = {
  tsx: {
    name: "src/billing/refund.tsx",
    marks: "9-11",
    code: `import { useState } from "react";
import { money, type Invoice } from "./invoice";

/** Rend une part de la facture, jamais plus que ce qui a été payé. */
export function Refund({ invoice, onSend }: { invoice: Invoice; onSend: (cents: number) => Promise<void> }) {
  const [share, setShare] = useState(1);
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  // On calcule en centimes : 0.1 + 0.2 ne tombe pas juste.
  const cents = Math.round(invoice.paid * 100 * share);
  const allowed = cents > 0 && cents <= invoice.paid * 100;
  const label = \`Rembourser \${money(cents / 100)}\`;

  async function send() {
    setState("sending");
    try {
      await onSend(cents);
      setState("idle");
    } catch {
      setState("failed");
    }
  }
  return (
    <form action={send}>
      <input type="range" min={0} max={1} step={0.05} value={share} onChange={(e) => setShare(Number(e.target.value))} />
      <button disabled={!allowed || state === "sending"}>{label}</button>
    </form>
  );
}`,
  },
  python: {
    name: "agents/refunds.py",
    marks: "8",
    code: `@agent.tool
async def refund(ctx: Context, invoice_id: str, cents: int) -> Receipt:
    """Rembourse un client. Au-delà de 100 €, demande un accord."""
    invoice = await ctx.store.invoice(invoice_id)
    if cents > invoice.paid_cents:
        raise ToolError("Le montant dépasse ce qui a été payé.")
    if cents > 10_000:
        await ctx.ask_human(f"Rembourser {cents / 100:.2f} € à {invoice.customer} ?")
    return await ctx.bank.credit(invoice.customer, cents, key=f"refund-{invoice_id}")`,
  },
  sql: {
    name: "reports/refunds.sql",
    marks: "",
    code: `-- Les remboursements du mois, par motif
select reason, count(*) as total, sum(cents) / 100.0 as euros
from refunds
where created_at >= date_trunc('month', now())
  and status = 'paid'
group by reason
having count(*) > 1
order by euros desc
limit 10;`,
  },
  bash: {
    name: "Terminal",
    marks: "",
    code: `# Rejoue le dernier remboursement, sans l'envoyer
export API_URL="https://api.example.com/v1"
curl --fail-with-body -X POST "$API_URL/refunds" \\
  -H "Idempotency-Key: refund-118" \\
  --json '{ "invoice": "inv_118", "cents": 12900, "dry_run": true }'`,
  },
};
// #endregion

export default defineDemo({
  controls: {
    lang: { kind: "select", label: "Langage", options: ["tsx", "python", "sql", "bash"], value: "tsx" },
    marks: { kind: "toggle", label: "Lignes montrées du doigt", value: true },
    fold: { kind: "range", label: "Replié après", min: 0, max: 24, step: 1, value: 12, unit: "lignes" },
  },
  render: ({ lang, marks, fold }, mini) => {
    const sample = SAMPLES[lang];
    return <CodeBlock key={lang} lang={lang} code={sample.code} name={sample.name} marks={marks ? sample.marks : undefined} fold={mini ? 9 : fold} className="w-[42rem] max-w-full" />;
  },
  act: async (hand) => {
    // Des lignes se choisissent par leur numéro : « Copier » n'emporte qu'elles.
    await hand.drag('[data-line="2"] > span', [0.5, 0.5], { on: '[data-line="6"] > span', ms: 1100 });
    await hand.wait(1100);
    // Les longues lignes passent à la ligne.
    await hand.press(["button", 0]);
    await hand.wait(1300);
    await hand.press(["button", 0]);
    await hand.press("button[aria-expanded]");
    await hand.scroll((scene) => scene.closest("[data-plate]"), 1, 2200);
    await hand.wait(500);
    // Replié, le bouton reste sous le doigt.
    await hand.press("button[aria-expanded]");
    await hand.wait(900);
  },
  usage: ({ lang, marks, fold }) => ({
    jsx: tag("CodeBlock", [
      `lang="${lang}"`,
      `name={SAMPLES.${lang}.name}`,
      `code={SAMPLES.${lang}.code}`,
      marks && SAMPLES[lang].marks ? `marks="${SAMPLES[lang].marks}"` : "",
      prop("fold", fold, 18),
      'className="w-[42rem] max-w-full"',
    ]),
  }),
});
