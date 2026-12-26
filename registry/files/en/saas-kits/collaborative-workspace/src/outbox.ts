import { hasSign, type Change } from "./pages";

export interface OutboxState {
  /** Changes the server does not have yet. */
  pending: number;
  /** The last attempt failed, the next one is planned. */
  failed: boolean;
  savedAt?: Date;
}

/** A keystroke replaces the previous one on the same line: the server receives the text, not every letter. */
export function fold(queue: readonly Change[], next: Change): Change[] {
  const last = queue.at(-1);
  const again =
    (last?.do === "write" && next.do === "write" && last.page === next.page && last.block === next.block && !hasSign(last.text)) ||
    (last?.do === "rename" && next.do === "rename" && last.page === next.page);
  return again ? [...queue.slice(0, -1), next] : [...queue, next];
}

/**
 * The changes waiting to be sent. One request at a time, in order.
 * After a failure, nothing is lost: it tries again, further and further apart.
 */
export function createOutbox(send: (changes: readonly Change[]) => Promise<void>, { calm = 500, retry = 2_000 } = {}) {
  let queue: Change[] = [];
  /** How many are on their way, at the head of the queue. */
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
      // After a failure, the next attempt is already planned: typing does not push it back.
      if (!tries) plan(calm);
    },
    /** Offline, everything stays here. When the connection returns, everything leaves. */
    setOnline(next: boolean) {
      online = next;
      plan(0);
    },
    retry: () => void flush(),
  };
}
