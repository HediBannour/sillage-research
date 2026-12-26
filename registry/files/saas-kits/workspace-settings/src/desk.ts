import type { Connector, ConnectorAccess } from "@/components/sillage/agent-ui/connector-list";
import type { Memory } from "@/components/sillage/agent-ui/memory-list";
import type { Invite, Person, Right, Role } from "./people";
import type { Billing } from "./plan";

/** Par où l'on est prévenu : par mail, ou dans l'application. */
export type Way = "mail" | "app";
/** Un évènement dont on peut être prévenu. */
export interface Alert extends Record<Way, boolean> {
  id: string;
  label: string;
}
/** Un appareil où le compte est ouvert. */
export interface Device {
  id: string;
  name: string;
  /** Prêt à lire : « Lyon, il y a 3 h ». */
  seen: string;
  /** Celui que la personne utilise en ce moment. */
  here?: boolean;
  /** Première fois que ce compte s'y ouvre. */
  fresh?: boolean;
}
export interface Space {
  name: string;
  /** `pages.example`, puis le dernier morceau de l'adresse, celui qui se choisit. */
  domain: string;
  address: string;
  /** Adresse de l'image. Sans elle, l'initiale du nom. */
  logo?: string;
  /** En six chiffres : « #b4442c ». */
  color: string;
  people: readonly Person[];
  invites: readonly Invite[];
  tools: readonly Connector[];
  memories: readonly Memory[];
  /** L'assistant ne retient plus rien de nouveau. */
  forgetful: boolean;
  alerts: readonly Alert[];
  /** Aucune alerte entre 19 h et 8 h, sauf une panne. */
  quiet: boolean;
  /** Tout le monde entre en deux étapes. */
  twoStep: boolean;
  devices: readonly Device[];
  /** Absent pour qui n'a pas le droit de payer : ne l'envoyez pas, plutôt que de le cacher. */
  billing?: Billing;
  /** Le jour de la fermeture, si elle est prévue : « 2027-01-05 ». */
  closing?: string;
}

/** Les réglages qui n'ont qu'une valeur. */
export type Change = Partial<Pick<Space, "name" | "address" | "color" | "forgetful" | "quiet" | "twoStep">>;

/**
 * La porte vers votre serveur. Il vérifie chaque droit : ce que l'écran cache ou grise n'est qu'une politesse.
 * Une promesse refusée s'affiche avec son message, et rien ne change à l'écran.
 */
export interface Desk {
  save: (change: Change) => Promise<void>;
  /** Reçoit l'image recadrée, rend son adresse. */
  saveLogo: (image: Blob) => Promise<string>;
  /** Rend les invitations telles que vous les avez enregistrées. */
  invite: (emails: readonly string[], role: Role) => Promise<readonly Invite[]>;
  cancelInvite: (id: string) => Promise<void>;
  /** `owner` transmet l'espace : l'ancien propriétaire passe en administration. */
  setRole: (person: string, role: Role) => Promise<void>;
  /** Coupe l'accès tout de suite. `heir` reprend les pages. */
  removePerson: (person: string, heir: string) => Promise<void>;
  setTool: (id: string, access: ConnectorAccess | null) => Promise<Connector>;
  editMemory: (id: string, text: string | null) => Promise<void>;
  /** Une seule case à la fois : deux choix rapprochés ne s'écrasent pas. */
  setAlert: (id: string, way: Way, on: boolean) => Promise<void>;
  /** Un appareil, ou tous sauf celui-ci. */
  closeDevice: (id: string | "others") => Promise<void>;
  /** Prépare une archive de tout l'espace, rend son adresse. */
  exportAll: () => Promise<string>;
  /** Prévoit la fermeture, rend le jour où tout s'efface. */
  close: () => Promise<string>;
  reopen: () => Promise<void>;
  /** Quelqu'un demande un droit qu'il n'a pas. Prévenez ceux qui peuvent le donner. */
  askFor: (right: Right) => Promise<void>;
}

/** Attend le serveur, puis met l'écran à jour. S'il refuse, rien ne bouge et l'appel échoue à son tour. */
export type Keep = <T>(work: Promise<T>, next: (space: Space, got: T) => Space) => Promise<void>;
/** Ce que chaque page reçoit. */
export interface PageProps {
  space: Space;
  desk: Desk;
  keep: Keep;
  /** La personne connectée. */
  me: Person;
  may: (right: Right) => boolean;
}

export const said = (error: unknown) => (error instanceof Error ? error.message : "Le serveur n’a pas répondu. Rien n’a changé, réessayez.");
