"use client";

import "@fontsource-variable/gabarito/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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

/** Un cadre centré, qui reprend un dessin du haut de la page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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
