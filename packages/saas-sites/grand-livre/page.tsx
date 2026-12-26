"use client";

import { useRef, useState, type FormEvent } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Act, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#f8f4e3",
  card: "#fffdf4",
  ink: "#1b2140",
  soft: "#555a70",
  line: "#b7c9e0",
  tint: "#1f3f94",
  onTint: "#ffffff",
  display: "'Chivo Mono Variable', 'Chivo Mono', monospace",
  text: "'Newsreader Variable', Newsreader, Georgia, serif",
  round: 6,
  press: 5,
  weight: 560,
  track: -0.065,
  lead: 1.12,
  size: 3,
};
/** Le papier : une ligne bleue par rang. Tout ce qui s'écrit dessus a la hauteur d'un ou de plusieurs rangs. */
const RULED = "bg-[linear-gradient(var(--line)_1px,transparent_1px)] bg-[length:100%_var(--row)]";
const MONO = "font-['Chivo_Mono_Variable','Chivo_Mono',monospace] tracking-[-0.03em] tabular-nums";
const sum = (all: readonly number[]) => all.reduce((total, one) => total + one, 0);
/** Tout est en centimes : deux colonnes ne doivent pas différer d'un arrondi. */
const money = (cents: number) => (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 }).replace("-", "−");

// --- Les écritures -----------------------------------------------------------
type Account = "bank" | "sellers" | "fees";
/** Le nom de chaque compte, puis ce que raconte son solde. */
const BOOKS: Record<Account, readonly [string, string]> = { bank: ["banque", "en banque"], sellers: ["vendeurs", "dus aux vendeurs"], fees: ["commissions", "gagnés"] };
interface Line {
  account: Account;
  side: "débit" | "crédit";
  cents: number;
}
interface Entry {
  order: number;
  lines: readonly Line[];
}
const entry = (order: number, paid: number, seller: number, ours: number): Entry => ({
  order,
  lines: [{ account: "bank", side: "débit", cents: paid }, { account: "sellers", side: "crédit", cents: seller }, { account: "fees", side: "crédit", cents: ours }],
});
const side = (lines: readonly Line[], which: Line["side"]) => sum(lines.filter((line) => line.side === which).map((line) => line.cents));
/** La seule règle du livre : ce qui sort d'un côté entre de l'autre. Rien : l'écriture passe. */
function fault(lines: readonly Line[]): string {
  const gap = side(lines, "débit") - side(lines, "crédit");
  if (!side(lines, "débit") && !side(lines, "crédit")) return "Une écriture vide ne raconte rien.";
  return gap ? `Il manque ${money(Math.abs(gap))}\u00a0€ au ${gap > 0 ? "crédit" : "débit"}.` : "";
}
const FIRST = [entry(1040, 8_000, 6_800, 1_200), entry(1041, 4_500, 3_825, 675)];

/** Le tampon attend `after` secondes : on ne tamponne pas une page que l'on n'a pas fini d'écrire. */
const Stamp = ({ after = 0, children, className }: { after?: number; children: string; className: string }) => (
  <span className={join("pointer-events-none absolute z-10 rounded-[8px] border-[6px] border-double border-current px-4 py-1 text-[clamp(1.5rem,2.7vw,2.375rem)] leading-tight font-bold uppercase animate-[grand-livre-tampon_0.3s_cubic-bezier(0.3,1.5,0.5,1)_backwards] motion-reduce:animate-none", MONO, className)} style={{ animationDelay: `${after}s` }}>{children}</span>
);

function Book() {
  const host = useRef<HTMLElement>(null);
  const [draft, setDraft] = useState<Record<Account, string>>({ bank: "120.00", sellers: "102.00", fees: "18.00" });
  const [book, setBook] = useState<readonly Entry[]>(FIRST);
  const [word, setWord] = useState<{ no: string; at: number } | null>(null);
  const cents = (account: Account) => Math.max(0, Math.round(Number(draft[account].replace(",", ".")) * 100) || 0);
  const next = entry(1040 + book.length, cents("bank"), cents("sellers"), cents("fees"));
  const gap = side(next.lines, "débit") - side(next.lines, "crédit");
  const post = () => {
    const no = fault(next.lines);
    setWord({ no, at: (word?.at ?? 0) + 1 });
    if (!no) setBook([...book, next]);
  };
  const write = (account: Account, value: string) => {
    setWord(null);
    setDraft((old) => ({ ...old, [account]: value }));
  };
  /** Un seul bouton : il fausse l'écriture juste, il redresse la fausse. */
  const bend = () => {
    const [bank, sellers, fees] = [cents("bank"), cents("sellers"), cents("fees")];
    if (gap && bank < sellers) return write("bank", ((sellers + fees) / 100).toFixed(2));
    write("fees", ((gap ? bank - sellers : fees + 1_000) / 100).toFixed(2));
  };
  useTour(host, [[1700, post], [2600, () => write("fees", "8.00")], [1500, post], [3000, () => write("sellers", "112.00")], [1400, post]], 0.3);
  const all = book.flatMap(({ lines }) => lines);
  return (
    <section ref={host} data-part="hero" className={join("relative overflow-hidden px-5 pb-20 [--row:2.5rem] sm:px-8 lg:px-12", RULED)}>
      <style href="grand-livre" precedence="low">{"@keyframes grand-livre-tampon{from{scale:2.2;opacity:0}}@keyframes grand-livre-frappe{from{clip-path:inset(0 100% 0 0)}}"}</style>
      <span aria-hidden className="absolute inset-y-0 start-[calc(max(0px,(100%_-_76rem)/2)_-_1.75rem)] w-1.5 border-x border-[#d8434e] max-xl:hidden" />
      <div id="demo" data-part="demo" className="mx-auto max-w-(--wide)">
        <h1 className={join("pt-10 text-[clamp(2rem,10.4vw,3rem)] leading-[2.5rem] font-(--title-weight) sm:text-[clamp(3.25rem,6.2vw,5.25rem)] sm:leading-[5rem]", MONO, "tracking-[-0.085em]!")}><span className="relative top-[0.15em]">Rien ne se perd,<br />tout s’écrit <br className="sm:hidden" />deux fois</span></h1>
        <p className="max-w-[46em] pt-10 text-[1.25rem] leading-[2.5rem]">Grand livre tient les comptes de votre produit&nbsp;: chaque euro quitte une colonne et entre dans une autre. Si les deux ne se répondent pas, rien n’est écrit.</p>
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
          <form onSubmit={(event: FormEvent) => { event.preventDefault(); post(); }} className={join("relative flex min-h-[37.5rem] flex-col rounded-(--round) bg-(--ink) px-5 pt-1 pb-4 text-[1rem] leading-[2.75rem] text-[#fffdf4] max-[22rem]:min-h-[40rem] max-[22rem]:px-3.5 max-[22rem]:text-[0.875rem] sm:min-h-[27.5rem] sm:px-7", MONO)}>
            <p className="text-[#b7c9e0]">POST /écritures</p>
            <p>{"{"} <span className="text-[#b7c9e0]">&quot;libellé&quot;:</span> &quot;commande {next.order}&quot;,</p>
            <p className="ps-[2ch] text-[#b7c9e0]">&quot;lignes&quot;: [</p>
            {next.lines.map(({ account, side: which }) => (
              <label key={account} className="flex flex-wrap ps-[4ch] max-sm:ps-[2ch]"><span className="whitespace-pre">{"{ "}<span className="text-[#b7c9e0]">&quot;compte&quot;:</span> &quot;{BOOKS[account][0]}&quot;, </span><span className="flex"><span className="text-[#b7c9e0]">&quot;{which}&quot;:</span><input type="number" min="0" max="99999" step="0.01" inputMode="decimal" value={draft[account]} aria-label={`Montant au ${which} du compte ${BOOKS[account][0]}, en euros`} onChange={(event) => write(account, event.currentTarget.value)} className="mx-[1ch] h-11 w-[9ch] rounded-[4px] border-b-2 border-[#ffd66b] bg-[#ffffff]/10 px-1 text-end text-[1rem] text-[#ffd66b] [appearance:textfield] focus-visible:bg-[#ffffff]/20 focus-visible:outline-2 focus-visible:outline-[#ffd66b] [&::-webkit-inner-spin-button]:appearance-none" />{"}"}</span></label>
            ))}
            <p className="relative">{"] }"}{word?.no && <Stamp key={word.at} className="top-0.5 right-0 -rotate-6 text-[#ff9d94] sm:-rotate-9">Refusée</Stamp>}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-2">
              <Act type="submit" className="bg-[#ffd66b]! text-[#1b2140]!">Passer l’écriture</Act>
              <button type="button" onClick={bend} className="min-h-11 cursor-pointer rounded-[4px] underline decoration-[#b7c9e0] underline-offset-6 focus-visible:outline-2 focus-visible:outline-[#ffd66b]">{gap ? "Corriger" : "Glisser une erreur"}</button>
            </div>
            <p aria-live="polite" className="mt-3 border-t border-[#fffdf4]/25 pt-2 leading-snug">{word ? (word.no ? `422, refusée. ${word.no}` : `201, passée sous le numéro ${book.length}.`) : `Débit ${money(side(next.lines, "débit"))}, crédit ${money(side(next.lines, "crédit"))}.`}</p>
          </form>
          <div className="relative">
            <table className={join("w-full border-separate border-spacing-0 text-[1rem] leading-[2.5rem] max-[22rem]:text-[0.875rem] max-[22rem]:[&_td]:px-1.5 max-[22rem]:[&_th]:px-1.5", MONO)}>
              <caption className="sr-only">Le journal des écritures</caption>
              <thead><tr className="text-[0.9375rem] text-(--soft)">{["N°", "Compte", "Débit", "Crédit"].map((head, i) => <th key={head} scope="col" className={join("h-10 px-2 py-0 font-normal sm:px-4", i > 1 ? "border-s border-[#d8434e] text-end" : "text-start")}>{head}</th>)}</tr></thead>
              <tbody>
                {book.slice(-3).flatMap(({ order, lines }) => lines.map(({ account, side: which, cents: much }, i) => (
                  <tr key={`${order}-${account}`} className={join("h-10", order > 1041 && "animate-[grand-livre-frappe_0.45s_steps(24)_backwards] motion-reduce:animate-none")} style={{ animationDelay: `${i * 0.4}s` }}>
                    <td className="w-14 px-2 py-0 text-(--soft) max-[22rem]:w-8 sm:px-4">{i ? "" : order - 1039}</td>
                    <td className={join("px-2 py-0 sm:px-4", which === "crédit" && "ps-6! sm:ps-12!")}>{BOOKS[account][0]}</td>
                    <td className="border-s border-[#d8434e] px-2 py-0 text-end sm:px-4">{which === "débit" ? money(much) : ""}</td>
                    <td className="border-s border-[#d8434e] px-2 py-0 text-end sm:px-4">{which === "crédit" ? money(much) : ""}</td>
                  </tr>
                )))}
                {Array.from({ length: 9 - Math.min(3, book.length) * 3 }, (_, i) => <tr key={i} className="h-10"><td /><td /><td className="border-s border-[#d8434e]" /><td className="border-s border-[#d8434e]" /></tr>)}
              </tbody>
              <tfoot><tr className="h-10 font-semibold *:shadow-[inset_0_2px_0_var(--ink),inset_0_-1.5px_0_var(--ink),inset_0_-4px_0_var(--paper),inset_0_-5.5px_0_var(--ink)]"><th scope="row" colSpan={2} className="px-2 py-0 text-start font-semibold sm:px-4">Depuis le début</th><td className="px-2 py-0 text-end sm:px-4">{money(side(all, "débit"))}</td><td className="px-2 py-0 text-end sm:px-4">{money(side(all, "crédit"))}</td></tr></tfoot>
            </table>
            {word && !word.no && <Stamp key={word.at} after={1.1} className="right-[24%] bottom-10 -rotate-9 text-(--tint) mix-blend-multiply">Passée</Stamp>}
          </div>
        </div>
        <ul className="grid gap-x-12 gap-y-10 pt-10 sm:grid-cols-3">
          {(["bank", "sellers", "fees"] as const).map((account, i) => {
            const lines = all.filter((line) => line.account === account);
            const rest = side(lines, "débit") - side(lines, "crédit");
            return (
              <li key={account} className={join("relative text-[1rem] leading-[2.5rem]", MONO)}>
                {i > 0 && <span aria-hidden className="absolute -start-9 bottom-0 w-6 text-center text-[1.5rem] max-sm:hidden">{i > 1 ? "+" : "="}</span>}
                <h2 className="text-center font-semibold shadow-[inset_0_-2px_0_var(--ink)]">{BOOKS[account][0]}</h2>
                <dl className="grid grid-cols-2"><div className="border-e-2 border-(--ink) pe-3 text-end"><dt className="sr-only">Débit</dt><dd>{money(side(lines, "débit"))}</dd></div><div className="pe-1 text-end"><dt className="sr-only">Crédit</dt><dd>{money(side(lines, "crédit"))}</dd></div></dl>
                <p className="text-center text-(--soft)"><b className="font-semibold text-(--ink)">{money(Math.abs(rest))}</b> {BOOKS[account][1]}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// --- Le rapprochement ---------------------------------------------------------
interface Item {
  label: string;
  cents: number;
}
const BANK: readonly Item[] = [{ label: "Virement, lot 88", cents: 51_240 }, { label: "Virement Marchand", cents: 9_600 }, { label: "Remise de cartes", cents: 118_455 }, { label: "Virement Delmas", cents: 24_545 }];
const OPEN: readonly Item[] = [{ label: "Facture 207", cents: 12_000 }, { label: "Facture 208", cents: 8_740 }, { label: "Facture 209", cents: 41_000 }, { label: "Facture 210", cents: 9_600 }, { label: "Facture 211", cents: 30_500 }, { label: "Facture 212", cents: 27_455 }, { label: "Facture 213", cents: 25_000 }, { label: "Facture 214", cents: 50_000 }];
const FEE: Item = { label: "Frais de virement", cents: -455 };
/** Pour chaque ligne de banque, on essaie toutes les combinaisons de lignes du livre encore libres, au centime près. */
function reconcile(items: readonly (Item | null)[]) {
  const taken = new Map<number, number>();
  let tried = 0;
  BANK.forEach(({ cents }, line) => {
    const free = items.flatMap((item, i) => (item && !taken.has(i) ? [{ i, cents: item.cents }] : []));
    for (let mask = 1; mask < 1 << free.length; mask++) {
      tried++;
      const picked = free.filter((_, bit) => mask & (1 << bit));
      if (sum(picked.map((one) => one.cents)) !== cents) continue;
      picked.forEach(({ i }) => taken.set(i, line));
      break;
    }
  });
  return { taken, tried };
}
function Matching() {
  const host = useRef<HTMLDivElement>(null);
  const [fee, setFee] = useState(false);
  const [out, setOut] = useState<readonly number[]>([]);
  const items = [...OPEN.map((item, i) => (out.includes(i) ? null : item)), ...(fee ? [FEE] : [])];
  const { taken, tried } = reconcile(items);
  const found = new Set(taken.values());
  const done = found.size === BANK.length;
  const tries = `après ${tried.toLocaleString("fr-FR")}\u00a0combinaison${tried > 1 ? "s essayées" : " essayée"}`;
  /** Les lignes de banque sont posées en face, une sur deux. */
  const row = (line: number) => line * 2 + 1.5;
  useTour(host, [[2800, () => setFee(true)]], 0.5);
  return (
    <Part name="extra" id="rapprochement" tone="card">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <Title>La banque dit un total, le livre dit pourquoi</Title>
        <Lead className="text-(--ink)! self-end">Un virement règle trois factures, un autre arrive amputé de ses frais. On essaie toutes les combinaisons possibles, au centime près, jusqu’à ce que chaque ligne soit expliquée. Rayez une facture pour voir.</Lead>
      </div>
      <div ref={host} className={join(RULED, "relative mt-10 grid grid-cols-[1fr_16%_1.15fr] text-[0.9375rem] leading-[2.75rem] [--row:2.75rem] max-[22rem]:grid-cols-[5.25rem_12%_minmax(0,1fr)] max-[22rem]:text-[0.875rem] sm:text-[1rem]", MONO)}>
        <ul>
          <li aria-hidden className="h-11 text-(--soft)">Relevé</li>
          {BANK.map(({ label, cents }, line) => (
            <li key={label} className={join("mb-11 flex h-11 justify-between gap-3 border-s-4 bg-(--card) ps-2 sm:ps-4", found.has(line) ? "border-(--tint)" : "border-[#c02732] text-[#c02732]")}><span className="truncate max-sm:hidden">{label}</span><span className="sr-only">{found.has(line) ? "expliqué par le livre" : "inexpliqué"}</span><b className="ms-auto pe-2 font-semibold">{money(cents)}</b></li>
          ))}
        </ul>
        <svg viewBox="0 0 100 440" preserveAspectRatio="none" aria-hidden className="h-[27.5rem] w-full overflow-visible fill-none">
          {[...taken].map(([i, line]) => <path key={`${i}-${line}`} d={`M0 ${row(line) * 44}C55 ${row(line) * 44} 45 ${(i + 1.5) * 44} 100 ${(i + 1.5) * 44}`} vectorEffect="non-scaling-stroke" className="origin-left stroke-(--tint) transition-[scale] duration-700 motion-reduce:transition-none starting:scale-x-0" strokeWidth="2.5" strokeLinecap="round" />)}
        </svg>
        <ul>
          <li aria-hidden className="h-11 text-(--soft)">Livre</li>
          {OPEN.map(({ label, cents }, i) => (
            <li key={label}><button type="button" aria-pressed={!out.includes(i)} onClick={() => setOut(out.includes(i) ? out.filter((one) => one !== i) : [...out, i])} className={join(RING, "flex h-11 w-full cursor-pointer justify-between gap-3 border-s-4 ps-2 text-start hover:bg-(--paper) sm:ps-4", out.includes(i) ? "border-(--line) text-(--soft) line-through" : taken.has(i) ? "border-(--tint)" : "border-[#c02732] text-[#c02732]")}><span className="truncate">{label}</span><span>{money(cents)}</span></button></li>
          ))}
          <li tabIndex={-1} className={join("flex h-11 justify-between gap-3 border-s-4 ps-2 outline-none sm:ps-4", fee ? (taken.has(OPEN.length) ? "border-(--tint)" : "border-[#c02732] text-[#c02732]") : "border-(--line)")}>{fee ? <><span className="truncate">{FEE.label}</span><span>{money(FEE.cents)}</span></> : <button type="button" aria-label="Écrire 4,55&nbsp;€ de frais de virement" onClick={(event) => { event.currentTarget.parentElement?.focus(); setFee(true); }} className={join(RING, "cursor-pointer font-semibold text-(--tint) underline underline-offset-4")}>Écrire 4,55</button>}</li>
        </ul>
        {done && <Stamp after={0.7} className="bottom-0 left-[8%] -rotate-6 text-(--tint) mix-blend-multiply">Rapproché</Stamp>}
      </div>
      <p aria-live="polite" className="mt-10 text-[1.375rem] leading-snug">{done ? `Tout est expliqué, ${tries}.` : `${BANK.length - found.size === 1 ? "Une ligne reste inexpliquée" : `${BANK.length - found.size}\u00a0lignes restent inexpliquées`}, ${tries}.${!fee && !out.length ? " Il manque 4,55\u00a0€ entre la facture 213 et son virement\u00a0: des frais\u00a0?" : ""}`}</p>
    </Part>
  );
}

export function GrandLivrePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M3 2h18v20H3z" className="fill-(--tint)" /><path d="M7 7h10M12 7v10" stroke="#fff" strokeWidth="2.2" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-[1.0625rem] text-balance">
      <NavTabs name="Grand livre" mark={mark} links={[["Le journal", "#demo"], ["Le rapprochement", "#rapprochement"], ["Les règles", "#fonctions"], ["Prix", "#tarifs"]]} act={["Ouvrir un livre", "#debut"]} />
      <main>
        <Book />
        <Matching />
        <Columns
          title="Six règles, et aucune exception"
          items={[
            { title: "Rien ne s’efface", text: "Une erreur se corrige par une seconde écriture. La première reste lisible, avec son heure." },
            { title: "Un compte par personne", text: "Cent mille vendeurs, cent mille comptes, et un seul total qui tombe juste." },
            { title: "Le solde de n’importe quand", text: "Hier soir, ou le 31 décembre à minuit\u00a0: on relit jusque-là, et l’on s’arrête." },
            { title: "Une demande, une écriture", text: "Chaque écriture porte une clé. Si le réseau hésite et redemande, elle n’est comptée qu’une fois." },
            { title: "Promettre n’est pas payer", text: "Une somme réservée n’est pas encore partie. Le solde disponible en tient compte, l’autre non." },
            { title: "Une phrase par ligne", text: "Votre comptable ouvre le livre et comprend. Il n’a pas à vous appeler, même s’il le peut." },
          ]}
        />
        <ProofVoice
          tone="tint"
          voice={{ text: "Il nous manquait onze centimes depuis mars. On les a retrouvés un mardi, dans un arrondi, et on a débouché une bouteille qui en valait mille fois plus.", who: "Baptiste Aguirre", role: "comptable d’une place de marché" }}
          note="Témoignage d’exemple&nbsp;: cette personne est imaginaire."
        />
        <PlanLines
          title="Trois formats de livre"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Brouillard", text: "Dix mille écritures par mois. C’est le vrai nom du cahier où l’on note avant de recopier.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Journal", text: "Un million d’écritures, le rapprochement avec trois banques.", prices: ["140\u00a0€", "1\u00a0400\u00a0€"] },
            { name: "Grand livre", text: "Dix millions, autant de banques qu’il vous en faut, un auditeur invité.", prices: ["620\u00a0€", "6\u00a0200\u00a0€"] },
          ]}
          act="Ouvrir un livre"
          note="Hors taxes. L’année coûte dix mois. Une écriture refusée ne compte pas."
        />
        <FaqLines
          tone="card"
          title="En marge"
          items={[
            ["Pourquoi deux fois\u00a0?", "Pour que l’erreur se voie. Un chiffre faux dans une seule colonne casse l’égalité, et l’on sait aussitôt où regarder."],
            ["Qui a eu l’idée\u00a0?", "Des marchands italiens. Luca Pacioli l’a décrite dans un livre imprimé à Venise en 1494, et l’on n’a pas changé la règle depuis."],
            ["Grand livre remplace mon comptable\u00a0?", "Non. Il lui donne des lignes justes. Ce qu’elles veulent dire pour l’impôt reste son métier."],
            ["Déplacez-vous l’argent\u00a0?", "Non plus. Votre banque ou votre prestataire le font. Nous écrivons ce qu’ils ont fait, et nous vérifions."],
          ]}
        />
        <EndField
          title="Ouvrez-le à la première page"
          lead="Un livre se commence par un compte. Donnez-lui un nom, l’autre colonne viendra."
          label="Votre premier compte"
          hint="Banque, caisse, avances…"
          act="Ouvrir le livre"
          done={(value) => `«\u00a0${value}\u00a0»\u00a0: débit 0,00, crédit 0,00. Il est déjà équilibré. Rien n’a été envoyé.`}
        />
      </main>
      <FootColumns name="Grand livre" mark={mark} line="Deux colonnes, une seule vérité." links={[["Le journal", "#demo"], ["Le rapprochement", "#rapprochement"], ["Prix", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Grand livre, son client, ses prix et les sommes montrées sont imaginaires. L’équilibre est vraiment vérifié et le rapprochement vraiment cherché, sous vos yeux. Le livre de Luca Pacioli, lui, existe." />
    </div>
  );
}
