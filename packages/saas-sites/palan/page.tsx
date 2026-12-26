"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { EndPoster, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, TONES, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Choice, Dial, Key, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#1f262b",
  card: "#2a333a",
  ink: "#eef7fb",
  soft: "#b4c2ca",
  line: "#46545e",
  tint: "#a9e4ff",
  onTint: "#12181c",
  display: "'Saira Variable', Saira, sans-serif",
  text: "'Saira Variable', Saira, sans-serif",
  dark: true,
  round: 14,
  press: 9,
  weight: 660,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
};

/** Ce que l'on accroche : un résultat, et d'où il vient. */
interface Load {
  big: string;
  small: string;
  paint?: string;
}
/** Quatre décimales ; un très petit nombre garde plutôt ses quatre premiers chiffres, sinon un millimètre vaudrait zéro kilomètre. */
const show = (value: number) => new Intl.NumberFormat("fr-FR", Math.abs(value) > 1e-9 && Math.abs(value) < 0.01 ? { maximumSignificantDigits: 4 } : { maximumFractionDigits: 4 }).format(value);

/** La virgule sépare les décimales en français, les milliers en anglais. */
const COMMA = show(0.5).charAt(1) === "," ? "." : "";
/** Une somme se lit signe par signe : rien de ce qui est tapé n'est exécuté. */
function sum(text: string): number {
  const parts = text.replace(/,/g, COMMA).replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/\s/g, "").match(/\d+(?:\.\d+)?|./g) ?? [];
  let at = 0;
  const one = (): number => {
    const part = parts[at++] ?? "";
    if (part !== "(") return /\d/.test(part) ? Number(part) : NaN;
    const inside = add();
    return parts[at++] === ")" ? inside : NaN;
  };
  const power = (): number => {
    if (parts[at] === "-") { at++; return -power(); }
    const base = one();
    if (parts[at] !== "^") return base;
    at++;
    return base ** power();
  };
  const times = (): number => {
    let total = power();
    while (parts[at] === "*" || parts[at] === "/") total = parts[at++] === "*" ? total * power() : total / power();
    return total;
  };
  const add = (): number => {
    let total = times();
    while (parts[at] === "+" || parts[at] === "-") total = parts[at++] === "+" ? total + times() : total - times();
    return total;
  };
  const total = add();
  return at === parts.length ? total : NaN;
}
/** Chaque unité : sa famille, ce qu'elle vaut dans celle-ci, et les mots qui la désignent. */
const UNITS: readonly (readonly [string, "length" | "weight" | "volume" | "time", number, string])[] = [
  ["mm", "length", 0.001, "millimetre millimetres"], ["cm", "length", 0.01, "centimetre centimetres"], ["m", "length", 1, "metre metres"], ["km", "length", 1000, "kilometre kilometres kms"],
  ["in", "length", 0.0254, "pouce pouces"], ["ft", "length", 0.3048, "pied pieds"], ["mi", "length", 1609.344, "mile miles"],
  ["g", "weight", 0.001, "gramme grammes"], ["kg", "weight", 1, "kilo kilos kilogramme kilogrammes kgs"], ["oz", "weight", 0.028349523125, "once onces"], ["lb", "weight", 0.45359237, "livre livres"],
  ["cl", "volume", 0.01, "centilitre centilitres"], ["l", "volume", 1, "litre litres"],
  ["min", "time", 1, "minute minutes mins"], ["h", "time", 60, "heure heures"], ["day", "time", 1440, "jour jours"], ["week", "time", 10080, "semaine semaines"],
];
const unit = (word: string) => UNITS.find(([id, , , names]) => id === word || names.split(" ").includes(word));
/** Sans majuscule ni accent : on tape vite, et comme on peut. */
const plain = (text: string) => text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Ce que l'on a tapé, s'il y a quelque chose à calculer dedans. */
function read(text: string): Load | null {
  const money = /^€\s*|\s*(?:€|euros?)$/;
  const [typed, coin] = [plain(text).replace(money, ""), money.test(plain(text))];
  const load = (value: number, after = ""): Load | null => (Number.isFinite(value) ? { big: coin && !after ? `${show(value)}\u00a0€` : show(value) + after, small: text.trim() } : null);
  if (/^#(?:[0-9a-f]{3}){1,2}$/.test(typed)) {
    const paint = typed.length === 4 ? typed.replace(/[0-9a-f]/g, "$&$&") : typed;
    return { big: [1, 3, 5].map((i) => parseInt(paint.slice(i, i + 2), 16)).join(" "), small: `${typed} en rouge, vert, bleu`, paint };
  }
  // Les règles lisent le français et l'anglais : traduite, la page comprend encore ses propres exemples.
  const clock = /^(\d{1,2})\s*[h:]\s*(\d{2})?\s*([+-])\s*(?:(\d+)\s*[h:])?\s*(?:(\d+)\s*(?:min)?)?$/.exec(typed);
  if (clock) {
    const [h, m, sign, dh, dm] = clock.slice(1).map((part, i) => (i === 2 ? (part === "-" ? -1 : 1) : Number(part ?? 0))) as [number, number, number, number, number];
    const total = (((h * 60 + m + sign * (dh * 60 + dm)) % 1440) + 1440) % 1440;
    return { big: `${Math.floor(total / 60)}\u00a0h\u00a0${String(total % 60).padStart(2, "0")}`, small: text.trim() };
  }
  const share = /^(.+?)\s*%\s*(?:de|of)\s+(.+)$/.exec(typed);
  if (share) return load((sum(share[1] ?? "") * sum(share[2] ?? "")) / 100);
  const turn = /^(.+?)\s*(°?[a-z]+)\s+(?:en|in|to)\s+(°?[a-z]+)$/.exec(typed);
  if (turn) {
    const [much, a = "", b = ""] = [sum(turn[1] ?? ""), turn[2], turn[3]];
    if (a === "°f" && b === "°c") return load(((much - 32) * 5) / 9, " °C");
    if (a === "°c" && b === "°f") return load((much * 9) / 5 + 32, " °F");
    const [from, to] = [unit(a), unit(b)];
    return from && to && from[1] === to[1] ? load((much * from[2]) / to[2], ` ${text.trim().split(/\s+/).at(-1)}`) : null;
  }
  return /[-+*/^×÷x]/.test(typed) ? load(sum(typed)) : null;
}

/** Une demande commencée n'est pas une erreur : Palan demande la suite. */
const NEXT: readonly (readonly [RegExp, string])[] = [[/\d\s*[h:]\s*\d*$/i, ", plus combien\u00a0?"], [/%$/, " de combien\u00a0?"], [/\s(?:en|in|to)$/i, " quoi\u00a0?"], [/(?:\s(?:de|of)|[-+*/×÷^(])$/i, " combien\u00a0?"], [/\d\s*°?\p{L}+$/iu, ", en quoi\u00a0?"], [/\d\s*€?$/, ", et ensuite\u00a0?"]];
const missing = (text: string) => {
  if (/[/÷]\s*0$/.test(text)) return "Diviser par zéro\u00a0? Aucune corde n’est assez longue.";
  const next = NEXT.find(([ends]) => ends.test(text));
  return next ? text + next[1] : "Palan ne connaît pas cette charge. Essayez un calcul, ou effacez.";
};

/** Les poulies et leur corde. Elle part de la poutre et fait un tour par brin ; `gone` est la hauteur déjà gagnée. */
function Tackle({ strands, r, top, low, foot, gone, right }: { strands: number; r: number; top: number; low: number; foot: number; gone: number; right: number }) {
  const x = (k: number) => right - 2 * r * k;
  const pairs = Array.from({ length: strands / 2 }, (_, j) => j);
  const rope = `M${right} 0V${low}${pairs.map((j) => `a${r} ${r} 0 0 1 ${-2 * r} 0V${top}a${r} ${r} 0 0 0 ${-2 * r} 0V${j === pairs.length - 1 ? foot : low}`).join("")}`;
  const [highs, lows] = [pairs.map((j) => x(2 * j + 1) - r), pairs.map((j) => x(2 * j) - r)];
  // Plus une poulie est loin du point fixe, plus il y passe de corde : elle tourne d'autant.
  const wheel = (cx: number, cy: number, turns: number) => (
    <g key={`${cx}-${cy < low}`} transform={`translate(${cx} ${cy}) rotate(${((turns * gone) / r) * 57.3})`}>
      <circle r={r + 5} className="fill-(--ink)" />
      <circle r={r - 8} className="fill-(--paper)" />
      <path d={[0, 60, 120].map((a) => `M${Math.cos(a / 57.3) * (r - 6)} ${Math.sin(a / 57.3) * (r - 6)}L${-Math.cos(a / 57.3) * (r - 6)} ${-Math.sin(a / 57.3) * (r - 6)}`).join("")} className="stroke-(--ink)" strokeWidth="4" />
      <circle r="8" className="fill-(--ink)" />
      <circle r="3" className="fill-(--paper)" />
    </g>
  );
  const mid = (all: number[]) => ((all[0] ?? 0) + (all.at(-1) ?? 0)) / 2;
  return (
    <g className="fill-none [stroke-linecap:round] [stroke-linejoin:round]">
      <path d={`M${mid(highs)} 0L${highs[0]} ${top}H${highs.at(-1)}ZM${mid(lows)} ${low + 58}L${lows[0]} ${low}H${lows.at(-1)}Z`} className="stroke-(--ink)" strokeWidth="11" />
      {highs.map((cx, j) => wheel(cx, top, -(2 * j + 2)))}
      {lows.map((cx, j) => wheel(cx, low, 2 * j + 1))}
      <path d={rope} className="stroke-(--ink)" strokeWidth="9" strokeLinecap="butt" />
      <path d={rope} className="stroke-(--paper)" strokeWidth="4.5" strokeLinecap="butt" strokeDasharray="7 5" />
      <path d={`M${mid(lows)} ${low + 58}v10a15 15 0 11-15 15`} className="stroke-(--ink)" strokeWidth="9" />
    </g>
  );
}

/** Le palan du haut de page : la caisse porte le résultat, et monte quand on valide. */
function Hoist({ tall, foot, up, load, className }: { tall: number; foot: number; up: number; load: Load; className?: string }) {
  const [r, top, box] = [27, 66, 168];
  const rest = tall - box - 128;
  const gone = up * (rest - top - 104);
  const low = rest - gone;
  const y = low + 122;
  const light = load.paint && parseInt(load.paint.slice(1, 3), 16) * 0.3 + parseInt(load.paint.slice(3, 5), 16) * 0.6 + parseInt(load.paint.slice(5), 16) * 0.1 > 140;
  const write = load.paint ? (light ? "#12181c" : "#fff") : "var(--paper)";
  return (
    <svg viewBox={`0 0 360 ${tall}`} aria-hidden className={className}>
      <path d={`M219 ${low + 96}L118 ${y}M219 ${low + 96}L320 ${y}`} className="stroke-(--ink)" strokeWidth="4" />
      <rect x="105" y={y} width="228" height={box} rx="8" fill={load.paint ?? "var(--ink)"} className="stroke-(--ink)" strokeWidth="6" />
      <path d={`M118 ${y + 13}h16v3h-13v13h-3zM320 ${y + 13}h-16v3h13v13h3zM118 ${y + box - 13}h16v-3h-13v-13h-3zM320 ${y + box - 13}h-16v-3h13v-13h3z`} fill={write} />
      <text x="219" y={y + 92} textAnchor="middle" fill={write} style={{ fontSize: Math.min(76, 330 / Math.max(3, load.big.length)) }} className="font-bold tracking-[-0.04em]">{load.big}</text>
      <text x="219" y={y + 132} textAnchor="middle" fill={write} className="text-[15px]">{load.small.length > 28 ? `${load.small.slice(0, 27)}…` : load.small}</text>
      <Tackle strands={4} r={r} top={top} low={low} foot={foot} gone={gone} right={300} />
    </svg>
  );
}

const TRY = ["12\u00a0% de 480", "3 pieds en cm", "18\u00a0h\u00a030 + 1\u00a0h\u00a045", "(14 + 9) × 3", "72 °F en °C", "#ff8a5c"];
const ORDERS: readonly { name: string; hint: string; word: string }[] = [
  { name: "Fenêtre à gauche", hint: "La moitié de l’écran, au pixel près", word: "Calée" },
  { name: "Coller sans mise en forme", hint: "Les mots, pas leur costume", word: "Collé" },
  { name: "Silence pendant une heure", hint: "Les notifications attendent en bas", word: "Chut" },
  { name: "Retrouver un fichier", hint: "Par son nom, ou un mot dedans", word: "Trouvé" },
];
function Launcher({ title }: { title: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(TRY[0] ?? "");
  const [row, setRow] = useState(0);
  const [held, setHeld] = useState<Load | null>(null);
  const [hung, setHung] = useState<Load[]>([]);
  /** La ligne que les flèches viennent d'éclairer : le focus reste dans le champ, il faut donc la dire. */
  const [told, setTold] = useState("");
  const found = read(text);
  const orders = ORDERS.filter(({ name }) => found || plain(name).includes(plain(text))).slice(0, found ? 3 : 4);
  const rows: { name: string; hint: string; load: Load }[] = [
    ...(found ? [{ name: found.big, hint: found.small, load: found }] : []),
    ...orders.map(({ name, hint, word }) => ({ name, hint, load: { big: word, small: name } })),
  ];
  const picked = rows[row] ?? rows[0];
  const up = useGlide(held ? 1 : 0, 1100);
  const load = held ?? picked?.load ?? { big: "…", small: text || "rien à lever" };
  const write = (next: string) => { setText(next); setRow(0); setHeld(null); setTold(""); };
  const raise = (one = picked?.load) => {
    if (!one) return;
    setHeld(one);
    setHung((all) => [one, ...all.filter(({ small }) => small !== one.small)].slice(0, 3));
  };
  const press = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && rows.length) {
      event.preventDefault();
      const next = (row + step + rows.length) % rows.length;
      setRow(next);
      setHeld(null);
      setTold(`${rows[next]?.name}, ${rows[next]?.hint}`);
    }
    if (event.key === "Enter") { event.preventDefault(); raise(); }
    if (event.key === "Escape") write("");
  };
  useTour(host, [
    [1600, () => raise()],
    [2300, () => write("3 pieds")], [350, () => write("3 pieds en cm")],
    [1300, () => raise()],
    [2300, () => write("18\u00a0h\u00a030")], [350, () => write("18\u00a0h\u00a030 + 1\u00a0h\u00a045")],
    [1300, () => raise()],
    [2400, () => write("#ff8a5c")],
    [1300, () => raise()],
  ], 0.3);
  return (
    <div ref={host} className="relative mx-auto max-w-(--wide) lg:grid lg:min-h-[47rem] lg:grid-cols-[1fr_262px]">
      <ul aria-label="Déjà levés" className="absolute top-0 left-0 z-10 flex gap-3">
        {hung.map((one) => (
          <li key={one.small} className="origin-top transition-[scale,opacity] duration-500 starting:scale-y-0 starting:opacity-0 motion-reduce:transition-none before:mx-auto before:block before:h-5 before:w-0.5 before:bg-(--ink)">
            <button type="button" onClick={() => write(one.small.split(" en rouge")[0] ?? "")} className={join(RING, "min-h-11 cursor-pointer rounded-[6px] border-2 border-(--ink) px-3 font-semibold tabular-nums")} style={{ background: one.paint ?? "var(--paper)" }}><span className="sr-only">Reprendre </span>{one.big}</button>
          </li>
        ))}
      </ul>
      <Hoist tall={752} foot={600} up={up} load={load} className="absolute end-0 top-0 w-[360px] max-lg:hidden" />
      <div data-part="demo" id="demo" className="flex min-w-0 flex-col justify-between gap-6 pt-24">
        {title}
        <div>
          <Hoist tall={540} foot={540} up={up} load={load} className="mx-auto -mb-2 w-60 lg:hidden" />
          <div className="relative overflow-hidden rounded-(--round) bg-(--ink) text-(--paper)">
            <div className="flex items-center gap-3 border-b border-(--paper)/20 pe-3 ps-5 has-[input:focus-visible]:shadow-[inset_0_-3px_0_var(--paper)]">
              <input value={text} onChange={(e) => write(e.currentTarget.value)} onKeyDown={press} aria-label="Que voulez-vous lever&nbsp;?" placeholder="Un calcul, une unité, une commande" autoComplete="off" spellCheck={false} className="h-18 min-w-0 flex-1 bg-transparent text-[clamp(1.25rem,2.6vw,2rem)] font-medium tracking-[-0.02em] outline-none placeholder:text-(--paper)/60" />
              <button type="button" onClick={() => raise()} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) bg-(--paper) px-4 font-semibold text-(--ink) outline-offset-[-5px]!")}>Entrée</button>
            </div>
            <ul className="min-h-52 p-2">
              {rows.map(({ name, hint, load: one }, i) => (
                <li key={name}>
                  <button type="button" onClick={() => { setRow(i); raise(one); }} onPointerMove={() => i !== row && !held && setRow(i)} aria-current={i === row} className={join("flex min-h-12 w-full cursor-pointer items-center gap-4 rounded-(--press) px-3 text-start focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-(--paper)", i === row && "bg-(--paper)/16")}>
                    <span className="font-semibold tabular-nums">{name}</span>
                    <span className="min-w-0 flex-1 truncate text-end text-(--paper)/75">{hint}</span>
                  </button>
                </li>
              ))}
              {!rows.length && <li className="px-3 py-4 font-medium">{missing(text.trim())}</li>}
            </ul>
            <p aria-live="polite" className="sr-only">{held ? `Levé\u00a0: ${held.big}, ${held.small}` : told}</p>
          </div>
          <p className="mt-3 flex flex-wrap gap-x-5">{TRY.map((one) => <button key={one} type="button" onClick={() => write(one)} className={join(RING, "min-h-11 cursor-pointer rounded-[4px] font-medium underline decoration-(--ink)/40 decoration-2 underline-offset-4 hover:decoration-(--ink)")}>{one}</button>)}</p>
        </div>
      </div>
    </div>
  );
}

/** Le principe, à l'échelle : la charge se partage entre les brins, la corde s'allonge d'autant. */
function Share() {
  const [kilos, setKilos] = useState(240);
  const [strands, setStrands] = useState<"2" | "4" | "6">("4");
  const n = Number(strands);
  return (
    <Part name="extra" inner="grid items-center gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20">
      <div>
        <Title>Un palan ne rend pas plus fort, il partage</Title>
        <Lead className="mt-6">Chaque brin de corde prend sa part du poids. Vous tirez moins fort, plus longtemps. Avec vos gestes, c’est pareil&nbsp;: sept clics deviennent une touche, le travail reste le même.</Lead>
        <div className="mt-10 grid max-w-md gap-6">
          <Dial label="Charge" shown={`${kilos}\u00a0kg`} value={kilos} min={20} max={400} step={10} onChange={setKilos} />
          <Choice label="Brins de corde" options={[["2", "2 brins"], ["4", "4 brins"], ["6", "6 brins"]]} value={strands} onChange={setStrands} />
        </div>
        <p aria-live="polite" className="mt-8 text-[clamp(1.5rem,3vw,2.25rem)] leading-tight font-semibold tracking-[-0.03em]">Vous tirez {show(Math.round(kilos / n))}&nbsp;kg, et {n} mètres de corde pour monter d’un mètre.</p>
        <p className="mt-3 text-(--soft)">Sans compter les frottements, qui prennent toujours leur part.</p>
      </div>
      <svg viewBox="0 0 360 500" aria-hidden className="mx-auto w-full max-w-sm">
        <path d="M0 5H360" className="stroke-(--ink)" strokeWidth="10" />
        <path d="M250 368h52l20 104H230z" className="fill-(--tint)" transform={`translate(${330 - 23 * (n - 1) - 276})`} />
        <text x={330 - 23 * (n - 1)} y="438" textAnchor="middle" className="fill-(--on-tint) text-[30px] font-bold tracking-[-0.03em]">{kilos}</text>
        <Tackle strands={n} r={23} top={74} low={262} foot={400} gone={0} right={330} />
        <path d={`M${330 - 46 * n} 400v26`} className="stroke-(--ink)" strokeWidth="9" />
        <circle cx={330 - 46 * n} cy="444" r="18" className="fill-none stroke-(--tint)" strokeWidth="8" />
        <text x={330 - 46 * n} y="492" textAnchor="middle" className="fill-(--ink) text-[20px] font-semibold">{show(Math.round(kilos / n))}&nbsp;kg</text>
      </svg>
    </Part>
  );
}

const Said = ({ children }: { children: ReactNode }) => <span className="mt-1.5 block font-semibold text-(--ink)">{children}</span>;

export function PalanPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--tint) stroke-[2.6]"><circle cx="12" cy="7.5" r="5" /><path d="M7 7.5V22M17 7.5v7a3.5 3.5 0 11-3.5 3.5" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Palan" mark={mark} links={[["Essayer", "#demo"], ["Ce qu’il lève", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["L’installer", "#debut"]} />
      <main>
        <section data-part="hero" style={TONES.tint} className="-mt-17 overflow-hidden px-5 pt-22 pb-10 sm:px-8 lg:px-12">
          <div aria-hidden className="-mx-12 h-5 border-y-[7px] border-(--ink) bg-(--ink)/25" />
          <Launcher title={
            <div>
              <h1 className="text-[clamp(3.6rem,9.4vw,8.25rem)] leading-[0.84] font-bold tracking-[-0.07em]">Tapez,<br />c’est levé</h1>
              <Lead className="mt-6 max-w-[30em]! text-(--ink)!">Une touche ouvre Palan, par-dessus tout le reste. Il calcule, convertit, range une fenêtre, retrouve un fichier. Entrée, et la charge monte.</Lead>
            </div>
          } />
        </section>
        <Share />
        <Spec
          tone="card"
          title="Ce qu’il lève sans forcer"
          lead="Une seule ligne pour tout. On écrit comme on parle, avec des virgules et des fautes."
          items={[
            { title: "Les comptes", text: "Quatre opérations, puissances, pourcentages, parenthèses.", figure: <Said>14 × 19,90 donne 278,6</Said> },
            { title: "Les unités", text: "Longueurs, poids, volumes, durées, températures, monnaies au cours du jour.", figure: <Said>26,2 miles en km donne 42,1648</Said> },
            { title: "Le presse-papiers", text: "Ce que vous avez copié depuis un mois, avec une recherche. Les mots de passe n’y restent jamais.", figure: <span className="mt-2 flex gap-1.5"><Key>Alt</Key><Key>C</Key></span> },
            { title: "Les phrases toutes faites", text: "Votre adresse, une formule de politesse, le numéro de l’ascenseur en panne.", figure: <Said>«&nbsp;;iban&nbsp;» écrit les vingt-sept caractères</Said> },
            { title: "Vos propres gestes", text: "Un petit programme devient une commande, avec son nom et sa touche. L’équipe s’en sert dès le lendemain." },
          ]}
        />
        <PlanLines
          title="Le prix de la corde"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Seul", text: "La ligne, les comptes, les fenêtres, un mois de presse-papiers. Sans compte à créer.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Atelier", text: "Le presse-papiers sans limite, vos réglages sur chaque machine.", prices: ["7\u00a0€", "70\u00a0€"] },
            { name: "Équipe", text: "Les commandes et les phrases partagées, une facture pour tous.", prices: ["11\u00a0€ par personne", "110\u00a0€ par personne"] },
          ]}
          act="L’installer"
        />
        <ProofStories
          tone="tint"
          title="Trois charges, trois étages"
          stories={[
            { who: "Architectes Fauvel", before: "Des cotes en pieds sur les plans du client, une calculatrice sur le coin du bureau.", after: "La conversion se tape dans la marge du plan. La calculatrice sert de presse-papiers." },
            { who: "Radio Garrigue", before: "Onze fenêtres ouvertes à chaque direct, toujours la mauvaise devant.", after: "Une commande pose les quatre bonnes à leur place, dix secondes avant l’antenne." },
            { who: "Clinique du Cormier", before: "Les mêmes six phrases, tapées quarante fois par jour à l’accueil.", after: "Trois lettres chacune. Le reste du temps va aux gens qui attendent debout." },
          ]}
          note="Maisons d’exemple&nbsp;: elles n’existent pas."
        />
        <FaqTalk
          tone="card"
          title="Avant de tirer"
          items={[
            ["Quelle touche l’ouvre\u00a0?", "Celle que vous voulez. Au départ, Alt et la barre d’espace\u00a0: elles tombent sous les pouces, et presque personne ne s’en sert."],
            ["Qu’est-ce qui sort de ma machine\u00a0?", "Rien, sauf le cours des monnaies, demandé une fois par jour. L’historique du presse-papiers reste chiffré sur votre disque."],
            ["Il remplace quoi\u00a0?", "Une calculatrice, un convertisseur, un gestionnaire de fenêtres et la moitié de vos signets. Gardez l’autre moitié, on ne sait jamais."],
            ["Et si je tape n’importe quoi\u00a0?", "Il vous le dit, et ne fait rien. Une charge mal accrochée ne monte pas."],
          ]}
        />
        <EndPoster tone="tint" title="Ho, hisse&nbsp;!" act={["Installer Palan", "#haut"]} art={<svg viewBox="-100 -100 200 200" aria-hidden className="pointer-events-none absolute -end-24 top-1/2 h-[135%] -translate-y-1/2 fill-none stroke-(--ink) opacity-10 max-md:hidden"><circle r="88" strokeWidth="16" /><path d="M-80 0H80M-40-69L40 69M-40 69L40-69" strokeWidth="12" /><circle r="17" className="fill-(--ink)" /></svg>} />
      </main>
      <FootColumns name="Palan" mark={mark} line="Une ligne au-dessus de tout, et des poulies derrière." links={[["Essayer", "#demo"], ["Ce qu’il lève", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Palan, ses clients et ses tarifs sont imaginaires. Les calculs, les conversions et les couleurs du haut sont faits pour de vrai, dans votre navigateur&nbsp;; les commandes sur les fenêtres et les fichiers sont montrées, pas exécutées." />
    </div>
  );
}
