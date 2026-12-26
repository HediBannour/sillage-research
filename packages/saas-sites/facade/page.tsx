"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndCard, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Tabs } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavSplit, type Way } from "../kit/nav";
import { Act, Choice, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useTour, type Beat } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fbf4e8",
  ink: "#2a1c06",
  soft: "#6b5836",
  line: "#e6d6b8",
  tint: "#8f5a00",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', system-ui, sans-serif",
  text: "'Familjen Grotesk Variable', system-ui, sans-serif",
  round: 14,
  press: 8,
  weight: 700,
  track: -0.045,
  lead: 1,
  size: 3.75,
};

// --- Le tableau, et qui a le droit d'en voir quoi ---------------------------
interface Job {
  owner: string;
  what: string;
  done: number;
  visit: string;
  quote: number;
  margin: number;
}
const JOBS: readonly Job[] = [
  { owner: "Maréchal", what: "toiture", done: 0.9, visit: "2027-10-12", quote: 17900, margin: 0.11 },
  { owner: "Lantier", what: "escalier", done: 0.35, visit: "2027-10-21", quote: 5150, margin: 0.22 },
  { owner: "Soubeyran", what: "cuisine", done: 0.72, visit: "2027-10-14", quote: 8400, margin: 0.18 },
  { owner: "Diallo", what: "véranda", done: 0.1, visit: "2027-11-02", quote: 12600, margin: 0.15 },
];
const share = (n: number) => `${Math.round(n * 100)}\u00a0%`;
/** Derrière, la valeur brute ; devant, ce qu'un humain lit. */
const FIELDS: readonly { name: string; raw: (job: Job) => string; front: (job: Job) => string }[] = [
  { name: "Chantier", raw: ({ what }) => `"${what}"`, front: ({ what }) => what.charAt(0).toUpperCase() + what.slice(1) },
  { name: "Avancé", raw: ({ done }) => String(done), front: ({ done }) => share(done) },
  { name: "Visite", raw: ({ visit }) => visit, front: ({ visit }) => `${Number(visit.slice(8))} ${visit.slice(5, 7) === "10" ? "oct." : "nov."}` },
  { name: "Devis", raw: ({ quote }) => String(quote), front: ({ quote }) => `${quote.toLocaleString("fr-FR")}\u00a0€` },
  { name: "Marge", raw: ({ margin }) => String(margin), front: ({ margin }) => share(margin) },
];
type Who = "client" | "team" | "boss";
interface Rule {
  /** Les colonnes ouvertes, dans l'ordre de FIELDS. */
  open: readonly boolean[];
  /** Ne montrer que ses propres lignes. */
  own: boolean;
}
const RULES: Record<Who, Rule> = {
  client: { open: [true, true, true, true, false], own: true },
  team: { open: [true, true, true, false, false], own: false },
  boss: { open: [true, true, true, true, true], own: false },
};
const VIEWERS: readonly (readonly [Who, string])[] = [["client", "Mme Soubeyran, cliente"], ["team", "L’équipe"], ["boss", "La direction"]];
const OWNER = "Soubeyran";
/** La règle, et rien d'autre : c'est elle que la façade, le compte et l'envoi interrogent. */
const allowed = (rule: Rule, job: Job, field: number) => (rule.open[field] ?? false) && (!rule.own || job.owner === OWNER);

// --- Le bâtiment ------------------------------------------------------------
const STOREY = "grid h-[5.875rem] grid-cols-5 sm:h-[5.75rem]";
const LOUVRE = "repeating-linear-gradient(180deg,#7a4c00 0 2px,#a86c08 2px 6px)";
function Pane({ open, text, wait, blooms }: { open: boolean; text: string; wait: number; blooms: boolean }) {
  return (
    <span className="relative mx-auto mt-2 h-[4.75rem] w-[84%] self-start [--swing:104deg] [perspective:520px] sm:mt-2.5 sm:h-[4.375rem] sm:w-[5.5rem] sm:[--swing:166deg]">
      <span className={join("absolute inset-0 grid place-items-center border-[3px] border-[#fffaf0] text-[0.8125rem] font-semibold whitespace-nowrap text-(--ink) transition-colors duration-500 sm:border-4 sm:text-[1.0625rem]", open ? "bg-[radial-gradient(circle_at_50%_70%,#fff6d8,#ffd98a)]" : "bg-[#4b3a1d]")}>
        <span aria-hidden className="absolute inset-y-0 start-1/2 w-[3px] -translate-x-1/2 bg-[#fffaf0]/55" />
        {open && <span className="relative rounded-[3px] bg-[#fff6d8] px-1">{text}</span>}
      </span>
      {[1, -1].map((side) => (
        <span key={side} style={{ background: LOUVRE, transitionDelay: `${wait}ms`, transform: open ? `rotateY(calc(var(--swing) * ${-side}))` : undefined }} className={join("absolute inset-y-0 w-1/2 border-2 border-[#7a4c00] shadow-[0_1px_3px_rgb(42_28_6/0.5)] transition-transform duration-600 ease-[cubic-bezier(0.3,1.1,0.4,1)] motion-reduce:transition-none", side > 0 ? "start-0 origin-left" : "end-0 origin-right")} />
      ))}
      <span aria-hidden className="absolute -inset-x-1 -bottom-1.5 h-1.5 bg-[#fffaf0] shadow-[0_2px_2px_rgb(42_28_6/0.25)]" />
      {blooms && <svg viewBox="0 0 60 16" aria-hidden className="absolute inset-x-0 -bottom-1 h-4 w-full"><path d="M4 9h52v7H4z" fill="#7a4c00" /><path d="M6 10q3-9 6 0 4-11 8 0 3-8 7 0 4-10 8 0 4-8 7 0 4-10 8 0z" fill="#5f7a3a" /><path d="M10 4a2 2 0 100 .01M25 5a2 2 0 100 .01M40 3a2 2 0 100 .01M52 6a2 2 0 100 .01" stroke="#c2362b" strokeWidth="3.5" fill="none" /></svg>}
    </span>
  );
}

/** Qui se tient devant la porte. Trois silhouettes, un accessoire chacune. */
const PEOPLE: Record<Who, ReactNode> = {
  client: <><path d="M20 22c-7 0-9 8-9 20h18c0-12-2-20-9-20z" fill="#2f5d7c" /><path d="M31 40V12M17 14a14 12 0 0128 0z" fill="#c2362b" stroke="#2a1c06" strokeWidth="2" /></>,
  team: <><path d="M12 24h16v20H12z" fill="#e0962b" /><path d="M36 62V8M46 62V8M36 16h10M36 26h10M36 36h10M36 46h10M36 56h10" stroke="#7a4c00" strokeWidth="2.5" fill="none" /><path d="M13 14a7 7 0 0114 0h3v2H11v-2z" fill="#ffd23f" /></>,
  boss: <><path d="M12 22h16l2 24H10z" fill="#33405c" /><path d="M30 42h14v11H30zM34 42v-3h6v3" fill="#7a4c00" stroke="#2a1c06" strokeWidth="1.5" /></>,
};

/** Les deux flèches de la poignée. Le navigateur ne laisse rien ranger dedans : ce sera une image de fond. */
const GRIP = { "--grip": "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M9 7l-5 5 5 5M15 7l5 5-5 5' fill='none' stroke='%232a1c06' stroke-width='2.5'/%3E%3C/svg%3E\")" } as CSSProperties;

/** Un seul bâtiment, une ligne de coupe que l'on tire : à gauche la charpente et ses valeurs brutes, à droite la façade et ses volets. */
function Building() {
  const host = useRef<HTMLDivElement>(null);
  const [who, setWho] = useState<Who>("client");
  const [rules, setRules] = useState(RULES);
  const [cut, setCut] = useState(47);
  const rule = rules[who];
  const seen = JOBS.flatMap((job) => FIELDS.flatMap((field, f) => (allowed(rule, job, f) ? [field.front(job)] : [])));
  const change = (part: Partial<Rule>) => setRules({ ...rules, [who]: { ...rule, ...part } });
  const slide = (from: number, to: number): Beat[] => Array.from({ length: 16 }, (_, i) => [i ? 34 : 1500, () => setCut(from + (to - from) * (1 - (1 - (i + 1) / 16) ** 2))]);
  useTour(host, [...slide(47, 16), [900, () => setWho("team")], [1700, () => setWho("boss")], [1700, () => setWho("client")], ...slide(16, 74), ...slide(74, 47)]);
  // Le pouce d'un curseur ne va pas jusqu'aux bords : la coupe suit son centre, pas la valeur.
  const edge = `calc(22px + (100% - 44px) * ${(cut / 100).toFixed(4)})`;

  return (
    <div ref={host} id="demo" data-part="demo" className="mx-auto max-w-(--wide) scroll-mt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
        <p className="max-w-[30em] text-[1.125rem] text-(--soft)">Vos données restent dans la charpente. Chaque visiteur voit les fenêtres que vous lui ouvrez, et pas un volet de plus.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-[1.0625rem] font-semibold">Qui regarde&nbsp;?</p>
          <Choice label="Qui regarde" options={VIEWERS} value={who} onChange={setWho} />
        </div>
      </div>

      <div className="relative mt-9 select-none">
        {/* Le toit : des fermes d'un côté, du zinc de l'autre. */}
        <div aria-hidden className="absolute inset-0 bg-(--card)" style={{ clipPath: `inset(0 calc(100% - ${edge}) 0 0)` }}>
          <svg viewBox="0 0 1200 84" preserveAspectRatio="none" className="h-14 w-full bg-(--paper) sm:h-18"><path d="M0 82L70 6h1060l70 76z" className="fill-(--card)" /><path d="M0 82L70 6h1060l70 76zM70 6l100 76L270 6l100 76L470 6l100 76L670 6l100 76L870 6l100 76L1070 6l60 76M170 82V6M370 82V6M570 82V6M770 82V6M970 82V6" className="fill-none stroke-[#c99a45] stroke-[7]" vectorEffect="non-scaling-stroke" /></svg>
          {JOBS.map((job) => (
            <div key={job.owner}>
              <p className="flex h-[1.375rem] items-center bg-[repeating-linear-gradient(180deg,#c99a45_0_3px,#d9ae5e_3px_7px)] ps-2 font-['Commit_Mono',monospace] text-[0.8125rem] sm:ps-3"><span className="bg-(--card) px-1.5 leading-none">{job.owner.toLowerCase()}</span></p>
              <div className={STOREY}>
                {FIELDS.map((field, f) => (
                  <span key={field.name} className={join("relative flex min-w-0 flex-col justify-center border-e-[7px] border-[#c99a45] px-1.5 font-['Commit_Mono',monospace] text-[0.75rem] leading-snug last:border-e-0 sm:px-4 sm:text-[0.9375rem]", f % 2 ? "bg-[linear-gradient(to_top_right,transparent_48.5%,var(--line)_48.5%_51.5%,transparent_51.5%)]" : "bg-[linear-gradient(to_bottom_right,transparent_48.5%,var(--line)_48.5%_51.5%,transparent_51.5%)]")}>
                    <span className="w-fit bg-(--card) px-1 text-(--soft)">{field.name.toLowerCase()}</span>
                    <span className="w-fit max-w-full truncate bg-(--card) px-1">{field.raw(job)}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="flex h-24 items-center border-t-[1.375rem] border-[#c99a45] bg-[repeating-linear-gradient(45deg,var(--line)_0_2px,transparent_2px_9px)] ps-3 font-['Commit_Mono',monospace] text-[0.8125rem] sm:ps-6 sm:text-[0.9375rem]"><span className="bg-(--card) px-2 py-1 max-sm:hidden">table chantiers</span></div>
        </div>

        <div aria-hidden className="relative" style={{ clipPath: `inset(-2rem 0 -1rem ${edge})` }}>
          <div className="relative h-14 bg-[repeating-linear-gradient(90deg,#8d9ba3_0_2px,#b4c0c5_2px_26px)] [clip-path:polygon(5.8%_7%,94.2%_7%,100%_100%,0_100%)] sm:h-18" />
          {[22, 46, 70].map((x) => <span key={x} style={{ insetInlineStart: `${x + 5}%` }} className="absolute top-3 h-11 w-9 rounded-t-full border-4 border-[#fffaf0] bg-[#4b3a1d] sm:top-4 sm:h-14 sm:w-12" />)}
          <span className="absolute -top-3.5 end-[13%] h-9 w-14 bg-[linear-gradient(90deg,#d9ae5e,#b8893c)] before:absolute before:-top-3 before:start-1.5 before:h-3 before:w-4 before:bg-[#a4553a] after:absolute after:-top-3 after:end-1.5 after:h-3 after:w-4 after:bg-[#a4553a]" />
          {JOBS.map((job, j) => {
            const lit = !rule.own || job.owner === OWNER;
            return (
              <div key={job.owner}>
                <p className="flex h-[1.375rem] items-center justify-end border-y border-[#c79a49] bg-[#fff6e2] pe-3 text-[0.8125rem] font-semibold">{lit && rule.open.some(Boolean) ? job.owner : ""}</p>
                <div className={join(STOREY, "bg-[linear-gradient(180deg,#e2ae52,#efc67a_35%,#ecbf70)]")}>
                  {FIELDS.map((field, f) => <Pane key={field.name} open={allowed(rule, job, f)} text={field.front(job)} wait={f * 55 + j * 30} blooms={(j * 3 + f) % 4 === 1} />)}
                </div>
              </div>
            );
          })}
          <div className="relative h-24 border-t-[1.375rem] border-[#fff6e2] bg-[repeating-linear-gradient(180deg,#d8c39a_0_2px,#efe0bf_2px_18px)]">
            <span className="absolute -top-2 start-[66%] flex h-[5.125rem] w-24 rounded-t-full border-[6px] border-b-0 border-[#fffaf0] bg-[linear-gradient(90deg,#6b4300_49%,#4b2f00_49%_51%,#7a4c00_51%)]" />
            <span key={who} className="absolute start-[78%] -bottom-1 h-[4.5rem] w-14 animate-[facade-come_700ms_cubic-bezier(0.2,0.8,0.3,1)_both] motion-reduce:animate-none">
              <svg viewBox="0 0 48 64" className="size-full overflow-visible"><path d="M15 42v20M25 42v20" stroke="#2a1c06" strokeWidth="5" /><circle cx="20" cy="15" r="6.5" fill="#a8683c" />{PEOPLE[who]}</svg>
            </span>
          </div>
        </div>

        {/* Le trait de coupe des architectes : un tiret long, un tiret court. */}
        <span aria-hidden style={{ insetInlineStart: edge }} className="absolute -top-3 -bottom-3 w-[3px] -translate-x-1/2 bg-[repeating-linear-gradient(180deg,var(--ink)_0_18px,transparent_18px_24px,var(--ink)_24px_28px,transparent_28px_34px)]" />
        <input
          type="range"
          aria-label="Position de la coupe&nbsp;: à gauche la charpente, à droite la façade"
          aria-valuetext={`${Math.round(cut)}\u00a0% de charpente`}
          min={0}
          max={100}
          step={0.5}
          value={cut}
          onChange={(e) => setCut(e.currentTarget.valueAsNumber)}
          className={join(
            RING,
            "absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent",
            "[&::-webkit-slider-thumb]:size-11 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-(--ink) [&::-webkit-slider-thumb]:bg-[#fff] [&::-webkit-slider-thumb]:bg-(image:--grip) [&::-webkit-slider-thumb]:bg-[length:24px] [&::-webkit-slider-thumb]:bg-center [&::-webkit-slider-thumb]:bg-no-repeat",
            "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-11 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-(--ink) [&::-moz-range-thumb]:bg-[#fff] [&::-moz-range-thumb]:bg-(image:--grip) [&::-moz-range-thumb]:bg-[length:24px] [&::-moz-range-thumb]:bg-center [&::-moz-range-thumb]:bg-no-repeat",
          )}
          style={GRIP}
        />
      </div>

      {/* La règle, sous les fenêtres qu'elle commande : une colonne, un bouton. */}
      <div role="group" aria-label={`Colonnes ouvertes\u00a0: ${VIEWERS.find(([key]) => key === who)?.[1] ?? ""}`} className="grid grid-cols-5 border-t-[6px] border-(--ink)">
        {FIELDS.map(({ name }, f) => {
          const on = rule.open[f] ?? false;
          return (
            <button key={name} type="button" aria-pressed={on} onClick={() => change({ open: rule.open.map((was, k) => (k === f ? !was : was)) })} className={join(RING, "flex min-h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-x-2.5 rounded-b-[8px] text-[0.8125rem] leading-tight transition-colors duration-150 hover:bg-(--card) sm:flex-row sm:text-[1.0625rem]")}>
              <svg viewBox="0 0 28 18" aria-hidden className="h-4.5 w-7 shrink-0">{on ? <path d="M9 1h10v16H9zM1 1h6v16H1zM21 1h6v16h-6z" className="fill-[#ffd98a] stroke-(--tint) stroke-[1.5]" /> : <path d="M5 1h9v16H5zM14 1h9v16h-9zM7 5h5M7 9h5M7 13h5M16 5h5M16 9h5M16 13h5" className="fill-(--tint) stroke-[#fbf4e8] stroke-[1.5]" />}</svg>
              <span className="font-semibold">{name}</span>
              <span className="text-(--soft)">{on ? "ouvert" : "fermé"}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-10 gap-y-2 border-t border-(--line) pt-3">
        <Flip className="w-auto!" label={<span className="text-[1.0625rem]">Seulement les chantiers au nom de {OWNER}</span>} on={rule.own} onChange={(own) => change({ own })} />
        <p role="status" className="text-[1.0625rem]">
          {seen.length === 0 ? "Tous les volets sont fermés\u00a0: rien n’est envoyé." : <><b className="font-semibold">{seen.length} {seen.length > 1 ? "valeurs" : "valeur"} sur {JOBS.length * FIELDS.length}</b> {seen.length > 1 ? "passent" : "passe"} la façade. {seen.length === JOBS.length * FIELDS.length ? "Rien n’est caché." : "Les autres ne sont pas envoyées."}</>}
          <span className="sr-only"> {seen.join(", ")}</span>
        </p>
        <Go href="#debut">Bâtir ma façade</Go>
      </div>
    </div>
  );
}

// --- La rue : le même tableau, cinq façades ---------------------------------
interface House {
  name: string;
  door: string;
  sees: string;
  wall: string;
  shade: string;
  bays: number;
  floors: number;
  roof: "zinc" | "gable" | "flat";
}
const STREET: readonly House[] = [
  { name: "Portail client", door: "On entre avec son adresse, sans mot de passe.", sees: "ses chantiers, leur avancement, la prochaine visite, le devis à signer.", wall: "#ecbf70", shade: "#8f5a00", bays: 3, floors: 3, roof: "zinc" },
  { name: "Catalogue", door: "Ouvert à tous, sans compte.", sees: "les réalisations terminées, avec photo et matériaux. Aucun nom.", wall: "#e8b3a2", shade: "#7c2f33", bays: 4, floors: 2, roof: "flat" },
  { name: "Rendez-vous", door: "Un lien envoyé par message, valable une fois.", sees: "les créneaux libres de l’équipe, et rien de ce qui les remplit.", wall: "#bccaa4", shade: "#3f5a34", bays: 2, floors: 4, roof: "gable" },
  { name: "Artisans", door: "Réservé aux entreprises invitées.", sees: "les chantiers où elles interviennent, les plans, les dates. Ni devis ni marge.", wall: "#b3c4d0", shade: "#2c4a63", bays: 4, floors: 3, roof: "zinc" },
  { name: "Bureau", door: "L’adresse de la maison suffit.", sees: "tout, avec le droit d’écrire.", wall: "#f3e2bd", shade: "#5a4a2a", bays: 3, floors: 2, roof: "gable" },
];
function Front({ house: { wall, shade, bays, floors, roof }, lit }: { house: House; lit: boolean }) {
  const w = bays * 62 + 26;
  const h = floors * 78 + 92;
  const top = 62;
  return (
    <svg viewBox={`0 0 ${w} ${h + top}`} aria-hidden className="block h-auto w-full overflow-visible">
      {roof === "gable" ? <path d={`M-7 ${top}L${w / 2} 4L${w + 7} ${top}z`} fill="#a4684a" /> : roof === "zinc" ? <><path d={`M0 ${top}L16 14H${w - 16}L${w} ${top}z`} fill="#a9b6bc" />{Array.from({ length: bays }, (_, b) => <path key={b} d={`M${b * 62 + 32} ${top}V38a12 12 0 0124 0V${top}z`} fill={lit ? "#ffe09a" : "#4b3a1d"} stroke="#fffaf0" strokeWidth="4" />)}</> : <path d={`M-5 ${top - 12}h${w + 10}v12H-5zM4 ${top - 26}h${w - 8}v14H4z`} fill="#fff6e2" stroke={shade} strokeWidth="1" />}
      <path d={`M0 ${top}h${w}v${h}H0z`} fill={wall} />
      <path d={`M0 ${top + h - 92}h${w}v7H0z`} fill="#fff6e2" />
      {Array.from({ length: floors * bays }, (_, i) => {
        const x = (i % bays) * 62 + 30;
        const y = top + Math.floor(i / bays) * 78 + 14;
        return (
          <g key={i}>
            <path d={`M${x} ${y}h28v48h-28z`} fill={lit ? "#ffe09a" : "#4b3a1d"} stroke="#fffaf0" strokeWidth="4" />
            <path d={lit ? `M${x - 14} ${y}h12v48h-12zM${x + 30} ${y}h12v48h-12z` : `M${x} ${y}h13.5v48H${x}zM${x + 14.5} ${y}H${x + 28}v48h-13.5z`} fill={shade} />
            <path d={`M${x - 3} ${y + 50}h34v5h-34z`} fill="#fffaf0" />
          </g>
        );
      })}
      <path d={`M${w / 2 - 19} ${top + h}v-${roof === "flat" ? 36 : 46}a19 19 0 0138 0v${roof === "flat" ? 36 : 46}z`} fill={lit ? "#ffe09a" : shade} stroke="#fffaf0" strokeWidth="5" />
      {roof === "flat" && <path d={`M8 ${top + h - 82}h${w - 16}l8 22H0z`} fill={shade} />}
    </svg>
  );
}
function Street() {
  const [at, setAt] = useState(0);
  const house = STREET[at];
  return (
    <Part name="extra" id="rue" tone="card" className="overflow-hidden pb-0!">
      <div className="grid items-end gap-6 lg:grid-cols-2 lg:gap-16">
        <div><Title>Une charpente, toute une rue</Title><Lead className="mt-5">Le même tableau porte autant de façades que vous avez de visiteurs. Frappez à une porte.</Lead></div>
        <p aria-live="polite" className="min-h-28 border-s-4 border-(--tint) ps-5 text-[1.125rem] leading-relaxed"><b className="font-semibold">{house?.name}.</b> {house?.door} On y voit {house?.sees}</p>
      </div>
      <div className="mt-10 -mb-px overflow-x-auto overflow-y-hidden pt-4 [scrollbar-width:thin]">
        <div role="group" aria-label="Façades" className="flex min-w-[56rem] items-end gap-1.5 border-b-[10px] border-(--ink)">
          {STREET.map((one, i) => (
            <button key={one.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} style={{ flexGrow: one.bays * 62 + 26, flexBasis: 0 }} className={join(RING, "group relative cursor-pointer rounded-[4px] text-center focus-visible:-outline-offset-4")}>
              <span className={join("mx-auto mb-3 block w-fit rounded-[6px] border-2 px-3 py-1.5 text-[1.0625rem] font-semibold transition-colors duration-200", i === at ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) bg-(--paper) group-hover:border-(--ink)")}>{one.name}</span>
              <Front house={one} lit={i === at} />
            </button>
          ))}
        </div>
      </div>
    </Part>
  );
}

// --- Ce que montrent les onglets --------------------------------------------
const FRAME = "rounded-(--round) border border-(--line) bg-(--card) p-5 sm:p-8";
function Confirm() {
  const [yes, setYes] = useState(false);
  return (
    <div className={FRAME}>
      <div className="rounded-[10px] bg-(--paper) p-5 shadow-[0_18px_30px_-22px_rgb(42_28_6/0.5)]">
        <p className="text-[1.25rem] font-semibold">Visite du 14 octobre</p>
        <p className="mt-1 text-(--soft)">Pose du plan de travail, entre 9&nbsp;h et 11&nbsp;h.</p>
        <Act onClick={() => setYes(!yes)} kind={yes ? "line" : "solid"} className="mt-4">{yes ? "Annuler ma confirmation" : "Je serai là"}</Act>
      </div>
      <p role="status" className="mt-5 flex items-center gap-3 border-t-4 border-[#c99a45] pt-4 font-['Commit_Mono',monospace] text-[0.9375rem]">soubeyran.visite_confirmee = {yes ? "true" : "false"}</p>
    </div>
  );
}
const TABS = [
  {
    title: "Qui voit quoi",
    text: "Une règle par colonne, une règle par ligne. Elles se lisent comme une grille d’horaires.",
    figure: (
      <div className={join(FRAME, "overflow-x-auto")}>
        <table className="w-full text-start text-[0.9375rem] sm:min-w-[24rem] sm:text-[1.0625rem]">
          <thead><tr><td />{VIEWERS.map(([key, name]) => <th key={key} scope="col" className="pb-3 text-start font-semibold">{key === "client" ? "Client" : name}</th>)}</tr></thead>
          <tbody>
            {FIELDS.map(({ name }, f) => (
              <tr key={name} className="border-t border-(--line)">
                <th scope="row" className="py-3 text-start font-normal text-(--soft)">{name}</th>
                {VIEWERS.map(([key]) => <td key={key} className="py-3">{RULES[key].open[f] ? <span className="flex items-center gap-1.5 sm:gap-2"><Glyph name="check" className="text-(--tint)" />{RULES[key].own ? "Les siens" : "Tous"}</span> : <span className="text-(--soft)">Fermé</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  { title: "Le visiteur agit, le tableau suit", text: "Confirmer, signer, déposer une photo. La valeur change derrière, au même endroit que si vous l’aviez tapée.", figure: <Confirm /> },
  {
    title: "Fermé veut dire absent",
    text: "Une colonne fermée ne part pas avec la page. Même en fouillant, le visiteur ne trouve rien à ouvrir.",
    figure: (
      <div className={join(FRAME, "grid gap-5 font-['Commit_Mono',monospace] text-[0.9375rem] sm:grid-cols-2")}>
        {VIEWERS.filter(([key]) => key !== "team").map(([key, name]) => (
          <div key={key}>
            <p className="mb-2 font-(family-name:--display) text-[1.0625rem] font-semibold">Envoyé à {key === "client" ? "la cliente" : name.toLowerCase()}</p>
            <pre tabIndex={0} role="group" aria-label={`Envoyé à ${key === "client" ? "la cliente" : name.toLowerCase()}`} className={join(RING, "overflow-x-auto rounded-[8px] bg-(--ink) p-4 leading-relaxed text-(--card)")}>{`{\n${FIELDS.filter((_, f) => JOBS[2] && allowed(RULES[key], JOBS[2], f)).map((field) => `  ${field.name.toLowerCase()}: ${JOBS[2] ? field.raw(JOBS[2]) : ""}`).join("\n")}\n}`}</pre>
          </div>
        ))}
      </div>
    ),
  },
];

const SIGNATURE = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-7">
    <path d="M3 10L12 3v18H3z" className="fill-none stroke-(--ink) stroke-[1.8] [stroke-linejoin:round]" /><path d="M3 15.5h9M7.5 7v14" className="stroke-(--ink) stroke-[1.5]" /><path d="M12 3l9 7v11h-9z" className="fill-(--tint)" /><path d="M15 12h3v5h-3z" fill="#ffd98a" />
  </svg>
);
const LINKS: readonly Way[] = [["Le bâtiment", "#demo"], ["La rue", "#rue"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]];

export function FacadePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="facade" precedence="low">{"@keyframes facade-come{from{transform:translateX(90px);opacity:0}}"}</style>
      <NavSplit name="Façade" mark={SIGNATURE} links={LINKS} act={["Bâtir la mienne", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-x-clip px-4 pt-2 pb-16 sm:px-8 lg:px-12">
          <div className="mx-auto mb-4 max-w-(--wide)">
            <h1 className="grid font-(family-name:--display) text-[clamp(2.625rem,5.6vw,5rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em] sm:grid-cols-2">
              <span>Derrière,<br /> votre tableau </span>
              <span className="text-end max-sm:mt-2">Devant,<br /> leur portail</span>
            </h1>
          </div>
          <Building />
        </section>

        <Street />

        <Tabs title="Un portail en une matinée, sans laisser la porte ouverte" lead="Vous branchez le tableau, vous choisissez qui entre. Le dessin vient ensuite." items={TABS} />

        <ProofStories
          tone="card"
          title="Ils ont ravalé la leur"
          note="Maisons inventées pour cette page."
          stories={[
            { who: "Menuiserie Abadie", before: "Chaque vendredi, trente appels pour savoir où en était la commande.", after: "Le client ouvre sa fenêtre. Le vendredi, on fabrique." },
            { who: "Crèche des Trois Mulots", before: "Un tableur partagé où chaque famille lisait les allergies des autres.", after: "Une ligne par famille, et une seule clé par ligne." },
            { who: "Syndic Morvan", before: "Des charges envoyées en pièce jointe, à la mauvaise copropriété.", after: "Le document est derrière la bonne porte. Il n’en bouge plus." },
          ]}
        />

        <PlanVersus
          title="Combien coûte une façade"
          sides={["Un portail sur mesure", "Façade"]}
          rows={[
            ["Avant de voir quelque chose", "Un cahier des charges, puis un devis", "Dix minutes, avec votre vrai tableau"],
            ["Le prix", "Celui du devis, plus la suite", "39\u00a0€ par mois et par bâtiment, visiteurs sans limite"],
            ["Changer une règle", "Une demande, une date, une facture", "Un volet, et c’est appliqué"],
            ["Qui garde les données", "Cela dépend du devis", "Votre base, chez vous. Façade la lit et y écrit."],
            ["Partir", "Avec le code, si c’était prévu", "Rien à reprendre\u00a0: le tableau n’a jamais déménagé"],
          ]}
          foot={<Go href="#debut" className="mt-8">Bâtir ma façade</Go>}
          note="Hors taxes. Gratuit tant que le portail a moins de cinq visiteurs. La première colonne décrit un cas courant, pas une entreprise."
        />

        <FaqSplit
          tone="card"
          title="Avant de poser l’échafaudage"
          items={[
            ["Quels tableaux peut-on brancher\u00a0?", "Un tableur, un CSV, une base Postgres ou SQLite. Façade lit la structure et vous propose les fenêtres."],
            ["Et si je me trompe dans une règle\u00a0?", "Tout est fermé par défaut. Avant de publier, vous visitez le portail à la place d’un client, d’un collègue ou d’un inconnu."],
            ["Les visiteurs ont-ils besoin d’un compte\u00a0?", "Au choix\u00a0: un lien personnel, un code reçu par courriel ou votre annuaire. Le catalogue public n’en demande aucun."],
            ["Peut-on tout repeindre\u00a0?", "Couleurs, polices, adresse, ordre des pièces. La charpente, elle, ne se peint pas\u00a0: elle se règle."],
          ]}
        />

        <EndCard
          title="Il ne manque que la porte"
          lead="Votre tableau est déjà debout. Branchez-le, ouvrez deux fenêtres, et envoyez l’adresse."
          act={["Bâtir ma façade", "#demo"]}
          art={
            <div aria-hidden style={{ "--ink": LOOK.ink } as CSSProperties} className="mx-auto mb-10 flex max-w-md items-end justify-center gap-1 border-b-4 border-(--ink)">
              {STREET.map((one, i) => <span key={one.name} style={{ flexGrow: one.bays * 62 + 26, flexBasis: 0 }}><Front house={one} lit={i % 2 === 0} /></span>)}
            </div>
          }
        />
      </main>
      <FootColumns name="Façade" mark={SIGNATURE} line="Un portail devant votre tableau." links={LINKS} note="Page de démonstration. Façade, la maison de travaux, ses clients et ses tarifs sont imaginaires. Les volets du haut obéissent vraiment à la règle affichée&nbsp;: changez-la, comptez." />
    </div>
  );
}
