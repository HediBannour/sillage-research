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
const PAPER = "L’Écho de Saint-Aubin";

// --- La composition ----------------------------------------------------------
interface Row {
  text: string;
  /** Le corps qui remplit la ligne, en part de sa largeur. */
  size: number;
}
/** La hauteur d'une ligne, en part de son corps. Un p ou un g descend plus bas : sans cette place, il mordrait la ligne du dessous. */
const rise = (text: string) => (/[gjpqyçQ,;]/.test(text) ? 1.12 : 0.92);
/** La hauteur que prend un titre à la une, en part de la largeur. */
const TALL = 0.62;
/** Coupe un titre en une à quatre lignes, chacune à pleine largeur, et garde la coupe qui remplit le mieux la hauteur. */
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
/** De quoi mesurer un mot, une fois la police arrivée. */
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
          // Dès que les lettres sont resserrées, « fi » n'est plus une ligature : on la défait aussi pour la mesurer.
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

/** Une vue de bourg, gravée une fois : elle sert au site, à la lettre et aux rotatives. Des aplats, puis des traits, sur 360 par 130. */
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

/** La planche des rotatives : la une à gauche, la dernière page à droite, 1024 par 1448 chacune. */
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
  // Au dos, des mots croisés : la grille est symétrique, comme il se doit.
  c.fillStyle = "#0d4a36";
  c.fillRect(1024, 0, 1024, 1448);
  for (let i = 0; i < 81; i++) {
    c.fillStyle = [4, 11, 25, 30, 36, 44, 50, 55, 69, 76].includes(i) ? "#07281d" : "#fcfbf7";
    c.fillRect(1074 + (i % 9) * 103, 56 + Math.floor(i / 9) * 103, 99, 99);
  }
  for (const x of [1074, 1394, 1714]) bars(x, 1016, 284, 19, "#9fc0b3");
}

/** La rotative. Un ruban de papier monte, passe un tambour, redescend : chaque rayon cherche le pan qu'il touche en premier. */
const PRESS_ROOM = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uRun, uBlur; uniform sampler2D uPlate;
out vec4 color;
const float PI = 3.14159, R = .6, H = .8, W = 1.35, PAGE = 1.909, LOOP = 2. * H + PI * R;
const vec3 EYE = vec3(-2.7, 1., 3.3), SUN = vec3(-.54, .74, .41);
vec3 trace(vec2 at, mat3 view, float zoom) {
  vec3 d = normalize(view * vec3((at * 2. - uRes) / uRes.y * zoom, 1.)), n = vec3(0.);
  float near = 1e5, s = 0., u = 0., spin = 0.; vec2 hub = vec2(0.); int kind = 0; bool front = true, up = true;
  // Seuls comptent les tambours que ce rayon peut croiser, dans la tranche où tient la machine.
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
      // Sans ce réglage, les niveaux flous se lisent texel par texel : au loin, les titres scintilleraient.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      print.current = { card, texture: made, key };
    }
    gl.uniform1f(uniform("uRun"), m.run);
    gl.uniform1f(uniform("uBlur"), Math.min(0.05, m.speed * 0.0045));
  }, 1.5);
  // Entre 1024 et 1300 px, la machine recule vers la gauche : le champ garde sa place, et reste sur du papier blanc.
  return <div ref={host} aria-hidden className="relative h-80 overflow-hidden sm:h-[26rem] lg:absolute lg:inset-y-0 lg:start-[min(0px,58vw_-_47rem)] lg:h-auto lg:w-[84%]" />;
}

// --- Les trois éditions ------------------------------------------------------
const slug = (title: string) => title.toLowerCase().replaceAll("œ", "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escaped = (title: string) => title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
interface Issue {
  title: string;
  /** L'heure de parution, connue seulement quand on publie. */
  at: Date | null;
}
function Editions({ issue: { title, at }, ruler }: { issue: Issue; ruler: ((text: string) => number) | null }) {
  const rows = ruler && compose(title, ruler);
  const link = `https://echo.example/${slug(title) || "sans-titre"}`;
  const say = "Ceci est le début de votre article. Il paraît au même instant dans les trois éditions, avec la même virgule au même endroit.";
  const head = "mb-3 flex items-baseline justify-between gap-4 text-[1.125rem]";
  return (
    <div className="mx-auto grid max-w-(--wide) gap-x-8 gap-y-12 lg:grid-cols-[1.55fr_1fr_1.1fr]">
      <article>
        <p className={head}><b>Le site</b><span role="status" className="text-(--soft)">{at && `paru à ${at.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`}</span></p>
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
        <p className={head}><b>La lettre</b></p>
        <div className="rounded-[3px] border border-(--line)">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-(--line) p-4 leading-snug"><dt className="text-(--soft)">De</dt><dd>{PAPER}</dd><dt className="text-(--soft)">Objet</dt><dd className="font-semibold [overflow-wrap:anywhere]">{title}</dd></dl>
          <div className="p-5">
            <p className="text-[1.75rem] leading-[1.1] font-semibold [overflow-wrap:anywhere]">{title}</p>
            <p className="mt-3 leading-relaxed text-(--soft)">{say}</p>
            <Engraving className="mt-5" />
            <span className="mt-5 block rounded-[3px] bg-(--tint) py-3 text-center font-semibold text-(--on-tint)">Lire sur le site</span>
          </div>
        </div>
      </article>
      <article className="min-w-0">
        <p className={head}><b>Le flux</b></p>
        <pre className="rounded-[3px] bg-(--tint) p-5 font-['Commit_Mono',ui-monospace,monospace] text-[0.8125rem] leading-[1.75] whitespace-pre-wrap text-(--on-tint) [overflow-wrap:anywhere]">{`<item>
  <title>${escaped(title)}</title>
  <link>${link}</link>
  <guid isPermaLink="true">${link}</guid>${at ? `\n  <pubDate>${at.toUTCString()}</pubDate>` : ""}
  <description>${say}</description>
</item>`}</pre>
        <p className="mt-4 leading-relaxed text-(--soft)">C’est du RSS 2.0, tel qu’un lecteur de flux l’attend. L’adresse est tirée de votre titre, accents ôtés.</p>
      </article>
    </div>
  );
}
const FOUND = "On a retrouvé la cloche de Saint-Aubin";
function PressDay() {
  const host = useRef<HTMLDivElement>(null);
  const ruler = useRuler();
  const [title, setTitle] = useState("Le pont de Saint-Aubin rouvre enfin");
  const [issue, setIssue] = useState<Issue>({ title: "Le pont de Saint-Aubin rouvre enfin", at: null });
  const [rush, setRush] = useState(0);
  const said = title.trim() || "Sans titre";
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
            <p className="text-[1.25rem] leading-snug">Vous écrivez un titre et un texte. Gazette compose la une, prépare la lettre, met le flux à jour, et tout paraît ensemble.</p>
            <form onSubmit={submit} className="mt-6">
              <label className="block text-[1.0625rem] font-semibold">
                Votre titre à la une
                <textarea value={title} rows={2} maxLength={70} onChange={(e) => setTitle(e.currentTarget.value.replace(/\n/g, " "))} className={join(RING, "mt-2 block w-full resize-none rounded-(--press) border-2 border-(--ink) bg-(--paper) px-4 py-3 text-[1.1875rem] leading-snug font-normal")} />
              </label>
              <p className="mt-3 flex items-center justify-between gap-4"><Act type="submit" className="min-h-13! px-8! text-[1.0625rem]!">Publier</Act><span aria-live="polite" className="text-(--soft)">Composé sur {lines === 1 ? "une ligne" : `${lines} lignes`}</span></p>
            </form>
          </div>
        </div>
      </div>
      <div className="px-5 pt-12 pb-(--air) sm:px-8 lg:px-12"><Editions issue={issue} ruler={ruler} /></div>
    </div>
  );
}

// --- Le chemin de fer --------------------------------------------------------
/** Les huit pages de la semaine : leur titre, leur nombre de mots, et si l'on part abonné ou non. */
const PAGES = [
  ["La une\u00a0: la cloche est au fond de l’Estey", 420, false],
  ["Qui l’a descendue du clocher\u00a0?", 980, true],
  ["Trois plongeurs racontent", 1150, true],
  ["Le plan de la rivière, coude par coude", 260, false],
  ["Ce que dit le curé, ce que dit le maire", 740, true],
  ["Recette\u00a0: la soupe des jours de crue", 310, false],
  ["Petites annonces", 190, false],
  ["Mots croisés", 90, false],
] as const;
function Flatplan() {
  const [kept, setKept] = useState<readonly boolean[]>(PAGES.map(([, , closed]) => closed));
  const [who, setWho] = useState<"passant" | "abonne">("passant");
  const all = PAGES.reduce((sum, [, words]) => sum + words, 0);
  const open = PAGES.reduce((sum, [, words], i) => sum + (kept[i] ? 0 : words), 0);
  return (
    <Part name="extra" id="chemin" tone="card">
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:gap-16">
        <Title>Le chemin de fer de la semaine</Title>
        <Lead>C’est ainsi que les journaux appellent le plan de leurs pages. Touchez une page pour la réserver aux abonnés, ou l’ouvrir à tous.</Lead>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-5">
        <Choice label="Qui lit&nbsp;?" options={[["passant", "Vu par un passant"], ["abonne", "Vu par un abonné"]]} value={who} onChange={setWho} />
        <p aria-live="polite" className="text-[1.125rem]"><b>{(who === "abonne" ? all : open).toLocaleString("fr-FR")} mots à lire</b> sur {all.toLocaleString("fr-FR")}</p>
      </div>
      <ol className="mt-8 grid grid-cols-2 gap-y-6 sm:grid-cols-4 xl:grid-cols-8">
        {PAGES.map(([title, words], i) => {
          const closed = kept[i] ?? false;
          return (
            // Une page paire et l'impaire qui suit se touchent : ce sont deux pages en regard, de même taille.
            <li key={title} className={i % 2 ? "ps-2" : "pe-2"}>
              <button type="button" aria-pressed={closed} aria-label={`Page ${i + 1}, «\u00a0${title}\u00a0», ${closed ? "réservée aux abonnés" : "ouverte à tous"}`} onClick={() => setKept(kept.map((one, k) => (k === i ? !one : one)))} className={join(RING, "group relative block aspect-[1/1.414] w-full cursor-pointer overflow-hidden border border-(--line) bg-(--paper) p-3 text-start transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none")}>
                <span className="block font-(family-name:--display) text-[clamp(1rem,1.35vw,1.25rem)] leading-[1.15] font-bold">{title}</span>
                <span aria-hidden className="mt-3 block h-full bg-[repeating-linear-gradient(var(--line)_0_2px,transparent_2px_7px)]" />
                <span aria-hidden className={join("absolute inset-x-0 bottom-0 flex h-[52%] items-end bg-(--tint) p-3 text-[0.9375rem] leading-tight font-semibold text-(--on-tint) transition-[translate] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", closed && who === "passant" ? "" : "translate-y-full")}>La suite est pour les abonnés</span>
              </button>
              <p className="mt-2 flex items-center gap-1.5 px-1.5 text-[0.9375rem]">{closed ? <><Glyph name="minus" />Abonnés</> : <><Glyph name="check" />Pour tous</>}<span className="ms-auto text-(--soft) tabular-nums">{words}</span></p>
            </li>
          );
        })}
      </ol>
    </Part>
  );
}

const LINKS = [["La presse", "#demo"], ["Le chemin de fer", "#chemin"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]] as const;
/** Le titre de la page est composé comme les autres : ses corps ont été mesurés une fois, il ne bouge pas au chargement. */
const HEAD = "block whitespace-nowrap max-md:contents";
const BIT = "max-md:block max-md:whitespace-nowrap";

export function GazettePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M3 3h18v18H3zM6 6v4h12V6zM6 12.5v1.5h5v-1.5zM6 16v1.5h5V16zM13 12.5V18h5v-5.5z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Gazette" mark={mark} links={LINKS} act={["Fonder la mienne", "#debut"]} />
      <main>
        <section data-part="hero">
          <div className="px-5 sm:px-8 lg:px-12">
            <div className="mx-auto max-w-(--wide)">
              <p className="flex justify-between gap-6 border-y border-(--ink) py-2 text-[1rem]"><span>Site, lettre et flux d’un seul geste</span><span className="max-md:hidden">Aucune part prise sur vos abonnés</span><span className="max-sm:hidden">Numéro 1 quand vous voulez</span></p>
              <div className="@container pt-9 pb-2">
                <h1 className="font-(family-name:--display) leading-[0.9] font-bold tracking-[-0.015em] max-md:leading-[1.05]">
                  <span className={join(HEAD, "text-[14.92cqw]")}><span className={join(BIT, "max-md:text-[32.8cqw]")}>Écrivez </span><span className={join(BIT, "max-md:text-[29.1cqw]")}>une fois, </span></span>
                  <span className={join(HEAD, "text-[14.18cqw]")}><span className={join(BIT, "max-md:text-[26.6cqw]")}>paraissez </span><span className={join(BIT, "max-md:text-[32.6cqw]")}>partout</span></span>
                </h1>
              </div>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-9 pb-6 lg:pt-12 lg:pb-5"><Go href="#debut" className="min-h-13! px-7! text-[1.0625rem]!">Fonder ma gazette</Go><Go kind="bare" href="#chemin" className="text-[1.0625rem]!">Voir le chemin de fer</Go></p>
            </div>
          </div>
        </section>
        <PressDay />
        <ProofLedger
          title="Trois cents mots ou trois mille, elles paraissent"
          heads={["La publication", "Ce qu’elle raconte", "Elle paraît"]}
          rows={[
            ["Le Fil de l’eau", "Les crues, les barques et les disputes d’un canal", "le lundi, depuis 84 numéros"],
            ["Contre-plongée", "Un seul film par semaine, mais vu deux fois", "le jeudi soir"],
            ["La Dépêche du troisième", "La vie d’un immeuble, étage par étage", "à chaque panne d’ascenseur"],
            ["Grand Large", "Des nouvelles de marins, dictées par radio", "selon le vent"],
            ["Petit traité d’ennui", "Un essai court, jamais pressé", "tous les deux mois"],
          ]}
          note="Publications inventées pour l’exemple. On aurait bien lu la troisième."
        />
        <Flatplan />
        <Columns
          title="Pendant que vous écrivez, l’imprimerie s’occupe du reste"
          items={[
            { title: "Le corps s’ajuste", text: "Un titre de trois mots ou de quinze\u00a0: chaque ligne prend toute la largeur, sur un grand écran comme sur un téléphone." },
            { title: "Les corrections paraissent aussi", text: "Une coquille réparée l’est partout à la fois. La lettre déjà partie renvoie vers la bonne version." },
            { title: "Vos abonnés sont à vous", text: "Leur adresse, leur date d’arrivée, leur formule. La liste s’emporte en un fichier, le jour où vous voulez." },
            { title: "L’argent va droit à vous", text: "Les abonnements payants arrivent sur votre compte bancaire. Nous vendons une presse, pas un péage." },
            { title: "On relit à plusieurs", text: "Une remarque s’accroche à une phrase, et disparaît quand la phrase change. Rien ne part sans votre bon à tirer." },
            { title: "Les archives restent", text: "Chaque numéro garde son adresse. Le tout s’exporte en Markdown, images comprises." },
          ]}
        />
        <PlanTable
          tone="card"
          title="Le prix de la presse, pas du papier"
          lead="Vous payez selon le nombre de lecteurs inscrits. Jamais selon ce qu’ils vous donnent."
          heads={[{ name: "Feuille", price: "9\u00a0€" }, { name: "Hebdo", price: "29\u00a0€" }, { name: "Quotidien", price: "89\u00a0€" }]}
          rows={[
            { label: "Lecteurs inscrits", cells: ["1\u00a0000", "10\u00a0000", "100\u00a0000"] },
            { label: "Site, lettre et flux", cells: [true, true, true] },
            { label: "Votre nom de domaine", cells: [true, true, true] },
            { label: "Abonnements payants", cells: [false, true, true] },
            { label: "Notre part sur ces abonnements", cells: ["Aucune", "Aucune", "Aucune"] },
            { label: "Plumes dans la rédaction", cells: ["1", "5", "Sans limite"] },
          ]}
          act="Fonder ma gazette"
          note="Prix par mois, imaginaires comme la maison. Au-delà de 100&nbsp;000 lecteurs, vous avez sans doute déjà une imprimerie."
        />
        <FaqOpen
          title="Courrier des lecteurs"
          items={[
            ["J’écris déjà ailleurs. Mes textes suivent\u00a0?", "Oui, avec leurs dates, leurs images et leurs adresses. Les anciens liens mènent aux nouveaux."],
            ["Faut-il savoir mettre en page\u00a0?", "Non. Vous écrivez un titre et un texte. La page se compose, et vous gardez le droit de ne pas être d’accord."],
            ["Puis-je n’envoyer que la lettre, sans site\u00a0?", "Oui. Chaque édition a son interrupteur, et un article peut n’en prendre qu’une."],
            ["Que devient ma liste si je pars\u00a0?", "Elle part avec vous, dans un fichier que n’importe quel tableur ouvre. Le vôtre, pas une copie abrégée."],
          ]}
        />
        <EndField title="Comment s’appelle-t-elle&nbsp;?" lead="Le nom d’abord. Le numéro 1 vient tout de suite après." label="Le nom de votre gazette" hint="L’Écho de la rue" act="Composer ma première une" done={(name) => `«\u00a0${name}\u00a0», c’est noté ici et nulle part ailleurs\u00a0: l’imprimerie est imaginaire.`} />
      </main>
      <FootColophon name="Gazette" mark={mark} links={LINKS.slice(1)} note="Gazette est imaginaire, comme ses publications, ses tarifs et la cloche de Saint-Aubin. La composition du titre, l’adresse et le flux sont calculés à partir de ce que vous écrivez. Composé en Libre Caslon Condensed et en Newsreader&nbsp;; aucun papier n’a tourné." />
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

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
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

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Du texte en colonnes, sans cadre ni image : pour dire peu de choses, bien. */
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
/** Une ligne de tableau, en colonnes égales tant que l'écran est étroit. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un tableau : une ligne par question que l'on se pose avant de payer. Au téléphone, la question passe au-dessus de ses réponses et les offres restent côte à côte. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* Les rôles sont redits : certains lecteurs d'écran oublient un tableau dont on change la disposition. */}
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
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Compris</span></> : <span className="text-(--soft)">Non</span>}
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
