"use client";

import "@fontsource-variable/libre-caslon-condensed/index.css";
import "@fontsource-variable/newsreader/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#edf4f0",
  ink: "#0a2a20",
  soft: "#47635a",
  line: "#bfd3ca",
  tint: "#0d4a36",
  onTint: "#ffffff",
  display: "'Libre Caslon Condensed Variable', 'Libre Caslon Condensed', Georgia, serif",
  text: "'Newsreader Variable', Newsreader, Georgia, serif",
  round: 3,
  press: 3,
  weight: 700,
  track: -0.015,
  lead: 0.98,
  size: 4,
  wide: 84,
};
const FACE = "'Libre Caslon Condensed Variable', Georgia, serif";
const PAPER = "The Saint-Aubin Echo";

// --- Typesetting -------------------------------------------------------------
interface Row {
  text: string;
  /** The type size that fills the line, as a share of its width. */
  size: number;
}
/** The height of a line, as a share of its type size. A p or a g hangs lower: without that room, it would bite into the line below. */
const rise = (text: string) => (/[gjpqyçQ,;]/.test(text) ? 1.12 : 0.92);
/** The height a headline takes on the front page, as a share of the width. */
const TALL = 0.62;
/** Breaks a headline into one to four lines, each at full width, and keeps the break that best fills the height. */
function compose(title: string, measure: (text: string) => number): Row[] {
  const words = title.trim().split(/\s+/);
  let best: Row[] = [];
  let least = Infinity;
  const cut = (from: number, rows: Row[]) => {
    if (from === words.length) {
      const sizes = rows.map((row) => row.size);
      const gap = TALL - rows.reduce((sum, row) => sum + row.size * rise(row.text), 0);
      const cost = (gap < 0 ? -gap * 5 : gap) + (Math.max(...sizes) / Math.min(...sizes) - 1) * 0.12;
      if (cost < least) [best, least] = [rows, cost];
    } else if (rows.length < 4) {
      for (let to = from + 1; to <= words.length; to++) {
        const text = words.slice(from, to).join(" ");
        cut(to, [...rows, { text, size: Math.min(TALL / rise(text), 0.99 / measure(text)) }]);
      }
    }
  };
  cut(0, []);
  return best;
}
/** What it takes to measure a word, once the font has arrived. */
function useRuler(): ((text: string) => number) | null {
  const [ruler, setRuler] = useState<{ measure: (text: string) => number } | null>(null);
  useEffect(() => {
    let on = true;
    void document.fonts.load(`700 40px ${FACE}`).then(() => {
      const c = document.createElement("canvas").getContext("2d");
      if (!on || !c) return;
      setRuler({
        measure: (text) => {
          c.font = `700 100px ${FACE}`;
          // As soon as letters are tightened, “fi” is no longer a ligature: it is undone for measuring too.
          return c.measureText(text.replace(/f(?=[fil])/g, "f\u200c")).width / 100 - text.length * 0.015;
        },
      });
    });
    return () => {
      on = false;
    };
  }, []);
  return ruler && ruler.measure;
}

/** A view of a small town, engraved once: the site, the newsletter and the presses all use it. Flat areas, then lines, on 360 by 130. */
const VIEW = [
  ["#c4dbd1", "M0 58C44 36 74 50 108 42s74-22 120-10 88 10 132 2v80H0z"],
  ["#0d4a36", "M246 24L257 2l11 22v18h30l7 11v21h-59zM40 50l12-10 12 10v24H40zM70 56l15-10 15 10v18H70zM112 46l10-9 10 9v28h-20zM306 54l12-9 12 9v20h-24z"],
  ["#0a2a20", "M0 72h360v38h-6a30 30 0 00-60 0h-12a30 30 0 00-60 0h-12a30 30 0 00-60 0h-12a30 30 0 00-60 0H66a30 30 0 00-60 0H0z"],
  ["#ffffff", "M253 28h8v10h-8zM46 56h5v6h-5zM56 56h5v6h-5zM80 60h5v6h-5zM118 52h6v7h-6zM314 58h6v6h-6zM276 50h5v10h-5zM288 50h5v10h-5z"],
] as const;
const STROKES = "M0 116h44M62 120h70M150 116h56M226 121h50M296 116h64M20 126h84M126 127h44M196 126h70M300 127h40M14 12h70M30 17h90M150 9h60M300 14h50M286 19h60M0 77h360";
const Engraving = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 360 130" aria-hidden className={join("block w-full bg-[#edf4f0]", className)}>
    {VIEW.map(([fill, d]) => <path key={fill} d={d} fill={fill} />)}
    <path d={STROKES} fill="none" stroke="#5d8a7a" strokeWidth="1.2" />
  </svg>
);

/** The printing plate: the front page on the left, the back page on the right, 1024 by 1448 each. */
function plate(c: CanvasRenderingContext2D, rows: readonly Row[]) {
  const bars = (x: number, y: number, wide: number, count: number, tone: string) => {
    c.fillStyle = tone;
    for (let i = 0; i < count; i++) c.fillRect(x, y + i * 21, i % 8 === 7 ? wide * 0.55 : wide, 7);
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#fcfbf7";
  c.fillRect(0, 0, 1024, 1448);
  c.fillStyle = "#0a2a20";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.letterSpacing = "0px";
  c.font = `700 58px ${FACE}`;
  c.fillText(PAPER, 512, 74);
  c.fillRect(50, 98, 924, 5);
  c.fillRect(50, 108, 924, 2);
  let y = 118;
  for (const { text, size } of rows) {
    const body = size * 924;
    c.font = `700 ${body}px ${FACE}`;
    c.letterSpacing = `${-body * 0.015}px`;
    y += body * 0.92;
    c.fillText(text, 512 - body * 0.007, y - body * 0.13);
    y += body * (rise(text) - 0.92);
  }
  c.letterSpacing = "0px";
  c.save();
  c.translate(50, y + 30);
  c.scale(924 / 360, 924 / 360);
  c.fillStyle = "#e3efe9";
  c.fillRect(0, 0, 360, 130);
  for (const [fill, d] of VIEW) {
    c.fillStyle = fill;
    c.fill(new Path2D(d));
  }
  c.strokeStyle = "#5d8a7a";
  c.stroke(new Path2D(STROKES));
  c.restore();
  const low = y + 394;
  for (const x of [50, 370, 690]) bars(x, low, 284, Math.max(0, Math.floor((1410 - low) / 21)), "#7d9189");
  // On the back, a crossword: the grid is symmetrical, as it should be.
  c.fillStyle = "#0d4a36";
  c.fillRect(1024, 0, 1024, 1448);
  for (let i = 0; i < 81; i++) {
    c.fillStyle = [4, 11, 25, 30, 36, 44, 50, 55, 69, 76].includes(i) ? "#07281d" : "#fcfbf7";
    c.fillRect(1074 + (i % 9) * 103, 56 + Math.floor(i / 9) * 103, 99, 99);
  }
  for (const x of [1074, 1394, 1714]) bars(x, 1016, 284, 19, "#9fc0b3");
}

/** The rotary press. A ribbon of paper goes up, over a drum and back down: each ray looks for the stretch it hits first. */
const PRESS_ROOM = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uRun, uBlur; uniform sampler2D uPlate;
out vec4 color;
const float PI = 3.14159, R = .6, H = .8, W = 1.35, PAGE = 1.909, LOOP = 2. * H + PI * R;
const vec3 EYE = vec3(-2.7, 1., 3.3), SUN = vec3(-.54, .74, .41);
vec3 trace(vec2 at, mat3 view, float zoom) {
  vec3 d = normalize(view * vec3((at * 2. - uRes) / uRes.y * zoom, 1.)), n = vec3(0.);
  float near = 1e5, s = 0., u = 0., spin = 0.; vec2 hub = vec2(0.); int kind = 0; bool front = true, up = true;
  // Only the drums this ray can meet matter, within the slice that holds the machine.
  vec2 high = (vec2(-1.42, 1.42) - EYE.y) / d.y, deep = (vec2(-.92, .92) - EYE.z) / d.z;
  float from = max(0., max(min(high.x, high.y), min(deep.x, deep.y))), to = min(40., min(max(high.x, high.y), max(deep.x, deep.y)));
  if (to < from) return vec3(1.);
  vec2 span = floor((EYE.x + d.x * vec2(from, to)) / (2. * R));
  for (int i = max(-2, int(span.x) - 1); i < min(15, int(span.y) + 2); i++) {
    float x = 2. * R * float(i), start = float(i) * LOOP; bool even = (i & 1) == 0; vec2 c = vec2(x + R, even ? H : -H);
    float t = (x - EYE.x) / d.x; vec3 p = EYE + d * t;
    if (t > 0. && t < near && abs(p.y) < H && abs(p.z) < W * .5) { near = t; kind = 1; n = vec3(-1, 0, 0); s = start + (even ? p.y + H : H - p.y); u = p.z / W + .5; front = up = even; spin = p.y; }
    vec2 o = EYE.xy - c; float a = dot(d.xy, d.xy), b = dot(o, d.xy);
    for (int j = 0; j < 3; j++) {
      float r = j == 0 ? R : j == 1 ? R * .965 : .1, lim = W * .5 + (j == 0 ? 0. : j == 1 ? .07 : .24), h = b * b - a * (dot(o, o) - r * r);
      if (h <= 0.) continue;
      for (float g = -1.; g < 2.; g += 2.) {
        t = (-b + g * sqrt(h)) / a; p = EYE + d * t; vec2 m = p.xy - c;
        if (t <= 0. || t >= near || abs(p.z) > lim || (j == 0 && (even ? m.y < 0. : m.y > 0.))) continue;
        near = t; kind = j == 0 ? 2 : 3; n = vec3(m / r, 0.) * -g; u = p.z / W + .5; s = start + 2. * H + atan(abs(m.y), -m.x) * R; up = even; front = even == (g < 0.);
      }
      t = (lim - EYE.z) / d.z; p = EYE + d * t;
      if (j > 0 && t > 0. && t < near && length(p.xy - c) < r) { near = t; kind = 3 + j; hub = p.xy - c; spin = even ? -uRun : uRun; n = vec3(0, 0, 1); }
    }
  }
  if (kind == 0) return vec3(1.);
  vec3 tone = vec3(.055, .32, .235);
  if (kind < 3) {
    float lod = log2(758. * near * zoom * 2. / uRes.y / max(.3, abs(dot(n, d)))) - .6; vec3 sum = vec3(0.);
    for (int k = 0; k < 5; k++) sum += textureLod(uPlate, vec2((clamp(u, .003, .997) + (front ? 0. : 1.)) * .5, 1. - fract((up ? uRun - s : s - uRun) / PAGE + (float(k) - 2.) * uBlur)), lod).rgb;
    float shade = kind == 2 ? .66 + .4 * max(0., dot(n, SUN)) : up ? .68 + .3 * min(1., (spin + H) / (1.7 * H)) : .6 + .32 * min(1., (H - spin) / (1.7 * H));
    tone = sum / 5. * min(1., shade);
  } else if (kind == 3) {
    float shine = pow(max(0., dot(n, normalize(SUN - d))), 28.);
    tone = tone * (.4 + .8 * max(0., dot(n, SUN))) + shine * .5 + .05 * smoothstep(-.2, -1., n.y);
  } else if (kind == 5) tone = vec3(.84, .89, .86);
  else {
    float far = length(hub) / R, turn = (atan(hub.y, hub.x) - spin / R) / (PI / 3.), hole = smoothstep(.34, .31, abs(fract(turn) - .5)) * smoothstep(.4, .43, far) * smoothstep(.79, .76, far);
    tone = mix(tone * (.95 + .25 * hub.y), vec3(.02, .12, .085), hole);
    tone = mix(tone, vec3(.8, .87, .84), smoothstep(.89, .905, far));
  }
  return mix(tone, vec3(1.), smoothstep(8., 19., near) * .85);
}
void main() {
  vec3 ahead = normalize(vec3(2.4, -.1, 0.) - EYE), side = normalize(cross(ahead, vec3(0, 1, 0)));
  mat3 view = mat3(side, cross(side, ahead), ahead);
  float zoom = min(.36, uRes.y / uRes.x);
  vec3 sum = vec3(0.);
  for (int i = 0; i < 4; i++) sum += trace(gl_FragCoord.xy + vec2(i & 1, i >> 1) * .5 - vec2(.25 + float(i >> 1) * .25, .25), view, zoom);
  color = vec4(sum * .25, 1.);
}`;
function PressRoom({ title, rush, ruler }: { title: string; rush: number; ruler: ((text: string) => number) | null }) {
  const host = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const print = useRef<{ card?: HTMLCanvasElement; texture?: WebGLTexture; key: string }>({ key: "" });
  const motor = useRef({ run: 1.35, speed: 0.14, until: 0, rush: 0 });
  useShader(host, PRESS_ROOM, ({ gl, uniform, time, delta }) => {
    const m = motor.current;
    if (m.rush !== rush) [m.rush, m.until] = [rush, calm ? 0 : time + 1.7];
    m.speed += ((time < m.until ? 9 : 0.14) - m.speed) * (1 - Math.exp(-delta * (time < m.until ? 2.4 : 1.7)));
    m.run += m.speed * delta;
    const { card = document.createElement("canvas"), texture } = print.current;
    const key = `${title}${ruler ? 1 : 0}`;
    if (print.current.key !== key || !gl.isTexture(texture ?? null)) {
      [card.width, card.height] = [2048, 1448];
      const c = card.getContext("2d");
      if (c) plate(c, compose(title, ruler ?? ((text) => text.length * 0.42)));
      const made = gl.isTexture(texture ?? null) ? texture : gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made ?? null);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, card);
      // Without this setting, the blurred levels are read texel by texel: in the distance, the headlines would shimmer.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      print.current = { card, texture: made, key };
    }
    gl.uniform1f(uniform("uRun"), m.run);
    gl.uniform1f(uniform("uBlur"), Math.min(0.05, m.speed * 0.0045));
  }, 1.5);
  // Between 1024 and 1300 px, the machine moves back to the left: the field keeps its place, and stays on white paper.
  return <div ref={host} aria-hidden className="relative h-80 overflow-hidden sm:h-[26rem] lg:absolute lg:inset-y-0 lg:start-[min(0px,58vw_-_47rem)] lg:h-auto lg:w-[84%]" />;
}

// --- The three editions ------------------------------------------------------
const slug = (title: string) => title.toLowerCase().replaceAll("œ", "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escaped = (title: string) => title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
interface Issue {
  title: string;
  /** The publication time, known only once you publish. */
  at: Date | null;
}
function Editions({ issue: { title, at }, ruler }: { issue: Issue; ruler: ((text: string) => number) | null }) {
  const rows = ruler && compose(title, ruler);
  const link = `https://echo.example/${slug(title) || "untitled"}`;
  const say = "This is the beginning of your article. It comes out at the same moment in all three editions, with the same comma in the same place.";
  const head = "mb-3 flex items-baseline justify-between gap-4 text-[1.125rem]";
  return (
    <div className="mx-auto grid max-w-(--wide) gap-x-8 gap-y-12 lg:grid-cols-[1.55fr_1fr_1.1fr]">
      <article>
        <p className={head}><b>The site</b><span role="status" className="text-(--soft)">{at && `published at ${at.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`}</span></p>
        <div className="border-t-4 border-(--ink) pt-3">
          <p className="border-b border-(--line) pb-2 text-center font-(family-name:--display) text-[1.375rem] font-bold">{PAPER}</p>
          <div className="@container mt-3">
            <p className="font-(family-name:--display) text-[2.5rem] leading-[0.92] font-bold">{rows ? rows.map((row, i) => <span key={i} className="block tracking-[-0.015em] whitespace-nowrap" style={{ fontSize: `${row.size * 100}cqw`, paddingBottom: `${(rise(row.text) - 0.92).toFixed(2)}em` }}>{row.text} </span>) : title}</p>
          </div>
          <Engraving className="mt-4" />
          <p className="mt-4 text-[1.125rem] leading-relaxed sm:columns-2 sm:gap-7">{say}</p>
        </div>
      </article>
      <article>
        <p className={head}><b>The newsletter</b></p>
        <div className="rounded-[3px] border border-(--line)">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-(--line) p-4 leading-snug"><dt className="text-(--soft)">From</dt><dd>{PAPER}</dd><dt className="text-(--soft)">Subject</dt><dd className="font-semibold [overflow-wrap:anywhere]">{title}</dd></dl>
          <div className="p-5">
            <p className="text-[1.75rem] leading-[1.1] font-semibold [overflow-wrap:anywhere]">{title}</p>
            <p className="mt-3 leading-relaxed text-(--soft)">{say}</p>
            <Engraving className="mt-5" />
            <span className="mt-5 block rounded-[3px] bg-(--tint) py-3 text-center font-semibold text-(--on-tint)">Read on the site</span>
          </div>
        </div>
      </article>
      <article className="min-w-0">
        <p className={head}><b>The feed</b></p>
        <pre className="rounded-[3px] bg-(--tint) p-5 font-['Commit_Mono',ui-monospace,monospace] text-[0.8125rem] leading-[1.75] whitespace-pre-wrap text-(--on-tint) [overflow-wrap:anywhere]">{`<item>
  <title>${escaped(title)}</title>
  <link>${link}</link>
  <guid isPermaLink="true">${link}</guid>${at ? `\n  <pubDate>${at.toUTCString()}</pubDate>` : ""}
  <description>${say}</description>
</item>`}</pre>
        <p className="mt-4 leading-relaxed text-(--soft)">This is RSS 2.0, exactly as a feed reader expects it. The address comes from your title, minus the accents.</p>
      </article>
    </div>
  );
}
const FOUND = "The bell of Saint-Aubin has been found";
function PressDay() {
  const host = useRef<HTMLDivElement>(null);
  const ruler = useRuler();
  const [title, setTitle] = useState("The Saint-Aubin bridge is open again at last");
  const [issue, setIssue] = useState<Issue>({ title: "The Saint-Aubin bridge is open again at last", at: null });
  const [rush, setRush] = useState(0);
  const said = title.trim() || "Untitled";
  const lines = ruler ? compose(said, ruler).length : 3;
  const publish = (what: string) => {
    setRush((n) => n + 1);
    setIssue({ title: what, at: new Date() });
  };
  const words = FOUND.split(" ");
  useTour(host, [[1500, () => setTitle(words[0] ?? "")], ...words.slice(1).map((_, i) => [240, () => setTitle(words.slice(0, i + 2).join(" "))] as const), [1100, () => publish(FOUND)]], 0.3);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    publish(said);
  };
  return (
    <div id="demo" data-part="demo" className="scroll-mt-4">
      <div ref={host} className="relative border-b border-(--line) lg:h-[max(38vw,34rem)] lg:max-h-[44rem]">
        <PressRoom title={said} rush={rush} ruler={ruler} />
        <div className="relative mx-auto flex h-full max-w-(--wide) items-center px-5 pt-4 pb-10 sm:px-8 lg:pointer-events-none lg:justify-end lg:px-0 lg:py-0">
          <div className="w-full lg:pointer-events-auto lg:w-[25rem] lg:pe-6 xl:pe-0">
            <p className="text-[1.25rem] leading-snug">You write a headline and a text. Gazette sets the front page, prepares the newsletter and updates the feed, and everything comes out together.</p>
            <form onSubmit={submit} className="mt-6">
              <label className="block text-[1.0625rem] font-semibold">
                Your front-page headline <textarea value={title} rows={2} maxLength={70} onChange={(e) => setTitle(e.currentTarget.value.replace(/\n/g, " "))} className={join(RING, "mt-2 block w-full resize-none rounded-(--press) border-2 border-(--ink) bg-(--paper) px-4 py-3 text-[1.1875rem] leading-snug font-normal")} />
              </label>
              <p className="mt-3 flex items-center justify-between gap-4"><Act type="submit" className="min-h-13! px-8! text-[1.0625rem]!">Publish</Act><span aria-live="polite" className="text-(--soft)">Set on {lines === 1 ? "one line" : `${lines} lines`}</span></p>
            </form>
          </div>
        </div>
      </div>
      <div className="px-5 pt-12 pb-(--air) sm:px-8 lg:px-12"><Editions issue={issue} ruler={ruler} /></div>
    </div>
  );
}

// --- The flatplan ------------------------------------------------------------
/** This week's eight pages: their title, their word count and whether they start out for subscribers only. */
const PAGES = [
  ["Front page: the bell is at the bottom of the Estey", 420, false],
  ["Who took it down from the steeple?", 980, true],
  ["Three divers tell their story", 1150, true],
  ["The river map, bend by bend", 260, false],
  ["What the priest says, what the mayor says", 740, true],
  ["Recipe: flood-day soup", 310, false],
  ["Classifieds", 190, false],
  ["Crossword", 90, false],
] as const;
function Flatplan() {
  const [kept, setKept] = useState<readonly boolean[]>(PAGES.map(([, , closed]) => closed));
  const [who, setWho] = useState<"passerby" | "subscriber">("passerby");
  const all = PAGES.reduce((sum, [, words]) => sum + words, 0);
  const open = PAGES.reduce((sum, [, words], i) => sum + (kept[i] ? 0 : words), 0);
  return (
    <Part name="extra" id="chemin" tone="card">
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16">
        <Title>This week’s flatplan</Title>
        <Lead>That’s what the trade calls the map of its pages. Tap a page to keep it for subscribers, or to open it to everyone.</Lead>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-5">
        <Choice label="Who’s reading?" options={[["passerby", "Seen by a passerby"], ["subscriber", "Seen by a subscriber"]]} value={who} onChange={setWho} />
        <p aria-live="polite" className="text-[1.125rem]"><b>{(who === "subscriber" ? all : open).toLocaleString("en-US")} words to read</b> out of {all.toLocaleString("en-US")}</p>
      </div>
      <ol className="mt-8 grid grid-cols-2 gap-y-6 sm:grid-cols-4 xl:grid-cols-8">
        {PAGES.map(([title, words], i) => {
          const closed = kept[i] ?? false;
          return (
            // An even page touches the odd one after it: they are facing pages, the same size.
            <li key={title} className={i % 2 ? "ps-2" : "pe-2"}>
              <button type="button" aria-pressed={closed} aria-label={`Page ${i + 1}, “${title}”, ${closed ? "subscribers only" : "open to everyone"}`} onClick={() => setKept(kept.map((one, k) => (k === i ? !one : one)))} className={join(RING, "group relative block aspect-[1/1.414] w-full cursor-pointer overflow-hidden border border-(--line) bg-(--paper) p-3 text-start transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none")}>
                <span className="block font-(family-name:--display) text-[clamp(1rem,1.35vw,1.25rem)] leading-[1.15] font-bold">{title}</span>
                <span aria-hidden className="mt-3 block h-full bg-[repeating-linear-gradient(var(--line)_0_2px,transparent_2px_7px)]" />
                <span aria-hidden className={join("absolute inset-x-0 bottom-0 flex h-[52%] items-end bg-(--tint) p-3 text-[0.9375rem] leading-tight font-semibold text-(--on-tint) transition-[translate] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", closed && who === "passerby" ? "" : "translate-y-full")}>The rest is for subscribers</span>
              </button>
              <p className="mt-2 flex items-center gap-1.5 px-1.5 text-[0.9375rem]">{closed ? <><Glyph name="minus" />Subscribers</> : <><Glyph name="check" />Everyone</>}<span className="ms-auto text-(--soft) tabular-nums">{words}</span></p>
            </li>
          );
        })}
      </ol>
    </Part>
  );
}

const LINKS = [["The press", "#demo"], ["The flatplan", "#chemin"], ["Pricing", "#tarifs"], ["Questions", "#questions"]] as const;
/** The page headline is set like the others: its sizes were measured once, so it does not move on load. */
const HEAD = "block whitespace-nowrap max-md:contents";
const BIT = "max-md:block max-md:whitespace-nowrap";

export function GazettePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M3 3h18v18H3zM6 6v4h12V6zM6 12.5v1.5h5v-1.5zM6 16v1.5h5V16zM13 12.5V18h5v-5.5z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Gazette" mark={mark} links={LINKS} act={["Start my own", "#debut"]} />
      <main>
        <section data-part="hero">
          <div className="px-5 sm:px-8 lg:px-12">
            <div className="mx-auto max-w-(--wide)">
              <p className="flex justify-between gap-6 border-y border-(--ink) py-2 text-[1rem]"><span>Site, newsletter and feed in one go</span><span className="max-md:hidden">No cut of your subscriptions</span><span className="max-sm:hidden">Issue 1 whenever you like</span></p>
              <div className="@container pt-9 pb-2">
                <h1 className="font-(family-name:--display) leading-[0.9] font-bold tracking-[-0.015em] max-md:leading-[1.05]">
                  <span className={join(HEAD, "text-[14.92cqw]")}><span className={join(BIT, "max-md:text-[32.8cqw]")}>Write </span><span className={join(BIT, "max-md:text-[29.1cqw]")}>it once, </span></span>
                  <span className={join(HEAD, "text-[14.18cqw]")}><span className={join(BIT, "max-md:text-[26.6cqw]")}>get read </span><span className={join(BIT, "max-md:text-[32.6cqw]")}>all over</span></span>
                </h1>
              </div>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-9 pb-6 lg:pt-12 lg:pb-5"><Go href="#debut" className="min-h-13! px-7! text-[1.0625rem]!">Start my gazette</Go><Go kind="bare" href="#chemin" className="text-[1.0625rem]!">See the flatplan</Go></p>
            </div>
          </div>
        </section>
        <PressDay />
        <ProofLedger
          title="Three hundred words or three thousand, they come out"
          heads={["Publication", "What it’s about", "Comes out"]}
          rows={[
            ["Downstream", "The floods, the boats and the squabbles of a canal", "Mondays, for 84 issues now"],
            ["Low Angle", "Only one film per week, but watched twice", "Thursday evenings"],
            ["The Third-Floor Dispatch", "The life of a building, floor by floor", "whenever the elevator breaks down"],
            ["Open Sea", "News from sailors, dictated over the radio", "wind permitting"],
            ["A Short Treatise on Boredom", "A short essay, never in a hurry", "every other month"],
          ]}
          note="Publications made up for the example. We would have loved to read the third one."
        />
        <Flatplan />
        <Columns
          title="While you write, the print shop handles the rest"
          items={[
            { title: "The type adjusts", text: "A headline of three words or fifteen: every line takes the full width, on a phone or a big screen." },
            { title: "Corrections get published too", text: "Fix a typo and it’s fixed everywhere at once. A newsletter already sent links to the right version." },
            { title: "Your subscribers are yours", text: "Their address, the day they joined, their plan. The list leaves with you in one file, any day you want." },
            { title: "The money goes straight to you", text: "Paid subscriptions land in your bank account. We sell a press, not a toll booth." },
            { title: "Several pairs of eyes", text: "A note hangs on a sentence, and disappears when the sentence changes. Nothing goes out without your okay to print." },
            { title: "The archive stays", text: "Every issue keeps its address. The whole thing exports to Markdown, pictures included." },
          ]}
        />
        <PlanTable
          tone="card"
          title="The price of the press, not the paper"
          lead="You pay by the number of registered readers. Never by what they give you."
          heads={[{ name: "Leaflet", price: "€9" }, { name: "Weekly", price: "€29" }, { name: "Daily", price: "€89" }]}
          rows={[
            { label: "Registered readers", cells: ["1,000", "10,000", "100,000"] },
            { label: "Site, newsletter and feed", cells: [true, true, true] },
            { label: "Your domain name", cells: [true, true, true] },
            { label: "Paid subscriptions", cells: [false, true, true] },
            { label: "Our cut of those subscriptions", cells: ["None", "None", "None"] },
            { label: "Writers in the newsroom", cells: ["1", "5", "Unlimited"] },
          ]}
          act="Start my gazette"
          note="Prices per month, imaginary like the company. Beyond 100,000 readers, you probably own a print shop already."
        />
        <FaqOpen
          title="Letters to the editor"
          items={[
            ["I already write somewhere else. Do my articles come with me?", "Yes, with their dates, their pictures and their addresses. The old links lead to the new ones."],
            ["Do I need to know page layout?", "No. You write a headline and a text. The page sets itself, and you keep the right to disagree."],
            ["Can I send just the newsletter, without a site?", "Yes. Each edition has its own switch, and an article can go out in just one."],
            ["What happens to my list if I leave?", "It leaves with you, in a file any spreadsheet can open. The real one, not an abridged copy."],
          ]}
        />
        <EndField title="What’s it called?" lead="The name first. Issue 1 comes right after." label="The name of your gazette" hint="The Street Echo" act="Set my first front page" done={(name) => `“${name}”: noted here and nowhere else, since the print shop is imaginary.`} />
      </main>
      <FootColophon name="Gazette" mark={mark} links={LINKS.slice(1)} note="Gazette is imaginary, and so are its publications, its prices and the bell of Saint-Aubin. The typesetting of the headline, the address and the feed are computed from what you write. Set in Libre Caslon Condensed and Newsreader; no paper was run." />
    </div>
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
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
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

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

/** The name in the center, as on a shopfront: the links share the two sides. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Main" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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

/** Everything is open: nothing to unfold, you skim. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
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

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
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
/** A table row, in equal columns as long as the screen is narrow. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A table: one row per question you ask yourself before paying. On a phone, the question sits above its answers and the offers stay side by side. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* The roles are stated again: some screen readers forget a table once its layout changes. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Included</span></> : <span className="text-(--soft)">No</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
    </Part>
  );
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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
    const point = (event: PointerEvent) => {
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

/** A register: who uses it, and for what. Proof by use rather than by logo. */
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
