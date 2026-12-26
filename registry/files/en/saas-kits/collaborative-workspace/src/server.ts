import type { Change } from "./pages";

/** A change made by someone else. */
export interface News {
  change: Change;
  /** A sentence to show: “Ines finished a task”. Without it, the page changes silently. */
  title?: string;
  detail?: string;
  /** What undoes it from here, if possible. */
  undo?: { label: string; change: Change };
}

/** The door to your server. Changes have the same shape in both directions: see `Change`, in `pages.ts`. */
export interface Server {
  /**
   * Receives what the person has just changed, in order, one request at a time.
   * A rejected promise keeps the changes: they will leave again with the next ones.
   */
  send: (changes: readonly Change[]) => Promise<void>;
  /** Gives other people's changes (SSE, WebSocket), never those just sent. Returns the function that stops listening. */
  listen: (tell: (news: News) => void) => () => void;
}
