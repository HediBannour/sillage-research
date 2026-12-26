import { useRef } from "react";
import { StickyCta } from "@/cta/sticky-cta";
import { defineDemo } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

const DAYS = [
  ["Lundi", "On abat, on trie, on fend. Le bois vert travaille déjà."],
  ["Mardi", "La plane, et le banc d’âne. Les mains apprennent la pente du fil."],
  ["Mercredi", "Les pieds, tous pareils à l’œil. Aucun au millimètre."],
  ["Jeudi", "Les trous, à l’angle juste. C’est le jour où l’on parle peu."],
  ["Vendredi", "On assemble. La chaise se tient debout avant le déjeuner."],
];
function Course({ price }: { price: boolean }) {
  const main = useRef<HTMLAnchorElement>(null);
  const end = useRef<HTMLDivElement>(null);
  return (
    <div className="relative">
      <div className="mx-auto max-w-2xl px-6 pt-16 pb-28">
        <h2 className="text-[clamp(2.2rem,9cqw,4.5rem)] leading-[0.96] font-medium tracking-tighter text-balance">Une chaise en cinq jours, sans une vis.</h2>
        <p className="mt-5 max-w-md text-lg text-ink-2">Un stage de bois vert, à huit autour d’un poêle.</p>
        <a ref={main} href="#reserver" className="mt-8 inline-flex h-12 items-center rounded-control bg-mark px-6 font-medium text-on-mark outline-mark outline-offset-2 hover:bg-mark-hover focus-visible:outline-2">Réserver ma place</a>
        <dl className="mt-36 border-b border-rule">
          {DAYS.map(([day, text]) => <div key={day} className="grid gap-x-8 gap-y-1 border-t border-rule py-10 sm:grid-cols-[8rem_1fr]"><dt className="text-xl font-medium tracking-tight">{day}</dt><dd className="text-ink-2">{text}</dd></div>)}
        </dl>
        <div ref={end} className="mt-52 rounded-panel bg-card p-8">
          <p className="text-3xl font-medium tracking-tight">Du 8 au 12 mars, 640&nbsp;€</p>
          <p className="mt-2 text-ink-2">Outils, bois et repas de midi compris.</p>
          <a href="#reserver" className="mt-6 inline-flex h-12 items-center rounded-control bg-mark px-6 font-medium text-on-mark outline-mark outline-offset-2 hover:bg-mark-hover focus-visible:outline-2">Réserver ma place</a>
        </div>
      </div>
      <StickyCta watch={main} until={end} action={{ label: "Réserver ma place", href: "#reserver" }} className="sticky">
        <span className="font-medium">Une chaise en cinq jours</span>{price && <span className="ps-2 text-ink-2"><bdi>640&nbsp;€</bdi></span>}
      </StickyCta>
    </div>
  );
}

export default defineDemo({
  fill: true,
  controls: { price: { kind: "toggle", label: "Rappeler le prix", value: true } },
  act: scrolling([[0.4, 1900, 1200], [0.62, 1300, 700], [1, 1700, 1100]]),
  render: ({ price }, mini, live) => <Port label="Page à faire défiler" mini={mini} live={live} at={0.42}><div className="[container-type:inline-size]"><Course price={price} /></div></Port>,
  usage: ({ price }) => ({
    hooks: "const main = useRef<HTMLAnchorElement>(null);\nconst end = useRef<HTMLDivElement>(null);",
    jsx: `<div className="w-full max-w-xl">
  <a ref={main} href="#reserver" className="font-medium underline">Réserver ma place</a>
  <div className="h-[220dvh]">Votre page, plus longue que l’écran.</div>
  <div ref={end}>Les prix : la barre s’efface devant eux.</div>
  <StickyCta watch={main} until={end} action={{ label: "Réserver ma place", href: "#reserver" }}>
    Une chaise en cinq jours${price ? ", 640 €" : ""}
  </StickyCta>
</div>`,
  }),
});
