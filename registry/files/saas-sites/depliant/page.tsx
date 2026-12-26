"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffd9bd",
  card: "#fff3ea",
  ink: "#3b1a0c",
  soft: "#75472f",
  line: "#efb78f",
  tint: "#9c3d12",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 14,
  press: 10,
  weight: 750,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
};

const NOTES = `fête de l’école, 14 juin
on se retrouve dans la cour

le matin
9\u00a0h\u00a0: gâteaux, café
10\u00a0h\u00a0: course en sac
11\u00a0h\u00a030\u00a0: tombola

parts vendues l’an dernier
citron 42
chocolat 67
yaourt 18

«\u00a0surtout, qu’il y ait des frites\u00a0»

il manque
des tréteaux
deux parents pour la caisse
un parasol`;
/** Ce que la démonstration ajoute toute seule, lettre après lettre. */
const [MORE, LAST] = ["\nfraise 31", "\n\nmerci à\nClaire, pour les clés\nYacine, pour la sono\nle chien, pour sa patience"];

interface Panel {
  kind: "cover" | "list" | "hours" | "bars" | "quote";
  head: string;
  rows: readonly (readonly [string, string])[];
}
const up = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Lit les notes : un blanc sépare les volets, et la forme des lignes dit ce qu'elles veulent devenir. */
const sorted = (text: string): Panel[] =>
  text
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((line) => line.replace(/^[-*•]\s*/, "").trim()).filter(Boolean))
    .filter((lines) => lines.length)
    .map(([head = "", ...rest], i): Panel => {
      // Une seule ligne peut manquer à la règle : celle que l'on est en train d'écrire.
      const follow = (rule: RegExp, least: number) => {
        const hits = rest.map((line) => rule.exec(line));
        const kept = hits.filter((hit) => hit !== null).length;
        return kept >= least && rest.length - kept <= Number(kept > 1) ? hits.map((hit, k) => [up(hit?.[1] ?? rest[k] ?? ""), hit?.[2] ?? ""] as const) : null;
      };
      if (i === 0) return { kind: "cover", head: up(head), rows: rest.map((line) => [up(line), ""]) };
      if (/^[«"“]/.test(head)) return { kind: "quote", head: head.replace(/^([«"“]\s?)(.)/, (_, open: string, letter: string) => open + letter.toUpperCase()), rows: rest.map((line) => [line, ""]) };
      const bars = follow(/^(.*?)[\s:]+(\d+)$/, 2);
      if (bars) return { kind: "bars", head: up(head), rows: bars };
      const hours = follow(/^(?=[^:])((?:\d{1,2}:\d\d)?[^:]{0,14}?)\s*:(?!\d)\s*(.+)$/, 1);
      if (hours) return { kind: "hours", head: up(head), rows: hours };
      return { kind: "list", head: up(head), rows: rest.map((line) => [up(line), ""]) };
    });

const INKS = { brick: ["Brique", "#9c3d12", "#ffb27d"], fir: ["Sapin", "#1d5a45", "#a9d8b4"], blue: ["Encre", "#2b3a8c", "#ffc2a0"] } as const;
type Tint = keyof typeof INKS;

/** Neuf cases tirées d'un titre : un fond, une forme, un quart de tour, une encre. Le même titre donne toujours les mêmes. */
const tiles = (seed: string) => {
  let n = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 11);
  const roll = (many: number) => { n = (n * 1664525 + 1013904223) >>> 0; return (n >>> 16) % many; };
  return Array.from({ length: 9 }, () => [roll(3), roll(6), roll(4) * 90, roll(3)] as const);
};
/** La couverture, faite de ces neuf cases. */
const Motif = ({ seed }: { seed: string }) => {
  const shapes = ["M0 0A40 40 0 0140 40H0z", "M0 0H40A40 40 0 010 40z", "M20 0a20 20 0 110 40 20 20 0 010-40z", "M0 0H40L0 40z", "M0 0H40V20H0z", "M0 0a20 20 0 0040 0zM0 40a20 20 0 0140 0z"];
  return (
    <svg viewBox="0 0 120 120" aria-hidden className="block w-full">
      {tiles(seed).map(([back, shape, turn, fore], i) => (
        <g key={i} transform={`translate(${(i % 3) * 40} ${Math.floor(i / 3) * 40})`}><path d="M0 0H40V40H0z" fill={["#fffaf4", "var(--pale)", "var(--deep)"][back]} /><path d={shapes[shape]} transform={`rotate(${turn} 20 20)`} fill={["var(--deep)", "#3b1a0c", "var(--pale)"][fore === 0 && back === 2 ? 2 : fore === 2 && back === 1 ? 1 : fore]} /></g>
      ))}
    </svg>
  );
};
function Face({ panel: { kind, head, rows } }: { panel: Panel }) {
  const most = Math.max(1, ...rows.map(([, value]) => Number(value) || 0));
  const title = <p className="text-[1.375rem] leading-[1.02] font-extrabold tracking-[-0.04em]">{head}</p>;
  if (kind === "cover") return <><Motif seed={head} /><div className="mt-auto p-4">{title}{rows.map(([line], i) => <p key={i} className="mt-2 text-[0.9375rem] leading-snug">{line}</p>)}</div></>;
  if (kind === "quote") return <div className="flex h-full flex-col justify-center gap-3 bg-(--deep) p-4 text-[#fff]"><p className="text-[1.75rem] leading-[1.02] font-bold tracking-[-0.045em]">{head}</p>{rows.map(([line], i) => <p key={i} className="text-[0.9375rem]">{line}</p>)}</div>;
  return (
    <div className="flex h-full flex-col p-4">
      {title}
      {kind === "hours" && <dl className="mt-4">{rows.map(([when, what], i) => <div key={i} className="border-t-2 border-(--deep) py-2.5"><dt className="text-[1.25rem] leading-none font-extrabold tracking-[-0.04em] text-(--deep)">{when}</dt><dd className="mt-1 text-[0.9375rem] leading-snug">{up(what)}</dd></div>)}</dl>}
      {kind === "list" && <ul className="mt-4 grid gap-3">{rows.map(([line], i) => <li key={line + i} className="flex gap-2.5 text-[1rem] leading-snug"><span className="mt-1 size-3 shrink-0 rounded-full border-3 border-(--deep)" />{line}</li>)}</ul>}
      {kind === "bars" && (
        <>
          <p className="mt-3 text-[3rem] leading-none font-extrabold tracking-[-0.06em] text-(--deep)">{rows.reduce((sum, [, value]) => sum + Number(value), 0)}</p>
          <div className="mt-auto grid gap-3">{rows.map(([name, value], i) => <div key={i} className="text-[0.9375rem] leading-tight font-semibold"><span className="flex justify-between gap-2"><span className="truncate">{name}</span>{value}</span><span className={join("mt-1 block h-4 rounded-e-[4px] transition-[width] duration-500 motion-reduce:transition-none starting:w-0!", Number(value) === most ? "bg-(--deep)" : "bg-(--pale)")} style={{ width: `${(Number(value) / most) * 100}%` }} /></div>)}</div>
        </>
      )}
    </div>
  );
}

/** Un volet, et tous ceux qui le suivent, accrochés à son bord : c'est le pli qui les tient ensemble. */
function Leaf({ panels, at = 0, turn }: { panels: readonly Panel[]; at?: number; turn: number }) {
  const panel = panels[at];
  if (!panel) return null;
  const shade = Math.sin((turn * Math.PI) / 180);
  return (
    <div className={join("absolute top-0 h-full w-full origin-left [transform-style:preserve-3d]", at ? "left-full [rotate:y_0deg] transition-[rotate] duration-900 ease-[cubic-bezier(0.3,0,0.1,1)] motion-reduce:transition-none starting:[rotate:y_-175deg]" : "left-0")} style={{ transform: `rotateY(${(at % 2 ? -1 : 1) * turn * (at ? 2 : 1)}deg)` }}>
      <div className="absolute inset-0 flex flex-col overflow-hidden bg-[#fffaf4]">
        <Face panel={panel} />
        <span className="absolute inset-0" style={{ background: at % 2 ? `linear-gradient(90deg, rgb(59 26 12 / ${0.16 * shade}), transparent 30%)` : `linear-gradient(90deg, rgb(59 26 12 / ${0.1 * shade}), rgb(59 26 12 / ${0.42 * shade}))` }} />
      </div>
      {/* L'ombre au sol suit le zigzag. */}
      <span className="absolute inset-x-0 top-full h-24 origin-top [transform:rotateX(-90deg)] bg-[linear-gradient(rgb(59_26_12/0.34),transparent)]" />
      <Leaf panels={panels} at={at + 1} turn={turn} />
    </div>
  );
}

const WIDE = 190;
function Before() {
  const host = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<string | null>(null);
  const [goal, setGoal] = useState(0);
  const [open, setOpen] = useState(100);
  const [ink, setInk] = useState<Tint>("brick");
  const [room, setRoom] = useState(780);
  const typed = Math.round(useGlide(goal, 2200));
  // Les parts de fraise viennent au milieu du texte, les remerciements à la fin.
  const auto = NOTES.replace("yaourt 18", `yaourt 18${MORE.slice(0, typed)}`) + LAST.slice(0, Math.max(0, typed - MORE.length));
  const text = own ?? auto;
  const panels = sorted(text);
  const lines = text.split("\n").filter((line) => line.trim()).length;
  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => entry && setRoom(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // L'angle de chaque pli est celui qui fait tenir tous les volets dans la largeur.
  const long = Math.max(1, panels.length) * WIDE;
  const fits = Math.max(17, Math.min(50, (Math.acos(Math.min(1, (room - 24) / long)) * 180) / Math.PI));
  const turn = useGlide(fits + (86 - fits) * (1 - open / 100), 700);
  // Sur une tablette, plutôt que de trop fermer les plis, la feuille rapetisse un peu. Au téléphone, elle défile.
  const size = room < 480 ? 1 : Math.max(0.8, Math.min(1, (room - 24) / (long * Math.cos((fits * Math.PI) / 180))));
  const total = size * long * Math.cos((turn * Math.PI) / 180);
  useTour(host, [[1700, () => setGoal(MORE.length)], [3000, () => setGoal(MORE.length + LAST.length)], [3600, () => setInk("fir")], [1700, () => setOpen(12)], [1300, () => { setInk("brick"); setOpen(100); }]], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto mt-10 max-w-[82rem] lg:mt-12">
      <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[21rem_1fr]">
        <div className="relative">
          <p className="mb-3 text-[1.125rem]"><b className="font-extrabold">{lines} {lines < 2 ? "ligne" : "lignes"}</b> en vrac</p>
          <div className="relative rotate-[-1.6deg]">
            <span aria-hidden className="absolute -top-3 left-1/2 z-10 h-7 w-28 -translate-x-1/2 rotate-2 bg-[rgb(255_178_125/0.75)]" />
            <textarea
              value={text}
              onChange={(event) => setOwn(event.currentTarget.value)}
              spellCheck={false}
              aria-label="Vos notes. Une ligne vide ouvre un nouveau volet."
              className="block h-[27rem] max-[22.4375rem]:h-[28.6875rem] w-full resize-none bg-[#fffdf6] bg-[linear-gradient(90deg,transparent_2.9rem,#f1a08a_2.9rem_calc(2.9rem+1.5px),transparent_calc(2.9rem+1.5px)),repeating-linear-gradient(transparent_0_1.625rem,#cfdbe6_1.625rem_1.6875rem)] bg-local pt-[1.6875rem] pr-5 pb-6 pl-[3.6rem] text-[1.0625rem] leading-[1.6875rem] tracking-[-0.01em] text-[#23407c] shadow-[0_26px_40px_-26px_rgb(59_26_12/0.7)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)"
            />
            <svg viewBox="0 0 120 120" aria-hidden className="pointer-events-none absolute right-3 bottom-4 size-28 fill-none stroke-[#8a4b1e] opacity-25"><circle cx="60" cy="60" r="50" strokeWidth="5" strokeDasharray="190 24 60 40" /><circle cx="61" cy="59" r="45" strokeWidth="1.5" /></svg>
          </div>
        </div>
        <div className="min-w-0">
          <p aria-live="polite" className="text-[1.125rem]">{panels.length ? <b className="font-extrabold">{panels.length} {panels.length > 1 ? "volets" : "volet"}</b> : "Écrivez une ligne\u00a0: elle fera la couverture"}{panels.length > 1 ? ", chacun à sa place" : panels.length === 1 && ", la couverture"}</p>
          <div ref={table} role="group" aria-label="Le dépliant obtenu" tabIndex={0} className="-mx-5 overflow-x-auto overflow-y-hidden px-5 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--ink) sm:mx-0 sm:px-0">
            <div className="relative h-[31rem] [perspective:1700px]" style={{ minWidth: total + 24, "--deep": INKS[ink][1], "--pale": INKS[ink][2] } as CSSProperties}>
              <div className="absolute top-10 h-[24rem] origin-left [transform-style:preserve-3d]" style={{ width: WIDE, left: `calc(50% - ${total / 2}px)`, transform: `rotateX(-9deg) scale3d(${size}, ${size}, ${size})` }}>
                <Leaf panels={panels} turn={turn} />
              </div>
            </div>
          </div>
          <div className="grid items-end gap-x-10 gap-y-3 sm:grid-cols-[1fr_auto]">
            <Dial label="Ouvrir le dépliant" shown={`${Math.round(open)}\u00a0%`} value={open} min={0} max={100} onChange={setOpen} />
            <Choice label="Encre" options={(Object.keys(INKS) as Tint[]).map((key) => [key, INKS[key][0]] as const)} value={ink} onChange={setInk} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Une feuille posée à plat : son recto, son verso, et ce qui est accroché à ses bords. */
const Flap = ({ wide, side = "", turn = 0, lines = 3, children }: { wide: number; side?: string; turn?: number; lines?: number; children?: ReactNode }) => (
  <div className={join("h-full [transform-style:preserve-3d]", side === "right" ? "absolute top-0 left-full origin-left" : side === "left" ? "absolute top-0 right-full origin-right" : "relative")} style={{ width: wide, transform: `rotateY(${turn}deg)` }}>
    <span className="absolute inset-0 border-r border-[#efb78f] bg-[#fffaf4] p-2 [backface-visibility:hidden]"><span className="block h-9 bg-[#ffb27d]" />{Array.from({ length: lines }, (_, i) => <span key={i} className="mt-2 block h-1.5 bg-[#e9c6ac]" style={{ width: `${92 - ((i * 37) % 45)}%` }} />)}</span>
    <span className="absolute inset-0 [transform:rotateY(180deg)] bg-[#3b1a0c] [backface-visibility:hidden]"><span className="absolute inset-3 rounded-full bg-[#ffb27d] [clip-path:circle(30%)]" /></span>
    {children}
  </div>
);
/** Une part du geste, entre deux moments : les plis ne se ferment pas tous ensemble. */
const phase = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
/** Ce qu'un volet de cette largeur occupe encore, vu de face ; rien une fois rabattu. */
const flat = (wide: number, turn: number) => wide * Math.max(0, Math.cos((turn * Math.PI) / 180));
function Folds() {
  const [goal, setGoal] = useState(38);
  const t = useGlide(goal, 500) / 100;
  // Le deuxième pli du portefeuille. Ce qui est déjà rabattu reste posé sur le premier volet pendant qu'il se fait.
  const again = phase(t, 0.5, 1);
  // `shift` recentre la feuille à mesure qu'elle se ferme.
  const kinds: readonly { name: string; text: string; shift: number; sheet: ReactNode }[] = [
    { name: "L’accordéon", text: "Il s’ouvre d’un geste et tient debout tout seul.", shift: -flat(93, 84 * t), sheet: <Flap wide={62} turn={84 * t}><Flap wide={62} side="right" turn={-168 * t}><Flap wide={62} side="right" turn={168 * t}><Flap wide={62} side="right" turn={-168 * t} /></Flap></Flap></Flap> },
    { name: "Le roulé", text: "Le volet qui rentre se coupe deux millimètres plus court, sinon il bute.", shift: (flat(80, 174 * phase(t, 0.45, 1)) - flat(77, 179 * phase(t, 0, 0.55))) / 2, sheet: <Flap wide={80}><Flap wide={77} side="right" turn={-179 * phase(t, 0, 0.55)} /><Flap wide={80} side="left" turn={174 * phase(t, 0.45, 1)} /></Flap> },
    { name: "Le portefeuille", text: "Plié en deux, puis encore en deux. On le glisse dans une poche.", shift: -(flat(62, 174 * again) + flat(124, 177 * phase(t, 0, 0.6))) / 2, sheet: <Flap wide={62}><Flap wide={62} side="right" turn={-174 * again}><Flap wide={62} side="right" turn={-177 * phase(t, 0, 0.6) - 3 * again}><Flap wide={62} side="right" turn={177 * again} /></Flap></Flap></Flap> },
    { name: "La fenêtre", text: "Deux battants qui se rejoignent, pour qui aime les surprises.", shift: 0, sheet: <Flap wide={124} lines={5}><Flap wide={61} side="left" turn={176 * t} /><Flap wide={61} side="right" turn={-176 * t} /></Flap> },
  ];
  return (
    <Part name="extra" tone="tint" className="overflow-hidden">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.4fr_1fr]">
        <Title>Une feuille, quatre façons de la fermer</Title>
        <Dial label="Plier" shown={goal === 0 ? "À plat" : goal === 100 ? "Fermé" : `${goal}\u00a0%`} value={goal} min={0} max={100} onChange={setGoal} />
      </div>
      <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
        {kinds.map(({ name, text, shift, sheet }) => (
          <li key={name}>
            <div aria-hidden className="flex h-72 items-center justify-center [perspective:900px]"><div className="h-44 [transform-style:preserve-3d]" style={{ transform: `rotateX(24deg) rotateZ(-7deg) translateX(${shift}px)` }}>{sheet}</div></div>
            <h3 className="text-[1.375rem] font-bold tracking-[-0.03em]">{name}</h3>
            <p className="mt-1.5 max-w-72 leading-relaxed text-(--soft)">{text}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}

const Plate = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 200 110" aria-hidden className="w-full max-w-56 fill-none stroke-(--ink) stroke-3 [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;

export function DepliantPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 stroke-(--ink) stroke-[1.5] [stroke-linejoin:round]"><path d="M2 5l7 3v13l-7-3z" className="fill-(--tint)" /><path d="M9 8l6-4v13l-6 4z" className="fill-(--card)" /><path d="M15 4l7 3v13l-7-3z" className="fill-(--tint)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Dépliant" mark={mark} links={[["L’essai", "#demo"], ["Le trajet", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Déplier", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 pt-6 pb-(--air) sm:px-8 lg:px-12 lg:pt-8">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-[clamp(3rem,6.6vw,5.875rem)] leading-[0.9] font-extrabold tracking-[-0.06em]">Vos notes se déplient toutes seules</h1>
            <Lead className="mx-auto mt-5 max-w-[34em]!">Collez ce que vous avez, même mal écrit. Dépliant trouve les listes, les heures et les chiffres, et donne à chaque idée son volet.</Lead>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"><Go href="#debut">Déplier mes notes</Go><Go kind="bare" href="#fonctions">Comment il s’y prend</Go></p>
          </div>
          <Before />
        </section>
        <Steps
          tone="card"
          title="Du vrac à la boîte aux lettres"
          items={[
            { title: "Jeter", text: "Un courriel, une photo du tableau, trois lignes dictées dans le bus. L’ordre n’a aucune importance.", figure: <Plate><path d="M20 30c30-18 50 16 80-4s40 10 76-2M30 58c40 14 60-16 100 0M16 84c26-12 50 12 84-2s50 6 84-6" /></Plate> },
            { title: "Trier", text: "Les lignes qui se ressemblent se rapprochent. Un «\u00a09\u00a0h\u00a0» appelle un horaire, un nombre appelle un graphique.", figure: <Plate><path d="M16 26h60M16 46h46M16 66h54M16 86h30" /><path d="M112 88V52h18v36zM138 88V24h18v64zM164 88V66h18v22z" className="fill-(--tint)" /></Plate> },
            { title: "Plier", text: "Une idée par volet. S’il y en a trop, le pli se resserre\u00a0; s’il en manque une, elle vous est demandée.", figure: <Plate><path d="M16 28l42 14v58L16 86zM100 28l42 14v58l-42-14z" className="fill-(--tint)" /><path d="M58 42l42-14v58l-42 14zM142 42l42-14v58l-42 14z" className="fill-(--paper)" /></Plate> },
            { title: "Glisser", text: "Sous une porte, dans une poche ou dans un message. Le même document, recto verso ou à l’écran.", figure: <Plate><path d="M30 24h140v72H30z" className="fill-(--paper)" /><path d="M30 24l70 44 70-44" /><path d="M8 46h12M2 62h18M10 78h10" /></Plate> },
          ]}
        />
        <Folds />
        <ProofWall
          title="On les a trouvés dans des poches"
          voices={[
            { text: "«\u00a0J’ai collé le compte rendu de la réunion, avec les fautes. Dix minutes plus tard, les parents d’élèves me demandaient qui était notre graphiste.\u00a0»", who: "Maud Ferrandi", role: "école des Tilleuls" },
            { text: "«\u00a0Nous avions onze pages de règlement. Il en reste quatre volets, et pour la première fois quelqu’un les a lus.\u00a0»", who: "Idriss Benali", role: "piscine de Marseuil" },
            { text: "«\u00a0Il a mis mon numéro de téléphone en très gros. Il avait raison.\u00a0»", who: "Paulette Quéré", role: "gîte du Bout" },
            { text: "«\u00a0Le mardi, je dicte la carte en épluchant les carottes. À midi, elle est sur les tables.\u00a0»", who: "Teo Marchetti", role: "cantine Basilic" },
            { text: "«\u00a0Trois langues, un seul pli. L’allemand est plus long, le volet s’est élargi sans rien dire.\u00a0»", who: "Jana Weiss", role: "musée du Lin" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes et ces lieux n’existent pas."
        />
        <PlanVersus
          tone="card"
          title="Un dimanche soir, avec et sans"
          sides={["Avec un traitement de texte", "Avec Dépliant"]}
          rows={[
            ["Le début", "Une page blanche, puis le choix d’une police", "Vos notes, telles quelles"],
            ["Le milieu", "Un tableau qui passe sur la page suivante", "Une ligne vide, et un volet s’ouvre"],
            ["La correction", "Tout descend de deux lignes", "Le pli bouge, le reste ne bronche pas"],
            ["L’impression", "Le verso est à l’envers", "Le verso est à l’endroit, on a vérifié"],
            ["Le prix", "Votre dimanche", "9\u00a0€ par mois, et rien pour le premier dépliant"],
          ]}
          foot={<p className="mt-8"><Go href="#debut">Déplier mes notes</Go></p>}
          note="Le prix comprend autant de dépliants que vous voulez. Ceux que vous avez publiés restent en ligne si vous partez."
        />
        <FaqStack
          title="Pli par pli"
          items={[
            ["Et s’il comprend de travers\u00a0?", "Vous le reprenez comme on corrige un texte\u00a0: on ajoute deux points, un nombre, une ligne vide. Le volet se refait pendant que vous tapez."],
            ["Réécrit-il mes phrases\u00a0?", "Non. Il met une majuscule, compte les chiffres et range. Vos mots restent les vôtres, «\u00a0surtout les frites\u00a0» compris."],
            ["Puis-je l’imprimer chez moi\u00a0?", "Oui, en A4 ou en A3, recto verso, avec de petits traits pour savoir où plier. L’accordéon demande un peu de soin."],
            ["Est-ce lisible sur un téléphone\u00a0?", "Les volets se suivent et se poussent du pouce. À l’écran comme sur papier, une idée à la fois."],
          ]}
        />
        <EndField tone="tint" title="La première ligne suffit" lead="Elle fera la couverture. Le reste viendra en y pensant." label="Votre première ligne" hint="vide-grenier, dimanche, place du Lavoir" act="En faire une couverture" done={(line) => `«\u00a0${up(line)}\u00a0», en grand, sur le premier volet. Rien n’a été envoyé\u00a0: cette page est une démonstration.`} />
      </main>
      <FootColumns name="Dépliant" mark={mark} line="Pour tout ce qui tient dans une tête, et devrait tenir dans une poche." links={[["L’essai", "#demo"], ["Le trajet", "#fonctions"], ["Tarif", "#tarifs"]]} note="Page de démonstration. Dépliant, ses clients et son prix sont imaginaires. Le tri des notes est réel&nbsp;: il se fait dans votre navigateur, et rien de ce que vous écrivez n’en sort." />
    </div>
  );
}

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
  const lost = contrast(look.tint, look.ink) < 3;
  const { round = 16, press = 10, weight = 600, track = -0.02, lead = 1.08, size = 3.25, wide = 76, air = 8 } = look;
  return {
    ...SOURCES,
    "--page-lamp": lost ? look.paper : look.tint,
    "--page-on-lamp": lost ? look.ink : look.onTint,
    "--page-ink-soft": softest(look.paper, look.ink),
    "--page-tint-soft": softest(look.onTint, look.tint),
    "--paper": look.paper,
    "--card": look.card,
    "--ink": look.ink,
    "--soft": look.soft,
    "--line": look.line,
    "--tint": look.tint,
    "--on-tint": look.onTint,
    "--display": look.display,
    "--round": `${round}px`,
    "--press": `${press}px`,
    "--title-weight": weight,
    "--title-track": `${track}em`,
    "--title-lead": lead,
    "--title-size": `clamp(${Math.min(2, size * 0.68).toFixed(2)}rem, ${(size * 1.55).toFixed(2)}vw, ${size}rem)`,
    "--wide": `${wide}rem`,
    "--air": `clamp(${(air * 0.55).toFixed(2)}rem, ${(air * 1.25).toFixed(1)}vw, ${air}rem)`,
    colorScheme: look.dark ? "dark" : "light",
    fontFamily: look.text,
    lineHeight: 1.5,
    background: look.paper,
    color: look.ink,
  } as CSSProperties;
}

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
type Tone = "paper" | "card" | "ink" | "tint";
const mixed = (a: string, part: number, b: string) => `color-mix(in oklab, var(${a}) ${part}%, var(${b}))`;
const swap = (paper: string, ink: string, soft: string, tint: string, onTint: string) =>
  ({
    "--paper": `var(${paper})`,
    "--ink": `var(${ink})`,
    "--card": mixed(ink, SURFACE, paper),
    "--soft": `var(${soft})`,
    "--line": mixed(ink, 26, paper),
    "--tint": `var(${tint})`,
    "--on-tint": `var(${onTint})`,
  }) as CSSProperties;
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
  if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
  style.overflow = "hidden";
}
function release() {
  holds--;
  if (holds > 0) return;
  const { style } = document.documentElement;
  style.overflow = before.overflow;
  style.scrollbarGutter = before.gutter;
}

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
function Part({ name, id, tone = "paper", className, inner, children }: { name: string; id?: string; tone?: Tone; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} data-part={name} style={TONES[tone]} className={join("scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12", className)}>
      <div className={join("mx-auto max-w-(--wide)", inner)}>{children}</div>
    </section>
  );
}

const TITLE = "font-(family-name:--display) text-(length:--title-size) leading-(--title-lead) font-(--title-weight) tracking-(--title-track) text-balance";
function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h2 className={join(TITLE, className)}>{children}</h2>;
}
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
function Lead({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={join("max-w-[38em] text-[1.0625rem] leading-relaxed text-(--soft) sm:text-[1.125rem]", className)}>{children}</p>;
}

type PressKind = "solid" | "line" | "bare";
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

const DRAWN = {
  check: "M4 12.5l5 5L20 6.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cross: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
} as const;
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
  );
}

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
  mark?: ReactNode;
  links: readonly Way[];
  act: Way;
}

function Brand({ name, mark, className }: Pick<NavProps, "name" | "mark"> & { className?: string }) {
  return (
    <a href="#haut" className={join(RING, "inline-flex min-h-11 items-center gap-2.5 rounded-(--press) font-(family-name:--display) text-[1.25rem] font-(--title-weight) tracking-(--title-track)", className)}>
      {mark}
      {name}
    </a>
  );
}
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  usePageHold(open);
  const shut = () => {
    if (box.current) box.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    const menu = box.current;
    if (!open || !menu) return;
    const ears = new AbortController();
    const { signal } = ears;
    const keys = (event: globalThis.KeyboardEvent) => {
      const stops = [...menu.querySelectorAll<HTMLElement>("summary, a")];
      if (event.key === "Escape") {
        shut();
        stops[0]?.focus();
      }
      const at = stops.findIndex((stop) => stop === document.activeElement);
      if (event.key !== "Tab" || (at >= 0 && at !== (event.shiftKey ? 0 : stops.length - 1))) return;
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
    const fit = () => menu.getClientRects().length === 0 && shut();
    window.addEventListener("keydown", keys, { signal });
    window.addEventListener("pointerdown", away, { signal });
    window.addEventListener("resize", fit, { signal });
    return () => ears.abort();
  }, [open]);
  return (
    <details ref={box} onToggle={(event) => setOpen(event.currentTarget.open)} onClick={({ target }) => target instanceof Element && target.closest("a") && shut()} className={join("group", className)}>
      {children}
    </details>
  );
}

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
function Drawer({ links, act, className }: Pick<NavProps, "links" | "act"> & { className?: string }) {
  return (
    <Menu className={className}>
      <summary className={join(RING, "flex size-11 cursor-pointer list-none items-center justify-center rounded-(--press) [&::-webkit-details-marker]:hidden")}>
        <span className="sr-only">Menu</span>
        <span aria-hidden className="grid w-5 gap-1.5">
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:translate-y-1 group-open:rotate-45" />
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:-translate-y-1 group-open:-rotate-45" />
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-60 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-(--line) bg-(--paper) px-5 pt-1 pb-5 text-(--ink) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={join(RING, "flex min-h-13 items-center border-b border-(--line) text-[1.125rem]")}>{label}</a>
        ))}
        <Go href={act[1]} className="mt-4 w-full">{act[0]}</Go>
      </div>
    </Menu>
  );
}

/** Le nom au centre, comme sur une devanture : les liens se partagent les deux côtés. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Principale" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
        <Drawer links={links} act={act} className="md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, les liens, la note : trois colonnes. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      </div>
    </footer>
  );
}

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
 */
function useReducedMotion(ref?: RefObject<Element | null>): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(QUERY);
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-motion"],
    });
    return () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }, []);

  const read = useCallback(() => {
    if (window.matchMedia(QUERY).matches) return true;
    const from = ref?.current ?? document.documentElement;
    return from.closest('[data-motion="reduce"]') !== null;
  }, [ref]);

  return useSyncExternalStore(subscribe, read, () => false);
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
 */
function useTour(host: RefObject<HTMLElement | null>, beats: readonly Beat[], part = 0.4): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(beats);
  const leave = useRef(() => {});
  useEffect(() => {
    latest.current = beats;
  });
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    const scene = el.closest("section") ?? el;
    let at = 0;
    let timer = 0;
    let seen = false;
    let over = false;
    let finger: PointerEvent | null = null;
    const next = () => {
      window.clearTimeout(timer);
      const beat = latest.current[at];
      if (over || finger || !seen || !beat) return;
      timer = window.setTimeout(() => {
        at++;
        latest.current[at - 1]?.[1]();
        next();
      }, beat[0]);
    };
    const end = () => {
      over = true;
      window.clearTimeout(timer);
    };
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLInputElement && event.target.type === "range") stop(event);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false;
        if (now === seen) return;
        seen = now;
        next();
      },
      { threshold: enough(el, part) },
    );
    watch.observe(el);
    leave.current = end;
    const ears = new AbortController();
    const { signal } = ears;
    for (const gesture of ["click", "keydown", "input"]) scene.addEventListener(gesture, stop, { signal });
    scene.addEventListener("pointerdown", press, { signal });
    scene.addEventListener("pointerup", lift, { signal });
    scene.addEventListener("pointercancel", lift, { signal });
    el.addEventListener("pointermove", hover, { signal });
    return () => {
      end();
      watch.disconnect();
      ears.abort();
    };
  }, [host, reduced, part]);
  return () => leave.current();
}

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Des billets de longueurs inégales, posés en colonnes. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
