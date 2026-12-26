import type { ContextPart } from "@/components/sillage/agent-ui/context-window-meter";
import type { TraceSpan } from "@/components/sillage/agent-ui/trace-waterfall";

export type RunStatus = "queued" | "running" | "waiting" | "failed" | "done" | "refused" | "stopped";
/** Ce qui arrête une tâche : un accord à donner, ou une panne. */
export type Halt =
  | { kind: "approval"; title: string; effects: { label: string; value: string }[]; reversible: boolean }
  | { kind: "failure"; reason: string; advice: string };
export type LimitId = "cost" | "time" | "calls";

/** Une tâche telle que l'écran la montre. Les durées sont en millisecondes, comptées depuis son départ. */
export interface Run {
  id: string;
  agent: string;
  title: string;
  status: RunStatus;
  /** Instant du départ. Il date le journal. */
  startedAt: number;
  /** Temps écoulé. */
  now: number;
  /** Les étapes commencées. Sans `end`, l'étape est en cours. */
  spans: TraceSpan[];
  /** Ce qui l'arrête, tant qu'elle attend ou qu'elle est en panne. */
  halt?: Halt;
  /** Depuis combien de temps elle attend votre accord. */
  waited?: number;
  /** Ce qu'elle a donné, une fois finie, refusée ou arrêtée. */
  outcome?: string;
  /** Travail encore prévu, si votre moteur le sait. */
  left?: number;
  /** Le coût en euros, le temps en secondes, les appels en nombre. */
  limits: { id: LimitId; used: number; max: number; projected?: number }[];
  /** Ce que l'agent a en mémoire, et la taille de sa fenêtre, en jetons. */
  memory: ContextPart[];
  window: number;
}

export interface News {
  runs: readonly Run[];
  /** `opening` avant la première réponse, `lost` quand le flux est coupé : on lit, on ne décide plus. */
  link: "opening" | "open" | "lost";
}

/**
 * La porte vers votre moteur d'agents. L'écran envoie des demandes et montre ce que `read` lui rend : il ne décide de rien.
 * Une promesse rejetée s'affiche avec son message, et la demande peut être refaite.
 */
export interface Engine {
  /** Le dernier état connu. Le même objet tant que rien n'a changé. */
  read: () => News;
  /** Prévient à chaque changement (SSE, WebSocket). Rend la fonction qui arrête de suivre. */
  follow: (notify: () => void) => () => void;
  /** Lance une tâche, et rend son identifiant. */
  start: (text: string) => Promise<string>;
  /** Accorde ce qui est demandé, ou laisse l'agent corriger sa panne. */
  resume: (run: string) => Promise<void>;
  /** Refuse. La raison est vide si la personne n'en donne pas. */
  deny: (run: string, reason: string) => Promise<void>;
  stop: (run: string) => Promise<void>;
  /** Relève une limite du budget. */
  raise: (run: string, limit: LimitId) => Promise<void>;
  /** Retire une pièce de la mémoire. */
  forget: (run: string, part: string) => Promise<void>;
  /** Résume la conversation pour faire de la place. */
  compact: (run: string) => Promise<void>;
}
