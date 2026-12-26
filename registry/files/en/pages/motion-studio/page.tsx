"use client";

import "@fontsource/dela-gothic-one/index.css";
import "@fontsource-variable/archivo/index.css";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { between, clamp, isLying, fitBand, ramp, stepBack, useBeats, useFreeBands } from "@/lib/sillage/pages/beats";
import { useFilm } from "@/lib/sillage/pages/film";

const PALETTE = { "--sun": "#ffd21e", "--ink": "#16130c", "--paper": "#fffdf5" } as CSSProperties;

/** Liquid chrome in a yellow studio. Six shapes, and everything that happens in between. */
const CHROME = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uPlace;
uniform ivec2 uForms;
uniform float uMix;
out vec4 color;

const float LENS = 3.4;

mat2 turn(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}
float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float brick(vec3 p, vec3 size, float soft) {
  vec3 q = abs(p) - size;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - soft;
}

// What depends only on the time and the pointer is computed once per pixel: a ray asks for the shape a hundred times.
mat2 tilt, spin;
vec3 drops[5];
void pose() {
  tilt = turn(uPointer.y * 0.4 - 0.12);
  spin = turn(uPointer.x * 0.6 + uTime * 0.12);
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    drops[i] = vec3(sin(uTime * 0.71 + f * 2.4), cos(uTime * 0.53 + f * 1.9), sin(uTime * 0.44 + f * 3.1)) * 0.95;
  }
}
// From one step to the next, the staircase always turns by the same angle.
const mat2 STEP = mat2(cos(0.46), -sin(0.46), sin(0.46), cos(0.46));

float form(int kind, vec3 p) {
  // Drops looking for each other.
  if (kind == 0) {
    float d = length(p) - 0.62;
    for (int i = 0; i < 5; i++) d = melt(d, length(p - drops[i]) - 0.17 - 0.045 * float(i), 0.55);
    return d;
  }
  // A syrup that runs without ever falling.
  if (kind == 1) {
    float y = p.y;
    p.xz += 0.12 * vec2(sin(y * 1.7 + uTime * 0.6), cos(y * 1.3 + uTime * 0.5));
    float r = 0.1 + 0.5 * exp(-pow((y - 0.62) * 1.7, 2.0)) + 0.4 * exp(-pow((y + 0.78) * 2.1, 2.0)) + 0.035 * sin(y * 8.0 + uTime * 2.6);
    float d = (length(p.xz) - r) * 0.68;
    return length(max(vec2(d, abs(y) - 1.32), 0.0)) + min(max(d, abs(y) - 1.32), 0.0) - 0.05;
  }
  // A flat ring, twisted three half turns.
  if (kind == 2) {
    p.yz *= turn(1.05);
    float a = atan(p.z, p.x);
    vec2 q = turn(a * 1.5 + uTime * 0.7) * vec2(length(p.xz) - 0.98, p.y);
    vec2 b = abs(q) - vec2(0.36, 0.035);
    return (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.05) * 0.62;
  }
  // A spiral staircase.
  if (kind == 3) {
    // Nine steps, from -4 to 4: only five are looked at, around the nearest one.
    float low = clamp(round(p.y / 0.3), -2.0, 2.0) - 2.0;
    float d = max(length(p.xz) - 0.12, abs(p.y) - 1.36);
    p.xz *= turn(low * 0.46 + uTime * 0.3);
    p.y -= low * 0.3;
    for (int i = 0; i < 5; i++) {
      d = melt(d, brick(p - vec3(0.5, 0.0, 0.0), vec3(0.52, 0.045, 0.24), 0.04), 0.07);
      p.xz *= STEP;
      p.y -= 0.3;
    }
    return d * 0.8;
  }
  // A swell on a sphere.
  if (kind == 4) {
    float r = length(p);
    vec3 n = p / max(r, 0.001);
    float swell = sin(n.y * 11.0 + sin(n.x * 3.0 + uTime * 0.8) * 1.3 - uTime * 1.9) * sin(n.z * 2.0 + 1.2);
    return (r - 1.08 - swell * 0.1) * 0.55;
  }
  // A ball, at rest.
  return length(p) - 1.02;
}

float map(vec3 p) {
  p.yz *= tilt;
  p.xz *= spin;
  float d = form(uMix < 0.5 ? uForms.x : uForms.y, p);
  // From one shape to the next, the metal goes back through a drop.
  float heat = 1.0 - abs(uMix * 2.0 - 1.0);
  if (heat > 0.001) {
    float drop = length(p * vec3(1.0, 0.88 + 0.12 * sin(uTime * 2.0), 1.0)) - 0.9 - 0.07 * sin(p.x * 3.0 + uTime * 2.6) * sin(p.y * 3.4 - uTime * 2.1) * sin(p.z * 3.0 + 1.0);
    d = melt(mix(d, drop, heat * heat * (3.0 - 2.0 * heat)), drop + 0.9 * (1.0 - heat), 0.4 * heat + 0.001);
  }
  return d;
}

float lamp(vec3 d, vec3 to, vec2 size, float soft) {
  vec3 side = normalize(cross(to, vec3(0.0, 1.0, 0.01)));
  float front = dot(d, to);
  vec2 q = abs(vec2(dot(d, side), dot(d, cross(side, to)))) / max(front, 0.001);
  vec2 inside = 1.0 - smoothstep(size * (1.0 - soft), size, q);
  return front > 0.0 ? inside.x * inside.y : 0.0;
}
// What the chrome sees: a yellow wall, two black flags, a dark floor and three lamps.
vec3 studio(vec3 d) {
  vec3 c = mix(vec3(0.72, 0.36, 0.0), vec3(1.2, 0.68, 0.015), smoothstep(-0.35, 0.5, d.y));
  c = mix(c, vec3(0.03, 0.014, 0.003), smoothstep(0.02, -0.22, d.y) * 0.95);
  c = mix(c, vec3(1.15, 0.56, 0.01), smoothstep(-0.5, -0.95, d.y) * 0.8);
  c *= 1.0 - 0.96 * lamp(d, normalize(vec3(1.0, 0.18, 0.35)), vec2(0.34, 1.3), 0.12);
  c *= 1.0 - 0.96 * lamp(d, normalize(vec3(-0.75, 0.1, -0.7)), vec2(0.5, 0.9), 0.12);
  c += vec3(5.2, 5.0, 4.6) * lamp(d, normalize(vec3(-0.25, 1.0, 0.45)), vec2(0.75, 0.42), 0.35);
  c += vec3(3.4, 3.5, 3.7) * lamp(d, normalize(vec3(-1.0, 0.25, 0.6)), vec2(0.13, 0.95), 0.4);
  c += vec3(1.6, 1.6, 1.7) * lamp(d, normalize(vec3(0.35, -0.2, 1.0)), vec2(0.9, 0.05), 0.6);
  return c;
}
vec3 normalAt(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
    n += e * map(p + e * 0.0012);
  }
  return normalize(n);
}
// x: distance traveled; y: closest pass, in pixels.
vec2 march(vec3 from, vec3 way, float start, float end, float pixel, int steps) {
  float t = start;
  float near = 1e3;
  for (int i = 0; i < steps; i++) {
    float d = map(from + way * t);
    near = min(near, d / (pixel * t));
    if (d < pixel * t * 0.5) return vec2(t, 0.0);
    t += d;
    if (t > end) break;
  }
  return vec2(t > end || near > 1.0 ? -1.0 : t, near);
}
vec2 hitBall(vec3 from, vec3 way, float r) {
  float b = dot(from, way);
  float h = b * b - dot(from, from) + r * r;
  return h < 0.0 ? vec2(1.0, -1.0) : vec2(-b - sqrt(h), -b + sqrt(h));
}

void main() {
  pose();
  float unit = min(uRes.x, uRes.y);
  vec2 uv = ((gl_FragCoord.xy * 2.0 - uRes) / unit - uPlace.xy) / uPlace.z;
  vec3 from = vec3(0.0, 0.0, 5.0);
  vec3 way = normalize(vec3(uv, -LENS));
  float pixel = 2.0 / (unit * LENS * uPlace.z);

  vec2 range = hitBall(from, way, 1.8);
  vec2 hit = range.y < 0.0 ? vec2(-1.0, 1.0) : march(from, way, range.x, range.y, pixel, 72);

  // The cast shadow, on a wall just behind: the text is printed on it. Under solid chrome, it would not show.
  float shade = 0.0;
  vec3 wall = from + way * (-(from.z + 1.75) / way.z);
  vec3 sun = normalize(vec3(-0.42, 0.62, 0.72));
  vec2 zone = hitBall(wall, sun, 1.75);
  if (zone.y > 0.0 && (hit.x < 0.0 || hit.y > 0.0)) {
    float open = 1.0;
    float t = max(zone.x, 0.15);
    for (int i = 0; i < 16; i++) {
      float d = map(wall + sun * t);
      open = min(open, 0.5 + 3.2 * d / t);
      if (open < 0.02 || t > zone.y) break;
      t += clamp(d, 0.06, 0.4);
    }
    float aside = length(wall - sun * dot(wall, sun));
    shade = 0.42 * (1.0 - smoothstep(0.0, 1.0, open)) * smoothstep(1.75, 1.05, aside);
  }
  color = vec4(vec3(0.12, 0.05, 0.0) * shade, shade);
  if (hit.x < 0.0) return;
  vec3 p = from + way * hit.x;
  vec3 n = normalAt(p);
  vec3 bounce = reflect(way, n);
  float rim = pow(1.0 - max(dot(n, -way), 0.0), 5.0);
  vec3 c;
  // The chrome sees itself once.
  vec3 start = p + n * 0.02;
  vec2 again = march(start, bounce, 0.03, 2.4, 0.004, 22);
  if (again.x > 0.0) {
    vec3 q = start + bounce * again.x;
    c = studio(reflect(bounce, normalAt(q))) * vec3(0.72, 0.73, 0.76);
  } else c = studio(bounce);
  c *= mix(vec3(0.86, 0.87, 0.9), vec3(1.0), rim);
  // The tints stay those of the wall; only the highlights are held back.
  c = mix(c, 0.7 + 0.3 * (1.0 - exp((0.7 - c) / 0.3)), step(0.7, c));
  c = pow(c, vec3(1.0 / 2.2));
  float cover = 1.0 - hit.y;
  color = mix(color, vec4(c, 1.0), cover);
}`;

/** The edit: one clip per section, in seconds. The name serves as the heading. */
const CLIPS = [
  { id: "opening", name: "Title", length: 18 },
  { id: "syrup", name: "Syrup", length: 40 },
  { id: "ring", name: "Ring", length: 52 },
  { id: "stairs", name: "Stairs", length: 34 },
  { id: "swell", name: "Swell", length: 36 },
  { id: "end", name: "End", length: 20 },
] as const;
const LENGTH = CLIPS.reduce((sum, clip) => sum + clip.length, 0);
/** The frame each section shows: the first, the last, and the middle of each clip in between. */
const MARKS = CLIPS.map((clip, i) => (i === 0 ? 0 : i === CLIPS.length - 1 ? LENGTH : CLIPS.slice(0, i).reduce((sum, one) => sum + one.length, 0) + clip.length / 2));
const secondsAt = (at: number) => {
  const i = clamp(Math.floor(at), 0, MARKS.length - 1);
  const from = MARKS[i] ?? 0;
  return from + ((MARKS[i + 1] ?? from) - from) * (at - i);
};
const beatAt = (seconds: number) => {
  const i = Math.max(0, MARKS.findLastIndex((mark) => mark <= seconds));
  const [from, to] = [MARKS[i] ?? 0, MARKS[i + 1]];
  return to === undefined ? i : i + (seconds - from) / (to - from);
};
/** Minutes, seconds, frames: 25 per second, as in European film. */
const timecode = (seconds: number) => [seconds / 60, seconds % 60, (seconds % 1) * 25].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

/** The navigation of the page is its editing timeline. Dragging the playhead scrolls the page, and the other way around. */
function Timeline({ root, read, high, step }: { root: RefObject<HTMLElement | null>; read: () => number; high: () => number; step: number }) {
  const head = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const ruler = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const follow = () => {
      const seconds = secondsAt(read());
      const said = timecode(seconds);
      head.current?.style.setProperty("inset-inline-start", `${(seconds / LENGTH) * 100}%`);
      if (clock.current) clock.current.textContent = said;
      if (!ruler.current) return;
      ruler.current.value = String(seconds);
      ruler.current.setAttribute("aria-valuetext", said);
    };
    const first = requestAnimationFrame(follow);
    document.addEventListener("scroll", follow, { passive: true, capture: true });
    addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(first);
      document.removeEventListener("scroll", follow, { capture: true });
      removeEventListener("resize", follow);
    };
  }, [read]);
  const seek = (seconds: number) => {
    const at = beatAt(seconds);
    const [here, next] = [Math.floor(at), Math.ceil(at)].map((i) => {
      const box = root.current?.querySelectorAll("[data-beat]")[i]?.getBoundingClientRect();
      return box ? box.top + box.height / 2 : 0;
    }) as [number, number];
    scrollBy({ top: here + (next - here) * (at % 1) - high() / 2, behavior: "instant" });
  };
  return (
    <header data-bar className="fixed inset-x-0 top-0 z-20 grid grid-cols-[auto_1fr] items-center gap-x-6 bg-(--ink) px-4 py-2 text-(--paper) sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6">
      <a href="#opening" className="flex min-h-10 items-center text-[1.0625rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--sun)">Close-Up</a>
      <div className="relative max-sm:col-span-2 max-sm:row-start-2">
        <input
          ref={ruler}
          type="range"
          min={0}
          max={LENGTH}
          step={0.04}
          defaultValue={0}
          aria-label="Playhead"
          onChange={(e) => seek(e.target.valueAsNumber)}
          className="block h-6 w-full cursor-ew-resize appearance-none bg-[repeating-linear-gradient(to_right,var(--paper)_0_1px,transparent_1px_2.5%)] bg-size-[100%_7px] bg-bottom bg-no-repeat opacity-60 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-(--sun) [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none"
        />
        <nav aria-label="Films" className="mt-0.5 flex gap-0.5 font-[Archivo_Variable,system-ui,sans-serif] text-[0.8125rem] font-semibold">
          {CLIPS.map((clip, i) => (
            <a key={clip.id} href={`#${clip.id}`} aria-current={step === i ? "true" : undefined} style={{ flex: `${clip.length} 0 0` }} className="flex h-7 min-w-0 items-center overflow-hidden bg-[#3a3428] px-2 transition-colors duration-200 hover:bg-[#5b523f] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--sun) aria-[current=true]:bg-(--sun) aria-[current=true]:text-(--ink) max-sm:px-0.5 max-sm:text-[0.6875rem]">
              <span className="truncate">{clip.name}</span>
            </a>
          ))}
        </nav>
        <span ref={head} aria-hidden="true" className="pointer-events-none absolute -inset-y-0.5 start-0 w-0.5 -translate-x-1/2 bg-(--paper) before:absolute before:top-0 before:left-1/2 before:size-2.5 before:-translate-x-1/2 before:rounded-b-full before:bg-(--paper)" />
      </div>
      <span ref={clock} aria-hidden="true" className="min-w-[6.2em] text-end font-[Archivo_Variable,system-ui,sans-serif] text-[1.0625rem] font-semibold tabular-nums max-sm:col-start-2 max-sm:row-start-1">00:00:00</span>
    </header>
  );
}

/** Position and scale of the chrome in each section, in half screen heights. */
const WIDE = [[0.72, 0.08, 0.96], [0.96, -0.08, 0.98], [-0.96, -0.02, 0.98], [0.92, -0.06, 0.98], [-0.94, -0.04, 0.96], [0.92, 0.1, 0.8]] as const;
/** On an upright screen: the offset from the middle, the scale, and what the shape takes up above and below its center. The drop and the staircase fall from the top of the screen. */
const TALL = [[0.2, 0.8, 0.36, 0.3], [0.3, 0.86, 0.26, 0.42], [-0.2, 0.86, 0.35, 0.37], [0.25, 0.84, 0.26, 0.49], [-0.2, 0.86, 0.36, 0.33], [0.2, 0.72, 0.27, 0.26]] as const;
const SPANS = TALL.map(([, , above, below]) => [above, below] as const);

const FILMS = [
  { id: "syrup", name: "Syrup", size: "17.6vw", text: "A lemonade wanted to show how dense it is. We filmed a drop that refuses to fall for forty seconds.", facts: ["Commercial", "1,000 frames"] },
  { id: "ring", name: "Ring", size: "14vw", text: "For an opera in three acts, a ribbon that turns over once per act. It has only one side, and the audience takes two hours to notice.", facts: ["Projected set", "1,300 frames"] },
  { id: "stairs", name: "Stairs", size: "13vw", text: "Nine steps for the opening of a school of architecture. They turn at the speed of a person walking up.", facts: ["Installation", "850 frames, looped"] },
  { id: "swell", name: "Swell", size: "17.8vw", text: "A music label wanted a cover that moves. This one listens to the bass of the record and never takes the same shape twice.", facts: ["Animated cover", "900 frames"] },
] as const;

/** The page of a 3D animation studio. The chrome changes shape to the pace of the edit. */
export function MotionStudio() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { step, read, high } = useBeats(root);
  const bands = useFreeBands(root);
  const status = useFilm(stage, {
    fragment: CHROME,
    maxDpr: 1.5,
    minDpr: 1.5,
    read,
    draw: ({ gl, uniform, width, height, dpr, at, time, still }) => {
      const [wide, high] = [width / dpr, height / dpr];
      const seat = fitBand(bands, at, wide, SPANS);
      const lying = isLying(wide, high);
      const back = stepBack(wide / high, lying);
      // The titles are measured on the width: on a phone lying down, the shape moves aside with them.
      const apart = lying ? Math.max(1, wide / high / 1.7) : 1;
      const [x, y, scale] = wide < high
        ? [between(TALL.map((one) => one[0]), at), (high - 2 * seat.y) / wide, between(TALL.map((one) => one[1]), at) * seat.fit]
        : [(between(WIDE.map((one) => one[0]), at) * apart) / back, between(WIDE.map((one) => one[1]), at) / back, between(WIDE.map((one) => one[2]), at) / back];
      const from = clamp(Math.floor(at), 0, WIDE.length - 1);
      // The film starts where the drops leave the title readable, and stops there with reduced motion.
      gl.uniform1f(uniform("uTime"), still ? 32 : time + 31);
      gl.uniform3f(uniform("uPlace"), x, y, scale);
      gl.uniform2i(uniform("uForms"), from, Math.min(from + 1, WIDE.length - 1));
      gl.uniform1f(uniform("uMix"), ramp(0.12, 0.88, at - from));
      return true;
    },
  });
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--sun) font-[Dela_Gothic_One,Arial_Black,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--sun)">
      <Timeline root={root} read={read} high={high} step={step} />
      {/* The stage stops with the last section: the footer does not push the text up over it. */}
      <div>
        <div className="pointer-events-none sticky top-0 z-10 h-lvh" aria-hidden="true">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
        </div>
        <main className="relative -mt-[100lvh] overflow-x-clip">
          {/* The title leaves room for the paragraph, and the paragraph leaves room for the descender of the last word. */}
          <section id="opening" data-beat className="flex min-h-svh flex-col justify-end px-4 pt-32 pb-6 [--title:min(21vw,34svh)] portrait:[--title:min(21vw,calc(100svh-30.5rem))] max-lg:landscape:pt-20 max-lg:landscape:[--title:min(12.4vw,25svh)] sm:px-6 lg:pt-24 lg:[--title:min(17.5vw,calc((100svh-12.75rem)/3.08))]">
            <h1 className="-ms-[0.04em] text-(length:--title) leading-[0.94] tracking-[-0.05em]">
              It all <br /> has to <br /> move
            </h1>
            <p className="mt-[max(1.5rem,calc(var(--title)*0.26))] max-w-[30rem] max-lg:landscape:max-w-[min(30rem,60vw)] font-[Archivo_Variable,system-ui,sans-serif] text-[1.125rem] leading-[1.45] font-medium">Close-Up is a 3D animation studio. People hand us an object, a brand or an idea, and we work out how it moves.</p>
          </section>
          {FILMS.map(({ id, name, size, text, facts }, i) => (
            <section key={id} id={id} data-beat className={`flex min-h-[150svh] flex-col justify-center gap-5 px-4 max-lg:justify-end max-lg:pt-[50svh] max-lg:pb-[30svh] sm:px-6 ${i % 2 === 0 ? "items-start" : "items-end"}`}>
              <h2 style={{ fontSize: `min(${size}, 46svh)` }} className={`pb-[0.2em] leading-[0.95] tracking-[-0.05em] ${i % 2 === 0 ? "-ms-[0.04em]" : "me-[0.02em]"}`}>{name}</h2>
              <div className="max-w-[27rem] max-lg:landscape:max-w-[min(27rem,49vw)] font-[Archivo_Variable,system-ui,sans-serif]">
                <p className="text-[1.25rem] leading-[1.4] font-medium">{text}</p>
                <ul className="mt-5 flex flex-wrap gap-x-6 font-semibold">
                  {facts.map((fact) => <li key={fact}>{fact}</li>)}
                </ul>
              </div>
            </section>
          ))}
          <section id="end" data-beat className="flex min-h-svh flex-col justify-end px-4 pt-32 pb-6 sm:px-6">
            <h2 className="pb-[0.1em] text-[clamp(3rem,10.7vw,13rem)] max-lg:landscape:text-[min(9.4vw,20svh)] leading-[0.88] tracking-[-0.05em]">
              Hand us <br /> the object
            </h2>
            <div className="mt-8 grid justify-items-start gap-8 font-[Archivo_Variable,system-ui,sans-serif]">
              <p className="max-w-[30rem] max-lg:landscape:max-w-[min(30rem,54vw)] text-[1.25rem] leading-[1.4] font-medium">A photo and three sentences are enough. Within two days you get a first five-second shot, and owe nothing.</p>
              <a href="mailto:bonjour@grosplan.example" className="inline-flex min-h-14 items-center bg-(--ink) px-8 text-[1.125rem] font-semibold text-(--sun) transition-colors duration-200 hover:bg-(--paper) hover:text-(--ink) focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--ink)">hello@closeup.example</a>
            </div>
          </section>
        </main>
      </div>
      <footer className="relative bg-(--ink) px-4 py-8 font-[Archivo_Variable,system-ui,sans-serif] text-[0.9375rem] text-(--sun) sm:px-6">Demonstration page. The studio, films and customers are invented.</footer>
    </div>
  );
}
