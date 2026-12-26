import { hasSign, type Change } from "./pages";

export interface OutboxState {
  /** Changements que le serveur n'a pas encore. */
  pending: number;
  /** Le dernier envoi a échoué, le suivant est prévu. */
  failed: boolean;
  savedAt?: Date;
}

/** Une frappe remplace la précédente sur la même ligne : le serveur reçoit le texte, pas chaque lettre. */
export function fold(queue: readonly Change[], next: Change): Change[] {
  const last = queue.at(-1);
  const again =
    (last?.do === "write" && next.do === "write" && last.page === next.page && last.block === next.block && !hasSign(last.text)) ||
    (last?.do === "rename" && next.do === "rename" && last.page === next.page);
  return again ? [...queue.slice(0, -1), next] : [...queue, next];
}

/**
 * Les changements en attente d'envoi. Un envoi à la fois, dans l'ordre.
 * Après un échec, rien n'est perdu : on réessaie, de plus en plus espacé.
 */
export function createOutbox(send: (changes: readonly Change[]) => Promise<void>, { calm = 500, retry = 2_000 } = {}) {
  let queue: Change[] = [];
  /** Combien sont en route, en tête de file. */
  let gone = 0;
  let tries = 0;
  let online = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let state: OutboxState = { pending: 0, failed: false };
  const listeners = new Set<() => void>();
  const tell = (savedAt = state.savedAt) => {
    state = { pending: queue.length, failed: tries > 0, savedAt };
    for (const notify of listeners) notify();
  };
  const plan = (delay: number) => {
    clearTimeout(timer);
    if (online && queue.length && !gone) timer = setTimeout(() => void flush(), delay);
  };
  const flush = async () => {
    clearTimeout(timer);
    if (!online || gone || !queue.length) return;
    gone = queue.length;
    let savedAt: Date | undefined;
    try {
      await send(queue.slice(0, gone));
      queue = queue.slice(gone);
      tries = 0;
      savedAt = new Date();
    } catch {
      tries++;
    }
    gone = 0;
    tell(savedAt);
    plan(tries ? Math.min(30_000, retry * 2 ** (tries - 1)) : calm);
  };
  return {
    read: () => state,
    follow(notify: () => void) {
      listeners.add(notify);
      return () => void listeners.delete(notify);
    },
    add(change: Change) {
      queue = [...queue.slice(0, gone), ...fold(queue.slice(gone), change)];
      tell();
      // Après un échec, le prochain essai est déjà prévu : taper ne le repousse pas.
      if (!tries) plan(calm);
    },
    /** Hors ligne, tout reste ici. Au retour, tout part. */
    setOnline(next: boolean) {
      online = next;
      plan(0);
    },
    retry: () => void flush(),
  };
}
