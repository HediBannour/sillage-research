import { SplitCta, type SplitSide } from "@/cta/split-cta";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Le plan d'un atelier : murs, porte, établi, verrière. */
const Plan = () => (
  <svg viewBox="10 22 350 260" className="size-full p-5 opacity-30" fill="none" stroke="currentColor" strokeWidth="3">
    <path d="M60 50h280v190H250m-60 0H60zM60 146h120m40 0h120" /><path d="M190 240a60 60 0 0 1 60-60" strokeWidth="1.5" /><path d="M84 74h70v46H84zM250 74h66v46h-66zM84 170h60v44H84z" strokeWidth="1.5" />
    <path d="M150 50v-9h100v9M175 41v9m25-9v9m25-9v9" strokeWidth="1.5" /><path d="M60 268h280M60 262v12m280-12v12M30 50v190m-6-190h12m-12 190h12" strokeWidth="1" />
  </svg>
);
const Key = () => (
  <svg viewBox="30 10 360 260" className="size-full p-5 text-(--sr-amber)" fill="none" stroke="currentColor" strokeWidth="26">
    <g transform="rotate(-32 200 140)"><circle cx="112" cy="140" r="58" /><path d="M170 140h196m-22 0v52m-54-52v38" strokeLinejoin="round" /></g>
  </svg>
);
const SIDES: [SplitSide, SplitSide] = [
  { id: "search", title: "Je cherche un atelier", text: "Trente à deux cents mètres carrés, avec l’eau, la force et la lumière du nord.", action: "Voir les plans", href: "#plans", scene: <Plan /> },
  { id: "rent", title: "Le mien est vide", text: "Une semaine ou une saison. Vous gardez la clé, et le choix de qui entre.", action: "Le proposer", href: "#proposer", scene: <Key /> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    slant: { kind: "range", label: "Pente de la couture", min: 0, max: 24, step: 1, value: 8, unit: "%" },
    other: { kind: "toggle", label: "Sortie pour les autres", value: true },
  },
  act: async (hand) => {
    await hand.wait(400);
    for (const [rank, x] of [[0, 0.26], [1, 0.76], [0, 0.3], [1, 0.72]] as const) {
      await hand.over(["section a", rank], [x, 0.6], 700);
      await hand.wait(1300);
    }
  },
  render: ({ slant, other }, mini) => (
    <div className={`grid w-full content-center ${mini ? "h-full" : "p-4 sm:p-8"}`}>
      <SplitCta label="Vous êtes ici pour" sides={SIDES} slant={slant} other={other && !mini ? { label: "Ni l’un ni l’autre\u00a0: juste regarder", href: "#visite" } : undefined} className="w-full" />
    </div>
  ),
  usage: ({ slant, other }) => ({ jsx: tag("SplitCta", ['label="Vous êtes ici pour"', "sides={SIDES}", prop("slant", slant, 8), other ? 'other={{ label: "Ni l’un ni l’autre : juste regarder", href: "#visite" }}' : "", 'className="w-full max-w-5xl"']) }),
});
