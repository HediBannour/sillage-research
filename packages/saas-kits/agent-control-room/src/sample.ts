import type { Engine, Halt, LimitId, News, Run, RunStatus } from "./engine";

/**
 * Un moteur d'exemple : des tâches écrites d'avance, jouées à la vraie vitesse.
 * À supprimer une fois le vôtre branché : aucun autre fichier que `app.tsx` ne s'en sert.
 */
export type Scene = "live" | "empty" | "offline";

/** Une étape, datée en millisecondes de travail depuis le début de la tâche. */
interface Step {
  id: string;
  parentId?: string;
  name: string;
  kind: "model" | "tool";
  start: number;
  end: number;
  detail?: string;
}
interface Script {
  id: string;
  agent: string;
  title: string;
  steps: Step[];
  /** `refused` : ce que l'on lit après un refus. `step` : l'étape en panne. */
  halt?: Halt & { refused?: string; step?: string };
  /** Ce qui se passe une fois l'accord donné, ou la panne reprise. Daté depuis l'arrêt. */
  after?: Step[];
  result: string;
  /** En euros, par seconde de travail. */
  rate: number;
  /** Jetons déjà pris au départ. */
  memory: { rules: number; tools: number; files: number; talk: number };
}
/** Une tâche en train de se jouer. */
export interface Play {
  script: Script;
  /** Temps de travail, en millisecondes. Négatif : la tâche est en file. */
  clock: number;
  /** Temps passé à attendre quelqu'un. */
  waited: number;
  resumed?: boolean;
  refused?: boolean;
  stopped?: boolean;
  dropped?: string[];
  compacted?: boolean;
  raised?: Partial<Record<LimitId, number>>;
}

const lastEnd = (steps: readonly Step[]) => Math.max(0, ...steps.map((s) => s.end));
/** Moment où la tâche s'arrête d'elle-même la première fois. */
export const haltAt = (script: Script) => lastEnd(script.steps);
export const totalOf = (script: Script) => haltAt(script) + lastEnd(script.after ?? []);
const limitOf = ({ script, resumed }: Play) => (resumed || !script.halt ? totalOf(script) : haltAt(script));

export function statusOf(play: Play): RunStatus {
  const { script, clock } = play;
  if (play.stopped) return "stopped";
  if (play.refused) return "refused";
  if (clock < 0) return "queued";
  if (script.halt && !play.resumed && clock >= haltAt(script)) return script.halt.kind === "approval" ? "waiting" : "failed";
  return clock >= totalOf(script) ? "done" : "running";
}

/** Fait avancer une tâche. Celle qui attend n'avance pas : c'est son attente qui grandit. */
export function advance(play: Play, ms: number): Play {
  const status = statusOf(play);
  if (status === "waiting") return { ...play, waited: play.waited + ms };
  return status === "running" || status === "queued" ? { ...play, clock: Math.min(limitOf(play), play.clock + ms) } : play;
}

const WINDOW = 200_000;
/** Départ des tâches d'exemple. Une heure écrite, pas celle de l'horloge : le serveur et le navigateur affichent alors le même journal. */
const STARTED_AT = new Date(2026, 11, 22, 9, 12).getTime();

/** Ce que l'écran voit d'une tâche. Une étape à venir n'y figure pas : un vrai moteur ne la connaît pas non plus. */
export function viewOf(play: Play): Run {
  const { script, clock, waited, raised = {} } = play;
  const { id, agent, title, halt, after = [], rate, memory } = script;
  const status = statusOf(play);
  const at = haltAt(script);
  const now = Math.max(0, clock + waited);
  const live = status === "running" || status === "waiting";
  const show = (step: Step, shift: number): Run["spans"] => {
    const [start, end] = [step.start + shift, step.end + shift];
    return start > now ? [] : [{ ...step, start, end: end > now ? (live ? undefined : now) : end, status: halt?.step === step.id ? "error" : "ok" }];
  };
  const spans = clock <= 0 ? [] : script.steps.flatMap((s) => show(s, 0));
  if (halt?.kind === "approval" && clock >= at)
    spans.push({ id: `${id}-you`, name: "Votre accord", kind: "human", start: at, end: status === "waiting" ? undefined : at + waited, detail: "Le temps passé à vous attendre. L’agent n’a rien facturé pendant ce temps." });
  if (play.resumed) spans.push(...after.flatMap((s) => show(s, at + waited)));
  const worked = Math.max(0, clock);
  const total = totalOf(script);
  const ends: Partial<Record<RunStatus, string>> = { done: script.result, refused: halt?.refused, stopped: "Arrêtée à votre demande. Le travail déjà fait est gardé dans la trace." };
  const calls = [...script.steps, ...after.map((s) => ({ ...s, start: s.start + at }))].filter((s) => s.kind === "tool");
  return {
    id,
    agent,
    title,
    status,
    startedAt: STARTED_AT,
    now,
    spans,
    halt: status === "waiting" || status === "failed" ? halt : undefined,
    waited: status === "waiting" ? waited : undefined,
    outcome: ends[status],
    left: status === "running" ? limitOf(play) - clock : undefined,
    limits: [
      { id: "cost", used: (worked / 1000) * rate, projected: (total / 1000) * rate, max: raised.cost ?? 0.8 },
      { id: "time", used: worked / 1000, projected: total / 1000, max: raised.time ?? 60 },
      { id: "calls", used: calls.filter((s) => s.start < worked).length, projected: calls.length, max: raised.calls ?? 12 },
    ],
    memory: [
      { id: "rules", label: "Consignes", tokens: memory.rules },
      { id: "tools", label: "Outils", tokens: memory.tools },
      { id: "files", label: "Pièces lues", tokens: memory.files, removable: true },
      { id: "talk", label: "Conversation", tokens: play.compacted ? 5_400 : memory.talk + Math.round(worked * 0.9) },
    ].filter((p) => p.tokens > 0 && !play.dropped?.includes(p.id)),
    window: WINDOW,
  };
}

const TICK = 200;
export function sampleEngine(scene: Scene = "live"): Engine {
  const link = scene === "offline" ? "lost" : "open";
  let plays = scene === "empty" ? [] : PLAYS;
  let news: News = { runs: plays.map(viewOf), link };
  let timer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  const set = (next: Play[]) => {
    plays = next;
    news = { runs: plays.map(viewOf), link };
    for (const notify of listeners) notify();
  };
  const change = async (id: string, next: (play: Play) => Partial<Play>) => {
    if (link === "lost") throw new Error("Connexion perdue. Rien n’est parti.");
    set(plays.map((p) => (p.script.id === id ? { ...p, ...next(p) } : p)));
  };
  return {
    read: () => news,
    follow(notify) {
      listeners.add(notify);
      if (link === "open") timer ??= setInterval(() => document.hidden || set(plays.map((p) => advance(p, TICK))), TICK);
      return () => {
        listeners.delete(notify);
        if (listeners.size) return;
        clearInterval(timer);
        timer = undefined;
      };
    },
    async start(text) {
      const play = playOf(text, plays.length + 1);
      set([play, ...plays]);
      return play.script.id;
    },
    resume: (id) => change(id, () => ({ resumed: true })),
    deny: (id) => change(id, () => ({ refused: true })),
    stop: (id) => change(id, () => ({ stopped: true })),
    raise: (id, limit) => change(id, (p) => ({ raised: { ...p.raised, [limit]: (viewOf(p).limits.find((l) => l.id === limit)?.projected ?? 1) * 1.25 } })),
    forget: (id, part) => change(id, (p) => ({ dropped: [...(p.dropped ?? []), part] })),
    compact: (id) => change(id, () => ({ compacted: true })),
  };
}

const step = (id: string, kind: Step["kind"], name: string, start: number, end: number, detail?: string, parentId?: string): Step => ({ id, kind, name, start, end, detail, parentId });
const memory = (rules: number, tools: number, files: number, talk: number) => ({ rules, tools, files, talk });

const PAYMENTS: Script = {
  id: "payments",
  agent: "Comptabilité",
  title: "Rapprocher les paiements de décembre",
  rate: 0.021,
  memory: memory(6_200, 14_800, 38_400, 21_000),
  steps: [
    step("p1", "model", "Plan", 0, 1_700, "Compare le relevé aux factures ouvertes, puis isole les retards."),
    step("p2", "tool", "Relevé bancaire", 1_750, 4_200, "bank.statement\u00a0: 212 écritures du 1er au 21 décembre."),
    step("p3", "tool", "Factures ouvertes", 1_760, 3_100, "invoices.search\u00a0: 47 factures."),
    step("p4", "model", "Rapprochement", 4_250, 11_900, "44 factures rapprochées. Trois sont échues depuis plus de trente jours."),
    step("p5", "tool", "Lecture des échanges", 7_400, 9_600, "mail.search\u00a0: aucune réponse des trois clients depuis la dernière relance.", "p4"),
    step("p6", "model", "Rédaction des relances", 11_950, 15_200),
  ],
  halt: {
    kind: "approval",
    title: "Envoyer trois relances de paiement",
    reversible: false,
    refused: "Relances écartées. Les brouillons restent dans la messagerie.",
    effects: [
      { label: "À", value: "Imprimerie du Quai, Le Préau, La Verrière" },
      { label: "Montant", value: "4 372,50 € en tout" },
      { label: "Ton", value: "Deuxième relance, sans pénalité" },
    ],
  },
  after: [step("p7", "tool", "Envoi", 100, 1_900, "mail.send\u00a0: trois messages partis."), step("p8", "tool", "Note au grand livre", 1_950, 3_100, "ledger.annotate\u00a0: trois lignes.")],
  result: "44 factures rapprochées sur 47. Trois relances envoyées pour 4 372,50 €.",
};

const RELEASE: Script = {
  id: "dependencies",
  agent: "Entretien du code",
  title: "Mettre à jour la bibliothèque de dates",
  rate: 0.021,
  memory: memory(9_100, 21_300, 52_000, 33_000),
  steps: [
    step("d1", "model", "Lecture du journal des versions", 0, 4_600, "Deux changements de comportement repérés, dont l’arrondi des demi-journées."),
    step("d2", "tool", "Installation", 4_700, 9_100, "pnpm up\u00a0: une dépendance changée."),
    step("d3", "model", "Adaptation du code", 9_200, 19_400, "Quatre fichiers modifiés."),
    step("d4", "tool", "Suite de tests", 19_500, 27_800, "2 tests échouent dans refunds.test.ts, l’arrondi a changé."),
  ],
  halt: {
    kind: "failure",
    step: "d4",
    reason: "Deux tests échouent dans refunds.test.ts",
    advice: "L’arrondi des demi-journées a changé dans la nouvelle version. L’agent peut corriger le calcul, ou vous pouvez revenir à la version précédente.",
  },
  after: [step("d5", "model", "Correction de l’arrondi", 100, 5_200, "Arrondi explicite au jour supérieur."), step("d6", "tool", "Suite de tests, deuxième passage", 5_300, 12_600, "318 tests passent.")],
  result: "Bibliothèque à jour, 318 tests passent. La demande de fusion attend votre relecture.",
};

const TICKETS: Script = {
  id: "tickets",
  agent: "Support",
  title: "Trier les messages de la nuit",
  rate: 0.012,
  memory: memory(4_800, 9_600, 17_500, 12_000),
  steps: [
    step("t1", "tool", "Nouveaux messages", 0, 1_300, "inbox.list\u00a0: 38 messages."),
    step("t2", "model", "Classement", 1_400, 24_000, "Par sujet, puis par urgence."),
    step("t3", "tool", "Commandes citées", 6_000, 9_800, "orders.batch\u00a0: 21 commandes lues en une requête.", "t2"),
    step("t4", "tool", "Suivi du transporteur", 10_200, 15_900, "carrier.track\u00a0: 9 colis, dont 4 retardés par la neige.", "t2"),
    step("t5", "model", "Brouillons de réponse", 24_100, 46_000),
  ],
  result: "38 messages triés, 31 brouillons prêts. Quatre colis retardés sont signalés en tête.",
};

const INTERVIEWS: Script = {
  id: "interviews",
  agent: "Recherche",
  title: "Résumer six entretiens d’utilisateurs",
  rate: 0.018,
  memory: memory(3_900, 6_100, 71_000, 9_000),
  steps: [
    step("e1", "tool", "Transcriptions", 0, 2_100, "files.read\u00a0: six fichiers, 41 000 mots."),
    step("e2", "model", "Lecture croisée", 2_200, 18_700),
    step("e3", "model", "Synthèse", 18_800, 26_000, "Trois constats, chacun avec les citations qui le portent."),
  ],
  result: "Trois constats, onze citations. Le plus net\u00a0: personne ne trouve l’export.",
};

const TRANSLATION: Script = {
  id: "translation",
  agent: "Traduction",
  title: "Traduire la page des tarifs en italien",
  rate: 0.009,
  memory: memory(5_200, 3_000, 8_400, 1_000),
  steps: [step("i1", "tool", "Page source", 0, 900), step("i2", "model", "Traduction", 1_000, 9_500, "Vouvoiement, comme sur le site français."), step("i3", "model", "Relecture des montants", 9_600, 13_000)],
  result: "Page traduite. Les montants et les unités ont été relus.",
};

export const PLAYS: Play[] = [
  { script: PAYMENTS, clock: 15_200, waited: 8_000 },
  { script: TICKETS, clock: 12_400, waited: 0 },
  { script: RELEASE, clock: 27_800, waited: 0 },
  { script: TRANSLATION, clock: -9_000, waited: 0 },
  { script: INTERVIEWS, clock: 26_000, waited: 0 },
];

/** Une tâche donnée depuis l'écran. */
function playOf(title: string, count: number): Play {
  return {
    clock: -1_500,
    waited: 0,
    script: {
      id: `task-${count}`,
      agent: "Généraliste",
      title,
      rate: 0.015,
      memory: memory(4_000, 8_200, 0, 1_200),
      steps: [step(`n${count}-1`, "model", "Plan", 0, 2_400), step(`n${count}-2`, "tool", "Recherche dans les documents", 2_500, 6_100), step(`n${count}-3`, "model", "Réponse", 6_200, 12_000)],
      result: "Tâche d’exemple terminée. Branchez votre moteur pour obtenir un vrai résultat.",
    },
  };
}
