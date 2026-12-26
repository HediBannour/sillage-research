import { useState } from "react";
import { InlineEdit } from "@/interactions/inline-edit";
import { defineDemo } from "~/lib/demo";

// #region exemple
/** Remplacez cette attente par votre appel. Une promesse rejetée rend le texte à la personne. */
const save = (fails: boolean) => new Promise<void>((done, stop) => setTimeout(() => (fails ? stop(new Error("réseau")) : done()), 600));
const TITLE = "Collection de printemps";
const NOTE = "Douze pièces en grès, cuites en deux fois.\nLes photos arrivent jeudi.";
// #endregion

function Project({ fails, small }: { fails: boolean; small: boolean }) {
  const [title, setTitle] = useState(TITLE);
  const [note, setNote] = useState(NOTE);
  return (
    <article className="w-full max-w-md">
      <h3 className={`${small ? "text-xl" : "text-3xl"} font-medium`}>
        <InlineEdit
          label="Nom de la collection"
          value={title}
          check={(text) => (text.length > 40 ? "Quarante lettres au plus\u00a0: ce nom s’affiche sur les étiquettes." : null)}
          onSave={async (text) => {
            await save(fails);
            setTitle(text);
          }}
        />
      </h3>
      <div className="mt-3 leading-6 text-ink-2">
        <InlineEdit
          multiline
          label="Description"
          value={note}
          placeholder="Ajouter une description"
          onSave={async (text) => {
            await save(fails);
            setNote(text);
          }}
        />
      </div>
    </article>
  );
}

export default defineDemo({
  controls: { fails: { kind: "toggle", label: "L’enregistrement échoue", value: false } },
  presets: [
    { label: "Tout s’enregistre", set: { fails: false } },
    { label: "Rien ne s’enregistre", set: { fails: true } },
  ],
  render: ({ fails }, small = false) => <Project key={String(fails)} fails={fails} small={small} />,
  act: async (hand) => {
    await hand.press("h3 button", [0.86, 0.6]);
    await hand.wait(250);
    await hand.key("h3 textarea", "End");
    await hand.type("h3 textarea", " 2027", 120);
    await hand.wait(250);
    await hand.key("h3 textarea", "Enter");
    await hand.wait(1900);
  },
  usage: ({ fails }) => ({
    hooks: "const [title, setTitle] = useState(TITLE);\nconst [note, setNote] = useState(NOTE);",
    jsx: `<article className="w-full max-w-md">\n  <h2 className="text-3xl font-medium">\n    <InlineEdit label="Nom de la collection" value={title} onSave={async (text) => { await save(${fails}); setTitle(text); }} />\n  </h2>\n  <div className="mt-3 leading-6 text-ink-2">\n    <InlineEdit multiline label="Description" value={note} placeholder="Ajouter une description" onSave={async (text) => { await save(${fails}); setNote(text); }} />\n  </div>\n</article>`,
  }),
});
