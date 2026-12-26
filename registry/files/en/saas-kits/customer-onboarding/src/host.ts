import type { Page, Taken } from "./slots";

export interface Booking extends Taken {
  id: string;
  name: string;
  /** Made by the person the page belongs to, to see. */
  trial?: boolean;
}
/** What has already been done. The first steps are checked off from these facts, never by hand. */
export type Fact = "tried" | "shared" | "linked" | "skipped" | "tidy";

export interface Site {
  /** The time at the workshop, given by your server: “2027-01-04T10:10”. */
  now: string;
  /** Your domain, then the address of the page: “escale.example/atelier-pignon”. With no address, it is still a draft. */
  domain: string;
  address?: string;
  page: Page;
  bookings: readonly Booking[];
  /** The times taken in the connected calendar. */
  busy: readonly Taken[];
  facts: readonly Fact[];
}

/** The door to your server. A rejected promise shows its message, and the screen keeps what was written. */
export interface Host {
  /** Keeps the sentence being written on the device, with no account: `localStorage` is enough. Give it back in `initial` when the person returns. */
  keepDraft: (page: Page) => void;
  /** Sends a code. Answer the same whether the address is known or not. */
  sendCode: (email: string) => Promise<void>;
  /** Opens the session. Returns the reason for a refusal, or nothing. */
  enter: (email: string, code: string) => Promise<string | undefined>;
  /** Puts the page online and returns the address. If it is taken, give the closest one that is free. */
  publish: (page: Page) => Promise<string>;
  /** Changes a page already online. The bookings made do not move. */
  save: (page: Page) => Promise<void>;
  /** Takes a slot. It alone knows whether someone has just taken it: refuse then, with a sentence. */
  book: (start: string, name: string) => Promise<Booking>;
  /** Cancels, and tells the person if it was not a trial. */
  cancel: (id: string) => Promise<void>;
  /** Connects the calendar and returns the times already taken. */
  linkCalendar: () => Promise<readonly Taken[]>;
  /** Keeps or forgets a fact that it alone would not see: the link copied, the step skipped, the list put away. */
  mark: (fact: Fact, on: boolean) => Promise<void>;
}

export const said = (error: unknown) => (error instanceof Error ? error.message : "The server did not answer. Try again.");
