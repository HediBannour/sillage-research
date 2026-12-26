import type { Page, Taken } from "./slots";

export interface Booking extends Taken {
  id: string;
  name: string;
  /** Pris par la personne à qui est la page, pour voir. */
  trial?: boolean;
}
/** Ce qui a déjà été fait. Les premiers pas se cochent d'après ces faits, jamais à la main. */
export type Fact = "tried" | "shared" | "linked" | "skipped" | "tidy";

export interface Site {
  /** L'heure de l'atelier, donnée par votre serveur : « 2027-01-04T10:10 ». */
  now: string;
  /** Votre domaine, puis l'adresse de la page : « escale.example/atelier-pignon ». Sans adresse, c'est encore un brouillon. */
  domain: string;
  address?: string;
  page: Page;
  bookings: readonly Booking[];
  /** Les moments pris dans l'agenda relié. */
  busy: readonly Taken[];
  facts: readonly Fact[];
}

/** La porte vers votre serveur. Une promesse refusée s'affiche avec son message, et l'écran garde ce qui était écrit. */
export interface Host {
  /** Garde la phrase en cours sur l'appareil, sans compte : `localStorage` suffit. Rendez-la dans `initial` au retour. */
  keepDraft: (page: Page) => void;
  /** Envoie un code. Répondez pareil que l'adresse soit connue ou non. */
  sendCode: (email: string) => Promise<void>;
  /** Ouvre la session. Rend la raison d'un refus, ou rien. */
  enter: (email: string, code: string) => Promise<string | undefined>;
  /** Met en ligne et rend l'adresse. Si elle est prise, donnez la plus proche qui soit libre. */
  publish: (page: Page) => Promise<string>;
  /** Change une page déjà en ligne. Les rendez-vous pris ne bougent pas. */
  save: (page: Page) => Promise<void>;
  /** Prend un créneau. Lui seul sait si quelqu'un vient de le prendre : refusez alors, avec une phrase. */
  book: (start: string, name: string) => Promise<Booking>;
  /** Annule, et prévient la personne si ce n'était pas un essai. */
  cancel: (id: string) => Promise<void>;
  /** Relie l'agenda et rend les moments déjà pris. */
  linkCalendar: () => Promise<readonly Taken[]>;
  /** Retient ou oublie un fait que lui seul ne verrait pas : le lien copié, l'étape passée, la liste rangée. */
  mark: (fact: Fact, on: boolean) => Promise<void>;
}

export const said = (error: unknown) => (error instanceof Error ? error.message : "Le serveur n’a pas répondu. Réessayez.");
