"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Go, Key, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#211610",
  card: "#2c1f17",
  ink: "#f6ebdd",
  soft: "#c9b39d",
  line: "#49372b",
  tint: "#e9a36a",
  onTint: "#24140a",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  dark: true,
  round: 12,
  press: 8,
  weight: 600,
  track: -0.035,
  size: 3.75,
};

const STATES = ["À trier", "À faire", "En cours", "En relecture"] as const;
const LEVELS = ["Sans hâte", "Normale", "Haute", "Tout de suite"] as const;
interface Task {
  id: number;
  title: string;
  state: number;
  level: number;
  who: string;
  body: string;
}
const TASKS: Task[] = [
  { id: 212, title: "Le total du panier oublie la consigne", state: 2, level: 3, who: "Inès", body: "Reproduit avec deux bouteilles et un bon de réduction. La consigne s’ajoute après l’arrondi." },
  { id: 208, title: "Ouvrir la fiche au clavier depuis la carte", state: 2, level: 2, who: "Tom", body: "Entrée doit ouvrir le point choisi. Échap ramène au même endroit de la liste." },
  { id: 205, title: "Garder le brouillon quand la session expire", state: 1, level: 2, who: "Aya", body: "Écrire dans le navigateur toutes les cinq secondes, effacer à l’envoi." },
  { id: 201, title: "Renommer «\u00a0Client\u00a0» en «\u00a0Adhérent\u00a0» partout", state: 1, level: 1, who: "Leo", body: "Interface, exports et courriels. Les adresses des pages ne changent pas." },
  { id: 197, title: "Réduire la photo avant de l’envoyer", state: 3, level: 1, who: "Inès", body: "Deux mille pixels suffisent. Prévenir si le fichier d’origine était plus petit." },
  { id: 190, title: "Un son discret quand la caisse s’ouvre", state: 0, level: 0, who: "Tom", body: "Demandé par trois boutiques. À couper dans les réglages." },
];

/** Trois tours de spirale, de l'intérieur vers l'extérieur. */
const SPIRAL = Array.from({ length: 73 }, (_, i) => {
  const [turn, far] = [(i / 72) * Math.PI * 6.2, 5 + i * 0.52];
  return `${i ? "L" : "M"}${(Math.cos(turn) * far).toFixed(1)} ${(Math.sin(turn) * far).toFixed(1)}`;
}).join("");
/** Un copeau : la lame passe de droite à gauche, le bois s'enroule devant elle, puis tombe de l'établi. Il prévient quand il est par terre. */
function Shaving({ id, onFall }: { id: number; onFall: (id: number) => void }) {
  useEffect(() => {
    const down = window.setTimeout(() => onFall(id), 1200);
    return () => window.clearTimeout(down);
  }, [id, onFall]);
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10 motion-reduce:hidden">
      <span className="absolute inset-0 animate-[rabot-peel_640ms_cubic-bezier(0.6,0,0.35,1)_both] bg-[linear-gradient(180deg,#f3c093,#df9456)]" />
      <span className="absolute inset-0 animate-[rabot-run_640ms_cubic-bezier(0.6,0,0.35,1)_both]">
        <span className="absolute end-0 top-1/2 -mt-10 -me-10 size-20 animate-[rabot-fall_620ms_cubic-bezier(0.5,0,0.9,0.6)_600ms_both]">
          <svg viewBox="-46 -46 92 92" className="size-full animate-[rabot-roll_1220ms_linear_both] fill-none stroke-[#f0b27c]" strokeWidth="5.5" strokeLinecap="round"><path d={SPIRAL} /></svg>
        </span>
      </span>
    </span>
  );
}
const MOVES = `
@keyframes rabot-peel { from { clip-path: inset(0) } to { clip-path: inset(0 100% 0 0) } }
@keyframes rabot-run { from { translate: 0 } to { translate: -92% } }
@keyframes rabot-roll { from { rotate: 0deg; scale: 0.45 } 50% { scale: 1 } to { rotate: -1080deg; scale: 1 } }
@keyframes rabot-fall { to { translate: 3rem 24rem; opacity: 0 } }`;

/** Une jauge de priorité : une à quatre lames. */
const Level = ({ value }: { value: number }) => (
  <span role="img" aria-label={`Priorité\u00a0: ${LEVELS[value]}`} className="flex h-4 items-end gap-0.5">
    {[0, 1, 2, 3].map((i) => <span key={i} className={join("w-1 rounded-full", i <= value ? (value === 3 ? "bg-(--tint)" : "bg-(--ink)") : "bg-(--line)")} style={{ height: `${40 + i * 20}%` }} />)}
  </span>
);

interface Pile {
  tasks: readonly Task[];
  /** La ligne choisie. */
  at: number;
  /** Celles dont le copeau n'est pas encore tombé. */
  curling: readonly number[];
}
const START: Pile = { tasks: TASKS, at: 0, curling: [] };
/** La ligne suivante dans ce sens, sans s'arrêter sur une tâche déjà finie. */
const beyond = ({ tasks, at, curling }: Pile, step: 1 | -1) => {
  const open = (one: Task, i: number) => (i - at) * step > 0 && !curling.includes(one.id);
  const to = step > 0 ? tasks.findIndex(open) : tasks.findLastIndex(open);
  return to < 0 ? at : to;
};

/** Le suivi, tel qu'on s'en sert : une liste, une touche par geste. */
function Bench() {
  const host = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [pile, setPile] = useState(START);
  const [shaved, setShaved] = useState(31);
  const { tasks, at, curling } = pile;
  const task = tasks[at];
  const move = (step: 1 | -1) => setPile((now) => ({ ...now, at: beyond(now, step) }));
  const change = (key: "state" | "level", size: number) => setPile((now) => ({ ...now, tasks: now.tasks.map((one, i) => (i === now.at ? { ...one, [key]: (one[key] + 1) % size } : one)) }));
  // La main passe aussitôt à la tâche suivante ; celle-ci quitte la liste quand son copeau est tombé.
  const finish = () => {
    if (!task || curling.includes(task.id)) return;
    const next = { ...pile, curling: [...curling, task.id] };
    const below = beyond(next, 1);
    setPile({ ...next, at: below === at ? beyond(next, -1) : below });
  };
  const drop = useCallback((id: number) => {
    setShaved((n) => n + 1);
    setPile((now) => {
      const left = now.tasks.filter((one) => one.id !== id);
      const up = now.tasks.findIndex((one) => one.id === id) < now.at ? 1 : 0;
      return { tasks: left, at: Math.max(0, Math.min(now.at - up, left.length - 1)), curling: now.curling.filter((one) => one !== id) };
    });
  }, []);
  const reset = () => {
    setPile(START);
    list.current?.focus();
  };
  const press = (event: KeyboardEvent) => {
    // Une touche restée enfoncée ne doit pas raboter toute la liste.
    if (event.repeat && event.key.toLowerCase() === "x") return;
    const act = { j: () => move(1), ArrowDown: () => move(1), k: () => move(-1), ArrowUp: () => move(-1), s: () => change("state", STATES.length), p: () => change("level", LEVELS.length), x: finish }[event.key.length > 1 ? event.key : event.key.toLowerCase()];
    if (!act || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    act();
  };
  useTour(host, [
    [1100, () => move(1)],
    [500, () => move(1)],
    [650, () => change("state", STATES.length)],
    [700, () => change("level", LEVELS.length)],
    [600, () => move(-1)],
    [500, () => move(-1)],
    [500, finish],
  ], 0.25);
  const acts = [
    ["J", "Suivante", () => move(1)],
    ["K", "Précédente", () => move(-1)],
    ["S", "État", () => change("state", STATES.length)],
    ["P", "Priorité", () => change("level", LEVELS.length)],
    ["X", "Terminer", finish],
  ] as const;
  return (
    <div ref={host} data-part="demo" id="demo" onKeyDown={press} className="overflow-hidden rounded-(--round) border border-(--line) bg-(--card) shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)]">
      <style href="rabot" precedence="low">{MOVES}</style>
      <div className="grid lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 border-(--line) lg:border-e">
          <p className="flex items-center justify-between gap-4 border-b border-(--line) px-4 py-3 text-[0.9375rem] sm:px-5"><span className="font-semibold">Cycle 14, caisse et panier</span><span className="text-(--soft) tabular-nums" aria-live="polite">{shaved} finies</span></p>
          <ul ref={list} role="listbox" aria-label="Tâches du cycle" tabIndex={0} aria-activedescendant={task && `rabot-${task.id}`} className={join(RING, "-outline-offset-3! min-h-[20.5rem]")}>
            {tasks.map((one, i) => {
              const gone = curling.includes(one.id);
              return (
                <li key={one.id} id={`rabot-${one.id}`} role="option" aria-selected={i === at} onClick={() => !gone && setPile((now) => ({ ...now, at: i }))} className={join("relative grid cursor-pointer grid-cols-[1.25rem_1fr_auto] items-center gap-3 border-b border-(--line) px-4 py-3.5 transition-colors duration-100 sm:grid-cols-[1.25rem_3rem_1fr_auto_3.5rem] sm:px-5", i === at ? "bg-[color-mix(in_oklab,var(--tint)_16%,transparent)]" : "hover:bg-[color-mix(in_oklab,var(--ink)_5%,transparent)]")}>
                  <Level value={one.level} />
                  <span className="text-(--soft) tabular-nums max-sm:hidden">{one.id}</span>
                  <span className={join("min-w-0 truncate transition-opacity duration-200", gone && "opacity-0")}>{one.title}</span>
                  <span className="text-[0.9375rem] text-(--soft)">{STATES[one.state]}</span>
                  <span className="text-[0.9375rem] text-(--soft) max-sm:hidden">{one.who}</span>
                  {gone && <Shaving id={one.id} onFall={drop} />}
                </li>
              );
            })}
            {tasks.length === 0 && <li className="p-8 text-(--soft)">Plus rien à raboter. <button type="button" onClick={reset} className={join(RING, "min-h-11 cursor-pointer font-semibold text-(--ink) underline underline-offset-4")}>Remettre les tâches</button></li>}
          </ul>
        </div>
        <div className="flex flex-col p-5 sm:p-6">
          {task && (
            <div key={task.id} className="transition-opacity duration-200 starting:opacity-0">
              <p className="text-[0.9375rem] text-(--soft) tabular-nums">Tâche {task.id}</p>
              <p className="mt-1.5 text-[1.25rem] leading-snug font-semibold">{task.title}</p>
              <p className="mt-3 leading-relaxed text-(--soft)">{task.body}</p>
              <dl className="mt-5 grid grid-cols-[6rem_1fr] gap-y-2 text-[0.9375rem]">
                <dt className="text-(--soft)">État</dt><dd>{STATES[task.state]}</dd>
                <dt className="text-(--soft)">Priorité</dt><dd>{LEVELS[task.level]}</dd>
                <dt className="text-(--soft)">Pour</dt><dd>{task.who}</dd>
              </dl>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-1 border-t border-(--line) p-2">
        {acts.map(([key, label, act]) => (
          <button key={key} type="button" onClick={act} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2 rounded-(--press) px-3 text-[0.9375rem] transition-colors duration-100 hover:bg-[color-mix(in_oklab,var(--ink)_8%,transparent)]")}><Key>{key}</Key>{label}</button>
        ))}
        <p className="ms-auto self-center px-3 text-[0.9375rem] text-(--soft) max-lg:hidden">Un clic dans la liste, puis le clavier suffit.</p>
      </div>
    </div>
  );
}

/** Le fil du bois : des courbes emboîtées autour de deux nœuds. Un dessin fixe, à peine plus clair que le fond. */
const Grain = () => (
  <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full fill-none stroke-[#4b3626]">
    {Array.from({ length: 26 }, (_, i) => {
      const bend = 120 * Math.exp(-(((i - 9) / 5) ** 2));
      const dip = 90 * Math.exp(-(((i - 19) / 4) ** 2));
      const y = i * 38 - 20;
      return <path key={i} strokeWidth={i % 4 ? 1 : 2} d={`M-20 ${y} C 260 ${y + 12}, 330 ${y - bend}, 470 ${y - bend * 0.4} S 760 ${y + 26}, 940 ${y + dip} S 1240 ${y - 14}, 1470 ${y + 10}`} />;
    })}
    <ellipse cx="455" cy="330" rx="34" ry="15" strokeWidth="2" />
    <ellipse cx="455" cy="330" rx="14" ry="6" strokeWidth="2" />
  </svg>
);

export function RabotPage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Rabot" links={[["Établi", "#demo"], ["Méthode", "#fonctions"], ["Tarifs", "#tarifs"]]} act={["Ouvrir un établi", "#debut"]} />
      <main>
        <section data-part="hero" className="relative -mt-17 px-5 pt-33 pb-(--air) sm:px-8 sm:pt-37 lg:px-12">
          <Grain />
          <div className="relative mx-auto max-w-(--wide)">
            <div className="grid items-end gap-8 lg:grid-cols-[1.5fr_1fr]">
              <h1 className="font-(--title-weight) tracking-[-0.045em] text-[clamp(3rem,8.4vw,6.75rem)] leading-[0.94]">On enlève ce qui dépasse</h1>
              <div className="pb-2">
                <Lead>Rabot suit le travail d’une équipe qui livre. Chaque geste tient sur une touche, et une tâche finie s’en va pour de bon.</Lead>
                <p className="mt-6 flex flex-wrap gap-x-6 gap-y-3"><Go href="#debut">Ouvrir un établi</Go><Go kind="bare" href="#fonctions">Voir la méthode</Go></p>
              </div>
            </div>
            <div className="mt-12"><Bench /></div>
          </div>
        </section>
        <ProofVoice tone="tint" voice={{ text: "Avant, notre liste servait à ne rien oublier. Elle comptait quatre cents lignes. Maintenant elle sert à finir\u00a0: il y en a douze.", who: "Mahaut Lescure", role: "dirige l’équipe produit de Tournebroche" }} note="Citation d’exemple&nbsp;: cette personne et cette entreprise sont imaginaires." />
        <Steps
          title="Quatre passes, toujours dans le même sens"
          lead="Le bois se travaille dans le sens du fil. Un cycle de deux semaines aussi."
          items={[
            { title: "Trier", text: "Ce qui arrive attend dans une seule boîte. On garde, on fusionne ou on refuse, avec un mot d’explication." },
            { title: "Couper", text: "Une tâche qui dépasse trois jours se coupe en deux. Rabot le signale, vous choisissez où." },
            { title: "Raboter", text: "Chacun avance sur ce qu’il a pris. La branche de code change l’état à sa place." },
            { title: "Livrer", text: "Le cycle se ferme seul. Ce qui reste repart au tri, jamais au cycle suivant sans que quelqu’un l’ait décidé." },
          ]}
        />
        <Part name="extra" tone="card" inner="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Title>Votre code parle à votre place</Title>
            <Lead className="mt-5">Nommez la branche avec le numéro de la tâche. Ouvrir une demande la passe en relecture, la fusionner la termine. Personne ne met la liste à jour le vendredi soir.</Lead>
          </div>
          <ol className="grid gap-2 font-['Commit_Mono',ui-monospace,monospace] text-[0.9375rem]">
            {[["git switch -c 212-consigne", "En cours"], ["git push", "En cours"], ["Demande de fusion ouverte", "En relecture"], ["Fusionnée par Tom", "Terminée"]].map(([what, state], i) => (
              <li key={what} className="flex flex-wrap items-center justify-between gap-x-4 rounded-[8px] border border-(--line) bg-(--paper) px-4 py-3" style={{ marginInlineStart: `${i * 0.75}rem` }}><span>{what}</span><span className={i === 3 ? "text-(--tint)" : "text-(--soft)"}>{state}</span></li>
            ))}
          </ol>
        </Part>
        <PlanLines
          title="Le prix d’un bon outil"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Apprenti", text: "Jusqu’à cinq personnes et deux cent cinquante tâches ouvertes.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Atelier", text: "Tâches sans limite, cycles, lien avec le dépôt de code.", prices: ["9\u00a0€ par personne", "90\u00a0€ par personne"] },
            { name: "Manufacture", text: "Plusieurs équipes, droits par projet, connexion de l’entreprise.", prices: ["15\u00a0€ par personne", "150\u00a0€ par personne"] },
          ]}
          act="Ouvrir un établi"
          note="Une personne absente un mois entier n’est pas comptée ce mois-là."
        />
        <FaqOpen
          tone="card"
          title="On nous demande souvent"
          items={[
            ["Faut-il connaître les raccourcis\u00a0?", "Non. Chaque touche a son bouton, avec son nom dessus. On finit par les retenir à force de les voir."],
            ["Peut-on importer notre liste\u00a0?", "Oui, depuis un tableur ou un autre outil. Rabot propose de laisser au tri ce que personne n’a touché depuis six mois."],
            ["Et les gens qui ne codent pas\u00a0?", "Ils ont la même liste, sans les branches. Le support et le design y travaillent tous les jours."],
            ["Fonctionne-t-il sans réseau\u00a0?", "Oui. Vos gestes sont gardés sur l’appareil et repartent dès que le réseau revient."],
          ]}
        />
        <EndPoster title="Au travail" act={["Ouvrir un établi", "#haut"]} />
      </main>
      <FootLine name="Rabot" links={[["Établi", "#demo"], ["Méthode", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Rabot, ses clients et ses tarifs sont imaginaires. Les six tâches de l’établi aussi." />
    </div>
  );
}
