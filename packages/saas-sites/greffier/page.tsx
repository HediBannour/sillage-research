"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Act, Choice, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useSeen, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#dedfda",
  card: "#ebece7",
  ink: "#1a1b18",
  soft: "#4b4e46",
  line: "#bcbfb5",
  tint: "#1a1b18",
  onTint: "#f1f2ed",
  display: "'Martian Mono Variable', ui-monospace, monospace",
  text: "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible Next', sans-serif",
  round: 3,
  press: 3,
  weight: 560,
  track: -0.075,
  lead: 1.12,
  size: 2.75,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

// --- Une heure et des poussières de journal, écrite toujours de la même façon ---
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(38);
/** Trois niveaux : un mot, une forme, une couleur. Jamais la couleur seule. */
const LEVELS = [
  { name: "info", many: "infos", hue: "#8d9184", d: "M12 6a6 6 0 110 12 6 6 0 010-12z" },
  { name: "attention", many: "alertes", hue: "#b07400", d: "M12 4l9 16H3z" },
  { name: "erreur", many: "erreurs", hue: "#b3261e", d: "M4 4h16v16H4z" },
] as const;
const WARES = [["lampe de chevet", 48], ["tapis rond", 112], ["bol en grès", 36], ["patère", 17], ["drap de lin", 64]] as const;
const SAYS = new Map<string, readonly [() => string, string, string]>([
  ["paiement", [() => `carte acceptée, ${(5 + roll() * 180).toFixed(2).replace(".", ",")}\u00a0€`, "la banque répond lentement", "carte refusée"]],
  ["panier", [() => `panier gardé, ${2 + Math.floor(roll() * 6)} articles`, "stock relu deux fois", "panier introuvable"]],
  ["recherche", [() => { const [what, many] = WARES[Math.floor(roll() * 5)] ?? WARES[0]; return `«\u00a0${what}\u00a0», ${many} résultats`; }, "recherche lente", "index indisponible"]],
  ["courriel", [() => `reçu envoyé, commande ${20000 + Math.floor(roll() * 9000)}`, "boîte pleine, nouvel essai", "adresse refusée"]],
  ["images", [() => `vignette servie, ${40 + Math.floor(roll() * 300)} ko`, "image trop lourde, réduite", "fichier manquant"]],
]);
const SHARE = [["recherche", 0.34], ["images", 0.26], ["panier", 0.2], ["paiement", 0.12], ["courriel", 0.08]] as const;
interface Entry {
  at: number;
  service: string;
  level: number;
  ms: number;
  status: number;
  text: string;
}
const CAUSE = 38 * 60 + 4;
const LOG: readonly Entry[] = (() => {
  const all: Entry[] = [];
  for (let at = 2; at < 4300; ) {
    const storm = at >= CAUSE && at < 43 * 60;
    let draw = roll();
    let service: string = SHARE.find(([, part]) => (draw -= part) < 0)?.[0] ?? "images";
    if (storm && roll() < 0.42) service = "paiement";
    const [hit, luck] = [storm && service === "paiement", roll()];
    const level = hit ? (luck < 0.62 ? 2 : luck < 0.85 ? 1 : 0) : luck < 0.008 ? 2 : luck < 0.045 ? 1 : 0;
    const [calm, slow, bad] = SAYS.get(service) ?? [() => "", "", ""];
    const late = hit && level > 0;
    all.push({ at, service, level, ms: late ? (level === 2 ? 3000 : 1200) + Math.floor(roll() * 90) : Math.round(14 * Math.exp(roll() * 2.7)), status: level === 2 ? (hit ? 504 : 500) : 200, text: level === 0 ? calm() : level === 1 ? slow : hit ? "la banque n’a pas répondu" : bad });
    at += storm ? 0.5 + roll() * 1.9 : 0.7 + roll() * 3;
  }
  // La ligne qui explique tout n'arrive qu'une fois.
  const first = all.findIndex((entry) => entry.at >= CAUSE);
  all[first] = { at: CAUSE, service: "paiement", level: 2, ms: 41, status: 495, text: "le certificat de la banque a expiré à 10\u00a0h\u00a038" };
  return all;
})();
const HOUR = LOG.filter(({ at }) => at < 3600);
const clock = (at: number) => [10 + Math.floor(at / 3600), Math.floor(at / 60) % 60, Math.floor(at) % 60].map((part) => String(part).padStart(2, "0")).join(":");
const spaced = (value: number) => value.toLocaleString("fr-FR");
const heap = (parts: readonly number[]) => parts.reduce((sum, part) => sum + part, 0);

// --- Le filtre ---------------------------------------------------------------
const bare = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const FIELDS = new Map<string, (entry: Entry) => string | number>([["niveau", ({ level }) => LEVELS[level]?.name ?? ""], ["service", ({ service }) => service], ["ms", ({ ms }) => ms], ["statut", ({ status }) => status]]);
/** « niveau:erreur ms>800 -service:images "banque" » devient une liste de conditions, toutes à remplir. */
function sift(text: string): { keep: (entry: Entry) => boolean; words: string[]; wrong: string } {
  let wrong = "";
  const words: string[] = [];
  const rules = (text.match(/-?\p{L}+[:<>](?:"[^"]*"?|\S*)|-?"[^"]*"?|\S+/gu) ?? []).map((bit) => {
    const [, no = "", key = "", sign = "", given = ""] = /^(-?)(?:(\p{L}+)([:<>]))?(.*)$/u.exec(bit) ?? [];
    const value = bare(given.replaceAll('"', ""));
    const field = FIELDS.get(bare(key));
    if (key && !field) wrong = `«\u00a0${key}\u00a0» n’est pas une clé. Il y a niveau, service, ms et statut.`;
    if (!key && !no && value) words.push(value);
    const test = (entry: Entry) => {
      if (!value) return true;
      if (!field) return !key && bare(entry.text).includes(value);
      const found = field(entry);
      if (sign === ":") return typeof found === "number" ? found === Number(value) : bare(found).startsWith(value);
      return typeof found === "number" && (sign === ">" ? found > Number(value) : found < Number(value));
    };
    return (entry: Entry) => (no && value ? !test(entry) : test(entry));
  });
  return { keep: (entry) => rules.every((rule) => rule(entry)), words, wrong };
}
const READY = [["", "Tout"], ["niveau:erreur", "Les erreurs"], ["service:paiement ms>800", "Le paiement qui traîne"], ["-service:images -service:recherche", "Sans le bruit"]] as const;

// --- Le chat -----------------------------------------------------------------
/** Le dos, et les poils qui dépassent : sans eux, ce serait un coussin. */
const BACK = [[150, 241, 148, 176, 196, 112, 292, 92], [292, 92, 396, 72, 512, 92, 552, 166], [552, 166, 570, 202, 564, 241, 556, 241]] as const;
const FUR = BACK.flatMap(([ax, ay, bx, by, cx, cy, dx, dy]) =>
  Array.from({ length: 58 }, (_, i) => {
    const at = (t: number) => [(1 - t) ** 3 * ax + 3 * (1 - t) ** 2 * t * bx + 3 * (1 - t) * t * t * cx + t ** 3 * dx, (1 - t) ** 3 * ay + 3 * (1 - t) ** 2 * t * by + 3 * (1 - t) * t * t * cy + t ** 3 * dy] as const;
    const [[x, y], [nx, ny]] = [at(i / 58), at(i / 58 + 0.01)];
    const long = Math.hypot(nx - x, ny - y) || 1;
    const [ux, uy, out] = [(nx - x) / long, (ny - y) / long, 1 + roll() * 6];
    return `M${x.toFixed(1)} ${y.toFixed(1)}l${(ux * 11 + uy * out).toFixed(1)} ${(uy * 11 - ux * out).toFixed(1)}`;
  }),
).join("");

/** Il dort sur le journal. Une ligne qui cloche, et l'oreille bouge ; une vraie panne, et l'œil s'ouvre. */
function Cat({ awake, twitch, className }: { awake: boolean; twitch: number; className?: string }) {
  const ease = "transition-[transform,opacity] duration-300 motion-reduce:transition-none";
  return (
    <svg viewBox="0 0 640 400" aria-hidden className={join("pointer-events-none overflow-visible", className)}>
      <path d="M536 214C592 206 616 250 600 296C588 330 566 342 560 366" fill="none" stroke="#1a1b18" strokeWidth="27" strokeLinecap="round" className="origin-[540px_214px] animate-[greffier-queue_5.2s_ease-in-out_infinite_alternate] motion-reduce:animate-none" />
      <g className="origin-[350px_241px] animate-[greffier-souffle_3.4s_ease-in-out_infinite_alternate] motion-reduce:animate-none">
        <path d="M150 241C148 176 196 112 292 92C396 72 512 92 552 166C570 202 564 241 556 241Z" fill="#1a1b18" />
        <path d={FUR} fill="none" stroke="#1a1b18" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M428 236C392 196 424 140 494 140M400 238C396 224 414 216 440 217M250 118c34-14 80-20 122-19M282 132c22-7 46-11 70-12M512 188c14 8 24 20 28 34" fill="none" stroke="#50524b" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g className={ease} style={{ transform: awake ? "translate(-3px,-9px) rotate(-3deg)" : "none", transformOrigin: "132px 220px" }}>
        <g className={join(ease, "origin-[90px_140px]")} style={{ transform: awake ? "rotate(-7deg)" : "rotate(-20deg) translateY(5px)" }}><path d="M72 148L58 78C82 84 106 100 118 116Z" fill="#1a1b18" /><path d="M76 132L70 94C84 100 96 108 104 118Z" fill="#6d6f66" /></g>
        <g key={twitch} className="origin-[182px_140px] animate-[greffier-oreille_620ms_ease-out] motion-reduce:animate-none"><path d="M150 114C164 98 186 84 208 80L200 152Z" fill="#1a1b18" /><path d="M166 116C176 106 188 98 198 95L192 134Z" fill="#6d6f66" /></g>
        <path d="M60 176C54 136 86 108 132 108C180 108 212 138 208 178C204 214 172 232 132 232C94 232 66 212 60 176Z" fill="#1a1b18" />
        <path d="M209 170C208 206 180 230 140 232" fill="none" stroke="#50524b" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M92 174q14 11 27 0" fill="none" stroke="#dedfda" strokeWidth="4" strokeLinecap="round" />
        <g className={ease} style={{ opacity: awake ? 0 : 1 }}><path d="M150 174q14 11 27 0" fill="none" stroke="#dedfda" strokeWidth="4" strokeLinecap="round" /></g>
        <g className={join(ease, "origin-[164px_172px]")} style={{ transform: awake ? "none" : "scaleY(0.06)", opacity: awake ? 1 : 0 }}><path d="M146 173q17-19 35 0-18 14-35 0z" fill="#f2b21d" /><ellipse cx="163" cy="171" rx="3.2" ry="8" fill="#1a1b18" /></g>
        <path d="M128 190h12l-6 7z" fill="#c98d84" />
        <path d="M134 197v5q-6 8-13 3M134 202q6 8 13 3" fill="none" stroke="#8b8d83" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M108 194L30 182M108 199L26 204M108 204L36 224" fill="none" stroke="#1a1b18" strokeWidth="1.8" />
        <path d="M160 194l56-8M160 200l58 4" fill="none" stroke="#6d6f66" strokeWidth="1.8" />
      </g>
      <path d="M82 241C64 241 62 220 82 217L120 216C136 218 136 241 120 241ZM142 241C126 241 126 220 142 217L180 216C198 218 198 241 180 241Z" fill="#1a1b18" />
      <path d="M94 227v11M106 227v11M154 227v11M166 227v11M131 224v14" fill="none" stroke="#50524b" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
const Shape = ({ level }: { level: number }) => <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 shrink-0" fill={level ? LEVELS[level]?.hue : "none"} stroke={LEVELS[level]?.hue} strokeWidth="3"><path d={LEVELS[level]?.d} /></svg>;

// --- Le journal ---------------------------------------------------------------
const ORDERS = [["0", "Les plus récentes"], ["1", "Les premières"]] as const;

function Journal({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const seen = useSeen(host, 0.15);
  const calm = useReducedMotion(host);
  const [text, setText] = useState("");
  const [more, setMore] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [order, setOrder] = useState<"0" | "1">("0");
  const [spot, setSpot] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  useEffect(() => {
    if (!playing || !seen || calm) return;
    const timer = window.setInterval(() => setMore((n) => Math.min(LOG.length - HOUR.length, n + 1)), 1300);
    return () => window.clearInterval(timer);
  }, [playing, seen, calm]);
  useTour(host, [
    [2200, () => setText("niveau:err")],
    [260, () => setText("niveau:erreur")],
    [2100, () => setSpot(38)],
    [1300, () => setText("niveau:erreur service:paiement")],
    [1300, () => setOrder("1")],
  ], 0.3);

  /** Les soixante dernières minutes : tout ce qui s'y est dit, et ce que le filtre en garde. */
  const { newest, start, inside, kept, minutes, words, wrong } = useMemo(() => {
    const live = LOG.slice(0, HOUR.length + more);
    const { keep, ...said } = sift(text);
    const from = Math.floor((live.at(-1)?.at ?? 0) / 60) - 59;
    const recent = live.filter(({ at }) => at >= from * 60);
    const count = (list: readonly Entry[]) => {
      const all = Array.from({ length: 60 }, () => [0, 0, 0]);
      for (const { at, level } of list) {
        const minute = all[Math.floor(at / 60) - from];
        if (minute) minute[level] = (minute[level] ?? 0) + 1;
      }
      return all;
    };
    const mine = recent.filter(keep);
    return { ...said, newest: live.at(-1), start: from, inside: recent, kept: mine, minutes: { all: count(recent), kept: count(mine) } };
  }, [more, text]);
  const top = Math.max(...minutes.all.map(heap));
  const open = pinned === null ? kept : kept.filter(({ at }) => Math.floor(at / 60) === pinned);
  const shown = (order === "0" ? open.slice(-9).reverse() : open.slice(0, 9)) as readonly Entry[];
  const wrongs = kept.filter(({ level }) => level === 2);
  const here = spot === null ? null : (minutes.kept[spot - start] ?? [0, 0, 0]);
  const awake = (text !== "" && wrongs.length > 0) || (here?.[2] ?? 0) > 3;
  const say = here && spot !== null ? `${clock(spot * 60).slice(0, 5)}\u00a0: ${heap(here)} ligne${heap(here) > 1 ? "s" : ""}, ${here[2]} erreur${(here[2] ?? 0) > 1 ? "s" : ""}` : "";
  const point = (event: PointerEvent<HTMLInputElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (event.pointerType === "mouse") setSpot(start + Math.min(59, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * 60))));
  };
  const lit = (line: string): ReactNode => {
    const from = words.map((word) => bare(line).indexOf(word)).find((at) => at >= 0) ?? -1;
    const long = words.find((word) => bare(line).includes(word))?.length ?? 0;
    return from < 0 ? line : <>{line.slice(0, from)}<mark className="bg-[#f2b21d] text-(--ink)">{line.slice(from, from + long)}</mark>{line.slice(from + long)}</>;
  };
  return (
    <div className="mx-auto max-w-(--wide)">
      {children}
      <div ref={host} id="demo" data-part="demo" className="relative mt-[9.5rem] scroll-mt-48 border-2 border-(--ink) bg-(--card) sm:mt-[12rem] lg:mt-10">
        <Cat awake={awake} twitch={newest?.level ? more : 0} className="absolute end-1 top-0 z-10 w-[min(21rem,86vw)] -translate-y-[60%] sm:w-[27rem] lg:end-3 lg:w-[36.5rem]" />
        <div className="flex items-center gap-2 border-b-2 border-(--ink) ps-4 pe-16 -outline-offset-6 outline-(--ink) has-[input:focus-visible]:outline-2 sm:pe-28">
          <Glyph name="search" className="size-6!" />
          <input value={text} onChange={(event) => setText(event.currentTarget.value)} aria-label="Filtrer le journal" placeholder="niveau:erreur ms>800 -service:images" autoComplete="off" spellCheck={false} className={join(CODE, "h-16 min-w-0 flex-1 bg-transparent px-1 text-[1rem] outline-none placeholder:text-(--soft) focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-8 sm:text-[1.1875rem]")} />
        </div>
        <div className="grid gap-x-8 gap-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pe-14 sm:pe-28">
            <Choice label="Filtres tout prêts" options={READY} value={READY.find(([one]) => one === text)?.[0] ?? ("?" as "")} onChange={(value) => { setText(value); setPinned(null); }} />
            <Act kind="bare" onClick={() => setPlaying((on) => !on)}><Glyph name={playing ? "pause" : "play"} />{playing ? "Arrêter le direct" : "Reprendre le direct"}</Act>
          </div>
          <p aria-live={playing && seen && !calm ? "off" : "polite"} className="min-h-7 text-[1.0625rem]">{wrong || <><b className="font-semibold tabular-nums">{spaced(kept.length)}</b> {kept.length > 1 ? "lignes" : "ligne"} sur {spaced(inside.length)}{wrongs.length ? <>, dont {wrongs.length} erreur{wrongs.length > 1 ? "s" : ""}. La première à {clock(wrongs[0]?.at ?? 0)}.</> : ". Aucune erreur."}</>}</p>
          <div>
            <div className="relative h-32 border-b-2 border-(--ink)">
              <span aria-hidden className="absolute inset-x-0 top-0 border-t border-(--line) text-[0.875rem] text-(--soft)">{top} lignes par minute</span>
              <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
                {minutes.all.map((parts, i) => {
                  const mine = minutes.kept[i] ?? [];
                  let y = 100;
                  const minute = start + i;
                  return (
                    <g key={i}>
                      {(minute === spot || minute === pinned) && <rect x={i * 10 - 0.5} width="10" height="100" fill="#1a1b18" opacity={minute === pinned ? 0.2 : 0.1} />}
                      <rect x={i * 10} width="8.4" y={100 - (100 * heap(parts)) / top} height="100" fill="#cfd1c8" />
                      {mine.map((many, level) => { const high = (100 * many) / top; y -= high; return many > 0 && <rect key={level} x={i * 10} width="8.4" y={y} height={Math.max(1.2, high - (level < 2 ? 0.8 : 0))} fill={LEVELS[level]?.hue} />; })}
                    </g>
                  );
                })}
              </svg>
              <input type="range" min={start} max={start + 59} value={spot ?? start + 59} onChange={(event) => setSpot(event.currentTarget.valueAsNumber)} onPointerMove={point} onPointerLeave={() => setSpot(null)} onClick={() => setPinned((old) => (old === spot ? null : spot))} onKeyDown={(event) => event.key === "Enter" && setPinned((old) => (old === spot ? null : spot))} aria-label="Minute du journal, Entrée pour n’ouvrir que celle-ci" aria-valuetext={say || "aucune minute"} className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0" />
              <span aria-hidden className="pointer-events-none absolute -inset-1 peer-focus-visible:outline-2 peer-focus-visible:outline-(--ink)" />
            </div>
            <p aria-hidden className="mt-1.5 flex justify-between text-[0.9375rem] text-(--soft) tabular-nums">{[0, 15, 30, 45, 59].map((shift) => <span key={shift}>{clock((start + shift) * 60).slice(0, 5)}</span>)}</p>
            <div className="mt-2 flex min-h-11 flex-wrap items-center gap-x-5 gap-y-1 text-[0.9375rem]">
              {LEVELS.map(({ name, many }, level) => <span key={name} className="flex items-center gap-1.5"><Shape level={level} />{many} <b className="font-semibold tabular-nums">{spaced(kept.filter((one) => one.level === level).length)}</b></span>)}
              <span className="flex items-center gap-1.5"><span aria-hidden className="size-3.5 bg-[#cfd1c8]" />écartées par le filtre</span>
              <span className="ms-auto">{pinned === null ? say : <Act kind="bare" onClick={() => setPinned(null)}>Rouvrir toute l’heure</Act>}</span>
            </div>
          </div>
          <Choice label="Ordre des lignes" options={ORDERS} value={order} onChange={setOrder} />
        </div>
        <ul aria-label="Les lignes" className={join(CODE, "min-h-[25.75rem] border-t border-(--line) text-[0.9375rem] max-[359px]:text-[0.875rem]")}>
          {shown.map((entry) => (
            <li key={entry.at} className="border-b border-(--line) transition-[opacity] duration-300 starting:opacity-0">
              <button type="button" onClick={() => setText(`service:${entry.service} niveau:${LEVELS[entry.level]?.name}`)} onMouseEnter={() => setSpot(Math.floor(entry.at / 60))} style={{ boxShadow: entry.level === 2 ? "inset 5px 0 0 #b3261e" : undefined }} className={join(RING, "grid min-h-11 w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-2 px-4 py-1.5 max-[359px]:gap-x-1.5 max-[359px]:px-2.5 text-start outline-offset-[-3px]! hover:bg-(--paper) sm:grid-cols-[4.75rem_6.5rem_1fr] sm:gap-x-3 sm:px-5 lg:grid-cols-[5rem_7.5rem_7rem_6rem_1fr]")}>
                <span className="text-(--soft) tabular-nums">{clock(entry.at)}</span>
                <span className="flex items-center gap-2"><Shape level={entry.level} />{LEVELS[entry.level]?.name}</span>
                <span>{entry.service}</span>
                <span className="text-end tabular-nums max-lg:hidden">{spaced(entry.ms)}&nbsp;ms</span>
                <span className={join("col-span-3 lg:col-span-1", entry.level === 2 && "font-bold")}>{lit(entry.text)}</span>
              </button>
            </li>
          ))}
          {!shown.length && <li className="px-5 py-10 font-(family-name:--display) text-[1.0625rem]">Aucune ligne. Ouvrez le filtre, ou changez de minute.</li>}
        </ul>
      </div>
    </div>
  );
}

// --- Tout garder ---------------------------------------------------------------
const STAMP = (at: number) => new Date(Date.UTC(2026, 10, 12, 10) + at * 1000).toISOString();
const PLAIN = HOUR.map((e) => `${STAMP(e.at)} niveau=${LEVELS[e.level]?.name} service=${e.service} ms=${e.ms} statut=${e.status} "${e.text}"`).join("\n");
/** Les mêmes lignes, rangées par colonne : les valeurs qui se ressemblent se touchent, elles se tassent mieux. */
const RANGED = [HOUR.map((e, i) => Math.round((e.at - (HOUR[i - 1]?.at ?? 0)) * 1000)), HOUR.map((e) => e.level), HOUR.map((e) => e.service), HOUR.map((e) => e.ms), HOUR.map((e) => e.status), HOUR.map((e) => e.text)].map((column) => column.join("\n")).join("\n");
const weigh = async (text: string) => (await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()).byteLength;
const RATES = [1, 2, 5, 10, 20, 50, 100];

function Sieve() {
  const host = useRef<HTMLDivElement>(null);
  const seen = useSeen(host, 0.2);
  const [step, setStep] = useState(3);
  const [sizes, setSizes] = useState<readonly number[]>([]);
  useEffect(() => {
    if (!seen || sizes.length || typeof CompressionStream === "undefined") return;
    let off = false;
    void Promise.all([weigh(PLAIN), weigh(RANGED)]).then((both) => !off && setSizes([new TextEncoder().encode(PLAIN).length, ...both]));
    return () => {
      off = true;
    };
  }, [seen, sizes.length]);
  const rate = RATES[step] ?? 1;
  const [ticks, left, spared] = useMemo(() => {
    const paths = ["", "", "", ""];
    let errors = 0;
    let first = false;
    HOUR.forEach((entry, i) => {
      const stays = dice(i * 7919 + 13)() < 1 / rate;
      const [x, y] = [(i % 100) * 10 + 5, Math.floor(i / 100) * 17 + 8];
      const slot = stays ? entry.level : 3;
      paths[slot] += stays ? `M${x} ${y - 6}v12` : `M${x} ${y - 0.6}v1.2`;
      if (stays && entry.level === 2) errors++;
      if (entry.at === CAUSE) first = stays;
    });
    return [paths, errors, first] as const;
  }, [rate]);
  const all = HOUR.filter(({ level }) => level === 2).length;
  const cause = HOUR.findIndex(({ at }) => at === CAUSE);
  const most = sizes[0] ?? 1;
  return (
    <Part name="extra" tone="tint">
      <div ref={host} className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr] lg:items-end">
        <Title>Ne garder qu’une ligne sur dix, c’est jeter celle qu’il fallait</Title>
        <Lead>Pour payer moins, on échantillonne. Chaque trait est une ligne de l’heure ci-dessus. Serrez le tamis, et cherchez la première erreur, celle qui explique les autres.</Lead>
      </div>
      <Dial className="mt-9 max-w-md" label="On garde une ligne sur" shown={String(rate)} value={step} min={0} max={6} onChange={setStep} />
      <svg viewBox="0 0 1000 292" role="img" aria-label={`${HOUR.length} lignes, une sur ${rate} gardée. Il reste ${left} erreur${left > 1 ? "s" : ""} sur ${all}. La première est ${spared ? "gardée" : "perdue"}.`} className="mt-4 w-full overflow-visible" fill="none" strokeLinecap="round" strokeWidth="3">
        <path d={ticks[3]} stroke="#6b6e64" /><path d={ticks[0]} stroke="#a9ada0" /><path d={ticks[1]} stroke="#f2b21d" strokeWidth="4" /><path d={ticks[2]} stroke="#ff7a6b" strokeWidth="6" />
        <circle cx={(cause % 100) * 10 + 5} cy={Math.floor(cause / 100) * 17 + 8} r="15" stroke="#f1f2ed" strokeWidth="3" strokeDasharray={spared ? undefined : "5 7"} />
      </svg>
      <p aria-live="polite" className="mt-5 text-[clamp(1.25rem,2.3vw,1.75rem)] leading-snug">Il reste {left} erreur{left > 1 ? "s" : ""} sur {all}. {spared ? "La première est encore là\u00a0: le certificat a expiré." : "La première, cerclée, a disparu\u00a0: on voit la panne, plus sa cause."}</p>
      <div className="mt-14 grid gap-x-16 gap-y-6 border-t border-(--line) pt-10 lg:grid-cols-[1fr_1.25fr]">
        <p className="max-w-[26em] text-[1.125rem] leading-relaxed">Greffier garde tout, parce qu’un journal se tasse très bien. <span className="text-(--soft)">Votre navigateur vient de compresser cette heure pour de vrai, avec gzip&nbsp;: en l’état, puis rangée par colonne.</span></p>
        <dl className="grid gap-4">
          {["Telle quelle", "Compressée", "Rangée par colonne, puis compressée"].map((name, i) => (
            <div key={name}>
              <dt className="flex justify-between gap-4"><span>{name}</span><span className="font-semibold tabular-nums">{sizes[i] ? `${(sizes[i] / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ko` : "…"}</span></dt>
              <dd aria-hidden className="mt-1.5 h-4"><span style={{ width: `${((sizes[i] ?? 0) / most) * 100}%` }} className="block h-full rounded-e-[3px] bg-(--ink) transition-[width] duration-1000 ease-out motion-reduce:transition-none" /></dd>
            </div>
          ))}
        </dl>
      </div>
    </Part>
  );
}

/** Une demande, suivie d'un service à l'autre. Un seul axe, en millisecondes. */
const TRACE = [["la commande", 0, 3214], ["panier", 18, 44], ["paiement", 70, 3050], ["la banque", 96, 3004], ["courriel", 3130, 60]] as const;
const BURST = HOUR.filter(({ at, level, service }) => level === 2 && service === "paiement" && Math.floor(at / 60) === 38).length;
const slip = "border border-(--line) bg-(--card) p-5 sm:p-6";

export function GreffierPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-8"><path d="M3 3l6 4.5h6L21 3v10.5C21 18.5 17 22 12 22s-9-3.5-9-8.5z" className="fill-(--ink)" /><path d="M6.5 13.5q2 1.6 4 0" className="fill-none stroke-(--paper) stroke-[1.8px]" strokeLinecap="round" /><path d="M13.5 13.5q2.2-2.8 4.5 0-2.3 2-4.5 0z" fill="#f2b21d" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="greffier" precedence="low">{"@keyframes greffier-souffle{to{transform:scale(1.004,1.028)}}@keyframes greffier-queue{0%{transform:rotate(3deg)}60%{transform:rotate(-5deg)}100%{transform:rotate(-1deg)}}@keyframes greffier-oreille{0%,100%{transform:none}18%{transform:rotate(17deg)}38%{transform:rotate(-7deg)}58%{transform:rotate(11deg)}}"}</style>
      <NavTabs name="Greffier" mark={mark} links={[["Le journal", "#demo"], ["Son métier", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Lui confier un journal", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-x-clip px-5 pt-10 pb-(--air) sm:px-8 lg:px-12 lg:pt-14">
          <Journal>
            <h1 className="max-w-[12em] font-(family-name:--display) text-[clamp(1.9rem,4.8vw,4.25rem)] leading-[1.04] font-(--title-weight) tracking-[-0.085em]">Il ne dort que d’une oreille</h1>
            <Lead className="mt-5 max-w-[27em]!">Greffier note tout ce que disent vos serveurs, et n’en perd pas une ligne. Quand quelque chose cloche, il ouvre l’œil et vous montre laquelle.</Lead>
            <p className="mt-6"><Go href="#debut">Lui confier un journal</Go></p>
          </Journal>
        </section>
        <Sieve />
        <Rows
          title="Ce qu’il fait quand il ne dort pas"
          items={[
            { title: "Il vous réveille avec la bonne ligne", text: "Pas un graphique rouge\u00a0: la première erreur, son heure, et ce qui a changé juste avant. Le reste attend dans le journal.", figure: <div className={slip}><p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Shape level={2} />Paiement, {clock(CAUSE).slice(0, 5)}</p><p className="mt-3 leading-relaxed">{BURST} erreurs en une minute, contre une ou deux par heure d’habitude. La première&nbsp;: «&nbsp;{LOG.find(({ at }) => at === CAUSE)?.text}&nbsp;».</p><p className="mt-4 border-t border-(--line) pt-4 text-(--soft)">Envoyé une seule fois, à Mireille, qui est d’astreinte.</p></div> },
            { title: "Il suit une demande jusqu’au bout", text: "Une commande traverse quatre services. Greffier recoud leurs lignes, et l’attente se voit d’un coup d’œil.", figure: <dl className={join(slip, "grid gap-3")}>{TRACE.map(([name, from, long]) => <div key={name} className="grid grid-cols-[6.5rem_1fr_4.75rem] items-center gap-3"><dt>{name}</dt><dd aria-hidden className="h-4 bg-(--paper)"><span className={join("block h-full", name === "la banque" ? "bg-[#b3261e]" : "bg-(--ink)")} style={{ marginInlineStart: `${(from / 3214) * 100}%`, width: `${Math.max(1, (long / 3214) * 100)}%` }} /></dd><dd className="text-end tabular-nums">{spaced(long)}&nbsp;ms</dd></div>)}</dl> },
            { title: "Il range vos champs sans qu’on lui dise", text: "Une nouvelle clé apparaît dans vos lignes\u00a0? Elle devient une colonne, tout de suite, pour hier aussi.", figure: <div className={join(slip, "grid gap-4")}><pre className={join(CODE, "overflow-x-auto text-[0.9375rem] leading-relaxed [scrollbar-width:thin]")}>{'{ "client": { "ville": "Brest" },\n  "remise": 0.1, "neuf": true }'}</pre><ul className="flex flex-wrap gap-2 border-t border-(--line) pt-4">{[["client.ville", "texte"], ["remise", "nombre"], ["neuf", "oui ou non"]].map(([name, kind]) => <li key={name} className="border border-(--ink) px-3 py-1.5"><b className="font-semibold">{name}</b> <span className="text-(--soft)">{kind}</span></li>)}</ul></div> },
          ]}
        />
        <ProofLedger
          tone="card"
          title="Au greffe, cette année"
          heads={["Qui", "Ce qu’il note", "Ce qu’il a trouvé"]}
          rows={[
            ["Quincaille & Co", "La boutique, les entrepôts et trois robots très bavards.", "Un robot qui commandait la nuit"],
            ["Trains du Val", "Les portes, les quais, les annonces. Quatre cents gares.", "Une horloge en retard de 40\u00a0s"],
            ["Clinique Aubépine", "Les accès aux dossiers, gardés dix ans comme l’exige leur règlement.", "Rien, et c’est écrit"],
            ["Studio Marmotte", "Un jeu en ligne, un samedi soir.", "La porte dérobée d’un tricheur"],
          ]}
          note="Exemples&nbsp;: ces maisons et leurs trouvailles sont imaginaires."
        />
        <PlanMeter
          title="Au poids du journal, rien d’autre"
          lead="Ni au nombre de serveurs, ni au nombre de curieux. Vous savez le prix avant de le demander."
          dial={{ label: "Vos serveurs parlent", min: 1, max: 200, from: 20, show: (value) => `${value}\u00a0Go par jour` }}
          price={(value) => `${spaced(Math.round(value * 30 * 0.28))}\u00a0€`}
          lines={(value) => [["Reçu dans le mois", `${spaced(value * 30)}\u00a0Go`], ["Une fois rangé, treize fois moins", `${spaced(Math.round((value * 30) / 13))}\u00a0Go`], ["Gardé", "un an"], ["Lignes jetées", "aucune"]]}
          act="Lui confier un journal"
          note="28 centimes le gigaoctet reçu, pour un mois de trente jours. Treize fois&nbsp;: c’est le rapport mesuré plus haut sur l’heure d’exemple. Le vôtre dépendra de vos lignes."
        />
        <FaqStack
          title="Interrogatoire"
          items={[
            ["Pourquoi un chat\u00a0?", "En argot, un greffier est un chat\u00a0: il a des griffes, et il a toujours l’air de tout noter."],
            ["Combien de temps entre l’événement et la recherche\u00a0?", "Une à deux secondes. La ligne qui vient d’arriver répond au filtre comme les autres."],
            ["Et les données personnelles\u00a0?", "Vous dites quelles clés masquer. Elles sont noircies avant d’être écrites, pas après\u00a0: personne ne peut les relire, nous compris."],
            ["Faut-il changer nos programmes\u00a0?", "Non, s’ils écrivent déjà quelque part. Greffier lit OpenTelemetry, syslog, et le JSON le plus mal tenu."],
          ]}
        />
        <EndQuiet title="Dormez, il écoute" act={["Lui confier un journal", "#haut"]} />
      </main>
      <FootColophon name="Greffier" mark={mark} links={[["Le journal", "#demo"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration&nbsp;: Greffier, ses clients, ses tarifs et le journal de la boutique sont imaginaires. Le filtre, le tamis et la compression travaillent vraiment, dans votre navigateur. Le mot d’argot, lui, est authentique." />
    </div>
  );
}
