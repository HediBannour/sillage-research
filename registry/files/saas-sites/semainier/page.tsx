"use client";

import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#fff0f4",
  card: "#ffffff",
  ink: "#4a0f2b",
  soft: "#86415f",
  line: "#f3c3d4",
  tint: "#d11f6a",
  onTint: "#ffffff",
  display: "'Gabarito Variable', 'Trebuchet MS', sans-serif",
  text: "'Gabarito Variable', 'Trebuchet MS', sans-serif",
  round: 24,
  press: 999,
  weight: 700,
  track: -0.035,
  lead: 1,
  size: 4.25,
};
const LINKS: readonly Way[] = [["La commode", "#demo"], ["Les tiroirs", "#fonctions"], ["Le mot", "#mot"], ["Tarifs", "#tarifs"]];

const DAYS = [
  ["Lundi", "#ffa3c2"],
  ["Mardi", "#ffb48c"],
  ["Mercredi", "#ffd467"],
  ["Jeudi", "#bfe28c"],
  ["Vendredi", "#93dacb"],
  ["Samedi", "#a6c9ff"],
  ["Dimanche", "#cdb6ff"],
] as const;
/** Ce que contient un jour, en heures. Le reste est du café. */
const ROOM = 6;
interface Linen {
  id: string;
  hours: number;
  /** Le tiroir de départ ; -1, sur la pile. */
  from: number;
}
const LINENS: readonly Linen[] = ([
  ["Atelier", 3, -1], ["Devis du toit", 2, -1], ["Compta", 2, -1], ["Le piano", 1.5, -1], ["Piscine", 1.5, -1], ["Papi", 1, -1], ["Livre", 1, -1],
  ["Réunion", 2, 0], ["Recrutement", 3, 1], ["Les enfants", 4, 2], ["Client à Nantes", 5, 3], ["Équipe", 1.5, 4], ["Marché", 1.5, 5], ["Ne rien faire", 4.5, 6],
] as const).map(([id, hours, from]) => ({ id, hours, from }));
const spell = (hours: number) => (hours < 1 ? `${hours * 60}\u00a0min` : `${Math.floor(hours)}\u00a0h${hours % 1 ? `\u00a0${(hours % 1) * 60}` : ""}`);
/** Un tissu par tâche : rayures, pois, carreaux, toile unie. */
const CLOTHS = [
  "repeating-linear-gradient(90deg,#ffd9e6 0 5px,#fff 5px 13px)",
  "radial-gradient(#ffc9a8 2.2px,transparent 2.6px) 0 0/11px 11px,#fff",
  "repeating-linear-gradient(90deg,rgb(255 212 103/.45) 0 7px,transparent 7px 14px),repeating-linear-gradient(0deg,rgb(255 212 103/.45) 0 7px,transparent 7px 14px),#fff",
  "#fff",
  "repeating-linear-gradient(135deg,#d5ecff 0 4px,#fff 4px 11px)",
  "radial-gradient(#cdb6ff 1.8px,transparent 2.2px) 0 0/9px 9px,#fff",
];

const PETALS = [0, 72, 144, 216, 288];
/** Une fleur s'ouvre par jour bien rempli. Elle se referme quand le tiroir déborde. */
function Bouquet({ open, className }: { open: readonly boolean[]; className?: string }) {
  return (
    <svg viewBox="0 0 200 170" aria-hidden className={join("overflow-visible", className)}>
      {DAYS.map(([day, tone], i) => {
        const [x, y] = [100 + (i - 3) * 25, 40 - Math.abs(3 - i) * -9 - (i % 2) * 22];
        return (
          <g key={day}>
            <path d={`M100 132C${100 + (x - 100) * 0.3} 96 ${x} 92 ${x} ${y}`} className="fill-none stroke-[#5f9e4a] stroke-[3.5] [stroke-linecap:round]" />
            <g style={{ transformOrigin: `${x}px ${y}px` }} className={join("transition-[scale,rotate] duration-700 ease-[cubic-bezier(0.2,1.5,0.4,1)] motion-reduce:transition-none", open[i] ? "scale-100" : "scale-[0.28] rotate-90")}>
              {PETALS.map((turn) => <ellipse key={turn} cx={x} cy={y - 10} rx="7.5" ry="10.5" fill={tone} stroke="#4a0f2b" strokeOpacity="0.25" transform={`rotate(${turn} ${x} ${y})`} />)}
              <circle cx={x} cy={y} r="5.5" fill="#4a0f2b" />
            </g>
          </g>
        );
      })}
      <path d="M72 122h56c-6 12-4 20 2 30 4 8-2 18-12 18H82c-10 0-16-10-12-18 6-10 8-18 2-30z" fill="#fff" stroke="#f3c3d4" strokeWidth="2" />
      <path d="M69 150c10-6 18 6 31 0s20 6 31 0" className="fill-none stroke-(--tint) stroke-[3]" />
    </svg>
  );
}

function Commode() {
  const stage = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLElement | null)[]>([]);
  const before = useRef<Map<string, DOMRect> | null>(null);
  const grip = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const typed = useRef("");
  const [place, setPlace] = useState<Record<string, number>>(() => Object.fromEntries(LINENS.map(({ id, from }) => [id, from])));
  const [held, setHeld] = useState<string | null>(null);
  const [pull, setPull] = useState<{ id: string; x: number; y: number } | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [said, setSaid] = useState("");

  const loads = (map: Record<string, number>) => DAYS.map((_, day) => LINENS.reduce((sum, { id, hours }) => sum + (map[id] === day ? hours : 0), 0));
  const load = loads(place);
  const pile = LINENS.filter(({ id }) => place[id] === -1);
  const linens = () => [...(stage.current?.querySelectorAll<HTMLElement>("[data-linen]") ?? [])];
  // Un linge qui change de tiroir part d'où il était : on mesure avant, on anime après.
  const settle = (next: Record<string, number>) => {
    before.current = new Map(linens().map((el) => [el.dataset.linen ?? "", el.getBoundingClientRect()]));
    setPlace(next);
  };
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    // Le linge change de tiroir, donc d'élément : au clavier, on lui rend la main.
    if (typed.current) linens().find((el) => el.dataset.linen === typed.current)?.focus({ preventScroll: true });
    typed.current = "";
    if (!old || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    linens().forEach((el) => {
      const from = old.get(el.dataset.linen ?? "");
      const to = el.getBoundingClientRect();
      if (from && Math.hypot(from.x - to.x, from.y - to.y) > 1) el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) rotate(3deg)`, zIndex: 40 }, { transform: "none", zIndex: 40 }], { duration: 520, easing: "cubic-bezier(0.25, 1.15, 0.35, 1)" });
    });
  }, [place]);

  const put = (id: string, day: number) => {
    const next = { ...place, [id]: day };
    const total = loads(next)[day] ?? 0;
    settle(next);
    setHeld(null);
    setSaid(day < 0 ? `Retour sur la pile\u00a0: ${id}.` : total > ROOM ? `${DAYS[day]?.[0]} déborde de ${spell(total - ROOM)}.` : `${id}, ${DAYS[day]?.[0].toLowerCase()}. Il y reste ${total === ROOM ? "zéro minute" : spell(ROOM - total)}.`);
  };
  // Le plus gros d'abord, toujours dans le jour le plus léger. Le dimanche n'est pas proposé.
  const tidy = () => {
    let next = place;
    for (const { id } of [...pile].sort((a, b) => b.hours - a.hours)) {
      const now = loads(next);
      const best = [0, 1, 2, 3, 4, 5].reduce((a, b) => ((now[b] ?? 0) < (now[a] ?? 0) ? b : a));
      next = { ...next, [id]: best };
    }
    const full = loads(next);
    const most = full.indexOf(Math.max(...full.slice(0, 6)));
    settle(next);
    setHeld(null);
    setSaid(`Tout est rangé. Le plus plein\u00a0: ${DAYS[most]?.[0].toLowerCase()}, ${spell(full[most] ?? 0)}. Dimanche n’a pas bougé.`);
  };
  const reset = () => {
    settle(Object.fromEntries(LINENS.map(({ id, from }) => [id, from])));
    setSaid("Tout est ressorti.");
  };
  useTour(stage, [[1500, () => put("Devis du toit", 0)], [900, () => put("Compta", 4)], [1000, () => put("Atelier", 3)], [2200, () => put("Atelier", 5)], [1200, () => put("Papi", 6)]], 0.45);

  const down = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { id, x: event.clientX, y: event.clientY, moved: false };
  };
  const move = (event: PointerEvent) => {
    const from = grip.current;
    if (!from?.id) return;
    const [x, y] = [event.clientX - from.x, event.clientY - from.y];
    if (!from.moved && Math.hypot(x, y) < 6) return;
    from.moved = true;
    setPull({ id: from.id, x, y });
    const under = slots.current.findIndex((el) => {
      const box = el?.getBoundingClientRect();
      return !!box && event.clientX > box.left - 24 && event.clientX < box.right + 24 && event.clientY > box.top && event.clientY < box.bottom;
    });
    setOver(under < 0 ? null : under);
  };
  const up = () => {
    const from = grip.current;
    // Rangé ailleurs, le linge est un nouvel élément : le clic qui devait refermer la main n'arrivera pas.
    if (from?.moved && over !== null && over !== place[from.id]) {
      put(from.id, over);
      grip.current = null;
    } else if (from) from.id = "";
    setPull(null);
    setOver(null);
  };
  const choose = (id: string) => {
    // Le clic qui termine un glissement n'est pas un choix.
    const dragged = grip.current?.moved;
    grip.current = null;
    if (!dragged) setHeld(held === id ? null : id);
  };
  const keys = (event: KeyboardEvent, id: string) => {
    // La touche, pas le signe : sur un clavier français, « 1 » s'écrit « & ».
    const day = event.key === "Backspace" ? "0" : /^(?:Digit|Numpad)([1-7])$/.exec(event.code)?.[1];
    if (!day || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    typed.current = id;
    put(id, Number(day) - 1);
  };

  const linen = ({ id, hours }: Linen) => {
    const dragged = pull?.id === id;
    return (
      <button
        key={id}
        type="button"
        data-linen={id}
        aria-pressed={held === id}
        aria-label={`${id}, ${spell(hours)}. Touches 1 à 7 pour choisir le jour.`}
        onPointerDown={(e) => down(e, id)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => choose(id)}
        onKeyDown={(e) => keys(e, id)}
        style={{ width: `calc(var(--h) * ${hours})`, background: CLOTHS[id.length % CLOTHS.length], translate: dragged ? `${pull.x}px ${pull.y}px` : undefined }}
        className={join(RING, "relative flex h-12 shrink-0 cursor-grab touch-none flex-col items-start overflow-hidden rounded-[11px] border-2 px-1.5 pt-0.5 text-start leading-[1.05] select-none max-sm:px-0.5 focus-visible:z-20", dragged ? "z-50 scale-105 -rotate-2 cursor-grabbing border-(--ink) shadow-[0_18px_24px_-12px_rgb(74_15_43/0.55)]" : held === id ? "z-20 -translate-y-1 border-(--ink) shadow-[0_10px_16px_-8px_rgb(74_15_43/0.5)]" : "border-[#4a0f2b]/20 hover:border-(--ink)")}
      >
        <span className="block w-fit max-w-full truncate rounded-[5px] bg-[#fff]/85 px-0.5 text-[0.9375rem] leading-[1.25] font-semibold text-[#4a0f2b] max-sm:px-0 max-sm:text-[0.75rem]">{id}</span>
        <span className="block w-fit rounded-[5px] bg-[#fff]/85 px-0.5 text-[0.8125rem] whitespace-nowrap text-[#4a0f2b] max-sm:text-[0.75rem]">{spell(hours)}</span>
      </button>
    );
  };

  return (
    <div ref={stage} id="demo" data-part="demo" className="@container scroll-mt-24">
      {/* Une heure de linge, en largeur. À droite, le meuble laisse la place de ce qui déborde. */}
      <div className="grid items-center gap-x-16 gap-y-10 [--h:min(4.75rem,14.4cqw)] lg:grid-cols-[1fr_auto] lg:[--h:min(4.75rem,6.2cqw)]">
        <div>
          <h1 className="text-[clamp(3.25rem,14.6vw,6rem)] leading-[0.88] font-[800] tracking-[-0.05em] lg:text-[min(7.3vw,6.7rem)]">Une semaine <br />a sept tiroirs</h1>
          <p className="mt-6 max-w-[25em] text-[1.25rem] leading-snug">Pliez une tâche, glissez-la dans son jour. Quand un tiroir ne ferme plus, vous l’apprenez le lundi matin. Pas le jeudi soir.</p>
          <div className="mt-8 min-h-[9.6rem] border-t-2 border-(--ink) pt-4">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-[1.0625rem]"><b className="font-semibold">{pile.length ? `À ranger, ${spell(pile.reduce((sum, { hours }) => sum + hours, 0))}` : "La pile est vide"}</b><span className="text-(--soft)">{held ? `${held}\u00a0: dans quel tiroir\u00a0?` : "Glissez, ou touchez puis choisissez"}</span></p>
            <div className="mt-3 flex flex-wrap gap-1.5">{pile.map(linen)}</div>
          </div>
          <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {pile.length ? <Act onClick={tidy}>Ranger pour moi</Act> : <Go href="#debut">Ouvrir ma commode</Go>}
            <Act kind="bare" onClick={reset} className="decoration-(--soft)/50!">Tout ressortir</Act>
          </p>
          <p aria-live="polite" className="mt-3 min-h-6 text-[1.0625rem] font-semibold">{said}</p>
        </div>
        <div className="relative mt-22 w-[calc(var(--h)*6+1.75rem)] sm:mt-16 max-lg:mx-auto lg:me-[10cqw] lg:mt-24">
          <Bouquet open={load.map((hours) => hours > 0 && hours <= ROOM)} className="absolute right-6 bottom-[calc(100%-0.4rem)] w-40" />
          <div className="relative rounded-t-[22px] rounded-b-[14px] bg-(--tint) p-3.5 pt-5 shadow-[0_40px_60px_-34px_rgb(209_31_106/0.75),inset_0_3px_0_rgb(255_255_255/0.35)]">
            {DAYS.map(([day, tone], i) => {
              const hours = load[i] ?? 0;
              const spills = hours > ROOM;
              const shut = hours === 0 && over !== i;
              return (
                <div key={day} ref={(el) => { slots.current[i] = el; }} className={join("relative mb-1.5 h-[5.4rem] rounded-[12px] bg-[#7d0f3e] shadow-[inset_0_10px_14px_-6px_rgb(40_0_20/0.7)] transition-shadow last:mb-0", over === i && "outline-3 outline-[#fff]")}>
                  <div className="absolute inset-x-0 top-1 flex">{LINENS.filter(({ id }) => place[id] === i).map(linen)}</div>
                  <button
                    type="button"
                    onClick={() => (held ? put(held, i) : setSaid("Prenez d’abord une tâche, puis choisissez son tiroir."))}
                    aria-label={`${day}, ${spell(hours)} sur ${ROOM}. ${held ? `Y ranger ${held}` : ""}`}
                    style={{ background: `linear-gradient(rgb(255 255 255 / 0.28), transparent 45%), ${tone}` }}
                    className={join(RING, "absolute inset-x-0 bottom-0 z-10 flex cursor-pointer items-center justify-between gap-3 rounded-[12px] px-4 text-[1.125rem] text-[#4a0f2b] shadow-[0_-3px_8px_rgb(40_0_20/0.3),inset_0_-4px_0_rgb(74_15_43/0.13)] transition-[height,rotate] duration-300 focus-visible:z-20 motion-reduce:transition-none", shut ? "h-full" : "h-11", spills && "rotate-[-1.6deg]")}
                  >
                    <b className="w-24 text-start font-[700]">{day}</b>
                    <span aria-hidden className="h-2.5 w-14 rounded-full bg-[#fff2c9] shadow-[0_3px_0_rgb(74_15_43/0.35)]" />
                    <span className={join("w-24 text-end text-[1rem] tabular-nums", spills && "w-auto rounded-full bg-[#4a0f2b] px-3 py-0.5 text-[0.9375rem] font-semibold whitespace-nowrap text-[#fff]")}>{spills ? `Déborde de ${spell(hours - ROOM)}` : hours ? `${spell(hours)}` : "Vide"}</span>
                  </button>
                </div>
              );
            })}
          </div>
          <svg viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 top-full h-8 w-full fill-[#a01351]"><path d="M26 0h44L56 34H42zM330 0h44l-16 34h-14z" /></svg>
        </div>
      </div>
    </div>
  );
}

// --- Le mot ----------------------------------------------------------------
type Pose = readonly [x: number, y: number, w: number, h: number, turn: number, round: number, hollow: boolean];
interface Sense {
  name: string;
  text: string;
  pose: (i: number) => Pose;
}
/** Sept formes, toujours les mêmes, posées autrement pour chaque sens du mot. En pour cent du cadre. */
const SENSES: readonly Sense[] = [
  { name: "Le meuble", text: "Une commode haute et étroite. Sept tiroirs, un par jour, pour le linge de la semaine.", pose: (i) => [50, 15 + i * 11.7, 52, 10.4, 0, 10, false] },
  { name: "Les bracelets", text: "Sept anneaux fins portés ensemble. On les entend arriver avant la personne.", pose: (i) => [32 + i * 6, 44 + i * 2.4, 34, 50, -14, 200, true] },
  { name: "Les rasoirs", text: "Un étui de sept lames, une par matin. Chacune avait six jours pour se reposer.", pose: (i) => [50, 56, 74, 5.6, (i - 3) * 13, 12, false] },
  { name: "L’agenda", text: "Le grand bloc posé sur le bureau, une colonne par jour. Et toujours une tasse dessus.", pose: (i) => [14.5 + i * 11.8, 50, 10.8, 66, 0, 6, false] },
  { name: "Le comédien", text: "Au Français, le sociétaire qui veille une semaine sur la maison. Puis c’est au suivant.", pose: (i) => (i === 0 ? [50, 50, 34, 45, 0, 200, false] : [50 + Math.cos(i * 1.047) * 34, 50 + Math.sin(i * 1.047) * 38, 10.5, 14, 0, 200, false]) },
];
function Word() {
  const [at, setAt] = useState(0);
  const sense = SENSES[at] ?? SENSES[0];
  return (
    <section id="mot" data-part="extra" className="scroll-mt-8 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div aria-hidden className="relative aspect-[4/3] w-full overflow-hidden rounded-(--round) bg-(--paper)">
          {DAYS.map(([day, tone], i) => {
            const [x, y, w, h, turn, round, hollow] = sense?.pose(i) ?? [50, 50, 10, 10, 0, 0, false];
            return <span key={day} style={{ left: `${x - w / 2}%`, top: `${y - h / 2}%`, width: `${w}%`, height: `${h}%`, rotate: `${turn}deg`, borderRadius: round, borderColor: tone, background: hollow ? "transparent" : tone, transitionDelay: `${i * 35}ms` }} className="absolute border-[clamp(6px,1.1vw,13px)] transition-all duration-700 ease-[cubic-bezier(0.3,1.2,0.35,1)] motion-reduce:transition-none" />;
          })}
        </div>
        <div>
          <Title>Le même mot, toujours sept fois</Title>
          <Lead className="mt-5">Un semainier, c’est tout ce qui se compte par semaine. Nous n’avons pas eu à chercher le nom longtemps.</Lead>
          <ul className="mt-8 border-t border-(--line)">
            {SENSES.map(({ name, text }, i) => (
              <li key={name} className="border-b border-(--line)">
                <button type="button" aria-expanded={i === at} onClick={() => setAt(i)} className={join(RING, "flex min-h-13 w-full cursor-pointer items-center rounded-[8px] text-start text-[1.25rem] font-semibold", i !== at && "text-(--soft) hover:text-(--ink)")}>{name}</button>
                {i === at && <p className="max-w-[34em] pb-4 text-[1.0625rem] leading-relaxed text-(--soft)">{text}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Une rangée de linge, pour les cases des tiroirs : largeurs en heures, limite à six. */
const Shelf = ({ row, late }: { row: readonly (readonly [string, number])[]; late?: boolean }) => (
  <div aria-hidden className="relative h-20 rounded-[14px] bg-[#7d0f3e]">
    <div className="absolute top-2 left-0 flex w-full">
      {row.map(([name, hours], i) => <span key={name} style={{ width: `${(hours / 7.2) * 100}%`, background: CLOTHS[i] }} className={join("flex h-14 shrink-0 items-center overflow-hidden rounded-[11px] border-2 px-2 text-[0.9375rem] max-sm:px-1 font-semibold text-[#4a0f2b]", late && i === row.length - 1 ? "border-dashed border-(--ink)" : "border-[#4a0f2b]/20")}><span className="rounded-[4px] bg-[#fff]/85 px-1 whitespace-nowrap">{name}</span></span>)}
    </div>
    <span className="absolute inset-x-0 bottom-0 h-7 rounded-[12px] bg-[#ffa3c2] shadow-[inset_0_-4px_0_rgb(74_15_43/0.13)]" />
  </div>
);

export function SemainierPage() {
  const sign = (
    <svg viewBox="0 0 28 28" aria-hidden className="size-7">
      {DAYS.map(([day, tone], i) => <rect key={day} x="4" y={2 + i * 3.45} width="20" height="2.7" rx="1" fill={i % 2 ? tone : "var(--tint)"} />)}
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Semainier" mark={sign} links={LINKS} act={["Ouvrir", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 pt-10 pb-24 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)"><Commode /></div>
        </section>
        <Bento
          title="Ce qu’il y a dans les tiroirs"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Le trop-plein se voit d’avance", text: "Une heure prend toujours la même place. Si le linge dépasse, ce n’est pas une question d’organisation. Il y en a trop.", figure: <Shelf late row={[["Devis", 2], ["Appel", 1.5], ["Compta", 2.5], ["Tri", 1.2]]} /> },
            { title: "Dimanche ferme à clé", text: "Vous choisissez le tiroir où rien n’entre. Même poussé par un collègue.", figure: <svg viewBox="0 0 200 80" aria-hidden className="w-full"><rect width="200" height="80" rx="14" fill="#cdb6ff" /><rect x="74" y="14" width="52" height="52" rx="26" fill="#fff2c9" /><path d="M100 30a7 7 0 014 12.8l3 13H93l3-13A7 7 0 01100 30z" fill="#4a0f2b" /></svg> },
            { title: "Ce qui revient se replie seul", text: "La piscine du mardi se range chaque mardi. Vous n’avez qu’à nager.", figure: <div aria-hidden className="flex gap-1.5">{[0, 1, 2, 3].map((n) => <span key={n} style={{ background: CLOTHS[4] }} className="h-16 flex-1 rounded-[11px] border-2 border-[#4a0f2b]/20" />)}</div> },
            { title: "Vos rendez-vous sont déjà pliés", text: "Semainier lit votre agenda et range d’abord ce qui ne bouge pas. Vous ne voyez que la place qui reste.", figure: <Shelf row={[["Kiné", 1.4], ["Notaire", 2.4]]} /> },
          ]}
        />
        <Word />
        {/* Sur le rose, le texte second du kit manque de contraste : il prend la couleur du texte. */}
        <div className="contents [&_p]:text-(--ink)"><ProofNames tone="tint" say="Leurs semaines ferment" names={["Crèche Les Lutins", "Cirque Zéphirin", "Studio Pampille", "Garage Ferran", "Les Quintard, à cinq"]} note="Maisons d’exemple&nbsp;: elles n’existent pas, leurs mardis non plus." /></div>
        <FaqStack
          title="Au fond du tiroir"
          items={[
            ["Pourquoi six heures par jour\u00a0?", "Parce qu’une journée de huit heures n’en contient pas huit. Vous pouvez changer le chiffre. Attendez d’abord un mois."],
            ["Et si tout déborde\u00a0?", "Semainier ne pousse pas les murs. Il vous montre ce qui dépasse, et vous demande quoi retirer. C’est la seule question difficile."],
            ["Puis-je poser une tâche sans jour\u00a0?", "Oui, elle reste sur la pile. Après trois semaines, il vous demande si vous y tenez vraiment."],
            ["Ça marche au clavier\u00a0?", "Entièrement. Choisissez une tâche, puis tapez un chiffre de 1 à 7. Lundi, c’est 1."],
          ]}
        />
        <PlanVersus
          tone="card"
          title="Une semaine, ou toutes"
          sides={["Le tiroir, 0\u00a0€", "La commode, 5\u00a0€ par mois"]}
          rows={[
            ["Ce que vous voyez", "La semaine en cours", "Toutes, passées et à venir"],
            ["Les tâches", "Sans limite", "Sans limite, et celles qui reviennent"],
            ["Votre agenda", "Un seul", "Celui du travail et celui de la maison"],
            ["À plusieurs", "Pour vous", "Jusqu’à six personnes, une commode chacune"],
          ]}
          foot={<p className="mt-8 flex flex-wrap gap-x-6 gap-y-3"><Go href="#debut">Prendre la commode</Go><Go kind="bare" href="#debut">Commencer par un tiroir</Go></p>}
        />
        <EndPoster tone="tint" title="Lundi est encore vide" act={["Y glisser quelque chose", "#demo"]} art={<Bouquet open={DAYS.map(() => true)} className="absolute right-0 bottom-0 w-48 max-md:hidden lg:w-64" />} />
      </main>
      <FootGiant name="Semainier" letter={0.465} links={LINKS} note="Page de démonstration. Semainier, ses clients et ses tarifs sont imaginaires. La commode du haut compte vraiment les heures et répartit vraiment la pile. Les cinq sens du mot sont dans les dictionnaires." />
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

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
function Crest({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const turn = (seed >> 4) % 4;
  const shapes = [
    <path key="a" d="M4 20V4h8a8 8 0 010 16z" />,
    <path key="b" d="M12 3l9 9-9 9-9-9zM12 8.5L8.5 12l3.5 3.5 3.5-3.5z" fillRule="evenodd" />,
    <path key="c" d="M3 12a9 9 0 0118 0zM7 14h10v3H7zM9 18.5h6V21H9z" />,
    <path key="d" d="M3 3h8v8H3zM13 13h8v8h-8zM21 3v8a8 8 0 01-8-8zM3 21v-8a8 8 0 018 8z" />,
    <path key="e" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10z" fillRule="evenodd" />,
    <path key="f" d="M3 6h18v3H3zM6 11h12v3H6zM9 16h6v3H9z" />,
  ];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.35em] shrink-0 fill-current", className)}>
      <g transform={`rotate(${turn * 90} 12 12)`}>{shapes[seed % shapes.length]}</g>
    </svg>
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

/** Une pastille flottante, au milieu : la page passe dessous. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Principale" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** Des cases de tailles inégales. `spans` : la place de chacune sur six colonnes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
          </li>
        ))}
      </ul>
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
    let finger: globalThis.PointerEvent | null = null;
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
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Une phrase, puis les noms sur une ligne. Chacun a son signe. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
