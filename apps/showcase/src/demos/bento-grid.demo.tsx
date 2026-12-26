import { useRef, useState } from "react";
import { BentoGrid, type BentoItem } from "@/interactions/bento-grid";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const Bars = () => (
  <svg viewBox="0 0 320 160" preserveAspectRatio="none" className="absolute inset-x-5 top-5 bottom-0 h-[calc(100%-1.25rem)] w-[calc(100%-2.5rem)] fill-(--sr-ink)" aria-hidden="true">
    {[52, 64, 58, 81, 74, 96, 90, 118, 109, 142].map((h, i) => <rect key={i} x={i * 32} y={160 - h} width="22" height={h} rx="2" opacity={i === 9 ? 1 : 0.22} />)}
  </svg>
);
const Lines = ({ rows }: { rows: [string, string][] }) => (
  <dl className="absolute inset-x-5 top-4 text-sm">
    {rows.map(([what, value]) => (
      <div key={what} className="flex justify-between gap-4 border-b border-(--sr-rule) py-2.5">
        <dt className="truncate text-(--sr-ink-2)">{what}</dt>
        <dd className="shrink-0 tabular-nums"><bdi>{value}</bdi></dd>
      </div>
    ))}
  </dl>
);
const ITEMS: BentoItem[] = [
  { id: "month", title: "Le mois, sans tableur", text: "Le chiffre d’affaires se met à jour à chaque facture réglée.", wide: 2, scene: <Bars /> },
  { id: "due", title: "Qui doit quoi", text: "Les retards d’abord, triés par montant.", tall: true, scene: <Lines rows={[["Imprimerie du Quai", "1 140 €"], ["Le Préau", "860 €"], ["Atelier Odile", "412 €"], ["La Verrière", "95 €"]]} /> },
  { id: "sign", title: "Signé en ligne", text: "Le client signe depuis le courriel.", scene: <svg viewBox="0 0 200 90" className="absolute inset-x-8 top-6 h-24 fill-none stroke-(--sr-ink)" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 62c14-34 24-46 30-40 8 8-22 46-10 46s26-44 36-42-14 38 0 38 18-24 28-24-6 22 6 22 14-14 24-14 8 10 34 6" /></svg> },
  { id: "export", title: "Export comptable", text: "Un fichier par mois, déjà rapproché.", scene: <Lines rows={[["411000", "2 507 €"], ["445710", "418 €"]]} /> },
];
// #endregion

/** Une fenêtre que l'on tire par le bord : la grille se recompose à chaque largeur. */
function Stretched() {
  const box = useRef<HTMLDivElement>(null);
  const [share, setShare] = useState(1);
  return (
    <div ref={box} className="relative h-96 w-full">
      <div className="relative h-full overflow-hidden" style={{ width: `calc((100% - 1.25rem) * ${share})` }}>
        <BentoGrid items={ITEMS} columns={3} row={186} />
      </div>
      <span
        data-edge=""
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          const frame = box.current?.getBoundingClientRect();
          if (frame && e.currentTarget.hasPointerCapture(e.pointerId)) setShare(Math.max(0.28, Math.min(1, Math.abs(e.clientX - (getComputedStyle(e.currentTarget).direction === "rtl" ? frame.right : frame.left)) / frame.width)));
        }}
        className="absolute inset-y-0 grid w-5 cursor-ew-resize touch-none place-items-center"
        style={{ insetInlineStart: `calc((100% - 1.25rem) * ${share})` }}
      >
        <span className="h-16 w-1 rounded-full bg-edge" />
      </span>
    </div>
  );
}

export default defineDemo({
  controls: {
    columns: { kind: "range", label: "Colonnes", min: 2, max: 4, step: 1, value: 3 },
    row: { kind: "range", label: "Hauteur d’une rangée", min: 200, max: 340, step: 10, value: 240, unit: "px" },
  },
  render: ({ columns, row }, mini) => (mini ? <Stretched /> : <BentoGrid items={ITEMS} columns={columns as 2 | 3 | 4} row={row} className="w-[56rem] max-w-full" />),
  act: async (hand) => {
    await hand.drag("[data-edge]", [[0.66, 0.5], [0.66, 0.5], [0.36, 0.5]], { on: (scene) => scene.querySelector("[data-edge]")?.parentElement, ms: 1300 });
    await hand.wait(900);
    await hand.drag("[data-edge]", [0.985, 0.5], { on: (scene) => scene.querySelector("[data-edge]")?.parentElement, ms: 1500 });
    await hand.wait(900);
  },
  usage: ({ columns, row }) => ({ jsx: tag("BentoGrid", ["items={ITEMS}", prop("columns", columns, 3), prop("row", row, 260), 'className="w-[56rem] max-w-full"']) }),
});
