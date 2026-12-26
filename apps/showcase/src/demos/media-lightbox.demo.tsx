import { MediaLightbox } from "@/interactions/media-lightbox";
import { defineDemo, prop, tag } from "~/lib/demo";
import { PHOTOS, PLATES } from "~/lib/scene";

export default defineDemo({
  controls: { columns: { kind: "range", label: "Colonnes", min: 2, max: 3, step: 1, value: 3 } },
  render: ({ columns }, mini) => (
    <div className={`relative grid ${mini ? "h-72 w-[22rem]" : "h-[30rem] w-[40rem] border border-rule p-6"} max-w-full place-items-center overflow-hidden rounded-panel bg-paper`}>
      <MediaLightbox contained columns={columns} photos={PLATES} className="w-full max-w-md" />
    </div>
  ),
  act: async (hand) => {
    await hand.press(["ul button", 1]);
    await hand.wait(1000);
    // D'une photo à l'autre du doigt, puis d'un bouton.
    await hand.drag("dialog [data-now]", [0.16, 0.5], { from: [0.76, 0.5], ms: 420 });
    await hand.wait(900);
    await hand.press(["dialog button", 0]);
    await hand.wait(900);
    await hand.press(["dialog button", 2]);
    await hand.wait(1100);
  },
  usage: ({ columns }) => ({ hooks: PHOTOS, jsx: tag("MediaLightbox", ["photos={PHOTOS}", prop("columns", columns, 3), 'className="w-full max-w-md"']) }),
});
