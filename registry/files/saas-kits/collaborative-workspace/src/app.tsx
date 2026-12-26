"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ActionMenu } from "@/components/sillage/interactions/action-menu";
import { CommandPalette, type Command } from "@/components/sillage/interactions/command-palette";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { MorphingBreadcrumb } from "@/components/sillage/interactions/morphing-breadcrumb";
import { PresenceStack, type PresencePerson } from "@/components/sillage/interactions/presence-stack";
import { SplitView } from "@/components/sillage/interactions/split-view";
import { ToastStack, useToasts } from "@/components/sillage/interactions/toast-stack";
import { Editor } from "./editor";
import { MODELS, nameOf, newId, type Page } from "./pages";
import { PAGES, PEOPLE, sampleServer } from "./sample";
import type { Server } from "./server";
import { Tasks } from "./tasks";
import { usePages } from "./use-pages";

export type WorkspaceState = "live" | "empty" | "offline";
type Layout = "both" | "page" | "tasks";

const WIDE = "(min-width: 64rem)";
const useWide = () =>
  useSyncExternalStore(
    (notify) => {
      const query = matchMedia(WIDE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => matchMedia(WIDE).matches,
    () => true,
  );
const useOnline = () =>
  useSyncExternalStore(
    (notify) => {
      addEventListener("online", notify);
      addEventListener("offline", notify);
      return () => {
        removeEventListener("online", notify);
        removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );

export interface AppProps {
  /** Les pages à l'ouverture, déjà chargées. */
  initial?: Page[];
  /** Votre serveur. Sans lui, un serveur d'exemple. L'écran garde le premier reçu. */
  server?: Server;
  /** Les autres, présents maintenant. */
  people?: PresencePerson[];
  /** La situation montrée avec les données d'exemple. */
  state?: WorkspaceState;
}

/** Des pages et des tâches, à plusieurs. */
export function App({ state = "live", initial = state === "empty" ? [] : PAGES, server: given, people = PEOPLE }: AppProps) {
  const [server] = useState(() => given ?? sampleServer(initial));
  const online = useOnline() && state !== "offline";
  const { pages, change, receive, sync, savedAt, pending, retry } = usePages(initial, server, online);
  const [open, setOpen] = useState(pages[0]?.id ?? "");
  const [layout, setLayout] = useState<Layout>("both");
  const [searching, setSearching] = useState(false);
  const { toasts, push, dismiss } = useToasts();
  const wide = useWide();
  const page = pages.find((p) => p.id === open) ?? pages[0];
  const folders = [...new Set(pages.map((p) => p.folder))];
  const shown: Layout = wide ? layout : layout === "both" ? "page" : layout;

  // Ce que font les autres : la page change, et ce qui mérite d'être su se dit.
  useEffect(() => {
    if (!online) return;
    return server.listen(({ change: theirs, title, detail, undo }) => {
      receive(theirs);
      if (title) push({ title, detail, action: undo && { label: undo.label, onClick: () => change(undo.change) } });
    });
  }, [online, server, receive, change, push]);

  const create = (model = MODELS[0], folder = page?.folder ?? "Pages") => {
    const id = newId();
    change({ do: "create", page: { id, folder, title: model === MODELS[0] ? "" : (model?.title ?? ""), blocks: (model?.blocks() ?? []).map((b) => ({ ...b, id: newId() })) } });
    setOpen(id);
    setLayout((now) => (now === "tasks" ? "page" : now));
  };
  const remove = (gone: Page) => {
    const at = pages.indexOf(gone);
    change({ do: "delete", page: gone.id });
    setOpen(pages[at + 1]?.id ?? pages[at - 1]?.id ?? "");
    push({
      title: `«\u00a0${nameOf(gone)}\u00a0» est supprimée`,
      duration: 9000,
      action: {
        label: "Annuler",
        onClick: () => {
          change({ do: "create", page: gone, at });
          setOpen(gone.id);
        },
      },
    });
  };
  const commands: Command[] = [
    ...pages.map((p) => ({ id: p.id, group: "Pages", label: nameOf(p), hint: p.folder, keywords: p.blocks.map((b) => b.text), onSelect: () => setOpen(p.id) })),
    ...MODELS.map((m) => ({ id: `new-${m.title}`, group: "Créer", label: `Nouvelle page\u00a0: ${m.title.toLowerCase()}`, hint: m.hint, onSelect: () => create(m) })),
    { id: "both", group: "Affichage", label: "Page et tâches", onSelect: () => setLayout("both") },
    { id: "page", group: "Affichage", label: "Page seule", onSelect: () => setLayout("page") },
    { id: "tasks", group: "Affichage", label: "Tâches seules", onSelect: () => setLayout("tasks") },
  ];

  const editor = page && <Editor key={page.id} page={page} onChange={change} />;
  const tasks = page && <Tasks page={page} pages={pages} onChange={change} onOpen={setOpen} />;
  return (
    <div className="grid h-dvh bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink) lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label="Pages" className="flex min-h-0 flex-col border-e border-(--sr-rule) bg-(--sr-side) p-3 max-lg:hidden">
        <p className="px-3 pt-2 pb-4 font-medium tracking-tight">Établi</p>
        <button type="button" onClick={() => setSearching(true)} className="flex min-h-10 items-center justify-between rounded-(--sr-radius-control) border border-(--sr-rule) px-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:border-(--sr-rule-strong) hover:text-(--sr-ink)">
          Chercher <kbd className="font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">Ctrl K</kbd>
        </button>
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          {folders.map((folder) => (
            <section key={folder} aria-label={folder} className="mb-5">
              <p aria-hidden="true" className="px-3 pb-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-3)">{folder}</p>
              {pages.filter((p) => p.folder === folder).map((p) => (
                <button key={p.id} type="button" aria-current={p.id === page?.id ? "page" : undefined} onClick={() => setOpen(p.id)} className="block min-h-9 w-full truncate rounded-(--sr-radius-control) px-3 text-start text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) aria-[current=page]:bg-(--sr-lift) aria-[current=page]:text-(--sr-ink)">
                  {nameOf(p)}
                </button>
              ))}
            </section>
          ))}
        </div>
        <button type="button" onClick={() => create()} className="min-h-10 rounded-(--sr-radius-control) px-3 text-start text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-lift) hover:text-(--sr-ink)">Nouvelle page</button>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-col">
        {page ? (
          <>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-(--sr-rule) px-4 py-2.5">
              <MorphingBreadcrumb
                // Au téléphone, le chemin et le menu prennent la première ligne, le reste passe dessous.
                className="me-auto min-w-0 max-lg:-order-2 max-lg:grow max-lg:basis-[calc(100%-8rem)]"
                path={[{ id: page.folder, label: page.folder }, { id: page.id, label: nameOf(page) }]}
                siblings={(_, depth) => (depth === 0 ? folders.map((f) => ({ id: f, label: f })) : pages.filter((p) => p.folder === page.folder).map((p) => ({ id: p.id, label: nameOf(p) })))}
                onNavigate={(path) => {
                  const last = path.at(-1)?.id;
                  setOpen(pages.find((p) => p.id === last)?.id ?? pages.find((p) => p.folder === last)?.id ?? page.id);
                }}
              />
              <PresenceStack people={online ? people : []} sync={sync} savedAt={savedAt} pending={pending} onRetry={retry} />
              <FluidSegmentedControl
                size="sm"
                label="Affichage"
                value={shown}
                onChange={setLayout}
                options={[...(wide ? [{ value: "both" as const, label: "Les deux" }] : []), { value: "page" as const, label: "Page" }, { value: "tasks" as const, label: "Tâches" }]}
              />
              <ActionMenu
                align="end"
                className="max-lg:-order-1"
                label="Actions sur la page"
                groups={[
                  [
                    { id: "find", label: "Aller à…", keys: "Ctrl K", onSelect: () => setSearching(true) },
                    { id: "new", label: "Nouvelle page", onSelect: () => create() },
                  ],
                  [{ id: "delete", label: "Supprimer la page", danger: true, onSelect: () => remove(page) }],
                ]}
              >
                Actions
              </ActionMenu>
            </header>
            <main className="min-h-0 flex-1">
              <h1 className="sr-only">{nameOf(page)}</h1>
              {shown === "both" ? (
                <SplitView label="Partage entre la page et les tâches" start={0.62} min={0.3} snaps={[0.5, 0.62]} className="h-full">
                  <div className="h-full overflow-y-auto">{editor}</div>
                  <div className="h-full overflow-y-auto">{tasks}</div>
                </SplitView>
              ) : (
                <div className="h-full overflow-y-auto">{shown === "page" ? editor : tasks}</div>
              )}
            </main>
          </>
        ) : (
          <main className="mx-auto grid max-w-2xl flex-1 content-center gap-8 p-6">
            <div>
              <h1 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">Commencez par une page</h1>
              <p className="mt-3 max-w-prose text-(--sr-ink-2)">Écrivez comme vous parlez. Une ligne qui commence par <kbd className="font-(family-name:--sr-font-code) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink)">[]</kbd> devient une tâche, et rejoint la liste toute seule.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {MODELS.map((m) => (
                <li key={m.title}>
                  <button type="button" onClick={() => create(m)} className="w-full rounded-(--sr-radius-panel) border border-(--sr-rule-strong) p-5 text-start transition-colors duration-(--sr-dur-quick) hover:border-(--sr-edge) hover:bg-(--sr-lift)">
                    <span className="block font-medium">{m.title}</span>
                    <span className="mt-1 block text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{m.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </main>
        )}
      </div>
      <CommandPalette open={searching} onOpenChange={setSearching} commands={commands} />
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}

export default App;
