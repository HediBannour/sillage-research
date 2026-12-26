import { useState } from "react";
import { SheetDrawer } from "@/interactions/sheet-drawer";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const HOURS = [["Lundi", "Fermé"], ["Mardi au vendredi", "9 h à 18 h 30"], ["Samedi", "10 h à 17 h"], ["Dimanche", "Fermé"]] as const;

const Place = () => (
  <div className="px-5 pb-8">
    <h2 className="text-xl font-medium tracking-tight">Atelier du Quai</h2>
    <p className="mt-1 text-sm text-(--sr-ink-2)">Reliure et réparation de livres, à 400 m</p>
    <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-medium">
      <button type="button" className="h-11 rounded-(--sr-radius-control) bg-(--sr-ink) text-(--sr-paper) hover:opacity-85">Itinéraire</button>
      <button type="button" className="h-11 rounded-(--sr-radius-control) border border-(--sr-edge) hover:bg-(--sr-lift)">Appeler</button>
    </div>
    <dl className="mt-6 text-sm">
      {HOURS.map(([day, time]) => (
        <div key={day} className="flex justify-between border-t border-(--sr-rule) py-3">
          <dt>{day}</dt>
          <dd className="text-(--sr-ink-2)"><bdi>{time}</bdi></dd>
        </div>
      ))}
    </dl>
    <p className="mt-4 text-sm text-(--sr-ink-2)">Sonnez à la porte verte. L’atelier est au premier étage, sans ascenseur. Pour un livre lourd, prévenez&nbsp;: quelqu’un descend.</p>
  </div>
);
// #endregion

/** Un plan tracé à la main : assez pour situer, rien à charger. */
const Street = () => (
  <svg viewBox="0 0 300 520" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full bg-surface" fill="none" aria-hidden="true">
    <path d="M-20 330C70 300 110 380 190 340S290 250 330 262" className="stroke-card" strokeWidth="58" />
    <g className="stroke-rule-strong" strokeWidth="7"><path d="M40-10 96 300M160-10 178 330M-10 120 310 74M-10 214 310 176M250-10 262 252M60 372 88 540M176 356 214 540" /></g>
    <g className="stroke-rule" strokeWidth="3"><path d="M100-10 122 180M212-10 226 170M-10 166 310 126M130 366 150 540M-10 440 310 420" /></g>
    <circle cx="170" cy="176" r="18" className="fill-ink/15" /><circle cx="170" cy="176" r="6" className="fill-ink" />
  </svg>
);

function Phone({ stiffness, start, mini }: { stiffness: number; start: number; mini?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={`relative ${mini ? "h-[18.5rem] w-64" : "h-[34rem] w-80"} max-w-full overflow-hidden rounded-[2rem] border border-rule-strong bg-paper`}>
      <Street />
      {!mini && !open && (
        <div className="absolute inset-x-0 bottom-6 flex justify-center">
          <Button look="primary" onClick={() => setOpen(true)}>Rouvrir la fiche</Button>
        </div>
      )}
      <SheetDrawer open={open} onOpenChange={setOpen} label="Atelier du Quai" stiffness={stiffness} start={start} contained>
        <Place />
      </SheetDrawer>
    </div>
  );
}

export default defineDemo({
  controls: {
    stiffness: { kind: "range", label: "Raideur du ressort", min: 120, max: 700, step: 20, value: 320 },
    start: { kind: "range", label: "Hauteur d’ouverture", min: 0, max: 1, step: 1, value: 0 },
  },
  presets: [
    { label: "Souple", set: { stiffness: 180 } },
    { label: "Naturel", set: { stiffness: 320 } },
    { label: "Sec", set: { stiffness: 620 } },
  ],
  render: (v, mini) => <Phone key={v.start} {...v} mini={mini} />,
  act: async (hand) => {
    hand.finger();
    const on = "dialog";
    const grip = "dialog button";
    await hand.drag(grip, [0.5, 0.12], { on, ms: 700 });
    await hand.wait(900);
    await hand.drag(grip, [0.5, 0.52], { on, ms: 600 });
    await hand.wait(700);
    await hand.drag(grip, [0.5, 0.86], { on, ms: 500 });
    await hand.wait(900);
  },
  usage: ({ stiffness, start }) => ({
    hooks: "const [open, setOpen] = useState(false);",
    jsx: `<>\n  <button type="button" onClick={() => setOpen(true)} className="min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 text-sm font-medium">\n    Voir la fiche\n  </button>\n  ${tag("SheetDrawer", ["open={open}", "onOpenChange={setOpen}", 'label="Atelier du Quai"', prop("stiffness", stiffness, 320), prop("start", start, 0)], "<Place />").replace(/\n/g, "\n  ")}\n</>`,
  }),
});
