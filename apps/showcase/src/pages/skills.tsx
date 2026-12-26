import { useSearch } from "wouter";
import { bench } from "~/lib/bench";
import { catalog } from "~/lib/catalog";
import { firstOf, texts } from "~/lib/texts";
import { Chips } from "~/ui/gallery";
import { ItemLink } from "~/ui/link";

export function SkillsPage() {
  const asked = new URLSearchParams(useSearch()).get("domain");
  const domain = Object.keys(catalog.domains).find((id) => id === asked);
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">Skills</h1>
      <p className="mt-5 max-w-xl text-lg text-ink-2">
        {catalog.counts.skills} méthodes de métier pour agents, avec leurs exemples, une erreur corrigée et leurs limites. {catalog.counts.evalCases} cas d’évaluation, dont {bench.cases.length} mesurés.
      </p>
      <div className="mt-14"><Chips label="Domaines" param="domain" names={catalog.domains} chosen={domain} /></div>
      <div className="mt-8">
        {Object.entries(catalog.domains).filter(([id]) => !domain || id === domain).map(([id, label]) => (
          <section key={id} className="grid gap-x-12 border-t border-rule-strong pt-4 pb-14 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <h2 className="text-lg font-medium lg:sticky lg:top-20 lg:self-start">{label}</h2>
            <ul>
              {catalog.skills.filter((s) => s.domain === id).map((s) => {
                const measured = bench.cases.find((c) => c.skill === s.name);
                return (
                  <li key={s.name} className="border-b border-rule last:border-0">
                    <ItemLink href={`/skills/${s.name}`} className="group grid gap-x-10 gap-y-1.5 py-4 -outline-offset-2 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
                      <span className="font-medium decoration-rule-strong underline-offset-4 group-hover:underline">{s.title}</span>
                      <span className="max-w-[72ch] text-sm text-ink-2 transition-colors duration-(--sr-dur-quick) group-hover:text-ink">{firstOf(texts.skills[s.name] ?? "")}</span>
                      {(measured ?? s.script) && (
                        <span className="text-sm text-ink-2 tabular-nums md:col-start-1 md:row-start-2">
                          {measured ? <Gain from={measured.without} to={measured.with} of={measured.total} /> : "Avec script testé"}
                        </span>
                      )}
                    </ItemLink>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-sm text-ink-3">Les jauges comptent les critères satisfaits sur trois essais&nbsp;: point gris sans le skill, point plein avec.</p>
    </div>
  );
}

/** Le même tracé que le graphique complet : d'où l'on part, où l'on arrive. */
function Gain({ from, to, of }: { from: number; to: number; of: number }) {
  const at = (n: number) => 4 + (n / of) * 92;
  return (
    <span className="flex items-center gap-3">
      <svg viewBox="0 0 100 12" className="h-3 w-25 shrink-0" aria-hidden="true">
        <path d="M4 6H96" className="stroke-rule-strong" />
        <path d={`M${String(at(from))} 6H${String(at(to))}`} className="stroke-series-1" strokeWidth="2" />
        <circle cx={at(from)} cy="6" r="3" className="fill-series-0" />
        <circle cx={at(to)} cy="6" r="4" className="fill-series-1" />
      </svg>
      <span aria-hidden="true">{to}/{of}</span>
      <span className="sr-only">{from} critères sur {of} sans, {to} avec</span>
    </span>
  );
}
