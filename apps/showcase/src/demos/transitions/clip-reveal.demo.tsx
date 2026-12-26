import "@craft/transitions/clip-reveal/transition.css";
import { useRef, useState, type CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { PLATES } from "~/lib/scene";
import { endless } from "~/vignettes/beat";

// Trois vignettes en bas du cadre : leurs marges se déduisent de la grille.
const from = (i: number) => ({ "--clip-reveal-top": "68%", "--clip-reveal-bottom": "4%", "--clip-reveal-left": `${3 + i * 31.8}%`, "--clip-reveal-right": `${66.6 - i * 31.8}%` }) as CSSProperties;

function Wall({ mini = false }: { mini?: boolean }) {
  const [at, setOpen] = useState<number | null>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const close = () => {
    if (at !== null) thumbs.current[at]?.focus();
    setOpen(null);
  };
  return (
    <div className={`relative overflow-clip bg-surface ${mini ? "size-full" : "aspect-3/2 w-[36rem] max-w-full rounded-panel border border-rule"}`} onKeyDown={(e) => e.key === "Escape" && close()}>
      <p className="p-[4%] text-2xl font-medium tracking-tight text-ink">Trois reliefs<span className="block text-base font-normal text-ink-2">Touchez une image pour l’ouvrir.</span></p>
      {PLATES.map((p, i) => (
        <button key={p.id} ref={(el) => { thumbs.current[i] = el; }} type="button" aria-label={`Ouvrir ${p.name}`} aria-expanded={at === i} onClick={() => setOpen(i)} className="absolute top-[68%] bottom-[4%] w-[30.4%] overflow-clip rounded-control outline-mark outline-offset-2 focus-visible:outline-2" style={{ left: `${3 + i * 31.8}%` }}>
          <img src={p.src} alt="" className="size-full object-cover" />
        </button>
      ))}
      {PLATES.map((p, i) => (
        <div key={p.id} className="clip-reveal absolute inset-0" data-open={at === i ? "" : undefined} style={from(i)}>
          <img src={p.src} alt={p.alt} className="size-full object-cover" />
          <button type="button" onClick={close} className="absolute top-3 right-3 min-h-10 rounded-control bg-veil px-4 text-sm font-medium text-on-veil outline-on-veil focus-visible:outline-2">Fermer</button>
        </div>
      ))}
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1200, 100),
    radius: { kind: "range", label: "Arrondi", min: 0, max: 40, step: 1, value: 10, unit: "px" },
  },
  presets: [
    { label: "Net", set: { duration: 220 } },
    { label: "Lent", set: { duration: 900, radius: 24 } },
  ],
  act: endless(async (hand) => {
    for (const rank of [0, 1, 2]) {
      await hand.press(["button", rank]);
      await hand.wait(1300);
      await hand.press("[data-open] button");
      await hand.wait(500);
    }
  }),
  render: (_, mini) => <Wall mini={mini} />,
  vars: (v) => ({ "--clip-reveal-duration": `${v.duration}ms`, "--clip-reveal-radius": `${v.radius}px` }),
});
