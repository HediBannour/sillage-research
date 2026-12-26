"use client";

import "@fontsource-variable/chivo-mono/index.css";
import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
/** The paper: one blue line per row. Everything written on it is one or more rows tall. */
const RULED = "bg-[linear-gradient(var(--line)_1px,transparent_1px)] bg-[length:100%_var(--row)]";
const MONO = "font-['Chivo_Mono_Variable','Chivo_Mono',monospace] tracking-[-0.03em] tabular-nums";
const sum = (all: readonly number[]) => all.reduce((total, one) => total + one, 0);
/** Everything is in cents: two columns must not differ by a rounding error. */
const money = (cents: number) => (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 }).replace("-", "−");

// --- The entries -------------------------------------------------------------
type Account = "bank" | "sellers" | "fees";
/** The name of each account, then what its balance tells you. */
const BOOKS: Record<Account, readonly [string, string]> = { bank: ["bank", "in the bank"], sellers: ["sellers", "owed to sellers"], fees: ["commissions", "earned"] };
interface Line {
  account: Account;
  side: "debit" | "credit";
  cents: number;
}
interface Entry {
  order: number;
  lines: readonly Line[];
}
const entry = (order: number, paid: number, seller: number, ours: number): Entry => ({
  order,
  lines: [{ account: "bank", side: "debit", cents: paid }, { account: "sellers", side: "credit", cents: seller }, { account: "fees", side: "credit", cents: ours }],
});
const side = (lines: readonly Line[], which: Line["side"]) => sum(lines.filter((line) => line.side === which).map((line) => line.cents));
/** The only rule of the book: what leaves one side enters the other. Empty: the entry posts. */
function fault(lines: readonly Line[]): string {
  const gap = side(lines, "debit") - side(lines, "credit");
  if (!side(lines, "debit") && !side(lines, "credit")) return "An empty entry tells no story.";
  return gap ? `€${money(Math.abs(gap))} is missing on the ${gap > 0 ? "credit" : "debit"} side.` : "";
}
const FIRST = [entry(1040, 8_000, 6_800, 1_200), entry(1041, 4_500, 3_825, 675)];

/** The stamp waits `after` seconds: you don't stamp a page you haven't finished writing. */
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
  const gap = side(next.lines, "debit") - side(next.lines, "credit");
  const post = () => {
    const no = fault(next.lines);
    setWord({ no, at: (word?.at ?? 0) + 1 });
    if (!no) setBook([...book, next]);
  };
  const write = (account: Account, value: string) => {
    setWord(null);
    setDraft((old) => ({ ...old, [account]: value }));
  };
  /** A single button: it spoils a correct entry, it sets a wrong one right. */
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
        <h1 className={join("pt-10 text-[clamp(2rem,10.4vw,3rem)] leading-[2.5rem] font-(--title-weight) sm:text-[clamp(3.25rem,6.2vw,5.25rem)] sm:leading-[5rem]", MONO, "tracking-[-0.085em]!")}><span className="relative top-[0.15em]">Nothing is lost,<br />all is written <br className="sm:hidden" />twice</span></h1>
        <p className="max-w-[46em] pt-10 text-[1.25rem] leading-[2.5rem]">Grand livre keeps the accounts of your product: every euro leaves one column and enters another. If the two don’t match, nothing is written.</p>
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
          <form onSubmit={(event: FormEvent) => { event.preventDefault(); post(); }} className={join("relative flex min-h-[37.5rem] flex-col rounded-(--round) bg-(--ink) px-5 pt-1 pb-4 text-[1rem] leading-[2.75rem] text-[#fffdf4] max-[22rem]:min-h-[40rem] max-[22rem]:px-3.5 max-[22rem]:text-[0.875rem] sm:min-h-[27.5rem] sm:px-7", MONO)}>
            <p className="text-[#b7c9e0]">POST /entries</p>
            <p>{"{"} <span className="text-[#b7c9e0]">&quot;memo&quot;:</span> &quot;order {next.order}&quot;,</p>
            <p className="ps-[2ch] text-[#b7c9e0]">&quot;lines&quot;: [</p>
            {next.lines.map(({ account, side: which }) => (
              <label key={account} className="flex flex-wrap ps-[4ch] max-sm:ps-[2ch]"><span className="whitespace-pre">{"{ "}<span className="text-[#b7c9e0]">&quot;account&quot;:</span> &quot;{BOOKS[account][0]}&quot;, </span><span className="flex"><span className="text-[#b7c9e0]">&quot;{which}&quot;:</span><input type="number" min="0" max="99999" step="0.01" inputMode="decimal" value={draft[account]} aria-label={`${which} amount, ${BOOKS[account][0]} account, in euros`} onChange={(event) => write(account, event.currentTarget.value)} className="mx-[1ch] h-11 w-[9ch] rounded-[4px] border-b-2 border-[#ffd66b] bg-[#ffffff]/10 px-1 text-end text-[1rem] text-[#ffd66b] [appearance:textfield] focus-visible:bg-[#ffffff]/20 focus-visible:outline-2 focus-visible:outline-[#ffd66b] [&::-webkit-inner-spin-button]:appearance-none" />{"}"}</span></label>
            ))}
            <p className="relative">{"] }"}{word?.no && <Stamp key={word.at} className="top-0.5 right-0 -rotate-6 text-[#ff9d94] sm:-rotate-9">Rejected</Stamp>}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-2">
              <Act type="submit" className="bg-[#ffd66b]! text-[#1b2140]!">Post the entry</Act>
              <button type="button" onClick={bend} className="min-h-11 cursor-pointer rounded-[4px] underline decoration-[#b7c9e0] underline-offset-6 focus-visible:outline-2 focus-visible:outline-[#ffd66b]">{gap ? "Fix it" : "Slip in a mistake"}</button>
            </div>
            <p aria-live="polite" className="mt-3 border-t border-[#fffdf4]/25 pt-2 leading-snug">{word ? (word.no ? `422, rejected. ${word.no}` : `201, posted as number ${book.length}.`) : `Debit ${money(side(next.lines, "debit"))}, credit ${money(side(next.lines, "credit"))}.`}</p>
          </form>
          <div className="relative">
            <table className={join("w-full border-separate border-spacing-0 text-[1rem] leading-[2.5rem] max-[22rem]:text-[0.875rem] max-[22rem]:[&_td]:px-1.5 max-[22rem]:[&_th]:px-1.5", MONO)}>
              <caption className="sr-only">Journal entries</caption>
              <thead><tr className="text-[0.9375rem] text-(--soft)">{["No.", "Account", "Debit", "Credit"].map((head, i) => <th key={head} scope="col" className={join("h-10 px-2 py-0 font-normal sm:px-4", i > 1 ? "border-s border-[#d8434e] text-end" : "text-start")}>{head}</th>)}</tr></thead>
              <tbody>
                {book.slice(-3).flatMap(({ order, lines }) => lines.map(({ account, side: which, cents: much }, i) => (
                  <tr key={`${order}-${account}`} className={join("h-10", order > 1041 && "animate-[grand-livre-frappe_0.45s_steps(24)_backwards] motion-reduce:animate-none")} style={{ animationDelay: `${i * 0.4}s` }}>
                    <td className="w-14 px-2 py-0 text-(--soft) max-[22rem]:w-8 sm:px-4">{i ? "" : order - 1039}</td>
                    <td className={join("px-2 py-0 sm:px-4", which === "credit" && "ps-6! sm:ps-12!")}>{BOOKS[account][0]}</td>
                    <td className="border-s border-[#d8434e] px-2 py-0 text-end sm:px-4">{which === "debit" ? money(much) : ""}</td>
                    <td className="border-s border-[#d8434e] px-2 py-0 text-end sm:px-4">{which === "credit" ? money(much) : ""}</td>
                  </tr>
                )))}
                {Array.from({ length: 9 - Math.min(3, book.length) * 3 }, (_, i) => <tr key={i} className="h-10"><td /><td /><td className="border-s border-[#d8434e]" /><td className="border-s border-[#d8434e]" /></tr>)}
              </tbody>
              <tfoot><tr className="h-10 font-semibold *:shadow-[inset_0_2px_0_var(--ink),inset_0_-1.5px_0_var(--ink),inset_0_-4px_0_var(--paper),inset_0_-5.5px_0_var(--ink)]"><th scope="row" colSpan={2} className="px-2 py-0 text-start font-semibold sm:px-4">Since the start</th><td className="px-2 py-0 text-end sm:px-4">{money(side(all, "debit"))}</td><td className="px-2 py-0 text-end sm:px-4">{money(side(all, "credit"))}</td></tr></tfoot>
            </table>
            {word && !word.no && <Stamp key={word.at} after={1.1} className="right-[24%] bottom-10 -rotate-9 text-(--tint) mix-blend-multiply">Posted</Stamp>}
          </div>
        </div>
        <ul className="grid gap-x-12 gap-y-10 pt-10 sm:grid-cols-3">
          {(["bank", "sellers", "fees"] as const).map((account, i) => {
            const lines = all.filter((line) => line.account === account);
            const rest = side(lines, "debit") - side(lines, "credit");
            return (
              <li key={account} className={join("relative text-[1rem] leading-[2.5rem]", MONO)}>
                {i > 0 && <span aria-hidden className="absolute -start-9 bottom-0 w-6 text-center text-[1.5rem] max-sm:hidden">{i > 1 ? "+" : "="}</span>}
                <h2 className="text-center font-semibold shadow-[inset_0_-2px_0_var(--ink)]">{BOOKS[account][0]}</h2>
                <dl className="grid grid-cols-2"><div className="border-e-2 border-(--ink) pe-3 text-end"><dt className="sr-only">Debit</dt><dd>{money(side(lines, "debit"))}</dd></div><div className="pe-1 text-end"><dt className="sr-only">Credit</dt><dd>{money(side(lines, "credit"))}</dd></div></dl>
                <p className="text-center text-(--soft)"><b className="font-semibold text-(--ink)">{money(Math.abs(rest))}</b> {BOOKS[account][1]}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// --- The reconciliation ------------------------------------------------------
interface Item {
  label: string;
  cents: number;
}
const BANK: readonly Item[] = [{ label: "Transfer, batch 88", cents: 51_240 }, { label: "Marchand transfer", cents: 9_600 }, { label: "Card deposit", cents: 118_455 }, { label: "Delmas transfer", cents: 24_545 }];
const OPEN: readonly Item[] = [{ label: "Invoice 207", cents: 12_000 }, { label: "Invoice 208", cents: 8_740 }, { label: "Invoice 209", cents: 41_000 }, { label: "Invoice 210", cents: 9_600 }, { label: "Invoice 211", cents: 30_500 }, { label: "Invoice 212", cents: 27_455 }, { label: "Invoice 213", cents: 25_000 }, { label: "Invoice 214", cents: 50_000 }];
const FEE: Item = { label: "Transfer fee", cents: -455 };
/** For each bank line, we try every combination of ledger lines still free, to the cent. */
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
  const tries = `after trying ${tried.toLocaleString("en-US")}\u00a0combination${tried > 1 ? "s" : ""}`;
  /** The bank lines sit across from them, on every other row. */
  const row = (line: number) => line * 2 + 1.5;
  useTour(host, [[2800, () => setFee(true)]], 0.5);
  return (
    <Part name="extra" id="rapprochement" tone="card">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <Title>The bank says how much, the ledger says why</Title>
        <Lead className="text-(--ink)! self-end">One transfer pays three invoices, another arrives with a fee shaved off. We try every possible combination, to the cent, until each line is explained. Cross out an invoice to see.</Lead>
      </div>
      <div ref={host} className={join(RULED, "relative mt-10 grid grid-cols-[1fr_16%_1.15fr] text-[0.9375rem] leading-[2.75rem] [--row:2.75rem] max-[22rem]:grid-cols-[5.25rem_12%_minmax(0,1fr)] max-[22rem]:text-[0.875rem] sm:text-[1rem]", MONO)}>
        <ul>
          <li aria-hidden className="h-11 text-(--soft)">Statement</li>
          {BANK.map(({ label, cents }, line) => (
            <li key={label} className={join("mb-11 flex h-11 justify-between gap-3 border-s-4 bg-(--card) ps-2 sm:ps-4", found.has(line) ? "border-(--tint)" : "border-[#c02732] text-[#c02732]")}><span className="truncate max-sm:hidden">{label}</span><span className="sr-only">{found.has(line) ? "explained by the ledger" : "unexplained"}</span><b className="ms-auto pe-2 font-semibold">{money(cents)}</b></li>
          ))}
        </ul>
        <svg viewBox="0 0 100 440" preserveAspectRatio="none" aria-hidden className="h-[27.5rem] w-full overflow-visible fill-none">
          {[...taken].map(([i, line]) => <path key={`${i}-${line}`} d={`M0 ${row(line) * 44}C55 ${row(line) * 44} 45 ${(i + 1.5) * 44} 100 ${(i + 1.5) * 44}`} vectorEffect="non-scaling-stroke" className="origin-left stroke-(--tint) transition-[scale] duration-700 motion-reduce:transition-none starting:scale-x-0" strokeWidth="2.5" strokeLinecap="round" />)}
        </svg>
        <ul>
          <li aria-hidden className="h-11 text-(--soft)">Ledger</li>
          {OPEN.map(({ label, cents }, i) => (
            <li key={label}><button type="button" aria-pressed={!out.includes(i)} onClick={() => setOut(out.includes(i) ? out.filter((one) => one !== i) : [...out, i])} className={join(RING, "flex h-11 w-full cursor-pointer justify-between gap-3 border-s-4 ps-2 text-start hover:bg-(--paper) sm:ps-4", out.includes(i) ? "border-(--line) text-(--soft) line-through" : taken.has(i) ? "border-(--tint)" : "border-[#c02732] text-[#c02732]")}><span className="truncate">{label}</span><span>{money(cents)}</span></button></li>
          ))}
          <li tabIndex={-1} className={join("flex h-11 justify-between gap-3 border-s-4 ps-2 outline-none sm:ps-4", fee ? (taken.has(OPEN.length) ? "border-(--tint)" : "border-[#c02732] text-[#c02732]") : "border-(--line)")}>{fee ? <><span className="truncate">{FEE.label}</span><span>{money(FEE.cents)}</span></> : <button type="button" aria-label="Write in €4.55 of transfer fees" onClick={(event) => { event.currentTarget.parentElement?.focus(); setFee(true); }} className={join(RING, "cursor-pointer font-semibold text-(--tint) underline underline-offset-4")}>Write in 4.55</button>}</li>
        </ul>
        {done && <Stamp after={0.7} className="bottom-0 left-[8%] -rotate-6 text-(--tint) mix-blend-multiply">Reconciled</Stamp>}
      </div>
      <p aria-live="polite" className="mt-10 text-[1.375rem] leading-snug">{done ? `Everything is explained, ${tries}.` : `${BANK.length - found.size === 1 ? "One line is still unexplained" : `${BANK.length - found.size}\u00a0lines are still unexplained`}, ${tries}.${!fee && !out.length ? " Invoice 213 and its transfer are €4.55 apart: a fee?" : ""}`}</p>
    </Part>
  );
}

export function GrandLivrePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M3 2h18v20H3z" className="fill-(--tint)" /><path d="M7 7h10M12 7v10" stroke="#fff" strokeWidth="2.2" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-[1.0625rem] text-balance">
      <NavTabs name="Grand livre" mark={mark} links={[["The journal", "#demo"], ["Reconciliation", "#rapprochement"], ["The rules", "#fonctions"], ["Pricing", "#tarifs"]]} act={["Open a ledger", "#debut"]} />
      <main>
        <Book />
        <Matching />
        <Columns
          title="Six rules and not one exception"
          items={[
            { title: "Nothing gets erased", text: "A mistake is corrected by a second entry. The first one stays readable, with its time." },
            { title: "One account per person", text: "A hundred thousand sellers, a hundred thousand accounts and a single total that adds up." },
            { title: "The balance at any moment", text: "Last night, or December 31 at midnight: we read up to that point, and stop." },
            { title: "One request, one entry", text: "Every entry carries a key. If the network hesitates and asks again, it only counts once." },
            { title: "A promise is not a payment", text: "An amount on hold has not left yet. The available balance takes it into account, the other one doesn’t." },
            { title: "One sentence per line", text: "Your accountant opens the ledger and gets it. They don’t have to call you, though they may." },
          ]}
        />
        <ProofVoice
          tone="tint"
          voice={{ text: "We had been eleven cents short since March. We found them on a Tuesday, inside a rounding error, and opened a bottle worth a thousand times as much.", who: "Baptiste Aguirre", role: "accountant at an online marketplace" }}
          note="Sample testimonial: this person is imaginary."
        />
        <PlanLines
          title="Three sizes of ledger"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Waste book", text: "Ten thousand entries per month. That is the real name of the book where you jot things down before copying them out.", prices: ["€0", "€0"] },
            { name: "Journal", text: "One million entries, reconciliation with three banks.", prices: ["€140", "€1,400"] },
            { name: "Grand livre", text: "Ten million, as many banks as you need, one guest auditor.", prices: ["€620", "€6,200"] },
          ]}
          act="Open a ledger"
          note="Before tax. A year for the price of ten months. A rejected entry doesn’t count."
        />
        <FaqLines
          tone="card"
          title="In the margin"
          items={[
            ["Why twice?", "So that mistakes show. One wrong figure in a single column breaks the balance, and you know right away where to look."],
            ["Who came up with it?", "Italian merchants. Luca Pacioli described it in a book printed in Venice in 1494, and the rule hasn’t changed since."],
            ["Does Grand livre replace my accountant?", "No. It hands them lines that add up. What those lines mean for taxes is still their job."],
            ["Do you move the money?", "Not that either. Your bank or your provider does. We write down what they did, and we check."],
          ]}
        />
        <EndField
          title="Open it to page one"
          lead="A ledger starts with one account. Give it a name, the other column will follow."
          label="Your first account"
          hint="Bank, petty cash, advances…"
          act="Open the ledger"
          done={(value) => `“${value}”: debit 0.00, credit 0.00. It already balances. Nothing was sent.`}
        />
      </main>
      <FootColumns name="Grand livre" mark={mark} line="Two columns, a single truth." links={[["The journal", "#demo"], ["Reconciliation", "#rapprochement"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Grand livre, its customer, its prices and the amounts shown are imaginary. The balance is really checked and the reconciliation really searched, right in front of you. Luca Pacioli’s book does exist." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/** Folder tabs: the action's one sticks out. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
    </Part>
  );
}

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** The name, the links, the note: three columns. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      </div>
    </footer>
  );
}

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
          </li>
        ))}
      </ul>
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

/** Monthly or yearly: two ways to pay for the same thing, in rows. */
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** A single quote, large. The portrait is a sign, not a face. */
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
