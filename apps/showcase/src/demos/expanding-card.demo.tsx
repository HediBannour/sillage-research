import { ExpandingCard } from "@/interactions/expanding-card";
import { defineDemo, prop, tag } from "~/lib/demo";
import { IMAGE_NOTE, SCENE } from "~/lib/scene";

const STORY = `<p className="text-sm">
  La nuit, le bord de la caldeira se lit aux fissures. On marche à la lampe rouge, pour garder l’œil habitué au noir.
</p>
<p className="mt-3 text-sm text-(--sr-ink-2)">
  Il faut compter quatre heures jusqu’au replat, et une de plus si le vent se lève. Le refuge laisse sa porte ouverte.
</p>`;

export default defineDemo({
  controls: { duration: { kind: "range", label: "Durée", min: 200, max: 900, step: 20, value: 460, unit: "ms" } },
  presets: [
    { label: "Vif", set: { duration: 300 } },
    { label: "Naturel", set: { duration: 460 } },
    { label: "Cinéma", set: { duration: 760 } },
  ],
  render: ({ duration }, mini) => (
    <div className={`relative grid ${mini ? "h-[18.5rem] w-64" : "h-[34rem] w-80"} max-w-full place-items-center overflow-hidden rounded-[2rem] border border-rule-strong bg-paper`}>
      <ExpandingCard contained duration={duration} note="Marche de nuit" title="Une nuit au bord de la caldeira" media={<img src="/plates/caldeira.webp" alt="" className="size-full object-cover" />} className={mini ? "h-52 w-48" : "h-72 w-64"}>
        <p className="text-sm">La nuit, le bord de la caldeira se lit aux fissures. On marche à la lampe rouge, pour garder l’œil habitué au noir.</p>
        <p className="mt-3 text-sm text-ink-2">Il faut compter quatre heures jusqu’au replat, et une de plus si le vent se lève. Le refuge laisse sa porte ouverte.</p>
      </ExpandingCard>
    </div>
  ),
  act: async (hand) => {
    hand.finger();
    await hand.press("button[aria-haspopup]", [0.62, 0.55]);
    await hand.wait(1700);
    await hand.press("dialog button");
    await hand.wait(1200);
  },
  usage: ({ duration }) => ({
    hooks: `${IMAGE_NOTE}\n${SCENE}`,
    jsx: tag("ExpandingCard", ['media={<img src={IMAGE} alt="" className="size-full object-cover" />}', 'note="Marche de nuit"', 'title="Une nuit au bord de la caldeira"', prop("duration", duration, 460), 'className="h-72 w-64"'], STORY),
  }),
});
