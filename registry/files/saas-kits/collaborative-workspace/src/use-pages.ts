import { useCallback, useEffect, useReducer, useState, useSyncExternalStore } from "react";
import type { SyncState } from "@/components/sillage/interactions/presence-stack";
import { createOutbox } from "./outbox";
import { reduce, type Change, type Page } from "./pages";
import type { Server } from "./server";

/** Les pages, et leur enregistrement. `change` pour ce qui se fait ici, `receive` pour ce qui vient des autres. */
export function usePages(initial: Page[], server: Server, online: boolean) {
  const [pages, dispatch] = useReducer(reduce, initial);
  const [outbox] = useState(() => createOutbox(server.send));
  const { pending, failed, savedAt } = useSyncExternalStore(outbox.follow, outbox.read, outbox.read);
  useEffect(() => outbox.setOnline(online), [outbox, online]);
  const change = useCallback(
    (next: Change) => {
      dispatch(next);
      outbox.add(next);
    },
    [outbox],
  );
  // Ce qui n'est pas parti ne vit que dans cet onglet : le navigateur demande avant de le fermer.
  const unsaved = pending > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [unsaved]);
  const sync: SyncState = !online ? "offline" : failed ? "failed" : unsaved ? "saving" : "saved";
  return { pages, change, receive: dispatch, sync, savedAt, pending, retry: outbox.retry };
}
