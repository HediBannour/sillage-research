import { lazy, Suspense, useEffect, type ComponentType } from "react";
import { useSearch } from "wouter";
import { catalog } from "~/lib/catalog";
import { fetchSite } from "~/lib/saas";
import { PageBar } from "~/ui/page-bar";
import { Arrived } from "~/ui/waiting";
import "~/styles/fonts.css";

/** Un site arrive avec sa propre feuille de style. La feuille commune ne porte aucune de ses classes : cent sites n'y pèsent rien. */
const sheets = import.meta.glob("../generated/saas/*.css");
const sites = Object.fromEntries(
  Object.entries(import.meta.glob<Record<string, ComponentType>>("../../../../packages/saas-sites/*/page.tsx")).map(([path, load]) => {
    const name = path.split("/").at(-2) ?? "";
    return [name, lazy(() => Promise.all([load(), sheets[`../generated/saas/${name}.css`]?.()]).then(([m]) => ({ default: Object.values(m)[0] as ComponentType })))];
  }),
);

/** Un site SaaS à la taille de sa fenêtre : /preview/saas/estacade. « ?part=plans » l'ouvre à cette section ; dans un cadre, ou avec « ?bare », il est seul. */
export function FullSite({ name }: { name: string }) {
  const asked = new URLSearchParams(useSearch());
  const bare = asked.has("bare") || parent !== window;
  const Site = sites[name];
  if (!Site) return <p className="p-8 text-ink">Aucun site nommé {name}.</p>;
  return (
    <>
      <Suspense>
        <div data-own="saas" className="contents">
          <Site />
        </div>
        <Opened part={asked.get("part")} />
        <Arrived />
      </Suspense>
      {!bare && <PageBar section="saas" name={name} list={catalog.saas} copy={(what) => fetchSite(name, what)} />}
    </>
  );
}

/** Le site ouvert à la section que l'adresse demande. */
function Opened({ part }: { part: string | null }) {
  useEffect(() => {
    if (part) document.querySelector(`[data-part="${CSS.escape(part)}"]`)?.scrollIntoView({ behavior: "instant" });
  }, [part]);
  return null;
}
