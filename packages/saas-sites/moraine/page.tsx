"use client";

import { useRef, useState } from "react";
import { EndQuiet, FootLine } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { dressed, join, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Dial, Go, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f2f2f0",
  ink: "#141414",
  soft: "#55534e",
  line: "#d3d1cb",
  tint: "#b8410b",
  onTint: "#ffffff",
  display: "'Chivo Mono Variable', 'Chivo Mono', monospace",
  text: "'Newsreader Variable', Newsreader, serif",
  round: 0,
  press: 0,
  weight: 460,
  track: -0.055,
  lead: 1.12,
  size: 2.75,
  wide: 72,
};
const MONO = "font-['Chivo_Mono_Variable','Chivo_Mono',monospace]";

/** Un nombre au hasard, toujours le même pour la même graine : les pierres gardent leur forme. */
const chance = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const STONES = 230;
/** La pierre que l'on suit des yeux. */
const KEPT = 207;

/** Les lignes d'une table sont des pierres. Chaque morceau en garde sa part ; changer leur nombre les fait rouler d'un tas à l'autre. */
function Moraine({ shards, className }: { shards: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const stones = useRef<{ x: number; y: number }[] | null>(null);
  useDrawing(host, (c, { width: w, height: h, dpr, delta, still }) => {
    const slot = w / shards;
    const count = Array.from({ length: shards }, () => 0);
    const home = Array.from({ length: STONES }, (_, i) => {
      const shard = Math.floor(chance(i + 1) * shards * 0.999);
      count[shard] = (count[shard] ?? 0) + 1;
      return shard;
    });
    // Un éboulis : chaque rang porte moins de pierres que celui d'en dessous. Plus il y a de tas, plus ils se dressent.
    const lean = 1 + 1.5 / shards ** 2;
    const bases = count.map((n) => Math.max(1, Math.ceil(Math.sqrt(2 * lean * n))));
    const size = Math.min((slot * 0.94) / Math.max(...bases), (h * 0.94) / (Math.max(...bases) / lean) / 0.8);
    const filled = count.map(() => ({ row: 0, at: 0 }));
    const goals = home.map((shard, i) => {
      const base = bases[shard] ?? 1;
      const heap = filled[shard] ?? { row: 0, at: 0 };
      const long = Math.max(1, Math.round(base - heap.row * lean));
      const goal = { x: shard * slot + slot / 2 + (heap.at - (long - 1) / 2 + (chance(i + 40) - 0.5) * 0.5) * size, y: h - size * (0.5 + heap.row * 0.8 + (chance(i + 60) - 0.5) * 0.16) };
      if (++heap.at >= long) [heap.row, heap.at] = [heap.row + 1, 0];
      return goal;
    });
    if (!stones.current || still) stones.current = goals.map((goal) => ({ ...goal }));
    let moving = false;
    const all = stones.current;
    goals.forEach((goal, i) => {
      const stone = all[i];
      if (!stone) return;
      const pull = 1 - Math.exp(-delta * (3 + chance(i) * 5));
      const gone = goal.x - stone.x;
      stone.x += gone * pull;
      stone.y += (goal.y - Math.min(goal.y * 0.85, Math.abs(gone) * 0.55) - stone.y) * pull * 1.2;
      if (Math.abs(gone) > 0.4 || Math.abs(goal.y - stone.y) > 0.4) moving = true;
      const r = size * (0.5 + chance(i + 9) * 0.2);
      const corner = (k: number, part: number) => {
        const angle = ((k % 8) / 8) * Math.PI * 2 + chance(i + 3) * 6 + gone * 0.01;
        const far = r * (0.78 + chance(i * 8 + (k % 8)) * 0.3) * part;
        return [stone.x + Math.cos(angle) * far, stone.y + Math.sin(angle) * far * 0.84] as const;
      };
      const gray = 46 + Math.floor(chance(i + 77) * 120);
      const [red, green, blue] = i === KEPT ? [184, 65, 11] : [gray, gray, gray - 5];
      // La pierre, puis ses deux faces éclairées : la lumière vient d'en haut.
      c.fillStyle = `rgb(${red} ${green} ${blue})`;
      c.beginPath();
      for (let k = 0; k < 8; k++) c.lineTo(...corner(k, 1));
      c.closePath();
      c.fill();
      for (let k = 0; k < 8; k++) {
        const [ax, ay] = corner(k, 1);
        const [bx, by] = corner(k + 1, 1);
        const up = stone.y - (ay + by) / 2;
        if (up < r * 0.2) continue;
        const lift = Math.round((up / r) * 62);
        c.fillStyle = `rgb(${red + lift} ${green + lift} ${blue + lift})`;
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.lineTo(stone.x + r * 0.1, stone.y - r * 0.12);
        c.closePath();
        c.fill();
      }
    });
    c.strokeStyle = "#141414";
    c.lineWidth = dpr;
    for (let i = 0; i < shards; i++) {
      c.beginPath();
      c.moveTo(i * slot + slot * 0.05, h - dpr);
      c.lineTo((i + 1) * slot - slot * 0.05, h - dpr);
      c.stroke();
    }
    return moving;
  });
  return <div ref={host} aria-hidden className={join("relative", className)} />;
}

const thousands = (n: number) => Math.round(n).toLocaleString("fr-FR");
function Split() {
  const host = useRef<HTMLDivElement>(null);
  const [shards, setShards] = useState(1);
  const rows = 240;
  useTour(host, [
    [1000, () => setShards(4)],
    [1500, () => setShards(8)],
    [1500, () => setShards(3)],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo">
      <Moraine shards={shards} className="h-[clamp(8.5rem,30vw,21.25rem)] w-full" />
      <div className={join(MONO, "mt-6 grid gap-x-12 gap-y-6 text-[0.9375rem] md:grid-cols-[1.2fr_1fr]")}>
        <Dial label="Morceaux" shown={String(shards)} value={shards} min={1} max={12} onChange={setShards} />
        <dl className="grid grid-cols-2 gap-x-8">
          <div className="border-t border-(--ink) pt-2"><dt className="text-(--soft)">Lignes par morceau</dt><dd className="text-[1.25rem]">{thousands(rows / shards)} M</dd></div>
          <div className="border-t border-(--ink) pt-2"><dt className="text-(--soft)">Index à parcourir</dt><dd className="text-[1.25rem]">{thousands((rows / shards) * 0.031 * 10) }&nbsp;Go</dd></div>
        </dl>
      </div>
    </div>
  );
}

/** Une marge à gauche, où la note se lit à côté de la phrase qu'elle précise. */
const Note = ({ title, children, side }: { title: string; children: string; side: string }) => (
  <div className="grid gap-x-12 gap-y-3 border-t border-(--line) py-9 lg:grid-cols-[1fr_2.2fr_1.1fr]">
    <h3 className={join(MONO, "text-[1.0625rem] leading-snug")}>{title}</h3>
    <p className="text-[1.3125rem] leading-[1.55]">{children}</p>
    <p className="text-[1.0625rem] leading-relaxed text-(--soft)">{side}</p>
  </div>
);

export function MorainePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Moraine" links={[["Le principe", "#demo"], ["Les détails", "#fonctions"], ["Les tarifs", "#tarifs"]]} notes={["Découper une table", "Copies, schémas, pannes", "À la machine, au mois"]} act={["Nous écrire", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-(--air) sm:px-8 sm:pt-14 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <h1 className={join(MONO, "max-w-[17em] text-[clamp(2rem,4.7vw,4rem)] leading-[1.06] font-(--title-weight) tracking-[-0.065em]")}>Une base qui ne tient plus sur une machine tient sur plusieurs</h1>
            <div className="mt-8 grid gap-x-12 gap-y-5 text-[1.3125rem] leading-[1.55] sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_1fr]">
              <p>Une table de deux cent quarante millions de lignes finit par gêner tout le monde. Les index débordent de la mémoire, les sauvegardes durent la nuit, et la plus grosse machine du catalogue ne suffit plus.</p>
              <p>Moraine la partage en morceaux, posés sur des machines ordinaires. Votre application ne voit toujours qu’une seule base&nbsp;: même adresse, mêmes requêtes, mêmes transactions.</p>
              <div className="grid content-between gap-5 sm:max-lg:col-span-2">
                <p className="text-[1.0625rem] leading-relaxed text-(--soft)">La pierre orange du dessin est une ligne. Suivez-la quand vous changez le nombre de morceaux.</p>
                <p className={join(MONO, "text-[0.9375rem]")}><Go kind="bare" href="#debut" className="text-[1rem]!">Parler à un ingénieur</Go></p>
              </div>
            </div>
            <div className="mt-8"><Split /></div>
          </div>
        </section>
        <Part name="features" id="fonctions">
          <Title className={MONO}>Ce qui casse d’habitude, et comment on l’évite</Title>
          <div className="mt-10">
            <Note title="Choisir la clé" side="Le numéro du client fait souvent une bonne clé&nbsp;: tout ce qui le concerne reste sur la même machine.">Tout dépend de la colonne qui décide où va chaque ligne. Moraine lit une semaine de vos requêtes, propose une clé et montre celles qui devraient traverser plusieurs morceaux.</Note>
            <Note title="Changer le schéma en plein jour" side="Le bouton «&nbsp;annuler&nbsp;» reste valable trente minutes après l’échange, sans perte d’écriture.">Une colonne s’ajoute sur une copie de la table, qui rattrape les écritures, puis prend la place de l’ancienne en une fraction de seconde. Personne n’attend.</Note>
            <Note title="Perdre une machine" side="Nous coupons nous-mêmes une machine par semaine, à une heure tirée au sort.">Chaque morceau vit en trois exemplaires, dans trois bâtiments. Quand l’un tombe, un autre répond à sa place. Les connexions ouvertes ne sont pas coupées, elles patientent.</Note>
            <Note title="Voir ce qui coûte" side="Le classement se fait au temps passé, pas au nombre d’appels.">Chaque requête a sa fiche&nbsp;: combien de fois, combien de lignes lues pour une rendue, et l’index qui manque.</Note>
          </div>
        </Part>
        <ProofVoice tone="ink" voice={{ text: "Nous avions prévu dix-huit mois pour découper la base. Nous avons passé trois semaines à choisir la bonne colonne, et une nuit à regarder les pierres rouler.", who: "Sirine Baudry", role: "responsable des données chez Fret Lointain" }} note="Citation d’exemple&nbsp;: cette personne et cette entreprise sont imaginaires." />
        <PlanTable
          title="Des machines, un prix, rien d’autre"
          heads={[{ name: "Une pierre", price: "39\u00a0€" }, { name: "Un muret", price: "420\u00a0€" }, { name: "Un versant", price: "Sur devis" }]}
          rows={[
            { label: "Morceaux", cells: ["1", "2 à 8", "Autant qu’il faut"] },
            { label: "Exemplaires de chacun", cells: ["3", "3", "3, dans deux régions"] },
            { label: "Mémoire par machine", cells: ["2\u00a0Go", "16\u00a0Go", "Jusqu’à 512\u00a0Go"] },
            { label: "Changement de schéma sans arrêt", cells: [true, true, true] },
            { label: "Un ingénieur au téléphone", cells: [false, "Aux heures ouvrées", "À toute heure"] },
          ]}
          act="Ouvrir une base"
          note="Prix par mois. Le trafic entre morceaux n’est pas facturé."
        />
        <FaqSplit
          tone="card"
          title="Objections"
          items={[
            ["Ma base ne fait que 30\u00a0Go. Suis-je concerné\u00a0?", "Non, et sans doute pas avant longtemps. Une seule pierre vous suffira. Revenez quand vos sauvegardes débordent sur la matinée."],
            ["Une jointure entre deux morceaux, est-ce lent\u00a0?", "Plus lent qu’ailleurs, oui. D’où l’importance de la clé\u00a0: bien choisie, moins d’une requête sur cent traverse."],
            ["Quel moteur est dessous\u00a0?", "Postgres, sans modification. Vous pouvez y brancher vos outils habituels et repartir avec une sauvegarde ordinaire."],
          ]}
        />
        <EndQuiet title="Envoyez-nous la taille de votre plus grosse table" act={["donnees@moraine.example", "mailto:donnees@moraine.example"]} />
      </main>
      <FootLine name="Moraine" links={[["Le principe", "#demo"], ["Les détails", "#fonctions"], ["Les tarifs", "#tarifs"]]} note="Page de démonstration. Moraine, ses clients, ses tarifs et ses mesures sont imaginaires. Les pierres, elles, sont réparties pour de vrai par une fonction de hachage." />
    </div>
  );
}
