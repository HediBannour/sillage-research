import "@craft/transitions/badge-pop/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";
import { useBeat } from "~/vignettes/beat";

const TRAY = "M3.5 13.5 6 5.5h12l2.5 8v5h-17zM3.5 13.5h5a3.5 3.5 0 0 0 7 0h5";
function Icon({ name, draw, count, before }: { name: string; draw: string; count: number; before: number }) {
  const up = count > before;
  return (
    <button type="button" aria-label={count ? `${name}, ${count} non lus` : name} className="press relative grid size-16 place-items-center rounded-panel border border-rule bg-card text-ink hover:border-rule-strong">
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={draw} /></svg>
      <span key={up ? count : "calm"} data-up={up ? "" : undefined} data-empty={count === 0 ? "" : undefined} aria-hidden="true" className="badge-pop absolute -end-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-mark px-1.5 text-xs font-medium text-on-mark tabular-nums outline-3 outline-paper">{count || ""}</span>
    </button>
  );
}

function Tray() {
  const [[now, was], setCount] = useState([3, 3]);
  return (
    <div className="flex flex-col items-center gap-8">
      <Icon name="Messages" draw={TRAY} count={now} before={was} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => setCount([now + 1, now])}>Recevoir un message</Button>
        <Button look="quiet" disabled={now === 0} onClick={() => setCount([now - 1, now])}>En lire un</Button>
        <Button look="quiet" disabled={now === 0} onClick={() => setCount([0, now])}>Tout lire</Button>
      </div>
    </div>
  );
}

/** Dans une carte, trois icônes : les nouvelles tombent l'une après l'autre, et l'on finit par tout lire. */
const ICONS = [
  { name: "Messages", draw: TRAY },
  { name: "Rappels", draw: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4" },
  { name: "Demandes", draw: "M4 5.5h16v10.5h-9l-4.5 4v-4H4zM8 9.5h8M8 12.5h5" },
];
const NEWS = [[2, 0, 1], [3, 0, 1], [3, 1, 1], [3, 1, 2], [4, 1, 2], [4, 2, 2], [4, 2, 3], [0, 0, 0]];
function Shelf({ seen }: { seen: boolean }) {
  const at = useBeat(seen, [900, 620, 620, 620, 620, 620, 1500, 1200], 3);
  const [now, was] = [NEWS[at] ?? [], NEWS[(at + NEWS.length - 1) % NEWS.length] ?? []];
  return (
    <div className="flex gap-5">
      {ICONS.map((icon, i) => <Icon key={icon.name} {...icon} count={now[i] ?? 0} before={seen ? (was[i] ?? 0) : (now[i] ?? 0)} />)}
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1000, 80),
    from: { kind: "range", label: "Taille de départ", min: 0, max: 1, step: 0.05, value: 0.4 },
  },
  presets: [
    { label: "Discret", set: { duration: 200, from: 0.8 } },
    { label: "Élastique", set: { duration: 620, from: 0 } },
  ],
  render: (_, mini, _live, seen = false) => (mini ? <Shelf seen={seen} /> : <Tray />),
  vars: (v) => ({ "--badge-pop-duration": `${v.duration}ms`, "--badge-pop-from": String(v.from) }),
});
