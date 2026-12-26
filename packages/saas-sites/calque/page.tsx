"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndCard, FootLine } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Dial, Flip, Go, Lead, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#eceef1",
  card: "#ffffff",
  ink: "#15181e",
  soft: "#4d5563",
  line: "#cdd2d9",
  tint: "#15181e",
  onTint: "#ffffff",
  display: "'Gabarito Variable', Gabarito, sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 20,
  press: 999,
  weight: 800,
  track: -0.035,
  lead: 0.98,
  size: 3.75,
};

/** Trois encres, comme à l'imprimerie. Toutes les autres couleurs de la page naissent de leur croisement. */
const INKS = { cyan: "#38c6f4", pink: "#ff69a8", yellow: "#ffd91f" } as const;
type Ink = keyof typeof INKS;
const NAMES: Record<Ink, string> = { cyan: "cyan", pink: "rose", yellow: "jaune" };
const ALL = Object.keys(INKS) as Ink[];
/** Deux feuilles l'une sur l'autre : chacune ne laisse passer que sa part de lumière. */
const through = (a: string, b: string) =>
  `#${[1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * parseInt(b.slice(i, i + 2), 16)) / 255).toString(16).padStart(2, "0")).join("")}`;

const FORMS = {
  disc: { borderRadius: "50%" },
  bowl: { borderRadius: "0 0 50% 50% / 0 0 100% 100%" },
  wing: { borderRadius: "100% 0 0 0" },
  tail: { borderRadius: "0 0 100% 0" },
  beak: { clipPath: "polygon(100% 0, 100% 100%, 0 50%)" },
  twig: { borderRadius: 99 },
} satisfies Record<string, CSSProperties>;
interface Sheet {
  id: string;
  name: string;
  ink: Ink;
  form: keyof typeof FORMS;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** L'oiseau fini, sur une toile de 1440 unités de large. */
const BIRD: [Sheet, ...Sheet[]] = [
  { id: "sun", name: "Soleil", ink: "yellow", form: "disc", x: 1060, y: 86, w: 340, h: 340 },
  { id: "branch", name: "Branche", ink: "cyan", form: "twig", x: 600, y: 648, w: 900, h: 30 },
  { id: "body", name: "Corps", ink: "pink", form: "bowl", x: 760, y: 370, w: 560, h: 280 },
  { id: "head", name: "Tête", ink: "cyan", form: "disc", x: 746, y: 206, w: 220, h: 220 },
  { id: "beak", name: "Bec", ink: "yellow", form: "beak", x: 634, y: 262, w: 140, h: 96 },
  { id: "wing", name: "Aile", ink: "cyan", form: "wing", x: 930, y: 210, w: 300, h: 300 },
  { id: "tail", name: "Queue", ink: "yellow", form: "tail", x: 1230, y: 370, w: 190, h: 190 },
];
const inked = (all: Sheet[], id: string, part: Partial<Sheet>) => all.map((one) => (one.id === id ? { ...one, ...part } : one));
/** Au départ, l'aile et le soleil ne sont pas encore à leur place, et la queue n'a pas la bonne encre. */
const START = inked(inked(inked(BIRD, "wing", { x: 1000, y: 84 }), "sun", { x: 1010, y: 30 }), "tail", { ink: "pink" });

type Axis = "x" | "y";
/** Les trois lignes d'une feuille sur un axe : un bord, le milieu, l'autre bord. */
const edges = (s: Sheet, axis: Axis) => (axis === "x" ? [s.x, s.x + s.w / 2, s.x + s.w] : [s.y, s.y + s.h / 2, s.y + s.h]);
/** La ligne d'une autre feuille la plus proche d'une ligne de celle-ci. */
function nearest(held: Sheet, all: Sheet[], axis: Axis) {
  let best = { gap: Infinity, at: 0, to: held };
  for (const to of all) if (to.id !== held.id) for (const mine of edges(held, axis)) for (const at of edges(to, axis)) if (Math.abs(at - mine) < Math.abs(best.gap)) best = { gap: at - mine, at, to };
  return best;
}
/** `--u` est l'unité de la toile en pixels, `--dx` et `--dy` le cadrage : sur téléphone, on se rapproche de l'oiseau. */
const spot = (x: number, y: number) => `calc((${x} + var(--dx)) * var(--u)) calc((${y} + var(--dy)) * var(--u))`;
const placed = ({ x, y, w, h }: Sheet): CSSProperties => ({ translate: spot(x, y), width: `calc(${w} * var(--u))`, height: `calc(${h} * var(--u))` });
/** Une feuille plus mince qu'un doigt se prend un peu au-dessus et un peu au-dessous. */
const grip = ({ h }: Sheet): CSSProperties => { const more = `max(0px, (28px - ${h} * var(--u)) / 2)`; return { paddingBlock: more, marginBlock: `calc(-1 * ${more})` }; };
const GLIDE = "transition-[translate,background-color] duration-700 ease-[cubic-bezier(0.5,0,0.1,1)] motion-reduce:transition-none";

const Eye = () => <span className="absolute top-[34%] left-[27%] size-[13%] rounded-full bg-(--ink)" />;
/** Le même oiseau, à regarder : l'historique et la fin de page s'en servent. */
const Bird = ({ sheets, className }: { sheets: Sheet[]; className?: string }) => (
  <span aria-hidden className={join("@container relative isolate block aspect-[84/62] overflow-hidden", className)}>
    <span className="absolute inset-0 [--dx:-610] [--dy:-70] [--u:calc(100cqw/840)]">
      {sheets.map((s) => <span key={s.id} className="absolute top-0 left-0 mix-blend-multiply" style={{ ...placed(s), ...FORMS[s.form], background: INKS[s.ink] }}>{s.id === "head" && <Eye />}</span>)}
    </span>
  </span>
);

const MATES = { ines: ["Inès", INKS.pink], tom: ["Tom", INKS.yellow], oumar: ["Oumar", INKS.cyan] } as const;
type Mate = keyof typeof MATES;
type Pointers = Record<Mate, readonly [number, number]>;
/** Où sont les trois pointeurs avant leur geste, et après. */
const [BEFORE, AFTER]: readonly [Pointers, Pointers] = [
  { ines: [1080, 270], tom: [1250, 590], oumar: [1150, 134] },
  { ines: [1010, 396], tom: [1262, 480], oumar: [1200, 190] },
];

/** La toile. On tire une feuille, elle s'aligne sur ses voisines ; les autres travaillent à côté. */
function Table() {
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ px: number; py: number; x: number; y: number; unit: number } | null>(null);
  // Sans mouvement, la démonstration ne se joue pas : l'oiseau est montré fini.
  const calm = useReducedMotion(host);
  const [own, setOwn] = useState<Sheet[] | null>(null);
  const [gone, setGone] = useState<readonly Mate[]>([]);
  const first = calm ? BIRD : START;
  const sheets = own ?? first;
  const setSheets = (next: (all: Sheet[]) => Sheet[]) => setOwn((all) => next(all ?? first));
  const [picked, setPicked] = useState("wing");
  const [who, setWho] = useState<Mate | "vous">("ines");
  const [busy, setBusy] = useState(false);
  const [clear, setClear] = useState(true);
  const sheet = sheets.find((one) => one.id === picked) ?? BIRD[0];
  const rules = (["x", "y"] as const).map((axis) => ({ axis, ...nearest(sheet, sheets, axis) })).filter(({ gap }) => busy && Math.abs(gap) < 0.6);
  const change = (id: string, part: Partial<Sheet>) => setSheets((all) => inked(all, id, part));
  /** Pose une feuille ; à moins de `near` unités d'une voisine, elle s'y aligne. */
  const place = (id: string, x: number, y: number, near = 0) =>
    setSheets((all) =>
      all.map((one) => {
        if (one.id !== id) return one;
        const next = { ...one, x: Math.max(-60, Math.min(1400, x)), y: Math.max(0, Math.min(740, y)) };
        for (const axis of ["x", "y"] as const) {
          const { gap } = nearest(next, all, axis);
          if (Math.abs(gap) <= near) next[axis] += gap;
        }
        return next;
      }),
    );
  const take = (id: string) => {
    setPicked(id);
    setWho("vous");
    setBusy(true);
  };
  const grab = (s: Sheet) => (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { px: event.clientX, py: event.clientY, x: s.x, y: s.y, unit: event.currentTarget.getBoundingClientRect().width / s.w };
    take(s.id);
  };
  const drag = (s: Sheet) => (event: PointerEvent) => {
    const from = held.current;
    if (from) place(s.id, from.x + (event.clientX - from.px) / from.unit, from.y + (event.clientY - from.py) / from.unit, 10);
  };
  const drop = () => {
    held.current = null;
    setBusy(false);
  };
  const nudge = (s: Sheet) => (event: KeyboardEvent) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!way) return;
    event.preventDefault();
    const far = event.shiftKey ? 40 : 8;
    take(s.id);
    place(s.id, s.x + (way[0] ?? 0) * far, s.y + (way[1] ?? 0) * far, 3);
  };
  /** Un autre prend une feuille : son curseur et elle partent ensemble. */
  const mate = (name: Mate, id: string) => {
    setWho(name);
    setPicked(id);
    setGone((all) => [...all, name]);
  };
  const moved = (name: Mate, id: string, x: number, y: number) => () => {
    mate(name, id);
    setBusy(true);
    place(id, x, y);
  };
  useTour(host, [
    [900, moved("ines", "wing", 930, 210)],
    [1500, () => { setBusy(false); mate("tom", "tail"); }],
    [800, () => change("tail", { ink: "yellow" })],
    [900, moved("oumar", "sun", 1060, 86)],
    [1700, () => setBusy(false)],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="lg:pointer-events-none lg:absolute lg:inset-0">
      <div className="relative h-[calc(640*var(--u))] max-lg:mt-7 lg:absolute lg:inset-0 lg:h-auto">
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-label={`${s.name}, feuille ${NAMES[s.ink]}. Les flèches la déplacent.`}
            aria-pressed={s.id === picked}
            onFocus={() => setPicked(s.id)}
            onPointerDown={grab(s)}
            onPointerMove={drag(s)}
            onPointerUp={drop}
            onPointerCancel={drop}
            onKeyDown={nudge(s)}
            onKeyUp={() => setBusy(false)}
            style={{ ...placed(s), ...FORMS[s.form], ...grip(s), backgroundColor: INKS[s.ink] }}
            className={join("pointer-events-auto absolute top-0 left-0 box-content cursor-grab touch-none bg-clip-content outline-offset-4 outline-(--ink) focus-visible:outline-3 active:cursor-grabbing", clear ? "mix-blend-multiply" : "mix-blend-normal", (who !== "vous" || s.id !== picked) && GLIDE)}
          >
            {s.id === "head" && <Eye />}
          </button>
        ))}
        <div aria-hidden className="pointer-events-none">
          {rules.map(({ axis, at, to }) => {
            const [from, end] = axis === "x" ? [Math.min(sheet.y, to.y), Math.max(sheet.y + sheet.h, to.y + to.h)] : [Math.min(sheet.x, to.x), Math.max(sheet.x + sheet.w, to.x + to.w)];
            const long = `calc(${end - from + 60} * var(--u))`;
            return <span key={axis} className="absolute top-0 left-0 bg-[#e4003a]" style={axis === "x" ? { translate: spot(at, from - 30), width: 1.5, height: long } : { translate: spot(from - 30, at), width: long, height: 1.5 }} />;
          })}
          <span className={join("absolute top-0 left-0 border-2 border-(--ink)", who !== "vous" && GLIDE)} style={placed(sheet)}>
            {["-top-1.5 -left-1.5", "-top-1.5 -right-1.5", "-bottom-1.5 -left-1.5", "-right-1.5 -bottom-1.5"].map((corner) => <span key={corner} className={join("absolute size-2.5 border-2 border-(--ink) bg-[#fff]", corner)} />)}
            <span className="absolute -bottom-9 left-1/2 -translate-x-1/2 rounded-full bg-(--ink) px-2.5 py-0.5 text-[0.875rem] whitespace-nowrap text-[#fff] tabular-nums">{Math.round(sheet.x)}, {Math.round(sheet.y)}</span>
          </span>
          {(Object.keys(MATES) as Mate[]).map((name) => (
            <span key={name} className={join("absolute top-0 left-0 z-10 flex items-start", GLIDE)} style={{ translate: spot(...(calm || gone.includes(name) ? AFTER : BEFORE)[name]) }}>
              <svg viewBox="0 0 24 24" className="size-6 fill-(--ink) stroke-[#fff] stroke-2 [stroke-linejoin:round]"><path d="M3 2l17 9.5-7.2 1.9L9.5 20z" /></svg>
              <span className="mt-4 -ms-1 rounded-full px-2.5 py-0.5 text-[0.9375rem] font-semibold" style={{ background: MATES[name][1] }}>{MATES[name][0]}</span>
            </span>
          ))}
        </div>
      </div>
      <div onPointerDown={() => setBusy(false)} onKeyDown={() => setBusy(false)} className="pointer-events-auto relative z-10 mx-5 mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-[24px] bg-(--card) px-5 py-1.5 shadow-[0_16px_40px_-20px_rgb(21_24_30/0.55)] sm:mx-8 lg:absolute lg:end-12 lg:bottom-6 lg:mx-0 lg:rounded-full">
        <p className="min-w-18 font-semibold">{sheet.name}</p>
        <fieldset className="flex">
          <legend className="sr-only">Encre de la feuille choisie</legend>
          {ALL.map((ink) => (
            <label key={ink} className="relative flex size-11 cursor-pointer items-center justify-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ink)">
              <input type="radio" name="calque-encre" checked={sheet.ink === ink} onChange={() => { change(picked, { ink }); setWho("vous"); }} aria-label={NAMES[ink]} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" />
              <span className={join("size-6 rounded-full", sheet.ink === ink && "ring-2 ring-(--ink) ring-offset-3 ring-offset-(--card)")} style={{ background: INKS[ink] }} />
            </label>
          ))}
        </fieldset>
        <Flip label="Voir au travers" on={clear} onChange={setClear} className="w-44!" />
        <button type="button" onClick={() => { setOwn(BIRD); setBusy(false); }} className={join(RING, "min-h-11 cursor-pointer rounded-full text-[0.9375rem] underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)")}>Tout remettre</button>
        <p aria-live="polite" className="sr-only">{rules[0] && `Feuille ${sheet.name} alignée sur ${rules[0].to.name}`}</p>
      </div>
    </div>
  );
}

/** Un tissu à carreaux : les mêmes encres en chaîne et en trame, et un croisement par couleur. */
function Madras() {
  const [wide, setWide] = useState<Record<Ink, number>>({ cyan: 104, pink: 58, yellow: 26 });
  const stripes = (turn: string) => {
    let at = 0;
    const stops = ALL.flatMap((ink) => {
      const [from, to] = [at, at + wide[ink]];
      at = to + 34;
      return [`${INKS[ink]} ${from}px ${to}px`, `#fff ${to}px ${at}px`];
    });
    return `repeating-linear-gradient(${turn}, ${stops.join(", ")})`;
  };
  const crossings = [...ALL.map((a) => [NAMES[a], INKS[a]] as const), ...ALL.flatMap((a, i) => ALL.slice(i).map((b) => [a === b ? `${NAMES[a]} deux fois` : `${NAMES[a]} et ${NAMES[b]}`, through(INKS[a], INKS[b])] as const))];
  return (
    <section data-part="extra" className="px-5 py-(--air) sm:px-8 lg:px-12" style={{ background: `${stripes("90deg")}, ${stripes("0deg")}`, backgroundBlendMode: "multiply" }}>
      <div className="mx-auto max-w-(--wide)">
        <div className="max-w-xl rounded-(--round) bg-(--card) p-7 sm:p-10">
          <Title>Trois fils, neuf couleurs</Title>
          <Lead className="mt-5">Calque ne mélange pas des pigments, il empile des feuilles. Chacune retient sa part de lumière, et la multiplication donne le reste, comme sur du vrai papier.</Lead>
          <div className="mt-6 grid gap-x-6 sm:grid-cols-3">{ALL.map((ink) => <Dial key={ink} label={`Fil ${NAMES[ink]}`} shown={`${wide[ink]}\u00a0px`} value={wide[ink]} min={8} max={160} step={2} onChange={(value) => setWide((all) => ({ ...all, [ink]: value }))} />)}</div>
          <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {crossings.map(([what, hex]) => <li key={what} className="flex items-center gap-3"><span aria-hidden className="size-7 rounded-[8px]" style={{ background: hex }} /><span className="first-letter:uppercase">{what}</span><span className="ms-auto text-(--soft) tabular-nums">{hex}</span></li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

const WEEK = [["Lundi", 2], ["Mardi", 3], ["Mercredi", 5], ["Jeudi", 6], ["Vendredi", 7]] as const;
const History = () => (
  <ol className="grid grid-cols-3 gap-3 sm:grid-cols-5">
    {WEEK.map(([day, many]) => <li key={day} className={join("min-w-0", (many === 5 || many === 6) && "max-sm:hidden")}><Bird sheets={BIRD.slice(0, many)} className="rounded-[12px] bg-(--paper)" /><p className={join("mt-2 text-[0.9375rem]", day === "Mardi" ? "font-semibold" : "text-(--soft)")}>{day}</p></li>)}
  </ol>
);
const Remark = () => (
  <div aria-hidden className="relative h-44 overflow-hidden rounded-[12px] bg-(--paper)">
    <span className="absolute -right-14 -bottom-16 size-52 rounded-full" style={{ background: INKS.cyan }} />
    <span className="absolute right-28 bottom-10 h-16 w-24 mix-blend-multiply" style={{ background: INKS.yellow, ...FORMS.beak }} />
    <p className="absolute top-4 left-4 max-w-44 rounded-[14px] rounded-br-[2px] bg-(--ink) px-3.5 py-2.5 text-[0.9375rem] leading-snug text-[#fff]">Un peu plus court&nbsp;? On dirait un toucan.</p>
  </div>
);
const Recipe = () => (
  <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr]">
    <span aria-hidden className="size-36 max-sm:hidden" style={{ background: INKS.cyan, ...FORMS.wing }} />
    <pre tabIndex={0} role="region" aria-label="Le code de l’aile" className={join(RING, "overflow-x-auto rounded-[12px] bg-(--ink) p-4 font-['Commit_Mono',ui-monospace,monospace] text-[0.875rem] leading-relaxed text-[#fff]")}>{`.aile {\n  background: ${INKS.cyan};\n  border-radius: ${FORMS.wing.borderRadius};\n  mix-blend-mode: multiply;\n}`}</pre>
  </div>
);

export function CalquePage() {
  const mark = (
    <svg viewBox="0 0 24 24" aria-hidden className="isolate size-7">
      <circle cx="9" cy="9" r="7" fill={INKS.cyan} />
      <circle cx="15" cy="9" r="7" fill={INKS.pink} className="mix-blend-multiply" />
      <circle cx="12" cy="15" r="7" fill={INKS.yellow} className="mix-blend-multiply" />
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Calque" mark={mark} links={[["La toile", "#demo"], ["L’atelier", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une toile", "#debut"]} />
      <main>
        <section data-part="hero" className="@container relative isolate -mt-17 overflow-hidden bg-(--paper) bg-[radial-gradient(circle,#b4bcc8_1px,transparent_1.5px)] bg-size-[24px_24px] pt-17 max-lg:pb-8">
          <div className="relative [--dx:-616] [--dy:-70] [--u:calc(100cqw/828)] lg:h-[calc(790*var(--u))] lg:[--dx:0] lg:[--dy:-40] lg:[--u:calc(100cqw/1440)]">
            <div className="px-5 pt-8 sm:px-8 lg:absolute lg:start-[calc(64*var(--u))] lg:top-[calc(52*var(--u))] lg:p-0">
              <h1 className="text-[clamp(3.25rem,15cqw,7rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em] lg:text-[length:calc(120*var(--u))]">Dessinez<br />par-dessus<br />l’épaule<br />des autres</h1>
              <Lead className="mt-6 max-w-[27em]! text-(--ink)!">Calque est une toile que l’on partage. Chacun pose sa feuille, tout le monde voit au travers, et personne n’efface le voisin.</Lead>
              <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir une toile</Go><Go kind="bare" href="#fonctions">Ce que l’on y fait</Go></p>
            </div>
            <Table />
          </div>
        </section>
        <ProofNames tone="card" say="Ils se superposent déjà" names={["Imprimerie Vesta", "Studio Mandarine", "Théâtre du Lavoir", "Maison Okoro", "Radio Falaise"]} note="Équipes d’exemple&nbsp;: ces maisons n’existent pas." />
        <Bento
          title="Ce que le papier savait faire, et ce qu’il ne savait pas"
          spans={["md:col-span-6", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Revenir à mardi sans perdre vendredi", text: "Chaque journée garde sa toile entière. On rouvre celle que l’on veut, on y reprend une feuille, et on la pose sur celle d’aujourd’hui.", figure: <History /> },
            { title: "Un avis se pose sur la forme", text: "La remarque suit la feuille quand elle bouge. Réglée, elle s’efface.", figure: <Remark /> },
            { title: "La feuille part telle quelle dans le site", text: "Ce que vous dessinez est déjà du CSS. La personne qui code le copie, sans mesurer à l’écran avec une règle.", figure: <Recipe /> },
          ]}
        />
        <Madras />
        <PlanTable
          title="On paie pour dessiner, jamais pour regarder"
          heads={[{ name: "Feuille", price: "0\u00a0€" }, { name: "Bloc", price: "12\u00a0€" }, { name: "Atelier", price: "28\u00a0€" }]}
          rows={[
            { label: "Le prix s’entend", cells: ["Pour toujours", "Par mois et par personne qui dessine", "Par mois et par personne qui dessine"] },
            { label: "Toiles ouvertes", cells: ["Trois", "Sans limite", "Sans limite"] },
            { label: "Lecteurs et remarques", cells: ["Oui", "Oui", "Oui"] },
            { label: "Mémoire de la toile", cells: ["Sept jours", "Un an", "Depuis le début"] },
            { label: "Formes et encres communes à l’équipe", cells: ["Non", "Oui", "Oui"] },
            { label: "Connexion de l’entreprise", cells: ["Non", "Non", "Oui"] },
          ]}
          act="Ouvrir une toile"
        />
        <FaqTalk
          tone="card"
          title="Par-dessus la table"
          items={[
            ["Et si deux personnes tirent la même feuille\u00a0?", "La première la tient, et l’autre voit son nom dessus. Dès qu’elle lâche, la feuille est libre. Personne ne dessine dans le dos de personne."],
            ["Faut-il installer quelque chose\u00a0?", "Un navigateur suffit. Une application existe aussi, pour les gens qui ont déjà quarante onglets."],
            ["Peut-on reprendre nos anciens fichiers\u00a0?", "Un SVG ou un PDF s’ouvre tel quel, calque par calque. Pour le reste, un convertisseur fait de son mieux et vous dit ce qu’il n’a pas compris."],
            ["À qui sont les dessins\u00a0?", "À vous. Ils n’entraînent aucun modèle, et l’export complet tient en un bouton, même après la fin de l’abonnement."],
          ]}
        />
        <EndCard title="Posez la première feuille" lead="Elle est transparente&nbsp;: vous ne gênerez personne." act={["Ouvrir une toile", "#haut"]} art={<Bird sheets={BIRD} className="mx-auto mb-6 w-72" />} />
      </main>
      <FootLine name="Calque" mark={mark} links={[["La toile", "#demo"], ["L’atelier", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Calque, ses clients et ses tarifs sont imaginaires&nbsp;; Inès, Tom et Oumar suivent un scénario. L’alignement des feuilles et les neuf couleurs, eux, sont calculés dans votre navigateur." />
    </div>
  );
}
