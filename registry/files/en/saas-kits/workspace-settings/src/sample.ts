import type { Connector } from "@/components/sillage/agent-ui/connector-list";
import type { Desk, Space } from "./desk";
import type { Person } from "./people";

// A sample workspace, that of a ceramics studio. Delete it once your server is connected.
export type Scene = "owner" | "editor" | "closing";

const PEOPLE: Person[] = [
  { id: "nora", name: "Nora Lemaire", email: "nora@caldera.example", role: "owner", away: 0, twoStep: true, pages: 41 },
  { id: "ines", name: "Ines Moreau", email: "ines@caldera.example", role: "admin", away: 0, twoStep: true, pages: 87 },
  { id: "leo", name: "Leo Garnier", email: "leo@caldera.example", role: "editor", away: 1, twoStep: false, pages: 12 },
  { id: "tom", name: "Tom Vasseur", email: "tom@caldera.example", role: "editor", away: 3, twoStep: true, pages: 58 },
  { id: "aya", name: "Aya Benali", email: "aya@caldera.example", role: "editor", away: 64, twoStep: false, pages: 16 },
  { id: "claire", name: "Claire Roche", email: "claire@cabinet-roche.example", role: "viewer", away: 22, twoStep: true, pages: 0 },
];
const TOOLS: Connector[] = [
  { id: "calendar", name: "Calendar", purpose: "Read your appointments to prepare for Monday.", state: "on", access: "read", account: "atelier@caldera.example", used: "4 min ago", usedBy: ["The Monday summary"] },
  { id: "orders", name: "Orders", purpose: "Follow sales and log returns.", state: "on", access: "write", account: "Caldera shop", used: "yesterday", usedBy: ["The Monday summary", "The out-of-stock alert"] },
  { id: "books", name: "Accounting", purpose: "Find an invoice without searching for it.", state: "off" },
];

/** The workspace, as the signed-in person sees it. */
export function sampleSpace(scene: Scene): Space {
  return {
    name: "Caldera",
    domain: "pages.example",
    address: "caldera",
    color: "#b4442c",
    people: PEOPLE,
    invites: [{ id: "i1", email: "sam@caldera.example", role: "editor", sent: 2 }],
    tools: TOOLS,
    memories: [
      { id: "m1", text: "The kiln is booked on Thursdays.", source: "Said by Ines on December 3" },
      { id: "m2", text: "Prices are written with all taxes included.", source: "Said by Nora on November 12" },
      { id: "m3", text: "Tom handles deliveries.", source: "Inferred from 9 pages out of 11", guessed: true },
    ],
    forgetful: false,
    alerts: [
      { id: "mention", label: "Someone mentions you", mail: true, app: true },
      { id: "task", label: "A task is assigned to you", mail: false, app: true },
      { id: "comment", label: "Someone replies to your comment", mail: false, app: true },
      { id: "summary", label: "The Monday summary is ready", mail: true, app: false },
    ],
    quiet: true,
    twoStep: false,
    devices: [
      { id: "d1", name: "Computer, Firefox", seen: "Lyon, now", here: true },
      { id: "d2", name: "Phone, Safari", seen: "Lyon, 3 h ago" },
      { id: "d3", name: "Computer, Chrome", seen: "Nantes, Sunday at 11:40 pm", fresh: true },
    ],
    // The invoices only go to people who may see them.
    ...(scene !== "editor" && {
      billing: {
        from: "2026-12-01",
        today: "2026-12-22",
        next: "2027-01-01",
        method: "Card ending in 4242",
        manage: "https://paiement.example/caldera",
        invoices: [
          { id: "f3", date: "2026-12-01", amount: 40, href: "https://pages.example/factures/2026-12.pdf" },
          { id: "f2", date: "2026-11-01", amount: 40, href: "https://pages.example/factures/2026-11.pdf" },
          { id: "f1", date: "2026-10-01", amount: 34.32, href: "https://pages.example/factures/2026-10.pdf" },
        ],
      },
    }),
    ...(scene === "closing" && { closing: "2027-01-05" }),
  };
}
export const sampleMe = (scene: Scene) => (scene === "editor" ? "leo" : "nora");

/** A sample server: it says yes to everything, a moment later. */
export function sampleDesk(): Desk {
  const yes = () => new Promise<void>((done) => setTimeout(done, 350));
  return {
    save: yes,
    saveLogo: (image) => yes().then(() => URL.createObjectURL(image)),
    invite: (emails, role) => yes().then(() => emails.map((email) => ({ id: crypto.randomUUID(), email, role, sent: 0 }))),
    cancelInvite: yes,
    setRole: yes,
    removePerson: yes,
    setTool: (id, access) =>
      yes().then(() => {
        const { usedBy: _, used: __, ...tool } = TOOLS.find((t) => t.id === id) ?? { id, name: id, purpose: "" };
        return access ? { ...tool, state: "on", access, account: "atelier@caldera.example" } : { ...tool, state: "off" };
      }),
    editMemory: yes,
    setAlert: yes,
    closeDevice: yes,
    exportAll: () => yes().then(() => URL.createObjectURL(new Blob(["# Caldera\n"], { type: "text/markdown" }))),
    close: () => yes().then(() => "2027-01-05"),
    reopen: yes,
    askFor: yes,
  };
}
