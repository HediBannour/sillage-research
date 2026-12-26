import { catalog } from "~/lib/catalog";

const { counts } = catalog;
/** Trois offres payantes comparables. Chaque case se vérifie sur la page en lien ; la date dit quand elle l'a été. */
const OFFERS = [
  { name: "Magic UI Pro", href: "https://pro.magicui.design" },
  { name: "Aceternity UI Pro", href: "https://ui.aceternity.com/pricing" },
  { name: "Motion+", href: "https://motion.dev/plus" },
];
const ROWS: [what: string, ours: string, ...theirs: string[]][] = [
  ["Prix", "Gratuit", "199\u00a0$, une fois", "199\u00a0$, une fois (299\u00a0$ hors promotion)", "399\u00a0$, une fois"],
  ["Licence du code", "MIT", "Commerciale", "Commerciale", "MIT, sauf quelques fonctions"],
  ["Redistribuer le code source", "Oui", "Non", "Non", "Oui, sauf ces fonctions"],
  ["Serveur MCP", "Compris, sans compte ni clé", "Non précisé", "Compris", "Compris\u00a0; la recherche d’exemples est pour les membres"],
  ["Contenu", `${counts.components} composants, ${counts.transitions} transitions, ${counts.saas} sites SaaS, ${counts.pages} pages, ${counts.kits} kits, ${counts.skills} skills`, "Plus de 50 sections, 9 modèles", "Plus de 200 blocs, 15 modèles", "Plus de 580 exemples, 50 sections"],
];

/** Au téléphone, quatre colonnes ne tiennent pas : chaque critère devient un bloc, et chaque case y dit de qui elle parle. */
const CELL = "py-3.5 pe-6 max-md:grid max-md:grid-cols-[9.5rem_minmax(0,1fr)] max-md:py-1 max-md:pe-0";
const Whose = ({ name }: { name: string }) => <span className="font-normal text-ink-3 md:hidden">{name}</span>;

/** Ce que l'on paie ailleurs, et ce que l'on n'a pas ici. */
export function Versus() {
  return (
    <section id="compare" aria-labelledby="compare-title" className="pt-28">
      <h2 id="compare-title" className="title text-2xl">L’alternative gratuite aux offres payantes</h2>
      <p className="mt-4 max-w-prose text-ink-2">Prix et licences relevés le 23&nbsp;décembre 2026 sur leurs pages officielles. Toutes trois ont aussi une partie gratuite.</p>
      <div tabIndex={0} role="region" aria-label="Tableau comparatif" className="mt-8 overflow-x-auto -outline-offset-2">
        <table className="w-full border-collapse text-start text-sm max-md:block md:min-w-[58rem]">
          <thead className="max-md:sr-only">
            <tr className="border-b border-rule-strong">
              <th scope="col" className="w-48 py-3 pe-6"><span className="sr-only">Critère</span></th>
              <th scope="col" className="w-64 py-3 pe-6 text-start text-base font-medium">Sillage Research</th>
              {OFFERS.map(({ name, href }) => (
                <th key={name} scope="col" className="py-3 pe-6 text-start text-base font-normal text-ink-2">
                  <a href={href} target="_blank" rel="noreferrer" className="underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink">{name}</a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:block">
            {ROWS.map(([what, ours, ...theirs]) => (
              <tr key={what} className="border-b border-rule align-top max-md:block max-md:py-4 max-md:first:border-t">
                <th scope="row" className="py-3.5 pe-6 text-start font-normal text-ink-2 max-md:block max-md:py-0 max-md:pb-2 max-md:text-base max-md:font-medium max-md:text-ink">{what}</th>
                <td className={`${CELL} font-medium`}><Whose name="Sillage Research" />{ours}</td>
                {theirs.map((one, i) => <td key={OFFERS[i]?.name} className={`${CELL} text-ink-2`}><Whose name={OFFERS[i]?.name ?? ""} />{one}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6 max-w-prose text-ink-2">Elles ont aussi ce que Sillage n’a pas&nbsp;: des modèles Next.js complets chez Magic UI, davantage de blocs de page chez Aceternity UI, plus de 110 tutoriels et un éditeur visuel chez Motion+.</p>
    </section>
  );
}
