import { useState } from "react";
import { WaveTransition } from "@/effects/wave-transition";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

function Transfer({ duration }: { duration: number }) {
  const [sent, setSent] = useState(false);
  return (
    <WaveTransition view={sent ? "receipt" : "transfer"} duration={duration} className="w-full max-w-md rounded-panel border border-rule">
      {sent ? (
        <div className="flex h-full min-h-72 flex-col justify-between bg-good-wash p-7 text-ink">
          <div>
            <p className="text-sm">Virement envoyé</p>
            <p className="mt-1 text-3xl font-medium tabular-nums"><bdi>1 240,00 €</bdi></p>
            <p className="mt-2 text-sm">À l’Atelier du Quai, arrivée prévue demain avant midi.</p>
          </div>
          <Button className="self-start bg-transparent!" onClick={() => setSent(false)}>Faire un autre virement</Button>
        </div>
      ) : (
        <div className="flex h-full min-h-72 flex-col justify-between bg-surface p-7 text-ink">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-2">À</dt>
            <dd className="font-medium">Atelier du Quai</dd>
            <dt className="text-ink-2">Montant</dt>
            <dd className="font-medium tabular-nums"><bdi>1 240,00 €</bdi></dd>
            <dt className="text-ink-2">Motif</dt>
            <dd className="font-medium">Facture 2026-118</dd>
          </dl>
          <Button look="primary" className="self-end" onClick={() => setSent(true)}>Envoyer le virement</Button>
        </div>
      )}
    </WaveTransition>
  );
}

export default defineDemo({
  controls: { duration: { kind: "range", label: "Durée", min: 400, max: 2400, step: 50, value: 1100, unit: "ms" } },
  presets: [
    { label: "Vive", set: { duration: 700 } },
    { label: "Normale", set: { duration: 1100 } },
    { label: "Ample", set: { duration: 1800 } },
  ],
  render: ({ duration }) => <Transfer duration={duration} />,
  usage: ({ duration }) => ({
    hooks: "const [sent, setSent] = useState(false);",
    jsx: tag(
      "WaveTransition",
      ['view={sent ? "receipt" : "transfer"}', prop("duration", duration, 950), 'className="w-full max-w-md rounded-(--sr-radius-panel) border border-(--sr-rule)"'],
      `<div className="flex min-h-72 flex-col justify-between bg-(--sr-surface) p-7">\n  <p className="text-3xl font-medium tabular-nums">1 240,00 €</p>\n  <button type="button" onClick={() => setSent(!sent)} className="self-end rounded-(--sr-radius-control) bg-(--sr-mark) px-4 py-2.5 text-sm font-medium text-(--sr-on-mark)">\n    {sent ? "Faire un autre virement" : "Envoyer le virement"}\n  </button>\n</div>`,
    ),
  }),
});
