"use client";

import "@fontsource-variable/martian-mono/wdth.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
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

/** Des onglets de chemise cartonnée : celui de l'action dépasse. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
      </div>
    </Part>
  );
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Vrai tant qu'une part de l'élément est à l'écran. */
function useSeen(host: RefObject<Element | null>, part = 0.35): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: enough(el, part) });
    watch.observe(el);
    return () => watch.disconnect();
  }, [host, part]);
  return seen;
}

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
    let finger: globalThis.PointerEvent | null = null;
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
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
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
