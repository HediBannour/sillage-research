import { useState } from "react";
import { NoticeBanner, type Notice } from "@/interactions/notice-banner";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const NOTICES: Notice[] = [
  { id: "window", tone: "info", text: "Coupure prévue dimanche de 6 h à 7 h. Vos données restent lisibles.", action: { label: "Voir le détail", href: "https://caldera.example/status" } },
  { id: "trial", tone: "warn", text: "Votre essai se termine dans 3 jours. Ensuite, vos collègues ne pourront plus ouvrir l’espace.", action: { label: "Choisir une offre", href: "https://caldera.example/plans" } },
  { id: "card", tone: "bad", sticky: true, text: "Votre carte a été refusée. Sans nouveau moyen de paiement, l’accès s’arrête le 28 juin.", action: { label: "Changer de carte", href: "https://caldera.example/billing" } },
];
// #endregion

const NAMES: Record<string, string> = { window: "Une coupure est prévue", trial: "L’essai se termine", card: "La carte est refusée" };

function App({ start, mini }: { start: readonly string[]; mini?: boolean }) {
  const [on, setOn] = useState(start);
  return (
    <div className={`flex size-full flex-1 flex-col ${mini ? "min-h-72 overflow-hidden rounded-panel border border-rule" : "min-h-80"}`}>
      {/* Les liens de l'exemple ne mènent nulle part : la démonstration les retient. */}
      <div onClickCapture={(e) => e.target instanceof Element && e.target.closest("a") && e.preventDefault()}>
        <NoticeBanner notices={NOTICES.filter((one) => on.includes(one.id))} onDismiss={(id) => setOn((all) => all.filter((one) => one !== id))} />
      </div>
      <fieldset className="m-auto grid gap-1 p-6 text-sm">
        <legend className="mb-2 text-ink-2">Ce qui se passe en ce moment</legend>
        {NOTICES.map(({ id }) => (
          <label key={id} className="flex min-h-9 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={on.includes(id)} onChange={(e) => setOn((all) => (e.target.checked ? [...all, id] : all.filter((one) => one !== id)))} className="size-4 accent-mark" />
            {NAMES[id]}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

const START: Record<string, readonly string[]> = { "Trois à la fois": ["window", "trial", "card"], "À savoir": ["window"], Incident: ["card"] };

export default defineDemo({
  fill: true,
  controls: { now: { kind: "select", label: "Situation", options: ["Trois à la fois", "À savoir", "Incident"], value: "Trois à la fois" } },
  presets: [
    { label: "Trois à la fois", set: { now: "Trois à la fois" } },
    { label: "À savoir", set: { now: "À savoir" } },
    { label: "Incident", set: { now: "Incident" } },
  ],
  render: ({ now }, mini) => <App key={now} start={START[now] ?? []} mini={mini} />,
  act: async (hand) => {
    const next = ["section button", 0] as const;
    await hand.press(next);
    await hand.wait(1100);
    await hand.press(next);
    await hand.wait(1100);
    await hand.press(["section button", -1]);
    await hand.wait(1000);
    // La carte est réglée : l'incident laisse la place au message suivant.
    await hand.press(["label", 2], [0.08, 0.5]);
    await hand.wait(1200);
  },
  usage: () => ({
    hooks: "const [notices, setNotices] = useState(NOTICES);",
    jsx: tag("NoticeBanner", ["notices={notices}", "onDismiss={(id) => setNotices(notices.filter((one) => one.id !== id))}"]),
  }),
});
