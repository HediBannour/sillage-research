import { useState } from "react";
import { MarqueeSelect } from "@/interactions/marquee-select";
import { defineDemo, prop, tag } from "~/lib/demo";
import { PHOTOS, PLATES } from "~/lib/scene";
import { Button } from "~/ui/button";

/** Douze cadrages des trois mêmes planches. */
const SHOTS = Array.from({ length: 12 }, (_, i) => {
  const plate = PLATES[(i * 2 + Math.floor(i / 3)) % PLATES.length];
  return { id: String(2041 + i), label: `IMG_${2041 + i}`, src: plate?.src ?? "", at: `${(i * 37) % 100}% ${(i * 53) % 100}%` };
});

function Shoot({ least, blank }: { least: number; blank: boolean }) {
  const [shots, setShots] = useState(SHOTS);
  const [picked, setPicked] = useState<string[]>(blank ? [] : ["2042", "2043"]);
  return (
    <div className="w-full max-w-2xl">
      <MarqueeSelect
        label="Prises du 12 mars"
        items={shots}
        value={picked}
        onChange={setPicked}
        least={least}
        actions={
          <Button
            onClick={() => {
              setShots(shots.filter((shot) => !picked.includes(shot.id)));
              setPicked([]);
            }}
          >
            Écarter
          </Button>
        }
      >
        {(shot, taken) => (
          <span className="block p-1.5">
            <span className={`block aspect-[4/3] rounded-inner transition-opacity duration-(--sr-dur-quick) ${taken ? "opacity-85" : ""}`} style={{ background: `url(${shot.src}) ${shot.at} / 240%` }} />
            <span className="mt-1.5 block truncate text-xs text-ink-2 tabular-nums">{shot.label}</span>
          </span>
        )}
      </MarqueeSelect>
      {shots.length < SHOTS.length && <Button look="quiet" className="mt-4 -ms-4" onClick={() => setShots(SHOTS)}>Reprendre les photos écartées</Button>}
    </div>
  );
}

export default defineDemo({
  controls: { least: { kind: "range", label: "Largeur des vignettes", min: 88, max: 200, step: 8, value: 120, unit: "px" } },
  render: ({ least }, _, live = false) => <Shoot least={least} blank={live} />,
  act: async (hand) => {
    const on = "[role=listbox]";
    await hand.drag(on, [[0.72, 0.4], [0.72, 0.18]], { from: [0.03, 0.05], ms: 1000 });
    await hand.wait(500);
    await hand.drag(on, [0.3, 0.12], { from: [0.97, 0.46], ms: 1000 });
    await hand.wait(600);
    await hand.press(["button", 0]);
    await hand.wait(1300);
  },
  usage: ({ least }) => ({
    hooks: `${PHOTOS}\nconst SHOTS = Array.from({ length: 9 }, (_, i) => ({ id: String(i), label: \`Photo \${i + 1}\`, src: PHOTOS[i % 3]?.src }));\nconst [picked, setPicked] = useState<string[]>([]);`,
    jsx: tag("MarqueeSelect", ['label="Prises du 12 mars"', "items={SHOTS}", "value={picked}", "onChange={setPicked}", prop("least", least, 128), 'className="max-w-2xl"'], '{(shot) => <img src={shot.src} alt="" className="aspect-[4/3] w-full rounded-control object-cover p-1.5" />}'),
  }),
});
