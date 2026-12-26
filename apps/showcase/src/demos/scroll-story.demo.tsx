import { ScrollStory, type StoryStep } from "@/interactions/scroll-story";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const STEPS: StoryStep[] = [
  { id: "folds", title: "Une feuille, pliée trois fois", text: "Seize pages tiennent sur une seule feuille. C’est le pli qui les met dans l’ordre." },
  { id: "section", title: "Le cahier se forme", text: "Deux feuilles se glissent dans la première. La couture passera par leur pli commun." },
  { id: "spine", title: "Les cahiers font le dos", text: "Serrés puis cousus, huit cahiers donnent un livre de trois cent quatre-vingt-quatre pages." },
];
const between = (p: number, from: number, to: number) => Math.max(0, Math.min(1, (p - from) / (to - from)));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Des feuilles vues par la tranche, pli vers le bas : l’une se plie, deux autres s’y glissent, puis huit cahiers se serrent. */
const Book = ({ progress }: { progress: number }) => {
  const fold = smooth(between(progress, 0.02, 0.6));
  const angle = 0.05 + fold * 1.45;
  const nest = smooth(between(progress, 0.3, 0.62));
  const gather = smooth(between(progress, 0.66, 0.96));
  const [wing, foot] = [112, 190];
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      {Array.from({ length: 24 }, (_, i) => {
        const [book, sheet] = [Math.floor(i / 3) - 3, i % 3];
        const x = 200 + (book === 0 ? -8.5 * gather : (book - 0.5) * 17 * gather + book * 70 * (1 - gather));
        const y = foot - sheet * 5 - (1 - (sheet ? nest : 1)) * 70;
        const [dx, dy] = [Math.cos(angle) * wing, Math.sin(angle) * wing];
        const seen = (book === 0 ? 1 : gather) * (sheet ? nest : 1);
        return <path key={i} d={`M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}Q${(x - dx * 0.25).toFixed(1)} ${y} ${x.toFixed(1)} ${y}Q${(x + dx * 0.25).toFixed(1)} ${y} ${(x + dx).toFixed(1)} ${(y - dy).toFixed(1)}`} opacity={seen * (1 - sheet * 0.25)} />;
      })}
      <path d={`M${200 - 70 * gather} ${foot + 8}H${200 + 70 * gather}`} strokeWidth="2.5" opacity={between(progress, 0.9, 0.98)} />
    </svg>
  );
};
// #endregion

export default defineDemo({
  fill: true,
  controls: { length: { kind: "range", label: "Défilement par moment", min: 0.4, max: 2, step: 0.1, value: 0.9 } },
  render: ({ length }, mini, live) =>
    live ? (
      <div className="size-full [container-type:size]">
        <div role="region" className="h-full overflow-y-auto [--story-view:100cqh] [scrollbar-width:none]">
          {/* La carte est basse : la scène se range à côté du texte. */}
          <ScrollStory steps={STEPS} length={1} scene={(progress) => <div className="absolute inset-y-0 end-0 w-[58%]"><Book progress={progress} /></div>} />
        </div>
      </div>
    ) : mini ? (
      <div className="size-full"><Book progress={0.9} /></div>
    ) : (
      <div tabIndex={0} role="region" aria-label="Histoire à faire défiler" className="h-[38rem] w-full overflow-y-auto overscroll-contain -outline-offset-2 [--story-view:38rem]">
        <ScrollStory steps={STEPS} length={length} scene={(progress) => <Book progress={progress} />} />
      </div>
    ),
  act: async (hand) => {
    await hand.over("[role=region]", [0.62, 0.55]);
    await hand.wait(500);
    await hand.scroll("[role=region]", 0.42, 2100);
    await hand.wait(700);
    await hand.scroll("[role=region]", 1, 2600);
    await hand.wait(1300);
    await hand.scroll("[role=region]", 0, 1500);
    await hand.wait(300);
  },
  usage: ({ length }) => ({ jsx: tag("ScrollStory", ["steps={STEPS}", "scene={(progress) => <Book progress={progress} />}", prop("length", length, 0.9)]) }),
});
