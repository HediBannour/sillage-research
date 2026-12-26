import { useState } from "react";
import ControlRoom from "../../../packages/saas-kits/agent-control-room/src/app";
import type { Engine, News, Run } from "../../../packages/saas-kits/agent-control-room/src/engine";
import Metrics from "../../../packages/saas-kits/analytics-metrics/src/app";
import { NOTHING, type Load } from "../../../packages/saas-kits/analytics-metrics/src/source";
import Workspace from "../../../packages/saas-kits/collaborative-workspace/src/app";
import type { Page } from "../../../packages/saas-kits/collaborative-workspace/src/pages";
import type { Server } from "../../../packages/saas-kits/collaborative-workspace/src/server";
import Onboarding from "../../../packages/saas-kits/customer-onboarding/src/app";
import type { Host, Site } from "../../../packages/saas-kits/customer-onboarding/src/host";
import Platform from "../../../packages/saas-kits/developer-platform/src/app";
import type { Platform as Door } from "../../../packages/saas-kits/developer-platform/src/platform";
import Launch from "../../../packages/saas-kits/launch-landing/src/app";
import Settings from "../../../packages/saas-kits/workspace-settings/src/app";
import type { Desk, Space } from "../../../packages/saas-kits/workspace-settings/src/desk";
import { tell, type Scenes } from "./kit";

/** Les kits, branchés sur des serveurs écrits ici : ils échouent une fois, répondent tard, et parlent quand ils veulent. */
const soon = (ms = 120) => new Promise<void>((done) => setTimeout(done, ms));
/** Échoue la première fois qu'on lui demande chaque chose. */
function once() {
  const seen = new Set<string>();
  return async (what: string, why: string) => {
    tell(what);
    await soon();
    if (seen.has(what)) return;
    seen.add(what);
    throw new Error(why);
  };
}

const RUN: Run = {
  id: "virement",
  agent: "Trésorerie",
  title: "Payer le loyer",
  status: "waiting",
  startedAt: new Date(2026, 0, 5, 8, 0).getTime(),
  now: 4_000,
  waited: 1_000,
  spans: [{ id: "lire", name: "Lecture du bail", kind: "tool", start: 0, end: 3_000, status: "ok" }],
  halt: { kind: "approval", title: "Virer 1 200 €", effects: [{ label: "À", value: "Le propriétaire" }], reversible: true },
  limits: [{ id: "cost", used: 0.1, max: 1 }],
  memory: [{ id: "rules", label: "Consignes", tokens: 2_000 }],
  window: 100_000,
};
function myEngine(): Engine {
  let news: News = { runs: [], link: "opening" };
  const listeners = new Set<() => void>();
  const set = (next: Partial<News>) => {
    news = { ...news, ...next };
    for (const notify of listeners) notify();
  };
  const change = (id: string, next: Partial<Run>) => set({ runs: news.runs.map((r) => (r.id === id ? { ...r, ...next } : r)) });
  const ask = once();
  setTimeout(() => set({ runs: [RUN], link: "open" }), 600);
  return {
    read: () => news,
    follow(notify) {
      listeners.add(notify);
      return () => void listeners.delete(notify);
    },
    async start(text) {
      await ask("start", "File pleine");
      set({ runs: [{ ...RUN, id: "neuve", title: text, status: "queued", spans: [], now: 0, halt: undefined, waited: undefined }, ...news.runs] });
      return "neuve";
    },
    async resume(id) {
      await ask("resume", "La banque ne répond pas");
      change(id, { status: "running", halt: undefined, waited: undefined });
    },
    async deny(id, reason) {
      tell(`deny ${id} ${reason}`);
      change(id, { status: "refused", halt: undefined, outcome: "Rien n’a été payé." });
    },
    async stop(id) {
      await ask("stop", "Trop tard, le virement est parti");
      change(id, { status: "stopped", outcome: "Arrêté." });
    },
    raise: () => soon(),
    forget: () => soon(),
    compact: () => soon(),
  };
}

const PAGE: Page[] = [{ id: "p1", folder: "Notes", title: "Courses", blocks: [{ id: "b1", kind: "text", text: "Pain" }, { id: "b2", kind: "task", text: "Lait" }] }];
function myServer(): Server {
  let tries = 0;
  return {
    async send(changes) {
      tell(`${++tries} ${changes.map((c) => (c.do === "write" ? `write ${c.text}` : c.do)).join(", ")}`);
      await soon();
      if (tries < 3) throw new Error("503");
    },
    listen(hear) {
      // Une frappe silencieuse, puis une nouvelle qui se dit.
      const timers = [
        setTimeout(() => hear({ change: { do: "write", page: "p1", block: "b2", text: "Lait entier" } }), 500),
        setTimeout(() => hear({ change: { do: "tick", page: "p1", block: "b2", done: true }, title: "Zoé a fait les courses" }), 900),
      ];
      return () => timers.forEach(clearTimeout);
    },
  };
}

const myPlatform = (): Door => {
  const ask = once();
  return {
    async createKey(name, scope) {
      await ask("createKey", "Quota de clés atteint");
      return { key: { id: "neuve", name, scope, start: "relais_test_", end: "wxyz", created: "aujourd’hui", lastUsed: null }, secret: "relais_test_secretwxyz" };
    },
    revokeKey: () => ask("revokeKey", "Révocation refusée"),
    choosePlan: () => ask("choosePlan", "Carte expirée"),
    follow(hear) {
      const timer = setTimeout(() => hear({ id: "1", at: 0, method: "GET", path: "/v1/tracking/1", status: 200, ms: 4, endpoint: "Suivi" }), 400);
      return () => clearTimeout(timer);
    },
  };
};

/** Un seul montage de chaque porte, comme dans une vraie page. */
function Once<T>({ make, children }: { make: () => T; children: (door: T) => React.ReactNode }) {
  const [door] = useState(make);
  return children(door);
}
const load: Load = async (filters) => {
  tell(`load ${filters.period} ${filters.plans.join("+")}`);
  await soon();
  return { ...NOTHING, points: [{ label: "1 janv.", values: { revenue: 1_000 / filters.period, paid: 3, rate: 12, lost: 1 } }, { label: "2 janv.", values: { revenue: 2, paid: 3, rate: 12, lost: 1 } }], now: { revenue: 4_321, paid: 3, rate: 12, lost: 1 }, before: { revenue: 4_000, paid: 3, rate: 12, lost: 1 }, funnel: [{ label: "Voit le site", value: 10 }, { label: "S’abonne", value: 3 }], byChannel: [{ label: "Recherche", value: 3 }], covers: "Ma période" };
};

const SPACE: Space = {
  name: "Quai 4",
  domain: "quai.example",
  address: "quai-4",
  color: "#225577",
  people: [
    { id: "ana", name: "Ana Ruiz", email: "ana@quai.example", role: "owner", away: 0, twoStep: true, pages: 3 },
    { id: "bo", name: "Bo Lind", email: "bo@quai.example", role: "admin", away: 2, twoStep: true, pages: 5 },
    { id: "cleo", name: "Cléo Petit", email: "cleo@quai.example", role: "editor", away: 1, twoStep: false, pages: 1 },
  ],
  invites: [],
  tools: [{ id: "mail", name: "Courrier", purpose: "Lire vos messages.", state: "off" }],
  memories: [{ id: "m", text: "Livraison le mardi.", source: "Dit par Ana" }],
  forgetful: false,
  alerts: [{ id: "cite", label: "On vous cite", mail: false, app: true }],
  quiet: false,
  twoStep: false,
  devices: [{ id: "ici", name: "Ce poste", seen: "maintenant", here: true }, { id: "loin", name: "Vieux poste", seen: "hier" }],
  billing: { from: "2027-03-01", today: "2027-03-16", next: "2027-04-01", method: "Prélèvement", manage: "#", invoices: [] },
};
function myDesk(): Desk {
  const ask = once();
  const no = "Serveur occupé";
  const plain = (what: string) => ask(what, no);
  return {
    save: (change) => plain(`save ${JSON.stringify(change)}`),
    saveLogo: () => plain("logo").then(() => "data:,"),
    invite: (emails, role) => plain(`invite ${emails.join("+")} ${role}`).then(() => emails.map((email) => ({ id: email, email, role, sent: 0 }))),
    cancelInvite: (id) => plain(`cancel ${id}`),
    setRole: (id, role) => plain(`role ${id} ${role}`),
    removePerson: (id, heir) => plain(`remove ${id} ${heir}`),
    setTool: (id, access) => plain(`tool ${id} ${access}`).then(() => ({ id, name: "Courrier", purpose: "Lire vos messages.", state: access ? "on" : "off", access: access ?? undefined })),
    editMemory: (id, text) => plain(`memory ${id} ${text}`),
    setAlert: (id, way, on) => plain(`alert ${id} ${way} ${on}`),
    closeDevice: (id) => plain(`device ${id}`),
    exportAll: () => plain("export").then(() => "data:text/plain,tout"),
    close: () => plain("close").then(() => "2027-03-30"),
    reopen: () => plain("reopen"),
    askFor: (right) => plain(`askFor ${right}`),
  };
}

/** Un salon ouvert deux matinées. Il est neuf heures cinq un lundi : le premier créneau est déjà passé. */
const SALON: Site = {
  now: "2027-03-01T09:05",
  domain: "rdv.example",
  page: { name: "Salon Ruiz", service: "une coupe", minutes: 60, days: [1, 4], from: 540, to: 720 },
  bookings: [{ id: "bo", start: "2027-03-04T11:00", minutes: 60, name: "Bo" }],
  busy: [],
  facts: [],
};
function myHost(): Host {
  const ask = once();
  const no = "Serveur occupé";
  return {
    keepDraft: (page) => tell(`draft ${page.name}/${page.service}`),
    sendCode: (email) => (tell(`code ${email}`), soon()),
    enter: async (email, code) => (tell(`enter ${email} ${code}`), await soon(), code === "111111" ? "Ce code n’est plus bon." : undefined),
    publish: (page) => ask(`publish ${page.name}`, no).then(() => "salon-ruiz-2"),
    save: (page) => ask(`save ${page.days.join("")} ${page.from}-${page.to}`, no),
    book: (start, name) => ask(`book ${start} ${name}`, "Quelqu’un vient de prendre ce créneau.").then(() => ({ id: start, start, minutes: 60, name, trial: true })),
    cancel: (id) => ask(`cancel ${id}`, no),
    linkCalendar: () => ask("calendar", no).then(() => [{ start: "2027-03-01T10:30", minutes: 15 }]),
    mark: (fact, on) => ask(`mark ${fact} ${on}`, no),
  };
}

export const kits: Scenes = {
  "kit-escale": () => <Once make={myHost}>{(host) => <Onboarding host={host} initial={SALON} signIn="#compte" />}</Once>,
  "kit-escale-en-ligne": () => <Once make={myHost}>{(host) => <Onboarding host={host} initial={{ ...SALON, address: "salon-ruiz" }} />}</Once>,
  "kit-regie": () => <Once make={myEngine}>{(engine) => <ControlRoom engine={engine} />}</Once>,
  "kit-etabli": () => <Once make={myServer}>{(server) => <Workspace initial={PAGE} server={server} people={[]} />}</Once>,
  "kit-relais": () => <Once make={myPlatform}>{(platform) => <Platform platform={platform} initial={{ keys: [], usage: { from: "2027-02-01", days: [[1_000, 1_000, 0]] }, calls: [], plan: "essai" }} />}</Once>,
  "kit-cadence": () => <Metrics load={load} />,
  "kit-reglages": () => <Once make={myDesk}>{(desk) => <Settings desk={desk} initial={SPACE} me="ana" />}</Once>,
  "kit-reglages-membre": () => <Once make={myDesk}>{(desk) => <Settings desk={desk} initial={{ ...SPACE, billing: undefined }} me="cleo" />}</Once>,
  "kit-etalon": () => (
    <Launch
      reserve={async (asked) => {
        tell(JSON.stringify(asked));
        await soon();
        if (asked.email.startsWith("non")) throw new Error("Cette adresse n’existe pas");
      }}
    />
  ),
};
