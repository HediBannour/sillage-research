import { useState, type FormEvent } from "react";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { ReorderList } from "@/components/sillage/interactions/reorder-list";
import { nameOf, newId, tasksOf, type Change, type Page } from "./pages";

/** Les tâches des pages. Rien n'est recopié : cocher ici coche dans le texte. */
export function Tasks({ page, pages, onChange, onOpen }: { page: Page; pages: readonly Page[]; onChange: (change: Change) => void; onOpen: (page: string) => void }) {
  const [scope, setScope] = useState<"page" | "all">("page");
  const [draft, setDraft] = useState("");
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    onChange({ do: "add", page: page.id, block: { id: newId(), kind: "task", text: draft.trim() } });
    setDraft("");
  };
  const here = tasksOf(page);
  const groups = pages.map((p) => ({ page: p, tasks: tasksOf(p).filter((t) => !t.done) })).filter((g) => g.tasks.length > 0);
  const left = here.filter((t) => !t.done).length;
  const tick = (where: Page, block: string, done: boolean, label: string) => (
    <input type="checkbox" checked={done} onChange={(e) => onChange({ do: "tick", page: where.id, block, done: e.target.checked })} aria-label={label} className="size-4 shrink-0 accent-(--sr-mark)" />
  );
  return (
    <section aria-label="Tâches" className="p-5 pb-24 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <FluidSegmentedControl size="sm" label="Tâches affichées" value={scope} onChange={setScope} options={[{ value: "page", label: "Cette page" }, { value: "all", label: "Tout l’espace" }]} />
        <p aria-live="polite" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{scope === "all" ? `${groups.reduce((n, g) => n + g.tasks.length, 0)} à faire` : left === 0 ? (here.length ? "Tout est fait" : "") : `${left} à faire`}</p>
      </div>
      {scope === "page" ? (
        <>
          {here.length > 0 ? (
            <ReorderList label="Tâches de la page" items={here} nameOf={(t) => t.text} onChange={(items) => onChange({ do: "order", page: page.id, tasks: items.map((t) => t.id) })}>
              {(t) => (
                <span className="flex min-w-0 flex-1 items-center gap-3 text-(length:--sr-text-sm)/[1.45]">
                  {tick(page, t.id, t.done ?? false, t.text)}
                  <span className={`min-w-0 flex-1 ${t.done ? "text-(--sr-ink-3) line-through" : ""}`}>{t.text || "Tâche sans nom"}</span>
                  {t.who && <span className="text-(--sr-ink-3)">{t.who}</span>}
                </span>
              )}
            </ReorderList>
          ) : (
            <p className="max-w-prose text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Aucune tâche dans cette page. Ajoutez-en une ici, ou tapez <kbd className="font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink)">[]</kbd> puis une espace au début d’une ligne.</p>
          )}
          <form onSubmit={add} className="mt-4 flex gap-2">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Nouvelle tâche" placeholder="Nouvelle tâche" className="min-h-10 min-w-0 flex-1 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 text-(length:--sr-text-sm)/[1.45] placeholder:text-(--sr-ink-3) pointer-coarse:text-(length:--sr-text-base)/[1.55]" />
            <button type="submit" disabled={!draft.trim()} className="min-h-10 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-4 text-(length:--sr-text-sm)/[1.45] font-medium transition-colors duration-(--sr-dur-quick) hover:border-(--sr-edge) hover:bg-(--sr-lift) disabled:opacity-50">Ajouter</button>
          </form>
        </>
      ) : (
        <div className="grid gap-8">
          {groups.length === 0 && <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Tout est fait, dans toutes les pages.</p>}
          {groups.map((g) => (
            <div key={g.page.id}>
              <button type="button" onClick={() => onOpen(g.page.id)} className="min-h-9 text-(length:--sr-text-sm)/[1.45] font-medium hover:underline hover:underline-offset-4">{nameOf(g.page)}</button>
              <ul className="mt-1 border-t border-(--sr-rule)">
                {g.tasks.map((t) => (
                  <li key={t.id} className="flex min-h-11 items-center gap-3 border-b border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
                    {tick(g.page, t.id, false, t.text)}
                    <span className="min-w-0 flex-1">{t.text || "Tâche sans nom"}</span>
                    {t.who && <span className="text-(--sr-ink-3)">{t.who}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
