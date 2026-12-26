import { useRef, useState } from "react";
import { AnswerFeedback, type Feedback } from "@/agent-ui/answer-feedback";
import { ConnectorList, type Connector } from "@/agent-ui/connector-list";
import { PromptSuggestions, type Blank, type Suggestion } from "@/agent-ui/prompt-suggestions";
import { ConsentBanner, type Consent, type Purpose } from "@/interactions/consent-banner";
import { EmptyState } from "@/interactions/empty-state";
import { NoticeBanner, type Notice } from "@/interactions/notice-banner";
import { SetupChecklist, type SetupStep } from "@/interactions/setup-checklist";
import { SignIn } from "@/interactions/sign-in";
import { tell, Value, type Scenes } from "./kit";

const after = (ms: number, fails = false) => new Promise<void>((done, no) => setTimeout(() => (fails ? no(new Error("panne")) : done()), ms));

// --- Avis ---
const REASONS = [
  { id: "wrong", label: "Faux" },
  { id: "partial", label: "Incomplet" },
];
/** `delays` : le temps de chaque réponse, dans l'ordre des envois. Négatif : elle est refusée. */
function Rate({ delays }: { delays: readonly number[] }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const turn = useRef(0);
  return (
    <>
      <AnswerFeedback
        reasons={REASONS}
        value={feedback}
        onChange={(next) => {
          const delay = delays[turn.current++] ?? 0;
          tell(next ? [next.verdict, next.reasons.join("+"), next.comment].filter(Boolean).join(" ") : "retiré");
          return after(Math.abs(delay), delay < 0).then(() => setFeedback(next));
        }}
      />
      <Value>{feedback?.verdict ?? "aucun"}</Value>
    </>
  );
}

// --- Suggestions ---
const IDEAS: Suggestion[] = [
  { id: "a", label: "Qui n’a pas payé ?" },
  { id: "b", label: "Relancer {un client}", prompt: "Prépare une relance pour {un client}, sans l’envoyer." },
  { id: "c", label: "Comparer {ce mois} à {un autre}" },
  { id: "d", label: "Que commander ?" },
];
function Ideas({ disabled = false }: { disabled?: boolean }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const fill = (text: string, blanks: Blank[]) => {
    const el = field.current;
    if (!el) return;
    el.value = text;
    el.focus();
    el.setSelectionRange(blanks[0]?.start ?? 0, blanks[0]?.end ?? 0);
  };
  return (
    <>
      <PromptSuggestions label="Pour commencer" items={IDEAS} count={2} disabled={disabled} onSend={(text) => tell(`parti ${text}`)} onFill={fill} />
      <textarea ref={field} aria-label="Message" className="w-full border" />
    </>
  );
}

// --- Outils ---
const TOOLS: Connector[] = [
  { id: "mail", name: "Messagerie", purpose: "Lit les demandes.", state: "on", usedBy: ["Tri", "Relances"] },
  { id: "books", name: "Comptabilité", purpose: "Retrouve une facture.", state: "expired" },
  { id: "calendar", name: "Agenda", purpose: "Pose un rendez-vous." },
];
function Tools({ fails = false }: { fails?: boolean }) {
  const [items, setItems] = useState(TOOLS);
  const change = (id: string, next: Partial<Connector>, what: string) => {
    tell(what);
    return after(60, fails).then(() => setItems((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one))));
  };
  return (
    <ConnectorList
      label="Outils"
      items={items}
      onConnect={(id) => change(id, { state: "on", access: "read" }, `brancher ${id}`)}
      onAccess={(id, access) => change(id, { access }, `${access} ${id}`)}
      onDisconnect={(id) => change(id, { state: "off" }, `débrancher ${id}`)}
    />
  );
}

// --- Entrée ---
function Door({ down = false }: { down?: boolean }) {
  return (
    <SignIn
      title="Entrer"
      resendAfter={1}
      onEmail={(email) => {
        tell(`mail ${email}`);
        return after(30, down);
      }}
      onCode={async (code, email) => {
        tell(`code ${code} ${email}`);
        await after(30);
        return code === "482913" ? undefined : "Mauvais code.";
      }}
      className="max-w-88"
    />
  );
}

// --- Bandeau ---
const INFO: Notice = { id: "info", tone: "info", text: "Coupure dimanche." };
const WARN: Notice = { id: "warn", tone: "warn", text: "Essai bientôt fini.", action: { label: "Choisir", onClick: () => tell("choisir") } };
const BAD: Notice = { id: "bad", tone: "bad", text: "Carte refusée.", sticky: true };
function Notices({ start }: { start: readonly Notice[] }) {
  const [notices, setNotices] = useState(start);
  return (
    <>
      <NoticeBanner
        notices={notices}
        onDismiss={(id) => {
          tell(`fermé ${id}`);
          setNotices((all) => all.filter((one) => one.id !== id));
        }}
      />
      <button id="incident" type="button" onClick={() => setNotices((all) => [...all, BAD])}>Incident</button>
      <button id="fixed" type="button" onClick={() => setNotices((all) => all.filter((one) => one.id !== "bad"))}>Réglé</button>
    </>
  );
}

// --- Premiers pas ---
type Facts = Record<"data" | "pay" | "team" | "open", boolean>;
function Steps() {
  const [facts, setFacts] = useState<Facts>({ data: true, pay: false, team: false, open: false });
  const [skipped, setSkipped] = useState<string[]>([]);
  const act = (id: keyof Facts) => () => setFacts((all) => ({ ...all, [id]: true }));
  const steps: SetupStep[] = [
    { id: "data", title: "Importer", why: "Pour commencer.", done: facts.data },
    { id: "pay", title: "Payer", why: "Pour encaisser.", done: facts.pay, action: { label: "Brancher", onClick: act("pay") } },
    { id: "team", title: "Inviter", why: "Pour relire à deux.", done: facts.team, optional: true, skipped: skipped.includes("team"), action: { label: "Envoyer l’invitation", onClick: act("team") } },
    { id: "open", title: "Ouvrir", why: "Pour vendre.", done: facts.open, action: { label: "Ouvrir maintenant", onClick: act("open") } },
  ];
  return (
    <>
      <SetupChecklist label="Premiers pas" steps={steps} onSkip={(id, skip) => setSkipped((all) => (skip ? [...all, id] : all.filter((one) => one !== id)))} onClose={() => tell("rangé")} className="max-w-96">
        Et maintenant, vendez.
      </SetupChecklist>
      <button id="colleague" type="button" onClick={act("pay")}>Un collègue paie</button>
    </>
  );
}

// --- Cookies ---
const PURPOSES: Purpose[] = [
  { id: "session", label: "Connexion", detail: "Un cookie.", required: true },
  { id: "audience", label: "Visites", detail: "Un prestataire compte." },
  { id: "ads", label: "Annonces", detail: "Deux régies." },
];
function Cookies({ saved = null }: { saved?: Consent | null }) {
  const [consent, setConsent] = useState(saved);
  const [open, setOpen] = useState(!saved);
  return (
    <>
      <button id="manage" type="button" onClick={() => setOpen(true)}>Vos choix</button>
      <ConsentBanner
        open={open}
        onOpenChange={setOpen}
        purposes={PURPOSES}
        value={consent}
        onChange={(next) => {
          tell(`${next.given.join("+") || "rien"} sur ${next.asked.join("+")} ${Number.isNaN(Date.parse(next.at)) ? "sans date" : "daté"}`);
          setConsent(next);
        }}
      />
    </>
  );
}

export const welcome: Scenes = {
  feedback: () => <Rate delays={[30, 30, 30]} />,
  "feedback-refused": () => <Rate delays={[-30, 30]} />,
  "feedback-fast": () => <Rate delays={[1500, 10, 10]} />,
  ideas: () => <Ideas />,
  "ideas-busy": () => <Ideas disabled />,
  tools: () => <Tools />,
  "tools-down": () => <Tools fails />,
  door: () => <Door />,
  "door-down": () => <Door down />,
  notices: () => <Notices start={[INFO, WARN]} />,
  "notices-late": () => <Notices start={[]} />,
  "empty-filters": () => (
    <EmptyState
      kind="filtered"
      title="Aucune facture ne correspond"
      filters={[
        { id: "client", label: "Garage Morel", back: 0 },
        { id: "late", label: "En retard", back: 12 },
        { id: "june", label: "Juin", back: 1 },
      ]}
      onRemove={(id) => tell(`enlever ${id}`)}
      action={{ label: "Tout effacer", onClick: () => tell("tout") }}
    />
  ),
  "empty-ask": () => <EmptyState kind="denied" title="Réservé à la comptabilité" action={{ label: "Demander l’accès", onClick: () => after(60), done: "Demande envoyée à Nora" }} />,
  "empty-refused": () => <EmptyState kind="failed" title="Rien ne s’est chargé" action={{ label: "Réessayer", onClick: () => after(60, true) }} />,
  steps: () => <Steps />,
  cookies: () => <Cookies />,
  "cookies-again": () => <Cookies saved={{ given: ["audience"], asked: ["audience", "ads"], at: "2026-01-01T00:00:00.000Z" }} />,
};
