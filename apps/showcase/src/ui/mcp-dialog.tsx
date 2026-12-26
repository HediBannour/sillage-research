import { ModalDialog } from "@/interactions/modal-dialog";
import { Link } from "wouter";
import { setMcp, useMcp } from "~/lib/mcp";
import { Line } from "~/ui/code";
import { McpSteps } from "~/ui/mcp-steps";

/** « Try MCP » : de quoi brancher son agent sans quitter la page. */
export function McpDialog() {
  const open = useMcp();
  return (
    <ModalDialog
      open={open}
      onOpenChange={setMcp}
      title="Try MCP"
      description="Votre agent cherche dans le catalogue et prend les pièces lui-même. Gratuit, open source, sans compte ni clé API."
      className="max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-1.5rem))]"
    >
      <McpSteps />
      <div className="mt-6">
        <p className="mb-2 text-sm text-ink-2">Puis demandez-lui, par exemple&nbsp;:</p>
        <Line text="Avec sillage, cherche de quoi faire valider une action par une personne, puis ajoute-le à la page des remboursements." />
      </div>
      <p className="mt-6 text-sm text-ink-2">
        Cinq outils, tous en lecture&nbsp;: il n’écrit rien chez vous. <Link href="/mcp" onClick={() => setMcp(false)} className="text-ink underline decoration-edge underline-offset-4 hover:decoration-ink">Ce qu’il fait, et ce qu’il voit</Link>.
      </p>
    </ModalDialog>
  );
}
