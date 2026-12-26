import "@craft/transitions/sticky-reveal/transition.css";
import { defineDemo } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const TITLE = "Contrat de bail";
const CLAUSES = [
  ["Durée", "Le bail est conclu pour trois ans à compter du 1er mars 2026. Il se renouvelle par périodes égales, sauf congé donné six mois avant."],
  ["Loyer", "Le loyer est payé d’avance, le premier de chaque mois. Il est révisé chaque année à la date anniversaire, dans la limite de l’indice."],
  ["Travaux", "Le bailleur prend en charge les grosses réparations. L’entretien courant revient au locataire, qui prévient sans tarder en cas de dégât."],
  ["Dépôt", "Le dépôt est rendu dans le mois qui suit la remise des clés, déduction faite des sommes justifiées."],
];

function Lease({ mini = false }: { mini?: boolean }) {
  return (
    <div tabIndex={mini ? -1 : 0} role="region" aria-label="Contrat à faire défiler" className={`overflow-y-auto overscroll-contain bg-surface outline-mark focus-visible:outline-2 ${mini ? "size-full" : "h-[26rem] w-[30rem] max-w-full rounded-panel border border-rule"}`}>
      <article className="sticky-reveal">
        <header data-bar className="flex items-center gap-3 border-b border-rule bg-surface px-6 text-sm">
          <span className="text-ink-2">Dossiers</span>
          <span data-again aria-hidden="true" className="font-medium text-ink">{TITLE}</span>
        </header>
        <h3 data-title className="px-6 pt-6 pb-2 text-3xl font-medium tracking-tight text-ink">{TITLE}</h3>
        <p className="px-6 text-ink-2">Local de 64 m², 12 rue du Port</p>
        {CLAUSES.map(([name, text]) => (
          <section key={name} className="px-6 pt-7 last:pb-10">
            <h4 className="font-medium text-ink">{name}</h4>
            <p className="mt-1.5 leading-relaxed text-ink-2">{text}</p>
          </section>
        ))}
      </article>
    </div>
  );
}

export default defineDemo({
  controls: { bar: { kind: "range", label: "Hauteur de la barre", min: 36, max: 80, step: 1, value: 48, unit: "px" } },
  // Elle défile d'un trait : une transition de défilement ne se voit pas à l'arrêt.
  act: endless(async (hand) => {
    await hand.scroll("[role=region]", 0.4, 2000);
    await hand.wait(900);
    await hand.scroll("[role=region]", 0, 1700);
    await hand.wait(700);
  }, 0),
  render: (_, mini) => <Lease mini={mini} />,
  vars: (v) => ({ "--sticky-reveal-bar": `${v.bar}px` }),
});
