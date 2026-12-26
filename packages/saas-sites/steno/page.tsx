"use client";

import { useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Steps } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavBar, type Way } from "../kit/nav";
import { Act, Glyph, Go, Lead, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#fbf3b4",
  card: "#fffbe0",
  ink: "#16321f",
  soft: "#4f5f3e",
  line: "#d9cf85",
  tint: "#1f6b3a",
  onTint: "#fffbe0",
  display: "'Newsreader Variable', Georgia, serif",
  text: "'Newsreader Variable', Georgia, serif",
  round: 5,
  press: 5,
  weight: 480,
  track: -0.035,
  lead: 1,
  size: 4,
};
const LINKS: readonly Way[] = [["La réunion", "#demo"], ["En trois temps", "#fonctions"], ["Les signes", "#signes"], ["Tarifs", "#tarifs"]];

// --- L'écriture ------------------------------------------------------------
type Curve = readonly [number, number, number, number, number, number];
const flat = (x: number, y: number): readonly Curve[] => [[x * 0.33, y * 0.38, x * 0.66, y * 0.7, x, y]];
/** Un signe par son. Voyelles en boucles, consonnes en traits. Chaque courbe part de là où la précédente s'arrête. */
const SIGNS: Record<string, readonly Curve[]> = {
  a: [[13, 0, 17, -20, 6, -20], [-6, -20, -5, -1, 13, 0]],
  b: [[-11, 6, -12, 19, -1, 25]],
  d: flat(17, -16),
  e: [[9, 0, 12, -12, 4, -12], [-4, -12, -3, -1, 10, 0]],
  f: [[8, 3, 8, 10, 1, 14]],
  g: [[2, -15, 18, -16, 22, 0]],
  i: [[5, 0, 8, -8, 3, -8], [-2, -8, -2, -1, 7, 0]],
  j: flat(-6, 19),
  k: [[1, -9, 11, -10, 13, 0]],
  l: [[3, 12, 18, 13, 24, 0]],
  m: [[7, -3, 15, -3, 23, 0]],
  n: [[4, -2, 8, -2, 12, 0]],
  o: [[9, 0, 12, 13, 4, 13], [-4, 13, -3, 1, 10, 0]],
  p: [[-7, 4, -7, 11, 0, 14]],
  r: [[2, 6, 10, 7, 13, 0]],
  s: [[4, 1, 5, 5, 1, 8]],
  t: flat(9, -9),
  u: [[13, 0, 17, 20, 6, 20], [-6, 20, -5, 1, 13, 0]],
  v: [[12, 5, 12, 18, 1, 25]],
  x: flat(8, 10),
};
const bare = (word: string) => word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\d]/g, "");
/** On écrit ce que l'on entend : « eau » devient o, le s de « mots » se tait. E garde un é, que la fin du mot n'emporte pas ; ! garde la consonne d'avant un e muet. */
const SOUNDS: readonly (readonly [RegExp, string])[] = [[/(.)\1/g, "$1"], [/gu(?=[eiyE])/g, "G"], [/e(?=an)/g, ""], [/e?au/g, "o"], [/oi/g, "ua"], [/ou/g, "u"], [/ai|ei/g, "E"], [/(ez|er|et)$/, "E"], [/en(?![aeiouE])/g, "an"], [/ch(?=[lrn])/g, "k"], [/ch/g, "j"], [/ph/g, "f"], [/c(?=[eiyE])/g, "s"], [/g(?=[eiyE])/g, "j"], [/qu?|c/g, "k"], [/z/g, "s"], [/w/g, "v"], [/y/g, "i"], [/h/g, ""], [/([^aeiou])es?$|(.[iu])es?$/, "$1$2!"], [/([^!])[st]+$/, "$1"], [/(?<=[rnou])d$|(?<=u|ua|ri)x$|(?<=[aoum])p$/, ""]];
const heard = (word: string) =>
  SOUNDS.reduce((sum, [from, to]) => sum.replace(from, to), word.toLowerCase().replace(/[éèêë]/g, "E").replace(/ï/g, "I").replace(/ç/g, "s").normalize("NFD").replace(/[^a-zEI]/g, "")).replace("!", "").toLowerCase();

/** Le mot en un seul trait de plume, et le cadre qui le contient tout juste. */
function pen(word: string) {
  let [x, y] = [0, 0];
  let path = "M0 0";
  const seen: [number, number][] = [[0, 0]];
  const run = ([ax, ay, bx, by, cx, cy]: Curve) => {
    path += `C${x + ax} ${y + ay} ${x + bx} ${y + by} ${x + cx} ${y + cy}`;
    for (const t of [0.25, 0.5, 0.75, 1]) {
      const [p, q, r] = [3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      seen.push([x + p * ax + q * bx + r * cx, y + p * ay + q * by + r * cy]);
    }
    x += cx;
    y += cy;
  };
  for (const sound of heard(word)) {
    const curves = SIGNS[sound] ?? [];
    const drop = curves.at(-1)?.[5] ?? 0;
    // Trop bas ou trop haut : un délié ramène la plume vers la ligne.
    if (y > 15 && drop >= 0) run([5, -1, 7, -6, 9, -14]);
    if (y < -15 && drop <= 0) run([1, 5, 3, 9, 6, 14]);
    curves.forEach((curve, i) => run(i ? ([curve[0] - (curves[0]?.[4] ?? 0), curve[1] - (curves[0]?.[5] ?? 0), curve[2] - (curves[0]?.[4] ?? 0), curve[3] - (curves[0]?.[5] ?? 0), curve[4] - (curves[0]?.[4] ?? 0), curve[5] - (curves[0]?.[5] ?? 0)] as const) : curve));
  }
  const [xs, ys] = [seen.map(([one]) => one), seen.map(([, one]) => one)];
  const [left, top] = [Math.min(...xs) - 2, Math.min(...ys) - 2];
  return { path, left, top, wide: Math.max(8, Math.max(...xs) - left + 3), high: Math.max(8, Math.max(...ys) - top + 3) };
}
/**
 * `unit` : la taille d'une unité de dessin. Tous les signes d'un même endroit ont la même, comme sous une même main.
 * `wait` : le mot se trace, après tant de millisecondes. Trois passages décalés font le plein et le délié d'une plume.
 */
function Sign({ word, unit, wait, className }: { word: string; unit?: string; wait?: number; className?: string }) {
  const { path, left, top, wide, high } = pen(word);
  const style: CSSProperties | undefined = wait === undefined ? undefined : { strokeDasharray: 1, animation: `steno-trace ${0.35 + word.length * 0.07}s ${wait}ms cubic-bezier(0.4,0,0.3,1) both` };
  return (
    <svg viewBox={`${left} ${top} ${wide} ${high}`} aria-hidden style={unit ? { width: `calc(${wide.toFixed(1)} * ${unit})` } : undefined} className={join("max-w-full overflow-visible fill-none stroke-(--tint) stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      {[0, 0.45, 0.9].map((by) => <path key={by} d={path} pathLength={1} style={style} transform={`translate(${by} ${by})`} className="motion-reduce:animate-none!" />)}
    </svg>
  );
}

// --- La réunion ------------------------------------------------------------
interface Said {
  at: string;
  who: string;
  /** Ce qui a été dit, puis ce que l'on en note. */
  text: string;
  note: string;
}
const TALK: readonly Said[] = [
  { at: "0:40", who: "Odette", text: "Bon. Le bail est signé, on quitte la rue des Tanneurs le 14 mars.", note: "Départ de la rue des Tanneurs le 14 mars. Le bail est signé." },
  { at: "3:05", who: "Karim", text: "Pour le budget, je suis à 8\u00a0200 euros, camion compris. Le détail part jeudi.", note: "Budget\u00a0: 8\u00a0200\u00a0€, camion compris. Karim envoie le détail jeudi." },
  { at: "6:20", who: "Paul", text: "J’ai compté les cartons. Soixante. Il m’en manque quarante, au moins.", note: "Il manque quarante cartons. Paul en a soixante." },
  { at: "9:12", who: "Odette", text: "La presse, elle ne passera pas la porte. Ou on la démonte, ou c’est la grue.", note: "La presse ne passe pas la porte. À trancher\u00a0: la démonter, ou louer une grue." },
  { at: "12:48", who: "Karim", text: "La grue, j’ai demandé, c’est 900 euros la demi-journée. Sans le chauffeur.", note: "Grue\u00a0: 900\u00a0€ la demi-journée, chauffeur en plus." },
  { at: "15:30", who: "Paul", text: "Et les clients, on leur dit quand\u00a0? Moi je mettrais un mot sur la porte le 1er mars.", note: "Prévenir les clients le 1er mars, avec un mot sur la porte. Idée de Paul." },
  { at: "18:02", who: "Odette", text: "Les clés, je m’en charge. L’état des lieux aussi, tant qu’à faire.", note: "Odette s’occupe des clés et de l’état des lieux." },
  { at: "21:15", who: "Karim", text: "Internet, c’est trois semaines de délai. Il faut commander avant vendredi.", note: "Commander internet avant vendredi\u00a0: trois semaines de délai." },
  { at: "24:40", who: "Paul", text: "Et le gâteau, c’est qui\u00a0?", note: "Le gâteau\u00a0: la question est posée, personne n’a répondu." },
];
const stem = (word: string) => bare(word).replace(/[sx]$/, "").slice(0, 6);
/** Une espace entre deux mots. Celle de « 8 200 » n'en est pas une : qui note « 8200 » retrouve le budget. */
const cut = (text: string) => text.split(/(?<!\d)[\s’']+|[\s’']+(?!\d{3})/);
/** Même début, ou même son : « budjet » retrouve « budget », comme il se trace. */
const same = (a: string, b: string) => (stem(a).length > 2 || /^\d+$/.test(a)) && (stem(a) === stem(b) || (heard(a).length > 2 && heard(a) === heard(b)));
/** La phrase qui parle le plus de ce que l'on a griffonné : un long mot compte plus qu'un court, le début de la note plus que la fin. */
function source(scribble: string): number {
  const scores = TALK.map(({ text, note }) =>
    cut(scribble).reduce((sum, word) => {
      const at = cut(note).findIndex((one) => same(one, word));
      return sum + word.length * ((at < 0 ? 0 : 4 - at * 0.2) + (cut(text).some((one) => same(one, word)) ? 1 : 0));
    }, 0),
  );
  const best = Math.max(...scores);
  return best > 0 ? scores.indexOf(best) : -1;
}
const marked = (text: string, scribble: string): ReactNode[] =>
  text.split(/((?<!\d)[\s’]+|[\s’]+(?!\d{3}))/).map((word, i) => (cut(scribble).some((one) => same(word, one)) ? <mark key={i} className="bg-transparent text-inherit underline decoration-(--tint) decoration-[3px] underline-offset-4">{word}</mark> : word));

function Meeting() {
  const host = useRef<HTMLDivElement>(null);
  const [scribbles, setScribbles] = useState<readonly string[]>(["budget", "presse", "clients"]);
  const [draft, setDraft] = useState("");
  const [lit, setLit] = useState(-1);
  const add = (word: string) => {
    const clean = word.trim();
    if (!clean || scribbles.includes(clean)) return setDraft("");
    setScribbles([...scribbles.slice(-4), clean]);
    setLit(source(clean));
    setDraft("");
  };
  const typed = (word: string, wait: number) => [...word].map((_, i) => [i ? 110 : wait, () => setDraft(word.slice(0, i + 1))] as const);
  useTour(host, [...typed("grue", 1700), [700, () => add("grue")], ...typed("clés", 1900), [700, () => add("clés")], [2200, () => setLit(-1)]], 0.35);
  const used = new Map(scribbles.map((word) => [source(word), word]));

  return (
    <div ref={host} id="demo" data-part="demo" className="mx-auto grid max-w-(--wide) scroll-mt-24 grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-12">
      <div className="relative rounded-(--round) bg-(--card) shadow-[0_2px_0_var(--line),0_34px_50px_-34px_rgb(60_50_0/0.6)]">
        {/* La spirale, puis la ligne du milieu : à gauche ce que l'on jette, à droite ce que l'on garde. */}
        <span aria-hidden className="absolute inset-x-4 -top-4 h-9 bg-[radial-gradient(circle_at_50%_74%,var(--ink)_3.2px,transparent_3.8px),linear-gradient(90deg,transparent_43%,#8a8f86_43%_50%,#e9ece4_50%_57%,transparent_57%)] bg-[size:26px_100%] [background-position:0_0,0_0]" />
        <span aria-hidden className="absolute inset-y-12 left-[31%] w-1 border-x border-(--tint)/45 max-sm:hidden" />
        <div className="flex items-baseline justify-between gap-4 px-5 pt-10 pb-3 text-[1.0625rem] sm:px-7"><b className="font-semibold">Déménagement de l’atelier</b><span className="text-(--soft)">26 minutes, trois voix</span></div>
        <ul>
          {scribbles.map((word) => {
            const from = source(word);
            const said = TALK[from];
            return (
              <li key={word} onPointerEnter={() => setLit(from)} onPointerLeave={() => setLit(-1)} className={join("group grid items-center gap-x-10 gap-y-1 border-t border-(--line) px-5 py-3 transition-colors duration-200 sm:grid-cols-[calc(31%-2.6rem)_1fr] sm:px-7", lit === from && from >= 0 && "bg-(--paper)")}>
                <div className="flex items-center gap-3 sm:block">
                  <Sign word={word} unit="1.45px" wait={0} className="shrink-0" />
                  <span className="flex items-center text-[1rem] text-(--soft)">{word}
                    <button type="button" aria-label={`Rayer ${word}`} onClick={() => setScribbles(scribbles.filter((one) => one !== word))} className={join(RING, "-my-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full opacity-60 group-hover:opacity-100 focus-visible:opacity-100")}><Glyph name="cross" /></button>
                  </span>
                </div>
                <p className="text-[1.25rem] leading-snug transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-x-2 starting:opacity-0">
                  {said ? <>{marked(said.note, word)} <span className="text-[1rem] whitespace-nowrap text-(--soft)">{said.who}, à {said.at}</span></> : <span className="text-(--soft)">Personne n’en a parlé. C’était peut-être à vous de le faire.</span>}
                </p>
              </li>
            );
          })}
        </ul>
        <form onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!draft.trim()) event.currentTarget.querySelector("input")?.focus(); add(draft); }} className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-10 gap-y-2 border-t-2 border-(--ink) px-5 py-4 sm:grid-cols-[calc(31%-2.6rem)_minmax(0,1fr)] sm:px-7">
          <div className="flex min-h-14 items-center">{draft && <Sign word={draft} unit="1.45px" />}</div>
          <div className="flex gap-2">
            <input value={draft} maxLength={18} onChange={(e) => setDraft(e.currentTarget.value)} aria-label="Griffonner un mot de la réunion" placeholder="Carton, gâteau…" autoComplete="off" className={join(RING, "h-12 min-w-0 flex-1 rounded-(--press) border-2 border-(--ink) bg-(--card) px-3.5 text-[1.125rem] placeholder:text-(--soft)")} />
            <Act type="submit" className="min-h-12!">Noter</Act>
          </div>
        </form>
        <p aria-live="polite" className="sr-only">{scribbles.length > 0 && `${scribbles.at(-1)}\u00a0: ${TALK[source(scribbles.at(-1) ?? "")]?.note ?? "personne n’en a parlé"}`}</p>
      </div>
      <div>
        <h2 className="text-[1.25rem] font-semibold">Ce qui s’est dit</h2>
        <ol className="mt-3 max-h-[33rem] overflow-y-auto border-y border-(--line) [scrollbar-width:thin]" tabIndex={0} aria-label="Transcription de la réunion">
          {TALK.map(({ at, who, text }, i) => (
            <li key={at} className={join("grid grid-cols-[3rem_1fr] gap-2 border-b border-(--line) px-2 py-2.5 text-[1rem] leading-snug transition-colors duration-200 last:border-b-0", lit === i ? "bg-(--tint) text-(--on-tint)" : used.has(i) ? "text-(--ink)" : "text-(--soft)")}>
              <span className="tabular-nums">{at}</span>
              <span><b className="font-semibold">{who}.</b> {lit === i ? text : marked(text, used.get(i) ?? "")}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const ALPHABET = Object.keys(SIGNS);
/** Le tableau des signes, et un prénom écrit avec. Les signes employés s'allument. */
function Chart() {
  const [name, setName] = useState("Capucine");
  const sounds = new Set(heard(name));
  return (
    <section id="signes" data-part="extra" className="scroll-mt-16 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
          <Title>Votre prénom tient en un seul trait</Title>
          <Lead>La sténographie écrit ce qu’on entend, sans lever la plume. Une boucle par voyelle, un trait par consonne, et les lettres muettes restent muettes.</Lead>
        </div>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
          <div className="flex min-h-[19rem] flex-col justify-between rounded-(--round) bg-(--paper) bg-[linear-gradient(transparent_calc(100%-1px),var(--line)_0)] bg-[size:100%_3rem] p-6 sm:p-8">
            <div className="grid min-h-52 flex-1 place-items-center"><Sign key={name} word={name || "a"} unit="5px" wait={0} className="max-h-60" /></div>
            <label className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[1.125rem]">
              Un prénom
              <input value={name} maxLength={14} onChange={(e) => setName(e.currentTarget.value)} autoComplete="off" className={join(RING, "h-12 min-w-0 flex-1 rounded-(--press) border-2 border-(--ink) bg-(--card) px-3.5 text-[1.25rem]")} />
            </label>
          </div>
          <div>
            <ul aria-label="Les vingt signes" className="grid grid-cols-5 border-t border-l border-(--line)">
              {ALPHABET.map((letter) => {
                const on = sounds.has(letter);
                return <li key={letter} className={join("relative grid aspect-square place-items-center border-r ps-2 pb-2 border-b border-(--line) transition-colors duration-200", on && "bg-(--ink) text-(--paper) [--tint:var(--paper)]")}><Sign word={letter} unit="min(1.7px,0.38vw)" /><span className="absolute bottom-0.5 left-2 text-[1rem] max-sm:bottom-0 max-sm:left-1.5">{letter}</span></li>;
              })}
            </ul>
            <p className="mt-4 text-[1rem] leading-relaxed text-(--soft)">Cet alphabet a été dessiné pour la page. Il n’appartient à aucune méthode, et aucun examen ne le demande.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const FREE = 10;
const bill = (many: number) => Math.min(14, Math.max(0, many - FREE) * 0.5);
/** Le temps passé, sans arrondi flatteur : une réunion ne dure pas une heure. */
const spent = (many: number) => (many < 2 ? `${many * 40}\u00a0min` : `${Math.floor((many * 40) / 60)}\u00a0h${many % 3 ? `\u00a0${(many * 40) % 60}` : ""}`);
const euros = (sum: number) => sum.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: sum % 1 ? 2 : 0 });

export function StenoPage() {
  const sign = <Sign word="sténo" className="h-7 w-auto stroke-[2.4]" />;
  const lines = [["Griffonnez", "trois", "mots,"], ["gardez", "toute", "la", "réunion"]];
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="steno" precedence="low">{"@keyframes steno-trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}"}</style>
      <NavBar name="Sténo" mark={sign} links={LINKS} act={["Prendre des notes", "#debut"]} />
      <main>
        {/* `--pen` : le corps du titre. `--rule` : l’écart des lignes du papier, compté pour que chaque ligne du titre soit posée sur l’une d’elles. */}
        <section data-part="hero" className="overflow-hidden pb-24 [--pen:clamp(3.1rem,9.2vw,8.284rem)] [--rule:calc(var(--pen)*0.845)] md:[--rule:calc(var(--pen)*0.4225)]">
          <div className="bg-[linear-gradient(transparent_calc(100%-1px),var(--line)_0)] bg-[size:100%_var(--rule)] px-5 text-[length:var(--pen)] sm:px-8 lg:px-12">
            {/* Chaque mot du titre, sous son signe : la page se lit deux fois. */}
            <h1 className="mx-auto max-w-(--wide) pt-[1.085em] pb-[0.605em] leading-[0.95] font-[440] tracking-[-0.055em] md:pt-[0.24em] md:pb-[0.1825em]">
              {lines.map((line, row) => (
                <span key={row} className="block">
                  {line.map((word, i) => (
                    <span key={word}>
                      <span className="relative inline-block pt-[0.74em]">
                        <Sign word={word} unit="0.018em" wait={250 + row * 1500 + i * 420} className="absolute bottom-[0.99em] left-1/2 max-w-none! -translate-x-1/2 stroke-[1.35]" />
                        {word}
                      </span>{" "}
                    </span>
                  ))}
                </span>
              ))}
            </h1>
          </div>
          <div className="px-5 sm:px-8 lg:px-12">
            <div className="mx-auto mt-9 mb-16 flex max-w-(--wide) flex-wrap items-end justify-between gap-x-16 gap-y-7">
              <p className="max-w-[29em] text-[1.3125rem] leading-[1.42]">Sténo écoute avec vous. Vous jetez un mot quand quelque chose compte. À la fin, chaque mot est devenu une phrase, et vous savez qui l’a dite.</p>
              <p className="flex flex-wrap items-center gap-x-7 gap-y-3"><Go href="#debut">Prendre des notes</Go><Go kind="bare" href="#signes" className="decoration-(--soft)!">Écrire mon prénom</Go></p>
            </div>
            <Meeting />
          </div>
        </section>
        <Steps
          title="Une réunion se prend en trois temps"
          items={[
            { title: "Avant, rien", text: "Aucun robot ne rejoint l’appel. Sténo écoute depuis votre ordinateur, avec l’accord de tout le monde\u00a0: il vous rappelle de le demander.", figure: <span className="flex h-20 items-end"><Sign word="avant" unit="1.7px" /></span> },
            { title: "Pendant, trois mots", text: "Un mot par idée, avec les fautes. Le reste du temps, regardez les gens. Ils le remarquent.", figure: <span className="flex h-20 items-end"><Sign word="pendant" unit="1.7px" /></span> },
            { title: "Après, tout est là", text: "Vos mots sont des phrases. Celles que personne n’a dites ne sont pas inventées\u00a0: la ligne reste vide.", figure: <span className="flex h-20 items-end"><Sign word="après" unit="1.7px" /></span> },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "J’avais écrit «\u00a0vis\u00a0». J’ai retrouvé la phrase entière, qui l’avait dite, et de quelle vis on parlait.", who: "Hermine Szabó", role: "conductrice de travaux, Atelier Ronsard" }}
          note="Personne d’exemple&nbsp;: ni elle, ni l’atelier, ni la vis n’existent."
          side={<Sign word="visse" unit="7px" className="mx-auto max-lg:hidden" />}
        />
        <Chart />
        <PlanMeter
          title="Le prix d’une réunion"
          lead="Les dix premières du mois sont offertes. Ensuite cinquante centimes, avec un plafond&nbsp;: au-delà, c’est vous qu’il faut plaindre."
          dial={{ label: "Réunions par mois", min: 0, max: 60, from: 22, show: (many) => String(many) }}
          price={(many) => euros(bill(many))}
          lines={(many) => [["Offertes", String(Math.min(many, FREE))], [`Payantes, à ${euros(0.5)}`, String(Math.max(0, many - FREE))], ["Plafond", bill(many) === 14 ? "atteint" : euros(14)], ["Vous y passez, à 40 minutes l’une", spent(many)]]}
          act="Prendre les dix offertes"
          note="Prix par personne et par mois."
        />
        <FaqLines
          tone="card"
          title="Relu et corrigé"
          items={[
            ["Faut-il savoir la sténo\u00a0?", "Non. Vous tapez des mots ordinaires. Les signes sont là parce qu’ils sont beaux, et parce que nos grand-mères en couvraient des carnets entiers."],
            ["Les autres savent-ils qu’il écoute\u00a0?", "Oui, parce que vous le leur dites. Sténo affiche la phrase à lire avant de démarrer, et n’écoute pas tant qu’elle n’est pas dite."],
            ["Où va le son\u00a0?", "Nulle part. Il est transcrit sur votre ordinateur, puis effacé. Il ne reste que le texte."],
            ["Et s’il comprend de travers\u00a0?", "Chaque phrase garde le moment d’où elle vient. Vous touchez l’heure, vous relisez ce qui a été dit."],
          ]}
        />
        <EndField title="La prochaine commence dans dix minutes" lead="Donnez-lui un nom, la page sera prête." label="De quoi parlera-t-on&nbsp;?" hint="Budget, déménagement, gâteau…" act="Préparer la page" done={(name) => `«\u00a0${name}\u00a0»\u00a0: page prête. Rien n’est parti, ceci est une démonstration.`} />
      </main>
      <FootColumns name="Sténo" mark={sign} links={LINKS} line="Trois mots suffisent, si ce sont les bons." note="Page de démonstration. Sténo, la réunion et ses participants sont imaginaires, les tarifs aussi. Le rapprochement entre vos mots et la transcription est fait pour de vrai, dans votre navigateur. L’alphabet est une invention." />
    </div>
  );
}
