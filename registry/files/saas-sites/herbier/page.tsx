"use client";

import "@fontsource-variable/libre-caslon-condensed/index.css";
import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Des onglets de chemise cartonnée : celui de l'action dépasse. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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
