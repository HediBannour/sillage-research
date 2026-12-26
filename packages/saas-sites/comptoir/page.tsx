"use client";

import { useEffect, useRef, useState } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Act, Choice, Dial, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f0f1f4",
  ink: "#08090c",
  soft: "#565b66",
  line: "#d8dbe1",
  tint: "#0047ff",
  onTint: "#ffffff",
  display: "'Unbounded Variable', Unbounded, sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 28,
  press: 12,
  weight: 600,
  track: -0.045,
  lead: 1.08,
  size: 3.25,
};

interface Money {
  /** Neuf lettres au plus : c'est la place du tableau. */
  name: string;
  said: string;
  sign: string;
  /** Ce que vaut un euro. */
  rate: number;
  /** Un pas du curseur : cent yens pèsent moins qu'un euro. */
  unit: number;
  /** Les coupures en circulation, puis la plus petite qui soit en papier. */
  cash: readonly number[];
  paper: number;
}
const CENTS = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
const MONEY = {
  EUR: { name: "EURO", said: "en euros", sign: "€", rate: 1, unit: 1, cash: [200, 100, 50, 20, 10, 5, 2, 1, ...CENTS], paper: 5 },
  USD: { name: "DOLLAR US", said: "en dollars", sign: "$", rate: 1.12, unit: 1, cash: [100, 50, 20, 10, 5, 1, 0.25, 0.1, 0.05, 0.01], paper: 1 },
  GBP: { name: "LIVRE", said: "en livres", sign: "£", rate: 0.86, unit: 1, cash: [50, 20, 10, 5, 2, 1, ...CENTS], paper: 5 },
  CHF: { name: "FRANC", said: "en francs suisses", sign: "CHF", rate: 0.94, unit: 1, cash: [1000, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05], paper: 10 },
  JPY: { name: "YEN", said: "en yens", sign: "¥", rate: 165, unit: 100, cash: [10_000, 5_000, 1_000, 500, 100, 50, 10, 5, 1], paper: 1_000 },
  CAD: { name: "DOLLAR CA", said: "en dollars canadiens", sign: "$ CA", rate: 1.55, unit: 1, cash: [100, 50, 20, 10, 5, 2, 1, 0.25, 0.1, 0.05], paper: 5 },
  MAD: { name: "DIRHAM", said: "en dirhams", sign: "DH", rate: 10.7, unit: 10, cash: [200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1], paper: 20 },
} satisfies Record<string, Money>;
type Code = keyof typeof MONEY;
const CODES = Object.keys(MONEY) as Code[];
/** La commission : trois pour mille, comptés à part du cours. */
const CUT = 0.003;
const cross = (from: Code, to: Code) => MONEY[to].rate / MONEY[from].rate;
const quote = (value: number) => value.toLocaleString("fr-FR", { minimumSignificantDigits: 4, maximumSignificantDigits: 4 });
const cash = (value: number, code: Code) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: code === "JPY" ? 0 : 2, maximumFractionDigits: code === "JPY" ? 0 : 2 })}\u00a0${MONEY[code].sign}`;

// --- Le tableau à palettes ---------------------------------------------------
/** L'ordre des palettes sur leur rouleau : pour aller de B à A, il faut faire tout le tour. */
const ROLL = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789,";
const LINES = CODES.length + 1;
const rough = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
const lines = (base: Code, narrow: boolean) => [
  `${narrow ? "1" : "CONTRE 1"} ${MONEY[base].name}`.padEnd(narrow ? 12 : 22),
  ...CODES.map((code) => `${code} ${narrow ? "" : MONEY[code].name.padEnd(10)}${quote(cross(base, code)).padStart(8)}`),
];
/** Toutes les palettes, dessinées une fois en noir puis en bleu : ensuite, on ne fait que découper dedans. */
function engrave(w: number, h: number): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [w * ROLL.length, h * 2];
  const c = sheet.getContext("2d");
  if (!c) return sheet;
  c.font = `600 ${h * 0.78}px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif`;
  c.textAlign = "center";
  [["#30343d", "#22252c", "#15171c", "#1e2127"], ["#2f69ff", "#0f50fb", "#0038c9", "#0043ec"]].forEach((tone, mode) => {
    [...ROLL].forEach((letter, i) => {
      const [x, y, gap] = [i * w, mode * h, w * 0.045];
      const shade = c.createLinearGradient(0, y, 0, y + h);
      tone.forEach((color, at) => shade.addColorStop([0, 0.5, 0.501, 1][at] ?? 0, color));
      c.fillStyle = shade;
      c.beginPath();
      c.roundRect(x + gap, y + gap, w - gap * 2, h - gap * 2, w * 0.1);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillText(letter, x + w / 2, y + h * 0.77, w * 0.86);
      c.fillStyle = "#050608";
      c.fillRect(x, y + h / 2 - h * 0.012, w, h * 0.024);
      c.fillRect(x, y + h * 0.42, w * 0.075, h * 0.16);
      c.fillRect(x + w * 0.925, y + h * 0.42, w * 0.075, h * 0.16);
    });
  });
  return sheet;
}
/** Le claquement : quatorze millisecondes de bruit qui s'éteint. */
function clacker() {
  const audio = new AudioContext();
  const clack = audio.createBuffer(1, Math.round(audio.sampleRate * 0.014), audio.sampleRate);
  clack.getChannelData(0).forEach((_, i, wave) => { wave[i] = (rough(i + 1) * 2 - 1) * Math.exp((-6 * i) / wave.length); });
  const out = audio.createGain();
  out.gain.value = 0.09;
  out.connect(audio.destination);
  return {
    play(n: number) {
      const one = audio.createBufferSource();
      one.buffer = clack;
      one.playbackRate.value = 0.6 + rough(n) * 0.7;
      one.connect(out);
      one.start();
    },
    stop: () => void audio.close(),
  };
}

function Board({ base, onBase, loud }: { base: Code; onBase: (code: Code) => void; loud: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const cells = useRef<{ at: number; turn: number }[]>([]);
  const sheet = useRef<{ key: string; drawn: HTMLCanvasElement } | null>(null);
  const clack = useRef<ReturnType<typeof clacker> | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Un canvas n'attend pas sa police : on la demande, puis on regrave les palettes.
    let here = true;
    document.fonts.load("600 32px 'Barlow Semi Condensed'").finally(() => here && setReady(true));
    return () => void (here = false);
  }, []);
  useEffect(() => {
    if (!loud) return;
    const sound = clacker();
    clack.current = sound;
    return () => {
      clack.current = null;
      sound.stop();
    };
  }, [loud]);
  useDrawing(host, (c, { width, height, time, delta, still }) => {
    const narrow = width / height < 1.5;
    const cols = narrow ? 12 : 22;
    const [w, h] = [width / cols, height / LINES];
    const [sw, sh] = [Math.ceil(w), Math.ceil(h / 2) * 2];
    const key = `${sw}x${sh}${ready}`;
    if (sheet.current?.key !== key) sheet.current = { key, drawn: engrave(sw, sh) };
    const { drawn } = sheet.current;
    if (cells.current.length !== cols * LINES) cells.current = Array.from({ length: cols * LINES }, () => ({ at: 0, turn: 0 }));
    let falls = 0;
    let busy = false;
    lines(base, narrow).forEach((text, row) => [...text].forEach((letter, col) => {
      const cell = cells.current[row * cols + col];
      if (!cell) return;
      const goal = Math.max(0, ROLL.indexOf(letter));
      if (still) [cell.at, cell.turn] = [goal, 0];
      // Une palette déjà penchée finit sa chute, même si la lettre voulue est celle qu'elle quitte.
      else if (cell.at !== goal || cell.turn) {
        cell.turn += delta * (23 + 5 * rough(col * 7 + row));
        if (cell.turn >= 1) {
          cell.at = (cell.at + 1) % ROLL.length;
          cell.turn = cell.at === goal ? 0 : cell.turn % 1;
          falls++;
        }
        busy = true;
      }
      const [x, y, mode] = [col * w, row * h, CODES[row - 1] === base ? sh : 0];
      const half = (sign: number, low: boolean, tall: number) => c.drawImage(drawn, sign * sw, mode + (low ? sh / 2 : 0), sw, sh / 2, x, low ? y + h / 2 : y + h / 2 - tall, w, tall);
      const next = (cell.at + 1) % ROLL.length;
      const lean = Math.cos(cell.turn * Math.PI);
      half(cell.turn ? next : cell.at, false, h / 2);
      half(cell.at, true, h / 2);
      if (cell.turn) half(lean > 0 ? cell.at : next, lean < 0, (Math.abs(lean) * h) / 2);
    }));
    for (let i = 0; i < Math.min(falls, 3); i++) clack.current?.play(time * 60 + i);
    return busy;
  });
  return (
    <fieldset className="relative aspect-[0.98] min-h-[22rem] w-full min-w-0 sm:aspect-[1.96] lg:aspect-auto lg:self-stretch">
      <legend className="sr-only">La monnaie que vous donnez, et ce qu’elle vaut</legend>
      <div ref={host} aria-hidden className="absolute inset-0" />
      <div className="absolute inset-0 grid" style={{ gridTemplateRows: `repeat(${LINES}, 1fr)` }}>
        <span />
        {CODES.map((code) => (
          <label key={code} className="relative cursor-pointer rounded-[6px] transition-colors duration-150 hover:bg-[#fff]/12 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#fff]">
            <input type="radio" name="comptoir-base" checked={code === base} onChange={() => onBase(code)} className="absolute inset-0 cursor-pointer appearance-none outline-none" />
            <span className="sr-only">Compter {MONEY[code].said}&nbsp;: {quote(cross(base, code))}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Un mot en palettes, immobile. */
const Flaps = ({ word, className }: { word: string; className?: string }) => (
  <span aria-hidden className={join("flex gap-[0.08em] font-['Barlow_Semi_Condensed','Arial_Narrow',sans-serif] leading-none font-semibold text-[#fff]", className)}>
    {[...word].map((letter, i) => <span key={i} className="flex h-[1.42em] w-[0.98em] items-center justify-center rounded-[0.1em] bg-[linear-gradient(#30343d,#22252c_49%,#000_49%_51%,#15171c_51%,#1e2127)]">{letter}</span>)}
  </span>
);

/** Le compte en billets et en pièces : toujours la plus grosse coupure d'abord. */
function counted(value: number, code: Code) {
  let rest = Math.round(value * 100);
  return MONEY[code].cash.flatMap((worth) => {
    const many = Math.floor(rest / Math.round(worth * 100));
    rest -= many * Math.round(worth * 100);
    return many ? [{ worth, many }] : [];
  });
}

function Counter() {
  const host = useRef<HTMLElement>(null);
  const [base, setBase] = useState<Code>("EUR");
  const [want, setWant] = useState<Code>("USD");
  const [step, setStep] = useState(250);
  const [loud, setLoud] = useState(false);
  const to = want === base ? (base === "EUR" ? "USD" : "EUR") : want;
  const given = step * MONEY[base].unit;
  // Le ticket se compte en centimes, ou en yens entiers : refait à la main, il doit tomber juste.
  const unit = to === "JPY" ? 1 : 0.01;
  const worth = Math.round((given * cross(base, to)) / unit);
  const fee = Math.round(worth * CUT);
  // On ne rend pas moins que la plus petite pièce en circulation.
  const least = Math.round((MONEY[to].cash.at(-1) ?? unit) / unit);
  const paid = Math.floor((worth - fee) / least) * least;
  const back = paid * unit;
  const till = counted(back, to);
  const pieces = till.reduce((sum, { many }) => sum + many, 0);
  useTour(host, [[2800, () => setBase("JPY")], [3400, () => setWant("CHF")], [1500, () => setStep(640)], [2600, () => setBase("GBP")]], 0.3);
  return (
    <section ref={host} data-part="hero" className="px-3 pt-3 pb-10 sm:px-5 sm:pt-5">
      <div id="demo" data-part="demo" className="mx-auto grid max-w-[92rem] grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-12">
        <div className="relative isolate flex flex-col overflow-hidden rounded-(--round) bg-(--tint) p-6 text-(--on-tint) sm:p-9 lg:col-span-5">
          <span key={base} aria-hidden className="absolute -end-[0.08em] -bottom-[0.32em] -z-10 font-(family-name:--display) text-[17rem] leading-none font-black text-[#0039d1] transition-[translate] duration-500 motion-reduce:transition-none sm:text-[24rem] starting:translate-y-full">{MONEY[base].sign.slice(0, 1)}</span>
          <h1 className="font-(family-name:--display) text-[clamp(2.25rem,4.3vw,4rem)] leading-[1.02] font-(--title-weight) tracking-[-0.055em]">On rend<br />la monnaie, toutes les monnaies</h1>
          <p className="mt-5 max-w-[27em] text-[1.125rem] leading-relaxed">Un compte, sept monnaies. Vous encaissez en yens, vous payez en francs, et l’on change au moment où vous le dites. Jamais avant.</p>
          <p className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-7"><Go href="#debut" className="bg-[#fff]! text-[#0047ff]!">Ouvrir un compte</Go><a href="#tour" className={join(RING, "inline-flex min-h-11 items-center rounded-(--press) font-semibold underline decoration-2 underline-offset-6")}>Faire le tour du tableau</a></p>
        </div>
        <div className="flex items-center rounded-(--round) bg-(--ink) p-3 sm:p-5 lg:col-span-7"><Board base={base} onBase={setBase} loud={loud} /></div>
        <div className="grid content-between gap-4 rounded-(--round) bg-(--card) p-6 sm:p-7 lg:col-span-4">
          <Dial label="Vous donnez" shown={cash(given, base)} value={step} min={10} max={1_000} step={10} onChange={setStep} />
          <Choice label="Vous voulez" options={CODES.filter((code) => code !== base).map((code) => [code, code] as const)} value={to} onChange={setWant} item="px-3!" />
          <Flip label="Entendre claquer les palettes" on={loud} onChange={setLoud} />
        </div>
        <div className="flex flex-col rounded-(--round) border border-(--line) p-6 sm:p-7 lg:col-span-5">
          <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.75rem,2.9vw,2.5rem)] leading-tight font-(--title-weight) tracking-[-0.05em] tabular-nums">Voici {cash(back, to)}</p>
          <ul className="my-auto flex flex-wrap items-end gap-x-6 gap-y-4 pt-6 pb-3">
            {till.map(({ worth, many }) => (
              <li key={worth} aria-label={`${many} fois ${worth.toLocaleString("fr-FR")}`} className={join("flex items-center justify-center font-semibold tabular-nums", worth >= MONEY[to].paper ? "h-11 w-21 rounded-[5px] border-2 border-(--ink) bg-[radial-gradient(circle_at_50%_50%,#dfe7ff_0_34%,#fff_35%)]" : worth >= MONEY[to].paper / 25 ? "size-11 rounded-full border-2 border-(--ink) bg-(--tint) text-[0.9375rem] text-[#fff]" : "size-9.5 rounded-full border-2 border-(--ink) bg-(--ink) text-[0.8125rem] text-[#fff]", many > 5 && "text-[0.8125rem]")} style={{ boxShadow: Array.from({ length: Math.min(many, 5) - 1 }, (_, i) => `${i * 4 + 4}px ${-4 - i * 4}px 0 -2px #fff, ${i * 4 + 4}px ${-4 - i * 4}px 0 0 #08090c`).join() || undefined }}>{many > 5 && `${many}\u00a0×\u00a0`}{worth.toLocaleString("fr-FR", { minimumFractionDigits: worth % 1 ? 2 : 0 })}</li>
            ))}
          </ul>
          <p className="text-(--soft)">{pieces > 1 ? `${pieces}\u00a0billets et pièces\u00a0: on ne peut pas rendre avec moins.` : "Une seule coupure suffit."}</p>
        </div>
        <div className="overflow-hidden rounded-(--round) bg-(--ink) px-5 lg:col-span-3">
          <dl className="mx-auto max-w-xs bg-[#fff] px-5 pt-6 pb-8 text-[1rem] [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_bottom/14px_51%_repeat-x,linear-gradient(#000_0_0)_top/100%_calc(100%-7px)_no-repeat]">
            {[["Donné", cash(given, base)], ["Au cours de", quote(cross(base, to))], ["Vaut", cash(worth * unit, to)], ["Commission, 0,3\u00a0%", cash(fee * unit, to)], ["Arrondi à la pièce", cash((worth - fee - paid) * unit, to)]].map(([what, much]) => <div key={what} className="flex justify-between gap-3 border-b border-dashed border-(--line) py-2"><dt className="text-(--soft)">{what}</dt><dd className="text-end tabular-nums">{much}</dd></div>)}
            <div className="flex flex-wrap justify-between gap-x-3 pt-3 font-semibold"><dt>Rendu</dt><dd className="text-[1.25rem] tabular-nums">{cash(back, to)}</dd></div>
          </dl>
        </div>
      </div>
      <p className="mx-auto mt-4 max-w-[92rem] text-[0.9375rem] text-(--soft)">Cours d’exemple, figés pour cette page. Touchez une ligne du tableau pour changer de monnaie.</p>
    </section>
  );
}

/** Des changes à la suite : chaque étape prend sa commission, et rien d'autre ne se perd. */
function Round() {
  const host = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<readonly Code[]>(["EUR", "GBP", "MAD"]);
  const last = path.at(-1) ?? "EUR";
  const left = 1_000 * (1 - CUT) ** (path.length - 1);
  const spot = (code: Code) => {
    const turn = (CODES.indexOf(code) / CODES.length) * 2 * Math.PI;
    return [50 + 41 * Math.sin(turn), 50 - 41 * Math.cos(turn)] as const;
  };
  const visit = (code: Code) => setPath((old) => (old.at(-1) === code ? old : [...old, code]));
  useTour(host, (["USD", "CHF", "JPY", "CAD", "EUR"] as const).map((code, i) => [i ? 1100 : 900, () => visit(code)] as const));
  return (
    <div ref={host} className="mx-auto w-full max-w-[36rem]">
      <div className="relative aspect-square">
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0">
          <circle cx="50" cy="50" r="41" fill="none" className="stroke-(--line)" strokeWidth=".4" />
          {path.slice(1).map((code, i) => {
            const [[x, y], [u, v]] = [spot(path[i] ?? "EUR"), spot(code)];
            return <path key={i} d={`M${x} ${y}L${u} ${v}`} pathLength="1" fill="none" className="stroke-(--tint) [stroke-dasharray:1] transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none starting:[stroke-dashoffset:1]" strokeWidth=".9" strokeLinecap="round" />;
          })}
        </svg>
        <p aria-live="polite" className="absolute inset-0 m-auto flex h-fit w-[52%] flex-col items-center rounded-(--round) bg-(--paper) px-2 py-4 text-center"><b className="font-(family-name:--display) text-[clamp(1.125rem,5.6vw,1.375rem)] leading-tight sm:text-[clamp(1.375rem,3.2vw,2.25rem)] font-(--title-weight) tracking-[-0.05em] tabular-nums">{cash(left * MONEY[last].rate, last)}</b><span className="mt-1 leading-snug text-(--soft)">{path.length < 2 ? "Touchez une monnaie." : `soit ${cash(left, "EUR")}, après ${path.length - 1}\u00a0change${path.length > 2 ? "s" : ""}`}</span></p>
        {CODES.map((code) => {
          const [x, y] = spot(code);
          return <button key={code} type="button" aria-label={`${code}, changer ${MONEY[code].said}`} aria-current={code === last || undefined} onClick={() => visit(code)} className={join(RING, "absolute flex size-14 -translate-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-(--ink) font-semibold transition-colors duration-200 sm:size-18 sm:text-[1.125rem]", code === last ? "bg-(--tint) text-(--on-tint)" : "bg-(--paper) hover:bg-(--card)")} style={{ left: `${x}%`, top: `${y}%` }}>{code}</button>;
        })}
      </div>
      <p className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1"><Act kind="line" onClick={() => visit("EUR")}>Rentrer en euros</Act><Act kind="bare" onClick={() => setPath(["EUR"])}>Repartir de zéro</Act></p>
    </div>
  );
}

export function ComptoirPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><rect x="2" y="1.5" width="20" height="21" rx="4" className="fill-(--ink)" /><path d="M2 12h20" stroke="#fff" strokeWidth="1.5" /><path d="M16 7.5a5.5 5.5 0 100 9" fill="none" stroke="#fff" strokeWidth="2.6" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Comptoir" mark={mark} links={[["Le tableau", "#demo"], ["Le tour", "#tour"], ["Le compte", "#fonctions"], ["Tarifs", "#tarifs"]]} act={["Ouvrir un compte", "#debut"]} />
      <main>
        <Counter />
        <ProofNames say="Ils paient d’un côté, encaissent de l’autre" names={["Laine d’Écosse", "Nori & Fils", "Zellige & Cie", "Le Canoë bleu", "Horloges Favre"]} note="Clients d’exemple&nbsp;: ces maisons n’existent pas." />
        <Part name="extra" id="tour" tone="card" inner="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <Title>Faites le tour, et comptez en rentrant</Title>
            <Lead className="mt-6">Partez avec mille euros et passez de monnaie en monnaie. Un tableau honnête ne fuit pas&nbsp;: au retour, il manque nos trois pour mille à chaque étape, et pas un centime d’autre.</Lead>
            <Lead className="mt-4">Un comptoir qui arrondit les cours dans son sens se démasque comme ça.</Lead>
          </div>
          <Round />
        </Part>
        <Columns
          title="Derrière le comptoir"
          items={[
            { title: "Une adresse par monnaie", text: "Vos clients paient comme ils paieraient leur voisin. Personne ne parle de virement international.", figure: <Flaps word="IBAN" className="text-[2.25rem]" /> },
            { title: "Une carte qui choisit", text: "Elle puise dans la monnaie du pays. S’il en manque, elle change juste la différence.", figure: <Flaps word="CARTE" className="text-[2.25rem]" /> },
            { title: "Un prix qui tient un mois", text: "Le cours de votre devis est figé trente jours. Votre client réfléchit, vous dormez.", figure: <Flaps word="DEVIS" className="text-[2.25rem]" /> },
            { title: "Un cours qui vous appelle", text: "Donnez votre chiffre. S’il passe, vous êtes prévenu, et rien n’est fait sans vous.", figure: <Flaps word="SEUIL" className="text-[2.25rem]" /> },
            { title: "Des salaires sans frontière", text: "Une seule liste, chacun payé dans sa monnaie, le même matin.", figure: <Flaps word="PAIE" className="text-[2.25rem]" /> },
            { title: "Des comptes en une langue", text: "Chaque écriture garde le cours de son jour. Votre comptable lit tout en euros.", figure: <Flaps word="BILAN" className="text-[2.25rem]" /> },
          ]}
        />
        <PlanLines
          tone="ink"
          title="Trois comptoirs"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Passage", text: "Deux monnaies, une carte, pour voir.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Maison", text: "Les sept monnaies, dix cartes, les devis à cours figé.", prices: ["19\u00a0€", "190\u00a0€"] },
            { name: "Groupe", text: "Plusieurs sociétés, les salaires, un accès pour vos outils.", prices: ["79\u00a0€", "790\u00a0€"] },
          ]}
          act="Ouvrir un compte"
          note="Et 0,3&nbsp;% par change, dans les trois. L’année coûte dix mois."
        />
        <FaqSplit
          title="Avant de changer"
          lead="Tout ce que l’on n’ose pas demander quand il y a la queue."
          items={[
            ["D’où viennent les cours\u00a0?", "Du marché, à la seconde du change. Notre commission est à part, sur le ticket\u00a0: elle n’est jamais fondue dans le cours."],
            ["Faut-il attendre un meilleur cours\u00a0?", "Nous n’en savons rien, et ne donnons pas de conseil. Nous affichons, vous décidez."],
            ["Et le week-end\u00a0?", "Le marché des changes est fermé. Nous montrons le dernier cours du vendredi, avec son heure."],
            ["Rendez-vous vraiment des billets\u00a0?", "Non, c’est un dessin. Mais le compte est bon, avec les coupures les plus courantes et le moins possible."],
          ]}
        />
        <EndBand title="Le comptoir est ouvert" lead="Un compte en dix minutes, le premier change dans la foulée." act={["Ouvrir un compte", "#haut"]} second={["Revoir le tableau", "#demo"]} art={<Flaps word="BIENVENUE" className="mt-12 text-[clamp(1.875rem,9.4vw,7.25rem)]" />} />
      </main>
      <FootGiant name="Comptoir" letter={0.8} links={[["Le tableau", "#demo"], ["Le tour", "#tour"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Comptoir, ses clients et ses prix sont imaginaires, aucun argent n’est changé, et les cours sont des exemples figés. Les croisements, la commission et le rendu sont vraiment calculés, avec les coupures courantes de chaque pays." />
    </div>
  );
}
