import { useEffect, useRef, useState } from "react";
import { PresenceStack, type PresencePerson, type SyncState } from "@/interactions/presence-stack";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const HERE: PresencePerson[] = [
  { id: "ines", name: "Inès Morel", doing: "modifie le titre" },
  { id: "reviewer", name: "Agent de relecture", doing: "vérifie les dates", agent: true },
  { id: "marius", name: "Marius Colin" },
  { id: "odile", name: "Odile Perrin" },
  { id: "samir", name: "Samir Haddad" },
  { id: "nadia", name: "Nadia Benali" },
];
// #endregion

function Bar({ sync, count }: { sync: SyncState; count: number }) {
  const [at, setAt] = useState(() => new Date());
  const [again, setAgain] = useState(false);
  return <PresenceStack people={HERE.slice(0, count)} sync={again && sync === "failed" ? "saved" : sync} savedAt={at} pending={sync === "offline" ? 3 : 0} onRetry={() => (setAt(new Date()), setAgain(true))} />;
}

/** L'en-tête d'un document : on y écrit, et la barre dit où en est l'enregistrement. */
function Header() {
  const [at, setAt] = useState(() => new Date());
  const [sync, setSync] = useState<SyncState>("saved");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const edit = () => {
    setSync("saving");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setAt(new Date());
      setSync("saved");
    }, 1000);
  };
  return (
    <div className="grid w-full gap-5 ps-12 pt-10">
      <PresenceStack people={HERE} sync={sync} savedAt={at} />
      <input type="text" defaultValue="Carnet" aria-label="Titre du document" onChange={edit} className="-mx-2 w-full rounded-control bg-transparent px-2 py-1 text-xl font-medium tracking-tight outline-none" />
    </div>
  );
}

export default defineDemo({
  controls: {
    sync: { kind: "select", label: "Enregistrement", options: ["saved", "saving", "offline", "failed"], value: "saved" },
    count: { kind: "range", label: "Personnes présentes", min: 1, max: 6, step: 1, value: 6 },
  },
  presets: [
    { label: "Enregistré", set: { sync: "saved" } },
    { label: "En cours", set: { sync: "saving" } },
    { label: "Hors ligne", set: { sync: "offline" } },
    { label: "Échec", set: { sync: "failed" } },
  ],
  render: (v, mini) => (mini ? <Header /> : <Bar key={v.sync} {...v} />),
  act: async (hand) => {
    await hand.over(["li", 0]);
    await hand.wait(800);
    await hand.over(["li", 1]);
    await hand.wait(800);
    await hand.type("input", " de traversée", 80);
    await hand.wait(2300);
  },
  usage: ({ sync, count }) => ({
    hooks: sync === "failed" ? "const [savedAt, setSavedAt] = useState(() => new Date());" : "const [savedAt] = useState(() => new Date());",
    jsx: tag("PresenceStack", [count === 6 ? "people={HERE}" : `people={HERE.slice(0, ${count})}`, prop("sync", sync, "saved"), "savedAt={savedAt}", sync === "offline" ? "pending={3}" : "", sync === "failed" ? "onRetry={() => setSavedAt(new Date())}" : ""]),
  }),
});
