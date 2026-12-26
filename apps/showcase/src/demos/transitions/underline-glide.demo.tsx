import "@craft/transitions/underline-glide/transition.css";
import { defineDemo, ms } from "~/lib/demo";
import { endless, useHover } from "~/vignettes/beat";

const stay = (e: { preventDefault: () => void }) => e.preventDefault();

const Care = () => (
  <p className="w-[27rem] max-w-full text-xl leading-relaxed text-ink">
    Le lin se lave à 40 degrés. Pour le reste, suivez <a href="#entretien" onClick={stay} className="underline-glide outline-none">les conseils d’entretien de l’atelier</a> ou <a href="#question" onClick={stay} className="underline-glide outline-none">posez la question à Lise</a>.
  </p>
);
/** Dans une carte, les deux liens seuls, en grand : c'est le trait que l'on regarde. */
function Mini() {
  const [tips, ask] = [useHover(), useHover()];
  return (
    <p className="grid w-80 gap-4 text-2xl leading-tight font-medium tracking-tight text-ink [--underline-glide-thickness:4px]">
      <span><a href="#entretien" onClick={stay} {...tips} className="underline-glide outline-none">Suivre les conseils</a></span>
      <span><a href="#question" onClick={stay} {...ask} className="underline-glide outline-none">Écrire à Lise</a></span>
    </p>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1200, 80),
    thickness: { kind: "range", label: "Épaisseur", min: 1, max: 4, step: 0.5, value: 1.5, unit: "px" },
  },
  presets: [
    { label: "Net", set: { duration: 200 } },
    { label: "Feutre", set: { duration: 620, thickness: 3 } },
  ],
  act: endless(async (hand) => {
    await hand.over("a", [0.3, 0.7]);
    await hand.wait(800);
    await hand.over(["a", 1], [0.4, 0.6]);
    await hand.wait(800);
  }, 700),
  render: (_, mini) => (mini ? <Mini /> : <Care />),
  vars: (v) => ({ "--underline-glide-duration": `${v.duration}ms`, "--underline-glide-thickness": `${v.thickness}px` }),
});
