"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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
