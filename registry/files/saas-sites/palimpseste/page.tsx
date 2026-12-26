"use client";

import "@fontsource-variable/newsreader/index.css";
import "@fontsource-variable/martian-mono/wdth.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Une table des matières en haut de page : chaque entrée dit ce qu'elle contient. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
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

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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

/** L'achevé d'imprimer d'un livre : tout en un paragraphe. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un seul prix, dit en grand. Rien à comparer. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
      </div>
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
