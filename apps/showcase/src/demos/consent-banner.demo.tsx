import { useState } from "react";
import { ConsentBanner, type Consent, type Purpose } from "@/interactions/consent-banner";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const PURPOSES: Purpose[] = [
  { id: "session", label: "Vous garder connecté", detail: "Un seul cookie, effacé quand vous partez.", required: true },
  { id: "audience", label: "Compter les visites", detail: "Un prestataire mesure les pages lues, sans votre nom." },
  { id: "ads", label: "Montrer nos annonces ailleurs", detail: "Deux régies sauront que vous êtes passé ici." },
];
// #endregion

const NAMES: Record<string, string> = { session: "votre connexion", audience: "le compte des visites", ads: "nos annonces" };

function Page({ known, mini }: { known: boolean; mini: boolean }) {
  const [consent, setConsent] = useState<Consent | null>(known ? { given: ["audience"], asked: ["audience", "ads"], at: "2026-06-02T09:00:00.000Z" } : null);
  const [open, setOpen] = useState(!known);
  const stored = ["session", ...(consent?.given ?? [])].map((id) => NAMES[id]);
  const banner = (
    <ConsentBanner open={open} onOpenChange={setOpen} purposes={PURPOSES} value={consent} onChange={setConsent} contained className={mini ? "max-h-none" : ""}>
      Caldera vous demande votre accord pour deux usages.
    </ConsentBanner>
  );
  const again = (
    <button type="button" onClick={() => setOpen(true)} className="min-h-9 rounded-control underline decoration-edge underline-offset-4 outline-mark outline-offset-2 hover:decoration-current focus-visible:outline-2">Vos choix de cookies</button>
  );
  const kept = <p role="status" className="text-ink-2">Déposé sur cet appareil&nbsp;: {stored.join(", ")}.</p>;
  // La vignette montre le bandeau seul, à sa hauteur : ses deux boutons sont le sujet.
  if (mini) return <div className="relative grid h-100 w-full content-center justify-items-start gap-1 px-8">{again}{kept}{banner}</div>;
  return (
    <div className="relative flex size-full min-h-[38rem] flex-1 flex-col overflow-hidden p-6 text-sm sm:p-10">
      <h3 className="text-2xl font-medium tracking-tight">Réparer une lampe à abat-jour</h3>
      <p className="mt-3 max-w-prose text-ink-2">Débranchez-la d’abord. Puis changez la douille plutôt que le câble&nbsp;: c’est elle qui chauffe.</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
        {again}
        {kept}
      </div>
      {banner}
    </div>
  );
}

export default defineDemo({
  fill: true,
  controls: { known: { kind: "toggle", label: "Choix déjà fait", value: false } },
  presets: [
    { label: "Première visite", set: { known: false } },
    { label: "Choix déjà fait", set: { known: true } },
  ],
  render: ({ known }, mini = false) => <Page key={String(known)} known={known} mini={mini} />,
  act: async (hand) => {
    await hand.press(["label", 0], [0.93, 0.4]);
    await hand.wait(600);
    await hand.press(["button", -1]);
    await hand.wait(1300);
    // Le choix se retrouve, et se reprend.
    await hand.press(["button", 0]);
    await hand.wait(1200);
  },
  usage: () => ({
    hooks: "const [consent, setConsent] = useState<Consent | null>(null);\nconst [open, setOpen] = useState(true);",
    jsx: `<>\n  <button type="button" onClick={() => setOpen(true)}>Vos choix de cookies</button>\n  ${tag("ConsentBanner", ["open={open}", "onOpenChange={setOpen}", "purposes={PURPOSES}", "value={consent}", "onChange={setConsent}"], "Caldera vous demande votre accord pour deux usages.").replace(/\n/g, "\n  ")}\n</>`,
  }),
});
