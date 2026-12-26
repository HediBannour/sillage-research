import type { Booking, Host, Site } from "./host";
import { BLANK, slugOf, type Page, type Taken } from "./slots";

// Un atelier de vélo d'exemple, un lundi de janvier. À supprimer une fois votre serveur branché.
export type Scene = "new" | "draft" | "live";

const PIGNON: Page = { name: "Atelier Pignon", service: "une révision de vélo", minutes: 45, days: [2, 3, 4, 5, 6], from: 540, to: 1080 };
const FIRST: Booking = { id: "b1", start: "2027-01-07T14:15", minutes: 45, name: "Lina" };
/** Ce qu'un agenda contient déjà : le déjeuner, et une livraison. */
const CALENDAR: Taken[] = [...["05", "06", "07", "08", "09"].map((day) => ({ start: `2027-01-${day}T12:00`, minutes: 90 })), { start: "2027-01-05T09:00", minutes: 60 }];

export const sampleSite = (scene: Scene): Site => ({
  now: "2027-01-04T10:10",
  domain: "escale.example",
  page: scene === "new" ? BLANK : scene === "draft" ? { ...PIGNON, service: "" } : PIGNON,
  bookings: scene === "live" ? [FIRST] : [],
  busy: [],
  facts: scene === "live" ? ["tried", "shared"] : [],
  ...(scene === "live" && { address: "atelier-pignon" }),
});

/** Un serveur d'exemple : il répond oui à tout, un peu après. */
export function sampleHost(): Host {
  const yes = () => new Promise<void>((done) => setTimeout(done, 400));
  return {
    keepDraft: () => undefined,
    sendCode: yes,
    enter: () => yes().then(() => undefined),
    publish: (page) => yes().then(() => slugOf(page.name) || "ma-page"),
    save: yes,
    book: (start, name) => yes().then(() => ({ id: crypto.randomUUID(), start, minutes: 45, name, trial: true })),
    cancel: yes,
    linkCalendar: () => yes().then(() => CALENDAR),
    mark: yes,
  };
}
