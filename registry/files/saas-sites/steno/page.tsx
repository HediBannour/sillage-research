"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
