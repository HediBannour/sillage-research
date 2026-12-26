import { useEffect, useState } from "react";
import { CommandPanel, type Command } from "@/interactions/command-palette";
import { CopyAgentPromptButton } from "@/interactions/copy-agent-prompt-button";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { InteractiveCard } from "@/interactions/interactive-card";
import { MagneticDropzone } from "@/interactions/magnetic-dropzone";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import { OtpInput, type OtpStatus } from "@/interactions/otp-input";
import { ToastStack, useToasts, type Toast } from "@/interactions/toast-stack";
import { Button } from "~/ui/button";
import { endless } from "~/vignettes/beat";
import { Acted, type Act } from "~/vignettes/hand";

interface Vignette {
  play: boolean;
  /** Faux quand la carte restera figée : la pièce montre alors son état le plus parlant. */
  live?: boolean;
}
const nothing = () => undefined;

const make = (id: string, label: string, keywords: string[] = [], hint?: string): Command => ({ id, label, group: "Actions", keywords, hint, onSelect: nothing });
const COMMANDS = [
  make("new", "Créer une facture", ["nouvelle", "facturer"], "F"),
  make("remind", "Relancer un client", ["impayé", "retard"], "R"),
  make("export", "Exporter le grand livre", ["comptable", "fec"]),
  make("quotes", "Devis en attente", ["propositions"]),
  make("vat", "Déclaration de TVA", ["impôts"]),
  make("settings", "Réglages de l’entreprise", ["logo", "siret"]),
];
function Bar() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [ran, setRan] = useState<string | null>(null);
  const run = ({ label }: Command) => {
    setRan(label);
    setQuery("");
    setActive(0);
  };
  return (
    <div className="flex h-68 w-[34rem] shrink-0 flex-col overflow-hidden rounded-panel border border-rule bg-paper shadow-float">
      <div className="min-h-0 flex-1 overflow-hidden">
        <CommandPanel commands={COMMANDS} query={query} onQueryChange={setQuery} active={active} onActiveChange={setActive} onRun={run} />
      </div>
      {ran && <p key={ran} className="border-t border-rule bg-good-wash px-4 py-2.5 text-sm font-medium text-good transition-opacity duration-(--sr-dur-base) starting:opacity-0">{`Lancé\u00a0: ${ran}`}</p>}
    </div>
  );
}
// Deux lettres éparses suffisent, ou un mot que l'étiquette ne contient pas.
const SEARCH: Act = async (hand) => {
  await hand.type("input", "gl", 210);
  await hand.wait(650);
  await hand.key("input", "Enter");
  await hand.wait(900);
  await hand.type("input", "impayé", 110);
  await hand.wait(500);
  await hand.key("input", "Enter");
  await hand.wait(900);
  await hand.key("input", "ArrowDown");
  await hand.key("input", "ArrowDown");
  await hand.wait(600);
};
export const Palette = ({ play }: Vignette) => <Acted play={play} act={SEARCH}><Bar /></Acted>;

const TASK = "Ajoute un filtre de période au tableau de bord. Passe la période en paramètre, garde la sélection dans l’adresse.";
function Handoff({ filled }: { filled: boolean }) {
  const [text, setText] = useState(filled ? TASK : "");
  return (
    <div className="flex w-[25rem] shrink-0 flex-col items-center gap-5">
      <CopyAgentPromptButton prompt={TASK} />
      <textarea value={text} onChange={(e) => setText(e.target.value)} aria-label="Demander à l’agent" placeholder="Demander à l’agent" className="h-24 w-full resize-none rounded-panel border border-edge bg-surface p-3.5 text-sm text-ink outline-none placeholder:text-ink-3" />
    </div>
  );
}
const HAND_OVER: Act = async (hand) => {
  await hand.press("button");
  await hand.wait(800);
  await hand.paste("textarea", TASK);
  await hand.wait(2200);
};
export const Prompt = ({ play, live }: Vignette) => <Acted play={play} act={HAND_OVER}><Handoff filled={!live} /></Acted>;

const FILTERS = [
  { value: "all", label: "Toutes" },
  { value: "review", label: "À relire" },
  { value: "waiting", label: "En attente du client" },
  { value: "done", label: "Closes" },
] as const;
const REQUESTS = [
  { title: "Carte d’accès perdue", state: "review" },
  { title: "Devis pour la toiture", state: "waiting" },
  { title: "Fuite au troisième étage", state: "review" },
  { title: "Ampoule du hall", state: "done" },
] as const;
function Requests() {
  const [shown, setShown] = useState<(typeof FILTERS)[number]["value"]>("all");
  return (
    <div className="h-52 w-[25rem] shrink-0">
      <FluidSegmentedControl label="Filtrer les demandes" options={FILTERS} value={shown} onChange={setShown} />
      <ul className="mt-4 px-1 text-sm">
        {REQUESTS.filter(({ state }) => shown === "all" || state === shown).map(({ title, state }) => (
          <li key={title} className="flex justify-between gap-6 border-t border-rule py-2 transition-opacity duration-(--sr-dur-base) starting:opacity-0">
            {title}
            <span className="text-ink-2">{FILTERS.find((f) => f.value === state)?.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
const SORT = endless(async (hand) => {
  await hand.press(["[role=radio]", 1]);
  await hand.wait(750);
  // L'indicateur se prend aussi à la main.
  await hand.drag(["[role=radio]", 1], [0.5, 0.5], { on: ["[role=radio]", 3], ms: 1100 });
  await hand.wait(750);
  await hand.press(["[role=radio]", 2]);
  await hand.wait(750);
  await hand.press(["[role=radio]", 0]);
  await hand.wait(500);
});
export const Segmented = ({ play }: Vignette) => <Acted play={play} act={SORT}><Requests /></Acted>;

const upload = (_: File, { signal, onProgress }: { signal: AbortSignal; onProgress: (ratio: number) => void }) =>
  new Promise<void>((resolve) => {
    let ratio = 0;
    const timer = setInterval(() => {
      ratio += 0.05;
      onProgress(Math.min(1, ratio));
      if (ratio < 1) return;
      clearInterval(timer);
      resolve();
    }, 70);
    signal.addEventListener("abort", () => clearInterval(timer));
  });
const file = (name: string, type: string) => new File([new Uint8Array(240_000)], name, { type });
// De vrais fichiers sont remis au vrai composant. Le second est refusé avant d'être lâché.
const GIVE: Act = async (hand) => {
  await hand.carry(file("facture-2026-118.pdf", "application/pdf"), "[tabindex]", [[0.86, 1.1], [0.52, 0.4]]);
  await hand.wait(1300);
  await hand.carry(file("archive.zip", "application/zip"), "[tabindex]", [[0.6, 0.5]], false);
  await hand.carry(file("plan-atelier.png", "image/png"), "[tabindex]", [[0.44, 0.5]]);
  await hand.wait(2200);
};
export const Dropzone = ({ play }: Vignette) => (
  <Acted play={play} act={GIVE}>
    <div className="h-80 w-[30rem] shrink-0">
      <MagneticDropzone accept=".pdf,image/*" maxBytes={10_000_000} hint="PDF ou image, 10 Mo au plus" onUpload={upload} />
    </div>
  </Acted>
);

const LINES = (rows: readonly (readonly [string, string])[]) => (
  <dl className="grid gap-3.5 px-6 py-7 text-sm">
    {rows.map(([name, value]) => (
      <div key={name} className="flex justify-between gap-6"><dt>{name}</dt><dd className="text-ink-2">{value}</dd></div>
    ))}
  </dl>
);
const TABS = [
  { id: "tracking", label: "Suivi", content: LINES([["Préparée", "Lundi, 9 h 12"], ["Expédiée", "Lundi, 17 h 40"], ["À Lille", "Mardi, 6 h 05"], ["En tournée", "Mardi, 8 h 20"]]) },
  { id: "invoice", label: "Facture", content: LINES([["Hors taxes", "218,00 €"], ["TVA", "43,60 €"]]) },
  { id: "notes", label: "Notes", content: LINES([["Interphone en panne", "Passer par la cour"]]) },
];
const LEAF = endless(async (hand) => {
  await hand.press(["[role=tab]", 1]);
  await hand.wait(1100);
  await hand.press(["[role=tab]", 2]);
  await hand.wait(1100);
  await hand.press(["[role=tab]", 0]);
  await hand.wait(900);
}, 500);
export const Tabs = ({ play }: Vignette) => (
  <Acted play={play} act={LEAF}>
    <div className="h-56 w-[23rem] shrink-0"><MorphingTabs label="Commande" tabs={TABS} /></div>
  </Acted>
);

const FRONT = (
  <div className="flex h-full flex-col justify-between p-6">
    <p className="text-lg font-medium">Bibliothèque de l’Horloge</p>
    <svg viewBox="0 0 120 60" className="ms-auto w-2/5 text-amber" fill="none" stroke="currentColor" strokeWidth="1.4">
      {[8, 16, 24, 32, 40, 48].map((r) => <path key={r} d={`M${60 - r} 58a${r} ${r} 0 0 1 ${2 * r} 0`} />)}
      <path d="M60 58 84 22" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
    <p className="text-ink-2">Awa Diallo</p>
  </div>
);
const BACK = <p className="flex h-full items-end p-6 text-ink-2">Dix emprunts à la fois, trois semaines chacun.</p>;
// Elle s'incline sous la main, puis se fait retourner d'un geste.
const TURN = endless(async (hand) => {
  await hand.trace("[role=group]", [[0.14, 0.2], [0.8, 0.14], [0.9, 0.8], [0.3, 0.86], [0.12, 0.5]], 3000);
  await hand.drag("[role=group]", [0.96, 0.46], { from: [0.1, 0.5], ms: 700 });
  await hand.wait(900);
  await hand.trace("[role=group]", [[0.9, 0.3], [0.4, 0.14], [0.16, 0.7], [0.9, 0.56]], 2000);
  await hand.drag("[role=group]", [0.04, 0.46], { from: [0.9, 0.5], ms: 700 });
  await hand.wait(700);
}, 500);
export const Card = ({ play }: Vignette) => (
  <Acted play={play} act={TURN}>
    <InteractiveCard label="Carte de bibliothèque" front={FRONT} back={BACK} thickness={10} tilt={18} className="mb-0! aspect-[8/5] w-96 shrink-0 [&>button]:hidden" />
  </Acted>
);

const SMS = "Bibliothèque de l’Horloge. Votre code\u00a0: 482 913";
function SignIn({ ready }: { ready: boolean }) {
  const [code, setCode] = useState(ready ? "482913" : "");
  const [status, setStatus] = useState<OtpStatus>(ready ? "success" : "idle");
  const [taken, setTaken] = useState(false);
  useEffect(() => {
    if (status !== "checking") return;
    const timer = setTimeout(() => setStatus("success"), 1100);
    return () => clearTimeout(timer);
  }, [status]);
  const says: Partial<Record<OtpStatus, string>> = { checking: "Vérification…", success: "Code accepté." };
  return (
    <div className="flex w-[19.4rem] shrink-0 flex-col items-start gap-7">
      <button type="button" onClick={() => setTaken(true)} className="press rounded-panel rounded-es-none bg-lift px-4 py-3 text-start text-sm">
        {SMS}
        <span className="mt-1 block text-xs text-ink-2">{taken ? "Message copié" : "Message reçu"}</span>
      </button>
      <OtpInput label="Code reçu par SMS" value={code} onChange={setCode} status={status} message={says[status]} onComplete={() => setStatus("checking")} />
    </div>
  );
}
// Le message entier est collé : le champ n'en garde que le code.
const PASTE: Act = async (hand) => {
  await hand.press("button", [0.7, 0.4]);
  await hand.wait(500);
  await hand.paste("input", SMS);
  await hand.wait(3000);
};
export const Otp = ({ play, live }: Vignette) => <Acted play={play} act={PASTE}><SignIn ready={!live} /></Acted>;

const NEWS: Omit<Toast, "id">[] = [
  { title: "Nadia a rejoint le projet", duration: 0 },
  { title: "Facture 2026-118 envoyée", tone: "good", duration: 0 },
  { title: "L’export n’a pas démarré", tone: "bad", duration: 0 },
];
function Inbox({ ready }: { ready: boolean }) {
  const { toasts, push, dismiss } = useToasts(ready ? NEWS.map((toast, i) => ({ ...toast, id: String(i) })) : []);
  const [sent, setSent] = useState(0);
  const announce = () => {
    const next = NEWS[sent % NEWS.length];
    setSent(sent + 1);
    if (next) push(next);
  };
  return (
    <div className="relative flex h-66 w-[20.5rem] shrink-0 items-start justify-center">
      <Button look="primary" onClick={announce}>Envoyer un message</Button>
      <ToastStack toasts={toasts} onDismiss={dismiss} position="bottom-center" contained className="w-full" />
    </div>
  );
}
// Sous la main, la pile s'écarte. Un message se chasse d'un geste, d'un côté ou de l'autre.
const CHASE: Act = async (hand) => {
  await hand.press("> * > button");
  await hand.wait(250);
  await hand.press("> * > button");
  await hand.wait(250);
  await hand.press("> * > button");
  await hand.wait(600);
  await hand.over("ol > li", [0.42, 0.5]);
  await hand.wait(700);
  await hand.drag(["ol > li", 1], [1.05, 0.5], { ms: 480 });
  await hand.wait(600);
  await hand.drag("ol > li", [-0.2, 0.5], { ms: 480 });
  await hand.wait(700);
};
export const Toasts = ({ play, live }: Vignette) => <Acted play={play} act={CHASE}><Inbox ready={!live} /></Acted>;
