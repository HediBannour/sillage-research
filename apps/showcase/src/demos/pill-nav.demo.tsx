import { useState } from "react";
import { PillNav, type PillNavItem } from "@/interactions/pill-nav";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const Links = ({ wide = false, links }: { wide?: boolean; links: [string, string][] }) => (
  <ul className={`grid gap-1 p-2 ${wide ? "w-[30rem] max-w-full grid-cols-2" : "w-72"}`}>
    {links.map(([title, note]) => (
      <li key={title}>
        <a href="#nav" className="block rounded-(--sr-radius-control) p-3 hover:bg-(--sr-lift)">
          <span className="block text-sm font-medium">{title}</span>
          <span className="mt-0.5 block text-xs text-(--sr-ink-2)">{note}</span>
        </a>
      </li>
    ))}
  </ul>
);

const ITEMS: PillNavItem[] = [
  { id: "home", label: "Accueil" },
  {
    id: "product",
    label: "Produit",
    panel: <Links wide links={[["Atelier", "Écrire et relire avec un agent"], ["Journal", "Tout ce qui a été fait, et par qui"], ["Règles", "Ce que l’agent peut faire seul"], ["Mesures", "Coût, durée, taux de reprise"]]} />,
  },
  { id: "resources", label: "Ressources", panel: <Links links={[["Guide de départ", "Vingt minutes, un premier agent"], ["Exemples", "Douze flux prêts à copier"], ["État du service", "Disponibilité des trente derniers jours"]]} /> },
  { id: "pricing", label: "Tarifs" },
];
// #endregion

function Site({ mini }: { mini?: boolean }) {
  const [page, setPage] = useState("home");
  return (
    <div className={mini ? "h-76 self-start" : "min-h-80 min-w-0 self-start pt-6"}>
      <PillNav items={ITEMS} value={page} onChange={setPage} />
    </div>
  );
}

export default defineDemo({
  controls: {},
  render: (_, mini) => <Site mini={mini} />,
  act: async (hand) => {
    await hand.over(["[data-item]", 1]);
    await hand.wait(700);
    await hand.over("li:nth-child(2) > a[href]");
    await hand.wait(300);
    await hand.over(["[data-item]", 2]);
    await hand.wait(1000);
    await hand.over(["[data-item]", 1]);
    await hand.wait(800);
    await hand.press(["[data-item]", 3]);
    await hand.wait(800);
  },
  usage: () => ({
    hooks: 'const [page, setPage] = useState("home");',
    jsx: tag("PillNav", ["items={ITEMS}", "value={page}", "onChange={setPage}"]),
  }),
});
