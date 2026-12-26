"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";

const PALETTE = { "--paper": "#e7eaec", "--ink": "#0b0e11", "--soft": "#4d565e", "--rule": "#b9c0c5" } as CSSProperties;

/**
 * A real magnifier: two glass domes and an edge. Light enters, bends, leaves, and falls on the page.
 * Around it, the text of the page, as is. Under it, the same text in the same place, the way a model sees it (uInside).
 */
const LENS = `#version 300 es
precision highp float;
uniform vec2 uRes, uLens;
uniform float uRadius;
uniform sampler2D uInside;
out vec4 frag;

const float BULGE = 0.42;
/* Height of the dome at this distance from the center, from 0 to 1. */
float dome(float r) { return BULGE * (sqrt(max(0.0, 1.62 - r * r)) - sqrt(0.62)); }

vec3 page(vec2 px) { return texture(uInside, px / uRes).rgb; }
/* The studio the glass reflects: two softboxes and a horizon. */
float studio(vec3 d) {
  float key = smoothstep(0.32, 0.0, abs(d.x + 0.42 + d.y * 0.25)) * smoothstep(0.16, 0.72, d.y);
  float strip = smoothstep(0.06, 0.0, abs(d.x - 0.62)) * smoothstep(-0.7, 0.1, d.y);
  float low = smoothstep(-0.35, -0.95, d.y) * 0.35;
  return key * 1.5 + strip * 0.9 + low;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 p = (px - uLens) / uRadius;
  float r = length(p);
  float edge = 1.5 / uRadius;
  /* Shadow and caustic: the glass holds light back on its rim, and returns it as a crescent on the other side. */
  vec2 s = (px - uLens - vec2(0.16, -0.24) * uRadius) / uRadius;
  float sr = length(s);
  float shade = 0.34 * smoothstep(1.28, 0.62, sr);
  float bright = 0.55 * smoothstep(0.16, 0.0, abs(length(s - vec2(-0.05, 0.07)) - 0.86)) * smoothstep(-0.1, 0.9, dot(normalize(s + 1e-4), normalize(vec2(0.55, -0.83))));
  vec4 under = vec4(vec3(1.0) * bright, 0.0) + vec4(0.0, 0.0, 0.0, 1.0) * shade * (1.0 - bright);
  if (r > 1.0 + edge) { frag = under * smoothstep(1.32, 1.1, sr + 0.0); return; }

  float h = dome(r);
  float slope = -BULGE * r / sqrt(max(0.02, 1.62 - r * r));
  vec2 away = r > 0.0 ? p / r : vec2(0.0);
  vec3 n = normalize(vec3(-slope * away, 1.0));
  /* The edge: a polished ring, where the glass dives. */
  float rim = smoothstep(0.93, 1.0, r);
  n = normalize(mix(n, vec3(away, 0.12), rim));

  vec3 color = vec3(0.0), whole = vec3(0.0);
  float depth = 0.95 + h;
  /* Each wavelength bends a little differently: that is where the color fringe comes from, and from nothing else. */
  for (int i = 0; i < 7; i++) {
    float w = float(i) / 6.0;
    float ior = 1.47 + 0.055 * w;
    vec3 inGlass = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / ior);
    vec2 land = p + inGlass.xy / max(0.18, -inGlass.z) * depth;
    vec3 hue = clamp(vec3(1.5 - abs(4.0 * w - 0.6), 1.5 - abs(4.0 * w - 2.0), 1.5 - abs(4.0 * w - 3.4)), 0.0, 1.0);
    color += page(uLens + land * uRadius) * hue;
    whole += hue;
  }
  color /= whole;
  float view = max(0.0, n.z);
  float fresnel = 0.035 + 0.965 * pow(1.0 - view, 5.0);
  vec3 bounce = reflect(vec3(0.0, 0.0, -1.0), n);
  float glare = studio(bounce);
  color = color * (1.0 - fresnel) * mix(vec3(0.985, 0.995, 1.0), vec3(0.62, 0.68, 0.72), rim * 0.75);
  color += vec3(glare) * (0.09 + fresnel * 0.95);
  /* The back of the dome returns a second reflection, smaller and upside down. */
  vec3 back = reflect(vec3(0.0, 0.0, -1.0), normalize(vec3(n.xy * -0.72, n.z)));
  color += vec3(0.9, 0.96, 1.0) * studio(back) * 0.05;
  color *= 1.0 - 0.5 * smoothstep(0.985, 1.0, r);
  float mask = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, r);
  frag = mix(under, vec4(color, 1.0), mask);
}`;

/** A word of the page, where the browser laid it. */
interface Word {
  text: string;
  x: number;
  y: number;
  width: number;
  size: number;
  weight: string;
  title: Element | null;
}

/** Reads every visible word, with its exact place on screen: the magnifier hides nothing of what it covers. */
function wordsIn(root: HTMLElement): Word[] {
  const words: Word[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const holder = node.parentElement;
    if (!holder || holder.closest("[inert]")) continue;
    range.selectNodeContents(node);
    const whole = range.getBoundingClientRect();
    if (whole.bottom < -200 || whole.top > innerHeight + 200) continue;
    const { fontSize, fontWeight } = getComputedStyle(holder);
    for (const match of (node.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const box = range.getBoundingClientRect();
      words.push({ text: match[0], x: box.left, y: box.top + box.height / 2, width: box.width, size: parseFloat(fontSize), weight: fontWeight, title: holder.closest("h1, h2, h3") });
    }
  }
  return words;
}

/** The title closest to the middle of the screen: the magnifier strolls along it, never between two. */
function nearest(words: Word[], high: number) {
  const large = words.filter((w) => w.title && w.size >= 24 && w.y > 0 && w.y < high);
  const zones = [...new Set(large.map((w) => w.title))].map((title) => {
    const all = large.filter((w) => w.title === title);
    const [left, right, top, bottom] = [Math.min(...all.map((w) => w.x)), Math.max(...all.map((w) => w.x + w.width)), Math.min(...all.map((w) => w.y)), Math.max(...all.map((w) => w.y))];
    return { x: (left + right) / 2, y: (top + bottom) / 2, wide: right - left, high: bottom - top };
  });
  return zones.sort((a, b) => Math.abs(a.y - high * 0.45) - Math.abs(b.y - high * 0.45))[0];
}

/** A word in pieces, the way a model cuts it: short syllables. */
const pieces = (word: string) => word.match(/[^aeiouyàâéèêëîïôùûü]*[aeiouyàâéèêëîïôùûü]+(?:[^aeiouyàâéèêëîïôùûü]+$)?|[^aeiouyàâéèêëîïôùûü]+$/gi) ?? [word];
/** A stable number for a piece. Invented here: every model has its own. */
const codeOf = (piece: string) => [...piece.toLowerCase()].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 49999, 7);

/** Paints what the magnifier shows, at screen size: the pieces of each word, their number, and what links the words. */
function print(words: Word[], width: number, height: number, density: number, canvas: HTMLCanvasElement) {
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const pen = canvas.getContext("2d");
  if (!pen) return canvas;
  pen.scale(density, density);
  pen.fillStyle = "#f7f9fa";
  pen.fillRect(0, 0, width, height);
  pen.textBaseline = "middle";
  // Attention: each large word looks at the ones before it in its sentence, with a line that gets darker the more alike they are.
  const large = words.filter((w) => w.size > 40);
  large.forEach((to, i) =>
    large.slice(0, i).filter((w) => w.title === to.title).forEach((from) => {
      const shared = [...new Set(to.text.toLowerCase())].filter((c) => from.text.toLowerCase().includes(c)).length / Math.max(3, to.text.length);
      const [x1, y1, x2, y2] = [from.x + from.width / 2, from.y - from.size * 0.42, to.x + to.width / 2, to.y - to.size * 0.42];
      pen.strokeStyle = `rgb(11 14 17 / ${0.05 + shared * 0.6})`;
      pen.lineWidth = 0.6 + shared * 2.6;
      pen.beginPath();
      pen.moveTo(x1, y1);
      pen.bezierCurveTo(x1, y1 - to.size * 0.5, x2, y2 - to.size * 0.5, x2, y2);
      pen.stroke();
    }),
  );
  for (const { text, x, y, width: wide, size, weight } of words) {
    pen.font = `${weight} ${size}px "Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif`;
    pen.letterSpacing = "0px";
    const natural = pen.measureText(text).width;
    // The browser tightened the letters: the same correction, spread over each one.
    pen.letterSpacing = `${(wide - natural) / text.length}px`;
    let from = x;
    pieces(text).forEach((piece, i) => {
      const length = pen.measureText(piece).width;
      pen.fillStyle = i % 2 ? "#ffffff" : "#d5dce1";
      pen.fillRect(from, y - size * 0.46, length, size * 0.98);
      pen.fillStyle = "#0b0e11";
      pen.fillText(piece, from, y + size * 0.045);
      if (size > 40) {
        const [font, gap] = [pen.font, pen.letterSpacing];
        pen.font = `500 ${Math.max(9, size * 0.12)}px "Instrument Sans Variable", system-ui, sans-serif`;
        pen.letterSpacing = "0px";
        pen.fillText(String(codeOf(piece)), from + 3, y + size * 0.44);
        [pen.font, pen.letterSpacing] = [font, gap];
      }
      from += length;
    });
  }
  return canvas;
}

/** The magnifier follows the pointer; without one, it travels along the title. The texts are repainted when the page scrolls or changes size. */
function useLens(host: RefObject<HTMLElement | null>, root: RefObject<HTMLElement | null>, held: RefObject<{ x: number; y: number } | null>) {
  const reduced = useReducedMotion(host);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    const [el, page] = [host.current, root.current];
    if (!el || !page) return;
    let gone = false;
    let stale = true;
    let texture: WebGLTexture | null = null;
    const sheet = document.createElement("canvas");
    const spot = { x: innerWidth * 0.62, y: innerHeight * 0.4 };
    let zone = { x: 0.5, y: 0.4, wide: 0, high: 0 };
    const refresh = () => {
      stale = true;
      surface.current?.invalidate();
    };
    const start = () => {
      if (gone) return;
      surface.current = mountGlSurface(el, {
        fragment: LENS,
        setup: (gl) => {
          texture = gl.createTexture();
          stale = true;
          return () => gl.deleteTexture(texture);
        },
        draw: ({ gl, uniform, width, height, dpr, time, delta }) => {
          const [wide, high] = [width / dpr, height / dpr];
          if (stale) {
            stale = false;
            const words = wordsIn(page);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, print(words, wide, high, Math.min(dpr, 2), sheet));
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, key, value);
            zone = nearest(words, high) ?? zone;
          }
          const short = high < 480;
          const radius = Math.min(wide * 0.24, high * (short ? 0.24 : 0.27), 230);
          // On a phone lying down, it settles below the header and leaves its links uncovered.
          const roof = short ? 56 + radius * 1.15 : 0;
          const goal = held.current ?? { x: zone.x + zone.wide * (reduced ? 0.22 : 0.36 * Math.sin(time * 0.31 + 0.9)), y: Math.max(roof, zone.y + zone.high * (reduced ? 0 : 0.42 * Math.sin(time * 0.47))) };
          const ease = reduced ? 1 : 1 - Math.exp(-delta * 6);
          spot.x += (goal.x - spot.x) * ease;
          spot.y += (goal.y - spot.y) * ease;
          gl.uniform1i(uniform("uInside"), 0);
          gl.uniform2f(uniform("uRes"), width, height);
          gl.uniform1f(uniform("uRadius"), radius * dpr);
          gl.uniform2f(uniform("uLens"), spot.x * dpr, (high - spot.y) * dpr);
          return !reduced;
        },
      });
    };
    void document.fonts.load('500 40px "Instrument Sans Variable"').catch(() => []).then(start);
    document.addEventListener("scroll", refresh, { passive: true, capture: true });
    addEventListener("resize", refresh);
    return () => {
      gone = true;
      document.removeEventListener("scroll", refresh, { capture: true });
      removeEventListener("resize", refresh);
      surface.current?.destroy();
      surface.current = null;
    };
  }, [host, root, held, reduced]);
  return useCallback(() => surface.current?.invalidate(), []);
}

const PAPERS = [
  { title: "The word that decides", text: "In a forty-word sentence, three carry the answer. We show which ones, and what changes when they are removed.", month: "March 2031" },
  { title: "An open-air memory", text: "A medium-sized model stores dates, names and rules in different places. Here is the map, and how to read it again.", month: "January 2031" },
  { title: "Saying “I don’t know” at the right time", text: "Doubt shows in the middle layers, long before the answer. Reading it in time prevents one false claim in four.", month: "October 2030" },
];
/**
 * A sentence whose pronoun can point at either noun, after a well-known example by Terry Winograd.
 * The weight of each word is invented; the word it leans toward is not.
 */
const READINGS = [
  { words: "it small", means: "the suitcase", weights: [0.09, 0.61, 0.18] },
  { words: "it large", means: "the trophy", weights: [0.58, 0.11, 0.2] },
] as const;
const NOUNS = "trophy suitcase";
/** The pronoun, then what is wrong with the object. */
const wordsOf = (reading: (typeof READINGS)[number]) => reading.words.split(" ") as [string, string];

/** A pronoun, and the words it looks at to know what is being talked about. */
function Attention() {
  const [at, setAt] = useState(0);
  const line = useRef<HTMLParagraphElement>(null);
  const [arcs, setArcs] = useState<{ d: string; width: number; weight: number }[]>([]);
  const reading = READINGS[at] ?? READINGS[0];
  const [pronoun, reason] = wordsOf(reading);
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    const trace = () => {
      const frame = el.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(el).fontSize);
      const topOf = (word: string) => {
        const box = [...el.querySelectorAll("span")].find((s) => s.textContent === word)?.getBoundingClientRect();
        return box ? { x: box.left + box.width / 2 - frame.left, y: box.top - frame.top + box.height * 0.14 } : undefined;
      };
      const from = topOf(pronoun);
      setArcs(
        [...NOUNS.split(" "), reason].flatMap((word, i) => {
          const to = topOf(word);
          const weight = reading.weights[i] ?? 0;
          if (!from || !to) return [];
          const high = Math.min(from.y, to.y) - size * 0.4 - Math.abs(from.x - to.x) * 0.16;
          return [{ d: `M${from.x} ${from.y}C${from.x} ${high} ${to.x} ${high} ${to.x} ${to.y}`, width: 1 + weight * size * 0.17, weight }];
        }),
      );
    };
    const watch = new ResizeObserver(trace);
    watch.observe(el);
    return () => watch.disconnect();
  }, [reading, pronoun, reason]);
  const word = (text: string) => <span className="whitespace-nowrap">{text}</span>;
  return (
    <section className="px-5 pt-[20svh] sm:px-10">
      <h2 className="text-[clamp(2.25rem,4.4vw,4.5rem)] leading-[0.95] font-medium tracking-[-0.045em]">Which one is “it”?</h2>
      <p className="mt-6 max-w-[38rem] text-[1.125rem] leading-[1.55] text-(--soft)">Change a single word. The pronoun turns to the other one, and the whole sentence turns with it.</p>
      <div className="relative mt-[clamp(5rem,12vw,10rem)]">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible fill-none stroke-(--ink)" strokeLinecap="round">
          {arcs.map(({ d, width, weight }) => (
            <path key={d} d={d} strokeWidth={width} opacity={0.18 + weight * 1.25} />
          ))}
        </svg>
        <p ref={line} className="relative text-[clamp(1.75rem,4.9vw,5.25rem)] leading-[1.5] font-medium tracking-[-0.04em]">
          The {word("trophy")} doesn’t fit in the {word("suitcase")} because {word(pronoun)} is too {word(reason)}.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
        <div role="group" aria-label="End of the sentence" className="flex">
          {READINGS.map((one, i) => (
            <button key={one.words} type="button" aria-pressed={at === i} onClick={() => setAt(i)} className="min-h-12 border-2 border-(--ink) px-5 text-[1.0625rem] font-medium transition-colors duration-200 not-first:-ms-0.5 aria-pressed:bg-(--ink) aria-pressed:text-(--paper) focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)">
              too {wordsOf(one)[1]}
            </button>
          ))}
        </div>
        <p role="status" className="text-[1.125rem]">
          Here, “{pronoun}” means {reading.means}.
        </p>
      </div>
    </section>
  );
}

const LINK = "underline decoration-(--rule) decoration-2 underline-offset-6 transition-colors duration-200 hover:decoration-(--ink) focus-visible:decoration-(--ink)";

/** The page of a lab that studies models from the inside. The magnifier shows what the model sees of the text being read. */
export function FrontierLab() {
  const root = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; y: number } | null>(null);
  const redraw = useLens(glass, root, held);
  const [open, setOpen] = useState(0);
  const move = (x: number, y: number) => {
    held.current = { x, y };
    redraw();
  };
  return (
    <div
      ref={root}
      style={PALETTE}
      onPointerMove={(e) => move(e.clientX, e.clientY - (e.pointerType === "touch" ? 90 : 0))}
      onPointerLeave={() => {
        held.current = null;
        redraw();
      }}
      className="relative bg-(--paper) font-[Instrument_Sans_Variable,Instrument_Sans,system-ui,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--paper)"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 px-5 pt-6 text-[1.0625rem] sm:px-10">
        <a href="#top" className="font-semibold tracking-[-0.02em]">Parallax</a>
        <nav aria-label="Lab pages" className="flex gap-6">
          <a href="#work" className={LINK}>Research</a>
          <a href="#join" className={LINK}>Join us</a>
        </nav>
      </header>
      <main id="top">
        <section className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-between px-5 pt-[9svh] pb-8 sm:px-10">
          <h1 className="text-[17vw] leading-[0.84] font-medium tracking-[-0.06em] sm:text-[clamp(3rem,min(13vw,21svh),15rem)]">
            We read what models don’t say
          </h1>
          <p className="mt-10 max-w-[38rem] self-end text-[1.125rem] leading-[1.5] sm:text-[1.375rem]">
            Parallax is a research lab. We open up large language models to understand how they decide, and we publish everything.
          </p>
        </section>
        <section id="work" className="grid gap-x-10 gap-y-12 px-5 pt-[18svh] sm:px-10 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-[clamp(2.25rem,4.4vw,4.5rem)] leading-[0.95] font-medium tracking-[-0.045em]">Three recent papers</h2>
          <ul>
            {PAPERS.map(({ title, text, month }, i) => (
              <li key={title} className="border-t-2 border-(--ink)">
                <h3>
                  <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-baseline justify-between gap-6 py-6 text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)">
                    <span className="text-[clamp(1.5rem,2.6vw,2.625rem)] leading-[1.05] font-medium tracking-[-0.035em]">{title}</span>
                    <span className="shrink-0 text-[1rem] text-(--soft)">{month}</span>
                  </button>
                </h3>
                <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden" inert={open !== i}>
                    <p className="max-w-[40rem] pb-8 text-[1.125rem] leading-[1.55] text-(--soft)">{text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <Attention />
        <section id="join" className="px-5 pt-[22svh] pb-16 sm:px-10">
          <h2 className="max-w-[16ch] text-[clamp(2.75rem,8vw,8.5rem)] leading-[0.9] font-medium tracking-[-0.055em]">Come and look with us</h2>
          <p className="mt-8 max-w-[38rem] text-[1.125rem] leading-[1.55] text-(--soft)">We welcome PhD students, postdocs and people changing careers. Write us three lines about something you understood by taking it apart.</p>
          <p className="mt-8">
            <a href="mailto:bonjour@parallaxe.example" className="inline-flex min-h-13 items-center bg-(--ink) px-7 text-[1.125rem] font-medium text-(--paper) transition-colors duration-200 hover:bg-(--soft) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)">Write to the lab</a>
          </p>
        </section>
      </main>
      <footer className="border-t-2 border-(--ink) px-5 py-6 text-[1rem] text-(--soft) sm:px-10">Demonstration page. The lab, papers and weights are invented; the way words are cut under the magnifier is simplified.</footer>
      <div ref={glass} aria-hidden="true" className="pointer-events-none fixed inset-0 z-10" />
    </div>
  );
}
