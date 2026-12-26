"use client";

import { useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#f6f3fa",
  card: "#ffffff",
  ink: "#22103f",
  soft: "#5d4d79",
  line: "#d6cce6",
  tint: "#3b1c6b",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, Georgia, serif",
  text: "'Newsreader Variable', Newsreader, Georgia, serif",
  round: 6,
  press: 4,
  weight: 460,
  track: -0.03,
  lead: 1.02,
  size: 4,
};
const MONO = "font-['Martian_Mono_Variable',ui-monospace,monospace] tracking-[-0.05em]";
/** La page sous la lampe : la peau s'éclaire en bleu, l'encre d'avant ressort en rouge sombre. */
const UNDER = { "--paper": "#cfe0ff", "--card": "#e2ecff", "--ink": "#5a0a24", "--soft": "#7b2c47", "--line": "#9db3ec", background: "radial-gradient(circle at 60% 40%,#f1f7ff,#cfe0ff 55%,#a9bffb)", color: "#5a0a24" } as CSSProperties;

// --- Les formules -----------------------------------------------------------
type Fetch = (name: string) => number;
type Sum = (get: Fetch) => number;
interface Written {
  value: number;
  needs: readonly string[];
  /** Le rang dans la vague : une ligne attend celles qu'elle lit. */
  depth: number;
  error?: string;
}
const plain = (word: string) => word.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Le signe des milliers et celui des décimales, dans la langue de la page : un nombre se relit comme il s'affiche. */
const [GROUP = " ", POINT = ","] = (1000.5).toLocaleString("fr-FR").replace(/\d/g, "");
const GROUPS = new RegExp(`(\\d)[\\s${GROUP}](?=\\d{3}(?!\\d))`, "g");
/** Une formule devient un calcul et la liste de ce qu'elle lit. Un petit lecteur à la main : rien n'est exécuté à l'aveugle. */
function compile(formula: string): { needs: string[]; run: Sum } {
  const bits = formula.replace(GROUPS, "$1").match(/\d+(?:[.,]\d+)?|[\p{L}_][\p{L}\d_]*|\S/gu) ?? [];
  const needs: string[] = [];
  let at = 0;
  const level = (signs: Record<string, (a: number, b: number) => number>, below: () => Sum) => (): Sum => {
    let left = below();
    for (let act = signs[bits[at] ?? ""]; act; act = signs[bits[at] ?? ""]) {
      at++;
      const [a, b, both] = [left, below(), act];
      left = (get) => both(a(get), b(get));
    }
    return left;
  };
  const atom = (): Sum => {
    const bit = bits[at++];
    if (bit === undefined) throw new Error("La formule s’arrête trop tôt.");
    if (/^\d/.test(bit)) return () => Number(bit.replace(POINT, "."));
    if (/^[\p{L}_]/u.test(bit)) {
      needs.push(plain(bit));
      return (get) => get(plain(bit));
    }
    if (bit === "-" || bit === "−") {
      const one = atom();
      return (get) => -one(get);
    }
    if (bit !== "(") throw new Error(`«\u00a0${bit}\u00a0» n’a pas sa place ici.`);
    const inside = sum();
    if (bits[at++] !== ")") throw new Error("Il manque une parenthèse.");
    return inside;
  };
  const divide = (a: number, b: number) => {
    if (b === 0) throw new Error("On ne divise pas par zéro.");
    return a / b;
  };
  const times = level({ "*": (a, b) => a * b, "×": (a, b) => a * b, "/": divide, "÷": divide }, atom);
  const sum: () => Sum = level({ "+": (a, b) => a + b, "-": (a, b) => a - b, "−": (a, b) => a - b }, times);
  const run = sum();
  if (at < bits.length) throw new Error(`«\u00a0${bits[at]}\u00a0» n’a pas sa place ici.`);
  return { needs, run };
}

const LINES = [
  ["couverts", "46", "par jour"], ["ticket", "14", "€"], ["jours", "22", "par mois"], ["recette", "couverts × ticket × jours", "€"], ["matières", "recette × 0,31", "€"],
  ["salaires", "5\u00a0200", "€"], ["loyer", "1\u00a0650", "€"], ["reste", "recette − matières − salaires − loyer", "€"], ["four", "9\u00a0800", "€"], ["mois", "four / reste", "mois"],
] as const;
const NAMES = LINES.map(([name]) => plain(name));
const FIRST: readonly string[] = LINES.map(([, formula]) => formula);

/** Chaque ligne passe après celles qu'elle lit, dans l'ordre où elles se découvrent. */
function settle(formulas: readonly string[]): Map<string, Written> {
  const done = new Map<string, Written>();
  const visit = (name: string, path: readonly string[]): Written => {
    const known = done.get(name);
    if (known) return known;
    if (path.includes(name)) throw new RangeError(`${[...path.slice(path.indexOf(name)), name].join(", ")}\u00a0: ces lignes se lisent en rond.`);
    const at = NAMES.indexOf(name);
    if (at < 0) throw new Error(`«\u00a0${name}\u00a0» n’existe pas dans ce carnet.`);
    let made: Written;
    try {
      const { needs, run } = compile(formulas[at] ?? "");
      const above = needs.map((need) => visit(need, [...path, name]));
      made = { value: run((need) => done.get(need)?.value ?? 0), needs, depth: Math.max(-1, ...above.map((one) => one.depth)) + 1 };
    } catch (problem) {
      // Une boucle se signale sur la ligne d'où l'on est parti, les autres fautes sur la leur.
      if (problem instanceof RangeError && path.length) throw problem;
      made = { value: Number.NaN, needs: [], depth: 0, error: problem instanceof Error ? problem.message : "Illisible." };
    }
    done.set(name, made);
    return made;
  };
  for (const name of NAMES) visit(name, []);
  return done;
}
const shown = (value: number, unit: string) => {
  if (!Number.isFinite(value)) return "?";
  // Un repas à 14,50 € garde ses centimes ; un loyer n'en a pas besoin.
  const cents = unit === "€" && Math.abs(value) < 100 && !Number.isInteger(value);
  const said = value.toLocaleString("fr-FR", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : unit === "€" ? 0 : 1 });
  return unit === "€" ? `${said}\u00a0€` : said;
};

// --- Le carnet --------------------------------------------------------------
const TALL = 74;
/** Tout ce qui alimente une ligne, ou tout ce qu'elle nourrit, de proche en proche. */
function reach(from: string, map: Map<string, Written>, up: boolean): Set<string> {
  const met = new Set<string>();
  const walk = (name: string) => {
    for (const next of up ? (map.get(name)?.needs ?? []) : NAMES.filter((one) => map.get(one)?.needs.includes(name)))
      if (!met.has(next)) walk((met.add(next), next));
  };
  walk(from);
  return met;
}

function Notebook() {
  const host = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState<readonly (readonly string[])[]>([FIRST]);
  const [draft, setDraft] = useState(FIRST);
  const [chosen, setChosen] = useState("couverts");
  const [under, setUnder] = useState<number | null>(null);
  const ages = useMemo(() => past.map(settle), [past]);
  const formulas = under === null ? draft : (past[under] ?? draft);
  const now = useMemo(() => settle(formulas), [formulas]);
  const saved = past.at(-1) === draft;
  const before = saved ? ages.at(-2) : ages.at(-1);
  const moved = before ? NAMES.filter((name, i) => !Object.is(before.get(name)?.value, now.get(name)?.value) || (past.at(saved ? -2 : -1)?.[i] ?? "") !== formulas[i]) : [];
  const [reads, feeds] = [reach(chosen, now, true), reach(chosen, now, false)];
  const wrong = NAMES.map((name) => now.get(name)?.error).find(Boolean);

  const write = (name: string, formula: string) => setDraft((all) => all.map((one, i) => (NAMES[i] === name ? formula : one)));
  /** La visite a passé la lampe : au premier geste, le carnet redevient celui où l'on écrit. */
  const lent = useRef(false);
  const back = () => {
    if (!lent.current) return;
    lent.current = false;
    setUnder(null);
  };
  const keep = () => setPast((all) => (all.at(-1)?.join("|") === draft.join("|") ? all : [...all, draft]));
  useTour(host, [
    [1500, () => write("couverts", "5")],
    [200, () => write("couverts", "52")],
    [700, keep],
    [2100, () => { setChosen("matieres"); write("matieres", "recette × 0,2"); }],
    [240, () => write("matieres", "recette × 0,28")],
    [700, keep],
    [2200, () => { lent.current = true; setUnder(0); }],
    [2600, back],
  ], 0.3);

  const say = (name: string) => shown(now.get(name)?.value ?? Number.NaN, LINES[NAMES.indexOf(name)]?.[2] ?? "");
  const live = (name: string) => <b key={`${name} ${say(name)}`} className="font-semibold whitespace-nowrap underline decoration-(--line) decoration-2 underline-offset-4 transition-opacity duration-500 starting:opacity-0">{say(name)}</b>;
  const months = now.get("mois")?.value ?? Number.NaN;
  // Des mois illisibles suffisent à faire attendre la lettre.
  const rest = Number.isNaN(months) ? Number.NaN : (now.get("reste")?.value ?? Number.NaN);
  return (
    <div ref={host} onPointerDownCapture={back} onKeyDownCapture={back} className="grid items-start gap-6 lg:grid-cols-[1fr_23rem]">
      <div style={under === null ? undefined : UNDER} className="relative overflow-hidden rounded-(--round) border border-(--line) bg-(--card) transition-[background-color] duration-500 motion-reduce:transition-none">
        {/* Les fils de la marge : qui lit qui. Pointillés vers ce que la ligne lit, trait plein vers ce qu'elle nourrit. */}
        <svg aria-hidden viewBox={`0 0 80 ${TALL * NAMES.length}`} preserveAspectRatio="none" className="absolute inset-y-0 start-0 h-full w-12 fill-none sm:w-20">
          {NAMES.flatMap((name, to) =>
            (now.get(name)?.needs ?? []).map((need) => {
              const from = NAMES.indexOf(need);
              const [y, end] = [(from + 0.5) * TALL - 5, (to + 0.5) * TALL + 5];
              const bow = 80 - Math.min(74, 12 + Math.abs(to - from) * 8.5);
              const fed = need === chosen || feeds.has(need);
              const read = name === chosen || reads.has(name);
              return <path key={`${need}-${name}`} d={`M80 ${y}C${bow} ${y} ${bow} ${end} 80 ${end}`} vectorEffect="non-scaling-stroke" strokeDasharray={read ? "2 5" : undefined} strokeLinecap="round" className={join("transition-[stroke] duration-300", fed || read ? "stroke-(--ink) [stroke-width:2px]" : "stroke-(--line) [stroke-width:1.5px]")} />;
            }),
          )}
        </svg>
        <ol aria-label="Les lignes du carnet">
          {LINES.map(([title, , unit], i) => {
            const name = NAMES[i] ?? title;
            const line = now.get(name);
            const text = say(name);
            const ghost = under === null ? [...ages].reverse().map((age) => shown(age.get(name)?.value ?? Number.NaN, unit)).find((old) => old !== text) : undefined;
            return (
              <li key={name} style={{ height: TALL }} className={join("relative grid grid-cols-[1fr_auto] content-center items-center gap-x-3 border-b border-(--line) ps-14 pe-3 last:border-0 sm:grid-cols-[6rem_1fr_9.5rem] sm:gap-x-4 sm:ps-23 sm:pe-6", name === chosen && "bg-[color-mix(in_oklab,var(--tint)_6%,transparent)]")}>
                <label htmlFor={`carnet-${name}`} className="text-[1.0625rem] leading-none font-semibold">{title}</label>
                <input
                  id={`carnet-${name}`}
                  value={formulas[i]}
                  readOnly={under !== null}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={Boolean(line?.error)}
                  onFocus={() => setChosen(name)}
                  onChange={(event) => write(name, event.currentTarget.value)}
                  onBlur={keep}
                  onKeyDown={(event) => event.key === "Enter" && keep()}
                  className={join(RING, MONO, "-ms-2 h-11 w-[calc(100%+0.5rem)] min-w-0 self-start rounded-(--press) border border-transparent bg-transparent px-2 text-[1rem] text-ellipsis hover:border-(--line) focus:border-(--tint) focus:bg-(--card) max-sm:col-span-2 max-sm:row-start-2 sm:self-auto")}
                />
                <p className="relative flex items-baseline justify-end gap-2.5 text-end whitespace-nowrap sm:h-full sm:flex-col sm:items-end sm:justify-center sm:gap-0">
                  {ghost && <span className="text-[0.9375rem] leading-none text-(--soft) opacity-80"><span className="sr-only">avant&nbsp;: </span><s className="decoration-(--soft)">{ghost}</s></span>}
                  <span key={text} style={{ transitionDelay: `${(line?.depth ?? 0) * 170}ms` }} className="text-[1.375rem] leading-tight font-medium tracking-[-0.02em] tabular-nums transition-[clip-path] sm:text-[1.625rem] duration-500 [clip-path:inset(0_0_0_0)] starting:[clip-path:inset(0_100%_0_0)] motion-reduce:transition-none">{text}</span>
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid gap-5 lg:sticky lg:top-6">
        <div style={under === null ? undefined : UNDER} className="rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.25rem] leading-[1.5]">
          <p>Chère Solène,</p>
          <p className="mt-3">
            à {live("couverts")} couverts par jour et {live("ticket")} le repas, la cantine encaisse {live("recette")} par mois.{" "}
            {Number.isNaN(rest) ? "Une ligne du carnet ne se lit pas\u00a0: la suite attend." : rest > 0 ? <>Tout payé, il reste {live("reste")}. Le four à {live("four")} est remboursé en {Math.ceil(months).toLocaleString("fr-FR")} mois.</> : <>Tout payé, il manque {shown(-rest, "€")} chaque mois. Le four attendra.</>}
          </p>
        </div>
        <p role="status" className="text-[1.0625rem] leading-snug">
          {wrong ?? (under !== null ? `Vous lisez la version ${under + 1}, sous la lampe.` : moved.length ? `${moved.length} ${moved.length > 1 ? "lignes récrites" : "ligne récrite"}, ${NAMES.length - moved.length} ${NAMES.length - moved.length > 1 ? "intactes" : "intacte"}.` : "Changez un chiffre à gauche. Une formule se récrit aussi.")}
        </p>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-[1rem] text-(--soft)">{([["2 5", "ce que la ligne lit"], ["", "ce qu’elle nourrit"]] as const).map(([dash, text]) => <span key={text} className="flex items-center gap-2"><svg viewBox="0 0 28 4" aria-hidden className="w-7 stroke-(--ink) stroke-2"><path d="M1 2h26" strokeDasharray={dash} strokeLinecap="round" /></svg>{text}</span>)}</p>
        {past.length > 1 ? (
          <div className="border-t border-(--line) pt-4">
            <Dial label="Passer la lampe" shown={under === null ? "aujourd’hui" : `version ${under + 1} sur ${past.length}`} value={under ?? past.length - 1} min={0} max={past.length - 1} onChange={(value) => setUnder(value === past.length - 1 ? null : value)} />
            <Act kind="line" disabled={under === null} onClick={() => { if (under === null) return; const old = past[under] ?? FIRST; setDraft(old); setPast((all) => [...all, old]); setUnder(null); }} className="mt-1 w-full disabled:cursor-default disabled:opacity-50">Reprendre cette version</Act>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// --- La peau du haut de page ------------------------------------------------
/** Notre premier jet, celui que nous avons gratté. */
const SCRAPED = "Palimpseste est la plateforme nouvelle génération qui libère tout le potentiel de vos données. Fluide, intelligente et sans couture, elle réinvente la collaboration et propulse vos équipes vers l’excellence opérationnelle. ";
const CROSSED = "absolute inset-0 overflow-hidden px-3 py-6 text-[clamp(1.5rem,2.9vw,2.75rem)] leading-[1.62] font-[430] [writing-mode:vertical-rl]";

/** Une peau grattée puis récrite. Le texte d'avant court en travers, et ne se lit que sous la lampe. */
function Skin({ children }: { children: ReactNode }) {
  const [whole, setWhole] = useState(false);
  const point = (event: PointerEvent<HTMLElement>) => {
    const { style } = event.currentTarget;
    const box = event.currentTarget.getBoundingClientRect();
    style.animation = "none";
    style.setProperty("--palimpseste-x", `${event.clientX - box.left}px`);
    style.setProperty("--palimpseste-y", `${event.clientY - box.top}px`);
  };
  const beam = (part: string) => `radial-gradient(circle var(--palimpseste-r) at var(--palimpseste-x) var(--palimpseste-y),${part})`;
  return (
    <section
      data-part="hero"
      onPointerMove={point}
      style={{ transition: "--palimpseste-x 260ms ease-out,--palimpseste-y 260ms ease-out,--palimpseste-r 900ms cubic-bezier(0.3,0.8,0.3,1)" }}
      className={join("relative isolate overflow-hidden bg-[#cbbfdd] motion-safe:animate-[palimpseste-lampe_19s_ease-in-out_infinite_alternate] max-sm:motion-safe:[animation-name:palimpseste-poche] max-sm:motion-reduce:[--palimpseste-y:88%]", whole ? "[--palimpseste-r:2600px]" : "max-sm:[--palimpseste-r:104px]")}
    >
      <style href="palimpseste" precedence="low">{'@property --palimpseste-x{syntax:"<length-percentage>";inherits:true;initial-value:74%}@property --palimpseste-y{syntax:"<length-percentage>";inherits:true;initial-value:30%}@property --palimpseste-r{syntax:"<length>";inherits:true;initial-value:250px}@keyframes palimpseste-lampe{0%{--palimpseste-x:76%;--palimpseste-y:30%}45%{--palimpseste-x:84%;--palimpseste-y:58%}100%{--palimpseste-x:60%;--palimpseste-y:72%}}@keyframes palimpseste-poche{0%{--palimpseste-x:80%;--palimpseste-y:29%}38%{--palimpseste-x:26%;--palimpseste-y:29%}48%{--palimpseste-x:82%;--palimpseste-y:82%}100%{--palimpseste-x:56%;--palimpseste-y:84%}}'}</style>
      {/* Sur un téléphone, la lampe s'attarde entre les textes, pas dessus. */}
      {/* La peau : un grain calculé une fois, éclairé de côté. */}
      <svg aria-hidden className="absolute inset-0 -z-30 size-full will-change-transform">
        <filter id="palimpseste-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.017" numOctaves="6" seed="11" />
          <feDiffuseLighting lightingColor="#ddd2ea" surfaceScale="3.2"><feDistantLight azimuth="58" elevation="60" /></feDiffuseLighting>
        </filter>
        <rect width="100%" height="100%" filter="url(#palimpseste-grain)" />
      </svg>
      <p aria-hidden className={join(CROSSED, "-z-20 text-[#7d6a9c] opacity-45 [mask-image:repeating-linear-gradient(97deg,#000_0_90px,#0005_130px_210px,#000_260px)]")}>{SCRAPED.repeat(7)}</p>
      <div aria-hidden style={{ background: beam("transparent 60%,#5b7bff66 78%,transparent 118%") }} className="absolute inset-0 -z-20" />
      <div aria-hidden style={{ background: beam("#fbfdff,#dbe9ff 45%,#a9c5ff 86%,#7f97f5"), maskImage: beam("#000 97%,#0000") }} className="absolute inset-0 -z-10 will-change-transform">
        <p className={join(CROSSED, "text-[#9a1238]")}>{SCRAPED.repeat(7)}</p>
      </div>
      <div className="mx-auto flex min-h-[min(54rem,88svh)] max-w-(--wide) flex-col justify-between gap-14 px-5 pt-12 pb-10 sm:px-8 sm:pt-16 xl:px-0">
        {children}
        <Act kind="line" onClick={() => setWhole((on) => !on)} className="absolute end-5 bottom-10 border-(--ink)! bg-[#f6f3fae6] max-sm:static sm:end-8">{whole ? "Refermer la lampe" : "Éclairer toute la peau"}</Act>
      </div>
    </section>
  );
}

// --- Le palimpseste d'Archimède ---------------------------------------------
/** Une ligne d'écriture : des mots de longueurs inégales, tracés d'une main régulière. */
function script(seed: number, wide: number, rows: number, gap: number, tall: number): string {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let d = "";
  for (let row = 0; row < rows; row++)
    for (let x = 0; x < wide - 12; ) {
      const letters = Math.min(2 + Math.floor(next() * 7), Math.floor((wide - x) / 4));
      d += `M${x.toFixed(1)} ${row * gap}`;
      for (let i = 0; i < letters; i++) {
        const high = (0.6 + next() * 0.9) * tall * (next() > 0.85 ? 1.7 : 1);
        d += `q1 ${-high.toFixed(1)} 2.2 ${-(high * 0.35).toFixed(1)}t1.8 ${(high * 0.35).toFixed(1)}`;
      }
      x += letters * 4 + 5;
    }
  return d;
}
/** La spirale d'Archimède : le rayon grandit d'autant à chaque tour. */
const SPIRAL = Array.from({ length: 73 }, (_, i) => `${i ? "L" : "M"}${(Math.cos(i / 4) * i * 0.44).toFixed(1)} ${(Math.sin(i / 4) * i * 0.44).toFixed(1)}`).join("");
const AGES = [["copy", "Xe siècle"], ["prayer", "1229"], ["sale", "1998"], ["lamp", "Sous la lampe"]] as const;
type Age = (typeof AGES)[number][0];
const TOLD: Record<Age, string> = {
  copy: "À Constantinople, un copiste recopie des traités d’Archimède sur du parchemin. Une peau coûte cher, son encre est faite pour durer.",
  prayer: "Un prêtre a besoin d’un livre de prières. Il défait le manuscrit, gratte l’encre, plie les feuilles en deux, les tourne d’un quart, et récrit par-dessus.",
  sale: "Le livre passe aux enchères, taché, moisi, illisible par endroits. À l’œil nu, on devine à peine des traces entre les prières.",
  lamp: "Pendant dix ans, on l’éclaire à l’ultraviolet, puis aux rayons X. La peau brille, l’encre grattée reste sombre\u00a0: le texte du dessous se relit.",
};
const LEAF = { old: script(77, 112, 25, 11.5, 5), other: script(911, 112, 14, 11.5, 5), hymn: script(4242, 118, 15, 15, 7) };

function Leaf() {
  const [age, setAge] = useState<Age>("copy");
  const rank = AGES.findIndex(([key]) => key === age);
  const seen = age === "lamp";
  const layer = "transition-[opacity,stroke] duration-900 motion-reduce:transition-none";
  return (
    <Part name="extra" tone="tint" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <Title>Mille ans plus tard, on lit encore Archimède</Title>
        <Lead className="mt-5">Un palimpseste est un parchemin gratté pour servir deux fois. Le plus célèbre a gardé sous ses prières un traité que l’on croyait perdu.</Lead>
        <Choice label="Choisir une époque" options={AGES} value={age} onChange={setAge} className="mt-8" />
        <p aria-live="polite" className="mt-6 min-h-32 max-w-[32em] text-[1.25rem] leading-normal">{TOLD[age]}</p>
        <p className="max-w-[34em] border-t border-(--line) pt-5 text-(--soft)">Vos carnets ont moins de patience. Dans Palimpseste, chaque version reste sous la suivante, et la lampe est un curseur.</p>
      </div>
      <svg viewBox="-205 -205 410 410" role="img" aria-label={`Une feuille de parchemin, ${AGES[rank]?.[1]}. ${TOLD[age]}`} className="mx-auto w-full max-w-[36rem] overflow-visible">
        <g className="transition-[rotate] duration-1000 ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none" style={{ rotate: rank ? "90deg" : "0deg" }}>
          <path d="M-141-193c40-4 90 3 140-1 52 3 100-3 143 2 4 60-3 130 1 190-2 70 3 130-3 194-50 4-90-3-140 1-50-4-96 3-142-1-4-62 3-128-1-192 3-70-3-130 2-193z" fill={seen ? "#c3d8ff" : "#e9dcc4"} stroke={seen ? "#7d9bf0" : "#c9b48f"} strokeWidth="2" className="transition-[fill,stroke] duration-900" />
          <g fill="none" strokeWidth={seen ? 1.7 : 1.3} strokeLinecap="round" stroke={seen ? "#9a1238" : "#5b3413"} className={layer} opacity={seen || !rank ? 1 : 0.1}>
            <path d={LEAF.old} transform="translate(-124 -166)" />
            <path d={LEAF.other} transform="translate(12 -166)" />
            <path d={SPIRAL} transform="translate(68 66)" />
            <circle cx="68" cy="66" r="32" />
            <path d="M36 66h64M68 34v64" />
            <path d="M44 112h48v46H44zM44 158h48" /><circle cx="68" cy="135" r="23" />
          </g>
          <g className={layer} opacity={rank ? 1 : 0}>
            <path d="M-140 0h282" stroke={seen ? "#8ba6f2" : "#b59f78"} strokeWidth="2.5" />
            <g fill="none" stroke={seen ? "#40507e" : "#241509"} strokeWidth="2" strokeLinecap="round" opacity={seen ? 0.42 : 0.94}>
              <path d={LEAF.hymn} transform="translate(-112 -26) rotate(-90)" />
              <path d={LEAF.hymn} transform="translate(-112 166) rotate(-90)" />
            </g>
          </g>
          <g className={layer} opacity={rank === 2 ? 1 : seen ? 0.12 : 0} fill="#4a2a5e">
            {[[-96, -150, 26], [-128, 120, 34], [104, 170, 30], [118, -60, 18], [-20, 176, 14], [30, -176, 20]].map(([x = 0, y = 0, r = 0]) => <g key={x} opacity=".5"><circle cx={x} cy={y} r={r} opacity=".45" /><circle cx={x + r * 0.3} cy={y - r * 0.2} r={r * 0.6} opacity=".55" /><circle cx={x - r * 0.4} cy={y + r * 0.5} r={r * 0.4} opacity=".6" /></g>)}
          </g>
        </g>
      </svg>
    </Part>
  );
}

const cell = "rounded-(--press) border border-(--line) bg-(--card) px-4 py-3";
export function PalimpsestePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-8 fill-none stroke-(--ink) stroke-[2.4px]"><path d="M7 2v20M12 2v20M17 2v20" className="stroke-(--line)" /><path d="M2 6h20M2 12h20M2 18h13" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Palimpseste" mark={mark} links={[["Le carnet", "#demo"], ["Autour", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} notes={["dix lignes à récrire", "ce qu’il sait faire", "un seul, sans palier", "les vôtres, d’abord"]} act={["Ouvrir un carnet", "#debut"]} />
      <main>
        <Skin>
          <h1 className="max-w-[9em] text-[clamp(3.75rem,13vw,12.5rem)] leading-[0.82] font-(--title-weight) tracking-[-0.055em]">Récrivez, rien ne se perd</h1>
          <div className="max-w-[31rem]">
            <p className="text-[1.25rem] leading-snug [text-shadow:0_0_3px_#efe9f6,0_0_9px_#efe9f6,0_0_16px_#efe9f6,0_0_16px_#efe9f6] sm:text-[1.375rem]">Un carnet où le texte, les chiffres et les requêtes se suivent. Vous corrigez une ligne, celles qui en dépendent se récrivent, et l’ancienne reste dessous. Passez la lampe&nbsp;: on y lit encore notre premier jet.</p>
            <p className="mt-6"><Go href="#debut">Ouvrir un carnet</Go></p>
          </div>
        </Skin>
        <Part name="demo" id="demo">
          <Title className="max-w-[13em]">Un carnet qui sait ce qu’il doit récrire</Title>
          <Lead className="mt-5 mb-10">Solène veut un four neuf pour sa cantine. Voici son carnet&nbsp;: dix lignes, les vraies formules, et la lettre qui en sort. Tout se modifie.</Lead>
          <Notebook />
        </Part>
        <Leaf />
        <Columns
          title="Ce qui tient sur la même page"
          tone="card"
          items={[
            { title: "Des requêtes, du Python, des phrases", text: "Chaque ligne passe son résultat à la suivante. On lit le raisonnement dans l’ordre, sans ouvrir quatre logiciels.", figure: <div className={join("grid gap-2 text-[0.9375rem]", MONO)}><p className={cell}>select jour, couverts</p><p className={join(cell, "ms-6")}>moyenne(par jour)</p><p className={join(cell, "ms-12 font-(family-name:--display) tracking-normal")}>Le mardi est creux.</p></div> },
            { title: "Des notes en marge", text: "Une remarque s’accroche à la ligne dont elle parle, et la suit quand la ligne se récrit. Une fois réglée, elle passe dessous.", figure: <div className="grid grid-cols-[1fr_8.5rem] gap-3 text-[1rem]"><p className={join(cell, "self-start")}>recette × 0,31</p><p className="border-s-2 border-(--tint) ps-3 leading-snug">0,28 depuis le nouveau maraîcher, non&nbsp;?<br /><b className="font-semibold">Idriss</b></p></div> },
            { title: "Une page à publier, pas un brouillon", text: "Vous choisissez les lignes qui se montrent. Le lecteur voit la lettre et règle les chiffres\u00a0; les formules restent chez vous.", figure: <ul className="grid gap-2 text-[1rem]">{([["La lettre", true], ["Le chiffre des couverts", true], ["Les salaires", false]] as const).map(([name, on]) => <li key={name} className={join(cell, "flex justify-between", !on && "border-dashed bg-transparent text-(--soft)")}><span>{name}</span><span>{on ? "visible" : "caché"}</span></li>)}</ul> },
          ]}
        />
        <ProofLedger
          title="Ce qu’on y écrit déjà"
          heads={["Qui", "Son carnet", "Combien de versions"]}
          rows={[
            ["Cantine Bellerive", "Le carnet du mois, relu chaque lundi par quatre personnes et une calculette vexée.", "218 versions, aucune perdue"],
            ["Institut Morvan", "Les relevés de trente et une rivières. Une page par rivière, la même méthode partout.", "1\u00a0940 versions en trois ans"],
            ["Librairie Tamaris", "Les retours d’invendus, avec la règle écrite à côté du chiffre.", "64 versions depuis l’automne"],
            ["Compagnie Aubrac", "Le budget de la tournée, ville par ville, jusqu’au dernier plein d’essence.", "402 versions, un seul budget"],
          ]}
          note="Exemples&nbsp;: ces maisons, leurs carnets et leurs nombres sont imaginaires."
        />
        <PlanSingle
          tone="card"
          title="Un seul prix"
          price="15&nbsp;€"
          per="par personne qui écrit, et par mois"
          lead="Lire est gratuit, et le restera. Un carnet n’a d’intérêt que s’il circule."
          points={["Carnets et lecteurs sans limite", "Toutes les versions, depuis la première", "Vos bases reliées, en lecture seule", "Export en Markdown et en Python"]}
          act="Essayer un mois"
          note="Deux écrivent, cinquante lisent&nbsp;: 30&nbsp;€ par mois."
        />
        <FaqLines
          title="Avant de gratter"
          items={[
            ["En quoi est-ce différent d’un tableur\u00a0?", "Dans un tableur, la formule se cache sous la case et la case n’a pas de nom. Ici la ligne s’appelle «\u00a0loyer\u00a0», on voit ce qu’elle lit, et on peut écrire pourquoi à côté."],
            ["Que se passe-t-il si je casse une ligne\u00a0?", "Elle le dit, en français, et celles qui la lisent attendent. Le reste du carnet continue. La version d’avant est à un cran de curseur."],
            ["Combien de temps gardez-vous les versions\u00a0?", "Aussi longtemps que le carnet. Le jour où vous l’effacez, elles partent avec lui\u00a0: c’est la seule façon de gratter pour de bon."],
            ["Nos données quittent-elles la base\u00a0?", "Seuls les résultats affichés passent chez nous. Le compte de lecture suffit, nous ne demandons jamais le droit d’écrire."],
          ]}
        />
        <EndQuiet title="La première version a le droit d’être mauvaise" act={["Ouvrir un carnet", "#haut"]} />
      </main>
      <FootColophon name="Palimpseste" mark={mark} links={[["Le carnet", "#demo"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration&nbsp;: Palimpseste, ses clients et la cantine de Solène sont imaginaires. Les calculs du carnet se font vraiment, dans cette page. L’histoire du palimpseste d’Archimède est vraie&nbsp;; la feuille dessinée est un croquis, pas une reproduction." />
    </div>
  );
}
