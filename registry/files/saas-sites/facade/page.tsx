"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);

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
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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

/** Le nom au centre, comme sur une devanture : les liens se partagent les deux côtés. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Principale" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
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

/** Un cadre centré, qui reprend un dessin du haut de la page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

/** Le nom, les liens, la note : trois colonnes. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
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

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
