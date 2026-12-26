"use client";

import "@fontsource-variable/jost/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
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
