import { useRef, useState } from "react";
import { PromptSuggestions, type Blank, type Suggestion } from "@/agent-ui/prompt-suggestions";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const IDEAS: Suggestion[] = [
  { id: "late", label: "Qui n’a pas payé ce mois-ci\u00a0?", hint: "Lit vos factures, ne relance personne" },
  { id: "chase", label: "Préparer une relance pour {un client}", prompt: "Prépare une relance courtoise pour {un client}. Ne l’envoie pas\u00a0: montre-la-moi d’abord." },
  { id: "compare", label: "Comparer mai et juin", hint: "Ventes, marge, retards de livraison" },
  { id: "quote", label: "Refaire le devis de {un chantier}", prompt: "Refais le devis de {un chantier} avec les prix de cette semaine. Garde l’ancien à côté." },
  { id: "stock", label: "Que faut-il recommander avant vendredi\u00a0?", hint: "Lit le stock et les commandes en cours" },
];
/** Pose le texte dans le champ et sélectionne le trou : la frappe suivante le remplit. */
const fill = (field: HTMLTextAreaElement | null, text: string, blanks: Blank[]) => {
  if (!field) return;
  field.value = text;
  field.focus();
  field.setSelectionRange(blanks[0]?.start ?? text.length, blanks[0]?.end ?? text.length);
};
// #endregion

function Desk({ layout, count, loading }: { layout: "list" | "row"; count: number; loading: boolean }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [sent, setSent] = useState("");
  return (
    <div className="grid w-[34rem] max-w-full gap-5 text-sm">
      <PromptSuggestions label="Pour commencer" items={IDEAS} layout={layout} count={count} loading={loading} onSend={setSent} onFill={(text, blanks) => fill(field.current, text, blanks)} />
      <textarea ref={field} aria-label="Message" placeholder="Ou écrivez votre demande" rows={2} className="w-full resize-none rounded-panel border border-edge bg-card px-4 py-3 text-base leading-6 outline-mark outline-offset-2 focus-visible:outline-2" />
      <p role="status" className="min-h-5 text-ink-2">{sent && `Parti\u00a0: «\u00a0${sent}\u00a0»`}</p>
    </div>
  );
}

export default defineDemo({
  controls: {
    layout: { kind: "select", label: "Disposition", options: ["list", "row"], value: "list" },
    count: { kind: "range", label: "Idées à la fois", min: 1, max: 5, step: 1, value: 3 },
    loading: { kind: "toggle", label: "L’agent les prépare", value: false },
  },
  presets: [
    { label: "Pour commencer", set: { layout: "list", loading: false } },
    { label: "Pour continuer", set: { layout: "row", loading: false } },
    { label: "Elles arrivent", set: { layout: "list", loading: true } },
  ],
  render: ({ layout, count, loading }) => <Desk layout={layout} count={count} loading={loading} />,
  act: async (hand) => {
    await hand.press(["button", 2]);
    await hand.wait(500);
    // Le trou est déjà sélectionné : il n'y a qu'à écrire.
    await hand.type("textarea", "l’Atelier Morel", 80);
    await hand.wait(1000);
    await hand.press(["button", 0]);
    await hand.wait(900);
    await hand.press(["button", 1]);
    await hand.wait(1300);
  },
  usage: ({ layout, count, loading }) => ({
    hooks: 'const field = useRef<HTMLTextAreaElement>(null);\nconst [sent, setSent] = useState("");',
    jsx: `<div className="grid w-[34rem] max-w-full gap-4 text-sm">\n  ${tag("PromptSuggestions", ['label="Pour commencer"', "items={IDEAS}", prop("layout", layout, "list"), prop("count", count, 3), prop("loading", loading, false), "onSend={setSent}", "onFill={(text, blanks) => fill(field.current, text, blanks)}"]).replace(/\n/g, "\n  ")}\n  <textarea ref={field} aria-label="Message" rows={2} className="rounded-(--sr-radius-panel) border border-(--sr-edge) p-3 text-base" />\n  <p role="status">{sent}</p>\n</div>`,
  }),
});
