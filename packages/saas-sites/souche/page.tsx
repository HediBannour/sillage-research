"use client";

import { useRef, useState } from "react";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#eaf1ea",
  card: "#f8fbf7",
  ink: "#14283a",
  soft: "#495c66",
  line: "#c0d1c6",
  tint: "#125a66",
  onTint: "#ffffff",
  display: "'Libre Caslon Condensed Variable', 'Libre Caslon Condensed', 'Times New Roman', serif",
  text: "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible Next', sans-serif",
  round: 4,
  press: 3,
  weight: 500,
  track: -0.03,
  lead: 1.1,
  size: 4.25,
};

// --- Le registre -------------------------------------------------------------
/** Un million de parts avant le tour. Les nouvelles vont à l'investisseur, et à la réserve de l'équipe. */
const HOLDERS = [
  { name: "Nadia Ferrand", short: "Nadia", had: 450_000, ink: "#125a66", lobes: 7 },
  { name: "Tomas Reyer", short: "Tomas", had: 350_000, ink: "#14283a", lobes: 5 },
  { name: "Réserve de l’équipe", short: "Équipe", had: 100_000, ink: "#3f7d4f", lobes: 3 },
  { name: "Les proches", short: "Proches", had: 100_000, ink: "#93621a", lobes: 3 },
  { name: "Nouvel investisseur", short: "Investisseur", had: 0, ink: "#b8375f", lobes: 4 },
] as const;
const OLD = 1_000_000;
const RESERVE = 100_000;
interface Round {
  /** La somme levée, la valeur de la société avant elle, et la part de l'équipe après, de 0 à 1. */
  raise: number;
  worth: number;
  pool: number;
}
/** Les parts de chacun après le tour. `late` : la réserve s'agrandit après l'investisseur, et tout le monde la paie. */
function issue({ raise, worth, pool }: Round, late = false): readonly number[] {
  const others = OLD - RESERVE;
  const stake = raise / (worth + raise);
  const fresh = late ? (OLD * raise) / worth : 0;
  const total = late ? Math.max((others + fresh) / (1 - pool), OLD + fresh) : Math.max(others / (1 - pool - stake), OLD / (1 - stake));
  const theirs = late ? fresh : total * stake;
  return [450_000, 350_000, total - others - theirs, 100_000, theirs];
}
const sum = (parts: readonly number[]) => parts.reduce((all, one) => all + one, 0);
const whole = (value: number) => Math.round(value).toLocaleString("fr-FR");
const euros = (value: number, digits = 0) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}\u00a0€`;
const points = (part: number) => (part * 100).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = (part: number) => `${points(part)}\u00a0%`;

// --- La gravure --------------------------------------------------------------
/** Le fond de sûreté : huit houles décalées d'un huitième de tour, qui se raccordent de tous les côtés. */
const WAVES = Array.from({ length: 10 }, (_, i) => Array.from({ length: 25 }, (_, x) => `${x ? "L" : "M"}${x * 8} ${((i - 1) * 9 + 7 * Math.sin(((x / 24) * 2 + (i - 1) / 4) * Math.PI)).toFixed(1)}`).join("")).join("");
const Paper = () => (
  <svg aria-hidden className="absolute inset-0 -z-10 size-full"><pattern id="souche-fond" width="192" height="72" patternUnits="userSpaceOnUse"><path d={WAVES} fill="none" className="stroke-(--line)" strokeWidth=".8" /></pattern><rect width="100%" height="100%" fill="url(#souche-fond)" /></svg>
);
/** Une tresse : des sinusoïdes décalées, pincées aux deux bouts. Une par titulaire. */
const pinch = (u: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.42;
const braid = (from: number, to: number, lobes: number) =>
  Array.from({ length: 12 }, (_, k) => Array.from({ length: 57 }, (_, i) => `${i ? "L" : "M"}${(from + ((to - from) * i) / 56).toFixed(1)} ${(50 + 44 * pinch(i / 56) * Math.sin(2 * Math.PI * ((lobes * i) / 56 + k / 12))).toFixed(1)}`).join("")).join("");

function Rosette({ parts, lit }: { parts: readonly number[]; lit: number | null }) {
  const host = useRef<HTMLDivElement>(null);
  useDrawing(host, (c, { width, height, dpr, time, still }) => {
    const [R, total] = [Math.min(width, height) / 2 - 2 * dpr, sum(parts)];
    const slow = still ? 0 : time * 0.05;
    c.translate(width / 2, height / 2);
    // Petite, la gravure prend moins de fils, et plus fins : sinon elle se bouche.
    const fine = Math.min(1, Math.max(0.55, R / (300 * dpr)));
    c.lineWidth = 0.95 * dpr * fine;
    c.lineJoin = "round";
    const curve = (from: number, to: number, points: number, radius: (u: number) => number) => {
      c.beginPath();
      for (let i = 0; i <= points; i++) {
        const [u, a] = [i / points, from + ((to - from) * i) / points - Math.PI / 2];
        c.lineTo(Math.cos(a) * radius(u), Math.sin(a) * radius(u));
      }
      c.stroke();
    };
    // Une dentelle dehors, une dedans : deux chaînes de petites boucles.
    c.strokeStyle = "#125a66";
    for (const [at, high, loops] of [[0.972, 0.026, 96], [0.5, 0.016, 60]] as const) for (const turn of [0, 0.5, 0.25, 0.75]) curve(0, Math.PI * 2, loops * 9, (u) => R * (at + high * Math.sin(2 * Math.PI * (loops * u + turn))));
    // Chaque nom se place au milieu de sa part. Deux voisins trop serrés s'écartent le long de l'anneau.
    let end = 0;
    const names = HOLDERS.map((_, h) => {
      const part = (parts[h] ?? 0) / total;
      end += part;
      return { part, angle: (end - part / 2) * Math.PI * 2 };
    });
    const seated = names.filter(({ part }) => part > 0.035);
    for (let pass = 0; pass < 12; pass++) {
      seated.forEach((name, i) => {
        const next = seated[(i + 1) % seated.length] ?? name;
        const tight = 0.73 - ((next.angle - name.angle + Math.PI * 2) % (Math.PI * 2));
        if (next === name || tight <= 0) return;
        name.angle -= tight / 2;
        next.angle += tight / 2;
      });
    }
    let from = 0;
    HOLDERS.forEach(({ ink, lobes, short }, h) => {
      const { part, angle } = names[h] ?? { part: 0, angle: 0 };
      const to = from + part * Math.PI * 2;
      c.globalAlpha = lit === null || lit === h ? 1 : 0.16;
      c.strokeStyle = ink;
      const points = Math.max(24, Math.round(part * 620));
      // Deux tresses croisées, de pas différents : leur moiré fait la gravure.
      const [first, second] = [Math.round(20 * fine), Math.round(14 * fine)];
      for (let k = 0; k < first; k++) curve(from, to, points, (u) => R * (0.73 + 0.195 * pinch(u) * Math.sin(2 * Math.PI * (lobes * u + k / first + slow))));
      for (let k = 0; k < second; k++) curve(from, to, points, (u) => R * (0.73 + 0.165 * pinch(u) * Math.sin(2 * Math.PI * (lobes * 1.62 * u - k / second - slow * 1.4)) * Math.cos(Math.PI * (lobes * u * 0.5))));
      if (part > 0.035) {
        c.fillStyle = ink;
        c.textAlign = "center";
        // Petite, la rosace resserre ses noms : ils ne touchent pas la dentelle.
        const far = R * (R < 230 * dpr ? 0.32 : 0.37);
        const [x, y] = [Math.sin(angle) * far, -Math.cos(angle) * far];
        const size = Math.max(R * 0.048, 11.5 * dpr);
        const step = Math.max(R * 0.06, size) / 2;
        c.font = `700 ${R * 0.088}px 'Libre Caslon Condensed Variable', serif`;
        c.fillText(percent(part), x, y + R * 0.045 - step);
        c.font = `500 ${size}px 'Atkinson Hyperlegible Next Variable', sans-serif`;
        c.fillText(short, x, y + R * 0.045 + step);
      }
      from = to;
    });
    c.globalAlpha = 1;
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

function Register() {
  const host = useRef<HTMLElement>(null);
  const [raise, setRaise] = useState(1_500_000);
  const [worth, setWorth] = useState(6_000_000);
  const [pool, setPool] = useState(12);
  const [lit, setLit] = useState<number | null>(null);
  const after = issue({ raise, worth, pool: pool / 100 }).map(Math.round);
  const total = sum(after);
  const shown = issue({ raise: useGlide(raise, 900), worth: useGlide(worth, 900), pool: useGlide(pool, 900) / 100 });
  const [nadia = 0, , team = 0, , theirs = 0] = after;
  const value = (next: number) => {
    setWorth(next);
    setRaise(Math.min(raise, next));
  };
  useTour(host, [[2200, () => setRaise(3_000_000)], [2400, () => value(12_000_000)], [2400, () => setPool(18)], [2600, () => { setRaise(1_500_000); setWorth(6_000_000); setPool(12); }]], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden px-5 sm:px-8 lg:px-12">
      <Paper />
      <div id="demo" data-part="demo" className="relative mx-auto grid max-w-(--wide) grid-cols-[minmax(0,1fr)] gap-x-12 pt-8 pb-16 lg:grid-cols-[1fr_1fr] lg:grid-rows-[auto_1fr_auto] lg:pt-13">
        <h1 className="relative z-10 font-(family-name:--display) text-[clamp(3.25rem,20vw,7rem)] leading-[0.88] font-medium tracking-[-0.055em] whitespace-nowrap lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:text-[clamp(7rem,11.6vw,11rem)] lg:leading-[0.94]">À qui est<br />l’entreprise&nbsp;?</h1>
        {/* La rosace déborde à droite, le titre s’arrête à son bord. */}
        <div className="relative mt-8 aspect-square w-full justify-self-center max-lg:max-w-[34rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-me-[min(9.8rem,8vw)] lg:-mt-6 lg:w-[min(38rem,42vw)] lg:justify-self-end">
          <Rosette parts={shown} lit={lit} />
          <p className="absolute inset-0 m-auto h-fit w-[30%] text-center leading-tight text-(--soft) max-sm:hidden lg:max-[1239px]:hidden">Elle vaut<br /><b className="font-(family-name:--display) text-[1.75rem] font-semibold text-(--ink) tabular-nums">{euros(worth + raise)}</b><br />après le tour</p>
        </div>
        <div className="mt-8 lg:col-start-1 lg:row-start-2 lg:mt-14">
          <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.5rem,2.1vw,1.875rem)] leading-[1.24]">Un investisseur apporte <b className="font-bold">{euros(raise)}</b> à une société estimée à <b className="font-bold">{euros(worth)}</b>&nbsp;: il entre à {percent(theirs / total)}. Nadia garde ses {whole(450_000)}&nbsp;parts, et passe de 45 à <b className="font-bold">{percent(nadia / total)}</b>.</p>
          <div className="mt-6 grid gap-x-10 gap-y-2 sm:grid-cols-2">
            <Dial label="Somme levée" shown={euros(raise)} value={raise} min={100_000} max={Math.min(5_000_000, worth)} step={100_000} onChange={setRaise} />
            <Dial label="Valeur avant le tour" shown={euros(worth)} value={worth} min={1_000_000} max={20_000_000} step={500_000} onChange={value} />
            <Dial label="Réserve de l’équipe, après" shown={`${pool}\u00a0%`} value={pool} min={10} max={20} onChange={setPool} />
            <p className="self-center"><Go href="#debut">Ouvrir un registre</Go></p>
          </div>
        </div>
        <table className="mt-10 w-full border-collapse bg-(--card)/70 tabular-nums lg:col-span-2 lg:col-start-1">
          <caption className="sr-only">Le registre des parts, avant et après le tour</caption>
          <thead><tr className="border-b-2 border-(--ink) text-[0.9375rem]">{["Titulaire", "Parts", "Avant", "Après"].map((head, i) => <th key={head} scope="col" className={join("px-1.5 py-3 font-semibold sm:px-4", i ? "text-end" : "text-start", i === 2 && "max-[22rem]:hidden")}>{head}</th>)}<th scope="col" className="px-4 text-end font-semibold max-md:hidden">Numéros des parts reçues</th></tr></thead>
          <tbody>
            {HOLDERS.map(({ name, had, ink, lobes }, h) => {
              const now = after[h] ?? 0;
              // Les parts se numérotent à la suite : la réserve d'abord, puis l'investisseur.
              const first = OLD + 1 + (h === 4 ? team - RESERVE : 0);
              return (
                <tr key={name} onPointerEnter={() => setLit(h)} onPointerLeave={() => setLit(null)} className="border-b border-(--line) text-[1.0625rem] sm:text-[1.125rem]">
                  <th scope="row" className="px-1.5 py-3 text-start font-semibold sm:px-4"><span className="flex items-center gap-4"><svg viewBox="0 0 160 100" aria-hidden className="h-7 w-11 shrink-0 max-sm:hidden"><path d={braid(0, 160, lobes / 2.5)} fill="none" stroke={ink} strokeWidth="2.2" /></svg>{name}</span></th>
                  <td className="px-1.5 py-3 text-end whitespace-nowrap sm:px-4">{whole(now)}</td>
                  <td className="px-1.5 py-3 text-end whitespace-nowrap text-(--soft) max-[22rem]:hidden sm:px-4">{had ? percent(had / OLD) : "0\u00a0%"}</td>
                  <td className="px-1.5 py-3 text-end font-bold whitespace-nowrap sm:px-4">{percent(now / total)}</td>
                  <td className="px-4 py-3 text-end text-[#b8375f] max-md:hidden">{now > had ? `${whole(first)} à ${whole(first + now - had - 1)}` : <span className="text-(--soft)">Aucune</span>}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot><tr className="text-[1.0625rem] sm:text-[1.125rem]"><th scope="row" className="px-1.5 py-3 text-start font-semibold sm:px-4">Total</th><td className="px-1.5 text-end font-bold whitespace-nowrap sm:px-4">{whole(total)}</td><td colSpan={3} className="px-1.5 text-end whitespace-nowrap text-(--soft) max-[22rem]:whitespace-normal max-sm:text-[0.9375rem] max-[22rem]:text-[0.8125rem] sm:px-4">à&nbsp;{euros(theirs ? raise / theirs : 0, 2)} la&nbsp;part</td></tr></tfoot>
        </table>
      </div>
    </section>
  );
}

/** La même phrase, une ligne plus haut ou plus bas dans le contrat : les deux partages sont calculés. */
function Clause() {
  const [pool, setPool] = useState(18);
  const [who, setWho] = useState<"0" | "1" | "4">("0");
  const round: Round = { raise: 1_500_000, worth: 6_000_000, pool: pool / 100 };
  const ways = [issue(round), issue(round, true)].map((parts) => parts.map((one) => one / sum(parts)));
  const [first = 0, second = 0] = ways.map((way) => way[Number(who)] ?? 0);
  const gap = second - first;
  return (
    <Part name="extra" id="clause" tone="card">
      <div className="grid gap-x-20 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>Qui paie la réserve&nbsp;? La phrase vaut de l’or</Title>
          <Lead className="mt-5">Garder des parts pour les futurs salariés, tout le monde est d’accord. Mais si le contrat les crée avant l’investisseur, seuls les anciens se serrent. Après lui, chacun fait un peu de place.</Lead>
        </div>
        <div className="grid content-end gap-4">
          <Dial label="Réserve de l’équipe" shown={`${pool}\u00a0%`} value={pool} min={10} max={20} onChange={setPool} />
          <Choice label="Regarder qui" options={[["0", "Nadia"], ["1", "Tomas"], ["4", "L’investisseur"]]} value={who} onChange={setWho} />
        </div>
      </div>
      {["Réserve créée avant l’investisseur", "Réserve créée après lui"].map((title, way) => {
        let from = 0;
        return (
          <figure key={title} className="mt-10">
            <figcaption className="flex items-end justify-between gap-x-6 text-[1.125rem] leading-snug"><span>{title}</span><b className="font-(family-name:--display) text-[1.75rem] leading-none font-semibold tabular-nums">{percent(ways[way]?.[Number(who)] ?? 0)}</b></figcaption>
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className="mt-3 h-20 w-full fill-none sm:h-24">
              {HOLDERS.map(({ name, ink, lobes }, h) => {
                const start = from;
                from += (ways[way]?.[h] ?? 0) * 1000;
                return <path key={name} d={braid(start, from, lobes / 2)} stroke={ink} vectorEffect="non-scaling-stroke" className="[stroke-width:0.7] transition-opacity duration-200 sm:[stroke-width:1.1]" opacity={String(h) === who ? 1 : 0.28} />;
              })}
            </svg>
          </figure>
        );
      })}
      <p aria-live="polite" className="mt-8 max-w-[34em] font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.2]">{Math.abs(gap) < 0.0005 ? "La réserve ne bouge pas\u00a0: la place de la phrase ne change rien." : `Une ligne plus bas, ${who === "0" ? "Nadia gagne" : who === "1" ? "Tomas gagne" : "l’investisseur laisse"} ${points(Math.abs(gap))}\u00a0point${Math.abs(gap) < 0.0195 ? "" : "s"}, soit ${euros(Math.round((Math.abs(gap) * 7_500_000) / 100) * 100)} sur une société qui en vaut ${whole(7_500_000)}.`}</p>
    </Part>
  );
}

export function SouchePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M1 3h6v18H1zM10 3h13v18H10z" className="fill-(--tint)" /><path d="M8.5 2v20" className="stroke-(--ink)" strokeDasharray="1.5 1.5" /><path d="M13 12c2-5 5 5 7 0-2-5-5 5-7 0z" fill="none" stroke="#fff" strokeWidth="1.3" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Souche" mark={mark} links={[["Le registre", "#demo"], ["Ce qu’il tient", "#fonctions"], ["La clause", "#clause"], ["Prix", "#tarifs"]]} notes={["Un tour, à la part près", "Numéros, options, votes", "Qui paie la réserve", "Gratuit à deux"]} act={["Ouvrir un registre", "#debut"]} />
      <main>
        <Register />
        <Spec
          title="Tout ce que la mémoire arrondit"
          lead="Un tableur dit ce que l’on croit. Un registre dit ce que l’on a signé."
          items={[
            { title: "Un numéro par part", text: "Vendue, donnée ou héritée, elle garde le sien. On remonte son histoire jusqu’au premier jour." },
            { title: "Les promesses comptées", text: "Options, bons, parts à venir\u00a0: ce que chacun possède, et ce qu’il posséderait si tout le monde exerçait ses droits." },
            { title: "L’assemblée sans classeur", text: "Convocations, pouvoirs, votes au nombre de parts. Le procès-verbal s’écrit seul, quelqu’un le relit." },
            { title: "À chacun sa ligne", text: "Une salariée voit ses options et leur calendrier. Elle ne voit rien du voisin, et réciproquement." },
            { title: "La copie du jour", text: "L’avocat reçoit le registre de ce matin, daté, et non celui du dernier courriel." },
          ]}
        />
        <Clause />
        <ProofLedger
          title="Registres ouverts chez nous"
          heads={["La société", "Ce que son registre a vu passer", "Au registre"]}
          rows={[
            ["Fonderie Larose", "Une succession, trois cousins, aucune dispute sur les chiffres", "7\u00a0noms"],
            ["Ondine Biologie", "Deux tours de table et une réserve agrandie", "31\u00a0noms"],
            ["Coopérative du Lavoir", "Une part par personne, et cent douze personnes", "112\u00a0noms"],
            ["Studio Mille Pas", "Le départ d’un associé, racheté en une semaine", "4\u00a0noms"],
          ]}
          note="Sociétés d’exemple&nbsp;: aucune n’existe."
        />
        <PlanTable
          tone="card"
          title="Le prix suit le nombre de noms"
          heads={[{ name: "Carnet", price: "0\u00a0€" }, { name: "Registre", price: "39\u00a0€" }, { name: "Étude", price: "120\u00a0€" }]}
          rows={[
            { label: "Titulaires", cells: ["5", "50", "Sans limite"] },
            { label: "Tours simulés", cells: ["Sans limite", "Sans limite", "Sans limite"] },
            { label: "Parts numérotées", cells: [true, true, true] },
            { label: "Options et calendriers", cells: [false, true, true] },
            { label: "Assemblées et votes", cells: [false, true, true] },
            { label: "Plusieurs sociétés", cells: [false, false, true] },
          ]}
          act="Ouvrir un registre"
          note="Par mois, hors taxes. On change de colonne quand un nom de trop arrive, pas avant."
        />
        <FaqOpen
          title="Avant de signer"
          items={[
            ["Perdre des points, est-ce perdre\u00a0?", "C’est avoir une plus petite part d’une société plus grande. Souche donne les deux nombres et n’en conseille aucun."],
            ["Faut-il encore un avocat\u00a0?", "Oui. Souche compte, il relit. Les statuts et le pacte restent son affaire."],
            ["Pourquoi ce nom\u00a0?", "On détachait les titres d’un carnet. Le talon restait au siège\u00a0: c’était la souche, et sa découpe prouvait que le titre était vrai."],
            ["Et ces tresses gravées\u00a0?", "Elles décourageaient les faussaires\u00a0: une machine les traçait, une main ne savait pas les refaire. Ici, leur dessin suit vos parts."],
            ["Nous ne sommes que deux.", "Un registre de deux lignes se lit vite. C’est le meilleur moment pour l’ouvrir."],
            ["Peut-on reprendre un vieux tableau\u00a0?", "Oui, mouvement par mouvement. Quand une addition ne tombe pas juste, on vous montre la ligne."],
          ]}
        />
        <EndQuiet tone="tint" title="Comptez-vous tant que vous êtes peu" act={["Ouvrir un registre", "#haut"]} />
      </main>
      <div className="pt-12"><FootColophon name="Souche" mark={mark} links={[["Le registre", "#demo"], ["La clause", "#clause"], ["Prix", "#tarifs"]]} note="Page de démonstration. Souche, ses clients et les personnes du registre sont imaginaires. La dilution, les numéros et les deux clauses sont calculés à la part près, et la gravure est tracée d’après les parts de chacun. Rien ici n’est un conseil d’investissement." /></div>
    </div>
  );
}
