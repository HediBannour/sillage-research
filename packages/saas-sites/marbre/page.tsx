"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EndPoster, FootColophon } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useGlide, useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f5f2ef",
  ink: "#0c0b0b",
  soft: "#57524e",
  line: "#d9d4cf",
  tint: "#c4161c",
  onTint: "#ffffff",
  display: "'Bodoni Moda Variable', 'Bodoni Moda', serif",
  text: "'Bodoni Moda Variable', 'Bodoni Moda', serif",
  round: 0,
  press: 0,
  weight: 500,
  track: -0.035,
  lead: 1,
  size: 4,
};

/** L'article. La première lettre est la lettrine ; le reste coule autour de la pierre, mot après mot. */
const [CAP, ...STORY] = [
  "À",
  "l’origine, le marbre est un calcaire, donc un cimetière\u00a0: des coquilles, des coraux, des algues tombés au fond d’une mer tiède. Enfouie, chauffée, pressée, la roche recristallise. Les coquilles s’effacent, les grains grossissent et s’emboîtent. La lumière entre un peu dans la pierre avant d’en ressortir, et c’est ce retard qui donne leur peau aux statues.",
  "Les veines sont des accidents. Un peu d’argile, du sable, un oxyde, et le blanc se raye. Le fer donne les rouges, la serpentine les verts, le carbone les gris et les noirs. Un marbre tout à fait blanc est un marbre à qui il n’est rien arrivé.",
  "Michel-Ange passa plus de huit mois à Carrare, en 1505, pour choisir les blocs d’un tombeau. On raconte qu’il rêvait de tailler la montagne même, en un colosse que verraient les marins.",
  "L’imprimerie a gardé le mot. Le marbre est la table où l’on serrait les pages de plomb avant la presse. Elle fut de pierre, puis de fonte, et personne ne l’a rebaptisée. D’un article relu qui attend sa place, on dit encore qu’il est sur le marbre.",
  "Celui-ci n’attend que votre main. Poussez la pierre\u00a0: les lignes se serrent, un mot saute la pliure, un paragraphe glisse au pied d’une colonne.",
];
const WORDS = STORY.flatMap((part, p) => part.replace(/ ([:;?!])/g, "\u00a0$1").split(" ").map((text, i, all) => ({ text, opens: i === 0 && p > 0, ends: i === all.length - 1 })));

type Spot = readonly [number, number];
/** Un éclat à sept côtés, dans un cercle de rayon 1, y vers le haut. Toujours convexe : une ligne ne le traverse qu'une fois. */
const CHIP: readonly Spot[] = [[-0.93, -0.3], [-0.42, -0.9], [0.4, -0.86], [0.98, -0.16], [0.74, 0.6], [0.06, 0.95], [-0.7, 0.66]];
/** Ce que la pierre occupe entre deux hauteurs : de sa gauche à sa droite. */
const reach = (chip: readonly Spot[], from: number, to: number): Spot | null => {
  let [low, high] = [Infinity, -Infinity];
  chip.forEach(([ax, ay], i) => {
    const [bx, by] = chip[(i + 1) % chip.length] ?? [ax, ay];
    const [t, u] = [(from - ay) / (by - ay || 1e-6), (to - ay) / (by - ay || 1e-6)];
    const [a, b] = [Math.max(0, Math.min(t, u)), Math.min(1, Math.max(t, u))];
    if (a <= b) for (const at of [a, b]) [low, high] = [Math.min(low, ax + (bx - ax) * at), Math.max(high, ax + (bx - ax) * at)];
  });
  return low <= high ? [low, high] : null;
};
interface Column { x: number; y: number; w: number; rows: number }
interface Bit { x: number; y: number; text: string; gap: number }
/** La mise en page : chaque ligne est coupée par ce qui la gêne, puis remplie mot à mot, et serrée entre ses bords. */
function compose(sizes: readonly number[], space: number, columns: readonly Column[], line: number, holes: (from: number, to: number) => Spot[]) {
  const bits: Bit[] = [];
  let [at, spare] = [0, 0];
  for (const { x, y, w, rows } of columns)
    for (let row = 0; row < rows; row++) {
      const top = y + row * line;
      if (at >= WORDS.length) { spare++; continue; }
      let free: Spot[] = [[x, x + w]];
      for (const [from, to] of holes(top, top + line)) free = free.flatMap(([a, b]): Spot[] => (to <= a || from >= b ? [[a, b]] : [[a, from], [to, b]]));
      for (const [a, b] of free) {
        const start = a + (WORDS[at]?.opens ? line * 0.8 : 0);
        if (b - start < line * 2.6) continue;
        const first = at;
        let used = -space;
        while (at < WORDS.length && used + space + (sizes[at] ?? 0) <= b - start) {
          used += space + (sizes[at] ?? 0);
          if (WORDS[at++]?.ends) break;
        }
        if (at === first) continue;
        const said = WORDS.slice(first, at).map((word) => word.text).join(" ");
        // L'espace insécable s'étire comme les autres : elle compte aussi.
        const [ends, gaps] = [WORDS[at - 1]?.ends, said.split(/\s/).length - 1];
        const gap = gaps ? (b - start - used) / gaps : 0;
        // Mieux vaut un bord en drapeau que des trous entre les mots.
        bits.push({ x: start, y: top, text: said, gap: ends || gap > line * 0.55 ? 0 : gap });
        if (ends) break;
      }
    }
  return { bits, left: WORDS.length - at, spare };
}

const KINDS = [["red", "Incarnat"], ["black", "Marquina"], ["white", "Carrare"]] as const;
/** La pierre : un bruit plié plusieurs fois sur lui-même fait les nuages, et ses lignes de crête font les veines. */
const ROCK = `#version 300 es
precision highp float;
uniform vec2 uRes, uShift, uChip[7];
uniform vec3 uKind;
uniform float uSpin, uLift;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; }
  return s;
}
vec3 rock(vec2 p) {
  p = mat2(.8, -.6, .6, .8) * p * vec2(.75, 1.5);
  vec2 w = vec2(fbm(p * 1.3 + 3.), fbm(p * 1.3 + 11.));
  float cloud = smoothstep(.25, .75, fbm(p * 1.2 + w * 2.4));
  float vein = smoothstep(.05, .0, abs(fbm(p * .8 + w * 1.7 + 20.) - .48)) * smoothstep(.2, .6, w.x + .1);
  float hair = smoothstep(.022, .0, abs(fbm(p * 2.2 + w * 2.6 + 41.) - .5));
  float all = max(vein, hair * .7);
  vec3 white = mix(mix(vec3(.97, .965, .955), vec3(.80, .81, .83), cloud * .7), vec3(.44, .47, .52), vein * .7 + hair * .3);
  vec3 black = mix(mix(vec3(.04, .04, .05), vec3(.13, .13, .15), cloud), vec3(.95, .94, .92), all);
  vec3 red = mix(mix(vec3(.36, .03, .04), vec3(.75, .15, .12), cloud), vec3(.96, .84, .80), all * .92);
  return red * uKind.x + black * uKind.y + white * uKind.z;
}
float chip(vec2 p, out vec2 n) {
  float d = -9.;
  for (int i = 0; i < 7; i++) {
    vec2 e = normalize(uChip[(i + 1) % 7] - uChip[i]), m = vec2(e.y, -e.x);
    float h = dot(p - uChip[i], m);
    if (h > d) { d = h; n = m; }
  }
  return d;
}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / uRes.y * 1.4, n;
  mat2 spin = mat2(cos(uSpin), -sin(uSpin), sin(uSpin), cos(uSpin));
  vec2 p = spin * uv, rough = (vec2(noise(p * 6.), noise(p * 6. + 9.)) - .5) * .035 + (vec2(noise(p * 23.), noise(p * 23. + 5.)) - .5) * .014;
  float shade = smoothstep(.2 + uLift * .16, -.12, chip(spin * (uv + vec2(-.04, .075) * (1. + uLift * 1.3)), n)) * (.42 - uLift * .1);
  float d = chip(p + rough, n), px = 2.8 / uRes.y;
  // Le bord est éclaté au ciseau : chaque côté prend la lumière selon la direction où il regarde.
  float cut = smoothstep(-.105, -.09, d + (noise(p * 11.) - .5) * .05), light = dot(n * spin, normalize(vec2(-.6, .8)));
  vec3 c = rock(p) * (1. + cut * (light * .42 - .12 + (noise(p * 40.) - .5) * .25));
  float band = dot(uv + uShift, vec2(.8, .6));
  c += (1. - cut) * .09 * smoothstep(.3, .36, fract(band * .42)) * smoothstep(.66, .6, fract(band * .42));
  c += smoothstep(.02, .0, abs(d + .097)) * max(light, 0.) * .22;
  float a = smoothstep(px, -px, d);
  color = vec4(c * a, a + shade * (1. - a));
}`;

/** La double page. On y pousse la pierre, et le texte se recompose à chaque pixel. */
function Spread() {
  const host = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLParagraphElement>(null);
  const stone = useRef<HTMLDivElement>(null);
  const grip = useRef<{ x: number; y: number } | null>(null);
  const [wide, setWide] = useState(0);
  const [sizes, setSizes] = useState<readonly number[]>([]);
  const [goal, setGoal] = useState<Spot>([0.5, 0.52]);
  const [turn, setTurn] = useState(0);
  const [air, setAir] = useState(16);
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("red");
  const [held, setHeld] = useState(false);
  const ms = held ? 1 : 2100;
  const [x, y, spin, clear, lift] = [useGlide(goal[0], ms), useGlide(goal[1], ms), useGlide(turn, 1600), useGlide(air, 400), useGlide(held ? 1 : 0, 260)];
  const kinds = [useGlide(kind === "red" ? 1 : 0, 900), useGlide(kind === "black" ? 1 : 0, 900), useGlide(kind === "white" ? 1 : 0, 900)] as const;
  // Chaque mot est mesuré une fois, dans sa vraie police : la composition n'est ensuite que de l'arithmétique.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    const measure = () => {
      if (!alive || !ruler.current) return;
      setWide(el.clientWidth);
      setSizes([...ruler.current.children].map((word) => word.getBoundingClientRect().width));
    };
    const watch = new ResizeObserver(measure);
    void document.fonts.ready.then(() => alive && watch.observe(el));
    return () => {
      alive = false;
      watch.disconnect();
    };
  }, []);
  const two = wide >= 900;
  const line = wide >= 560 ? 27 : 25;
  const radius = two ? 172 : Math.min(150, wide * 0.27);
  const [top, rows] = two ? [304, 14] : [28, wide >= 560 ? 17 : 24];
  const tall = top + rows * line + (two ? 56 : 28);
  const [pad, gutter] = two ? [48, 30] : [24, 26];
  const count = two ? 2 : wide >= 560 ? 2 : 1;
  const page = two ? wide / 2 : wide;
  const columns = Array.from({ length: two ? 4 : count }, (_, i): Column => {
    const w = (page - pad * 2 - gutter * (count - 1)) / count;
    return { x: Math.floor(i / count) * page + pad + (i % count) * (w + gutter), y: top, w, rows };
  });
  const [cx, cy] = [x * wide, top - 20 + y * (rows * line)];
  const a = (spin * Math.PI) / 180;
  const chip = CHIP.map(([px, py]): Spot => [(px * Math.cos(a) + py * Math.sin(a)) * radius, (px * Math.sin(a) - py * Math.cos(a)) * radius]);
  const first = columns[0];
  const { bits, left, spare } = compose(sizes, sizes.at(-1) ?? 5, columns, line, (from, to) => {
    const span = reach(chip, from - cy - clear * 0.6, to - cy + clear * 0.6);
    const holes: Spot[] = span ? [[cx + span[0] - clear, cx + span[1] + clear]] : [];
    if (first && from < top + line * 3 - 1) holes.push([first.x - 1, first.x + line * 2.85]);
    return holes;
  });
  useShader(stone, ROCK, ({ gl, uniform }) => {
    gl.uniform2fv(uniform("uChip"), CHIP.flat());
    gl.uniform3f(uniform("uKind"), ...kinds);
    gl.uniform1f(uniform("uSpin"), a);
    gl.uniform1f(uniform("uLift"), lift);
    gl.uniform2f(uniform("uShift"), x * 4, -y * 1.4);
  }, 2);
  useTour(host, [
    [1500, () => { setGoal([0.27, 0.58]); setTurn(64); }],
    [2700, () => { setGoal([0.76, 0.46]); setTurn(-38); }],
    [1300, () => setKind("black")],
    [1900, () => { setGoal([0.5, 0.52]); setTurn(0); setAir(34); }],
    [2300, () => { setKind("red"); setAir(16); }],
  ], 0.35);
  const put = (nx: number, ny: number) => setGoal([Math.max(0.05, Math.min(0.95, nx)), Math.max(0.12, Math.min(0.92, ny))]);
  const pull = (event: PointerEvent) => {
    const box = host.current?.getBoundingClientRect();
    if (box && grip.current) put((event.clientX - box.left - grip.current.x) / wide, (event.clientY - box.top - grip.current.y - top + 20) / (rows * line));
  };
  const drop = () => { grip.current = null; setHeld(false); };
  const share = (part: number) => `${(50 + (part / radius / 1.4) * 50).toFixed(2)}%`;
  return (
    <div data-part="demo" id="demo" className="relative">
      {/* Sur la double page, le titre se pose dessus, et la pierre passe devant lui. */}
      <h1 className="pt-6 pb-8 text-[clamp(3.5rem,17vw,8rem)] leading-[1.06] min-[964px]:leading-[0.86] font-medium tracking-[-0.055em] min-[964px]:pointer-events-none min-[964px]:absolute min-[964px]:inset-x-12 min-[964px]:top-12 min-[964px]:z-1 min-[964px]:grid min-[964px]:grid-cols-2 min-[964px]:p-0 min-[964px]:text-[clamp(5.25rem,8.9vw,8rem)] min-[964px]:whitespace-nowrap">
        <span>Posez <br className="max-[963px]:hidden" />la pierre,</span> <span className="min-[964px]:ps-12">le texte <br className="max-[963px]:hidden" />s’écarte</span>
      </h1>
      <div ref={host} style={{ minHeight: wide ? tall : 620 }} className="relative bg-(--paper) text-[1.0625rem] leading-[25px] shadow-[0_1px_0_var(--line),0_40px_60px_-50px_rgb(12_11_11/0.5)] ring-1 ring-(--line) min-[620px]:text-[1.1875rem] min-[620px]:leading-[27px]">
        {/* La réglure ne se montre que lorsqu'on tient la pierre. Elle passe sous le pied des lettres, six pixels avant la fin de chaque ligne. */}
        <span aria-hidden className={join("absolute transition-opacity duration-300", held ? "opacity-100" : "opacity-0")} style={{ left: 0, right: 0, top: top - 6, height: rows * line, background: `repeating-linear-gradient(transparent 0 ${line - 1}px, color-mix(in srgb, var(--tint) 34%, transparent) ${line - 1}px ${line}px)` }} />
        {two && <span aria-hidden className="absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(12_11_11/0.05)_35%,rgb(12_11_11/0.2)_50%,rgb(12_11_11/0.03)_51%,transparent)]" />}
        {two && <p aria-hidden className="absolute inset-x-12 bottom-4 flex justify-between text-[1rem] text-(--soft)"><span>12</span><span>Carnet de pierre</span><span>Le marbre</span><span>13</span></p>}
        <div className={join(sizes.length > 0 && "sr-only", "p-6 sm:columns-2")}>{STORY.map((part, i) => <p key={part.slice(0, 9)}>{i === 0 && `${CAP} `}{part}</p>)}</div>
        <p ref={ruler} aria-hidden className="invisible absolute h-0 overflow-hidden">{WORDS.map(({ text }, i) => <span key={i} className="inline-block whitespace-nowrap">{text}</span>)}<span className="inline-block whitespace-pre"> </span></p>
        {sizes.length > 0 && (
          <div aria-hidden>
            {first && <span className="absolute text-(--tint)" style={{ left: first.x - 2, top, fontSize: line * 3.75, lineHeight: `${line * 3}px` }}>{CAP}</span>}
            {bits.map((bit, i) => <span key={i} className="absolute whitespace-nowrap" style={{ left: bit.x, top: bit.y, wordSpacing: bit.gap }}>{bit.text}</span>)}
          </div>
        )}
        {/* Avant la mesure, la pierre n’a pas de taille : le clavier ne doit pas s’arrêter sur un bouton de zéro pixel. */}
        <div ref={stone} className="pointer-events-none absolute z-2 rounded-full outline-(--ink) has-[:focus-visible]:outline-2" style={{ width: radius * 2.8, height: radius * 2.8, left: cx - radius * 1.4, top: cy - radius * 1.4, visibility: wide ? "visible" : "hidden" }}>
          <button
            type="button"
            aria-label="La pierre. Les flèches la poussent."
            onFocus={(event) => event.currentTarget.matches(":focus-visible") && setHeld(true)}
            onBlur={() => setHeld(false)}
            onKeyDown={(event) => {
              const way = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[event.key];
              if (!way) return;
              event.preventDefault();
              put(goal[0] + (way[0] ?? 0), goal[1] + (way[1] ?? 0));
            }}
            onPointerDown={(event) => {
              const box = host.current?.getBoundingClientRect();
              if (!box) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              grip.current = { x: event.clientX - box.left - cx, y: event.clientY - box.top - cy };
              put(x, y);
              setHeld(true);
            }}
            onPointerMove={pull}
            onPointerUp={drop}
            onPointerCancel={drop}
            style={{ clipPath: `polygon(${chip.map(([px, py]) => `${share(px)} ${share(py)}`).join(",")})` }}
            className="pointer-events-auto absolute inset-0 z-10 cursor-grab touch-none outline-none focus-visible:bg-[rgb(255_255_255/0.28)] active:cursor-grabbing"
          />
        </div>
      </div>
      <div className="relative z-1 mt-7 grid items-end gap-x-10 gap-y-4 lg:grid-cols-[auto_1fr_1fr_1.1fr]">
        <Choice label="Pierre" options={KINDS} value={kind} onChange={setKind} />
        <Dial label="Tourner" shown={`${turn}°`} value={turn} min={-180} max={180} step={2} onChange={setTurn} />
        <Dial label="Blanc autour" shown={`${air}\u00a0px`} value={air} min={2} max={60} onChange={setAir} />
        {/* Le compte change à chaque pixel : on ne l’annonce qu’à qui tient la pierre. */}
        <p aria-live={held ? "polite" : "off"} className="min-h-14 text-[1.0625rem] leading-snug">{sizes.length > 0 && (left > 0 ? `${WORDS.length - left} mots sont posés, ${left} ${left > 1 ? "passent" : "passe"} à la page suivante.` : `Les ${WORDS.length} mots tiennent, et il reste ${spare} ${spare > 1 ? "lignes" : "ligne"}.`)}</p>
      </div>
    </div>
  );
}

/** Une police dessinée pour chaque taille : l'axe « opsz » de la norme OpenType, montré en très grand. */
function Cuts() {
  const [size, setSize] = useState(6);
  const word = "block text-[clamp(6rem,23.5vw,21rem)] leading-[0.8] tracking-[-0.05em] transition-[font-variation-settings] duration-300 motion-reduce:transition-none";
  return (
    <Part name="extra" tone="ink" className="overflow-hidden">
      <div className="relative z-1 grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
        <Title>Une lettre pour la note, une autre pour la une</Title>
        <div>
          <Lead>Agrandir une petite lettre ne donne pas une grande lettre. Ses traits fins, solides en bas de page, deviennent lourds en couverture. Marbre choisit le bon dessin à votre place.</Lead>
          <Dial className="mt-6" label="«&nbsp;note&nbsp;» est dessinée pour" shown={`${size} points`} value={size} min={6} max={96} step={2} onChange={setSize} />
        </div>
      </div>
      <div className="mt-14 grid gap-y-10 whitespace-nowrap lg:flex lg:justify-between">
        <p><span className={word} style={{ fontVariationSettings: `"opsz" ${size}` }}>note</span><span className="mt-6 block text-[1.0625rem] text-(--soft)">Le dessin de {size} points, agrandi</span></p>
        <p><span className={word} style={{ fontVariationSettings: '"opsz" 96' }}>une</span><span className="mt-6 block text-[1.0625rem] text-(--soft)">Le dessin de 96 points</span></p>
      </div>
    </Part>
  );
}

/** Trois images faites de lettres : une page n'a pas toujours besoin de photo. */
const Loose = () => (
  <div aria-hidden className="relative h-[26rem] overflow-hidden bg-(--card)">
    <span className="absolute -top-24 right-2 rotate-[14deg] text-[30rem] leading-none text-(--tint)">&amp;</span>
    <span className="absolute bottom-10 left-8 size-40 rounded-full bg-(--ink)" />
    <span className="absolute top-8 left-8 w-60 bg-(--paper) p-4 text-[1.0625rem] leading-snug">Un titre peut pencher. Une légende peut attendre dans un coin, et une esperluette prendre toute la place.</span>
    <span className="absolute bottom-24 left-40 -rotate-6 bg-(--paper) px-4 py-2 text-[1.5rem]">à la main</span>
  </div>
);
const Lines = () => (
  <div aria-hidden className="@container relative h-[26rem] overflow-hidden bg-(--card) bg-[repeating-linear-gradient(transparent_0_26px,color-mix(in_srgb,var(--tint)_45%,transparent)_26px_27px)] [background-position:0_-6px] px-8">
    <span className="absolute inset-y-0 left-8 w-[calc(50%-3rem)] border-x border-[color-mix(in_srgb,var(--tint)_45%,transparent)]" />
    <span className="absolute inset-y-0 right-8 w-[calc(50%-3rem)] border-x border-[color-mix(in_srgb,var(--tint)_45%,transparent)]" />
    <p className="relative top-[calc((5.75rem-min(5.75rem,25cqw))*0.3625)] pt-[27px] text-[min(5.75rem,25cqw)] leading-[81px] tracking-[-0.05em]">Aplomb</p>
    <p className="relative mt-[27px] columns-2 gap-8 text-[1.0625rem] leading-[27px]">{STORY[1]} {STORY[2]}</p>
  </div>
);
const Leaves = () => (
  <div aria-hidden className="relative h-[26rem] overflow-hidden bg-(--card) [perspective:1500px]">
    <div className="absolute top-14 left-1/2 h-72 w-52 [transform-style:preserve-3d]">
      {["R", "b", "g", "Q", "a", "k"].map((letter, i) => (
        <span key={letter} className="absolute inset-0 flex origin-left items-center justify-center border border-(--line) text-[11rem] leading-none [backface-visibility:visible]" style={{ transform: `rotateY(${-8 - i * 33}deg)`, background: i === 2 ? "var(--tint)" : i % 2 ? "var(--card)" : "var(--paper)", color: i === 2 ? "var(--on-tint)" : undefined }}>
          <span className={i > 2 ? "-scale-x-100" : undefined}>{letter}</span>
        </span>
      ))}
    </div>
  </div>
);

export function MarbrePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M2 14L8 3l10 1 4 9-7 8-10-1z" className="fill-(--tint)" /><path d="M5 16c4-1 4-6 8-6s4-3 6-4" className="fill-none stroke-[#fff] stroke-[1.5]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Marbre" mark={mark} links={[["La page", "#demo"], ["L’atelier", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} notes={["Poussez la pierre", "Trois manières", "Au mois, à l’année", "Quatre, et franches"]} act={["Ouvrir", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden bg-(--card) px-5 pt-6 pb-(--air) sm:px-8">
          <div className="mx-auto max-w-(--wide)">
            <Spread />
            <div className="mt-12 grid items-center gap-x-16 gap-y-6 border-t border-(--ink) pt-8 md:grid-cols-[1.5fr_1fr]">
              <p className="max-w-[30em] text-[1.375rem] leading-snug">Marbre est une table de mise en page pour l’écran. On y pose un titre, une image, un silence, exactement où l’on veut, et le texte fait de la place.</p>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end"><Go href="#debut">Ouvrir une page</Go><Go kind="bare" href="#fonctions">Voir l’atelier</Go></p>
            </div>
          </div>
        </section>
        <Cuts />
        <Rows
          title="Une page a le droit d’avoir une allure"
          items={[
            { title: "Tout se pose à la main", text: "Pas de cases à remplir. Un mot se prend, se tourne, déborde, et reste là où vous l’avez lâché, sur chaque taille d’écran.", figure: <Loose /> },
            { title: "La réglure est là, et se tait", text: "Titres et textes s’assoient sur les mêmes lignes. Elles se montrent quand on déplace quelque chose, puis s’effacent.", figure: <Lines /> },
            { title: "On feuillette, au lieu de dérouler", text: "Un récit a des doubles pages, des respirations, une dernière de couverture. Le vôtre aussi, si vous le voulez.", figure: <Leaves /> },
          ]}
        />
        <ProofVoice tone="tint" voice={{ text: "«\u00a0Avant, on demandait si la photo pouvait monter de trois lignes. Maintenant, on la monte, on recule la tête, et on la redescend.\u00a0»", who: "Irène Castagnou", role: "directrice artistique, revue Limon" }} note="Témoignage d’exemple&nbsp;: la revue et sa directrice n’existent pas." />
        <PlanLines
          title="Le prix du papier"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Feuille", text: "Une page publiée, pour toujours, avec toutes les polices de la maison.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Cahier", text: "Dix publications, votre adresse, vos propres polices, la lecture hors ligne.", prices: ["14\u00a0€", "11\u00a0€"] },
            { name: "Revue", text: "Une rédaction entière\u00a0: relecture, chemin de fer, numéros et archives.", prices: ["38\u00a0€", "31\u00a0€"] },
          ]}
          act="Ouvrir un cahier"
          note="Prix par mois. À l’année, on règle douze mois en une fois. Un numéro publié reste en ligne, même si vous arrêtez."
        />
        <FaqLines
          tone="card"
          title="En marge"
          items={[
            ["Et sur un téléphone\u00a0?", "La double page devient une page, la pierre rapetisse, le texte se recompose. Vous voyez chaque écran avant de publier, et vous le reprenez à la main si vous voulez."],
            ["Le texte reste-t-il du texte\u00a0?", "Oui. Il se sélectionne, se traduit, se lit à voix haute, dans l’ordre où vous l’avez écrit et sans buter sur la pierre."],
            ["Puis-je venir avec mes polices\u00a0?", "Oui, si leur licence le permet. Marbre lit les axes d’une police variable et vous les donne à régler."],
            ["Faut-il être graphiste\u00a0?", "Il faut aimer déplacer une chose d’un demi-centimètre, puis la remettre. Le reste s’apprend."],
          ]}
        />
        <EndPoster title="Bon à tirer" act={["Ouvrir une page", "#haut"]} art={<svg viewBox="0 0 200 200" aria-hidden className="pointer-events-none absolute end-0 -bottom-6 w-60 rotate-[-14deg] fill-none stroke-(--tint) max-md:hidden"><circle cx="100" cy="100" r="92" strokeWidth="5" /><circle cx="100" cy="100" r="80" strokeWidth="1.5" /><path d="M14 74h172v52H14z" strokeWidth="5" className="fill-(--paper)" /><text x="100" y="111" textAnchor="middle" className="fill-(--tint) stroke-none text-[31px] font-bold">Relu, bon</text></svg>} />
      </main>
      <FootColophon name="Marbre" mark={mark} links={[["La page", "#demo"], ["L’atelier", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration, composée en Bodoni Moda. Marbre, la revue Limon et les tarifs sont imaginaires. L’article sur le marbre ne dit que des choses vraies, et chaque ligne y est coupée par un calcul, dans votre navigateur." />
    </div>
  );
}
