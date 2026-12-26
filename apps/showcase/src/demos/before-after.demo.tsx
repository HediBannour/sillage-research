import { BeforeAfter } from "@/interactions/before-after";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const LINES = [["Reliure de douze volumes", "960,00 €"], ["Papier vergé, trois rames", "148,00 €"], ["Livraison à l’atelier", "32,00 €"]] as const;
/** La même facture, au même endroit près : seule la hiérarchie change. */
const Invoice = ({ clear = false }: { clear?: boolean }) => (
  <article className={`h-80 p-8 ${clear ? "bg-(--sr-ink) text-(--sr-paper)" : "bg-(--sr-card) text-(--sr-ink-3)"}`}>
    <div className="flex items-start justify-between gap-6">
      <div>
        <p className={`text-sm ${clear ? "opacity-70" : ""}`}>Facture 2026-118</p>
        <h3 className={`mt-1 h-8 leading-8 ${clear ? "text-xl font-medium tracking-tight" : "text-base underline"}`}>Atelier du Quai</h3>
      </div>
      <div className="text-end">
        <p className={`text-sm ${clear ? "opacity-70" : ""}`}>{clear ? "À payer avant le 14 mars" : "Échéance 14/03/2026 ***"}</p>
        <p className={`mt-1 h-8 leading-8 tabular-nums ${clear ? "text-2xl font-medium tracking-tight" : "text-base"}`}><bdi>1 140,00 €</bdi></p>
      </div>
    </div>
    <dl className="mt-8 text-sm">
      {LINES.map(([what, price]) => (
        <div key={what} className={`flex h-10 items-center justify-between ${clear ? "border-t border-current/15" : "border border-(--sr-edge) px-3 -mt-px"}`}>
          <dt>{what}</dt>
          <dd className="tabular-nums"><bdi>{price}</bdi></dd>
        </div>
      ))}
    </dl>
    <p className={`mt-5 text-sm ${clear ? "opacity-70" : ""}`}>{clear ? "Virement ou carte, depuis le lien reçu par courriel." : "RÈGLEMENT PAR VIREMENT UNIQUEMENT. MERCI DE RAPPELER LA RÉFÉRENCE."}</p>
  </article>
);
// #endregion

export default defineDemo({
  controls: { start: { kind: "range", label: "Limite de départ", min: 0, max: 100, step: 5, value: 50, unit: "%" } },
  render: ({ start }) => <BeforeAfter key={start} sides={["Avant", "Après"]} start={start} before={<Invoice />} after={<Invoice clear />} className="w-[42rem] max-w-full" />,
  act: async (hand) => {
    // Les points se comptent sur l'image, pas sur la poignée, qui bouge.
    await hand.drag("[role=slider]", [[0.1, 0.5], [0.94, 0.5], [0.42, 0.5]], { on: ["[role=group]", 1], ms: 1500 });
    await hand.wait(500);
    await hand.press(["button", 0]);
    await hand.wait(900);
    await hand.press(["button", 1]);
    await hand.wait(1100);
  },
  usage: ({ start }) => ({
    jsx: tag("BeforeAfter", ['sides={["Avant", "Après"]}', "before={<Invoice />}", "after={<Invoice clear />}", prop("start", start, 50), 'className="w-[42rem] max-w-full"']),
  }),
});
