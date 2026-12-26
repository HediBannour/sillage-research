import type { Connector } from "@/components/sillage/agent-ui/connector-list";
import type { Desk, Space } from "./desk";
import type { Person } from "./people";

// Un espace d'exemple, celui d'un atelier de céramique. À supprimer une fois votre serveur branché.
export type Scene = "owner" | "editor" | "closing";

const PEOPLE: Person[] = [
  { id: "nora", name: "Nora Lemaire", email: "nora@caldera.example", role: "owner", away: 0, twoStep: true, pages: 41 },
  { id: "ines", name: "Inès Moreau", email: "ines@caldera.example", role: "admin", away: 0, twoStep: true, pages: 87 },
  { id: "leo", name: "Leo Garnier", email: "leo@caldera.example", role: "editor", away: 1, twoStep: false, pages: 12 },
  { id: "tom", name: "Tom Vasseur", email: "tom@caldera.example", role: "editor", away: 3, twoStep: true, pages: 58 },
  { id: "aya", name: "Aya Benali", email: "aya@caldera.example", role: "editor", away: 64, twoStep: false, pages: 16 },
  { id: "claire", name: "Claire Roche", email: "claire@cabinet-roche.example", role: "viewer", away: 22, twoStep: true, pages: 0 },
];
const TOOLS: Connector[] = [
  { id: "calendar", name: "Agenda", purpose: "Lire vos rendez-vous pour préparer le lundi.", state: "on", access: "read", account: "atelier@caldera.example", used: "il y a 4 min", usedBy: ["Le résumé du lundi"] },
  { id: "orders", name: "Commandes", purpose: "Suivre les ventes et noter les retours.", state: "on", access: "write", account: "Boutique Caldera", used: "hier", usedBy: ["Le résumé du lundi", "L’alerte de rupture"] },
  { id: "books", name: "Comptabilité", purpose: "Retrouver une facture sans la chercher.", state: "off" },
];

/** L'espace, tel que le voit la personne connectée. */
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
      { id: "m1", text: "Le four est réservé le jeudi.", source: "Dit par Inès le 3 décembre" },
      { id: "m2", text: "Les prix s’écrivent toutes taxes comprises.", source: "Dit par Nora le 12 novembre" },
      { id: "m3", text: "Tom s’occupe des livraisons.", source: "Déduit de 9 pages sur 11", guessed: true },
    ],
    forgetful: false,
    alerts: [
      { id: "mention", label: "Quelqu’un vous cite", mail: true, app: true },
      { id: "task", label: "Une tâche vous arrive", mail: false, app: true },
      { id: "comment", label: "Une réponse à votre commentaire", mail: false, app: true },
      { id: "summary", label: "Le résumé du lundi est prêt", mail: true, app: false },
    ],
    quiet: true,
    twoStep: false,
    devices: [
      { id: "d1", name: "Ordinateur, Firefox", seen: "Lyon, maintenant", here: true },
      { id: "d2", name: "Téléphone, Safari", seen: "Lyon, il y a 3 h" },
      { id: "d3", name: "Ordinateur, Chrome", seen: "Nantes, dimanche à 23 h 40", fresh: true },
    ],
    // Les factures ne partent que vers qui a le droit de les voir.
    ...(scene !== "editor" && {
      billing: {
        from: "2026-12-01",
        today: "2026-12-22",
        next: "2027-01-01",
        method: "Carte terminant par 4242",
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

/** Un serveur d'exemple : il répond oui à tout, un peu après. */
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
