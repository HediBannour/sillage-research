"use client";

import { useRef, useState } from "react";
import { EndBand, FootLine } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavRail, RAILED } from "../kit/nav";
import { Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#10213d",
  card: "#182d50",
  ink: "#f7ecd7",
  soft: "#bcc4d3",
  line: "#34496d",
  tint: "#f2c879",
  onTint: "#10213d",
  display: "'Newsreader Variable', Newsreader, serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  dark: true,
  round: 16,
  press: 999,
  weight: 420,
  track: -0.035,
  lead: 1.06,
  size: 3.5,
};
/** Une couleur par source : la même sur le ruisseau, le numéro et la phrase. */
const HUES = ["#f2c879", "#7fd0e8", "#f59d86", "#b7dd8b"] as const;

interface Reply {
  ask: string;
  from: readonly string[];
  /** Chaque phrase, et le numéro de la source qui la porte. */
  say: readonly (readonly [string, number])[];
}
const REPLIES: readonly Reply[] = [
  {
    ask: "Quel est le plus long affluent de la Loire\u00a0?",
    from: ["Base des cours d’eau", "Carte des bassins", "Guide des sources", "Carnet d’un pêcheur"],
    say: [["C’est l’Allier, avec un peu plus de 420 kilomètres.", 0], ["Il naît en Lozère, dans le Moure de la Gardille.", 2], ["Il rejoint la Loire au bec d’Allier, à quelques kilomètres de Nevers.", 1], ["À cet endroit, les deux rivières ont presque la même largeur.", 3]],
  },
  {
    ask: "Pourquoi la Seine passe-t-elle à Paris et pas l’Yonne\u00a0?",
    from: ["Guide des sources", "Revue d’hydrologie", "Histoire des noms", "Base des cours d’eau"],
    say: [["À Montereau, où elles se rejoignent, l’Yonne apporte le plus d’eau.", 3], ["Selon l’usage des géographes, c’est donc la Seine qui se jette dans l’Yonne.", 1], ["Le nom de Seine est resté, sans doute pour des raisons anciennes et religieuses.", 2], ["Ses sources étaient un lieu de culte gaulois.", 0]],
  },
  {
    ask: "Quel fleuve traverse le plus de capitales\u00a0?",
    from: ["Planisphère", "Commission du fleuve", "Journal de bord", "Base des cours d’eau"],
    say: [["Le Danube en traverse quatre.", 0], ["Dans l’ordre\u00a0: Vienne, Bratislava, Budapest et Belgrade.", 1], ["Il naît en Forêt-Noire et finit en delta dans la mer Noire.", 3], ["Entre Vienne et Bratislava, il y a un peu plus d’une heure de bateau rapide.", 2]],
  },
];

type Spot = readonly [number, number];
/** Un lit : le point de départ, puis des courbes, chacune avec ses deux poignées. */
type Bed = readonly [Spot, ...(readonly [Spot, Spot, Spot])[]];
const STEPS = 26;
/** Le lit, point par point. */
function run([from, ...bends]: Bed): Spot[] {
  const way: Spot[] = [from];
  let a = from;
  for (const [b, c, d] of bends) {
    for (let i = 1; i <= STEPS; i++) {
      const [t, u] = [i / STEPS, 1 - i / STEPS];
      const mix = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
      way.push([mix(0), mix(1)]);
    }
    a = d;
  }
  return way;
}
/** Chaque source est un ruisseau. Les quatre se rejoignent, puis chacun ressort devant la phrase qu'il porte : la couleur se suit d'un bout à l'autre. */
function Streams({ lit, flow }: { lit: number | null; flow: number }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ open: 0, flow, wide: [1, 1, 1, 1], beds: [] as Spot[][], size: "" });
  /** Où sont les cartes et les phrases : en colonnes, l'eau va vers la droite ; empilées, elle descend et longe le texte. */
  const survey = () => {
    const scene = host.current?.parentElement;
    if (!scene) return [];
    const box = scene.getBoundingClientRect();
    const at = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top };
    };
    const cards = [...scene.querySelectorAll("[data-source]")].map(at);
    const [first, last] = [cards[0], cards.at(-1)];
    if (!first || !last) return [];
    const beds: Spot[][] = [];
    scene.querySelectorAll<HTMLElement>("[data-phrase]").forEach((el) => {
      const i = Number(el.dataset.phrase);
      const [card, goal] = [cards[i], at(el)];
      if (!card) return;
      const [tx, ty] = [goal.left - 12, goal.top + Number.parseFloat(getComputedStyle(el).lineHeight) / 2];
      if (goal.left > first.right) {
        const [sx, sy] = [card.right, (card.top + card.bottom) / 2];
        const [far, lane] = [tx - sx, (first.top + last.bottom) / 2 + (i - 1.5) * 11];
        const [a, b] = [sx + far * 0.42, sx + far * 0.62];
        beds[i] = run([[sx, sy], [[sx + far * 0.22, sy], [a - far * 0.2, lane], [a, lane]], [[a + far * 0.07, lane - 8], [b - far * 0.07, lane + 8], [b, lane]], [[b + far * 0.2, lane], [tx - far * 0.2, ty], [tx, ty]]]);
      } else {
        const [sx, sy] = [(card.left + card.right) / 2, card.bottom];
        const [x, y] = [10 + i * 5, last.bottom + 92];
        const turn = Math.max(y + 1, ty - 16);
        beds[i] = run([[sx, sy], [[sx, sy + (y - sy) * 0.6], [x, y - (y - sy) * 0.55], [x, y]], [[x, y + (turn - y) * 0.3], [x, turn - (turn - y) * 0.3], [x, turn]], [[x, ty - 4], [x + 5, ty], [tx, ty]]]);
      }
    });
    return beds;
  };
  useDrawing(host, (c, { width, height, dpr, time, delta, still }) => {
    const s = now.current;
    const size = `${flow} ${width} ${height}`;
    if (s.flow !== flow) [s.flow, s.open] = [flow, 0];
    // Une fois l'eau arrivée, plus rien ne bouge dans la page : inutile de mesurer à chaque image.
    if (s.size !== size || s.open < 1) [s.size, s.beds] = [size, survey()];
    s.open = still ? 1 : Math.min(1, s.open + delta * 0.62);
    c.scale(dpr, dpr);
    c.lineCap = "round";
    c.lineJoin = "round";
    // Là où les eaux se mêlent, leurs couleurs s'ajoutent.
    c.globalCompositeOperation = "screen";
    HUES.forEach((hue, i) => {
      const bed = s.beds[i];
      const strong = (s.wide[i] = still ? (lit === null ? 1 : lit === i ? 1.7 : 0.3) : (s.wide[i] ?? 1) + ((lit === null ? 1 : lit === i ? 1.7 : 0.3) - (s.wide[i] ?? 1)) * (1 - Math.exp(-delta * 7)));
      if (!bed) return;
      const many = bed.length - 1;
      const head = many * Math.max(0, Math.min(1, s.open * 1.24 - i * 0.08));
      const shown = Math.floor(head);
      if (shown < 2) return;
      /** Un point du lit, écarté de `side` sur sa normale. L'eau ondule, sauf à ses deux bouts. */
      const at = (k: number, side: number): Spot => {
        const [[x, y], [px, py], [nx, ny]] = [bed[k] ?? [0, 0], bed[Math.max(0, k - 1)] ?? [0, 0], bed[Math.min(many, k + 1)] ?? [0, 0]];
        const long = Math.hypot(nx - px, ny - py) || 1;
        const off = side + Math.sin(k * 0.24 - time * 1.5 + i * 1.9) * 2.2 * Math.sin((Math.PI * k) / many);
        return [x - ((ny - py) / long) * off, y + ((nx - px) / long) * off];
      };
      // Mince à la source, large au confluent, un filet devant la phrase.
      const half = (k: number) => (1.8 + 7.5 * Math.sin(Math.PI * Math.min(1, k / many) ** 0.85) ** 1.4) * (0.45 + 0.55 * strong);
      const body = (grow: number) => {
        c.beginPath();
        for (let k = 0; k <= shown; k++) c.lineTo(...at(k, half(k) * grow));
        for (let k = shown; k >= 0; k--) c.lineTo(...at(k, -half(k) * grow));
        c.closePath();
        c.fill();
      };
      c.fillStyle = c.strokeStyle = hue;
      c.globalAlpha = 0.1 * strong;
      body(2.3);
      c.globalAlpha = Math.min(0.62, 0.42 * strong);
      body(1);
      // Les lignes du courant, et ce qu'il emporte.
      for (let line = -1; line <= 1; line++) {
        c.beginPath();
        for (let k = 0; k <= shown; k++) c.lineTo(...at(k, half(k) * line * 0.62));
        c.setLineDash(line ? [16, 22] : [34, 14]);
        c.lineDashOffset = -time * (line ? 46 : 62) - i * 17;
        c.lineWidth = line ? 1 : 1.6;
        c.globalAlpha = Math.min(1, (line ? 0.5 : 0.95) * strong);
        c.stroke();
      }
      c.setLineDash([]);
      c.fillStyle = "#fffaf0";
      for (let n = 0; n < 5; n++) {
        const k = Math.floor(((time * 0.16 + n / 5 + i * 0.07) % 1) * many);
        if (k > shown) continue;
        c.globalAlpha = Math.min(1, 0.85 * strong) * Math.sin((Math.PI * k) / many);
        c.beginPath();
        c.arc(...at(k, half(k) * 0.5 * Math.sin(n * 2.4)), 1.7, 0, Math.PI * 2);
        c.fill();
      }
    });
    return true;
  });
  return <div ref={host} aria-hidden className="pointer-events-none absolute inset-0" />;
}

function Search() {
  const host = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const { ask, from, say } = REPLIES[at] ?? { ask: "", from: [], say: [] };
  const pick = (i: number) => {
    setAt(i);
    setLit(null);
  };
  useTour(host, [
    [3000, () => setLit(2)],
    [1400, () => setLit(1)],
    [1400, () => setLit(null)],
    [900, () => pick(1)],
    [3200, () => setLit(3)],
    [1500, () => setLit(null)],
  ], 0.3);
  const point = (i: number | null) => ({ onPointerEnter: () => setLit(i), onPointerLeave: () => setLit(null), onFocus: () => setLit(i), onBlur: () => setLit(null) });
  return (
    <div ref={host} data-part="demo" id="demo">
      <div className="flex min-h-16 items-center gap-4 rounded-full border-2 border-(--tint) bg-(--card) px-6">
        <Glyph name="search" className="size-6 text-(--tint)" />
        <p key={at} className="font-(family-name:--display) text-[1.25rem] leading-tight transition-opacity duration-500 starting:opacity-0 sm:text-[1.5rem]">{ask}</p>
      </div>
      {/* La question choisie échange sa place avec celle du champ : le bouton reste, et le clavier dessus. */}
      <p className="mt-3 flex flex-wrap gap-x-5">{REPLIES.map((_, i) => i).filter((i) => i !== at).map((i, slot) => <button key={slot} type="button" onClick={() => pick(i)} className={join(RING, "min-h-11 cursor-pointer text-start text-(--soft) underline decoration-(--line) underline-offset-4 hover:text-(--ink)")}>{REPLIES[i]?.ask}</button>)}</p>
      <div className="relative mt-5 grid gap-y-24 xl:grid-cols-[14rem_1fr] xl:gap-x-[17rem] 2xl:gap-x-[20rem]">
        <Streams lit={lit} flow={at} />
        <ol className="relative grid content-stretch gap-3 max-xl:grid-cols-2">
          {from.map((name, i) => (
            <li key={name} className="grid">
              <button type="button" data-source={i} {...point(i)} onClick={() => setLit(i)} aria-pressed={lit === i} className={join(RING, "flex min-h-16 cursor-pointer items-center gap-3 rounded-(--round) border px-4 text-start leading-tight transition-colors duration-200", lit === i ? "border-current bg-(--card)" : "border-(--line) bg-(--paper)")} style={{ color: HUES[i] }}>
                <span className="font-semibold tabular-nums">{i + 1}</span><span className="text-(--ink)">{name}</span>
              </button>
            </li>
          ))}
        </ol>
        {/* L'annonce vit sur le cadre : posée sur le texte remplacé, elle disparaîtrait avec lui. */}
        <div aria-live="polite" className="relative self-center"><p key={at} className="grid content-center gap-3 font-(family-name:--display) text-[clamp(1.3125rem,2vw,1.75rem)] leading-[1.32] max-xl:ps-12">
          {say.map(([words, source], i) => (
            <span key={words} data-phrase={source} {...point(source)} className="block transition-opacity duration-300" style={{ opacity: lit === null || lit === source ? 1 : 0.58 }}>
              {/* La phrase paraît quand son ruisseau l'atteint. */}
              <span className="transition-opacity duration-700 motion-reduce:transition-none starting:opacity-0" style={{ transitionDelay: `${900 + i * 160}ms` }}>
                <span className="decoration-2 underline-offset-[0.22em]" style={{ textDecorationLine: lit === source ? "underline" : "none", textDecorationColor: HUES[source] }}>{words}</span>
                <sup className="ms-1 font-[Public_Sans_Variable] text-[0.875rem] font-semibold" style={{ color: HUES[source] }}>{source + 1}</sup>{i < say.length - 1 && " "}
              </span>
            </span>
          ))}
        </p></div>
      </div>
    </div>
  );
}

const River = ({ rough }: { rough: number }) => (
  <svg viewBox="0 0 200 60" aria-hidden className="w-full fill-none stroke-(--tint) stroke-2 [stroke-linecap:round]">
    {[0, 1, 2].map((i) => <path key={i} opacity={1 - i * 0.3} d={`M4 ${18 + i * 12}${Array.from({ length: 6 }, (_, k) => `q16 ${(k % 2 ? 1 : -1) * rough} 32 0`).join("")}`} />)}
  </svg>
);

export function AffluentPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.4] [stroke-linecap:round]"><path d="M4 3c1 8 8 6 8 18M20 3c-1 8-8 6-8 18M12 3v18" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Affluent" mark={mark} links={[["Chercher", "#demo"], ["De la source au texte", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Poser une question", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="flex min-h-[calc(100svh-4rem)] flex-col justify-center gap-10 px-5 py-14 sm:px-8 lg:min-h-svh lg:px-12">
            <div className="mx-auto w-full max-w-(--wide)">
              <h1 className="max-w-[13em] font-(family-name:--display) text-[clamp(2.75rem,6.4vw,5.5rem)] leading-[0.98] font-(--title-weight) tracking-[-0.045em]">Chaque phrase remonte à sa source</h1>
              <div className="mt-10"><Search /></div>
            </div>
          </section>
          <ProofBand tone="card" names={["Lycée du Méandre", "Le Batelier", "Radio Confluence", "Notaires du Port", "Syndicat des Trois Eaux", "Éditions Berge"]} note="Lecteurs d’exemple&nbsp;: aucun n’existe." />
          <Steps
            title="De la source au texte"
            lead="Une réponse se construit dans cet ordre, et chaque étape se consulte."
            items={[
              { title: "Remonter", text: "Affluent ouvre les pages, il ne se contente pas de leur titre. Celles qui se recopient ne comptent qu’une fois.", figure: <River rough={13} /> },
              { title: "Filtrer", text: "Une page sans auteur ni date passe après les autres. Une publicité ne passe pas.", figure: <River rough={8} /> },
              { title: "Confluer", text: "Les faits qui se confirment forment la réponse. Ceux qui se contredisent sont montrés côte à côte.", figure: <River rough={4} /> },
              { title: "Signer", text: "Chaque phrase porte le numéro de sa source. Une phrase sans numéro n’est pas publiée.", figure: <River rough={1} /> },
            ]}
          />
          <Part name="extra" tone="tint" inner="grid items-center gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
            <div>
              <Title>Quand deux sources se contredisent, vous le voyez</Title>
              <Lead className="mt-5">Un moteur qui choisit en silence vous prive de l’essentiel. Affluent pose les deux chiffres, la source de chacun, et ce qui explique l’écart.</Lead>
            </div>
            <dl className="grid gap-px overflow-hidden rounded-(--round) bg-(--line)">
              {[["La Marne, base des cours d’eau", "514\u00a0km"], ["La Marne, vieux manuel", "525\u00a0km"], ["L’écart", "Deux façons de mesurer"]].map(([what, much], i) => <div key={what} className={join("flex justify-between gap-6 px-5 py-4", i === 2 ? "bg-(--ink) text-(--paper)" : "bg-(--paper)")}><dt>{what}</dt><dd className="text-end font-semibold">{much}</dd></div>)}
            </dl>
          </Part>
          <PlanSingle title="Un abonnement, pas d’annonces" price="12&nbsp;€" per="par mois, ou rien si vous cherchez peu" lead="Dix questions par jour ne coûtent rien. Au-delà, vous payez, et personne d’autre ne paie pour influencer la réponse." points={["Questions sans limite", "Vos propres documents comme sources", "Historique effaçable d’un geste", "Une part reversée aux sources citées"]} act="Poser une question" />
          <FaqLines
            tone="card"
            title="À vérifier, comme le reste"
            items={[
              ["Peut-il inventer une source\u00a0?", "Non\u00a0: le lien est ouvert avant d’être cité, et la phrase relue contre la page. Il peut mal comprendre une page. D’où le numéro\u00a0: vérifier prend un geste."],
              ["Qui décide qu’une source est bonne\u00a0?", "Vous pouvez écarter un site ou en favoriser un autre. Par défaut, l’auteur, la date et la précision comptent, jamais la popularité."],
              ["Les auteurs y gagnent-ils quelque chose\u00a0?", "Un lien visible, et une part des abonnements selon le nombre de fois où ils sont cités."],
              ["Et pour une opinion\u00a0?", "Affluent rapporte qui pense quoi. Il ne vous dit pas quoi penser."],
            ]}
          />
          <EndBand title="Quelle question vous suit depuis longtemps&nbsp;?" act={["La poser", "#haut"]} second={["Voir comment il répond", "#demo"]} />
        </main>
        <FootLine name="Affluent" mark={mark} links={[["Chercher", "#demo"], ["De la source au texte", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Affluent, ses clients et son prix sont imaginaires, et les trois réponses sont écrites d’avance. Ce qu’elles disent des rivières est vrai&nbsp;; les noms des sources sont des exemples." />
      </div>
    </div>
  );
}
