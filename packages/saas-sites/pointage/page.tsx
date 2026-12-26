"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Steps } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavBar, type Way } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f6f5f4",
  ink: "#111111",
  soft: "#575553",
  line: "#dcd9d6",
  tint: "#d4145a",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', system-ui, sans-serif",
  text: "'Bricolage Grotesque Variable', system-ui, sans-serif",
  round: 12,
  press: 8,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 4,
};

// --- Le feutre --------------------------------------------------------------
type Line = readonly [number, number, number, number];
/** Un hasard à graine : le même trait garde le même tremblement d'un rendu à l'autre. */
const rough = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Un trait de feutre : l'épaisseur varie, les bords tremblent, le milieu se courbe un peu. */
function brush([x1, y1, x2, y2]: Line, wide: number, seed: number): string {
  const long = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (y1 - y2) / long;
  const uy = (x2 - x1) / long;
  const edge = (dir: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const away = Math.sin(t * Math.PI) * (rough(seed) - 0.5) * long * 0.07 + dir * (wide / 2) * (0.78 + 0.34 * rough(seed * 3.1 + i * 1.7 + dir * 9) + 0.22 * (1 - t) ** 6);
      const past = (i === 0 ? -1 : i === 8 ? 1 : 0) * wide * (0.1 + 0.3 * rough(seed * 1.3 + i + dir));
      return [x1 + ((x2 - x1) * (t * long + past)) / long + ux * away, y1 + ((y2 - y1) * (t * long + past)) / long + uy * away] as const;
    });
  const ring = [...edge(1), ...edge(-1).reverse()];
  const mid = (i: number) => {
    const [ax = 0, ay = 0] = ring[i % ring.length] ?? [];
    const [bx = 0, by = 0] = ring[(i + 1) % ring.length] ?? [];
    return `${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2).toFixed(1)}`;
  };
  return `M${mid(ring.length - 1)}${ring.map(([x, y], i) => `Q${x.toFixed(1)} ${y.toFixed(1)} ${mid(i)}`).join("")}z`;
}

/** Quatre façons de compter, trait par trait, dans l'ordre où la main les pose. */
interface Count {
  name: string;
  text: string;
  /** Combien par paquet, et la place d'un paquet. */
  by: number;
  wide: number;
  lines: readonly Line[];
}
const GATE: Count = { name: "Les bâtons barrés", text: "Quatre debout, le cinquième en travers. Celui des murs de prison au cinéma.", by: 5, wide: 122, lines: [[12, 4, 9, 96], [34, 7, 33, 98], [56, 3, 58, 95], [79, 7, 76, 96], [-6, 76, 100, 20]] };
const COUNTS: readonly Count[] = [
  GATE,
  { name: "Le carré", text: "Quatre côtés, une diagonale. En France, en Espagne et en Amérique latine, il compte les points aux cartes.", by: 5, wide: 122, lines: [[10, 6, 9, 94], [7, 8, 90, 6], [90, 7, 91, 94], [92, 93, 8, 95], [13, 90, 88, 12]] },
  { name: "Le caractère", text: "Zhèng, «\u00a0juste\u00a0», se trace en cinq traits. En Chine, au Japon et en Corée, un caractère fini vaut cinq.", by: 5, wide: 122, lines: [[10, 12, 92, 9], [51, 12, 50, 92], [53, 50, 86, 48], [24, 46, 25, 92], [2, 95, 100, 93]] },
  { name: "Le point et la ligne", text: "Quatre points, quatre côtés, deux diagonales\u00a0: dix. Les forestiers comptent ainsi les arbres.", by: 10, wide: 128, lines: [[4, 8, 15, 12], [85, 8, 96, 11], [4, 89, 15, 92], [85, 90, 96, 92], [12, 10, 90, 9], [91, 11, 90, 91], [90, 92, 11, 91], [10, 91, 11, 12], [13, 12, 88, 90], [88, 12, 13, 89]] },
];
/** Un nombre, tracé. Chaque trait se pose en arrivant ; au premier affichage, ils arrivent l'un après l'autre. */
function Strokes({ count, way = GATE, room = 0, className }: { count: number; way?: Count; room?: number; className?: string }) {
  const [first, setFirst] = useState(count);
  // Un trait effacé puis retracé n'attend plus son tour.
  if (count < first) setFirst(count);
  return (
    <svg viewBox={`-10 -6 ${Math.max(room, Math.ceil(count / way.by) * way.wide)} 112`} preserveAspectRatio="xMinYMid meet" aria-hidden className={join("fill-(--tint)", className)}>
      {Array.from({ length: count }, (_, i) => {
        const [x1, y1, x2, y2] = way.lines[i % way.by] ?? [0, 0, 0, 0];
        const at = Math.floor(i / way.by) * way.wide;
        const flat = Math.abs(x2 - x1) > Math.abs(y2 - y1);
        return (
          <path
            key={i}
            d={brush([x1 + at, y1, x2 + at, y2], 12.5, i * 7 + way.by)}
            style={{ transformOrigin: `${x2 < x1 ? "100%" : "0%"} ${y2 < y1 ? "100%" : "0%"}`, animationDelay: i < first ? `${200 + i * 38}ms` : "0ms" }}
            className={join("mix-blend-multiply [transform-box:fill-box] motion-reduce:animate-none", flat ? "animate-[pointage-across_260ms_cubic-bezier(0.3,0.8,0.3,1)_both]" : "animate-[pointage-down_200ms_cubic-bezier(0.3,0.8,0.3,1)_both]")}
          />
        );
      })}
    </svg>
  );
}

// --- La page qui devient formulaire -----------------------------------------
type Kind = "choice" | "number" | "stars" | "text" | "day";
interface Block {
  id: number;
  kind: Kind;
  ask: string;
  /** Les réponses à la première question qui font apparaître celle-ci. */
  when?: readonly number[];
}
const COMING = ["Oui", "Oui, avec des bottes", "Non, hélas"];
const START: readonly Block[] = [
  { id: 1, kind: "choice", ask: "Dimanche, on nettoie le canal. Vous venez\u00a0?" },
  { id: 2, kind: "number", ask: "Avec combien de paires de bras\u00a0?", when: [0, 1] },
  { id: 3, kind: "text", ask: "On vous garde une part de quoi\u00a0?", when: [2] },
];
const MENU: readonly { kind: Kind; name: string; hint: string; ask: string }[] = [
  { kind: "text", name: "Réponse courte", hint: "Une ligne", ask: "Un mot pour les retardataires\u00a0?" },
  { kind: "stars", name: "Note", hint: "De un à cinq", ask: "Et le café de l’an dernier, sur cinq\u00a0?" },
  { kind: "number", name: "Nombre", hint: "Plus ou moins", ask: "Combien de sacs apportez-vous\u00a0?" },
  { kind: "day", name: "Jour", hint: "De lundi à dimanche", ask: "S’il pleut, quel autre jour\u00a0?" },
];
const DAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const FIELD = join(RING, "h-12 w-full rounded-(--press) border-2 border-(--line) bg-(--paper) px-3.5 font-[inherit] text-[1.0625rem] placeholder:text-(--soft) hover:border-(--soft) focus-visible:border-(--ink)");
const CHIP = join(RING, "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border-2 px-3.5 text-[1.0625rem] transition-colors duration-150");

/** Les poignées à gauche d'un bloc : le signe d'une page qui se construit ligne à ligne. */
const Grip = () => <svg viewBox="0 0 16 24" aria-hidden className="absolute -start-7 top-3 h-5 w-3.5 fill-(--line) transition-colors duration-150 group-hover:fill-(--soft) max-lg:hidden">{[4, 12, 20].map((y) => <path key={y} d={`M3 ${y - 2}h3v3H3zM10 ${y - 2}h3v3h-3z`} />)}</svg>;

const bare = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function Editor() {
  const host = useRef<HTMLDivElement>(null);
  const base = useId();
  const [blocks, setBlocks] = useState(START);
  const [counts, setCounts] = useState<readonly number[]>([13, 9, 4]);
  const [coming, setComing] = useState(0);
  const [more, setMore] = useState<Readonly<Record<number, number>>>({ 2: 2 });
  const [typed, setTyped] = useState("");
  const [pick, setPick] = useState(0);
  const [sent, setSent] = useState(-1);
  const found = typed.startsWith("/") ? MENU.filter(({ name }) => bare(name).includes(bare(typed.slice(1)))) : [];
  const add = (block: Omit<Block, "id">) => {
    setBlocks((all) => [...all, { ...block, id: Math.max(...all.map(({ id }) => id)) + 1 }]);
    setTyped("");
    setPick(0);
  };
  const send = (of: number) => {
    setCounts((all) => all.map((n, i) => (i === of ? Math.min(60, n + 1) : n)));
    setSent(of);
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length) {
      event.preventDefault();
      setPick((pick + step + found.length) % found.length);
    } else if (event.key === "Escape") setTyped("");
    else if (event.key === "Enter") {
      // Entrée ajoute une question, elle n'envoie pas la réponse avec.
      event.preventDefault();
      const chosen = found[pick];
      if (chosen) add({ kind: chosen.kind, ask: chosen.ask });
      else if (typed.trim() && !typed.startsWith("/")) add({ kind: "text", ask: typed.trim() });
    }
  };
  useTour(host, [
    [2600, () => setComing(1)],
    [1300, () => send(1)],
    [2000, () => setComing(2)],
    [1700, () => setTyped("/")],
    [800, () => setPick(1)],
    [800, () => add({ kind: "stars", ask: MENU[1]?.ask ?? "" })],
    [700, () => setMore((all) => ({ ...all, 4: 4 }))],
    [1100, () => send(2)],
  ], 0.25);

  const answer = ({ id, kind, ask }: Block): ReactNode => {
    const value = more[id] ?? 0;
    const put = (next: number) => setMore({ ...more, [id]: next });
    if (kind === "choice")
      return (
        <div role="radiogroup" aria-label={ask} className="flex flex-wrap gap-2">
          {COMING.map((name, i) => (
            <button key={name} type="button" role="radio" aria-checked={i === coming} tabIndex={i === coming ? 0 : -1} onClick={() => setComing(i)} onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
              if (!step) return;
              e.preventDefault();
              const next = (coming + step + 3) % 3;
              setComing(next);
              e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }} className={join(CHIP, i === coming ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) hover:border-(--ink)")}>
              <svg viewBox="0 0 20 20" aria-hidden className="size-5"><circle cx="10" cy="10" r="8" className="fill-none stroke-current stroke-2" />{i === coming && <path d={brush([5, 9, 9, 15], 3.4, 3) + brush([9, 15, 18, 1], 3.4, 5)} className="fill-(--tint) stroke-(--paper) stroke-[0.6]" />}</svg>
              {name}
            </button>
          ))}
        </div>
      );
    if (kind === "number")
      return (
        <div className="flex w-fit items-center rounded-(--press) border-2 border-(--line)">
          <button type="button" aria-label="Un de moins" onClick={() => put(Math.max(0, value - 1))} className={join(RING, "size-11 cursor-pointer text-[1.375rem]")}>−</button>
          <output aria-live="polite" className="w-10 text-center text-[1.25rem] font-bold tabular-nums">{value}</output>
          <button type="button" aria-label="Un de plus" onClick={() => put(Math.min(20, value + 1))} className={join(RING, "size-11 cursor-pointer text-[1.375rem]")}>+</button>
        </div>
      );
    if (kind === "stars")
      return (
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} sur 5`} aria-pressed={n === value} onClick={() => put(n)} className={join(RING, "grid size-11 cursor-pointer place-items-center rounded-(--press)")}>
              <svg viewBox="0 0 40 40" className={join("size-8 transition-colors duration-150", n <= value ? "fill-(--tint)" : "fill-(--line)")}>{[[20, 3, 20, 37], [5, 12, 35, 29], [35, 11, 5, 29]].map(([a = 0, b = 0, c = 0, d = 0], i) => <path key={i} d={brush([a, b, c, d], 6.5, n * 3 + i)} />)}</svg>
            </button>
          ))}
        </div>
      );
    if (kind === "day") return <div className="flex flex-wrap gap-1.5">{DAYS.map((day, i) => <button key={day} type="button" aria-pressed={i + 1 === value} onClick={() => put(i + 1)} className={join(CHIP, "px-3!", i + 1 === value ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) hover:border-(--ink)")}>{day}</button>)}</div>;
    return <input aria-label={ask} placeholder="La réponse s’écrit ici" className={FIELD} />;
  };

  return (
    <div ref={host} id="demo" data-part="demo" className="grid scroll-mt-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.12fr_1fr]">
      <div className="px-5 pt-10 pb-12 sm:px-12 lg:ps-[max(3.5rem,calc((100vw-76rem)/2+1.5rem))] lg:pt-14">
        <div className="mx-auto max-w-2xl lg:mx-0">
          <div className="group relative"><Grip /><h1 className="font-(family-name:--display) text-[clamp(2.875rem,5.6vw,5rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em] [font-stretch:84%]">Un formulaire s’écrit comme une page</h1></div>
          <p className="group relative mt-5 text-[1.125rem] leading-relaxed text-(--soft)"><Grip />Vous écrivez, les questions se posent toutes seules. Celle-ci est vraie&nbsp;: répondez, puis regardez les bâtons.</p>
          <form onSubmit={(e) => { e.preventDefault(); send(coming); }} className="mt-7">
            {blocks.map((block) => {
              const shown = !block.when || block.when.includes(coming);
              return (
                <div key={block.id} inert={!shown} className={join("grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none starting:grid-rows-[0fr] starting:opacity-0", shown ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                  <div className="-mx-4 min-h-0 overflow-hidden px-4 lg:-mx-8 lg:px-8">
                    <div className={join("group relative pb-5", block.when && "border-s-[3px] border-(--tint) ps-4")}>
                      <Grip />
                      {block.when && <p className="text-[0.9375rem] text-(--tint)">Seulement si on répond {block.when.includes(2) ? "non" : "oui"}</p>}
                      <div className="flex items-center gap-2">
                        <textarea aria-label="Intitulé de la question" rows={1} value={block.ask} onChange={(e) => { const ask = e.currentTarget.value.replace(/\n/g, " "); setBlocks(blocks.map((one) => (one.id === block.id ? { ...one, ask } : one))); }} className={join(RING, "min-h-11 w-full min-w-0 resize-none rounded-[4px] bg-transparent py-2 font-[inherit] text-[1.1875rem] leading-[1.45] font-bold [field-sizing:content]")} />
                        {block.id > 3 && <button type="button" aria-label={`Retirer «\u00a0${block.ask}\u00a0»`} onClick={() => { setBlocks(blocks.filter(({ id }) => id !== block.id)); setMore({ ...more, [block.id]: 0 }); }} className={join(RING, "size-11 shrink-0 cursor-pointer rounded-(--press) text-[1.375rem] text-(--soft) hover:bg-(--card)")}>×</button>}
                      </div>
                      <div className="mt-1.5">{answer(block)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="group relative">
              <Grip />
              <input value={typed} onChange={(e) => { setTyped(e.currentTarget.value); setPick(0); }} onKeyDown={press} role="combobox" aria-label="Ajouter une question" aria-expanded={found.length > 0} aria-controls={`${base}-menu`} aria-activedescendant={found.length ? `${base}-${pick}` : undefined} autoComplete="off" placeholder="Tapez / pour ajouter une question" className={join(RING, "h-12 w-full rounded-[4px] bg-transparent font-[inherit] text-[1.1875rem] caret-(--tint) placeholder:text-(--soft)")} />
              <ul id={`${base}-menu`} role="listbox" aria-label="Types de question" className={join("absolute start-0 bottom-[calc(100%+0.25rem)] z-20 w-full max-w-sm rounded-(--round) border-2 border-(--ink) bg-(--paper) p-1.5", !found.length && "hidden")}>
                {found.map(({ kind, name, hint, ask }, i) => (
                  <li key={kind} id={`${base}-${i}`} role="option" aria-selected={i === pick} onPointerEnter={() => setPick(i)} onPointerDown={(e) => { e.preventDefault(); add({ kind, ask }); }} className={join("flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-(--press) px-3", i === pick && "bg-(--ink) text-(--paper)")}><b className="font-semibold">{name}</b><span className="text-[0.9375rem]">{hint}</span></li>
                ))}
              </ul>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3"><Act type="submit" className="min-h-12! px-6! text-[1.0625rem]!">Envoyer ma réponse</Act><Go kind="bare" href="#debut">Écrire le mien</Go></div>
          </form>
        </div>
      </div>

      {/* Le mur : trois réponses, comptées au feutre. Le dernier trait vient de se poser. */}
      <div className="flex flex-col justify-center gap-y-8 border-(--line) bg-(--card) px-5 py-12 max-lg:border-t sm:px-12 lg:border-s lg:pe-[max(3rem,calc((100vw-76rem)/2))]">
        {COMING.map((name, i) => (
          <div key={name}>
            <p className="flex items-baseline justify-between gap-4 text-[1.1875rem] font-semibold"><span>{name}{sent === i && <span className="ms-3 rounded-full bg-(--ink) px-2.5 py-0.5 text-[0.9375rem] text-(--paper)">vous</span>}</span><span className="text-[1.75rem] font-extrabold tabular-nums">{counts[i]}</span></p>
            <Strokes count={counts[i] ?? 0} room={366} className="mt-1 h-[clamp(6rem,17vh,10.5rem)] w-full" />
          </div>
        ))}
        <p role="status" className="border-t-2 border-(--ink) pt-4 text-[1.0625rem]"><b>{counts.reduce((a, b) => a + b, 0)} réponses</b>, dont {(counts[0] ?? 0) + (counts[1] ?? 0)} qui viennent. {sent >= 0 ? `La vôtre est posée\u00a0: «\u00a0${COMING[sent] ?? ""}\u00a0».` : "Il manque la vôtre."}</p>
      </div>
    </div>
  );
}

/** Le même nombre, compté dans quatre endroits du monde. */
function Hands() {
  const [n, setN] = useState(23);
  return (
    <Part name="extra" id="compter" tone="card">
      <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <div><Title>On ne compte pas partout pareil</Title><Lead className="mt-5">Choisissez votre main dans les réglages&nbsp;: les résultats se tracent comme vous comptez chez vous.</Lead></div>
        <Dial label="Réponses reçues" shown={String(n)} value={n} min={1} max={30} onChange={setN} />
      </div>
      <ul className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line) md:grid-cols-2">
        {COUNTS.map((way) => (
          <li key={way.name} className="flex flex-col bg-(--paper) p-6 sm:p-8">
            <Strokes count={n} way={way} room={way.by === 10 ? 388 : 732} className="h-24 w-full sm:h-28" />
            <h3 className="mt-6 text-[1.375rem] font-bold">{way.name}</h3>
            <p className="mt-1 max-w-[30em] text-[1.0625rem] leading-relaxed text-(--soft)">{way.text}</p>
            <p className="mt-3 font-semibold tabular-nums">{Math.floor(n / way.by)} × {way.by}{n % way.by > 0 && ` + ${n % way.by}`} = {n}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}

const MARK = (
  <svg viewBox="-10 -6 122 112" aria-hidden className="h-6 w-6.5 fill-(--tint)">{GATE.lines.map((one, i) => <path key={i} d={brush(one, 15, i * 7 + 5)} />)}</svg>
);
/** Trois croquis au feutre, un par étape. */
const sketch = (lines: readonly Line[], pink: readonly Line[]) => (
  <svg viewBox="0 0 160 100" aria-hidden className="h-28 w-auto">
    <g className="fill-(--ink)">{lines.map((one, i) => <path key={i} d={brush(one, 5, i + 3)} />)}</g>
    <g className="fill-(--tint)">{pink.map((one, i) => <path key={i} d={brush(one, 8, i + 9)} />)}</g>
  </svg>
);
const LINKS: readonly Way[] = [["La page", "#demo"], ["Comment ça marche", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]];

export function PointagePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="pointage" precedence="low">{"@keyframes pointage-down{from{scale:1 0}}@keyframes pointage-across{from{scale:0 0.4}}"}</style>
      <NavBar name="Pointage" mark={MARK} links={LINKS} act={["Écrire le mien", "#debut"]} />
      <main>
        <section data-part="hero"><Editor /></section>

        <Steps
          title="Du brouillon au compte rond"
          items={[
            { title: "Écrivez", text: "Une phrase par ligne. La barre oblique propose le reste\u00a0: une note, un nombre, un jour, une réponse courte.", figure: sketch([[14, 20, 96, 18], [14, 40, 120, 42], [14, 62, 70, 60]], [[96, 86, 118, 52]]) },
            { title: "Envoyez", text: "Un lien, un code à scanner, ou la page posée dans la vôtre. Personne ne crée de compte pour répondre.", figure: sketch([[12, 24, 90, 22], [90, 22, 91, 78], [91, 78, 12, 80], [12, 80, 12, 24], [13, 25, 52, 54], [52, 54, 90, 23]], [[104, 50, 146, 49], [132, 36, 147, 49], [147, 50, 131, 64]]) },
            { title: "Comptez", text: "Chaque réponse pose un trait. Le tableau des détails se télécharge en CSV, le mur se montre à tout le monde.", figure: sketch([[12, 92, 150, 90]], [[30, 12, 28, 80], [52, 14, 52, 82], [74, 10, 76, 80], [98, 14, 96, 80], [14, 66, 122, 28]]) },
          ]}
        />

        <Hands />

        <ProofNames say="Ils comptent sur vos réponses" names={["Régie du Canal", "Chorale Mistoufle", "Collège du Halage", "AMAP du Vallon", "Salon Bertille", "Rugby Trois-Ponts"]} note="Noms inventés pour cette page." />

        <PlanSingle
          tone="ink"
          title="Le tarif, sans barrer personne"
          price="0&nbsp;€"
          per="questions et réponses sans limite"
          lead="Tant que le formulaire porte notre petite marque. Pour l’enlever, écrire à votre nom et recevoir des pièces jointes lourdes, c’est 18&nbsp;€ par mois."
          points={["Conditions, calculs et pages de fin", "Résultats en bâtons, en liste ou en CSV", "Réponses gardées dans l’Union européenne", "Effacement automatique, à la date que vous fixez"]}
          act="Écrire le mien"
          note="Hors taxes. Une seule offre payante, une seule facture, que vous soyez un ou douze à écrire."
        />

        <FaqLines
          title="Avant le premier trait"
          items={[
            ["Combien de questions puis-je poser\u00a0?", "Autant que vous voulez. Au-delà de dix, on vous dira gentiment que les gens ferment la page."],
            ["Comment marche une condition\u00a0?", "On écrit «\u00a0seulement si on répond oui\u00a0» au-dessus d’une question. Les autres ne la voient jamais, et leur page est plus courte."],
            ["Peut-on répondre deux fois\u00a0?", "Vous choisissez\u00a0: une fois par lien, une fois par appareil, ou autant qu’on veut pour un sondage de couloir."],
            ["Et sans souris\u00a0?", "Tout se fait au clavier\u00a0: la barre oblique, les flèches, Entrée. Les formulaires se lisent aussi avec un lecteur d’écran."],
          ]}
        />

        <EndPoster
          tone="card"
          // Une espace insécable : toujours trois lignes, donc toujours la place des bâtons à droite.
          title={"Et vous, vous\u00a0serez combien\u00a0?"}
          act={["Écrire le mien", "#demo"]}
          art={<Strokes count={5} className="pointer-events-none absolute end-0 -bottom-16 size-[min(22rem,25vw)] -rotate-3 max-sm:hidden" />}
        />
      </main>
      <FootLine name="Pointage" mark={MARK} links={LINKS} note="Page de démonstration. Pointage, ses utilisateurs et son tarif sont imaginaires, le canal attend toujours. Le formulaire du haut fonctionne, mais rien ne quitte votre écran. Les quatre façons de compter existent." />
    </div>
  );
}
