"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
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
