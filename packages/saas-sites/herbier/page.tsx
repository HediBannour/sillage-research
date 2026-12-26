"use client";

import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndPoster, FootColophon } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Choice, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#e3e9d4",
  card: "#f3f5e6",
  ink: "#1b2810",
  soft: "#46543a",
  line: "#b9c5a0",
  tint: "#2c5a24",
  onTint: "#f6f8ea",
  display: "'Libre Caslon Condensed Variable', 'Libre Caslon Condensed', serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 6,
  press: 6,
  weight: 500,
  track: -0.015,
  lead: 1.08,
  size: 4.25,
};

/** Un nom devient une graine, et une graine, toujours la même plante. */
function sower(name: string) {
  let state = [...name.trim().toLowerCase()].reduce((sum, letter) => (Math.imul(sum, 33) ^ letter.charCodeAt(0)) >>> 0, 5381);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const GREENS = ["#2f4a1c", "#456128", "#5c7434", "#3b5a3e", "#6b6a2a"] as const;
const PETALS = ["#b23a63", "#d08a17", "#6a58a8", "#c94f2c", "#e9dfb8", "#3d6f9e"] as const;
const r1 = (n: number) => n.toFixed(1);
/** Six limbes, tous dessinés depuis leur attache, vers la droite. */
function blade(kind: number, l: number): string {
  if (kind === 0) return `M0 0C${r1(l * 0.25)} ${r1(-l * 0.34)} ${r1(l * 0.75)} ${r1(-l * 0.3)} ${r1(l)} 0C${r1(l * 0.75)} ${r1(l * 0.3)} ${r1(l * 0.25)} ${r1(l * 0.34)} 0 0Z`;
  if (kind === 1) return `M0 0Q${r1(l * 0.5)} ${r1(-l * 0.2)} ${r1(l * 1.15)} 0Q${r1(l * 0.5)} ${r1(l * 0.2)} 0 0Z`;
  if (kind === 2) return `M${r1(l * 0.12)} 0C${r1(-l * 0.1)} ${r1(-l * 0.5)} ${r1(l * 0.55)} ${r1(-l * 0.52)} ${r1(l)} 0C${r1(l * 0.55)} ${r1(l * 0.52)} ${r1(-l * 0.1)} ${r1(l * 0.5)} ${r1(l * 0.12)} 0Z`;
  if (kind === 3) {
    const edge = (side: number) => Array.from({ length: 25 }, (_, i) => {
      const t = side > 0 ? i / 24 : 1 - i / 24;
      return `L${r1(t * l * 1.1)} ${r1(-side * l * 0.36 * Math.sin(Math.PI * t ** 0.8) * (0.62 + 0.38 * Math.cos(t * 26)))}`;
    }).join("");
    return `M0 0${edge(1)}${edge(-1)}Z`;
  }
  const many = kind === 4 ? 6 : 9;
  const leaflet = (x: number, side: number, size: number) => `M${r1(x)} 0q${r1(size * 0.2)} ${r1(side * size * 0.75)} ${r1(size * 0.62)} ${r1(side * size)}q${r1(size * 0.28)} ${r1(-side * size * 0.62)} ${r1(-size * 0.62)} ${r1(-side * size)}Z`;
  return `M0 -0.6L${r1(l * 1.1)} 0L0 0.6Z${Array.from({ length: many }, (_, i) => {
    const t = 0.18 + (i / many) * 0.82;
    const size = l * (kind === 4 ? 0.36 : 0.22) * Math.sin(Math.PI * (0.18 + t * 0.72));
    return leaflet(t * l * 1.1, 1, size) + leaflet(t * l * 1.1, -1, size);
  }).join("")}`;
}

/** Une plante pressée. Chaque trait vient du nom : tige, port, limbes, fleur. `fresh` : elle pousse sous les yeux. */
function Specimen({ name, fresh, className, still }: { name: string; fresh?: boolean; className?: string; still?: boolean }) {
  const roll = sower(name || "graine");
  const [lean, bend, tip] = [(roll() - 0.5) * 60, (roll() - 0.5) * 70, 34 + roll() * 34];
  const point = (t: number) => {
    const u = 1 - t;
    return [u * u * 100 + 2 * u * t * (100 + bend) + t * t * (100 + lean), u * u * 268 + 2 * u * t * 150 + t * t * tip] as const;
  };
  const kind = Math.floor(roll() * 6);
  const many = kind > 3 ? 4 + Math.floor(roll() * 3) : 5 + Math.floor(roll() * 5);
  const paired = roll() > 0.45;
  const size = (kind === 2 ? 42 : 50) * (0.8 + roll() * 0.5);
  const angle = 28 + roll() * 34;
  const green = GREENS[Math.floor(roll() * GREENS.length)] ?? GREENS[0];
  const petal = PETALS[Math.floor(roll() * PETALS.length)] ?? PETALS[0];
  const bloom = Math.floor(roll() * 5);
  const grow = (at: number): CSSProperties | undefined => (fresh ? { animation: `herbier-pousse 700ms cubic-bezier(0.2,0.9,0.25,1) ${Math.round(150 + at * 900)}ms both` } : undefined);
  const move = fresh ? "motion-reduce:animate-none!" : undefined;
  const leaves = Array.from({ length: many }, (_, i) => {
    const t = 0.12 + (i / many) * 0.74;
    const long = size * (1.05 - t * 0.62) * (0.88 + roll() * 0.24);
    const sides = paired ? [1, -1] : [i % 2 ? 1 : -1];
    return sides.map((side) => ({ t, side, long, turn: angle + (roll() - 0.5) * 16 }));
  }).flat();
  const [tx, ty] = point(1);
  const count = 7 + Math.floor(roll() * 7);
  const head: ReactNode = bloom === 0
    ? Array.from({ length: count }, (_, i) => { const a = ((i / (count - 1)) * 2 - 1) * 1.05; const [x, y] = [Math.sin(a) * 34, -Math.cos(a) * 30]; return <g key={i}><path d={`M0 6L${r1(x)} ${r1(y)}`} stroke={green} strokeWidth="0.9" />{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={x + Math.cos(k * 1.26) * 3.4} cy={y + Math.sin(k * 1.26) * 2.8} r="1.9" fill={petal} />)}</g>; })
    : bloom === 1
      ? <>{Array.from({ length: count + 4 }, (_, i) => <ellipse key={i} cx="0" cy="-15" rx="3.8" ry="12" fill={petal} transform={`rotate(${(i * 360) / (count + 4)})`} />)}<circle r="6.5" fill="#7a5a12" /></>
      : bloom === 2
        ? Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={Math.sin(i * 2.4) * (2 + i * 0.22)} cy={-30 + i * 2.5} rx="3.6" ry="2.5" fill={petal} />)
        : bloom === 3
          ? [-1, 0, 1].map((side) => <g key={side} transform={`translate(${side * 17} ${Math.abs(side) * 9 - 4}) rotate(${side * 18})`}><path d={`M0 -16Q${side * -6} -8 0 0`} stroke={green} fill="none" strokeWidth="1.2" /><path d="M-8 15Q-8 0 0 0T8 15L4 12 0 16-4 12Z" fill={petal} /></g>)
          : Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${i * 4 - 26}q${i % 2 ? 9 : -9} -3 ${i % 2 ? 12 : -12} -12q${i % 2 ? -8 : 8} 2 ${i % 2 ? -12 : 12} 12`} fill={i % 3 ? "#8a7a32" : petal} />);
  return (
    <svg viewBox="30 6 140 284" aria-hidden={still ? undefined : true} role={still ? "img" : undefined} aria-label={still ? `La plante du nom ${name}` : undefined} className={join("block overflow-visible", className)}>
      <path d={`M100 268q-9 6-17 17M100 268q3 9 0 20M100 268q8 5 18 14M100 268q-3 8-8 21`} fill="none" stroke="#8d7a4e" strokeWidth="1.1" strokeLinecap="round" className={move} style={grow(0)} />
      <path d={`M100 268Q${r1(100 + bend)} 150 ${r1(tx)} ${r1(ty)}`} fill="none" stroke={green} strokeWidth="2.6" strokeLinecap="round" className={move} style={fresh ? { animation: "herbier-tige 1100ms cubic-bezier(0.3,0,0.2,1) both" } : undefined} />
      {leaves.map(({ t, side, long, turn }, i) => {
        const [x, y] = point(t);
        return (
          <g key={i} transform={`translate(${r1(x)} ${r1(y)}) scale(${side} 1) rotate(${r1(-turn)})`}>
            <g className={move} style={grow(t)}>
              <path d={blade(kind, long)} fill={green} opacity={0.9} />
              {kind < 4 && <path d={`M0 0H${r1(long * 0.92)}${[0.25, 0.42, 0.59, 0.75].map((k) => `M${r1(long * k)} 0l${r1(long * 0.12)} ${r1(-long * 0.14 * (1.2 - k))}M${r1(long * k)} 0l${r1(long * 0.12)} ${r1(long * 0.14 * (1.2 - k))}`).join("")}`} fill="none" stroke="#e8edcf" strokeWidth="0.7" opacity="0.65" />}
            </g>
          </g>
        );
      })}
      <g transform={`translate(${r1(tx)} ${r1(ty)}) rotate(${r1(lean * 0.35)})`}><g className={move} style={grow(1)}>{head}</g></g>
    </svg>
  );
}

const TASKS = [["all", "Tous"], ["text", "Texte"], ["image", "Image"], ["sound", "Son"]] as const;
type Task = (typeof TASKS)[number][0];
interface Model { name: string; task: Exclude<Task, "all">; does: string; weight: string; licence: string; from: string }
const MODELS: readonly Model[] = [
  { name: "Petite renouée", task: "text", does: "Résume une page en trois lignes", weight: "1,1\u00a0Go", licence: "Apache 2.0", from: "Atelier Lisière" },
  { name: "Grande berce", task: "text", does: "Répond à une question sur un long document", weight: "14\u00a0Go", licence: "MIT", from: "Université de Valmont" },
  { name: "Mélisse", task: "text", does: "Traduit entre onze langues d’Europe", weight: "2,4\u00a0Go", licence: "Apache 2.0", from: "Les Passeurs" },
  { name: "Aubépine", task: "image", does: "Nomme les oiseaux d’un jardin", weight: "310\u00a0Mo", licence: "MIT", from: "Club ornitho du Sud" },
  { name: "Chélidoine", task: "image", does: "Détoure un objet au pixel près", weight: "640\u00a0Mo", licence: "Apache 2.0", from: "Studio Marcotte" },
  { name: "Lierre rouge", task: "sound", does: "Écrit ce qui se dit, même dans le vent", weight: "890\u00a0Mo", licence: "MIT", from: "Radio des Causses" },
  { name: "Ortie blanche", task: "sound", does: "Sépare la voix de la guitare", weight: "420\u00a0Mo", licence: "BSD", from: "Anouk Trévidic" },
];

/** Un vrai modèle, minuscule : les mots les plus fréquents de cinq langues, et quelques lettres qui trahissent. */
const TONGUES = [
  ["Français", "le la les des du un une et est que qui dans pour pas sur avec ce il elle je vous nous au bonjour merci oui bien suis sont mon ma beaucoup", "éèêàùçœ"],
  ["Anglais", "the of and to is it you that he was for on are with as his they be at this have not hello thank yes i my we what where love good", "wky"],
  ["Espagnol", "el la los las de del un una es que en por no se con para su al lo como más pero muy hola gracias y yo me te está dónde", "ñáíóú¿¡"],
  ["Allemand", "der die das und ist ich nicht ein eine zu den mit von auf für im dem sie es auch hallo danke guten ja nein wir du dich wo", "äöüßkw"],
  ["Italien", "il la lo gli le di del che è e un una per non con si sono come più ma della nel anche ciao grazie io mi ti dove", "òìè"],
] as const;
const WEIGHT = new TextEncoder().encode(TONGUES.map((tongue) => tongue.join("")).join("")).length;
function guess(text: string) {
  const words = text.toLowerCase().split(/[^\p{L}¿¡]+/u).filter(Boolean);
  const marks = TONGUES.map(([, common, letters]) => {
    const known = new Set(common.split(" "));
    return words.reduce((sum, word) => sum + (known.has(word) ? 1 : 0) + [...word].filter((letter) => letters.includes(letter)).length * 0.4, 0);
  });
  // Aucun indice : le modèle ne penche pour personne, et il le montre.
  const sure = marks.some((mark) => mark > 0);
  const parts = marks.map((mark) => Math.exp(mark * 1.3));
  const all = parts.reduce((sum, part) => sum + part, 0);
  const top = Math.max(...marks);
  return TONGUES.map(([name], i) => ({ name, part: (parts[i] ?? 0) / all, best: sure && marks[i] === top }));
}

const CELL = "min-w-0 rounded-(--round) border border-(--line) bg-(--card)";
function Cabinet() {
  const host = useRef<HTMLDivElement>(null);
  const [task, setTask] = useState<Task>("all");
  const [picked, setPicked] = useState(1);
  const [text, setText] = useState("Il pleut sur la mer et le phare est allumé.");
  const model = MODELS[picked] ?? MODELS[0];
  /** Un tiroir ouvert montre une de ses planches, pas celle du tiroir d'à côté. */
  const open = (next: Task) => {
    setTask(next);
    if (next !== "all" && model?.task !== next) setPicked(MODELS.findIndex((one) => one.task === next));
  };
  useTour(host, [[2600, () => setPicked(3)], [2600, () => setTask("sound")], [500, () => setPicked(5)], [2000, () => setText("The tide is out and the boats are asleep.")], [2600, () => setText("La luna está muy alta, pero no hay nadie.")]], 0.3);
  return (
    <div ref={host} className="mx-auto grid max-w-(--wide) gap-3 lg:grid-cols-[1.12fr_1fr_1fr] lg:grid-rows-[auto_1fr]">
      <div className="flex flex-col justify-end pt-6 pb-8 lg:col-span-2 lg:pt-14 lg:pe-10">
        <h1 className="font-(family-name:--display) text-[clamp(3.5rem,9.4vw,8.5rem)] leading-[1.08] font-(--title-weight) tracking-[-0.03em]">Les modèles libres, rangés comme des plantes</h1>
        <Lead className="mt-6">Herbier réunit des modèles d’intelligence artificielle que chacun peut essayer, étudier et emporter. Chacun a sa planche, son auteur et sa licence.</Lead>
      </div>
      {model && (
        <figure className={join(CELL, "relative flex bg-[#f7f4e2]! p-5 max-lg:items-end max-lg:gap-3 lg:row-span-2 lg:flex-col")}>
          <div className="relative mx-auto my-auto w-full max-w-[21rem] max-lg:max-w-[11.5rem] max-lg:min-w-0 max-lg:flex-1">
            <Specimen key={model.name} name={model.name} fresh className="w-full py-3" />
            {/* Une bande de papier tient la tige, comme sur une vraie planche. */}
            <span aria-hidden className="absolute top-[63%] left-[39%] h-4 w-16 -rotate-6 bg-[#e6dfc0] shadow-[0_1px_2px_rgb(60_50_10/0.35)] max-lg:w-10" />
          </div>
          <figcaption aria-live="polite" className="relative ms-auto w-full max-w-[17rem] border border-(--ink) max-lg:w-[52%] max-lg:max-w-none max-lg:p-3 bg-[#fffdf0] p-4 leading-snug">
            <span className="block font-(family-name:--display) text-[1.75rem] leading-none">{model.name}</span>
            <span className="mt-2 block text-[0.9375rem]">{model.does}. Déposé par {model.from}.</span>
            <span className="mt-2 flex flex-wrap justify-between gap-x-3 border-t border-(--line) pt-2 text-[0.9375rem] font-semibold"><span>{model.weight}</span><span>{model.licence}</span></span>
          </figcaption>
        </figure>
      )}
      <div data-part="demo" id="demo" className={join(CELL, "p-4 sm:p-5")}>
        <Choice label="Ce qu’il lit" options={TASKS} value={task} onChange={open} item="px-3.5!" />
        <ul className="mt-4 grid border-t border-(--line)">
          {MODELS.map((one, i) => (task === "all" || one.task === task) && (
            <li key={one.name} className="border-b border-(--line)">
              <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} className={join(RING, "flex min-h-13 w-full cursor-pointer items-center gap-3 px-2 text-start transition-colors duration-150", i === picked ? "bg-(--tint) text-(--on-tint)" : "hover:bg-(--paper)")}>
                <span className="font-(family-name:--display) text-[1.375rem]">{one.name}</span>
                <span className={join("ms-auto text-[0.9375rem]", i !== picked && "text-(--soft)")}>{TASKS.find(([key]) => key === one.task)?.[1]}, {one.weight}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className={join(CELL, "flex flex-col p-4 sm:p-5")}>
        <label className="font-(family-name:--display) text-[1.75rem] leading-none">
          Devine la langue
          <textarea value={text} rows={2} maxLength={160} onChange={(e) => setText(e.currentTarget.value)} className={join(RING, "mt-3 block w-full resize-none rounded-(--press) border border-(--ink) bg-transparent p-3 font-[Albert_Sans_Variable,Albert_Sans,sans-serif] text-[1.0625rem] leading-snug")} />
        </label>
        <ul aria-label="Ce que le modèle en pense" className="mt-4 grid gap-2">
          {guess(text).map(({ name, part, best }) => (
            <li key={name} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-2 text-[0.9375rem]">
              <span className={best ? "font-semibold" : undefined}>{name}</span>
              <span className="h-3 bg-(--paper)"><span className="block h-full origin-left bg-(--tint) transition-[scale] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none" style={{ scale: `${part} 1` }} /></span>
              <span className="text-end tabular-nums">{`${Math.round(part * 100)}\u00a0%`}</span>
            </li>
          ))}
        </ul>
        <p className="mt-auto pt-4 text-[0.9375rem] text-(--soft)">Ce modèle tourne ici, dans votre page. Il pèse {WEIGHT.toLocaleString("fr-FR")} octets.</p>
      </div>
    </div>
  );
}

/** Un nom par plante : la prairie pousse à mesure que l'on écrit. */
function Meadow() {
  const [names, setNames] = useState("Camille Inès Octave Lou Sacha Bertille");
  const id = useId();
  const sown = names.trim().split(/\s+/).filter(Boolean).slice(0, 9);
  return (
    <Part name="extra" tone="ink" className="pb-0! overflow-hidden">
      <div className="grid items-end gap-8 lg:grid-cols-2">
        <Title>Un nom donne une plante, toujours la même</Title>
        <div>
          <label htmlFor={id} className="text-[1.125rem]">Semez les prénoms de votre équipe</label>
          <input id={id} value={names} onChange={(e) => setNames(e.currentTarget.value)} maxLength={90} autoComplete="off" className={join(RING, "mt-3 block h-14 w-full border-b-2 border-(--ink) bg-transparent text-[1.375rem]")} />
        </div>
      </div>
      <ul className="mt-14 flex items-end justify-center gap-1 sm:gap-4">
        {sown.length === 0 && <li className="w-full py-16 text-center text-[1.125rem] text-(--soft)">La terre est nue. Un prénom suffit.</li>}
        {sown.map((name, i) => <li key={`${name}-${i}`} className="min-w-0 flex-1 basis-0 text-center max-sm:[&:nth-child(n+6)]:hidden"><Specimen name={name} fresh still className="mx-auto w-full max-w-44 [filter:brightness(1.75)_saturate(0.9)]" /><span className="block truncate border-t border-(--line) py-3">{name}</span></li>)}
      </ul>
    </Part>
  );
}

const Slip = ({ rows }: { rows: readonly (readonly [string, string])[] }) => <dl className="rounded-(--round) border border-(--line) bg-(--card) p-6 sm:p-8">{rows.map(([what, much]) => <div key={what} className="grid gap-x-6 border-b border-(--line) py-4 last:border-0 sm:grid-cols-[11rem_1fr]"><dt className="font-(family-name:--display) text-[1.5rem] leading-tight">{what}</dt><dd className="leading-relaxed">{much}</dd></div>)}</dl>;

export function HerbierPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--tint)"><path d="M12 22V9M12 9C5 9 3 5 3 2c6 0 9 2 9 7zm0 5c0-5 4-7 9-7 0 5-3 7-9 7z" stroke="var(--tint)" strokeWidth="1.6" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="herbier" precedence="low">{"@keyframes herbier-pousse{from{transform:scale(0)}}@keyframes herbier-tige{from{clip-path:inset(100% -40px -4px -40px)}to{clip-path:inset(-4px -40px -4px -40px)}}"}</style>
      <NavTabs name="Herbier" mark={mark} links={[["Les planches", "#demo"], ["La fiche", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Déposer un modèle", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pb-(--air) sm:px-8 lg:px-12"><Cabinet /></section>
        <Meadow />
        <Tabs
          tone="card"
          title="Ce qui est écrit sur chaque planche"
          items={[
            { title: "Ce qu’il sait faire, et ce qu’il rate", text: "Les limites sont en haut de la fiche, pas dans un fichier à part.", figure: <Slip rows={[["Aubépine", "Reconnaît quarante espèces d’oiseaux communs des jardins."], ["Hésite", "Entre les deux mésanges, quand la photo est à contre-jour."], ["Ne sait pas", "Les oiseaux marins, et tout ce qui n’a pas de plumes."]]} /> },
            { title: "D’où viennent ses exemples", text: "Un modèle sans provenance reste en quarantaine\u00a0: visible, mais pas téléchargeable.", figure: <Slip rows={[["Photos", "11\u00a0200, prises par les membres du club, avec leur accord écrit."], ["Écartées", "Celles où l’on reconnaît une personne."], ["Partage", "Le jeu de données est déposé à côté, sous la même licence."]]} /> },
            { title: "Sa licence, en une phrase", text: "Le texte entier est joint. La phrase dit ce que vous avez le droit d’en faire.", figure: <Slip rows={[["MIT", "Utilisez-le, modifiez-le, vendez ce que vous en faites. Gardez le nom de l’auteur."], ["Non commerciale", "Pour apprendre et chercher. Un clic écrit à l’auteur si vous voulez vendre."], ["Sans licence", "Personne n’a le droit de s’en servir. La planche le dit en rouge."]]} /> },
            { title: "Comment l’essayer", text: "Un champ, un bouton, dans la page. On juge avant d’emporter quatorze gigaoctets.", figure: <Slip rows={[["Dans la page", "Les plus légers tournent chez vous, sans rien envoyer."], ["Sur nos machines", "Les autres répondent depuis Herbier, avec leur délai affiché."], ["Chez vous", "Une ligne suffit pour les prendre, une seconde pour les ranger."]]} /> },
          ]}
        />
        <ProofLedger
          title="Emportés cette semaine"
          heads={["Qui", "Ce qu’ils ont pris, et pourquoi", "Quand"]}
          rows={[["Jardins du Merle", "Aubépine, pour compter les oiseaux sans les déranger", "Lundi"], ["Mairie de Sault-le-Bois", "Petite renouée, pour lire les comptes rendus", "Mardi"], ["Théâtre du Lavoir", "Mélisse, pour surtitrer une pièce hongroise", "Jeudi"], ["Fanfare Vandale", "Ortie blanche, pour répéter sans le trombone", "Vendredi"]]}
          note="Usages d’exemple&nbsp;: ces structures, comme les modèles, n’existent pas."
        />
        <PlanTable
          tone="card"
          title="Le partage est gratuit"
          heads={[{ name: "Promeneur", price: "0\u00a0€" }, { name: "Botaniste", price: "9\u00a0€" }, { name: "Jardin", price: "18\u00a0€" }]}
          rows={[
            { label: "Emporter tout ce qui est public", cells: [true, true, true] },
            { label: "Déposer des planches publiques", cells: ["Sans limite", "Sans limite", "Sans limite"] },
            { label: "Planches privées", cells: [false, "100\u00a0Go", "1\u00a0To"] },
            { label: "Essais sur nos machines", cells: ["50 par jour", "2\u00a0000 par jour", "Sans limite"] },
            { label: "Droits par personne", cells: [false, false, true] },
          ]}
          act="Ouvrir mon herbier"
          note="Par mois, et par personne pour l’offre Jardin. Tarifs imaginaires."
        />
        <FaqStack
          title="Au pied de la planche"
          items={[
            ["Faut-il savoir programmer\u00a0?", "Pour essayer, non. Pour emporter un modèle, il faut savoir ouvrir un terminal, et une page vous y aide."],
            ["Qui vérifie les planches\u00a0?", "Deux personnes relisent la provenance et la licence. La qualité, elle, se juge aux essais et aux remarques des autres."],
            ["Puis-je retirer mon modèle\u00a0?", "Oui, quand vous voulez. Ce qui a déjà été emporté reste sous la licence que vous aviez choisie."],
            ["Et s’il apprend de mauvaises choses\u00a0?", "Signalez-le depuis sa planche. Elle passe en quarantaine le temps d’une relecture, et la décision est publiée."],
          ]}
        />
        <EndPoster title="Votre modèle mérite mieux qu’un dossier sans nom" act={["Déposer un modèle", "#haut"]} tone="tint" />
      </main>
      <FootColophon name="Herbier" mark={mark} links={[["Les planches", "#demo"], ["La fiche", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Herbier, ses modèles, ses clients et ses prix sont imaginaires. Les plantes sont dessinées à partir des lettres de leur nom&nbsp;; elles ne ressemblent pas aux vraies. Le modèle qui devine la langue est vrai, et très petit." />
    </div>
  );
}
