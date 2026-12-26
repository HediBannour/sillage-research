import { useEffect, useState } from "react";
import { StreamingCitation, type CitationSource } from "@/agent-ui/streaming-citation";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
/** Document interne fictif, présenté comme tel dans la démo. */
const SOURCES: CitationSource[] = [
  { id: "warranty", title: "Conditions de garantie, version de mars", origin: "Document interne, page 4", excerpt: "La garantie couvre les pannes pendant 24 mois à compter de la livraison, pièces et main-d’œuvre comprises." },
  { id: "returns", title: "Procédure de retour atelier", origin: "Base de connaissances, article 118", excerpt: "Tout retour sous garantie est enlevé gratuitement sous 3 jours ouvrés." },
  { id: "battery", title: "Note technique sur les batteries", origin: "Atelier, révision B", excerpt: "La batterie est une pièce d’usure, garantie 12 mois." },
];
const ANSWER =
  "Oui, la panne de Mme Lefort est couverte\u00a0: sa livraison date de mai et la garantie dure 24 mois. [[warranty]] L’enlèvement est gratuit et prend trois jours ouvrés au plus. [[returns]]\n\nAttention si la panne vient de la batterie\u00a0: elle n’est garantie que 12 mois. [[battery]][[warranty]] Dans ce cas, un geste commercial reste possible.";
// #endregion

function Answer({ flagUnsourced }: { flagUnsourced: boolean }) {
  const [length, setLength] = useState(0);
  const done = length >= ANSWER.length;
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setLength((l) => l + 7), 38);
    return () => clearTimeout(timer);
  }, [length, done]);
  // La hauteur de la réponse entière est déjà là : elle s'écrit sans rien pousser.
  return (
    <div className="w-full max-w-xl">
      <div className="min-h-126 sm:min-h-88">
        <StreamingCitation text={ANSWER.slice(0, length)} sources={SOURCES} streaming={!done} flagUnsourced={flagUnsourced} />
      </div>
      <Button className="mt-6" disabled={!done} onClick={() => setLength(0)}>Réécrire la réponse</Button>
      <p className="mt-3 text-xs text-ink-3">Documents et cliente fictifs.</p>
    </div>
  );
}

export default defineDemo({
  controls: { flagUnsourced: { kind: "toggle", label: "Signaler les phrases sans source", value: true } },
  presets: [
    { label: "Phrases sans source signalées", set: { flagUnsourced: true } },
    { label: "Sources seules", set: { flagUnsourced: false } },
  ],
  render: ({ flagUnsourced }) => <Answer flagUnsourced={flagUnsourced} />,
  usage: ({ flagUnsourced }) => ({
    hooks: "const [length, setLength] = useState(0);\nconst done = length >= ANSWER.length;\nuseEffect(() => {\n  if (done) return;\n  const timer = setTimeout(() => setLength((l) => l + 7), 38);\n  return () => clearTimeout(timer);\n}, [length, done]);",
    jsx: tag("StreamingCitation", ["text={ANSWER.slice(0, length)}", "sources={SOURCES}", "streaming={!done}", prop("flagUnsourced", flagUnsourced, true), 'className="w-full max-w-xl"']),
  }),
});
