import type { PresencePerson } from "@/components/sillage/interactions/presence-stack";
import type { Block, Page } from "./pages";
import type { Server } from "./server";

// Sample content: a fictional team prepares a festival. Delete it once your pages and your server are connected.
const text = (id: string, content: string): Block => ({ id, kind: "text", text: content });
const title = (id: string, content: string): Block => ({ id, kind: "title", text: content });
const task = (id: string, content: string, who?: string, done = false): Block => ({ id, kind: "task", text: content, who, done });

export const PAGES: Page[] = [
  {
    id: "opening",
    folder: "Festival",
    title: "Opening night",
    blocks: [
      text("o1", "The quay closes to traffic at 5 p.m. Everything that comes by truck must therefore be unloaded before then, bleachers included."),
      title("o2", "Before January 10"),
      task("o3", "Confirm the closing time with the town hall", "Ines", true),
      task("o4", "Ask for a second quote for the bleachers", "Tom"),
      task("o5", "Reread the contract of the Undertow company", "Ines"),
      title("o6", "If the rain joins in"),
      text("o7", "The market hall lends us 300 standing places. We decide the day before at noon, no later: that is the time it takes to move the control desk."),
      task("o8", "Write the cancellation message, ready to go", "Aya"),
    ],
  },
  {
    id: "companies",
    folder: "Festival",
    title: "Welcoming the companies",
    blocks: [
      text("c1", "Six companies, forty-two people, three diets."),
      task("c2", "Book the rooms from June 3 to 6", "Aya"),
      task("c3", "Send the access map to the trucks", "Tom"),
    ],
  },
  {
    id: "budget",
    folder: "Festival",
    title: "Budget",
    blocks: [text("b1", "The grant covers the technical side. Ticket sales pay the artists, and nothing else."), task("b2", "Close the invoices of the previous edition", "Ines", true)],
  },
  {
    id: "meeting",
    folder: "Team",
    title: "Minutes of December 14",
    blocks: [
      title("r1", "Decided"),
      text("r2", "Only one stage this year, but two slots per company."),
      title("r3", "Still to settle"),
      text("r4", "Pay what you want on Sunday: Tom is costing both options."),
      task("r5", "Compare pay-what-you-want with a single price of €8", "Tom"),
    ],
  },
];

export const PEOPLE: PresencePerson[] = [
  { id: "ines", name: "Ines Morvan", doing: "Reading Opening night" },
  { id: "tom", name: "Tom Achard", doing: "In Budget" },
  { id: "reviewer", name: "Reviewer", doing: "Checking the spelling", agent: true },
];

/** A sample server: it accepts everything, and a colleague finishes a task there after a few seconds. */
export const sampleServer = (pages: readonly Page[]): Server => ({
  send: () => new Promise((done) => setTimeout(done, 400)),
  listen(tell) {
    if (!pages.length) return () => undefined;
    const done = (value: boolean) => ({ do: "tick" as const, page: "opening", block: "o5", done: value });
    const timer = setTimeout(() => tell({ change: done(true), title: "Ines finished a task", detail: "Reread the contract of the Undertow company", undo: { label: "Reopen", change: done(false) } }), 7_000);
    return () => clearTimeout(timer);
  },
});
