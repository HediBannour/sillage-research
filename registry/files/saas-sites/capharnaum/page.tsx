"use client";

import "@fontsource/dela-gothic-one/index.css";
import "@fontsource/b612/index.css";
import "@fontsource/b612/700.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#d8cfb8",
  card: "#efe9d9",
  ink: "#1d1a12",
  soft: "#565040",
  line: "#a99f85",
  tint: "#1c4fa1",
  onTint: "#ffffff",
  display: "'Dela Gothic One', 'Arial Black', sans-serif",
  text: "B612, Verdana, sans-serif",
  round: 0,
  press: 0,
  weight: 400,
  track: -0.02,
  lead: 1.08,
  size: 3,
  wide: 84,
};

// --- Six cents visiteurs, un seul carnet --------------------------------------
interface Soul {
  /** Son numéro de tirage, de 0 à 99 : il décide du bouton qu'il voit, toujours le même. */
  draw: number;
  /** Comment il est venu : 0 un ami, 1 une recherche, 2 par hasard, 3 n'a pas répondu. */
  from: number;
  read: boolean;
  shy: number;
  done: boolean;
}
const CROWD: readonly Soul[] = (() => {
  let seed = 42;
  const dice = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 600 }, () => {
    const way = dice();
    const from = way < 0.21 ? 0 : way < 0.46 ? 1 : way < 0.58 ? 2 : 3;
    return { draw: Math.floor(dice() * 100), from, read: dice() < 0.66, shy: dice() + (from === 0 ? -0.12 : 0), done: dice() < 0.74 };
  });
})();
/** Jusqu'où il va : 0 il passe, 1 il lit les prix, 2 il clique, 3 il s'inscrit. Le nouveau bouton intimide moins. */
const reach = ({ draw, read, shy, done }: Soul, share: number) => (!read ? 0 : shy > (draw < share ? 0.52 : 0.32) ? 1 : done ? 3 : 2);
const WAYS = ["Un ami", "Une recherche", "Par hasard"] as const;
const STEPS = ["Arrivés", "Ont lu les prix", "Ont cliqué", "Inscrits"] as const;

/** Un bonhomme en pixels. Plus il avance, plus il lève les bras. */
const doll = (x: number, y: number, step: number) => `M${x + 3} ${y}h4v4h-4zm-1 5h6v4h-6zm1 4h1v3h-1zm3 0h1v3h-1z${step > 1 ? "m2-7h1v4h-1z" : ""}${step > 2 ? "m-7 0h1v4h-1z" : ""}`;
const PAINT = ["#a99f85", "#565040", "#1d1a12", "#1c4fa1"] as const;
function Crowd({ steps, across, label }: { steps: readonly number[]; across: number; label: string }) {
  const rows = Math.ceil(steps.length / across);
  return (
    <svg viewBox={`0 0 ${across * 13} ${Math.max(1, rows) * 15}`} role="img" aria-label={label} shapeRendering="crispEdges" className="block w-full">
      {PAINT.map((paint, step) => <path key={paint} fill={paint} d={steps.map((one, i) => (one === step ? doll((i % across) * 13 + 1, Math.floor(i / across) * 15 + 1, step) : "")).join("")} />)}
      <path fill="#a99f85" d={steps.map((one, i) => (one < 0 ? `M${(i % across) * 13 + 5} ${Math.floor(i / across) * 15 + 11}h2v2h-2z` : "")).join("")} />
    </svg>
  );
}

// --- Le bureau ----------------------------------------------------------------
type Id = "read" | "crowd" | "button" | "funnel" | "poll" | "log";
interface Spot {
  id: Id;
  name: string;
  /** Sa place une fois rangée, au téléphone puis sur grand écran. */
  seat: string;
  /** L'écart quand rien n'est rangé, en pixels. */
  mess: readonly [number, number];
  /** Son icône : douze lignes de douze pixels, quatre par chiffre. */
  icon: string;
}
const SPOTS: readonly Spot[] = [
  { id: "read", name: "À lire", seat: "top-[166px] left-0 h-[300px] w-[95%] sm:max-xl:w-[26rem] xl:top-[352px] xl:left-0 xl:h-[454px] xl:w-[22.4%]", mess: [14, 12], icon: "3f820c20e2022fa2022fa2022e22023fe000" },
  { id: "button", name: "Interrupteur", seat: "top-[482px] left-[5%] h-[210px] w-[95%] sm:max-xl:right-0 sm:max-xl:left-auto sm:max-xl:w-[26rem] xl:top-[352px] xl:left-[23.4%] xl:h-[220px] xl:w-[23.2%]", mess: [-12, 26], icon: "0007fe80181e83f83f83f81e8017fe000000" },
  { id: "funnel", name: "Entonnoir", seat: "top-[708px] left-0 h-[410px] w-[96%] sm:max-xl:w-[26rem] xl:top-[352px] xl:left-[47.6%] xl:h-[454px] xl:w-[29.8%]", mess: [-34, -34], icon: "fff8014022041080900900900f0000060060" },
  { id: "crowd", name: "Visiteurs", seat: "top-[1134px] left-[3%] h-[224px] w-[97%] sm:max-xl:right-0 sm:max-xl:left-auto sm:max-xl:w-[26rem] xl:top-[6px] xl:left-[49%] xl:h-[326px] xl:w-[42.4%]", mess: [-46, 5], icon: "30c79e79e30c79efdfbdebde3de25225235a" },
  { id: "poll", name: "Sondage", seat: "top-[1374px] left-0 h-[400px] w-[95%] sm:max-xl:w-[26rem] xl:top-[352px] xl:left-[78.4%] xl:h-[454px] xl:w-[21.6%]", mess: [-52, 26], icon: "7fe8018f199981983180183180177e1400c0" },
  { id: "log", name: "Journal", seat: "top-[1790px] left-0 h-[226px] w-[88%] sm:max-xl:right-10 sm:max-xl:left-auto sm:max-xl:w-[26rem] xl:top-[580px] xl:left-[23.4%] xl:h-[226px] xl:w-[23.2%]", mess: [110, 44], icon: "fff801a7d901a01801a71901a0183d801fff" },
];
/** De la fenêtre du fond à celle du dessus. */
const PILE: readonly Id[] = ["log", "crowd", "funnel", "poll", "read", "button"];
/** Trois chiffres hexadécimaux font une ligne de douze pixels. */
const pixels = (icon: string) => (icon.match(/.{3}/g) ?? []).map((row, y) => [...Number.parseInt(row, 16).toString(2).padStart(12, "0")].map((bit, x) => (bit === "1" ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("");
const between = (value: number, low: number, high: number) => Math.max(Math.min(low, 0), Math.min(Math.max(high, 0), value));

function Desk({ children }: { children: ReactNode }) {
  const desk = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: Id; x: number; y: number; from: readonly [number, number]; room: readonly [number, number, number, number] } | null>(null);
  const [held, setHeld] = useState<Id | null>(null);
  const [moved, setMoved] = useState<Partial<Record<Id, readonly [number, number]>>>({});
  const [mess, setMess] = useState(true);
  const [stack, setStack] = useState<readonly Id[]>(PILE);
  const [shut, setShut] = useState<readonly Id[]>([]);
  const [on, setOn] = useState(true);
  const [share, setShare] = useState(20);
  const [way, setWay] = useState<number | null>(null);

  const steps = useMemo(() => CROWD.map((soul) => (way === null || soul.from === way ? reach(soul, on ? share : 0) : -1)), [on, share, way]);
  const many = STEPS.map((_, step) => steps.filter((one) => one >= step).length);
  /** Pour chaque bouton : combien de lecteurs l'ont vu, combien se sont inscrits. */
  const [old, fresh] = [false, true].map((side) => {
    const seen = CROWD.map((soul, i) => ({ soul, step: steps[i] ?? -1 })).filter(({ soul, step }) => step > 0 && soul.draw < (on ? share : 0) === side);
    const won = seen.filter(({ step }) => step === 3).length;
    return { seen: seen.length, won, rate: seen.length ? won / seen.length : 0 };
  }) as [Rate, Rate];
  const pooled = (old.won + fresh.won) / Math.max(1, old.seen + fresh.seen);
  const gap = (fresh.rate - old.rate) / (Math.sqrt(pooled * (1 - pooled) * (1 / Math.max(1, old.seen) + 1 / Math.max(1, fresh.seen))) || 1);
  const sure = old.seen > 29 && fresh.seen > 29 && Math.abs(gap) > 1.96;

  const raise = (id: Id) => setStack((last) => (last.at(-1) === id ? last : [...last.filter((one) => one !== id), id]));
  /** La place libre autour d'une fenêtre : elle ne sort jamais du bureau. Encore en route, elle finit d'abord son déplacement, sinon la mesure serait en retard. */
  const room = (el: Element) => {
    el.closest("section")?.getAnimations().forEach((one) => one.finish());
    const [a, b] = [el.closest("section")?.getBoundingClientRect(), desk.current?.getBoundingClientRect()];
    return a && b ? ([b.left - a.left, b.top - a.top, b.right - a.right, b.bottom - a.bottom] as const) : ([0, 0, 0, 0] as const);
  };
  const shift = (id: Id, from: readonly [number, number], x: number, y: number, [l, t, r, b]: readonly [number, number, number, number]) => setMoved((last) => ({ ...last, [id]: [from[0] + between(x, l, r), from[1] + between(y, t, b)] }));
  const grab = (id: Id, event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, x: event.clientX, y: event.clientY, from: moved[id] ?? [0, 0], room: room(event.currentTarget) };
    setHeld(id);
  };
  const pull = (event: PointerEvent) => {
    const { current: now } = drag;
    if (now) shift(now.id, now.from, event.clientX - now.x, event.clientY - now.y, now.room);
  };
  /** La fenêtre fermée emporte son bouton : le focus passe à l'icône qui la rouvre. */
  const close = (id: Id) => {
    setShut([...shut, id]);
    desk.current?.querySelector<HTMLButtonElement>(`[data-icon="${id}"]`)?.focus();
  };
  const drop = () => {
    drag.current = null;
    setHeld(null);
  };
  const keys = (id: Id, event: KeyboardEvent) => {
    if (event.key === "Escape") close(id);
    const way = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
    if (!way) return;
    event.preventDefault();
    shift(id, moved[id] ?? [0, 0], way[0] ?? 0, way[1] ?? 0, room(event.currentTarget));
  };
  const tidy = (next: boolean) => {
    setMess(!next);
    setMoved({});
    setShut([]);
  };
  useTour(desk, [[1500, () => setShare(50)], [1900, () => setWay(0)], [2300, () => setWay(null)], [900, () => tidy(true)]], 0.3);

  const inside: Record<Id, ReactNode> = {
    read: (
      <div className="flex h-full flex-col gap-4 leading-relaxed">
        <p><span className="max-xl:hidden">Qui vient, où ça coince, ce que l’on essaie, ce que les gens en disent. </span>Six fenêtres, un seul carnet de visites&nbsp;: touchez à l’une, les autres suivent.</p>
        <Go href="#debut" className="self-start">Ouvrir un compte</Go>
        <p className="mt-auto text-[0.9375rem] text-(--soft)">Une fenêtre se prend par sa barre. Au clavier&nbsp;: les flèches, puis Échap pour fermer.</p>
      </div>
    ),
    crowd: (
      <>
        <Crowd steps={steps} across={44} label={`${many[0]} visiteurs, dont ${many[3]} inscrits`} />
        <p className="mt-3 text-[0.9375rem] max-xl:hidden">Une main levée&nbsp;: la personne a cliqué. Deux&nbsp;: elle s’est inscrite.</p>
      </>
    ),
    button: (
      <div className="grid gap-2">
        <Flip label={<b>Nouveau bouton «&nbsp;Essayer&nbsp;»</b>} on={on} onChange={setOn} />
        <Dial label="Montré à" shown={`${share}\u00a0%`} value={share} min={0} max={100} step={5} onChange={setShare} className={on ? undefined : "opacity-50"} />
      </div>
    ),
    funnel: (
      <div className="flex h-full flex-col">
        <dl className="grid gap-2.5">
          {STEPS.map((name, step) => (
            <div key={name} className="grid grid-cols-[1fr_auto]">
              <dt>{name}</dt><dd className="font-bold tabular-nums">{many[step]}</dd>
              <dd aria-hidden className="col-span-2 mt-1 h-5 border-2 border-(--ink) bg-(--paper)"><div className="h-full bg-(--tint) transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${((many[step] ?? 0) / Math.max(1, many[0] ?? 1)) * 100}%` }} /></dd>
            </div>
          ))}
        </dl>
        <p aria-live="polite" className="mt-auto border-t-2 border-(--ink) pt-3 text-[0.9375rem] leading-snug">
          Ancien bouton&nbsp;: {old.won} sur {old.seen}. Nouveau&nbsp;: {fresh.won} sur {fresh.seen}. <b>{sure ? `${gap > 0 ? "Le nouveau gagne" : "L’ancien gagne"}, l’écart tient.` : "Trop peu de monde pour conclure."}</b>
        </p>
      </div>
    ),
    poll: (
      <div className="flex h-full flex-col">
        <p className="font-bold">Comment nous avez-vous connus&nbsp;?</p>
        <div className="mt-3 grid gap-2">
          {WAYS.map((name, i) => {
            const votes = CROWD.filter(({ from }) => from === i).length;
            return (
              <button key={name} type="button" aria-pressed={way === i} onClick={() => setWay(way === i ? null : i)} className={join(RING, "relative min-h-12 cursor-pointer overflow-hidden border-2 border-(--ink) px-3 text-start", way === i ? "bg-(--tint) text-(--on-tint)" : "bg-(--paper) hover:bg-(--card)")}>
                <span className="flex justify-between gap-3"><span>{name}</span><b className="tabular-nums">{votes}</b></span>
              </button>
            );
          })}
        </div>
        <p className="mt-auto pt-3 text-[0.9375rem] leading-snug text-(--soft)">{way === null ? "Choisissez une réponse\u00a0: tout le bureau ne montre plus que ces gens-là." : `Le bureau ne montre que «\u00a0${WAYS[way]}\u00a0». Appuyez encore pour revoir tout le monde.`}</p>
      </div>
    ),
    log: (
      <ol className="grid gap-1.5 text-[0.9375rem]">
        {steps.map((step, i) => ({ step, i })).filter(({ step }) => step >= 0).slice(-5).reverse().map(({ step, i }) => (
          <li key={i} className="flex gap-3 whitespace-nowrap"><span className="text-(--soft) tabular-nums">{`n°\u00a0${i + 1}`}</span>{["passe sans lire", "lit les prix, repart", "clique, hésite", "s’inscrit"][step]}</li>
        ))}
      </ol>
    ),
  };
  return (
    <div className="border-b-2 border-(--ink) bg-[conic-gradient(#cbc1a6_25%,#0000_0_50%,#cbc1a6_0_75%,#0000_0)] bg-[length:4px_4px] px-5 py-5 sm:px-8 xl:px-12">
      <div ref={desk} data-part="demo" id="demo" className="relative mx-auto h-[2220px] max-w-(--wide) scroll-mt-20 [--k:0.2] xl:h-[822px] xl:[--k:1]">
        {children}
        {SPOTS.map(({ id, name, seat, mess: [dx, dy] }) => {
          if (shut.includes(id)) return null;
          const [mx, my] = moved[id] ?? [0, 0];
          const top = stack.filter((one) => !shut.includes(one)).at(-1) === id;
          return (
            <section
              key={id}
              aria-label={name}
              onPointerDownCapture={() => raise(id)}
              onFocusCapture={() => raise(id)}
              style={{ zIndex: stack.indexOf(id) + 1, translate: `calc(var(--k) * ${mess ? dx : 0}px + ${mx}px) calc(var(--k) * ${mess ? dy : 0}px + ${my}px)` } as CSSProperties}
              className={join("absolute flex flex-col border-2 border-(--ink) bg-(--card) motion-reduce:transition-none", held === id ? "shadow-[10px_10px_0_rgb(29_26_18/0.3)]" : "shadow-[4px_4px_0_rgb(29_26_18/0.45)] transition-[translate,box-shadow] duration-600 ease-[cubic-bezier(0.3,1.2,0.4,1)]", seat)}
            >
              <header className="relative flex h-11 shrink-0 border-b-2 border-(--ink)">
                <span aria-hidden className={join("absolute inset-x-1 inset-y-2.5 bg-[repeating-linear-gradient(0deg,var(--ink)_0_1px,#0000_1px_4px)]", !top && "hidden")} />
                <button type="button" aria-label={`Fermer ${name}`} onClick={() => close(id)} className={join(RING, "-outline-offset-4! relative grid w-11 cursor-pointer place-items-center")}><span className="size-5 border-2 border-(--ink) bg-(--card) shadow-[0_0_0_3px_var(--card)]" /></button>
                <button
                  type="button"
                  aria-label={`${name}\u00a0: déplacer la fenêtre avec les flèches`}
                  onPointerDown={(event) => grab(id, event)}
                  onPointerMove={pull}
                  onPointerUp={drop}
                  onPointerCancel={drop}
                  onKeyDown={(event) => keys(id, event)}
                  className={join(RING, "-outline-offset-4! relative me-11 flex-1 cursor-grab touch-none select-none active:cursor-grabbing")}
                >
                  <b className="bg-(--card) px-3 py-1">{name}</b>
                </button>
              </header>
              <div className="min-h-0 flex-1 overflow-hidden p-4">{inside[id]}</div>
            </section>
          );
        })}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-center gap-x-3 gap-y-2 xl:inset-x-auto xl:top-0 xl:right-0 xl:bottom-auto xl:w-[7%] xl:flex-col xl:flex-nowrap xl:items-center xl:gap-0">
          {SPOTS.map(({ id, name, icon }) => (
            <button key={id} type="button" data-icon={id} onClick={() => { setShut(shut.filter((one) => one !== id)); raise(id); }} className={join(RING, "relative flex min-h-13 min-w-20 cursor-pointer flex-col items-center gap-1 text-[0.8125rem] leading-tight")}>
              <svg viewBox="0 0 12 12" aria-hidden shapeRendering="crispEdges" className="size-7 bg-(--card)"><path d={pixels(icon)} fill="#1d1a12" /></svg>
              <span className={join("px-1", shut.includes(id) ? "bg-(--ink) text-(--paper)" : "bg-(--paper)")}>{name}{shut.includes(id) && <span className="sr-only">, fenêtre fermée</span>}</span>
            </button>
          ))}
        </div>
        <Act kind="solid" onClick={() => tidy(mess || Object.keys(moved).length > 0 || shut.length > 0)} className="absolute right-0 bottom-[136px] z-20 xl:top-[276px] xl:right-auto xl:bottom-auto xl:left-0">{mess || Object.keys(moved).length > 0 || shut.length > 0 ? "Tout ranger" : "Remettre le bazar"}</Act>
      </div>
    </div>
  );
}
interface Rate {
  seen: number;
  won: number;
  rate: number;
}

// --- La question à trous --------------------------------------------------------
const WHO = [["tous les visiteurs", ""], ["ceux qui ont lu les prix", "etape >= 1"], ["ceux qui ont cliqué", "etape >= 2"], ["les inscrits", "etape = 3"]] as const;
const is = (column: string, value: string) => `${column} = '${value}'`;
const FROM = [["de partout", ""], ["par un ami", is("venu_par", "ami")], ["par une recherche", is("venu_par", "recherche")], ["par hasard", is("venu_par", "hasard")]] as const;
const SEEN = [["les deux boutons confondus", ""], ["l’ancien bouton", is("bouton", "ancien")], ["le nouveau bouton", is("bouton", "nouveau")]] as const;
/** On complète une phrase, on obtient des gens. La même question s'écrit en SQL, pour l'emporter ailleurs. */
function Question() {
  const [ask, setAsk] = useState<readonly [number, number, number]>([3, 1, 2]);
  const kept = CROWD.map((soul) => ({ soul, step: reach(soul, 50) })).filter(({ soul, step }) => step >= ask[0] && (!ask[1] || soul.from === ask[1] - 1) && (!ask[2] || soul.draw < 50 === (ask[2] === 2)));
  const where = [WHO[ask[0]]?.[1], FROM[ask[1]]?.[1], SEEN[ask[2]]?.[1]].filter(Boolean).join(" and ");
  const blank = (at: 0 | 1 | 2, label: string, options: readonly (readonly [string, string])[]) => (
    <select aria-label={label} value={ask[at]} onChange={(event) => { const next = Number(event.currentTarget.value); setAsk([at === 0 ? next : ask[0], at === 1 ? next : ask[1], at === 2 ? next : ask[2]]); }} className={join(RING, "field-sizing-content my-1 min-h-11 max-w-[calc(100%-0.6em)] cursor-pointer border-2 border-(--ink) bg-(--paper) px-2 font-[inherit] text-[1em] text-(--tint) shadow-[3px_3px_0_rgb(29_26_18/0.45)]")}>
      {options.map(([text], i) => <option key={text} value={i} className="text-[1rem]">{text}</option>)}
    </select>
  );
  return (
    <Part name="extra" tone="card" inner="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
      <div>
        <h2 className="font-(family-name:--display) text-[clamp(1.375rem,2.9vw,2.5rem)] leading-[1.5]">Montre-moi {blank(0, "Qui", WHO)} venus {blank(1, "Venus comment", FROM)} avec <span className="whitespace-nowrap">{blank(2, "Quel bouton", SEEN)}.</span></h2>
        <Lead className="mt-8">On pose sa question en français. La voici dans l’autre langue, à emporter où vous voulez&nbsp;:</Lead>
        <p className="mt-4 max-w-full border-s-4 border-(--tint) ps-4 font-[Commit_Mono,monospace] text-[1rem] leading-relaxed break-words">select count(*) from visites{where && ` where ${where}`};</p>
      </div>
      <div aria-live="polite">
        <p className="font-(family-name:--display) text-[clamp(5rem,12vw,10rem)] leading-[0.9] tracking-[-0.04em] tabular-nums">{kept.length}</p>
        <p className="mt-4 text-[1.125rem]">{kept.length > 1 ? "personnes" : "personne"} sur {CROWD.length}. {kept.length ? "Les voici." : "Le bureau est vide."}</p>
        <div className="mt-6">{kept.length > 0 && <Crowd steps={kept.map(({ step }) => step)} across={30} label={`${kept.length} personnes`} />}</div>
      </div>
    </Part>
  );
}

/** Une disquette, son volet et son étiquette. */
const Disk = ({ name, paint }: { name: string; paint: string }) => (
  <svg viewBox="0 0 120 120" aria-hidden shapeRendering="crispEdges" className="mx-auto w-3/4">
    <path d="M6 4h100l10 10v102H4V4z" fill={paint} />
    <path d="M30 4h58v36H30z" fill="#c9c3b2" />
    <path d="M66 9h14v26H66z" fill={paint} />
    <path d="M16 56h88v60H16z" fill="#fffdf5" />
    <path d="M16 56h88v7H16zM24 90h72v1H24zM24 101h72v1H24z" fill="#c4453c" />
    <text x="60" y="84" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1d1a12">{name}</text>
  </svg>
);

export function CapharnaumPage() {
  const mark = <svg viewBox="0 0 12 12" aria-hidden shapeRendering="crispEdges" className="size-7"><path d="M1 1h8v7H1z" fill="#1d1a12" /><path d="M2 3h6v4H2z" fill="#efe9d9" /><path d="M4 4h8v7H4z" fill="#1d1a12" /><path d="M5 6h6v4H5z" fill="#1c4fa1" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="relative min-h-svh overflow-x-clip text-balance">
      <NavBar name="Capharnaüm" mark={mark} links={[["Le bureau", "#demo"], ["Les disquettes", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un compte", "#debut"]} />
      <main>
        <section data-part="hero" className="relative">
          <Desk>
            <h1 className="relative font-(family-name:--display) text-[clamp(2.5rem,5.6vw,5.125rem)] leading-[1.02] tracking-[-0.035em] xl:w-[48%]">Un bazar où tout est branché</h1>
          </Desk>
        </section>
        <Question />
        <Strip
          title="Le reste tient dans une boîte de disquettes"
          lead="On n’en glisse qu’une à la fois. Celles qui restent dans la boîte ne se voient pas, et ne se paient pas."
          items={[
            { title: "Revoir la scène", text: "La visite rejouée comme elle s’est passée, sans le contenu des champs. On comprend enfin ce clic à côté.", figure: <Disk name="RELECTURE" paint="#1c4fa1" /> },
            { title: "Savoir ce qui casse", text: "Chaque erreur, avec la visite où elle est arrivée, et le nombre de personnes qu’elle a fait partir.", figure: <Disk name="PANNES" paint="#1d1a12" /> },
            { title: "Poser l’échelle", text: "Où les gens touchent, jusqu’où ils descendent. Une carte par page, le téléphone à part.", figure: <Disk name="CARTES" paint="#6d6248" /> },
            { title: "Emporter les cartons", text: "Vos données chez vous, tous les soirs, dans une base que vous ouvrez avec vos propres outils.", figure: <Disk name="ENTREPÔT" paint="#7a2f28" /> },
            { title: "Demander pourquoi", text: "Une seule question, au bon moment, à la bonne personne. Et jamais deux fois à la même.", figure: <Disk name="AVIS" paint="#2f5a45" /> },
          ]}
        />
        <PlanTable
          tone="card"
          title="Pour un garage, un immeuble ou une ville"
          heads={[{ name: "Garage", price: "0\u00a0€" }, { name: "Immeuble", price: "45\u00a0€" }, { name: "Ville", price: "280\u00a0€" }]}
          rows={[
            { label: "Évènements par mois", cells: ["1 million", "10 millions", "100 millions"] },
            { label: "Toutes les fenêtres du bureau", cells: [true, true, true] },
            { label: "Mémoire", cells: ["3 mois", "2 ans", "7 ans"] },
            { label: "L’évènement de trop", cells: ["On vous prévient", "On vous prévient", "On vous appelle"] },
            { label: "Hébergé chez vous", cells: [false, true, true] },
          ]}
          act="Ouvrir un compte"
          note="Tarifs d’exemple, par mois et hors taxes. Le garage suffit à la plupart des gens, et nous le leur disons."
        />
        <ProofWall
          title="Ils y retrouvent leurs petits"
          voices={[
            { text: "«\u00a0J’ai ouvert la fenêtre du sondage pour rire. On a changé la page d’accueil le lendemain.\u00a0»", who: "Rosa Delcourt", role: "Les Cartes de Rosa" },
            { text: "«\u00a0Avant\u00a0: quatre outils, quatre totaux différents. Maintenant\u00a0: un seul total, et il est faux de zéro.\u00a0»", who: "Yann Issa", role: "Pédalo" },
            { text: "«\u00a0Le nouveau bouton perdait. Je l’avais dessiné moi-même. J’ai fermé la fenêtre, puis je l’ai rouverte.\u00a0»", who: "Lina Mercier", role: "Atelier Soupape" },
            { text: "«\u00a0Mon associé range tout. Moi non. L’outil s’en moque.\u00a0»", who: "Hugo Bastide", role: "Fanfare et Fils" },
            { text: "«\u00a0On m’a demandé pourquoi c’était beige. J’ai répondu que c’était pour les yeux. C’est vrai, en plus.\u00a0»", who: "Fatou Noël", role: "Clinique du Vélo" },
          ]}
          note="Voix d’exemple&nbsp;: ces gens et leurs maisons sont inventés."
        />
        <FaqStack
          tone="card"
          title="Aide, puis à propos"
          items={[
            ["Pourquoi un bureau, et pas un tableau de bord\u00a0?", "Parce que l’on compare en posant les choses côte à côte. Un tableau de bord décide à votre place de ce qui va ensemble."],
            ["Suivez-vous mes visiteurs ailleurs\u00a0?", "Non. Un numéro tiré au sort par site, aucune adresse, aucun croisement. Si vos visiteurs refusent, ils ne sont pas comptés, et le total le dit."],
            ["Peut-on l’installer chez soi\u00a0?", "Oui, avec un fichier et une base Postgres. Comptez une après-midi, café compris."],
            ["Et si je ferme tout\u00a0?", "Les fenêtres se rouvrent d’un clic sur leur icône. Vos données, elles, s’effacent quand vous le demandez, et pas avant."],
          ]}
        />
        <EndCard title="Voulez-vous vraiment partir sans rien déranger&nbsp;?" lead="Un compte se crée avec une adresse. Aucune carte, aucune disquette." act={["Ouvrir un compte", "#haut"]} />
      </main>
      <FootGiant name="Capharnaüm" letter={0.8} links={[["Le bureau", "#demo"], ["Les disquettes", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Capharnaüm, ses clients, ses tarifs et ses six cents visiteurs sont imaginaires, tirés au sort une fois pour toutes. Les comptes sont vrais&nbsp;: chaque fenêtre recompte les mêmes six cents bonshommes, et l’écart entre les deux boutons passe un test de proportions." />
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

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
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

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
function Strip({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} className="overflow-hidden">
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul tabIndex={0} aria-label={title} className={join(RING, "-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8")}>
        {items.map((item) => (
          <li key={item.title} className="flex w-[min(82vw,24rem)] shrink-0 snap-start flex-col rounded-(--round) border border-(--line) bg-(--card) p-6">
            <div className="mb-6 min-w-0">{item.figure}</div>
            <h3 className="mt-auto text-[1.25rem] font-semibold">{item.title}</h3>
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
