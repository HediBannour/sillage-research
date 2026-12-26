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

/** The article. The first letter is the drop cap; the rest flows around the stone, word after word. */
const [CAP, ...STORY] = [
  "A",
  "graveyard, to begin with: marble starts out as limestone, all shells, corals and algae that sank to the floor of a warm sea. Buried, heated, pressed, the rock recrystallizes. The shells fade away, the grains grow and lock together. Light goes a little way into the stone before it comes back out, and that delay is what gives statues their skin.",
  "The veins are accidents. A little clay, some sand, an oxide, and the white gets scratched. Iron gives the reds, serpentine the greens, carbon the grays and the blacks. A perfectly white marble is a marble that nothing ever happened to.",
  "Michelangelo spent more than eight months in Carrara, in 1505, choosing the blocks for a tomb. They say he dreamed of carving the mountain itself into a colossus that sailors could see from the sea.",
  "Printers kept the word. The stone is the table where pages of lead type were locked up before going to press. It was real stone at first, then iron, and nobody ever renamed it. Whoever worked at it was still called the stonehand.",
  "This one is waiting for your hand. Push the stone: the lines close up, a word jumps the fold, a paragraph slides to the foot of a column.",
];
const WORDS = STORY.flatMap((part, p) => part.replace(/ ([:;?!])/g, "\u00a0$1").split(" ").map((text, i, all) => ({ text, opens: i === 0 && p > 0, ends: i === all.length - 1 })));

type Spot = readonly [number, number];
/** A seven-sided chip, inside a circle of radius 1, y pointing up. Always convex: a line crosses it only once. */
const CHIP: readonly Spot[] = [[-0.93, -0.3], [-0.42, -0.9], [0.4, -0.86], [0.98, -0.16], [0.74, 0.6], [0.06, 0.95], [-0.7, 0.66]];
/** What the stone takes up between two heights: from its left to its right. */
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
/** The layout: each line is cut by whatever is in its way, then filled word by word and justified between its edges. */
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
        // The non-breaking space stretches like the others: it counts too.
        const [ends, gaps] = [WORDS[at - 1]?.ends, said.split(/\s/).length - 1];
        const gap = gaps ? (b - start - used) / gaps : 0;
        // Better a ragged edge than holes between the words.
        bits.push({ x: start, y: top, text: said, gap: ends || gap > line * 0.55 ? 0 : gap });
        if (ends) break;
      }
    }
  return { bits, left: WORDS.length - at, spare };
}

const KINDS = [["red", "Languedoc"], ["black", "Marquina"], ["white", "Carrara"]] as const;
/** The stone: a noise folded several times over itself makes the clouds, and its ridge lines make the veins. */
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
  // The edge is chipped with a chisel: each side catches the light according to the way it faces.
  float cut = smoothstep(-.105, -.09, d + (noise(p * 11.) - .5) * .05), light = dot(n * spin, normalize(vec2(-.6, .8)));
  vec3 c = rock(p) * (1. + cut * (light * .42 - .12 + (noise(p * 40.) - .5) * .25));
  float band = dot(uv + uShift, vec2(.8, .6));
  c += (1. - cut) * .09 * smoothstep(.3, .36, fract(band * .42)) * smoothstep(.66, .6, fract(band * .42));
  c += smoothstep(.02, .0, abs(d + .097)) * max(light, 0.) * .22;
  float a = smoothstep(px, -px, d);
  color = vec4(c * a, a + shade * (1. - a));
}`;

/** The spread. You push the stone around on it, and the text resets at every pixel. */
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
  // Each word is measured once, in its real typeface: after that, the layout is only arithmetic.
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
      {/* On the spread, the title sits on top, and the stone passes in front of it. */}
      <h1 className="pt-6 pb-8 text-[clamp(3.5rem,17vw,8rem)] leading-[1.06] min-[964px]:leading-[0.86] font-medium tracking-[-0.055em] min-[964px]:pointer-events-none min-[964px]:absolute min-[964px]:inset-x-12 min-[964px]:top-12 min-[964px]:z-1 min-[964px]:grid min-[964px]:grid-cols-2 min-[964px]:p-0 min-[964px]:text-[clamp(5.25rem,8.9vw,8rem)] min-[964px]:whitespace-nowrap">
        <span>Place <br className="max-[963px]:hidden" />the stone,</span> <span className="min-[964px]:ps-12">the text <br className="max-[963px]:hidden" />gives way</span>
      </h1>
      <div ref={host} style={{ minHeight: wide ? tall : 620 }} className="relative bg-(--paper) text-[1.0625rem] leading-[25px] shadow-[0_1px_0_var(--line),0_40px_60px_-50px_rgb(12_11_11/0.5)] ring-1 ring-(--line) min-[620px]:text-[1.1875rem] min-[620px]:leading-[27px]">
        {/* The baseline grid only shows while you hold the stone. It runs under the feet of the letters, six pixels before the end of each line. */}
        <span aria-hidden className={join("absolute transition-opacity duration-300", held ? "opacity-100" : "opacity-0")} style={{ left: 0, right: 0, top: top - 6, height: rows * line, background: `repeating-linear-gradient(transparent 0 ${line - 1}px, color-mix(in srgb, var(--tint) 34%, transparent) ${line - 1}px ${line}px)` }} />
        {two && <span aria-hidden className="absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(12_11_11/0.05)_35%,rgb(12_11_11/0.2)_50%,rgb(12_11_11/0.03)_51%,transparent)]" />}
        {two && <p aria-hidden className="absolute inset-x-12 bottom-4 flex justify-between text-[1rem] text-(--soft)"><span>12</span><span>Notes on stone</span><span>Marble</span><span>13</span></p>}
        <div className={join(sizes.length > 0 && "sr-only", "p-6 sm:columns-2")}>{STORY.map((part, i) => <p key={part.slice(0, 9)}>{i === 0 && `${CAP} `}{part}</p>)}</div>
        <p ref={ruler} aria-hidden className="invisible absolute h-0 overflow-hidden">{WORDS.map(({ text }, i) => <span key={i} className="inline-block whitespace-nowrap">{text}</span>)}<span className="inline-block whitespace-pre"> </span></p>
        {sizes.length > 0 && (
          <div aria-hidden>
            {first && <span className="absolute text-(--tint)" style={{ left: first.x - 2, top, fontSize: line * 3.75, lineHeight: `${line * 3}px` }}>{CAP}</span>}
            {bits.map((bit, i) => <span key={i} className="absolute whitespace-nowrap" style={{ left: bit.x, top: bit.y, wordSpacing: bit.gap }}>{bit.text}</span>)}
          </div>
        )}
        {/* Before it is measured, the stone has no size: the keyboard must not stop on a zero-pixel button. */}
        <div ref={stone} className="pointer-events-none absolute z-2 rounded-full outline-(--ink) has-[:focus-visible]:outline-2" style={{ width: radius * 2.8, height: radius * 2.8, left: cx - radius * 1.4, top: cy - radius * 1.4, visibility: wide ? "visible" : "hidden" }}>
          <button
            type="button"
            aria-label="The stone. The arrow keys push it."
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
        <Choice label="Stone" options={KINDS} value={kind} onChange={setKind} />
        <Dial label="Turn" shown={`${turn}°`} value={turn} min={-180} max={180} step={2} onChange={setTurn} />
        <Dial label="White space around it" shown={`${air}\u00a0px`} value={air} min={2} max={60} onChange={setAir} />
        {/* The count changes at every pixel: it is only announced to whoever is holding the stone. */}
        <p aria-live={held ? "polite" : "off"} className="min-h-14 text-[1.0625rem] leading-snug">{sizes.length > 0 && (left > 0 ? `${WORDS.length - left} words are set, ${left} ${left > 1 ? "run" : "runs"} over to the next page.` : `All ${WORDS.length} words fit, with ${spare} ${spare === 1 ? "line" : "lines"} to spare.`)}</p>
      </div>
    </div>
  );
}

/** One typeface drawn for each size: the “opsz” axis of the OpenType standard, shown very large. */
function Cuts() {
  const [size, setSize] = useState(6);
  const word = "block text-[clamp(6rem,23.5vw,21rem)] leading-[0.8] tracking-[-0.05em] transition-[font-variation-settings] duration-300 motion-reduce:transition-none";
  return (
    <Part name="extra" tone="ink" className="overflow-hidden">
      <div className="relative z-1 grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
        <Title>One letter for the footnote, another for page one</Title>
        <div>
          <Lead>Enlarging a small letter doesn’t give you a big letter. Its thin strokes, sturdy at the foot of a page, turn heavy on a cover. Marbre picks the right drawing for you.</Lead>
          <Dial className="mt-6" label="“note” is drawn for" shown={`${size} points`} value={size} min={6} max={96} step={2} onChange={setSize} />
        </div>
      </div>
      <div className="mt-14 grid gap-y-10 whitespace-nowrap lg:flex lg:justify-between">
        <p><span className={word} style={{ fontVariationSettings: `"opsz" ${size}` }}>note</span><span className="mt-6 block text-[1.0625rem] text-(--soft)">The {size}-point drawing, enlarged</span></p>
        <p><span className={word} style={{ fontVariationSettings: "\"opsz\" 96" }}>one</span><span className="mt-6 block text-[1.0625rem] text-(--soft)">The 96-point drawing</span></p>
      </div>
    </Part>
  );
}

/** Three images made of letters: a page doesn't always need a photo. */
const Loose = () => (
  <div aria-hidden className="relative h-[26rem] overflow-hidden bg-(--card)">
    <span className="absolute -top-24 right-2 rotate-[14deg] text-[30rem] leading-none text-(--tint)">&amp;</span>
    <span className="absolute bottom-10 left-8 size-40 rounded-full bg-(--ink)" />
    <span className="absolute top-8 left-8 w-60 bg-(--paper) p-4 text-[1.0625rem] leading-snug">A title can lean. A caption can wait in a corner, and an ampersand take up all the room.</span>
    <span className="absolute bottom-24 left-40 -rotate-6 bg-(--paper) px-4 py-2 text-[1.5rem]">by hand</span>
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
      <NavIndex name="Marbre" mark={mark} links={[["The page", "#demo"], ["The workshop", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} notes={["Push the stone", "Three ways", "Monthly, yearly", "Four frank ones"]} act={["Open", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden bg-(--card) px-5 pt-6 pb-(--air) sm:px-8">
          <div className="mx-auto max-w-(--wide)">
            <Spread />
            <div className="mt-12 grid items-center gap-x-16 gap-y-6 border-t border-(--ink) pt-8 md:grid-cols-[1.5fr_1fr]">
              <p className="max-w-[30em] text-[1.375rem] leading-snug">Marbre is a layout table for the screen. You place a title, an image, a silence, exactly where you want them, and the text makes room.</p>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end"><Go href="#debut">Open a page</Go><Go kind="bare" href="#fonctions">See the workshop</Go></p>
            </div>
          </div>
        </section>
        <Cuts />
        <Rows
          title="A page has a right to some style"
          items={[
            { title: "Everything is placed by hand", text: "No boxes to fill in. A word can be picked up, turned, run off the edge, and it stays where you dropped it, at every screen size.", figure: <Loose /> },
            { title: "The grid is there, and keeps quiet", text: "Titles and text sit on the same lines. They show when you move something, then fade away.", figure: <Lines /> },
            { title: "You leaf through, you don’t scroll", text: "A story has spreads, pauses, a back cover. So does yours, if you want it to.", figure: <Leaves /> },
          ]}
        />
        <ProofVoice tone="tint" voice={{ text: "“We used to ask if the photo could go up three lines. Now we move it up, lean back to look and move it down again.”", who: "Irène Castagnou", role: "art director, Limon magazine" }} note="Sample testimonial: neither the magazine nor its art director exists." />
        <PlanLines
          title="The price of paper"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Sheet", text: "One published page, forever, with all the house typefaces.", prices: ["€0", "€0"] },
            { name: "Booklet", text: "Ten publications, your own address, your own typefaces, offline reading.", prices: ["€14", "€11"] },
            { name: "Magazine", text: "A whole editorial team: proofing, flat plan, issues and archives.", prices: ["€38", "€31"] },
          ]}
          act="Open a booklet"
          note="Prices per month. Yearly, you pay for twelve months at once. A published issue stays online, even if you stop."
        />
        <FaqLines
          tone="card"
          title="In the margin"
          items={[
            ["What about phones?", "The spread becomes a page, the stone shrinks, the text resets. You see every screen before publishing, and you can take over by hand if you like."],
            ["Does the text stay text?", "Yes. It can be selected, translated and read aloud, in the order you wrote it and without tripping over the stone."],
            ["Can I bring my own typefaces?", "Yes, if their license allows it. Marbre reads the axes of a variable font and gives you the controls."],
            ["Do I have to be a designer?", "You have to enjoy moving a thing half a centimeter, then moving it back. The rest can be learned."],
          ]}
        />
        <EndPoster title="Ready for press" act={["Open a page", "#haut"]} art={<svg viewBox="0 0 200 200" aria-hidden className="pointer-events-none absolute end-0 -bottom-6 w-60 rotate-[-14deg] fill-none stroke-(--tint) max-md:hidden"><circle cx="100" cy="100" r="92" strokeWidth="5" /><circle cx="100" cy="100" r="80" strokeWidth="1.5" /><path d="M14 74h172v52H14z" strokeWidth="5" className="fill-(--paper)" /><text x="100" y="111" textAnchor="middle" className="fill-(--tint) stroke-none text-[31px] font-bold">Proof OK</text></svg>} />
      </main>
      <FootColophon name="Marbre" mark={mark} links={[["The page", "#demo"], ["The workshop", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page, set in Bodoni Moda. Marbre, Limon magazine and the prices are imaginary. Everything in the article on marble is true, and every line break in it is calculated, in your browser." />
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

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** A table of contents at the top of the page: each entry says what it holds. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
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

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** The colophon of a book: everything in one paragraph. */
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

/** Large rows, the image on one side then the other. */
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

/**
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Creates the scene's own resources. Called again if the context comes back after a loss. The function returned frees them. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Sets the uniforms. Returns true to request the next frame. */
  draw: (frame: GlFrame) => boolean;
  /** `true` at the first frame drawn: the fallback can leave, the canvas has taken its place. `false` if the browser takes the context back, or refuses the shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Starts the compilation, without asking whether it worked: the answer would mean waiting. */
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
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Mounts a full-frame fragment shader in `host`, which must be positioned.
 * Returns null if WebGL2 is unavailable: the caller keeps its static fallback.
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
    // Context lost on the way: `webglcontextrestored` will start everything over.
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
    // An extension dies with its context: ask for it again at every build.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Without this, the browser never gives the context back.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** The moment shown in reduced motion: the scene is already formed there. */
const FROZEN = 6.4;
/** A full-frame shader in `host`. It receives `uRes`, `uTime` and `uPointer`, from 0 to 1 starting at the bottom left corner; `pose` adds its own. */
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
