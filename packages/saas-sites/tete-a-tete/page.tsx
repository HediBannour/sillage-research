"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { EndPoster, FootGiant } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Rows } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavCorner, type Way } from "../kit/nav";
import { Act, Choice, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffcf33",
  card: "#ffdc66",
  ink: "#1d1440",
  soft: "#4a3b57",
  line: "#d9a81a",
  tint: "#1d1440",
  onTint: "#ffffff",
  display: "'Jost Variable', Futura, system-ui, sans-serif",
  text: "'Jost Variable', Futura, system-ui, sans-serif",
  round: 28,
  press: 99,
  weight: 600,
  track: -0.015,
  lead: 0.98,
  size: 4.25,
  wide: 74,
};
/** Une couleur pleine par question. Toute la page la porte, pas seulement le haut. */
const LOOKS: readonly Look[] = [
  LOOK,
  { ...LOOK, paper: "#ff8e72", card: "#ffa58e", ink: "#2a0d2e", soft: "#55203c", line: "#d9674d", tint: "#2a0d2e" },
  { ...LOOK, paper: "#2b44c9", card: "#3b54d6", ink: "#ffffff", soft: "#e3e8ff", line: "#6c80ea", tint: "#ffcf33", onTint: "#1d1440", dark: true },
  { ...LOOK, paper: "#0a5c47", card: "#126853", ink: "#fff7df", soft: "#cfe6d3", line: "#3a8a73", tint: "#ff9ecb", onTint: "#2a0d2e", dark: true },
  { ...LOOK, paper: "#f9bcd6", card: "#fcd2e3", soft: "#4d2f5c", line: "#dc8fb2", tint: "#2b44c9" },
  { ...LOOK, paper: "#fbf6ea", card: "#ffffff", soft: "#574c6b", line: "#ddd3c0", tint: "#c9361a" },
];
/** Les deux visages, d'une question à l'autre : celui qui demande, celui qui répond. */
const PAIRS: readonly (readonly [string, string])[] = [["#ff6b4a", "#2b44c9"], ["#ffcf33", "#7a1f5c"], ["#ff9ecb", "#ffcf33"], ["#ffcf33", "#ff8e72"], ["#2b44c9", "#ff5a3c"], ["#0a5c47", "#ff8e72"]];
/** Celui qui attend votre première question, tout en bas : une couleur qui tranche sur chaque fond. */
const LAST = ["#ff6b4a", "#ffcf33", "#ff9ecb", "#0a5c47", "#ffcf33", "#ffcf33"];

// --- Les deux visages -------------------------------------------------------
/** Un profil tourné vers la droite, coupé à la bouche : le bas est une mâchoire, elle s'ouvre quand il parle. */
const SKULL = "M0 -52C50 -52 101 -17 138 0C212 34 262 116 268 206C270 240 260 262 264 284C270 320 330 382 342 420C347 442 330 453 300 457C291 459 287 470 292 483C301 498 320 501 316 521C313 533 300 537 286 539L120 560L0 600Z";
const JAW = "M0 520L120 540L286 540C304 545 315 553 311 573C306 591 287 593 284 611C284 631 305 643 301 677C294 717 250 739 196 745C160 751 150 791 156 900H0Z";
function Face({ fill, flip, talk, look = 0, className }: { fill: string; flip?: boolean; talk?: "ask" | "ready"; look?: number; className?: string }) {
  return (
    <svg viewBox="0 0 400 900" aria-hidden style={{ color: fill }} className={join("pointer-events-none h-full w-auto shrink-0 overflow-visible fill-current", flip && "-scale-x-100", className)}>
      <path d={JAW} className={join("origin-[120px_540px] motion-reduce:animate-none", talk === "ask" && "animate-[tete-jaw_300ms_ease-in-out_350ms_4_alternate]", talk === "ready" && "transition-[rotate] duration-200 ease-out group-has-[[data-option]:hover]/talk:rotate-[7deg] group-has-[[data-option]:focus-visible]/talk:rotate-[7deg]")} />
      <path d={SKULL} />
      <circle cx="58" cy="352" r="46" fill="var(--ink)" opacity="0.16" />
      <circle cx="203" cy="300" r="30" fill="#fffaf0" />
      <circle cx={214 + look} cy="302" r="14" fill="#1d1440" />
      <path d="M160 246q44-22 84-4" fill="none" stroke="#1d1440" strokeWidth="11" strokeLinecap="round" />
    </svg>
  );
}

// --- L'affiche --------------------------------------------------------------
const ASKS: readonly { ask: string; options: readonly string[] }[] = [
  { ask: "On se retrouve pour quoi\u00a0?", options: ["Un dîner", "Un concert", "Une idée"] },
  { ask: "À quelle heure\u00a0?", options: ["À midi", "Au couchant", "À minuit"] },
  { ask: "On sera combien\u00a0?", options: ["Deux, pas plus", "Six, bien choisis", "Beaucoup trop"] },
  { ask: "Et le thème de la soirée\u00a0?", options: [] },
];
const CROWD = [2, 6, 17];
const SKIES = [
  { sky: "#ffcf33", star: "#ff5a3c", ground: "#2b44c9", mark: "#fffaf0", faces: ["#0a5c47", "#ff9ecb"] },
  { sky: "#ff8e72", star: "#ffe27a", ground: "#7a1f5c", mark: "#ffcf33", faces: ["#2b44c9", "#f9bcd6"] },
  { sky: "#1d1440", star: "#ffe9a8", ground: "#ff5a3c", mark: "#fffaf0", faces: ["#ff9ecb", "#3b54d6"] },
];
/** Les réponses, et rien qu'elles : l'heure fait le ciel, l'occasion le motif, le nombre combien de fois, le thème le titre. */
function Poster({ picks, word, className }: { picks: readonly number[]; word: string; className?: string }) {
  const [what = 0, when = 0, many = 0] = picks;
  const { sky, star, ground, mark, faces } = SKIES[when] ?? { sky: "", star: "", ground: "", mark: "", faces: [] };
  const n = CROWD[many] ?? 2;
  const across = n > 6 ? 9 : n;
  const size = Math.min(52, 270 / across);
  return (
    <svg viewBox="0 0 300 420" role="img" aria-label={`Affiche\u00a0: ${told(picks, word)}`} className={className}>
      <path d="M0 0h300v420H0z" fill={sky} />
      {when === 2 ? <path d="M168 26a44 44 0 10 22 74 38 38 0 01-22-74z" fill={star} /> : <circle cx="150" cy={when === 1 ? 178 : 66} r={when === 1 ? 78 : 40} fill={star} />}
      {[0, 1].map((side) => <g key={side} fill={faces[side]} transform={side ? "translate(300 0) scale(-0.418 0.418)" : "scale(0.418)"}><path d={SKULL} /><path d={JAW} /><circle cx="203" cy="300" r="30" fill="#fffaf0" /><circle cx="216" cy="302" r="14" fill="#1d1440" /></g>)}
      <path d="M0 286h300v134H0z" fill={ground} />
      {Array.from({ length: n }, (_, i) => {
        const row = Math.floor(i / across);
        const inRow = row === 0 ? across : n - across;
        const x = 150 + ((i % across) - (inRow - 1) / 2) * size;
        const y = n > 6 ? 304 + row * 28 : 319;
        const r = size * 0.38;
        return what === 0 ? (
          <g key={i} fill="none" stroke={mark} strokeWidth={r * 0.17}><circle cx={x} cy={y} r={r} /><circle cx={x} cy={y} r={r * 0.55} fill={star} /></g>
        ) : what === 1 ? (
          <path key={i} d={[-0.75, -0.25, 0.25, 0.75].map((dx, k) => `M${x + dx * r} ${y + r}v${-r * (0.7 + ((i * 7 + k * 5) % 6) * 0.26)}`).join("")} stroke={mark} strokeWidth={r * 0.32} />
        ) : (
          <g key={i} stroke={mark} strokeWidth={r * 0.17}><circle cx={x} cy={y} r={r * 0.48} fill={star} stroke="none" /><path d={Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return `M${x + Math.cos(a) * r * 0.66} ${y + Math.sin(a) * r * 0.66}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`; }).join("")} /></g>
        );
      })}
      <text x="150" y="398" textAnchor="middle" fill="#fffaf0" fontFamily={LOOK.display} fontWeight="700" fontSize={Math.min(66, 440 / Math.max(4, word.length))} letterSpacing="-1">{word}</text>
    </svg>
  );
}
function told(picks: readonly number[], word: string) {
  const [what = 0, when = 0, many = 0] = picks;
  return `${ASKS[0]?.options[what] ?? ""} ${(ASKS[1]?.options[when] ?? "").toLowerCase()}, ${["à deux", "à six", "à dix-sept"][many] ?? ""}, sur le thème «\u00a0${word}\u00a0»`;
}

// --- La conversation --------------------------------------------------------
interface Turn {
  at: number;
  /** Ce que l'on quitte : la couleur d'avant reste dessous pendant que la nouvelle s'étale. */
  from: number;
  x: number;
  y: number;
}
interface SceneProps {
  at: number;
  still?: boolean;
  picks: readonly number[];
  word: string;
  onPick: (choice: number) => void;
  onWord: (word: string) => void;
  onAgain: () => void;
}
const BIG = "font-(family-name:--display) text-[clamp(2.5rem,6.2vw,5.5rem)] leading-[0.94] font-(--title-weight) tracking-[-0.05em]";
function Scene({ at, still, picks, word, onPick, onWord, onAgain }: SceneProps) {
  const [left = "", right = ""] = PAIRS[at] ?? [];
  const near = at / 5;
  const step = ASKS[at - 1];
  return (
    <div className="group/talk relative size-full overflow-hidden">
      {/* Au téléphone, l'affiche et sa phrase demandent la place : les visages se baissent, il n'en reste que les yeux. */}
      <div className={join("absolute inset-x-0 bottom-0 flex h-[36%] justify-between md:h-full md:translate-y-20", at === 5 && "max-md:translate-y-[62%]")}>
        <div style={{ translate: `${-34 + near * 26}% 0` }} className="h-full"><Face fill={left} talk={still ? undefined : "ask"} look={near * 5} /></div>
        <div style={{ translate: `${34 - near * 26}% 0` }} className="h-full"><Face fill={right} flip talk={still ? undefined : "ready"} look={near * 5} /></div>
      </div>
      <div className={join("relative mx-auto flex h-full max-w-[45rem] flex-col items-center px-5 pt-24 text-center md:justify-center md:pt-16 md:pb-10", at === 5 && "max-w-none!")}>
        {at === 0 && (
          <>
            <h1 className={BIG}>Une question à la fois, les yeux dans les yeux</h1>
            <p className="mt-6 max-w-[27em] text-[1.1875rem] leading-snug md:text-[1.375rem]">Tête-à-tête remplace le formulaire par une conversation. Quatre réponses de vous, et il en sort une affiche.</p>
            <Act data-option="0" onClick={() => onPick(0)} className="mt-8 min-h-14! px-9! text-[1.25rem]!">Répondre</Act>
            <p className="mt-3 text-[1rem] max-md:hidden">ou la touche Entrée</p>
          </>
        )}
        {step && (
          <>
            <p className="flex gap-2" aria-label={`Question ${at} sur 4`}>{ASKS.map(({ ask }, i) => <span key={ask} aria-hidden className={join("h-2 rounded-full bg-(--ink) transition-[width] duration-300", i < at ? "w-9" : "w-2")} />)}</p>
            <h2 id={still ? undefined : "tete-question"} tabIndex={-1} className={join(BIG, "mt-6 outline-none")}>{step.ask}</h2>
            {step.options.length > 0 ? (
              <ul className="mt-8 grid w-full max-w-[30rem] gap-2.5">
                {step.options.map((option, i) => (
                  <li key={option}>
                    <button type="button" data-option={i} aria-keyshortcuts={"ABC"[i]} onClick={(event) => { if (event.detail < 2) onPick(i); }} className={join(RING, "flex min-h-15 w-full cursor-pointer items-center gap-4 rounded-full border-2 border-(--ink) ps-2.5 pe-7 text-start text-[1.25rem] font-medium transition-[background-color,color,translate] duration-150 hover:translate-x-1.5 hover:bg-(--ink) hover:text-(--paper) motion-reduce:transition-none md:text-[1.375rem]")}>
                      <span aria-hidden className="grid size-10 place-items-center rounded-full bg-(--ink) text-[1.125rem] font-semibold text-(--paper)">{"ABC"[i]}</span>
                      {option}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); onPick(0); }} className="mt-9 flex w-full max-w-[30rem] flex-wrap justify-center gap-3">
                <input aria-labelledby={still ? undefined : "tete-question"} value={word} placeholder="Citron" maxLength={14} autoComplete="off" onChange={(e) => onWord(e.currentTarget.value)} className={join(RING, "h-16 w-full rounded-full border-2 border-(--ink) bg-transparent px-7 text-center font-[inherit] text-[1.75rem] font-semibold placeholder:text-(--soft)")} />
                <Act type="submit" data-option="0" className="min-h-14! px-8! text-[1.1875rem]!">Voir l’affiche</Act>
              </form>
            )}
          </>
        )}
        {at === 5 && (
          <>
            <Poster picks={picks} word={word.trim() || "Citron"} className="h-[min(56%,34rem)] w-auto shrink-0 rounded-[4px] shadow-[0_40px_50px_-26px_rgb(29_20_64/0.6)] md:h-[68%] md:rotate-[-2deg]" />
            <h2 id={still ? undefined : "tete-question"} tabIndex={-1} className="mt-7 max-w-[24em] text-[1.25rem] leading-snug font-medium outline-none md:text-[1.5rem]">{told(picks, word.trim() || "Citron")}. Vous venez de remplir un formulaire.</h2>
            <p className="mt-4 flex flex-wrap justify-center gap-x-6"><Go href="#debut">Écrire le mien</Go><Act kind="bare" data-option="0" onClick={onAgain}>Reprendre du début</Act></p>
          </>
        )}
      </div>
    </div>
  );
}

function Talk({ turn, onTurn }: { turn: Turn; onTurn: (turn: Turn) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [picks, setPicks] = useState<readonly number[]>([0, 1, 1]);
  const [word, setWord] = useState("Citron");
  const { at, from, x, y } = turn;
  /** La personne a répondu elle-même : la visite se tait, et le focus suit les questions. */
  const own = useRef(false);
  /** La nouvelle couleur part de l'endroit que l'on vient de toucher. */
  const go = (next: number, choice = 0) => {
    const box = host.current?.getBoundingClientRect();
    const spot = host.current?.querySelector(`[data-live] [data-option="${choice}"]`)?.getBoundingClientRect();
    onTurn({ at: next, from: at, x: box && spot ? spot.left - box.left + Math.min(32, spot.width / 2) : 0, y: box && spot ? spot.top - box.top + spot.height / 2 : 0 });
  };
  const pick = (choice: number) => {
    own.current = true;
    if (at >= 1 && at <= 3) setPicks(picks.map((was, i) => (i === at - 1 ? choice : was)));
    if (at < 5) go(at + 1, choice);
  };
  const press = (event: KeyboardEvent) => {
    const choice = "abc".indexOf(event.key.toLowerCase());
    if (at < 1 || at > 3 || choice < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    pick(choice);
  };
  const show = (next: number, picked: readonly number[], choice = 0) => {
    if (own.current) return;
    setPicks(picked);
    go(next, choice);
  };
  useTour(host, [
    [2600, () => show(1, picks)],
    [2300, () => show(2, [1, 1, 1], 1)],
    [2300, () => show(3, [1, 2, 1], 2)],
    [2300, () => show(4, [1, 2, 2], 2)],
    [2200, () => show(5, picks)],
  ]);
  // Le bouton choisi part avec sa scène : la question suivante prend le focus, sinon il retomberait sur la page.
  useEffect(() => {
    if (own.current) document.getElementById("tete-question")?.focus({ preventScroll: true });
  }, [at]);
  // Entrée lance la conversation, puis A, B et C y répondent, même si rien n'a encore le focus.
  useEffect(() => {
    if (at > 3) return;
    const start = (event: globalThis.KeyboardEvent) => {
      if (document.activeElement !== document.body || scrollY > innerHeight / 2 || event.ctrlKey || event.metaKey || event.altKey) return;
      const choice = at ? "abc".indexOf(event.key.toLowerCase()) : event.key === "Enter" ? 0 : -1;
      const button = choice < 0 ? null : host.current?.querySelector<HTMLElement>(`[data-live] [data-option="${choice}"]`);
      button?.focus();
      button?.click();
    };
    addEventListener("keydown", start);
    return () => removeEventListener("keydown", start);
  }, [at]);
  const props = { picks, word, onPick: pick, onWord: setWord, onAgain: () => { own.current = true; go(1); } };
  return (
    <div ref={host} id="demo" data-part="demo" onKeyDown={press} className="relative h-[max(100svh,47rem)] scroll-mt-0 overflow-hidden">
      {from >= 0 && <div key={`${from}-${at}`} inert aria-hidden style={dressed(LOOKS[from] ?? LOOK)} className="absolute inset-0"><Scene still at={from} {...props} /></div>}
      <div key={at} data-live="" style={{ ...dressed(LOOKS[at] ?? LOOK), "--x": `${x}px`, "--y": `${y}px` } as CSSProperties} className={join("absolute inset-0 motion-reduce:animate-none", from >= 0 && "animate-[tete-wipe_900ms_cubic-bezier(0.5,0,0.2,1)_both]")}>
        <Scene at={at} {...props} />
      </div>
      {at > 0 && <h1 className="sr-only">Une question à la fois, les yeux dans les yeux</h1>}
      <p aria-live="polite" className="sr-only">{at > 0 && at < 5 ? `Question ${at} sur 4` : at === 5 ? "L’affiche est prête" : ""}</p>
    </div>
  );
}

// --- Le vase de Rubin -------------------------------------------------------
/** Le même dessin, deux lectures : au milieu un formulaire en forme de vase, de chaque côté quelqu'un. */
function Vase() {
  const [see, setSee] = useState<"vase" | "faces">("vase");
  const vase = see === "vase";
  const shift = "transition-[fill,opacity] duration-700 motion-reduce:transition-none";
  return (
    <Part name="extra" id="vase" tone="card" inner="grid items-center gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
      <div>
        <Title>Un vase, ou deux personnes&nbsp;?</Title>
        <Lead className="mt-5">Edgar Rubin a publié un vase comme celui-ci en 1915&nbsp;: on voit l’un ou l’autre, jamais les deux à la fois. Un formulaire, c’est pareil. On peut y voir des champs, ou quelqu’un.</Lead>
        <Choice label="Ce que l’on regarde" className="mt-8" options={[["vase", "Les champs"], ["faces", "Quelqu’un"]]} value={see} onChange={setSee} item="px-6!" />
        <p aria-live="polite" className="mt-6 min-h-14 text-[1.1875rem] leading-snug">{vase ? "Trois cases, un bouton «\u00a0Valider\u00a0». Le vase est plein, et personne ne parle." : "Les mêmes questions, posées l’une après l’autre. Rien n’a changé, sauf qui répond."}</p>
      </div>
      <svg viewBox="0 0 640 560" role="img" aria-label={vase ? "Un vase plein de champs à remplir" : "Deux visages qui se parlent"} className="h-auto w-full rounded-(--round) bg-(--paper)">
        <path d="M120 0h400v560H120z" className={shift} fill={vase ? "var(--tint)" : "var(--paper)"} />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? "translate(640 0) scale(-0.8 0.8) translate(0 -36)" : "scale(0.8) translate(0 -36)"} className={shift} fill={vase ? "var(--paper)" : side ? "#ff5a3c" : "#2b44c9"}>
            <path d={SKULL} /><path d={JAW} />
            <g className={shift} opacity={vase ? 0 : 1}><circle cx="203" cy="300" r="30" fill="#fffaf0" /><circle cx="216" cy="302" r="14" fill="#1d1440" /><path d="M160 246q44-22 84-4" fill="none" stroke="#1d1440" strokeWidth="11" strokeLinecap="round" /></g>
          </g>
        ))}
        <g className={shift} opacity={vase ? 1 : 0} fill="none" stroke="var(--on-tint)" strokeWidth="3"><path d="M250 62h140v26H250zM250 106h140v26H250zM262 150h116v26H262zM282 462h76v26h-76z" /><path d="M250 54h46M250 98h64M262 142h30" strokeWidth="5" /></g>
        <g className={shift} opacity={vase ? 0 : 1} fill="var(--ink)"><circle cx="292" cy="414" r="6" /><circle cx="320" cy="414" r="6" /><circle cx="348" cy="414" r="6" /></g>
      </svg>
    </Part>
  );
}

const PANEL = "rounded-(--round) bg-(--card) p-6 sm:p-9";
const ROWS = [
  {
    title: "Une réponse change la suite",
    text: "Qui répond «\u00a0Non\u00a0» n’entend jamais les trois questions pour ceux qui viennent. La conversation est plus courte, et on le remercie quand même.",
    figure: (
      <svg viewBox="0 0 420 240" aria-hidden className={join(PANEL, "h-auto w-full fill-none stroke-(--ink) stroke-[4]")}>
        <path d="M50 120C120 120 110 55 180 55H330M50 120C120 120 110 185 180 185h60C300 185 290 120 370 120M330 55c30 0 20 65 40 65" /><path d="M180 55h1M255 55h1M330 55h1" strokeWidth="38" strokeLinecap="round" /><path d="M210 185h1" strokeWidth="38" strokeLinecap="round" stroke="var(--tint)" /><circle cx="50" cy="120" r="26" fill="var(--paper)" /><circle cx="370" cy="120" r="26" fill="var(--paper)" />
      </svg>
    ),
  },
  {
    title: "Le ton est le vôtre",
    text: "La même question se pose de dix manières. Vous écrivez comme vous parlez, et la page garde vos mots, vos couleurs, vos silences.",
    figure: (
      <ul className={join(PANEL, "grid gap-3 text-[1.1875rem] leading-snug")}>
        {["Adresse électronique (obligatoire)", "Où peut-on vous écrire\u00a0?", "Une adresse, et on vous laisse tranquille."].map((text, i) => <li key={text} className={join("w-fit max-w-[88%] rounded-[24px] px-5 py-3", i === 0 ? "rounded-es-[6px] border-2 border-(--line) text-(--soft)" : i === 1 ? "ms-auto rounded-ee-[6px] border-2 border-(--ink)" : "ms-auto rounded-ee-[6px] bg-(--tint) font-medium text-(--on-tint)")}>{text}</li>)}
      </ul>
    ),
  },
  {
    title: "On voit où l’on vous quitte",
    text: "Sur cent personnes qui commencent, combien sont là à chaque question. La marche la plus haute vous dit laquelle réécrire.",
    figure: (
      <div className={join(PANEL, "text-[1.0625rem]")}>
        <dl className="grid gap-3">
          {([["Votre prénom\u00a0?", 100], ["Vous venez à combien\u00a0?", 96], ["Votre téléphone\u00a0?", 58], ["Une allergie\u00a0?", 57]] as const).map(([ask, left]) => <div key={ask}><dt className="flex justify-between"><span>{ask}</span><span className="font-semibold tabular-nums">{left}</span></dt><dd className="mt-1 h-5 rounded-full bg-(--tint)" style={{ width: `${left}%` }} /></div>)}
        </dl>
        <p className="mt-4 text-[1rem] text-(--soft)">Chiffres d’exemple. Ici, on perd les gens au téléphone.</p>
      </div>
    ),
  },
];

const SIGNATURE = <svg viewBox="0 0 32 24" aria-hidden className="h-6 w-8 fill-current"><path d="M0 0h6c5 2 6 6 5 9l4 5-4 1c1 4-1 6-5 6v3H0zM32 0h-6c-5 2-6 6-5 9l-4 5 4 1c-1 4 1 6 5 6v3h6z" /></svg>;
const LINKS: readonly Way[] = [["La conversation", "#demo"], ["Le vase", "#vase"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]];

export function TeteATetePage() {
  const [turn, setTurn] = useState<Turn>({ at: 0, from: -1, x: 0, y: 0 });
  return (
    <div id="haut" style={dressed(LOOKS[turn.at] ?? LOOK)} className="min-h-svh text-balance transition-[background-color,color] duration-700 motion-reduce:transition-none">
      <style href="tete-a-tete" precedence="low">{"@keyframes tete-wipe{from{clip-path:circle(0 at var(--x) var(--y))}to{clip-path:circle(150vmax at var(--x) var(--y))}}@keyframes tete-jaw{to{rotate:8deg}}"}</style>
      <NavCorner name="Tête-à-tête" mark={SIGNATURE} links={LINKS} act={["Écrire le mien", "#debut"]} />
      <main>
        <section data-part="hero"><Talk turn={turn} onTurn={setTurn} /></section>

        <Vase />

        <Rows title="Ce qu’une page de cases ne sait pas faire" items={ROWS} />

        <ProofVoice
          tone="ink"
          voice={{ text: "Nos bénévoles abandonnaient à la page deux. Il n’y a plus de page deux. Ils répondent dans le bus, et certains ajoutent «\u00a0merci d’avoir demandé\u00a0».", who: "Yannick Delorme", role: "responsable des bénévoles d’un refuge" }}
          note="Personne et refuge inventés pour cette page."
        />

        <PlanTable
          title="Parler ne coûte pas plus cher"
          heads={[{ name: "Un mot", price: "0\u00a0€" }, { name: "Un échange", price: "24\u00a0€" }, { name: "Plusieurs voix", price: "59\u00a0€" }]}
          rows={[
            { label: "Conversations terminées par mois", cells: ["50", "2\u00a0000", "10\u00a0000"] },
            { label: "Questions", cells: ["Dix", "Sans limite", "Sans limite"] },
            { label: "Vos couleurs, votre adresse", cells: [false, true, true] },
            { label: "Suites selon la réponse", cells: [true, true, true] },
            { label: "Qui peut écrire", cells: ["Vous", "Trois personnes", "Toute l’équipe"] },
          ]}
          act="Écrire le mien"
          note="Prix par mois, hors taxes. Une conversation abandonnée ne se compte pas&nbsp;: elle vous apprend où corriger."
        />

        <FaqTalk
          tone="card"
          title="À votre tour de demander"
          items={[
            ["Une question à la fois, n’est-ce pas plus long\u00a0?", "Pour trois questions, non. Pour trente, oui, et c’est le signe qu’il faut en retirer. Tête-à-tête affiche la durée estimée pendant que vous écrivez."],
            ["Ça marche sans souris\u00a0?", "Oui. A, B ou C pour choisir, Entrée pour valider, Tab pour passer d’une réponse à l’autre. Avec un lecteur d’écran, chaque question est annoncée avec ses réponses."],
            ["Et si on ferme au milieu\u00a0?", "Les réponses déjà données attendent sur l’appareil. La conversation reprend à la même question, sans réclamer le début."],
            ["Où vont les réponses\u00a0?", "Dans un tableau que vous lisez en ligne, ou dans l’outil que vous avez déjà. Elles s’effacent à la date que vous fixez."],
          ]}
        />

        <EndPoster
          tone="tint"
          title="Demandez-leur en face"
          act={["Écrire le mien", "#demo"]}
          art={<div aria-hidden className="pointer-events-none absolute end-[min(-3.5rem,calc((72rem-100vw)/2))] top-1/2 h-[62vw] max-h-[60rem] -translate-y-1/2 max-md:hidden"><Face fill={LAST[turn.at] ?? ""} flip look={6} /></div>}
        />
      </main>
      <FootGiant name="Tête-à-tête" letter={0.47} links={LINKS} note="Page de démonstration. Tête-à-tête, ses utilisateurs et ses tarifs sont imaginaires. L’affiche du haut est composée de vos réponses, qui ne quittent pas votre écran. Le vase de Rubin existe&nbsp;: Edgar Rubin l’a publié à Copenhague en 1915." />
    </div>
  );
}
