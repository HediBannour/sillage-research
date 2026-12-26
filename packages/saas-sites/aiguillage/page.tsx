"use client";

import { useRef, useState } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#0c1a36",
  card: "#14274d",
  ink: "#eef3ff",
  soft: "#aab9da",
  line: "#2d4474",
  tint: "#ffb02e",
  onTint: "#241400",
  display: "'Saira Variable', Saira, sans-serif",
  text: "'Saira Variable', Saira, sans-serif",
  dark: true,
  round: 6,
  press: 4,
  weight: 560,
  track: -0.025,
  size: 3.25,
};

type Point = readonly [number, number];
/** Une voie : tout droit, une courbe à l'aiguille, puis tout droit encore. `t` va de 0 à 1. */
const railAt = (t: number, from: number, to: number, turn: number): Point => {
  const s = Math.min(1, Math.max(0, (t - turn) / 0.26));
  return [t, from + (to - from) * s * s * (3 - 2 * s)];
};
const LANES = [0.14, 0.3, 0.46, 0.62, 0.78, 0.92];

/** Chaque voie a son allure, en largeurs d'écran par seconde. */
const paceOf = (lane: number) => 0.16 + (lane % 3) * 0.05;

/** Le triage de nuit. Chaque requête est un train ; l'aiguille l'envoie vers le service qui l'attend. */
function Yard() {
  const host = useRef<HTMLDivElement>(null);
  const trains = useRef<{ lane: number; t: number; pace: number; long: number; warm: boolean }[]>([]);
  const wait = useRef(0);
  useDrawing(host, (c, { width: w, height: h, dpr, time, delta, still }) => {
    const root = 0.52;
    const turn = (lane: number) => 0.2 + (lane % 3) * 0.09;
    const point = (lane: number, t: number): Point => {
      const [x, y] = railAt(t, root, LANES[lane] ?? 0.5, turn(lane));
      return [x * w, y * h];
    };
    const trace = (lane: number, from: number, to: number, side = 0) => {
      c.beginPath();
      const parts = Math.ceil((to - from) * 110) + 2;
      for (let i = 0; i <= parts; i++) {
        const [x, y] = point(lane, from + ((to - from) * i) / parts);
        c.lineTo(x, y + side);
      }
      c.stroke();
    };
    const gauge = 4.2 * dpr;
    // Le ballast et ses traverses, puis les deux files de rail.
    c.lineWidth = 1.4 * dpr;
    c.strokeStyle = "#2b4785";
    LANES.forEach((_, lane) => {
      for (let i = 0; i < 150; i++) {
        const [x, y] = point(lane, i / 150);
        c.beginPath();
        c.moveTo(x, y - gauge * 1.7);
        c.lineTo(x, y + gauge * 1.7);
        c.stroke();
      }
    });
    c.strokeStyle = "#7f9ddb";
    LANES.forEach((_, lane) => [-gauge, gauge].forEach((side) => trace(lane, 0, 1, side)));
    // La gare travaille déjà quand on arrive : un train sur chaque voie. Puis un départ toutes les demi-secondes, jamais deux de suite sur la même.
    if (trains.current.length === 0) trains.current = LANES.map((_, lane) => ({ lane, t: 0.4 + ((lane * 0.37) % 0.5), pace: still ? 0 : paceOf(lane), long: 0.13, warm: lane % 2 === 0 }));
    wait.current -= delta;
    if (!still && wait.current <= 0) {
      const last = trains.current.at(-1)?.lane ?? 0;
      const lane = (last + 1 + Math.floor(((Math.sin(time * 91.7) + 1) / 2) * 4.99)) % LANES.length;
      trains.current.push({ lane, t: -0.12, pace: paceOf(lane), long: 0.07 + (lane % 2) * 0.06, warm: lane % 2 === 0 });
      wait.current = 0.42;
    }
    trains.current = trains.current.filter((train) => train.t - train.long < 1.05);
    for (const train of trains.current) {
      train.t += train.pace * delta;
      const color = train.warm ? "255 176 46" : "150 205 255";
      c.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = `rgb(${color} / ${0.95 - i * 0.1})`;
        c.lineWidth = (7.5 - i * 0.35) * dpr;
        trace(train.lane, train.t - (train.long * (i + 0.85)) / 9, train.t - (train.long * i) / 9);
      }
      // Le phare éclaire la voie devant lui.
      const [x, y] = point(train.lane, train.t);
      const [px, py] = point(train.lane, train.t - 0.01);
      const head = Math.atan2(y - py, x - px);
      const far = 150 * dpr;
      const beam = c.createRadialGradient(x, y, 0, x, y, far);
      beam.addColorStop(0, `rgb(${color} / 0.8)`);
      beam.addColorStop(1, `rgb(${color} / 0)`);
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, far, head - 0.24, head + 0.24);
      c.fill();
    }
    // Un signal à chaque aiguille : ambre quand un train arrive, vert sinon.
    LANES.forEach((_, lane) => {
      const [x, y] = point(lane, turn(lane) + 0.02);
      const near = trains.current.some((train) => train.lane === lane && Math.abs(train.t - turn(lane)) < 0.09);
      c.fillStyle = near ? "#ffb02e" : "#3ddc97";
      c.beginPath();
      c.arc(x, y - gauge * (4 + (lane % 2) * 2), 3.4 * dpr, 0, Math.PI * 2);
      c.fill();
    });
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

const SITES = [
  { key: "site", name: "Site", kind: "Pages et formulaires", x: 14, y: 30 },
  { key: "file", name: "File d’attente", kind: "Ce qui peut attendre", x: 50, y: 16 },
  { key: "base", name: "Base", kind: "Postgres", x: 84, y: 40 },
  { key: "sorter", name: "Trieur", kind: "Photos et courriels", x: 34, y: 78 },
  { key: "cache", name: "Cache", kind: "Ce qui se relit souvent", x: 72, y: 82 },
] as const;
type Site = (typeof SITES)[number]["key"];
const place = (key: Site) => SITES.find((one) => one.key === key) ?? SITES[0];
/** De l'un à l'autre, une voie qui part à l'horizontale, comme sur un plan de gare. */
const way = (a: Site, b: Site) => {
  const [p, q] = [place(a), place(b)].sort((m, n) => m.x - n.x) as [(typeof SITES)[number], (typeof SITES)[number]];
  const mid = (p.x + q.x) / 2;
  return `M${p.x} ${p.y}C${mid} ${p.y} ${mid} ${q.y} ${q.x} ${q.y}`;
};

/** On touche un service, puis un autre : la voie se pose et les trains partent. */
function Plan() {
  const host = useRef<HTMLDivElement>(null);
  const [ways, setWays] = useState<(readonly [Site, Site])[]>([["site", "base"]]);
  const [from, setFrom] = useState<Site | null>(null);
  const same = ([a, b]: readonly [Site, Site], c: Site, d: Site) => (a === c && b === d) || (a === d && b === c);
  const touch = (key: Site) => {
    if (from === null) return setFrom(key);
    setFrom(null);
    if (from === key) return;
    setWays((all) => (all.some((one) => same(one, from, key)) ? all.filter((one) => !same(one, from, key)) : [...all, [from, key]]));
  };
  const lay = (a: Site, b: Site) => setWays((all) => (all.some((one) => same(one, a, b)) ? all : [...all, [a, b]]));
  useTour(host, [
    [900, () => setFrom("site")],
    [650, () => (setFrom(null), lay("site", "file"))],
    [800, () => lay("file", "sorter")],
    [700, () => lay("sorter", "cache")],
    [600, () => lay("cache", "base")],
  ]);
  return (
    <div ref={host} className="mt-12 grid gap-4 lg:grid-cols-[1fr_19rem]">
      <div className="relative h-[27rem] overflow-hidden rounded-(--round) border border-(--line) bg-[#0a152d]">
        <style href="aiguillage" precedence="low">{"@keyframes aiguillage-roule{to{stroke-dashoffset:-34}}"}</style>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full fill-none">
          {ways.map(([a, b]) => (
            <g key={`${a}-${b}`} className="transition-opacity duration-500 starting:opacity-0">
              <path d={way(a, b)} stroke="#5b76ad" strokeWidth="7" vectorEffect="non-scaling-stroke" />
              <path d={way(a, b)} stroke="#0a152d" strokeWidth="4" vectorEffect="non-scaling-stroke" />
              <path d={way(a, b)} stroke="#ffb02e" strokeWidth="3" strokeLinecap="round" pathLength="100" strokeDasharray="7 27" vectorEffect="non-scaling-stroke" className="animate-[aiguillage-roule_1.6s_linear_infinite] motion-reduce:animate-none" />
            </g>
          ))}
        </svg>
        {SITES.map(({ key, name, kind, x, y }) => (
          <button key={key} type="button" aria-pressed={from === key} onClick={() => touch(key)} style={{ insetInlineStart: `${x}%`, top: `${y}%` }} className={join(RING, "absolute min-h-12 -translate-1/2 cursor-pointer rounded-(--press) border-2 bg-(--card) px-3 py-1.5 text-center leading-tight whitespace-nowrap transition-colors duration-150 max-sm:text-[0.875rem] sm:px-4 rtl:translate-x-1/2", from === key ? "border-(--tint)" : "border-(--line) hover:border-(--ink)")}>
            <span className="block font-semibold">{name}</span>
            <span className="block text-[0.875rem] text-(--soft) max-sm:hidden">{kind}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col rounded-(--round) border border-(--line) bg-(--card) p-5">
        <p className="font-semibold" aria-live="polite">{from ? `Vers quel service part ${place(from).name}\u00a0?` : "Touchez deux services pour poser une voie"}</p>
        <ul className="mt-4 grid gap-2 text-[0.9375rem]">
          {ways.map(([a, b]) => <li key={`${a}-${b}`} className="flex justify-between gap-3 border-b border-(--line) pb-2"><span>{place(a).name} et {place(b).name}</span><span className="text-(--soft)">privée</span></li>)}
        </ul>
        <Act kind="line" className="mt-auto" onClick={() => (setFrom(null), setWays([]))}>Tout déposer</Act>
      </div>
    </div>
  );
}

const euros = (sum: number) => `${sum.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`;
const Lines = ({ rows }: { rows: readonly (readonly [string, string, boolean?])[] }) => (
  <ul className="grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
    {rows.map(([what, much, warm]) => <li key={what} className="flex items-center justify-between gap-4 bg-(--card) px-5 py-4 text-[1.125rem]"><span>{what}</span><span className={join("tabular-nums", warm ? "text-(--tint)" : "text-(--soft)")}>{much}</span></li>)}
  </ul>
);

export function AiguillagePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Aiguillage" mark={<svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--tint) stroke-[2.5]"><path d="M3 17h7c5 0 4-10 11-10M10 17h11" /></svg>} links={[["Le plan", "#demo"], ["Ce qui roule", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Poser un service", "#debut"]} />
      <main>
        <section data-part="hero" className="relative flex min-h-svh flex-col justify-end overflow-hidden px-5 pt-28 pb-10 sm:px-8 lg:px-12">
          <Yard />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,#0c1a36_16%,rgb(12_26_54/0.6)_44%,transparent_62%)]" />
          <div className="relative mx-auto grid w-full max-w-(--wide) items-end gap-8 lg:grid-cols-[1.7fr_1fr]">
            <h1 className="text-[clamp(3rem,9vw,7.5rem)] leading-[0.92] font-(--title-weight) tracking-[-0.045em]">Tout part, tout arrive</h1>
            <div>
              <Lead>Vos services, vos bases et vos files d’attente sur un même plan. Aiguillage pose les voies entre eux et surveille le trafic.</Lead>
              <p className="mt-6 flex flex-wrap gap-3"><Go href="#debut">Poser un service</Go><Go kind="line" href="#demo">Voir le plan</Go></p>
            </div>
          </div>
        </section>
        <Part name="demo" id="demo">
          <Title>Le réseau se pose en deux touches</Title>
          <Lead className="mt-5">Chaque voie est privée et chiffrée. Pas d’adresse à recopier, pas de port à ouvrir. Touchez les mêmes services une seconde fois pour la retirer.</Lead>
          <Plan />
        </Part>
        <Tabs
          tone="card"
          title="Le chef de gare ne dort pas"
          items={[
            { title: "Mise en service", text: "Un dépôt, une image ou un simple fichier\u00a0: Aiguillage reconnaît ce que vous apportez et le lance.", figure: <Lines rows={[["Code reçu", "0\u00a0s"], ["Image construite", "31\u00a0s"], ["Essai de démarrage", "34\u00a0s"], ["En service", "36\u00a0s", true]]} /> },
            { title: "Heures de pointe", text: "Des wagons s’ajoutent quand le trafic monte, et se détellent la nuit. Vous fixez le plafond.", figure: <Lines rows={[["6\u00a0h", "1 wagon"], ["9\u00a0h", "3 wagons"], ["18\u00a0h\u00a030", "8 wagons", true], ["23\u00a0h", "1 wagon"]]} /> },
            { title: "Incident", text: "Un service qui tombe est relancé, puis remis dans sa dernière version sûre s’il retombe.", figure: <Lines rows={[["Trieur ne répond plus", "3\u00a0h\u00a012"], ["Relancé une première fois", "3\u00a0h\u00a012"], ["Retour à la version de lundi", "3\u00a0h\u00a014", true], ["Le trafic reprend", "3\u00a0h\u00a015"]]} /> },
          ]}
        />
        <ProofStories
          title="Trois réseaux, trois tracés"
          stories={[
            { who: "Radio Phare", before: "Six machines louées à l’année, dont quatre pour les soirs de grande audience.", after: "Une seule en journée, et le renfort arrive avec les auditeurs." },
            { who: "Maison Ferrand", before: "La base était ouverte sur internet, protégée par un mot de passe partagé.", after: "Elle n’a plus d’adresse publique. Seul le site y accède." },
            { who: "Coop des Halles", before: "Une panne le samedi attendait le lundi.", after: "La version précédente revient avant que quelqu’un ne s’en aperçoive." },
          ]}
          note="Histoires d’exemple&nbsp;: ces entreprises sont imaginaires."
        />
        <PlanMeter
          tone="card"
          title="Au kilomètre parcouru"
          lead="Un service à l’arrêt ne coûte rien. On compte ce qui roule, à la minute."
          dial={{ label: "Heures de marche par mois", min: 0, max: 2000, step: 20, from: 720, show: (n) => `${n.toLocaleString("fr-FR")}\u00a0h` }}
          price={(n) => euros(Math.max(0, n * 0.021 - 5))}
          lines={(n) => [["Marche", euros(n * 0.021)], ["Offert chaque mois", "5\u00a0€"], ["Voies entre services", "0\u00a0€"], ["Vos collègues", "0\u00a0€"]]}
          act="Poser un service"
          note="Par mois, pour une machine d’un cœur et deux gigaoctets. 720 heures, c’est un mois sans arrêt."
        />
        <FaqLines
          title="Au guichet"
          items={[
            ["Puis-je amener ma propre base\u00a0?", "Oui. Elle apparaît sur le plan comme un service, avec un trait qui sort du cadre."],
            ["Où roulent mes services\u00a0?", "Dans la ville que vous choisissez. Un service et sa base partent toujours du même endroit."],
            ["Comment revenir en arrière\u00a0?", "Chaque mise en service garde la précédente à quai. Un bouton échange les deux."],
            ["Et si j’oublie un essai allumé\u00a0?", "Aiguillage vous écrit au bout de trois jours sans visite, et l’arrête au dixième si vous l’avez demandé."],
          ]}
        />
        <EndBand title="Le premier service part à vide, et c’est offert" lead="Cinq euros de marche chaque mois, sans carte bancaire." act={["Poser un service", "#haut"]} second={["Revoir les tarifs", "#tarifs"]} />
      </main>
      <FootGiant name="Aiguillage" links={[["Le plan", "#demo"], ["Ce qui roule", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Aiguillage, ses clients, ses durées et ses tarifs sont imaginaires." />
    </div>
  );
}
