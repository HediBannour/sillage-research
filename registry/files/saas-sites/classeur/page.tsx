"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#ffffff",
  ink: "#1b1a17",
  soft: "#57554d",
  line: "#1b1a17",
  tint: "#1b1a17",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, serif",
  text: "'Newsreader Variable', Newsreader, serif",
  round: 8,
  press: 8,
  weight: 620,
  track: -0.04,
  lead: 1,
  size: 3.75,
};

const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
type Kind = "heading" | "text" | "task" | "frame" | "progress" | "contents";
interface Block {
  kind: Kind;
  text: string;
  done?: boolean;
}
/** Ce que pose la barre oblique. `alone` : le bloc se remplit seul, en lisant la page. */
const KINDS: readonly { kind: Kind; name: string; hint: string; alone?: boolean }[] = [
  { kind: "heading", name: "Titre", hint: "Souligné en rouge, comme à l’école" },
  { kind: "task", name: "Case à cocher", hint: "Écrivez un jour, elle ira dans la semaine" },
  { kind: "frame", name: "Encadré", hint: "Ce qu’il ne faut pas rater" },
  { kind: "progress", name: "Avancement", hint: "Compte les cases de la page", alone: true },
  { kind: "contents", name: "Sommaire", hint: "Reprend les titres de la page", alone: true },
];
const DIVIDERS: readonly { name: string; color: string; blocks: Block[] }[] = [
  { name: "Voyage", color: "#ffb1c4", blocks: [
    { kind: "heading", text: "Trieste, quatre jours" },
    { kind: "text", text: "Un seul sac chacun. On marche, on goûte, on ne visite pas tout." },
    { kind: "task", text: "Choisir l’hôtel lundi", done: true },
    { kind: "task", text: "Prévenir les voisins jeudi" },
    { kind: "frame", text: "Le café se boit debout, au comptoir." },
  ] },
  { name: "Équipe", color: "#a6d0ff", blocks: [
    { kind: "heading", text: "Réunion du lundi" },
    { kind: "task", text: "Relire le devis mardi" },
    { kind: "task", text: "Appeler l’imprimeur mercredi", done: true },
    { kind: "task", text: "Envoyer le compte rendu vendredi" },
    { kind: "frame", text: "Décidé\u00a0: deux couleurs, pas trois." },
  ] },
  { name: "Atelier", color: "#ffd64f", blocks: [
    { kind: "contents", text: "" },
    { kind: "heading", text: "Refaire l’établi" },
    { kind: "task", text: "Mesurer la pièce lundi", done: true },
    { kind: "task", text: "Commander le hêtre mercredi" },
    { kind: "heading", text: "Une fois sec" },
    { kind: "task", text: "Huiler le plateau dimanche" },
  ] },
  { name: "Recettes", color: "#b4e0a4", blocks: [
    { kind: "heading", text: "Gratin de Jeanne" },
    { kind: "text", text: "Elle ne donne pas les quantités, elle montre avec la main." },
    { kind: "task", text: "Inviter Jeanne vendredi", done: true },
    { kind: "task", text: "Crème et pommes de terre samedi" },
    { kind: "progress", text: "" },
  ] },
];
const bare = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Une copie à grands carreaux : une ligne tous les 32 pixels, trois plus pâles entre deux, et la marge en rouge. */
const SEYES: CSSProperties = {
  backgroundImage: "linear-gradient(90deg,#f0879a 2px,#0000 0),linear-gradient(#aab7ee 1px,#0000 0),linear-gradient(90deg,#c6cff4 1px,#0000 0),linear-gradient(#e6eafb 1px,#0000 0)",
  backgroundSize: "100% 100%,32px 32px,32px 32px,32px 8px",
  backgroundPosition: "var(--marge) 0,0 0,var(--marge) 0,0 0",
  backgroundRepeat: "no-repeat,repeat,repeat,repeat",
};
/** Des feuilles sous la feuille : leurs bords dépassent, au trait. */
const PILE = "border-2 border-(--ink) shadow-[4px_4px_0_-1px_#fff,4px_4px_0_1px_var(--ink),8px_8px_0_-1px_#fff,8px_8px_0_1px_var(--ink)]";

/** Les anneaux. À chaque bloc posé, ils s'ouvrent et se referment. */
const Rings = ({ clack }: { clack: number }) => (
  <div aria-hidden className="pointer-events-none relative z-10 -my-7 flex justify-evenly lg:absolute lg:inset-y-6 lg:start-[46.6%] lg:my-0 lg:w-24 lg:-translate-x-1/2 lg:flex-col lg:items-center">
    <span className="absolute inset-y-0 start-1/2 hidden w-5 -translate-x-1/2 rounded-full border-2 border-(--ink) bg-[#fff] lg:block" />
    {[0, 1, 2, 3].map((i) => (
      <svg key={`${i}-${clack}`} viewBox="0 0 96 64" className="relative w-16 overflow-visible fill-none max-lg:rotate-90 lg:w-24 [stroke-linecap:round]">
        {[12, 84].map((x) => <ellipse key={x} cx={x} cy="50" rx="7" ry="6" className="fill-(--ink)" />)}
        {([["M12 50C10 18 26 8 48 8", "12px 50px", "classeur-left"], ["M84 50C86 18 70 8 48 8", "84px 50px", "classeur-right"]] as const).map(([d, transformOrigin, name]) => (
          <g key={name} style={{ transformOrigin, animationName: clack ? name : "none" }} className="[animation-duration:650ms] [animation-timing-function:cubic-bezier(0.3,0,0.2,1)] motion-reduce:animate-none">
            <path d={d} className="stroke-(--ink)" strokeWidth="12" />
            <path d={d} className="stroke-[#fff]" strokeWidth="7.5" />
            <path d={d} className="stroke-(--ink)" strokeWidth="1.2" strokeDasharray="0 9 22 100" />
          </g>
        ))}
      </svg>
    ))}
  </div>
);

const Tick = ({ on }: { on?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 overflow-visible fill-[#fff] stroke-(--ink) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M3 3.5L20.5 3l.5 18-17.5-.5z" />
    <path d="M6 12l5 6L23-1" pathLength="1" strokeWidth="3" className={join("fill-none stroke-[#d6304a] transition-[stroke-dashoffset] duration-300 [stroke-dasharray:1] motion-reduce:transition-none", !on && "opacity-0")} strokeDashoffset={on ? 0 : 1} />
  </svg>
);

function Binder() {
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [at, setAt] = useState(0);
  const [pages, setPages] = useState(() => DIVIDERS.map(({ blocks }) => blocks));
  const [line, setLine] = useState("");
  const [kind, setKind] = useState<Kind>("text");
  const [pick, setPick] = useState(0);
  const [clack, setClack] = useState(0);
  const list = useId();
  const blocks = pages[at] ?? [];
  const tasks = blocks.flatMap((block, i) => (block.kind === "task" ? [{ ...block, i, day: DAYS.findIndex((day) => bare(block.text).includes(bare(day))) }] : []));
  const done = tasks.filter((task) => task.done).length;
  const heads = blocks.filter((block) => block.kind === "heading");
  const open = line.startsWith("/");
  const found = open ? KINDS.filter(({ name }) => bare(name).includes(bare(line.slice(1)))) : [];

  const change = (next: (page: Block[]) => Block[]) => setPages((all) => all.map((page, i) => (i === at ? next(page) : page)));
  const tick = (i: number) => change((page) => page.map((block, n) => (n === i ? { ...block, done: !block.done } : block)));
  const write = (text: string) => { setLine(text); setPick(0); };
  const place = (block: Block) => { change((page) => [...page, block]); setClack((n) => n + 1); write(""); };
  const choose = (one = found[pick]) => {
    if (!one) return;
    if (one.alone) place({ kind: one.kind, text: "" });
    setKind(one.alone ? "text" : one.kind);
    write("");
  };
  const enter = () => {
    if (open) choose();
    else if (line.trim()) place({ kind, text: line.trim() });
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length) { event.preventDefault(); setPick((pick + step + found.length) % found.length); }
    if (event.key === "Enter") { event.preventDefault(); enter(); }
    if (event.key === "Escape") write("");
    if (event.key === "Backspace" && !line) setKind("text");
  };
  useTour(host, [
    [1700, () => write("/")],
    [900, () => write("/ca")],
    [900, () => choose()],
    [500, () => write("Acheter")],
    [300, () => write("Acheter le plan")],
    [350, () => write("Acheter le plan samedi")],
    [700, () => enter()],
    [1000, () => tick(3)],
    [900, () => write("/av")],
    [900, () => choose()],
  ], 0.3);

  const drawn = (block: Block, i: number): ReactNode => {
    if (block.kind === "heading") return <h2 className="text-[1.625rem] leading-8 font-semibold tracking-[-0.02em] underline decoration-[#d6304a] decoration-2 underline-offset-[6px]">{block.text}</h2>;
    if (block.kind === "task") return <button type="button" role="checkbox" aria-checked={block.done ?? false} onClick={() => tick(i)} className={join(RING, "relative flex w-full cursor-pointer items-center gap-3 rounded-[4px] text-start leading-8 after:absolute after:-inset-y-1.5 after:inset-x-0")}><Tick on={block.done} /><span className={join("transition-colors duration-200", block.done && "text-(--soft) line-through")}>{block.text}</span></button>;
    if (block.kind === "frame") return <p className="relative -top-2 my-8 w-fit rounded-[14px_5px_16px_6px] border-2 border-(--ink) bg-[#fff] px-4 leading-[60px] max-sm:py-2 max-sm:leading-8">{block.text}</p>;
    if (block.kind === "progress") return (
      <div className="py-8 leading-8">
        <p>{done} {done > 1 ? "cases faites" : "case faite"} sur {tasks.length}, on noircit un carreau par case.</p>
        <p aria-hidden className="relative -top-2 ms-[-12px] flex h-8">{tasks.map((task, n) => <span key={task.i} className="size-8 border-2 border-e-0 border-(--ink) bg-[#fff] transition-[background-size] duration-300 last:border-e-2 motion-reduce:transition-none [background-image:repeating-linear-gradient(-45deg,var(--ink)_0_2px,#0000_2px_5px)] bg-no-repeat" style={{ backgroundSize: n < done ? "100% 100%" : "100% 0%" }} />)}</p>
      </div>
    );
    if (block.kind === "contents") return <ol className="pb-8 leading-8">{heads.map((head, n) => <li key={n} className="flex gap-3"><span>{head.text}</span><span aria-hidden className="mb-2.5 flex-1 border-b-2 border-dotted border-(--soft)" /><span className="tabular-nums">{n + 1}</span></li>)}</ol>;
    return <p className="leading-8">{block.text}</p>;
  };

  return (
    <div ref={host} data-part="demo" id="demo" className="relative rounded-[22px] border-[2.5px] border-(--ink) p-3 pb-6 transition-colors duration-500 motion-reduce:transition-none sm:p-4 lg:pe-17" style={{ background: DIVIDERS[at]?.color }}>
      <style href="classeur" precedence="low">{"@keyframes classeur-left{35%,55%{transform:rotate(-30deg)}}@keyframes classeur-right{35%,55%{transform:rotate(30deg)}}"}</style>
      <div className="relative grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-7">
        <div className={join("relative flex flex-col bg-[#fff]", PILE)}>
          <div className="flex-1 p-6 pb-12 sm:p-9 lg:pe-16">
            <h1 className="text-[clamp(3.1rem,6.3vw,5.5rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em]">Finies, les feuilles volantes</h1>
            <Lead className="mt-6">Les notes, les tâches et les projets d’une équipe dans un même classeur. Tapez une barre oblique, posez ce qu’il vous faut.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir un classeur</Go><Go kind="bare" href="#modeles">En prendre un déjà rempli</Go></p>
          </div>
          <div className="grid border-t-2 border-(--ink) sm:grid-cols-[0.8fr_1fr] max-lg:pb-8">
            <p className="flex items-center gap-4 p-5 leading-snug max-sm:border-b-2 max-sm:border-(--ink) sm:border-e-2 sm:border-(--ink) sm:ps-9"><b className="text-[3.5rem] leading-none font-(--title-weight) tracking-[-0.05em] tabular-nums">{tasks.length - done}</b><span>{tasks.length - done > 1 ? "cases à cocher" : "case à cocher"}<br /><span className="text-(--soft)">{done} de moins</span></span></p>
            <ol aria-label="La semaine" className="grid grid-cols-7 gap-1.5 p-5 lg:pe-14">
              {DAYS.map((day, d) => {
                const own = tasks.filter((task) => task.day === d);
                return (
                  <li key={day} className="flex flex-col items-center gap-1.5">
                    <span aria-hidden className={own.length ? "font-semibold" : "text-(--soft)"}>{day[0]?.toUpperCase()}</span>
                    <span className="flex h-14 w-full flex-col-reverse gap-0.5 rounded-[5px] border-2 border-(--ink) p-0.5">
                      <span className="sr-only">{`${day}\u00a0: ${own.map((task) => task.text).join(", ") || "rien"}`}</span>
                      {own.map((task) => <span key={task.i} aria-hidden className="h-4 rounded-[2px] border-2 border-(--ink) transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:-translate-y-6 starting:opacity-0" style={{ background: task.done ? "var(--ink)" : DIVIDERS[at]?.color }} />)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <Rings clack={clack} />
        <div className="relative flex flex-col-reverse lg:block">
          <div role="group" aria-label="Intercalaires" className="relative z-20 flex gap-1.5 px-3 max-[24rem]:gap-1 max-[24rem]:px-1 lg:absolute lg:start-full lg:top-6 lg:flex-col lg:px-0">
            {DIVIDERS.map(({ name, color }, i) => (
              <button key={name} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setClack((n) => n + 1); write(""); }} style={{ background: i === at ? "#fff" : color }} className={join(RING, "flex min-h-11 min-w-0 flex-1 cursor-pointer border-2 border-(--ink) px-1 text-[1rem] max-[24rem]:flex-auto max-[24rem]:px-0.5 max-[24rem]:text-[0.875rem] transition-[width,background-color] duration-200 items-center justify-center max-lg:-mt-0.5 max-lg:rounded-b-[10px] lg:-ms-0.5 lg:w-11 lg:flex-none lg:rounded-e-[10px] lg:py-5 lg:[writing-mode:vertical-rl]", i === at ? "font-semibold max-lg:border-t-[#fff] lg:border-s-[#fff] lg:w-13" : "lg:hover:w-12")}>{name}</button>
            ))}
          </div>
          <div className={join("min-h-[34rem] bg-[#fff] pt-18 pb-12 lg:h-full lg:min-h-[38rem] text-[1.1875rem] [--marge:2.5rem] sm:[--marge:4.5rem]", PILE)} style={SEYES}>
            <div className="relative ps-[calc(var(--marge)+12px)] pe-5">
              <ul key={at} className="transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">{blocks.map((block, i) => <li key={i} className="transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{drawn(block, i)}</li>)}</ul>
              <div className="relative flex h-8 items-center gap-3 has-[input:focus-visible]:shadow-[0_2px_0_var(--ink)]">
                <button type="button" aria-label="Poser un bloc" onClick={() => { if (!open) enter(); write("/"); field.current?.focus(); }} className={join(RING, "absolute -start-[3.25rem] flex size-11 max-sm:-start-12 cursor-pointer items-center justify-center rounded-full")}><span className="flex size-7 items-center justify-center rounded-full border-2 border-(--ink) bg-[#fff]"><Glyph name="plus" /></span></button>
                {kind === "task" && !open && <Tick />}
                <input ref={field} value={line} onChange={(e) => write(e.currentTarget.value)} onKeyDown={press} role="combobox" aria-expanded={open && found.length > 0} aria-controls={list} aria-activedescendant={open && found[pick] ? `${list}-${found[pick].kind}` : undefined} aria-label="Écrire dans la page" autoComplete="off" placeholder={kind === "text" ? "Écrivez, ou tapez / pour un bloc" : `${KINDS.find((one) => one.kind === kind)?.name}\u00a0: écrivez, puis Entrée`} className={join("h-11 min-w-0 flex-1 bg-transparent leading-11 outline-none placeholder:[overflow:clip_visible] placeholder:text-(--soft)", kind === "heading" && "text-[1.625rem] font-semibold")} />
              </div>
              <ul id={list} role="listbox" aria-label="Blocs" className={join("absolute top-full z-30 mt-2 w-[min(21rem,calc(100%-4.5rem))] rounded-[12px] border-2 border-(--ink) bg-[#fff] p-1.5 shadow-[5px_5px_0_var(--ink)]", !(open && found.length) && "hidden")}>
                {found.map((one, i) => (
                  <li key={one.kind} id={`${list}-${one.kind}`} role="option" aria-selected={i === pick} onPointerDown={(e) => e.preventDefault()} onPointerMove={() => setPick(i)} onClick={() => { choose(one); field.current?.focus(); }} style={{ background: i === pick ? DIVIDERS[at]?.color : undefined }} className="cursor-pointer rounded-[8px] px-3 py-1.5 leading-tight"><b className="font-semibold">{one.name}</b><br /><span className="text-[1rem]">{one.hint}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SPINES = [
  { name: "Mariage", color: "#ffb1c4", wide: 96, text: "Invités, traiteur, plan de table. La tante Odile est déjà dans la colonne «\u00a0à surveiller\u00a0»." },
  { name: "Thèse", color: "#fff", wide: 116, text: "Une fiche par lecture, un sommaire qui se refait seul, et une page pour les jours où l’on n’a rien écrit." },
  { name: "Déménagement", color: "#ffd64f", wide: 86, text: "Une page par pièce, un numéro par carton. Le tournevis reste dehors, c’est écrit en rouge." },
  { name: "Copropriété", color: "#a6d0ff", wide: 106, text: "Les votes, les devis, les clés. Et l’ascenseur, qui a son intercalaire à lui." },
  { name: "Potager", color: "#b4e0a4", wide: 78, text: "Semis et récoltes. Les limaces ont leur propre page." },
  { name: "Embauche", color: "#ffb37d", wide: 100, text: "Candidatures, questions, réponses. Personne n’attend plus de trois jours sans nouvelles." },
  { name: "Club d’échecs", color: "#fff", wide: 88, text: "Les rondes, les pendules, et qui apporte le gâteau." },
] as const;
/** L'étagère : les classeurs vus par la tranche, avec leur étiquette et leur œillet. On en tire un. */
function Shelf() {
  const [at, setAt] = useState(2);
  return (
    <Part name="extra" id="modeles" className="overflow-hidden" inner="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.9fr]">
      <div className="self-end lg:pb-6">
        <Title>Tirez-en un, il est déjà commencé</Title>
        <p aria-live="polite" className="mt-6 min-h-28 max-w-[26em] text-[1.25rem] leading-snug"><b className="font-semibold">{SPINES[at]?.name}.</b> {SPINES[at]?.text}</p>
      </div>
      {/* Sur un téléphone, l’étagère défile. Ailleurs, tout est en `em` : elle rapetisse pour tenir entière. */}
      <div className="@container -mx-5 overflow-x-auto px-5 pt-10 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <div className="flex w-max min-w-full items-end border-b-[10px] border-(--ink) pe-[4em] sm:text-[min(1rem,2.15cqw)]">
          {SPINES.map(({ name, color, wide }, i) => (
            <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} style={{ width: `${wide / 16}em`, height: `${(372 - ((i * 29) % 46)) / 16}em`, background: color }} className={join(RING, "relative -me-[2.5px] flex shrink-0 origin-bottom-left cursor-pointer flex-col items-center justify-between rounded-[7px_7px_3px_3px] border-[2.5px] border-(--ink) px-[0.75em] pt-[1.25em] pb-[1.5em] transition-[translate] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === at ? "-translate-y-[2.25em]" : "hover:-translate-y-2", i === SPINES.length - 1 && "translate-x-[2.25em] rotate-[6deg]")}>
              <span className="flex w-full max-w-[3.1em] flex-1 items-center justify-center border-2 border-(--ink) bg-[#fff] text-[1.375em] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap [text-orientation:sideways] [writing-mode:vertical-rl]"><span className="rotate-180">{name}</span></span>
              <span aria-hidden className="mt-[1.5em] size-[2.75em] rounded-full border-[2.5px] border-(--ink) bg-(--ink) shadow-[inset_0_0_0_5px_#fff,inset_0_0_0_7px_var(--ink)]" />
            </button>
          ))}
        </div>
      </div>
    </Part>
  );
}

const Sketch = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 160 120" aria-hidden className="h-32 fill-[#fff] stroke-(--ink) stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;

export function ClasseurPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--ink) stroke-2"><path d="M5 2.5h14v19H5zM9.5 2.5v19" /><path d="M2 7h6M2 12h6M2 17h6" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* Sur téléphone, les onglets se rangent derrière « Menu ». */}
      <div className="contents max-md:[&_nav>a:nth-child(n+2)]:hidden"><NavTabs name="Classeur" mark={mark} links={[["La page", "#demo"], ["Modèles", "#modeles"], ["Rangements", "#fonctions"], ["Tarifs", "#tarifs"]]} act={["Ouvrir", "#debut"]} /></div>
      <main>
        <section data-part="hero" className="px-3 pt-6 pb-(--air) sm:px-8 lg:px-12"><div className="mx-auto max-w-(--wide)"><Binder /></div></section>
        <Shelf />
        <ProofLedger
          tone="tint"
          title="Ce qu’il y a dans ceux des autres"
          heads={["Maison", "Dans le classeur", "Ce qui a disparu"]}
          rows={[
            ["Fanfare de Montreval", "Partitions, costumes, dates de concert", "Quatre groupes de discussion"],
            ["Cabinet Loizeau & Fille", "Une page par dossier, une case par pièce manquante", "Le tableau blanc du couloir"],
            ["Crèche Les Pipistrelles", "Menus, allergies, tours d’ouverture", "Les papiers aimantés au frigo"],
            ["Refuge du Grand Replat", "Réservations, livraisons, météo du matin", "Le cahier taché de soupe"],
          ]}
          note="Maisons d’exemple&nbsp;: aucune n’existe, leurs classeurs non plus."
        />
        <Columns
          title="Trois gestes de bureau, sans le bureau"
          items={[
            { title: "Glisser une page dans une page", text: "Un projet contient ses réunions, une réunion ses décisions. On ouvre, on referme, rien ne dépasse.", figure: <Sketch><path d="M18 14h70l20 20v72H18z" /><path d="M88 14v20h20" /><path d="M46 44h58l16 16v52H46z" fill="#a6d0ff" /><path d="M104 44v16h16" fill="#fff" /><path d="M60 74h42M60 86h42M60 98h24" /></Sketch> },
            { title: "Attacher sans copier", text: "Un tableau cité ailleurs reste le même tableau. Vous corrigez une fois, toutes les pages sont à jour.", figure: <Sketch><path d="M30 8h100v104H30z" /><path d="M46 60h68M46 76h68M46 92h40" /><path d="M66 44V20a11 11 0 0122 0v34a7 7 0 01-14 0V24" className="fill-none stroke-(--ink)" strokeWidth="8" /><path d="M66 44V20a11 11 0 0122 0v34a7 7 0 01-14 0V24" className="fill-none stroke-[#ffd64f]" strokeWidth="3.5" /></Sketch> },
            { title: "Repêcher dans la corbeille", text: "Chaque version d’une page est gardée au moins trente jours. Une colère du vendredi se rattrape le lundi.", figure: <Sketch><path d="M58 36l14-20 20 6 10-10 14 22z" fill="#ffb1c4" /><path d="M72 16l8 20M92 22l4 14" /><path d="M38 36h86l-10 74H48z" /><path d="M34 36h94M56 48l6 50M74 48l2 50M106 48l-6 50M88 48l-2 50M46 66h70M50 86h62" /></Sketch> },
          ]}
        />
        <PlanTable
          title="Du feuillet à l’armoire"
          heads={[{ name: "Feuillet", price: "0\u00a0€" }, { name: "Classeur", price: "7\u00a0€" }, { name: "Armoire", price: "12\u00a0€" }]}
          rows={[
            { label: "Par personne et par mois", cells: ["Pour toujours", "Sans engagement", "Sans engagement"] },
            { label: "Pages", cells: ["Sans limite", "Sans limite", "Sans limite"] },
            { label: "Écrire à plusieurs", cells: ["Jusqu’à trois", "Toute l’équipe", "Toute la maison"] },
            { label: "Corbeille", cells: ["30 jours", "90 jours", "Un an"] },
            { label: "Pages réservées à quelques-uns", cells: [false, true, true] },
            { label: "Connexion de l’entreprise", cells: [false, false, true] },
          ]}
          act="Ouvrir un classeur"
        />
        <FaqStack
          title="Dans la marge"
          items={[
            ["Faut-il retenir la barre oblique\u00a0?", "Non. Le bouton plus, dans la marge, ouvre le même menu. La barre oblique est là pour ceux dont les mains ne quittent pas le clavier."],
            ["Et si je veux repartir avec mes pages\u00a0?", "Tout s’exporte d’un geste, en Markdown pour les textes et en CSV pour les tableaux. Les images viennent avec."],
            ["Qui voit quoi\u00a0?", "Une page neuve n’est qu’à vous. Vous la partagez à une personne, à un intercalaire ou à toute la maison."],
            ["Et dans le train\u00a0?", "Le classeur garde vos pages récentes sur l’appareil. Ce que vous écrivez dans un tunnel arrive à la sortie."],
          ]}
        />
        <EndField title="Le vôtre n’a pas encore de nom" lead="Écrivez-le sur la tranche. Vous choisirez la couleur après." label="Nom du classeur" hint="Voyage, thèse, copropriété…" act="L’ouvrir" done={(name) => `«\u00a0${name}\u00a0» est ouvert à la première page. Rien n’a quitté ce site\u00a0: c’est une démonstration.`} />
      </main>
      <FootLine name="Classeur" mark={mark} links={[["La page", "#demo"], ["Modèles", "#modeles"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Classeur, ses clients et ses tarifs sont imaginaires. La page du haut fonctionne vraiment&nbsp;: ce que vous y écrivez reste dans votre navigateur, et disparaît quand vous partez." />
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

/** Des onglets de chemise cartonnée : celui de l'action dépasse. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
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

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Du texte en colonnes, sans cadre ni image : pour dire peu de choses, bien. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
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
/** Une ligne de tableau, en colonnes égales tant que l'écran est étroit. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un tableau : une ligne par question que l'on se pose avant de payer. Au téléphone, la question passe au-dessus de ses réponses et les offres restent côte à côte. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* Les rôles sont redits : certains lecteurs d'écran oublient un tableau dont on change la disposition. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Compris</span></> : <span className="text-(--soft)">Non</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Go href="#debut" className="mt-8">{act}</Go>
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
