import { useEffect, useState } from "react";
import { StreamingMarkdown } from "@/agent-ui/streaming-markdown";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const ANSWER = `### Trois causes, une qui pèse

Les remboursements ont **doublé en novembre**. Le *motif* saisi par les clients désigne d’abord la livraison\u00a0:

| Motif | Dossiers | Part |
|:--|--:|--:|
| Livraison en retard | 184 | 61 % |
| Mauvaise taille | 73 | 24 % |
| Erreur de prix | 45 | 15 % |

1. Le transporteur a changé le **4 novembre**.
2. Les retards commencent **deux jours après**.
   - 3,1 jours en moyenne avant
   - 6,8 jours depuis

Pour isoler ces dossiers\u00a0:

\`\`\`sql
select id, reason from refunds
where created_at >= '2026-11-04'
  and reason = 'late'; -- 184 lignes
\`\`\`

- [x] Prévenir les clients déjà en retard
- [ ] Rouvrir le contrat, voir [les conditions](https://exemple.fr/conditions)`;
// #endregion

/** Les mots arrivent par paquets inégaux, comme d'un vrai modèle. */
function useArrival(text: string, on: boolean, blank = on) {
  const [at, setAt] = useState(blank ? 0 : text.length);
  useEffect(() => {
    if (!on) return;
    let sent = 0;
    const timer = setInterval(() => {
      sent = Math.min(text.length, sent + 3 + ((sent * 7) % 29));
      setAt(sent);
      if (sent === text.length) clearInterval(timer);
    }, 90);
    return () => clearInterval(timer);
  }, [text, on]);
  return { text: text.slice(0, at), streaming: at < text.length };
}

/** Dans une carte, la réponse avance et l'on suit sa fin, comme dans une vraie conversation. */
function Follow({ seen }: { seen: boolean }) {
  const { text, streaming } = useArrival(ANSWER, seen, true);
  return (
    <div className="flex h-80 w-full flex-col-reverse items-center overflow-hidden">
      <div className="mb-auto w-[40rem] max-w-full pb-6">
        <StreamingMarkdown text={text} streaming={streaming} steady />
      </div>
    </div>
  );
}

function Live({ steady, play }: { steady: boolean; play: boolean }) {
  const { text, streaming } = useArrival(ANSWER, play);
  return (
    <div className="w-[38rem] max-w-full self-start">
      <StreamingMarkdown text={text} streaming={streaming} steady={steady} />
    </div>
  );
}

export default defineDemo({
  controls: {
    play: { kind: "toggle", label: "Arrive au fil de l’eau", value: true },
    steady: { kind: "toggle", label: "Écrit d’un trait", value: true },
  },
  render: ({ steady, play }, mini, live, seen = false) => (live ? <Follow seen={seen} /> : <Live key={String(play)} steady={steady} play={play && !mini} />),
  act: (hand) => hand.wait(6300),
  usage: ({ play, steady }) => ({
    jsx: tag("StreamingMarkdown", ["text={ANSWER}", play ? "streaming" : "", prop("steady", steady, true)]),
  }),
});
