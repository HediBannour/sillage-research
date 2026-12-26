import { CurtainReveal } from "@/sections/curtain-reveal";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

// #region exemple
const Last = () => (
  <article className="mx-auto grid min-h-[var(--story-view,100svh)] max-w-2xl content-end px-6 py-16">
    <h2 className="text-2xl font-medium tracking-tight">Le dernier paragraphe</h2>
    <p className="mt-5 text-(--sr-ink-2)">On soigne la première phrase, rarement la dernière. C’est pourtant celle que l’on emporte. Une page qui finit bien ne s’arrête pas&nbsp;: elle laisse la place.</p>
    <p className="mt-4 text-(--sr-ink-2)">Continuez de défiler. Ce qui vient était déjà là.</p>
  </article>
);
const Footer = () => (
  <footer className="grid min-h-72 content-between gap-12 bg-(--sr-ink) p-8 text-(--sr-paper) sm:p-10">
    <p className="text-[clamp(2.5rem,11cqw,7rem)] leading-[0.95] font-medium tracking-tighter">À demain, même heure.</p>
    <nav aria-label="Pied de page" className="flex flex-wrap gap-x-8 text-sm *:py-1.5">
      <a href="#archives" className="underline-offset-4 hover:underline">Les archives</a>
      <a href="#lettre" className="underline-offset-4 hover:underline">La lettre du matin</a>
      <a href="#ecrire" className="underline-offset-4 hover:underline">Nous écrire</a>
    </nav>
  </footer>
);
// #endregion

export default defineDemo({
  fill: true,
  controls: { hem: { kind: "range", label: "Arrondi du rideau", min: 0, max: 64, step: 4, value: 28, unit: "px" } },
  act: scrolling([[0.5, 1500, 300], [1, 1900, 1600]]),
  render: ({ hem }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.8}>
      <CurtainReveal hem={hem} under={<Footer />} className="[container-type:inline-size]">
        <Last />
      </CurtainReveal>
    </Port>
  ),
  usage: ({ hem }) => ({ jsx: tag("CurtainReveal", ["under={<Footer />}", prop("hem", hem, 28), 'className="[container-type:inline-size]"'], "<Last />") }),
});
