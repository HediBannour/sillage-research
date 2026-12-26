import "@craft/transitions/scroll-progress/transition.css";
import { defineDemo } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const TEXT = [
  "Une reliure copte tient par le fil seul. Les cahiers s’attachent les uns aux autres par une chaînette visible sur le dos, et le livre s’ouvre à plat dès le premier jour.",
  "Pliez vos feuilles par quatre pour former un cahier. Huit cahiers donnent un carnet de cent vingt-huit pages, assez pour une année de notes.",
  "Percez le pli en cinq points. Les trous des extrémités se placent à un centimètre du bord\u00a0: plus près, le papier se déchire au bout de quelques mois.",
  "Le fil de lin se cire avant de coudre. Une seule passe suffit. Trop de cire laisse une trace grasse autour des trous, et rien ne l’enlève.",
  "Commencez par la couverture, puis ajoutez les cahiers un à un. À chaque étage, le fil passe sous la maille du dessous. C’est elle qui dessine la chaînette.",
  "Terminez par un nœud plat, à l’intérieur du dernier cahier. Coupez à un centimètre. Le carnet est prêt\u00a0: il s’assouplira en servant.",
];

function Reader({ count, mini = false }: { count: boolean; mini?: boolean }) {
  return (
    <div tabIndex={mini ? -1 : 0} role="region" aria-label="Article à faire défiler" className={`overflow-y-auto overscroll-contain bg-surface outline-mark focus-visible:outline-2 ${mini ? "size-full" : "h-[26rem] w-[30rem] max-w-full rounded-panel border border-rule"}`}>
      <article>
        <div className="scroll-progress text-sm text-ink-2" data-count={count ? "" : undefined} aria-hidden="true" />
        <h3 className="px-8 pt-10 pb-4 text-2xl font-medium tracking-tight text-balance text-ink">Relier un livre sans colle</h3>
        <div className="grid gap-4 px-8 pb-10 leading-relaxed text-ink-2">{TEXT.map((p) => <p key={p}>{p}</p>)}</div>
      </article>
    </div>
  );
}

export default defineDemo({
  controls: {
    height: { kind: "range", label: "Épaisseur", min: 1, max: 8, step: 1, value: 2, unit: "px" },
    count: { kind: "toggle", label: "Pourcentage", value: true },
  },
  // Elle défile d'un trait : une transition de défilement ne se voit pas à l'arrêt.
  act: endless(async (hand) => {
    await hand.scroll("[role=region]", 1, 5200);
    await hand.wait(900);
    await hand.scroll("[role=region]", 0, 1600);
    await hand.wait(400);
  }, 0),
  render: ({ count }, mini) => <Reader count={count} mini={mini} />,
  vars: (v) => ({ "--scroll-progress-height": `${v.height}px` }),
  attributes: ({ count }) => ({ "data-count": count }),
});
