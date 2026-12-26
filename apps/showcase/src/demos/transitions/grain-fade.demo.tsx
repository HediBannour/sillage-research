import "@craft/transitions/grain-fade/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { PLATES } from "~/lib/scene";
import { Button } from "~/ui/button";
import { Loop } from "~/ui/loop";

function Slides({ turn, mini = false }: { turn: number; mini?: boolean }) {
  const [[now, was], setSlide] = useState<[number, number | null]>([1, null]);
  const [on, off] = mini ? [(turn + 1) % 3, turn === 0 ? null : turn % 3] : [now, was];
  const go = (by: number) => setSlide([(now + by + 3) % 3, now]);
  return (
    <div className={mini ? "size-full" : "w-[34rem] max-w-full"}>
      <div className={`grain-fade ${mini ? "size-full" : "aspect-3/2 rounded-panel"}`}>
        {PLATES.map((p, i) => <img key={p.id} src={p.src} alt={i === on ? p.alt : ""} data-on={i === on ? "" : undefined} data-was={i === off ? "" : undefined} className="size-full min-h-0 object-cover" />)}
      </div>
      {!mini && (
        <div className="mt-5 flex items-center justify-between">
          <p role="status" className="text-ink-2"><span className="text-ink">{PLATES[now]?.name}</span>, {now + 1} sur {PLATES.length}</p>
          <div className="flex gap-2"><Button look="quiet" onClick={() => go(-1)}>Précédente</Button><Button onClick={() => go(1)}>Suivante</Button></div>
        </div>
      )}
    </div>
  );
}

export default defineDemo({
  controls: { duration: ms("Durée", 760, 3000, 200) },
  presets: [
    { label: "Vif", set: { duration: 420 } },
    { label: "Bain de révélateur", set: { duration: 2400 } },
  ],
  render: (_, mini) => <Loop mini={mini} every={1900} label={null} className={mini ? "size-full" : ""}>{(turn) => <Slides turn={turn} mini={mini} />}</Loop>,
  vars: (v) => ({ "--grain-fade-duration": `${v.duration}ms` }),
});
