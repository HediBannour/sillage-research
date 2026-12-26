import { useEffect, useState } from "react";
import { SkeletonReveal } from "@/interactions/skeleton-reveal";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
interface Note {
  who: string;
  when: string;
  title: string;
  text: string;
}
const NOTE: Note = { who: "Odile Perrin", when: "hier, 18 h 04", title: "Le papier est arrivé", text: "Trois rames de vergé, mais l’une a pris l’humidité. Je la garde pour les essais et j’en commande une autre." };
/** Même forme, même longueur : seules les barres se voient. */
const SAMPLE: Note = { who: "Prénom Nom", when: "hier, 00 h 00", title: "Un titre de cette longueur", text: "Deux lignes de texte environ, pour que la place soit déjà prise quand la vraie note arrive dans la page, un peu plus tard." };

const NoteCard = ({ who, when, title, text }: Note) => (
  <article className="flex w-96 max-w-full gap-4 rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) p-5">
    <div className="size-10 shrink-0 rounded-full bg-(--sr-lift)" />
    <div className="min-w-0">
      <p className="text-sm text-(--sr-ink-2)"><bdi>{`${who}, ${when}`}</bdi></p>
      <h3 className="mt-1.5 font-medium">{title}</h3>
      <p className="mt-1 text-sm text-(--sr-ink-2)">{text}</p>
    </div>
  </article>
);
// #endregion

function Loader({ time, mini, seen }: { time: number; mini?: boolean; seen?: boolean }) {
  const [note, setNote] = useState<Note | null>(null);
  const [turn, setTurn] = useState(0);
  // Dans une carte qu'on regarde, la note arrive, se laisse lire, et le chargement reprend.
  const wait = note ? (mini ? 2600 : null) : time;
  useEffect(() => {
    if (wait === null || (mini && !seen)) return;
    const timer = setTimeout(() => setNote(note ? null : NOTE), wait);
    return () => clearTimeout(timer);
  }, [turn, wait, note, mini, seen]);
  return (
    <div className="grid min-w-0 grid-cols-1 justify-items-start gap-4 *:max-w-full">
      <SkeletonReveal ready={note !== null}>
        <NoteCard {...(note ?? SAMPLE)} />
      </SkeletonReveal>
      {!mini && (
        <Button
          onClick={() => {
            setNote(null);
            setTurn(turn + 1);
          }}
        >
          Recharger
        </Button>
      )}
    </div>
  );
}

export default defineDemo({
  controls: { time: { kind: "range", label: "Temps de réponse", min: 60, max: 4000, step: 20, value: 1800, unit: "ms" } },
  presets: [
    { label: "Immédiat", set: { time: 100 } },
    { label: "Normal", set: { time: 1800 } },
    { label: "Lent", set: { time: 4000 } },
  ],
  render: ({ time }, mini, _live, seen) => <Loader key={time} time={time} mini={mini} seen={seen} />,
  usage: ({ time }) => ({
    hooks: `const [note, setNote] = useState<Note | null>(null);\nuseEffect(() => {\n  const timer = setTimeout(() => setNote(NOTE), ${time});\n  return () => clearTimeout(timer);\n}, []);`,
    jsx: tag("SkeletonReveal", ["ready={note !== null}", prop("delay", 180, 180)], "<NoteCard {...(note ?? SAMPLE)} />"),
  }),
});
