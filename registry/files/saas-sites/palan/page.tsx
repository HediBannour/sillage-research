"use client";

import "@fontsource-variable/saira/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une touche du clavier. */
function Key({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-(--line) px-1.5 font-[inherit] text-[0.8125rem] text-(--soft)">{children}</kbd>;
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

/** Le nom, les liens, la note : trois colonnes. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
