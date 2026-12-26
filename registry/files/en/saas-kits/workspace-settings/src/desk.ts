import type { Connector, ConnectorAccess } from "@/components/sillage/agent-ui/connector-list";
import type { Memory } from "@/components/sillage/agent-ui/memory-list";
import type { Invite, Person, Right, Role } from "./people";
import type { Billing } from "./plan";

/** Where you are told: by mail, or in the app. */
export type Way = "mail" | "app";
/** An event you can be told about. */
export interface Alert extends Record<Way, boolean> {
  id: string;
  label: string;
}
/** A device where the account is open. */
export interface Device {
  id: string;
  name: string;
  /** Ready to read: “Lyon, 3 h ago”. */
  seen: string;
  /** The one the person is using right now. */
  here?: boolean;
  /** The first time this account is opened there. */
  fresh?: boolean;
}
export interface Space {
  name: string;
  /** `pages.example`, then the last part of the address, the one you choose. */
  domain: string;
  address: string;
  /** Address of the image. Without it, the first letter of the name. */
  logo?: string;
  /** In six digits: “#b4442c”. */
  color: string;
  people: readonly Person[];
  invites: readonly Invite[];
  tools: readonly Connector[];
  memories: readonly Memory[];
  /** The assistant stops remembering anything new. */
  forgetful: boolean;
  alerts: readonly Alert[];
  /** No alert between 7 pm and 8 am, except an outage. */
  quiet: boolean;
  /** Everyone signs in with two steps. */
  twoStep: boolean;
  devices: readonly Device[];
  /** Left out for anyone who may not pay: do not send it, rather than hiding it. */
  billing?: Billing;
  /** The day it closes, if closing is scheduled: “2027-01-05”. */
  closing?: string;
}

/** The settings that hold a single value. */
export type Change = Partial<Pick<Space, "name" | "address" | "color" | "forgetful" | "quiet" | "twoStep">>;

/**
 * The door to your server. It checks every right: what the screen hides or grays out is only a courtesy.
 * A rejected promise shows its message, and nothing changes on screen.
 */
export interface Desk {
  save: (change: Change) => Promise<void>;
  /** Receives the cropped image, returns its address. */
  saveLogo: (image: Blob) => Promise<string>;
  /** Returns the invitations as you saved them. */
  invite: (emails: readonly string[], role: Role) => Promise<readonly Invite[]>;
  cancelInvite: (id: string) => Promise<void>;
  /** `owner` hands over the workspace: the former owner becomes an admin. */
  setRole: (person: string, role: Role) => Promise<void>;
  /** Cuts access right away. `heir` takes over the pages. */
  removePerson: (person: string, heir: string) => Promise<void>;
  setTool: (id: string, access: ConnectorAccess | null) => Promise<Connector>;
  editMemory: (id: string, text: string | null) => Promise<void>;
  /** One box at a time: two quick choices do not overwrite each other. */
  setAlert: (id: string, way: Way, on: boolean) => Promise<void>;
  /** One device, or all of them except this one. */
  closeDevice: (id: string | "others") => Promise<void>;
  /** Prepares an archive of the whole workspace, returns its address. */
  exportAll: () => Promise<string>;
  /** Schedules the closing, returns the day everything is erased. */
  close: () => Promise<string>;
  reopen: () => Promise<void>;
  /** Someone asks for a right they do not have. Tell the people who can grant it. */
  askFor: (right: Right) => Promise<void>;
}

/** Waits for the server, then updates the screen. If it refuses, nothing moves and the call fails in turn. */
export type Keep = <T>(work: Promise<T>, next: (space: Space, got: T) => Space) => Promise<void>;
/** What every page receives. */
export interface PageProps {
  space: Space;
  desk: Desk;
  keep: Keep;
  /** The signed-in person. */
  me: Person;
  may: (right: Right) => boolean;
}

export const said = (error: unknown) => (error instanceof Error ? error.message : "The server did not answer. Nothing has changed, try again.");
