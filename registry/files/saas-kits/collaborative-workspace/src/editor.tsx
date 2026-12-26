import { useEffect, useRef, type KeyboardEvent } from "react";
import { nameOf, newId, type Block, type Change, type Page } from "./pages";

const LOOK = { title: "text-(length:--sr-text-lg)/[1.4] font-medium tracking-tight", text: "", task: "" } as const;
const HINT = { title: "Titre", text: "Écrivez, ou tapez [] pour une tâche, # pour un titre", task: "Tâche" } as const;

/** Une page : des lignes que l'on écrit, coupe et réunit au clavier, comme dans un traitement de texte. */
export function Editor({ page, onChange }: { page: Page; onChange: (change: Change) => void }) {
  const root = useRef<HTMLElement>(null);
  // Où remettre le curseur une fois la page redessinée.
  const goal = useRef<{ id: string; at: number } | null>(null);
  useEffect(() => {
    if (!goal.current) return;
    const { id, at } = goal.current;
    goal.current = null;
    const field = root.current?.querySelector<HTMLTextAreaElement>(`textarea[data-block="${CSS.escape(id)}"]`);
    field?.focus();
    field?.setSelectionRange(at, at);
  });
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>, block: Block, i: number) => {
    const field = event.currentTarget;
    const { selectionStart: at, selectionEnd: end } = field;
    const step = (to: Block | undefined, where: "start" | "end") => {
      if (!to) return;
      event.preventDefault();
      const next = root.current?.querySelector<HTMLTextAreaElement>(`textarea[data-block="${CSS.escape(to.id)}"]`);
      const spot = where === "start" ? 0 : to.text.length;
      next?.focus();
      next?.setSelectionRange(spot, spot);
    };
    // Pendant une composition (accents, japonais), Entrée valide le mot, pas la ligne.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      const id = newId();
      goal.current = block.kind === "task" && block.text === "" ? { id: block.id, at: 0 } : { id, at: 0 };
      onChange({ do: "split", page: page.id, block: block.id, at, id });
    } else if (event.key === "Backspace" && at === 0 && end === 0) {
      const before = page.blocks[i - 1];
      if (block.kind === "text" && !before) return;
      event.preventDefault();
      goal.current = block.kind === "text" && before ? { id: before.id, at: before.text.length } : { id: block.id, at: 0 };
      onChange({ do: "join", page: page.id, block: block.id });
    } else if (event.key === "ArrowUp" && at === 0) step(page.blocks[i - 1], "end");
    else if (event.key === "ArrowDown" && at === field.value.length) step(page.blocks[i + 1], "start");
  };
  return (
    <article ref={root} aria-label={nameOf(page)} className="mx-auto w-full max-w-[46rem] p-5 pb-32 sm:p-10">
      <input
        value={page.title}
        onChange={(e) => onChange({ do: "rename", page: page.id, title: e.target.value })}
        aria-label="Titre de la page"
        placeholder="Page sans titre"
        className="mb-8 w-full bg-transparent text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight outline-none placeholder:text-(--sr-ink-3)"
      />
      {page.blocks.map((block, i) => (
        <div key={block.id} className={`flex items-start gap-3 ${block.kind === "title" ? "pt-6 pb-1" : "py-1"}`}>
          {block.kind === "task" && (
            <input type="checkbox" checked={block.done ?? false} onChange={(e) => onChange({ do: "tick", page: page.id, block: block.id, done: e.target.checked })} aria-label={block.text || "Tâche"} className="mt-1.5 size-4 shrink-0 accent-(--sr-mark)" />
          )}
          {/* Le texte invisible donne sa hauteur au champ : aucune mesure à faire. */}
          <div className={`grid min-w-0 flex-1 *:[grid-area:1/1] ${LOOK[block.kind]} ${block.done ? "text-(--sr-ink-3) line-through" : ""}`}>
            <span aria-hidden="true" className="invisible wrap-anywhere whitespace-pre-wrap">{block.text} </span>
            <textarea
              data-block={block.id}
              rows={1}
              value={block.text}
              placeholder={block.kind === "text" && page.blocks.length > 1 ? "" : HINT[block.kind]}
              aria-label={HINT[block.kind]}
              onChange={(e) => {
                const text = e.target.value;
                onChange({ do: "write", page: page.id, block: block.id, text });
              }}
              onKeyDown={(e) => onKeyDown(e, block, i)}
              className="resize-none overflow-hidden bg-transparent wrap-anywhere outline-none placeholder:text-(--sr-ink-3) pointer-coarse:text-[length:max(1rem,1em)]"
            />
          </div>
          {block.who && <span className="mt-0.5 shrink-0 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-3)">{block.who}</span>}
        </div>
      ))}
    </article>
  );
}
