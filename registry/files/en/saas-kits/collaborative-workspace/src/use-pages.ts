import { useCallback, useEffect, useReducer, useState, useSyncExternalStore } from "react";
import type { SyncState } from "@/components/sillage/interactions/presence-stack";
import { createOutbox } from "./outbox";
import { reduce, type Change, type Page } from "./pages";
import type { Server } from "./server";

/** The pages, and how they are saved. `change` for what is done here, `receive` for what comes from others. */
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
  // What has not been sent lives only in this tab: the browser asks before closing it.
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
