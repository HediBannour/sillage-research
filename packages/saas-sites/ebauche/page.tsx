"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndField, FootLine } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f5fb",
  ink: "#0a0a0a",
  soft: "#50545f",
  line: "#d3d8e6",
  tint: "#0a0a0a",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 8,
  press: 8,
  weight: 660,
  track: -0.035,
  lead: 0.98,
  size: 4,
};
const NARROW = "[font-stretch:76%]";
const PENCIL = "#2456ff";

const shake = (seed: number) => {
  const x = Math.sin(seed * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};
interface Box { x: number; y: number; w: number; h: number; round: boolean }
/** Un cadre tracé à main levée : les traits dépassent aux coins, et aucun n'est tout à fait droit. */
function traced({ x, y, w, h, round }: Box, seed: number) {
  const j = (n: number) => shake(seed * 13 + n) * 5;
  if (round) {
    const [cx, cy, rx, ry] = [x + w / 2, y + h / 2, w / 2 + 1, h / 2 + 1];
    return Array.from({ length: 27 }, (_, i) => {
      const a = -1.7 + (i / 24) * Math.PI * 2;
      return `${i ? "L" : "M"}${(cx + Math.cos(a) * (rx + j(i % 5) * 0.4)).toFixed(1)} ${(cy + Math.sin(a) * (ry + j((i + 2) % 5) * 0.4)).toFixed(1)}`;
    }).join("");
  }
  const over = 7;
  const side = (ax: number, ay: number, bx: number, by: number, n: number) => `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2 + j(n)).toFixed(1)} ${((ay + by) / 2 + j(n + 1)).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  return side(x - over, y + j(1) * 0.5, x + w + over, y + j(2) * 0.5, 3) + side(x + w + j(4) * 0.5, y - over, x + w + j(5) * 0.5, y + h + over, 6) + side(x + w + over, y + h + j(7) * 0.5, x - over, y + h + j(8) * 0.5, 9) + side(x + j(10) * 0.5, y + h + over, x + j(11) * 0.5, y - over, 12);
}

// --- Trois interfaces, qui marchent ------------------------------------------
const euro = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0€`;
const TAKEN = new Set([3, 4, 11, 12, 19, 26, 27, 33]);
function Theatre() {
  const [mine, setMine] = useState<number[]>([13, 14]);
  const [kept, setKept] = useState(false);
  const price = (seat: number) => (seat < 16 ? 22 : 16);
  return (
    <div className="grid h-full gap-6 sm:grid-cols-[1.5fr_1fr]">
      <div>
        <p data-trait className="mx-auto w-3/4 rounded-b-[40px] bg-[#0a0a0a] py-2 text-center text-[0.9375rem] font-semibold text-[#fff]">Scène</p>
        <div className="mt-5 grid grid-cols-8 gap-1.5">
          {Array.from({ length: 40 }, (_, i) => {
            const gone = TAKEN.has(i);
            const on = mine.includes(i);
            return <button key={i} type="button" data-trait disabled={gone} aria-pressed={on} aria-label={`Rang ${Math.floor(i / 8) + 1}, place ${(i % 8) + 1}${gone ? ", prise" : ""}`} onClick={() => { setKept(false); setMine((all) => (on ? all.filter((one) => one !== i) : [...all, i])); }} className={join(RING, "aspect-square rounded-t-[10px] rounded-b-[4px] border-2 transition-colors duration-150", gone ? "border-transparent bg-[#d9dce6]" : on ? "cursor-pointer border-[#d0202f] bg-[#d0202f]" : "cursor-pointer border-[#0a0a0a] hover:bg-[#f3d4d7]")} />;
          })}
        </div>
      </div>
      <div className="flex flex-col justify-between gap-4">
        <div data-trait className="rounded-[8px] border border-(--line) p-4"><p className="text-[1.25rem] font-semibold">L’Avare, ce soir</p><p aria-live="polite" className="mt-1 text-(--soft)">{mine.length > 1 ? `${mine.length} places` : mine.length ? "1 place" : "Aucune place"}, {euro(mine.reduce((sum, seat) => sum + price(seat), 0))}</p></div>
        <button type="button" data-trait disabled={!mine.length} onClick={() => setKept(!kept)} className={join(RING, "cursor-pointer rounded-[8px] py-3 text-center font-semibold text-[#fff] transition-colors duration-150 disabled:cursor-default disabled:opacity-50", kept ? "bg-[#0a0a0a]" : "bg-[#d0202f]")}>{kept ? "Places gardées" : "Garder ces places"}</button>
      </div>
    </div>
  );
}
const TEAS = [["Vert", 3], ["Noir", 4], ["Tisane", 6]] as const;
function Tea() {
  const [tea, setTea] = useState(1);
  const minutes = TEAS[tea]?.[1] ?? 4;
  const [left, setLeft] = useState(minutes * 60);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const tick = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(tick);
  }, [on]);
  const pick = (i: number) => {
    setTea(i);
    setLeft((TEAS[i]?.[1] ?? 4) * 60);
    setOn(false);
  };
  const part = left / (minutes * 60);
  return (
    <div className="grid h-full items-center gap-6 sm:grid-cols-2">
      <div data-trait="rond" className="relative mx-auto flex aspect-square w-full max-w-64 items-center justify-center rounded-full" style={{ background: `conic-gradient(#2f7d4f ${part * 360}deg,#dcebdf 0)` }}>
        <div className="flex size-[82%] flex-col items-center justify-center rounded-full bg-[#fff]"><span role="timer" className="text-[3rem] leading-none font-semibold tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span><span className="mt-1 text-(--soft)">{left === 0 ? "C’est prêt" : TEAS[tea]?.[0]}</span></div>
      </div>
      <div className="grid gap-3">
        {TEAS.map(([name, long], i) => <button key={name} type="button" data-trait aria-pressed={i === tea} onClick={() => pick(i)} className={join(RING, "flex min-h-12 cursor-pointer items-center justify-between rounded-[8px] border-2 px-4 font-semibold", i === tea ? "border-[#2f7d4f] bg-[#eaf4ed]" : "border-(--line)")}><span>{name}</span><span>{long}&nbsp;min</span></button>)}
        <button type="button" data-trait onClick={() => (left ? setOn(!on) : pick(tea))} className={join(RING, "min-h-12 cursor-pointer rounded-[8px] bg-[#2f7d4f] font-semibold text-[#fff]")}>{left === 0 ? "Recommencer" : on ? "Pause" : "Verser l’eau"}</button>
      </div>
    </div>
  );
}
function Cat() {
  const [done, setDone] = useState([true, true, false, false]);
  const shots = [["Typhus et coryza", "Mars"], ["Leucose", "Mars"], ["Rage", "Avant le voyage"], ["Visite de l’année", "Septembre"]];
  const sum = done.filter(Boolean).length;
  return (
    <div className="grid h-full items-center gap-6 sm:grid-cols-[1fr_1.5fr]">
      <div data-trait className="flex flex-col items-center rounded-[16px] bg-[#ffe9c9] p-6">
        <svg viewBox="0 0 120 110" aria-hidden className="w-36"><path d="M22 52L16 10l28 16a48 48 0 0132 0l28-16-6 42c14 34-10 52-38 52S8 86 22 52z" fill="#0a0a0a" /><circle cx="42" cy="58" r="7" fill="#ffd34d" /><circle cx="78" cy="58" r="7" fill="#ffd34d" /><path d="M42 53v10M78 53v10" stroke="#0a0a0a" strokeWidth="3" /><path d="M56 74h8l-4 5z" fill="#ff9d9d" /></svg>
        <p className="mt-3 text-[1.25rem] font-semibold">Réglisse</p><p aria-live="polite">{sum === 4 ? "Tout est à jour" : `${sum} sur 4 à jour`}</p>
      </div>
      <ul className="grid gap-2.5">
        {shots.map(([what, when], i) => <li key={what}><button type="button" data-trait aria-pressed={done[i]} onClick={() => setDone((all) => all.map((one, k) => (k === i ? !one : one)))} className={join(RING, "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[10px] border-2 px-4 text-start", done[i] ? "border-[#c46a00] bg-[#fff6e8]" : "border-(--line)")}><span className={join("flex size-6 items-center justify-center rounded-full border-2 border-[#c46a00]", done[i] ? "bg-[#c46a00] text-[#fff]" : "")}>{done[i] && <Glyph name="check" className="size-4" />}</span><span className="font-semibold">{what}</span><span className="ms-auto text-(--soft)">{when}</span></button></li>)}
      </ul>
    </div>
  );
}
const WANTS: readonly { ask: string; made: ReactNode }[] = [
  { ask: "un plan de salle pour un théâtre de quarante places", made: <Theatre /> },
  { ask: "un minuteur pour ne plus rater mon thé", made: <Tea /> },
  { ask: "le carnet de santé de mon chat", made: <Cat /> },
];

/** La planche : l'interface est là, invisible ; on mesure ses pièces, le crayon les trace, puis l'encre passe. */
function Board() {
  const host = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState<"sketch" | "ink">("ink");
  const [boxes, setBoxes] = useState<Box[]>([]);
  const wait = useRef(0);
  const measure = () => {
    const from = sheet.current?.getBoundingClientRect();
    if (!from) return;
    setBoxes([...(sheet.current?.querySelectorAll<HTMLElement>("[data-trait]") ?? [])].map((el) => {
      const box = el.getBoundingClientRect();
      return { x: box.left - from.left, y: box.top - from.top, w: box.width, h: box.height, round: el.dataset.trait === "rond" };
    }));
  };
  useLayoutEffect(() => {
    measure();
    const watch = new ResizeObserver(measure);
    if (sheet.current) watch.observe(sheet.current);
    return () => watch.disconnect();
  }, [at]);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const draw = (i: number) => {
    window.clearTimeout(wait.current);
    setAt(i);
    setStage("sketch");
    wait.current = window.setTimeout(() => setStage("ink"), 1900);
  };
  useTour(host, [[900, () => draw(1)], [4600, () => draw(2)], [4600, () => draw(0)]], 0.25);
  const { ask, made } = WANTS[at] ?? { ask: "", made: null };
  const pace = 1300 / Math.max(1, boxes.length);
  return (
    <div ref={host} data-part="demo" id="demo">
      <style href="ebauche" precedence="low">{"@keyframes ebauche-trait{from{stroke-dashoffset:1}}"}</style>
      <p className={join(NARROW, "mx-auto max-w-4xl text-center text-[clamp(1.375rem,3vw,2.25rem)] leading-[1.2] font-medium")}>Je voudrais <span key={at} className="underline decoration-[#2456ff] decoration-[3px] underline-offset-[0.2em] transition-opacity duration-500 starting:opacity-0">{ask}</span>.</p>
      <p className="mt-4 flex flex-wrap justify-center gap-2">
        {["Le théâtre", "Le thé", "Le chat"].map((name, i) => <button key={name} type="button" aria-pressed={i === at} onClick={() => draw(i)} className={join(RING, "min-h-11 cursor-pointer rounded-full border px-5 font-semibold transition-colors duration-150", i === at ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) hover:border-(--ink)")}>{name}</button>)}
      </p>
      <div className="relative mt-7 border border-(--line) bg-[linear-gradient(#e6ebfa_1px,transparent_1px),linear-gradient(90deg,#e6ebfa_1px,transparent_1px)] bg-size-[24px_24px] p-5 sm:p-10">
        <div ref={sheet} className="relative mx-auto min-h-[23rem] max-w-3xl">
          <div key={at} inert={stage === "sketch"} className={join("transition-[clip-path] ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none", stage === "sketch" ? "duration-0" : "duration-900")} style={{ clipPath: stage === "sketch" ? "inset(-20px 100% -20px -20px)" : "inset(-20px -20px -20px -20px)" }}>{made}</div>
          <svg aria-hidden className={join("pointer-events-none absolute inset-0 size-full overflow-visible fill-none transition-opacity duration-700", stage === "sketch" ? "opacity-100" : "opacity-0 delay-500")} stroke={PENCIL} strokeWidth="2" strokeLinecap="round">
            {stage === "sketch" && boxes.map((box, i) => <path key={`${at}-${i}`} d={traced(box, i + 1)} pathLength="1" strokeDasharray="1" className="animate-[ebauche-trait_420ms_cubic-bezier(0.4,0,0.2,1)_both] motion-reduce:animate-none" style={{ animationDelay: `${i * pace}ms` }} />)}
          </svg>
        </div>
      </div>
    </div>
  );
}

// --- Changer un mot -----------------------------------------------------------
const WORDS = [["rond", "carré", "penché"], ["calme", "vif", "sévère"], ["Envoyer", "Merci", "Surtout pas"]] as const;
function Reword() {
  const [at, setAt] = useState([0, 1, 0]);
  const [pressed, setPressed] = useState(false);
  const word = (slot: number) => WORDS[slot]?.[at[slot] ?? 0] ?? "";
  const turn = (slot: number) => <button type="button" aria-label={`${word(slot)}, changer`} onClick={() => setAt((all) => all.map((one, i) => (i === slot ? (one + 1) % 3 : one)))} className={join(RING, "cursor-pointer rounded-[6px] text-[#2456ff] underline decoration-2 underline-offset-[0.18em] hover:bg-[#e9eeff]")}>{word(slot)}</button>;
  const style: CSSProperties = { borderRadius: [999, 0, 6][at[0] ?? 0], transform: at[0] === 2 ? "skewX(-12deg)" : undefined, ...[{ background: "#dfe7ff", color: "#0a0a0a" }, { background: "#ff5a1f", color: "#0a0a0a" }, { background: "#0a0a0a", color: "#fff" }][at[1] ?? 0] };
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
      <p className={join(NARROW, "text-[clamp(2rem,5vw,4rem)] leading-[1.08] font-semibold tracking-[-0.04em]")}>Un bouton <span className="whitespace-nowrap">{turn(0)},</span> <span className="whitespace-nowrap">{turn(1)},</span> qui dit <span className="whitespace-nowrap">«&nbsp;{turn(2)}&nbsp;».</span></p>
      <div className="flex min-h-64 flex-col items-center justify-center gap-5 bg-[linear-gradient(#e6ebfa_1px,transparent_1px),linear-gradient(90deg,#e6ebfa_1px,transparent_1px)] bg-size-[24px_24px]"><span aria-live="polite"><button type="button" onClick={() => setPressed(true)} className={join(RING, "cursor-pointer px-9 py-5 text-[1.375rem] font-semibold transition-all duration-300 active:translate-y-1")} style={style}>{word(2)}</button></span><p aria-live="polite" className="min-h-7">{pressed && "Vous voyez, il répond."}</p></div>
    </div>
  );
}

export function EbauchePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-[#2456ff] stroke-2 [stroke-linecap:round]"><path d="M3 5c6-1 12 1 18-1M20 3c1 6-1 12 0 18M21 20c-6 1-12-1-18 0M4 21c-1-6 1-12 0-18" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance [&_h2]:[font-stretch:76%]">
      <NavSplit name="Ébauche" mark={mark} links={[["La planche", "#demo"], ["Changer un mot", "#mot"], ["Après le croquis", "#fonctions"], ["Tarifs", "#tarifs"]]} act={["Décrire", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-6 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <h1 className={join(NARROW, "mb-9 text-center text-[clamp(3.25rem,11vw,10rem)] leading-[0.93] font-bold sm:leading-[0.84] tracking-[-0.045em] [word-spacing:0.05em]")}>Une phrase, un croquis, puis la chose</h1>
            <Board />
          </div>
        </section>
        <Part name="extra" id="mot" tone="card">
          <Title>Changez un mot, pas le code</Title>
          <Lead className="mt-4 mb-10">Les mots bleus se touchent. Le bouton que vous voyez est le vrai, pas son portrait.</Lead>
          <Reword />
        </Part>
        <Bento
          title="Après le croquis"
          items={[
            { title: "Du code que vous gardez", text: "Des composants lisibles, dans votre dépôt, avec vos noms. Ébauche peut disparaître demain sans rien casser." },
            { title: "Une idée, trois planches", text: "Demandez-en trois d’un coup. Gardez la tête de l’une et les pieds de l’autre." },
            { title: "Le doigt plutôt que la phrase", text: "Touchez une pièce, dites «\u00a0plus petit\u00a0». Seule cette pièce bouge." },
            { title: "Vos couleurs dès le premier trait", text: "Montrez votre site\u00a0: les teintes, les coins et les caractères sont relevés, et le crayon les suit." },
          ]}
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
        />
        <ProofWall
          tone="card"
          title="Des gens qui ne se disaient pas designers"
          voices={[
            { text: "J’ai décrit la feuille de caisse de ma mère. Elle s’en sert, et elle me demande qui l’a faite.", who: "Oumar Lefort", role: "épicier à Vaubrun" },
            { text: "Le croquis arrive avant que j’aie fini de douter de mon idée.", who: "Capucine Noll", role: "cheffe de projet" },
            { text: "On ouvre Ébauche en réunion. Celui qui parle le plus fort ne gagne plus\u00a0: on regarde la planche.", who: "Hervé Diallo", role: "directeur d’école" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes sont imaginaires."
        />
        <PlanLines
          title="Le prix du papier"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Brouillon", text: "Dix planches par mois, et le code de chacune.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Carnet", text: "Planches sans limite, vos couleurs, mise en ligne d’un geste.", prices: ["20\u00a0€", "200\u00a0€"] },
            { name: "Atelier", text: "Un même jeu de composants pour toute l’équipe, relu avant d’entrer.", prices: ["30\u00a0€ par personne", "300\u00a0€ par personne"] },
          ]}
          act="Décrire quelque chose"
        />
        <FaqStack
          title="Vous hésitez&nbsp;?"
          items={[
            ["Que se passe-t-il si ma phrase est vague\u00a0?", "Ébauche pose une question, une seule, puis dessine. Un croquis faux se corrige plus vite qu’une phrase parfaite."],
            ["Le résultat est-il accessible au clavier\u00a0?", "Oui, par défaut\u00a0: noms, ordre, contrastes. Si votre demande l’empêche, il vous le dit avant de dessiner."],
            ["À qui appartient ce qui sort de la planche\u00a0?", "À vous. Sans mention, sans licence à acheter."],
          ]}
        />
        <EndField title="À vous de décrire" label="Je voudrais" hint="une carte pour mon food truck" act="Voir le croquis" done={(want) => `«\u00a0${want}\u00a0»\u00a0: on voit déjà les traits. Ici, c’est une démonstration, rien n’est envoyé.`} />
      </main>
      <FootLine name="Ébauche" mark={mark} links={[["La planche", "#demo"], ["Changer un mot", "#mot"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Ébauche, ses clients et ses prix sont imaginaires. Les trois interfaces sont écrites d’avance, mais elles fonctionnent&nbsp;: choisissez vos places, lancez le minuteur." />
    </div>
  );
}
