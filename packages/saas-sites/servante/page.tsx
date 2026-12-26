"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { EndBand, FootColumns } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#e4e5e6",
  card: "#f5f5f5",
  ink: "#1b1d1f",
  soft: "#4c5156",
  line: "#bfc3c7",
  tint: "#b51b1b",
  onTint: "#ffffff",
  display: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  text: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  round: 10,
  press: 5,
  weight: 600,
  track: -0.022,
  lead: 1,
  size: 3.75,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

interface Order {
  id: number;
  who: string;
  city: string;
  sum: number;
  state: "à préparer" | "prête" | "expédiée";
}
const STATES = ["à préparer", "prête", "expédiée"] as const;
const ORDERS: readonly Order[] = (
  [
    [418, "Garage du Pont", "Lyon", 640, 1], [419, "Menuiserie Lacaze", "Nantes", 128, 0], [420, "Cycles Aubert", "Lille", 86, 1], [421, "Théâtre des Halles", "Lyon", 1240, 0],
    [422, "Garage Sorel", "Lille", 315, 1], [423, "Brasserie Oumar", "Nantes", 72, 2], [424, "Ferronnerie Bey", "Toulouse", 890, 0], [425, "Garde-meuble Nord", "Lille", 205, 1],
    [426, "Atelier Lindqvist", "Toulouse", 460, 2], [427, "Lycée des Métiers", "Nantes", 1580, 1], [428, "Pépinière Garrec", "Nantes", 64, 0], [429, "Imprimerie Costa", "Lyon", 372, 1],
    [430, "Scierie du Lac", "Toulouse", 720, 1], [431, "Boulangerie Haddad", "Lyon", 95, 2], [432, "Chantier Naval Roy", "Nantes", 2150, 0], [433, "Magasin Gareau", "Toulouse", 148, 1],
  ] as const
).map(([id, who, city, sum, state]) => ({ id, who, city, sum, state: STATES[state] }));
const euros = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0€`;
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Ce que contient chaque tiroir, et la ligne que chaque outil ajoute à la requête. */
const DRAWERS = ["Lire", "Agir", "Filtrer"] as const;
const TOOLS = {
  total: { name: "Total", drawer: 0, clause: "" },
  cities: { name: "Par ville", drawer: 0, clause: "" },
  ship: { name: "Expédier", drawer: 1, clause: "" },
  search: { name: "Recherche", drawer: 2, clause: "and client ilike :recherche" },
  amount: { name: "Montant", drawer: 2, clause: "and montant >= :montant" },
  status: { name: "État", drawer: 2, clause: "and etat = :etat" },
} as const;
type Tool = keyof typeof TOOLS;
const KEYS = Object.keys(TOOLS) as Tool[];

/** L'outil, tel qu'il dort dans la mousse : un morceau d'écran en réduction. */
const SHAPES: Record<Tool, ReactNode> = {
  total: <><path d="M12 12h26v5H12z" opacity=".35" /><text x="12" y="40" fontSize="23" fontWeight="600">1&nbsp;280</text></>,
  cities: <path d="M12 11h52v7H12zM12 22h36v7H12zM12 33h22v7H12z" />,
  ship: <><rect x="10" y="13" width="68" height="26" rx="5" /><path d="M32 26h22m-7-6l7 6-7 6" fill="none" stroke="#f5f5f5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
  search: <><rect x="8.5" y="14.5" width="71" height="23" rx="4" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M23 25.5a5 5 0 11-10 0 5 5 0 0110 0zM21.5 29l5 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /><path d="M34 24h26v4H34z" opacity=".35" /></>,
  amount: <><path d="M10 24h68v5H10z" opacity=".35" /><path d="M10 24h36v5H10z" /><circle cx="48" cy="26.5" r="9" /></>,
  status: <><rect x="8.5" y="14.5" width="71" height="23" rx="11.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M20 24h28v4H20z" opacity=".35" /><path d="M58 23l5 6 5-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
};

/** L'établi : on sort un outil de son tiroir, on le pose, on le relie, et la table répond. */
function Bench({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [orders, setOrders] = useState(ORDERS);
  const [open, setOpen] = useState(2);
  const [placed, setPlaced] = useState<Tool[]>([]);
  const [wired, setWired] = useState<Tool[]>([]);
  const [text, setText] = useState("");
  const [least, setLeast] = useState(300);
  const [state, setState] = useState<Order["state"]>("prête");
  const [held, setHeld] = useState<{ key: Tool; x: number; y: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const grip = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const start = useRef(new Map<Tool, DOMRect>());

  const place = (key: Tool, from?: DOMRect) => {
    const box = from ?? host.current?.querySelector(`[data-tool="${key}"]`)?.getBoundingClientRect();
    if (box) start.current.set(key, box);
    setPlaced((all) => (all.includes(key) ? all : [...all, key]));
  };
  const stow = (key: Tool) => {
    setPlaced((all) => all.filter((one) => one !== key));
    setWired((all) => all.filter((one) => one !== key));
  };
  const wire = (key: Tool) => setWired((all) => (all.includes(key) ? all.filter((one) => one !== key) : [...all, key]));
  /** L'outil posé arrive de l'endroit d'où on l'a sorti. */
  const land = (key: Tool) => (el: HTMLElement | null) => {
    const from = start.current.get(key);
    if (!el || !from) return;
    start.current.delete(key);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    el.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`, transformOrigin: "0 0", zIndex: 5 }, { transform: "none", transformOrigin: "0 0", zIndex: 5 }], { duration: 620, easing: "cubic-bezier(0.3,0.9,0.3,1)" });
  };
  useTour(host, [
    [1500, () => place("search")],
    [1100, () => wire("search")],
    [700, () => setText("g")],
    [220, () => setText("ga")],
    [220, () => setText("gar")],
    [1300, () => setOpen(0)],
    [900, () => place("cities")],
    [1000, () => wire("cities")],
  ], 0.25);

  const has = (key: Tool) => wired.includes(key);
  const shown = orders.filter((one) => (!has("search") || plain(one.who).includes(plain(text.trim()))) && (!has("amount") || one.sum >= least) && (!has("status") || one.state === state));
  const ready = shown.filter((one) => one.state === "prête");
  const read = has("total") || has("cities") ? shown : [];
  const cities = [...new Set(ORDERS.map((one) => one.city))].map((city) => ({ city, sum: read.filter((one) => one.city === city).reduce((all, one) => all + one.sum, 0) }));
  const most = Math.max(1, ...cities.map(({ sum }) => sum));
  const bound = { search: `'%${text.trim().replaceAll("'", "''")}%'`, amount: String(least), status: `'${state}'`, total: "", cities: "", ship: "" };

  const drag = (event: PointerEvent<HTMLButtonElement>, key: Tool) => {
    const from = grip.current;
    if (!from || placed.includes(key) || event.pointerType === "touch") return;
    from.moved ||= Math.hypot(event.clientX - from.x, event.clientY - from.y) > 7;
    if (from.moved) setHeld({ key, x: event.clientX, y: event.clientY });
  };
  const drop = (event: PointerEvent<HTMLButtonElement>, key: Tool) => {
    const box = screen.current?.getBoundingClientRect();
    if (grip.current?.moved && box && event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom) place(key, new DOMRect(event.clientX - 60, event.clientY - 30, 120, 60));
    setHeld(null);
  };
  /** Le cadre commun des outils posés : leur nom, leur prise, et le moyen de les ranger. */
  const socket = (key: Tool, body: ReactNode, wide?: string) => (
    <div key={key} ref={land(key)} className={join("relative rounded-(--press) border bg-(--card) p-3", wide, has(key) ? "border-(--line)" : "border-dashed border-(--tint)")}>
      <p className="mb-1.5 flex items-center justify-between gap-2 text-[0.9375rem]"><b className="font-semibold">{TOOLS[key].name}</b><button type="button" onClick={() => stow(key)} className={join(RING, "-my-2 min-h-11 cursor-pointer rounded-(--press) px-1 text-(--soft) underline underline-offset-4 hover:text-(--ink)")}>Ranger</button></p>
      <fieldset disabled={!has(key)} className="disabled:opacity-60">{body}</fieldset>
      {!has(key) && <Act onClick={() => wire(key)} className="mt-2 w-full">Relier à la requête</Act>}
    </div>
  );
  const field = "h-11 w-full rounded-(--press) border border-(--soft) bg-[#fff] px-3 text-[1rem]";
  const pieces: Record<Tool, ReactNode> = {
    search: <input value={text} onChange={(event) => setText(event.currentTarget.value)} aria-label="Chercher un client" placeholder="Un client" className={join(RING, field)} />,
    amount: <Dial label="Au moins" shown={euros(least)} value={least} min={0} max={2000} step={50} onChange={setLeast} />,
    status: <select value={state} onChange={(event) => setState(event.currentTarget.value as Order["state"])} aria-label="État de la commande" className={join(RING, field, "cursor-pointer")}>{STATES.map((one) => <option key={one}>{one}</option>)}</select>,
    total: <p className="text-[2.25rem] leading-none font-semibold tabular-nums">{has("total") ? euros(shown.reduce((all, one) => all + one.sum, 0)) : "?"}</p>,
    cities: (
      <ul className="grid gap-1.5">
        {cities.map(({ city, sum }) => <li key={city} className="grid grid-cols-[4.75rem_1fr_4rem] items-center gap-2 text-[0.9375rem]"><span>{city}</span><span className="h-3.5"><span className="block h-full rounded-e-[3px] bg-(--ink) transition-[width] duration-400 ease-out motion-reduce:transition-none" style={{ width: `${(sum / most) * 100}%` }} /></span><span className="text-end tabular-nums">{euros(sum)}</span></li>)}
      </ul>
    ),
    ship: <Act disabled={!ready.length} onClick={() => setOrders((all) => all.map((one) => (ready.includes(one) ? { ...one, state: "expédiée" } : one)))} className="w-full disabled:cursor-default disabled:bg-(--line) disabled:text-(--soft)">{ready.length ? `Expédier ${ready.length > 1 ? `les ${ready.length} prêtes` : "la prête"}` : "Rien à expédier"}</Act>,
  };
  const cell = "min-w-0 rounded-(--round)";
  return (
    <div ref={host} data-part="demo" className="mx-auto grid max-w-(--wide) gap-3 lg:grid-cols-[repeat(12,minmax(0,1fr))]">
      <div className={join(cell, "flex flex-col justify-center py-4 lg:col-span-8 lg:pe-10")}>{children}</div>

      {/* La servante : trois tiroirs, un quatrième fermé à clé, et des roulettes. */}
      <div className={join(cell, "relative self-start pb-9 lg:col-span-4 lg:row-span-3")}>
        <span aria-hidden className="absolute top-5 -right-2.5 h-24 w-4 rounded-e-[10px] border-4 border-s-0 border-[#33383c]" />
        <div className="relative rounded-[14px] bg-[linear-gradient(180deg,#c92a2a,#a81717_70%,#8f1010)] p-3 pt-0 text-[#fff] shadow-[inset_0_-3px_0_#6d0b0b,0_30px_40px_-26px_rgb(27_29_31/0.7)]">
          <div aria-hidden className="-mx-1 mb-3 h-9 rounded-b-[10px] border-4 border-t-0 border-[#7d0f0f] bg-[#22262a] bg-[repeating-linear-gradient(90deg,#2c3135_0_3px,#22262a_3px_8px)]" />
          {[...DRAWERS, "Caisse"].map((name, i) => {
            const out = open === i;
            const inside = KEYS.filter((key) => TOOLS[key].drawer === i);
            return (
              <div key={name} className="mb-2">
                <button type="button" aria-expanded={i < 3 ? out : undefined} onClick={() => (i < 3 ? (setOpen(out ? -1 : i), setLocked(false)) : setLocked(true))} className={join(RING, "group relative z-10 block w-full cursor-pointer rounded-[7px] bg-[linear-gradient(180deg,#d73535,#b51b1b)] px-4 pt-3 pb-3 text-start outline-offset-[-4px]! outline-[#fff]! shadow-[inset_0_1px_0_#f07a7a,0_2px_0_#7d0f0f]")}>
                  <span className="flex min-h-7 items-center justify-between"><span className="rounded-[3px] bg-[#f5f1e4] px-2.5 py-0.5 text-[1.0625rem] font-semibold text-[#1b1d1f]">{name}</span><span className="text-[0.9375rem]">{i === 3 ? (locked ? "réservé à la direction" : "fermé à clé") : `${inside.filter((key) => !placed.includes(key)).length} sur ${inside.length}`}</span></span>
                  <span aria-hidden className="mt-2.5 block h-3.5 rounded-[3px] bg-[linear-gradient(180deg,#f3f4f5,#9aa1a6_55%,#646b70)] shadow-[0_3px_3px_rgb(60_5_5/0.6)] transition-[translate] duration-200 group-hover:translate-y-px" />
                </button>
                <div className={join("grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.2,0.9,0.2,1)] motion-reduce:transition-none", out ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className={join("overflow-hidden", !out && "invisible")}>
                    <ul className="-mt-1 grid grid-cols-2 gap-x-3 gap-y-2 rounded-b-[7px] bg-[#26292c] bg-[radial-gradient(#32373b_1px,transparent_1.5px)] bg-size-[7px_7px] p-3.5 pt-5 shadow-[inset_0_16px_16px_-10px_#000]">
                      {inside.map((key) => {
                        const gone = placed.includes(key);
                        return (
                          <li key={key}>
                            <button
                              type="button"
                              data-tool={key}
                              aria-pressed={gone}
                              onPointerDown={(event) => { grip.current = { x: event.clientX, y: event.clientY, moved: false }; if (event.pointerType !== "touch") event.currentTarget.setPointerCapture(event.pointerId); }}
                              onPointerMove={(event) => drag(event, key)}
                              onPointerUp={(event) => drop(event, key)}
                              onPointerCancel={() => setHeld(null)}
                              onClick={() => { if (!grip.current?.moved) (gone ? stow : place)(key); grip.current = null; }}
                              className={join(RING, "group block w-full cursor-grab rounded-[8px] text-center outline-[#fff]! active:cursor-grabbing")}
                            >
                              {/* Mousse à deux couleurs : le fond jaune dit ce qui manque. */}
                              <span className="block rounded-[8px] bg-[#f2c230] p-1 shadow-[inset_0_5px_6px_rgb(60_40_0/0.75),0_1px_0_#444a4f]">
                                <svg viewBox="0 0 88 52" aria-hidden className={join("w-full rounded-[6px] bg-[#f5f5f5] fill-[#1b1d1f] text-[#1b1d1f] shadow-[0_3px_4px_rgb(0_0_0/0.5)] transition-[opacity,translate] duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none", (gone || held?.key === key) && "opacity-0")}>{SHAPES[key]}</svg>
                              </span>
                              <span className="mt-1 block text-[0.9375rem]">{TOOLS[key].name}{gone && <span className="sr-only">, sur l’écran</span>}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {["left-7", "right-7"].map((side) => <svg key={side} viewBox="0 0 40 40" aria-hidden className={join("absolute bottom-0 w-10", side)}><path d="M10 0h20l-3 16H13z" fill="#646b70" /><circle cx="20" cy="24" r="14" fill="#1b1d1f" /><circle cx="20" cy="24" r="5" fill="#9aa1a6" /></svg>)}
      </div>

      <div id="demo" ref={screen} className={join(cell, "scroll-mt-6 border-2 border-(--ink) bg-[#fff] bg-[radial-gradient(#d5d8da_1px,transparent_1.5px)] bg-size-[14px_14px] lg:col-span-8", !!held && "outline-3 outline-offset-2 outline-(--tint)")}>
        <p className="flex items-center justify-between gap-4 rounded-t-[8px] bg-(--ink) px-4 py-2.5 text-[#fff]"><b className="text-[1.125rem] font-semibold">Commandes du jour</b><span aria-live="polite" className="tabular-nums">{shown.length} sur {orders.length}</span></p>
        <div className="grid gap-3 p-3 sm:p-4">
          <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {placed.length === 0 && <p className="col-span-full flex min-h-16 items-center justify-center rounded-(--press) border-2 border-dashed border-(--line) bg-[#fffc] px-4 text-center text-[1.0625rem] text-(--soft)">Sortez un outil du tiroir&nbsp;: d’un clic, ou en le tirant jusqu’ici.</p>}
            {placed.map((key) => socket(key, pieces[key], key === "cities" ? "xl:col-span-2" : undefined))}
          </div>
          <div tabIndex={0} role="region" aria-label="Les commandes" className={join(RING, "h-60 overflow-auto rounded-(--press) border border-(--line) bg-[#fff] [scrollbar-width:thin]")}>
            {/* Au téléphone, trois colonnes suffisent : la commande, sa somme, son état. */}
            <table className="w-full text-start text-[1rem] sm:min-w-[30rem]">
              <thead className="sticky top-0 bg-(--card)"><tr>{["N°", "Client", "Ville", "Montant", "État"].map((head) => <th key={head} scope="col" className={join("px-3 py-2 text-start font-semibold", head === "Montant" && "text-end", (head === "N°" || head === "Ville") && "max-sm:hidden")}>{head}</th>)}</tr></thead>
              <tbody>{shown.map((one) => <tr key={one.id} className="border-t border-(--line)"><td className="px-3 py-2 tabular-nums max-sm:hidden">{one.id}</td><td className="px-3 py-2 font-semibold">{one.who}</td><td className="px-3 py-2 max-sm:hidden">{one.city}</td><td className="px-3 py-2 text-end tabular-nums">{euros(one.sum)}</td><td className="px-3 py-2">{one.state}</td></tr>)}</tbody>
            </table>
            {shown.length === 0 && <p className="p-6 text-center text-(--soft)">Aucune commande ne passe ce filtre. Baissez le montant, ou rangez un outil.</p>}
          </div>
        </div>
      </div>

      <pre tabIndex={0} role="region" aria-label="La requête, telle qu’elle part à la base" className={join(RING, CODE, cell, "overflow-x-auto bg-(--ink) p-5 text-[0.9375rem] leading-relaxed text-[#eceeef] [scrollbar-width:thin] max-sm:whitespace-pre-wrap lg:col-span-5")}>
        {"select id, client, ville, montant, etat\nfrom commandes where true"}
        {wired.filter((key) => TOOLS[key].clause).map((key) => <span key={key} className="block text-[#ffc9c2] transition-[opacity] duration-500 starting:opacity-0">{`  ${TOOLS[key].clause.replace(/:\w+/, () => bound[key])}`}</span>)}
        {has("ship") && <span className="mt-3 block text-[#ffc9c2]">{"update commandes set etat = 'expédiée'\nwhere id = any(:affichees)\n  and etat = 'prête'"}</span>}
      </pre>
      <div className={join(cell, "flex flex-col justify-between gap-4 bg-(--card) p-5 lg:col-span-3")}>
        <p className="text-[1.0625rem] leading-snug">Une servante, à l’atelier, est le chariot à tiroirs qui suit le mécanicien.</p>
        <Act kind="line" onClick={() => { setOrders(ORDERS); setPlaced([]); setWired([]); setText(""); setOpen(2); }}>Tout ranger</Act>
      </div>
      {held && <svg viewBox="0 0 88 52" aria-hidden style={{ left: held.x, top: held.y }} className="pointer-events-none fixed z-50 w-32 -translate-x-1/2 -translate-y-1/2 -rotate-3 rounded-[6px] bg-[#f5f5f5] fill-[#1b1d1f] text-[#1b1d1f] shadow-[0_18px_24px_-8px_rgb(0_0_0/0.6)]">{SHAPES[held.key]}</svg>}
    </div>
  );
}

const TEAMS = [["shop", "Atelier"], ["desk", "Comptoir"], ["books", "Comptabilité"], ["lead", "Direction"]] as const;
type Team = (typeof TEAMS)[number][0];
/** Les silhouettes peintes au mur : une action par outil, et qui peut la décrocher. */
const WALL: readonly { name: string; act: string; who: readonly Team[]; d: string }[] = [
  { name: "La loupe", act: "Voir une commande", who: ["shop", "desk", "books", "lead"], d: "M50 8a34 34 0 100 68 34 34 0 000-68zm0 12a22 22 0 110 44 22 22 0 010-44zM42 78h16v50a8 8 0 01-16 0z" },
  { name: "La clé plate", act: "Changer une adresse", who: ["shop", "desk", "lead"], d: "M36 6c-15 6-22 23-13 38 4 7 10 11 16 12v68a11 11 0 0022 0V56c6-1 12-5 16-12 9-15 2-32-13-38v27l-14 8-14-8z" },
  { name: "Le marteau", act: "Annuler une commande", who: ["desk", "lead"], d: "M10 14h46c12 0 25 5 34 18l-7 6c-6-6-12-8-20-8v4h-4v92a9 9 0 01-18 0V34H10z" },
  { name: "Le tournevis", act: "Corriger un montant", who: ["books", "lead"], d: "M38 6h24a5 5 0 015 5v40a11 11 0 01-11 11v7h-3v46l5 18H42l5-18V69h-3v-7a11 11 0 01-11-11V11a5 5 0 015-5z" },
  { name: "La pince", act: "Rembourser", who: ["books", "lead"], d: "M50 6c-13 6-18 21-13 34l7 10c-15 17-24 47-22 84h12c1-32 7-55 16-70 9 15 15 38 16 70h12c2-37-7-67-22-84l7-10c5-13 0-28-13-34zm-4 13h8v20h-8z" },
  { name: "La scie", act: "Effacer un client", who: ["lead"], d: "M30 6h38a10 10 0 0110 10v24a10 10 0 01-10 10H30a8 8 0 01-8-8V14a8 8 0 018-8zm10 13v18h22V19zM28 54h44l-3 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 1 6H39z" },
];

function Board() {
  const [team, setTeam] = useState<Team>("desk");
  const mine = WALL.filter(({ who }) => who.includes(team)).length;
  return (
    <Part name="extra" tone="card">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <Title className="max-w-[14em]">Chaque outil a sa place peinte au mur</Title>
          <Lead className="mt-5">Au premier regard, on sait ce qui manque et chez qui c’est parti. Les droits fonctionnent pareil&nbsp;: dites qui vous êtes, le mur se garnit.</Lead>
        </div>
        <Choice label="Qui êtes-vous&nbsp;?" options={TEAMS} value={team} onChange={setTeam} />
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-y-8 rounded-(--round) bg-[#cfd2d4] bg-[radial-gradient(circle,#8d9499_2.5px,transparent_3px)] bg-size-[26px_26px] px-3 py-9 sm:grid-cols-3 lg:grid-cols-6">
        {WALL.map(({ name, act, who, d }) => {
          const here = who.includes(team);
          return (
            <li key={name} className="flex flex-col items-center px-2 text-center">
              <svg viewBox="0 0 100 140" aria-hidden className="h-44 w-auto overflow-visible">
                <path d={d} fillRule="evenodd" fill="#b51b1b" stroke="#b51b1b" strokeWidth="9" strokeLinejoin="round" />
                <path d={d} fillRule="evenodd" className={join("fill-[#22262a] transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none", here ? "opacity-100" : "-translate-y-6 opacity-0")} />
                <circle cx="50" cy="2" r="3" fill="#9aa1a6" />
              </svg>
              <p className="mt-4 rounded-[4px] bg-(--card) px-2.5 py-1.5 leading-tight"><b className="font-semibold">{act}</b><br /><span className="text-[0.9375rem] text-(--soft)">{here ? `${name}, à portée` : who.length > 1 ? "chez les autres" : "à la direction"}</span></p>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-5 text-[1.0625rem]">{mine} outils sur {WALL.length} pour cette équipe. <span className="text-(--soft)">Le serveur vérifie à chaque geste, pas seulement à l’affichage.</span></p>
    </Part>
  );
}

export function ServantePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--tint)"><path d="M3 2h18v5H3zM3 8.5h18v5H3zM3 15h18v4H3z" /><path d="M8 4h8v1.3H8zM8 10.5h8v1.3H8zM8 16.5h8v1.3H8z" className="fill-(--paper)" /><circle cx="7" cy="21.5" r="1.8" className="fill-(--ink)" /><circle cx="17" cy="21.5" r="1.8" className="fill-(--ink)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Servante" mark={mark} links={[["L’établi", "#demo"], ["Une après-midi", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un tiroir", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-5 pb-(--air) sm:px-8 lg:px-12">
          <Bench>
            <h1 className="text-[clamp(3rem,5.9vw,5.5rem)] leading-[0.92] font-(--title-weight) tracking-[-0.035em]">L’outil qui vous manque est dans le troisième tiroir</h1>
            <Lead className="mt-5">Servante range des morceaux d’écran comme un atelier range ses clés. Vous en sortez un, vous le reliez à votre base, et l’équipe s’en sert l’après-midi même.</Lead>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir un tiroir</Go><Go kind="bare" href="#fonctions">Comment se passe l’après-midi</Go></p>
          </Bench>
        </section>
        <Board />
        <Steps
          title="Une après-midi, quatre gestes"
          items={[
            { title: "Brancher la base", text: "Celle que vous avez déjà. Servante lit ses tables et garde le mot de passe pour elle." },
            { title: "Sortir les outils", text: "Une table, deux filtres, un bouton. Ce qui n’est pas relié se voit\u00a0: le cadre reste en pointillés." },
            { title: "Dire qui s’en sert", text: "Par équipe, geste par geste. Une action qui coûte peut demander un second accord." },
            { title: "Reprendre un écran", text: "Chaque version reste au tiroir. Si la nouvelle gêne le comptoir, l’ancienne revient en un clic." },
          ]}
        />
        <ProofStories
          tone="tint"
          title="Des écrans que personne ne vendait"
          stories={[
            { who: "Pièces du Rhône", before: "Le stock était dans un tableur, et le tableur chez Patricia.", after: "Le comptoir voit le stock. Patricia prend des vacances." },
            { who: "Clinique du Parc", before: "Changer un rendez-vous demandait trois logiciels ouverts.", after: "Un écran, deux boutons, écrit par la personne de l’accueil." },
            { who: "Coopérative Lagune", before: "Un développeur passait ses vendredis à corriger des adresses.", after: "L’équipe les corrige elle-même. Le vendredi, il développe." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons et ces personnes sont imaginaires."
        />
        <PlanLines
          title="Au nombre de mains, pas d’écrans"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Boîte à outils", text: "Cinq personnes, autant d’écrans que vous voulez, une base reliée.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Servante", text: "Toutes vos bases, les droits par geste, l’historique de qui a fait quoi.", prices: ["9\u00a0€ par personne", "90\u00a0€ par personne"] },
            { name: "Atelier", text: "Installée chez vous, avec la connexion de l’entreprise et les accords à deux.", prices: ["24\u00a0€ par personne", "240\u00a0€ par personne"] },
          ]}
          act="Ouvrir un tiroir"
          note="Une personne qui ne fait que regarder ne paie pas."
        />
        <FaqStack
          tone="card"
          title="Avant de poser la première pièce"
          items={[
            ["Faut-il savoir coder\u00a0?", "Pour poser une table et deux filtres, non. Pour une règle à vous, on écrit une ligne de SQL ou de JavaScript à l’endroit où elle sert."],
            ["Nos données passent-elles par chez vous\u00a0?", "Les requêtes, oui, chiffrées, sans être gardées. Avec l’offre Atelier, rien ne sort de votre réseau."],
            ["Et si quelqu’un efface tout\u00a0?", "Il faut d’abord en avoir le droit. Chaque écriture est notée avec son auteur, et peut être rejouée à l’envers."],
            ["Peut-on reprendre nos écrans ailleurs\u00a0?", "Oui. Un écran s’exporte en code React lisible, avec ses requêtes à côté."],
          ]}
        />
        <EndBand title="Il reste de la place dans le tiroir" lead="Branchez une base d’essai&nbsp;: la première table est à l’écran avant que le café soit passé." act={["Ouvrir un tiroir", "#haut"]} second={["Revoir l’établi", "#demo"]} />
      </main>
      <FootColumns name="Servante" mark={mark} line="Des écrans pour l’équipe, rangés comme il faut." links={[["L’établi", "#demo"], ["Une après-midi", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Servante, ses clients et ses tarifs sont imaginaires, comme les seize commandes de l’établi. Le filtre, le total et l’expédition agissent vraiment sur elles, dans cette page seulement." />
    </div>
  );
}
