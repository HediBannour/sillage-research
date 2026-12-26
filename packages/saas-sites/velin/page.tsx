"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Columns } from "../kit/features";
import { RING, TONES, dressed, join, type Look } from "../kit/look";
import { NavSplit, type Way } from "../kit/nav";
import { Choice, Flip, Go, Lead, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#efe7e6",
  card: "#f8f3f2",
  ink: "#3a1420",
  soft: "#6f4c55",
  line: "#d6c4c4",
  tint: "#7a2f45",
  onTint: "#fff6f4",
  display: "'EB Garamond Variable', Garamond, serif",
  text: "'EB Garamond Variable', Garamond, serif",
  round: 2,
  press: 2,
  weight: 500,
  track: -0.025,
  lead: 1,
  size: 4.25,
};

const LINKS: readonly Way[] = [["Les habits", "#demo"], ["Le soin", "#fonctions"], ["Les formats", "#formats"], ["Le prix", "#tarifs"]];

/** La feuille à contre-jour : vergeures, pontuseaux, épair, et une lampe derrière. Tout se mesure en pixels CSS. */
const PAPER = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uLamp;
uniform float uDpr;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; part *= .5; }
  return sum;
}
void main() {
  vec2 p = gl_FragCoord.xy / uDpr, size = uRes / uDpr;
  // Le bord frangé : la pâte a débordé du cadre.
  float edge = 16. + 26. * cloud(vec2(p.x * .011, 3.)) + 5. * noise(vec2(p.x * .17, 9.));
  float sheet = smoothstep(edge - 1., edge + 2., p.y);
  float pulp = cloud(p * vec2(.019, .025)) - .48;
  float hair = noise(p * vec2(.42, .95)) - .5;
  float laid = sin((p.y + 2. * noise(p * vec2(.006, .05))) * 6.2832 / 5.);
  float gap = (abs(fract(p.x / 112.) - .5)) * 112.;
  float chain = exp(-gap * gap / 1.3) - .5 * exp(-gap * gap / 170.);
  vec2 far = p - uLamp * size;
  float reach = clamp(size.x, 520., 1300.);
  float glow = exp(-dot(far, far) / pow(reach * .25, 2.));
  float light = .16 + .5 * exp(-length(far) / (reach * .5)) + .5 * glow;
  light += (.05 * laid + .15 * chain + .5 * pulp + .09 * hair) * (.22 + .85 * light);
  vec3 c = mix(vec3(.82, .73, .73), vec3(.935, .875, .855), smoothstep(.05, .62, light));
  c = mix(c, vec3(.985, .945, .885), smoothstep(.5, 1.05, light));
  c *= 1. - .1 * (1. - smoothstep(edge, edge + 7., p.y));
  vec3 page = vec3(.937, .906, .902) * (1. - .13 * smoothstep(edge - 20., edge, p.y));
  color = vec4(mix(page, c, sheet), 1.);
}`;

type Wire = "jug" | "crown" | "shield" | "grape" | "cross";
const berries = [5, 4, 3, 2, 1].flatMap((many, row) => Array.from({ length: many }, (_, i) => `M${50 - (many - 1) * 6.3 + i * 12.6 - 6} ${43 + row * 10.9}a6 6 0 1012 0a6 6 0 10-12 0`)).join("");
/** Les fils de laiton que l'on cousait sur la forme à papier. */
const WIRES: Record<Wire, string> = {
  grape: `${berries}M50 36c0-8-1-13-3-19M33 14c11 5 23 6 36 1M47 25C41 13 27 10 17 19c5 2 6 5 4 10 5-2 9 0 10 6 3-6 9-7 16-10zM47 25c-9-3-17-3-25-1M52 24c8-6 20-5 21 3s-9 8-10 2 9-9 17-4`,
  cross: "M50 8a42 42 0 100 84 42 42 0 000-84zM50 13a37 37 0 100 74 37 37 0 000-74zM29 42v28M25 42h8M25 70h8M41 42v28M59 42v28M37 42h8M55 42h8M37 70h8M55 70h8M41 56h18M50 56V22M43 30h14M77 47c-1-5-11-7-12 0s12 7 12 15-12 9-13 2",
  crown: "M20 74l-8-38 20 15 18-30 18 30 20-15-8 38zM20 80h60M20 88h60M20 74v14M80 74v14M12 30a3 3 0 100 6 3 3 0 000-6zM50 14a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM88 30a3 3 0 100 6 3 3 0 000-6zM50 60l5 7-5 7-5-7zM32 64a3 3 0 100 6 3 3 0 000-6zM68 64a3 3 0 100 6 3 3 0 000-6z",
  shield: "M18 12h64v38c0 23-15 34-32 42-17-8-32-19-32-42zM23 17h54v33c0 19-12 29-27 36-15-7-27-17-27-36zM23 56l27-19 27 19M23 64l27-19 27 19M37 24a5 5 0 100 10 5 5 0 000-10zM63 24a5 5 0 100 10 5 5 0 000-10zM50 62a5 5 0 100 10 5 5 0 000-10z",
  jug: "M36 34h28v6H36zM39 40c-18 14-18 36-3 46h28c15-10 15-32-3-46M34 86h32v6H34zM66 48c16-6 22 20 4 28M36 34c2-6 6-8 14-8s12 2 14 8M50 26V12M44 17h12M33 60h34M33 66h34",
};
function Filigrane({ wire, className, children }: { wire: Wire; className?: string; children?: ReactNode }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={join("overflow-visible fill-none [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={WIRES[wire]} />
      {children}
    </svg>
  );
}

const START = `Le dîner des tilleuls
Samedi 19 juin, à vingt heures
Chez Odile, au bout du chemin du Lavoir
Nous mangerons dehors, quoi qu’en dise le ciel. Venez avec une chaise, un pull, et quelqu’un que nous ne connaissons pas encore.
20\u00a0h On cherche les allumettes
21\u00a0h La grande table, les petites histoires
23\u00a0h Quelqu’un chante, c’est inévitable`;
/** Le texte nu, rangé : un titre, deux lignes courtes, des heures, le reste. */
function sorted(raw: string) {
  const [title = "Sans titre", ...rest] = raw.split("\n").map((line) => line.trim()).filter(Boolean);
  const hours: (readonly [string, string])[] = [];
  const plain: string[] = [];
  for (const line of rest) {
    const found = /^(\d{1,2}(?:\s?h(?:\s?[0-5]\d)?|(?::[0-5]\d)?\s?[ap]m|:[0-5]\d))\s+(.+)$/i.exec(line);
    if (found) hours.push([(found[1] ?? "").trim(), found[2] ?? ""]);
    else plain.push(line);
  }
  const brief = plain.filter((line) => line.length < 48).slice(0, 2);
  return { title, hours, brief, body: plain.filter((line) => !brief.includes(line)).join(" ") };
}
type Words = ReturnType<typeof sorted>;

type Habit = "letter" | "poster" | "program" | "notebook";
interface Cut {
  name: string;
  /** Marges en neuvièmes de la page : haut, droite, bas, gauche. */
  edge: readonly [number, number, number, number];
  /** Ce qui déborde du bloc dans la marge de droite, en neuvièmes aussi. */
  out?: number;
  sheet: string;
  inner: string;
  /** Titre, première ligne, seconde ligne, texte, heures. */
  parts: readonly [string, string, string, string, string];
}
const CUTS: Record<Habit, Cut> = {
  letter: {
    name: "Lettre",
    edge: [1, 2, 2, 1],
    sheet: "bg-[#fcf9f5] text-[#3a1420]",
    inner: "content-start [grid-template-areas:'d'_'w'_'t'_'b'_'h']",
    parts: ["mt-[11cqw] text-[5cqw] leading-[1.15]", "text-end text-[3.3cqw] italic", "text-end text-[3.3cqw] italic", "mt-[3.4cqw] indent-[5cqw] text-[3.5cqw] leading-[1.45]", "mt-[3.4cqw] gap-[0.6cqw] text-[3.5cqw]"],
  },
  poster: {
    name: "Affiche",
    edge: [0.5, 0.5, 0.5, 0.5],
    sheet: "bg-[#7a2f45] text-[#fff6f4]",
    inner: "grid-cols-[1.15fr_1fr] grid-rows-[1fr_auto_auto] gap-x-[4cqw] [grid-template-areas:'t_t'_'d_w'_'b_h']",
    parts: ["text-[length:var(--fit)] leading-[0.8] font-[800] tracking-[-0.045em]", "border-t-[0.7cqw] pt-[2cqw] text-[6.4cqw] leading-[0.95] font-[700] tracking-[-0.02em]", "border-t-[0.7cqw] pt-[2cqw] text-[4.4cqw] leading-[1.05]", "mt-[4cqw] text-[2.7cqw] leading-[1.3]", "mt-[4cqw] gap-[0.5cqw] text-[2.7cqw] leading-[1.3]"],
  },
  program: {
    name: "Programme",
    edge: [1, 1, 1, 1],
    sheet: "bg-[#dce1c3] text-[#3a1420] before:absolute before:inset-[3.4cqw] before:border-[0.7cqw] before:border-current after:absolute after:inset-[5cqw] after:border-[0.25cqw] after:border-current",
    inner: "content-between text-center [grid-template-areas:'d'_'t'_'w'_'h'_'b']",
    parts: ["text-[11.4cqw] leading-[0.92] italic tracking-[-0.03em]", "text-[3.6cqw]", "text-[3.6cqw]", "px-[6cqw] text-[3cqw] leading-[1.35] italic", "gap-[1.8cqw] border-y-[0.25cqw] py-[3.6cqw] text-[3.6cqw] leading-[1.2] [&_b]:block [&_b]:text-[2.9cqw] [&_b]:font-normal [&_b]:italic"],
  },
  notebook: {
    name: "Carnet",
    edge: [1, 2, 2, 1],
    out: 1.7,
    sheet: "bg-[#f3e4df] text-[#3a1420]",
    inner: "grid-cols-[6fr_1.7fr] content-start gap-x-[2.4cqw] [grid-template-areas:'d_d'_'t_t'_'b_h'_'w_w']",
    parts: ["mt-[5cqw] text-[7.4cqw] leading-none tracking-[-0.02em]", "text-[2.9cqw] italic", "mt-[4cqw] text-[2.9cqw] italic", "mt-[5cqw] text-[4.05cqw] leading-[1.32] first-letter:float-start first-letter:pe-[1.2cqw] first-letter:pt-[1.1cqw] first-letter:text-[17cqw] first-letter:leading-[0.68] first-letter:text-[#7a2f45]", "mt-[5cqw] content-start gap-[1.8cqw] text-[2.45cqw] leading-[1.2] italic [&_b]:block"],
  },
};
const HABITS: readonly Habit[] = ["letter", "poster", "program", "notebook"];
const AREAS = ["[grid-area:t]", "[grid-area:d]", "[grid-area:w]", "[grid-area:b] hyphens-auto text-wrap", "[grid-area:h] grid"] as const;

/** Une page habillée. Tout s'y compte en part de sa largeur : la grande et la petite sont le même dessin. */
function Dressing({ habit, words, tall }: { habit: Habit; words: Words; tall: number }) {
  const { edge, out = 0, inner, parts } = CUTS[habit];
  const [top, right, bottom, left] = edge;
  // Le corps de l'affiche : le mot le plus long touche presque les deux marges, puis on descend tant que le titre dépasse.
  const long = words.title.split(/\s+/);
  let fit = Math.min(30, 88 / (Math.max(3, ...long.map((word) => word.length)) * 0.43));
  const lines = () => long.reduce(([row, used], word) => (used + word.length + 1 > 88 / (fit * 0.43) ? [row + 1, word.length] : [row, used + word.length + 1]) as [number, number], [1, 0] as [number, number])[0];
  while (fit > 6 && lines() * fit * 0.8 > tall * 88 - 40) fit -= 0.5;
  const line = (at: number, text: ReactNode) => text && <div data-m={at} className={join("min-w-0", AREAS[at], parts[at])}>{text}</div>;
  return (
    <div style={{ inset: `${top * 11.111}% ${(right - out) * 11.111}% ${bottom * 11.111}% ${left * 11.111}%`, "--fit": `${fit}cqw` } as CSSProperties} className={join("absolute grid", inner)}>
      {line(1, words.brief[0])}
      {line(0, words.title)}
      {line(2, words.brief[1])}
      {line(3, words.body)}
      {line(4, words.hours.length > 0 && words.hours.map(([hour, what], n) => <p key={n}><b className="font-[600]">{hour}</b> {what}</p>))}
    </div>
  );
}

type Size = "a4" | "grape" | "cross";
const SIZES: Record<Size, readonly [string, number, number]> = { a4: ["A4", 210, 297], grape: ["Raisin in-quarto", 250, 325], cross: ["Jésus in-octavo", 190, 280] };

function Fitting() {
  const host = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, readonly [number, number, number]> | null>(null);
  const [raw, setRaw] = useState(START);
  const [habit, setHabit] = useState<Habit>("letter");
  const [size, setSize] = useState<Size>("grape");
  const [traced, setTraced] = useState(false);
  const words = sorted(raw);
  const [, wide, high] = SIZES[size];
  const { edge, sheet: cloth } = CUTS[habit];
  const mm = edge.map((part, i) => Math.round(((i % 2 ? wide : high) / 9) * part));

  const measure = () => {
    const frame = sheet.current?.getBoundingClientRect();
    const all = [...(sheet.current?.querySelectorAll<HTMLElement>("[data-m]") ?? [])];
    return new Map(all.map((el) => {
      const box = el.getBoundingClientRect();
      return [el.dataset.m ?? "", [box.left - (frame?.left ?? 0), box.top - (frame?.top ?? 0), Number.parseFloat(getComputedStyle(el).fontSize)]] as const;
    }));
  };
  const dress = (next: Habit) => {
    before.current = measure();
    setHabit(next);
  };
  // Les mêmes mots glissent d'un habit à l'autre : chacun part d'où il était, à la taille qu'il avait.
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Un glissement encore en cours fausserait la mesure de l'arrivée.
    sheet.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => el.getAnimations().forEach((one) => one.cancel()));
    const now = measure();
    sheet.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => {
      const from = old.get(el.dataset.m ?? "");
      const to = now.get(el.dataset.m ?? "");
      if (from && to) el.animate([{ transformOrigin: "0 0", transform: `translate(${from[0] - to[0]}px, ${from[1] - to[1]}px) scale(${from[2] / to[2]})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 700, easing: "cubic-bezier(0.3, 0.9, 0.2, 1)" });
    });
  }, [habit]);
  useTour(host, [[1300, () => dress("poster")], [2000, () => dress("program")], [2000, () => dress("notebook")], [1700, () => setTraced(true)], [2400, () => { setTraced(false); dress("letter"); }]], 0.3);

  return (
    <section ref={host} id="demo" data-part="demo" className="scroll-mt-4 px-5 pt-16 pb-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-12 lg:grid-cols-[21rem_1fr] lg:gap-16">
        <div>
          <Title className="text-[3.25rem]!">Un texte,<br />quatre habits</Title>
          <Lead className="mt-5">Écrivez comme cela vient, une idée par ligne. Pour le reste, choisissez sur le cintre.</Lead>
          <label className="mt-8 block text-[1.0625rem] font-semibold">
            Le texte, tout nu
            <textarea value={raw} onChange={(e) => setRaw(e.currentTarget.value)} rows={11} maxLength={480} spellCheck={false} className={join(RING, "mt-2 block w-full resize-none border border-(--soft) bg-(--card) p-4 text-[1.0625rem] leading-[1.45] font-normal text-wrap")} />
          </label>
          <Choice label="Format de la page" options={(["a4", "grape", "cross"] as const).map((key) => [key, SIZES[key][0]] as const)} value={size} onChange={setSize} className="mt-5" item="px-3!" />
          <Flip label="Montrer le tracé des marges" on={traced} onChange={setTraced} className="mt-3" />
        </div>
        <div className="grid min-w-0 content-start justify-center gap-6 sm:grid-cols-[minmax(0,36rem)_7rem] sm:gap-9">
          <div>
            <div ref={sheet} style={{ aspectRatio: `${wide} / ${high}` }} className={join("@container relative w-full overflow-hidden shadow-[0_2px_3px_rgb(58_20_32/0.12),0_40px_70px_-40px_rgb(58_20_32/0.6)] transition-[background-color,color] duration-700 motion-reduce:transition-none", cloth)}>
              <Dressing habit={habit} words={words} tall={high / wide} />
              <svg viewBox="0 0 90 90" preserveAspectRatio="none" aria-hidden className={join("absolute inset-0 size-full fill-none stroke-current stroke-1 transition-opacity duration-500 motion-reduce:transition-none", traced ? "opacity-100" : "opacity-0")}>
                <path vectorEffect="non-scaling-stroke" className="opacity-30" d={`${[10, 20, 30, 40, 50, 60, 70, 80].map((at) => `M${at} 0V90M0 ${at}H90`).join("")}M0 0L90 90${edge[1] === edge[3] ? "M90 0L0 90" : ""}`} />
                <rect vectorEffect="non-scaling-stroke" x={edge[3] * 10} y={edge[0] * 10} width={90 - (edge[1] + edge[3]) * 10} height={90 - (edge[0] + edge[2]) * 10} className="stroke-2" />
              </svg>
            </div>
            <p aria-live="polite" className="mt-5 text-[1.0625rem] text-(--soft)">{wide} × {high}&nbsp;mm. Marges&nbsp;: {mm[3]} à gauche, {mm[0]} en haut, {mm[1]} à droite, {mm[2]} en bas.</p>
          </div>
          {/* Le cintre : quatre vraies pages, réduites. */}
          <div role="group" aria-label="Habit de la page" className="grid grid-cols-4 content-start gap-3 max-sm:order-first sm:grid-cols-1 sm:gap-4">
            {HABITS.map((key) => (
              <button key={key} type="button" aria-pressed={key === habit} onClick={() => dress(key)} className={join(RING, "group cursor-pointer text-center text-[1.0625rem] max-[24rem]:text-[0.875rem]")}>
                <span aria-hidden style={{ aspectRatio: `${wide} / ${high}` }} className={join("@container relative block w-full overflow-hidden transition-[translate,box-shadow] duration-300 motion-reduce:transition-none", CUTS[key].sheet, key === habit ? "shadow-[0_0_0_2px_var(--paper),0_0_0_4px_var(--ink)]" : "shadow-[0_8px_16px_-10px_rgb(58_20_32/0.6)] group-hover:-translate-y-1")}>
                  <Dressing habit={key} words={words} tall={high / wide} />
                </span>
                <span className={join("mt-2 block", key === habit ? "font-semibold underline underline-offset-4" : "text-(--soft)")}>{CUTS[key].name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const SHEETS: readonly (readonly [Wire, string, string, number, number])[] = [
  ["jug", "pot", "Un pot", 31, 40],
  ["crown", "couronne", "Une couronne", 36, 46],
  ["shield", "écu", "Un écu", 40, 52],
  ["grape", "raisin", "Un raisin", 50, 65],
  ["cross", "jésus", "Un jésus", 56, 76],
];
/** Nombre de plis, ce que dit le bouton, combien de fois, et le nom de métier. */
const FOLDS = [["0", "À plat", "", "in-plano"], ["1", "Un pli", "une fois", "in-folio"], ["2", "Deux plis", "deux fois", "in-quarto"], ["3", "Trois plis", "trois fois", "in-octavo"]] as const;

/** Cinq formats français, à l'échelle. On en lève un devant la lampe, on le plie, la taille de la page se calcule. */
function Mill() {
  const [held, setHeld] = useState(3);
  const [folds, setFolds] = useState<(typeof FOLDS)[number][0]>("2");
  const many = Number(folds);
  // On plie toujours le grand côté : une rangée de plus, puis une colonne, puis une rangée.
  const rows = 2 ** Math.ceil(many / 2);
  const columns = 2 ** Math.floor(many / 2);
  const [, , named = "", wide = 1, high = 1] = SHEETS[held] ?? [];
  const page = [wide / columns, high / rows].sort((a, b) => a - b).map((side) => side.toLocaleString("fr-FR"));
  const [, , times, trade] = FOLDS[many] ?? FOLDS[0];
  const e = named.startsWith("Une") ? "e" : "";
  return (
    <section id="formats" data-part="extra" style={TONES.ink} className="scroll-mt-0 overflow-hidden px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <Title className="max-w-[10.5em]">On choisissait son papier devant la fenêtre</Title>
          <Lead>Chaque moulin cousait un dessin de laiton sur sa forme à papier. Le dessin restait dans la feuille. Il a fini par donner son nom au format.</Lead>
        </div>
        <div className="@container mt-14">
          <div style={{ "--u": "clamp(2.2px, 0.41cqw, 5px)" } as CSSProperties} className="flex flex-wrap items-end justify-center gap-[clamp(12px,2cqw,28px)]">
            {SHEETS.map(([wire, name, , w, h], i) => (
              <button key={wire} type="button" aria-pressed={i === held} onClick={() => setHeld(i)} className={join(RING, "group cursor-pointer text-[1.0625rem]")}>
                <span aria-hidden style={{ width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})` }} className={join("relative block bg-[#5b2a38] bg-[repeating-linear-gradient(0deg,rgb(255_255_255/0.035)_0_1px,transparent_1px_4px)] transition-[translate,box-shadow] duration-500 motion-reduce:transition-none", i === held ? "-translate-y-2 shadow-[0_0_90px_10px_rgb(255_214_180/0.34)]" : "group-hover:-translate-y-1")}>
                  <span className={join("absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(120_60_50/0.1)_0_1px,transparent_1px_4px),radial-gradient(circle_at_50%_45%,#fffaf0,#f8dfcd_48%,#d9a999)] transition-opacity duration-500 motion-reduce:transition-none", i !== held && "opacity-0")} />
                  <Filigrane wire={wire} className={join("absolute inset-x-[17%] top-1/2 w-[66%] -translate-y-1/2 transition-[stroke] duration-500 motion-reduce:transition-none", i === held ? "stroke-[#fff] stroke-[2] drop-shadow-[0_0_1px_rgb(110_40_30/0.9)]" : "stroke-[#97616f] stroke-[1.4]")} />
                  {i === held && (
                    <span className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
                      {Array.from({ length: rows * columns }, (_, n) => <span key={n} className={join("border-dashed border-[#7a2f45]", n % columns > 0 && "border-s", n >= columns && "border-t", many > 0 && n === 0 && "bg-[#7a2f45]/20")} />)}
                    </span>
                  )}
                </span>
                <span className={join("mt-4 block", i === held ? "font-semibold underline underline-offset-4" : "text-(--soft)")}>{name[0]?.toUpperCase()}{name.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-(--line) pt-7">
          <p aria-live="polite" className="max-w-[26em] text-[clamp(1.375rem,2.4vw,1.875rem)] leading-tight">{named} {many ? `plié${e} ${times}` : `laissé${e} à plat`}&nbsp;: un {trade} de {page.join(" × ")}&nbsp;cm, soit {2 * rows * columns} pages.</p>
          <Choice label="Nombre de plis" options={FOLDS.map(([key, says]) => [key, says] as const)} value={folds} onChange={setFolds} />
        </div>
      </div>
    </section>
  );
}

const Pair = ({ typed, set }: { typed: ReactNode; set: ReactNode }) => (
  <p className="grid h-28 content-end border-b border-(--ink) pb-3">
    <span className="text-[1.25rem] text-(--soft)">{typed}</span>
    <span className="font-(family-name:--display) text-[3.5rem] leading-none tracking-[-0.02em]">{set}</span>
  </p>
);

export function VelinPage() {
  const host = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const goal = useRef<readonly [number, number] | null>(null);
  const lamp = useRef<[number, number] | null>(null);
  useShader(host, PAPER, ({ gl, uniform, dpr, time, delta }) => {
    const el = host.current;
    const at = mark.current;
    if (!el || !at) return;
    // Sans personne pour la tenir, la lampe revient derrière le filigrane et s'y balance un peu.
    const [x, y] = goal.current ?? [(at.offsetLeft + at.offsetWidth * (0.5 + Math.sin(time * 0.4) * 0.1)) / el.offsetWidth, (at.offsetTop + at.offsetHeight * (0.42 + Math.cos(time * 0.3) * 0.06)) / el.offsetHeight];
    const now = (lamp.current ??= [x, y]);
    const ease = 1 - Math.exp(-delta * 5);
    now[0] += (x - now[0]) * ease;
    now[1] += (y - now[1]) * ease;
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform2f(uniform("uLamp"), now[0], 1 - now[1]);
    at.parentElement?.style.setProperty("--lx", `${(now[0] * 100).toFixed(2)}%`);
    at.parentElement?.style.setProperty("--ly", `${(now[1] * 100).toFixed(2)}%`);
  });
  const hold = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    goal.current = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
  };
  const sign = <Filigrane wire="grape" className="size-7 stroke-current stroke-[4.5]" />;

  return (
    <div id="haut" style={{ ...dressed(LOOK), fontSizeAdjust: "0.46" }} className="min-h-svh text-balance">
      {/* Le menu est imprimé sur la feuille : à l'ombre, la couleur seconde n'y serait plus lisible. */}
      <div className="contents [&_nav>div>a]:text-(--ink)"><NavSplit name="Vélin" mark={sign} links={LINKS} act={["Écrire", "#debut"]} /></div>
      <main>
        <section data-part="hero" onPointerMove={hold} onPointerLeave={() => { goal.current = null; }} className="relative -mt-20 overflow-hidden bg-[#e6d8d5] px-5 pt-20 pb-24 sm:px-8 lg:px-12">
          <div ref={host} aria-hidden className="absolute inset-0" />
          <div aria-hidden style={{ maskImage: "radial-gradient(circle clamp(15rem, 34vw, 34rem) at var(--lx, 75%) var(--ly, 45%), #000 25%, rgb(0 0 0 / 0.1))" }} className="absolute inset-0">
            <div ref={mark} className="absolute top-[17.5rem] right-0 w-[15rem] sm:top-[5.5rem] sm:right-[4%] sm:w-[min(35vw,33rem)]">
              <Filigrane wire="grape" className="w-full stroke-[#9d7a74] stroke-[1.3] opacity-40 blur-[1.5px]" />
              <Filigrane wire="grape" className="absolute inset-0 w-full stroke-[#fff] stroke-[0.55]">
                <text x="51" y="113" textAnchor="middle" className="text-[10px] tracking-[0.34em] [stroke-width:0.4px]">VÉLIN</text>
              </Filigrane>
            </div>
          </div>
          <div className="pointer-events-none relative mx-auto flex min-h-[min(44rem,calc(100svh-9rem))] max-w-(--wide) flex-col justify-end [&_a]:pointer-events-auto">
            <h1 className="pt-10 text-[clamp(4rem,12vw,11rem)] leading-none font-[500] tracking-[-0.045em]">Des pages<br />que l’on garde</h1>
            <div className="mt-14 flex flex-wrap items-end justify-between gap-x-16 gap-y-8 max-sm:mt-60">
              <div>
                <p className="max-w-[27em] text-[1.25rem] leading-[1.45]">Une lettre, un programme, le carnet d’un voyage. Vous écrivez. Vélin tient les marges, coupe les mots au bon endroit et vous passe l’habit qui va.</p>
                <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><Go href="#demo">Habiller un texte</Go><Go kind="bare" href="#formats" className="decoration-(--ink)/40!">Choisir le papier</Go></p>
              </div>
              <p className="max-w-[15em] text-[1.0625rem] leading-snug italic">Promenez la lumière derrière la feuille&nbsp;: elle a un filigrane.</p>
            </div>
          </div>
        </section>
        <Fitting />
        <ProofVoice tone="card" voice={{ text: "J’ai envoyé le compte rendu de l’assemblée. Trois voisins l’ont encadré. Personne ne l’avait jamais lu jusqu’au bout.", who: "Solène Abgrall", role: "syndic bénévole, résidence du Vieux Séchoir" }} note="Voisine d’exemple&nbsp;: ni elle ni la résidence n’existent." />
        <Columns
          title="Ce qui se tient sans vous"
          items={[
            { title: "Les guillemets se retournent", text: "Et une espace fine se glisse devant le point d’exclamation. Vous tapez comme d’habitude.", figure: <Pair typed={<>&quot;Ah!&quot;</>} set="«&nbsp;Ah&nbsp;!&nbsp;»" /> },
            { title: "Les chiffres s’assoient parmi les lettres", text: "Dans une phrase, ils montent et descendent comme elles. Dans un tableau, ils se remettent au garde-à-vous.", figure: <Pair typed={<span className="lining-nums">né en 1937</span>} set={<span className="oldstyle-nums">né en 1937</span>} /> },
            { title: "Aucune ligne ne finit seule", text: "La dernière d’un paragraphe ne part jamais sur la page suivante sans une compagne.", figure: <svg viewBox="0 0 200 112" aria-hidden className="h-28 border-b border-(--ink) fill-(--card) stroke-(--ink) stroke-[1.5]"><path d="M8 116V14h62v102M92 116V14h62v102" /><path className="fill-none stroke-(--soft)" d="M18 30h42M18 40h42M18 50h42M18 60h42M18 70h42M18 80h42M102 30h42M102 40h26" /><path className="fill-none stroke-(--tint) stroke-[3]" d="M102 30h42M102 40h26" /></svg> },
          ]}
        />
        <Mill />
        <PlanSingle
          title="Un prix, sans astérisque"
          price="6&nbsp;€"
          per="par mois, pour toutes vos pages"
          points={["Les quatre habits, et ceux que vous couperez", "Un PDF que l’imprimeur accepte\u00a0: fond perdu et traits de coupe", "Trois personnes sur la même page", "Vos textes repartent en Markdown, quand vous voulez"]}
          act="Écrire la première page"
          note="Trente jours pour essayer, sans carte."
        />
        <FaqLines
          tone="card"
          title="Glissé sous la porte"
          items={[
            ["Le vélin, ce n’est pas de la peau\u00a0?", "Au départ, si\u00a0: une peau de veau très fine, préparée pour l’écriture. Au dix-huitième siècle, le mot est passé à un papier lisse, sans lignes. La feuille du haut de page en a, des lignes\u00a0: c’est donc un vergé. Nous avons préféré le joli nom au mot juste."],
            ["Je peux garder ma police\u00a0?", "Oui. Vélin vérifie qu’elle a ses accents, puis s’en sert partout. S’il lui manque le œ, il vous le dit avant le mariage."],
            ["L’imprimeur va-t-il râler\u00a0?", "Moins que d’habitude. Le fichier part avec ses polices, ses marges de coupe et ses noirs."],
            ["On peut écrire à plusieurs\u00a0?", "Jusqu’à trois. Au-delà, ce n’est plus une page, c’est une réunion."],
          ]}
        />
        <EndQuiet title="La première page est blanche. C’est normal." act={["Écrire quelque chose dessus", "#demo"]} />
      </main>
      <FootColophon name="Vélin" mark={sign} links={[["Les habits", "#demo"], ["Les formats", "#formats"], ["Le prix", "#tarifs"]]} note="Page de démonstration, composée en EB Garamond. Vélin, sa cliente et son prix sont imaginaires. Les formats et l’origine de leurs noms sont vrais, les marges et les pages pliées sont calculées." />
    </div>
  );
}
