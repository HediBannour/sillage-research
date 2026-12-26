"use client";

import "@fontsource-variable/bodoni-moda/opsz.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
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

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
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

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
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

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Crée les ressources propres à la scène. Rappelée si le contexte revient après une perte. La fonction renvoyée les libère. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Pose les uniformes. Renvoie true pour demander l'image suivante. */
  draw: (frame: GlFrame) => boolean;
  /** `true` à la première image dessinée : le repli peut partir, le canvas a pris sa place. `false` si le navigateur reprend le contexte, ou refuse le shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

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

/** Lance la compilation, sans demander si elle a réussi : la réponse ferait attendre. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // libéré avec le programme
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Monte un fragment shader plein cadre dans `host`, qui doit être positionné.
 * Renvoie null si WebGL2 est indisponible : l'appelant garde son repli statique.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Contexte perdu en route : `webglcontextrestored` reprendra tout.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // Une extension meurt avec son contexte : elle se redemande à chaque construction.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Sans cela, le navigateur ne rend jamais le contexte.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;
/** Un shader plein cadre dans `host`. Il reçoit `uRes`, `uTime` et `uPointer`, de 0 à 1 depuis le coin bas gauche ; `pose` ajoute les siens. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: globalThis.PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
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
