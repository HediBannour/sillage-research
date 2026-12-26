import "@craft/transitions/dialog-lift/transition.css";
import "@craft/transitions/digit-roll/transition.css";
import "@craft/transitions/popover-origin/transition.css";
import "@craft/transitions/sheet-recede/transition.css";
import { useState } from "react";
import { endless, useBeat } from "~/vignettes/beat";
import { Acted } from "~/vignettes/hand";

interface Vignette {
  play: boolean;
  /** Faux quand la carte restera figée : la pièce montre alors son état le plus parlant. */
  live?: boolean;
}
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const BUTTON = "press flex min-h-10 items-center rounded-control border border-edge bg-surface px-4 text-sm font-medium hover:bg-lift";
const MAIN = "press flex min-h-10 items-center justify-center rounded-control bg-mark px-4 text-sm font-medium text-on-mark hover:bg-mark-hover";

const COUNTS = [1284, 1631, 2047, 3950, 4208];
export function Digits({ play }: Vignette) {
  const step = useBeat(play, [1150, 1150, 1150, 1150, 1500]);
  const digits = String(COUNTS[step]).split("").map(Number);
  return (
    <p className="text-[6.75rem] leading-none font-medium tabular-nums">
      <span className="digit-roll">
        {digits.map((digit, i) => (
          <span key={i}>
            <span style={{ ["--digit" as string]: digit, ["--place" as string]: digits.length - 1 - i }}>
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </p>
  );
}

/**
 * Le vrai menu, le vrai dialogue et le vrai panneau vivent au-dessus de toute la page : impossible de les tenir dans une vignette.
 * Ceux-ci rejouent les mêmes durées et les mêmes courbes sur place. La fiche montre les vrais.
 */
const ACTIONS = ["Renommer", "Dupliquer", "Exporter en PDF", "Archiver"];
function Menu({ shown }: { shown: boolean }) {
  const [open, setOpen] = useState(shown);
  return (
    <div className="relative h-60 w-64 shrink-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${BUTTON} w-fit`}>Actions sur le contrat</button>
      <div
        className="absolute start-0 top-12 w-56 origin-top-left rounded-panel border border-rule bg-paper p-1 shadow-float rtl:origin-top-right"
        style={{
          opacity: open ? 1 : 0,
          scale: open ? "1" : "var(--popover-origin-scale)",
          transition: open
            ? "opacity var(--popover-origin-in) var(--sr-ease-enter), scale var(--popover-origin-in) var(--sr-ease-enter)"
            : "opacity var(--popover-origin-out) var(--sr-ease-exit), scale var(--popover-origin-out) var(--sr-ease-exit)",
        }}
      >
        {ACTIONS.map((action) => (
          <button key={action} type="button" onClick={() => setOpen(false)} className="block w-full rounded-control px-3 py-2 text-start text-sm hover:bg-lift">{action}</button>
        ))}
      </div>
    </div>
  );
}
const CHOOSE = endless(async (hand) => {
  await hand.press("button");
  await hand.wait(500);
  await hand.over(["div button", 0], [0.3, 0.5]);
  await hand.over(["div button", 1], [0.34, 0.5]);
  await hand.wait(150);
  await hand.press(["div button", 2], [0.38, 0.5]);
  await hand.wait(900);
}, 300);
export const Popover = ({ play, live }: Vignette) => <Acted play={play} act={CHOOSE}><Menu shown={!live} /></Acted>;

const NAMES = ["Nadia Ferreira", "Tom Lindqvist", "Awa Diallo", "Paul Meunier"];
function Panel({ shown }: { shown: boolean }) {
  const [open, setOpen] = useState(shown);
  const time = open ? "var(--sheet-recede-in) var(--sr-ease-enter)" : "var(--sheet-recede-out) var(--sr-ease-exit)";
  return (
    <div className="relative size-full overflow-hidden">
      <div className="absolute inset-0 p-8" style={{ scale: open ? "0.96" : "1", transition: `scale ${time}` }}>
        <div className="flex items-start justify-between gap-4">
          <p className="text-lg font-medium">148 candidatures<span className="mt-1 block text-sm font-normal text-ink-2">Développeur back-end, Lyon ou à distance</span></p>
          <button type="button" onClick={() => setOpen(true)} className={BUTTON}>Filtrer</button>
        </div>
        <ul className="mt-5 text-sm">
          {NAMES.map((n) => (
            <li key={n} className="border-t border-rule py-2.5">{n}</li>
          ))}
        </ul>
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ background: "var(--sheet-recede-veil)", opacity: open ? 1 : 0, transition: `opacity ${time}` }} />
      <div className={`absolute inset-y-0 end-0 flex w-64 flex-col gap-3 bg-paper p-6 text-sm ${open ? "" : "translate-x-full rtl:-translate-x-full"}`} style={{ transition: `translate ${time}` }}>
        <p className="mb-1 text-lg font-medium">Filtrer</p>
        {["À lire", "Entretien prévu", "En attente"].map((t, i) => (
          <label key={t} className="flex items-center gap-3"><input type="checkbox" defaultChecked={i === 0} className="size-4 accent-mark" />{t}</label>
        ))}
        <button type="button" onClick={() => setOpen(false)} className={`${MAIN} mt-auto`}>Appliquer</button>
      </div>
    </div>
  );
}
const FILTER = endless(async (hand) => {
  await hand.press("button");
  await hand.wait(600);
  await hand.press(["label", 1], [0.2, 0.5]);
  await hand.wait(300);
  await hand.press(["button", 1]);
  await hand.wait(1100);
}, 300);
export const Sheet = ({ play, live }: Vignette) => <Acted play={play} act={FILTER}><Panel shown={!live} /></Acted>;

function Removal({ shown }: { shown: boolean }) {
  const [open, setOpen] = useState(shown);
  const [gone, setGone] = useState(false);
  const time = open ? "var(--dialog-lift-in) var(--sr-ease-enter)" : "var(--dialog-lift-out) var(--sr-ease-exit)";
  return (
    <div className="relative flex size-full items-center justify-center">
      <div className="flex w-80 items-center justify-between rounded-panel border border-rule bg-card p-5" style={{ opacity: open ? 0.25 : 1, transition: `opacity ${time}` }}>
        <span>
          <span className="block font-medium">Atelier nord</span>
          <span className="block text-sm text-ink-2">{gone ? "Supprimé dans 30 jours" : "42 fichiers"}</span>
        </span>
        <button type="button" onClick={() => (gone ? setGone(false) : setOpen(true))} className={BUTTON}>{gone ? "Annuler" : "Supprimer"}</button>
      </div>
      <div
        className="absolute w-80 rounded-panel bg-card p-6 shadow-float"
        style={{
          opacity: open ? 1 : 0,
          translate: open ? "0 0" : "0 var(--dialog-lift-rise)",
          scale: open ? "1" : "var(--dialog-lift-scale)",
          transition: `opacity ${time}, translate ${time}, scale ${time}`,
        }}
      >
        <p className="text-lg leading-snug font-medium">Supprimer le projet «&nbsp;Atelier nord&nbsp;»&nbsp;?</p>
        <p className="mt-2 text-sm text-ink-2">Ses 42 fichiers seront effacés dans 30 jours.</p>
        <p className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setOpen(false)} className="press min-h-10 rounded-control px-4 text-sm font-medium hover:bg-lift">Garder</button>
          <button type="button" onClick={() => { setOpen(false); setGone(true); }} className={MAIN}>Supprimer</button>
        </p>
      </div>
    </div>
  );
}
const REMOVE = endless(async (hand) => {
  await hand.press("button");
  await hand.wait(900);
  await hand.press(["button", 2]);
  await hand.wait(1200);
  await hand.press("button");
  await hand.wait(600);
}, 300);
export const Dialog = ({ play, live }: Vignette) => <Acted play={play} act={REMOVE}><Removal shown={!live} /></Acted>;
