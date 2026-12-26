"use client";

import "@fontsource-variable/libre-caslon-condensed/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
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

/** Une table des matières en haut de page : chaque entrée dit ce qu'elle contient. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Monte une scène 2D dans `host`, qui doit être positionné. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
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
