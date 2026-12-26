import type { PulseHit, PulseMessage, PulseTotals } from "./protocol";

/**
 * Le compteur, côté navigateur. Sans bibliothèque et sans identifiant : la seule chose gardée sur l'appareil
 * est le mois de la dernière visite comptée, pour ne pas compter deux fois la même personne.
 */

export type PulseStatus = "waiting" | "live" | "snapshot" | "offline";

export interface PulseState {
  /** `live` : connexion ouverte. `snapshot` : totaux lus une fois. `offline` : rien ne répond, les derniers totaux datent. */
  status: PulseStatus;
  totals: PulseTotals | null;
  hit: PulseHit | null;
}

const KEY = "sillage-pulse-month";
const PING = 45_000;
/** Un onglet caché depuis deux minutes n'est plus « en ligne ». */
const HIDDEN = 120_000;

/** « Ne pas me suivre » ou « Global Privacy Control » : la page lit les totaux, sans entrer dans le compte. */
function refusesTracking(): boolean {
  const asked = navigator as Navigator & { globalPrivacyControl?: boolean };
  return asked.globalPrivacyControl === true || navigator.doNotTrack === "1";
}

/** Le mois déjà compté par cette page. Quand le stockage est refusé, il évite de recompter à chaque reconnexion. */
let counted: string | null = null;
const read = () => {
  try {
    return counted ?? localStorage.getItem(KEY);
  } catch {
    return counted;
  }
};
const write = (month: string) => {
  counted = month;
  try {
    localStorage.setItem(KEY, month);
  } catch {
    // Stockage refusé : la personne sera recomptée à sa prochaine visite, rien de plus.
  }
};

/** Se connecte au Worker et appelle `onChange` à chaque nouvelle. Rend la fonction qui arrête tout. */
export function connectPulse(address: string, onChange: (state: PulseState) => void): () => void {
  const base = address.replace(/\/$/, "");
  let state: PulseState = { status: "waiting", totals: null, hit: null };
  let socket: WebSocket | null = null;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let beat: ReturnType<typeof setInterval> | undefined;
  let away: ReturnType<typeof setTimeout> | undefined;
  let misses = 0;
  let stopped = false;

  const set = (next: Partial<PulseState>) => {
    state = { ...state, ...next };
    if (!stopped) onChange(state);
  };
  const readTotals = async () => {
    try {
      const answer = await fetch(`${base}/totals`);
      if (!answer.ok) throw new Error(String(answer.status));
      set({ status: "snapshot", totals: (await answer.json()) as PulseTotals });
    } catch {
      set({ status: "offline" });
    }
  };
  const close = () => {
    clearTimeout(retry);
    clearInterval(beat);
    const old = socket;
    socket = null;
    old?.close(1000);
  };
  const open = () => {
    if (stopped || socket) return;
    const month = new Date().toISOString().slice(0, 7);
    const first = read() !== month;
    const line = new WebSocket(`${base.replace(/^http/, "ws")}/live${first ? "?new=1" : ""}`);
    socket = line;
    line.onmessage = ({ data }) => {
      if (typeof data !== "string" || data === "pong") return;
      const message = JSON.parse(data) as PulseMessage;
      if (message.type === "totals") {
        const { type: _, ...totals } = message;
        misses = 0;
        write(month);
        set({ status: "live", totals });
      } else {
        const { online, month: visitors, total, hit } = message;
        set({ totals: { since: month, places: [], ...state.totals, online, month: visitors, total }, hit: hit ?? state.hit });
      }
    };
    line.onclose = () => {
      if (socket !== line) return;
      socket = null;
      clearInterval(beat);
      misses += 1;
      // Objet plein ou quota atteint : les totaux restent peut-être lisibles. Une simple coupure, elle, a droit à un second essai.
      if (misses === (state.totals ? 2 : 1)) void readTotals();
      retry = setTimeout(open, Math.min(120_000, 1000 * 2 ** misses) * (0.7 + Math.random() * 0.6));
    };
    beat = setInterval(() => {
      if (line.readyState === WebSocket.OPEN) line.send("ping");
    }, PING);
  };
  const onVisibility = () => {
    clearTimeout(away);
    if (document.hidden) away = setTimeout(close, HIDDEN);
    else open();
  };

  if (refusesTracking()) void readTotals();
  else {
    if (!document.hidden) open();
    document.addEventListener("visibilitychange", onVisibility);
  }
  return () => {
    stopped = true;
    clearTimeout(away);
    document.removeEventListener("visibilitychange", onVisibility);
    close();
  };
}
